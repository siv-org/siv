import * as modular from '@noble/curves/abstract/modular.js'
import { CURVE, RistrettoPoint as Point } from '@noble/ed25519'
import { randomBytes } from 'crypto'

import { pick_random_bigint } from './pick-random-bigint'

export { CURVE, RistrettoPoint as Point } from '@noble/ed25519'

export const mod = (a: bigint, b = CURVE.l) => modular.mod(a, b)
export const invert = (a: bigint, b = CURVE.l) => modular.invert(a, b)
export const G = Point.BASE

/** We have 32 bytes to start,
minus the first one for storing length,
minus one more for min random entropy needed to find a valid point. */
export const maxLength = 32 - 2

/** Embed binary data into a valid Ristretto255 point */
function embed(data: Uint8Array): Point {
  const { length } = data
  if (length > maxLength) throw new Error(`Too much data to embed: ${length} > ${maxLength}`)

  const maxAttempts = 1000
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    // Fill w/ random bytes
    const bytes = new Uint8Array(randomBytes(32))

    // Store the data's length in the first byte
    // BUT Ristretto needs the first bit to always be off
    // so shift it left by one bit, then undo later
    bytes[0] = length << 1

    bytes.set(data, 1) // Copy in data

    // Now check if it's a valid point
    let point: Point
    try {
      point = Point.fromHex(bytes)
    } catch {
      continue // Invalid point, retry
    }

    // console.log(`Attempts needed to embed: ${attempt + 1}`)

    return point // Success
  }

  throw new Error(`Ran out of embedding attempts: ${maxAttempts}`)
}

/** Embed string data into a Ristretto255 point */
export const stringToPoint = (message: string): Point => embed(new TextEncoder().encode(message))

/** Extract embedded data from a Ristretto255 point */
function extract(point: Point): Uint8Array {
  const bytes = point.toRawBytes()
  const length = bytes[0] >> 1 // Extract length from 1st byte, undoing embed()'s left shift
  if (length > maxLength) throw new Error(`extract length ${length} > maxLength ${maxLength}`)
  return bytes.subarray(1, 1 + length)
}

/** Extract string data from a Ristretto255 point */
export const pointToString = (point: Point): string => new TextDecoder().decode(extract(point))

/** Wrap pointToString in try/catch, returning '' on failure. */
export const safePointToString = (point: Point): string => {
  try {
    return pointToString(point)
  } catch {
    return ''
  }
}

/** Give a cryptographically random bigint less than Curve25519's l */
export const random_bigint = (): bigint => pick_random_bigint(CURVE.l)

/** Sum up an array of bigints in mod */
export const sum_bigints = (bigs: bigint[], modulo = CURVE.l): bigint =>
  bigs.reduce((memo, term) => mod(memo + term, modulo))

/** Sum up an array of RistrettoPoints */
export const sum_points = (points: Point[]): Point => points.reduce((memo, term) => memo.add(term))

/** Recursively converts deep object of RPs to hex */
export function deep_RPs_to_strs(o: Record<string, unknown> | unknown | unknown[]): unknown {
  if (Array.isArray(o)) {
    return o.map((v) => {
      if (v instanceof Point) return `${v}`
      return deep_RPs_to_strs(v)
    })
  }

  if (typeof o === 'object') {
    if (o === null) return o
    const obj: Record<string, unknown> = {}
    Object.entries(o).forEach(([k, v]) => {
      if (v instanceof Point) obj[k] = `${v}`
      else obj[k] = deep_RPs_to_strs(v)
    })
    return obj
  }

  return o
}

/** Recursively converts deep object of hex strings to RPs */
export function deep_strs_to_RPs(o: Record<string, unknown> | unknown | unknown[]): unknown {
  if (Array.isArray(o)) {
    return o.map((v) => {
      if (typeof v === 'string') return Point.fromHex(v)
      return deep_strs_to_RPs(v)
    })
  }

  if (typeof o === 'object') {
    if (o === null) return o
    const obj: Record<string, unknown> = {}
    Object.entries(o).forEach(([k, v]) => {
      if (typeof v === 'string') obj[k] = Point.fromHex(v)
      else obj[k] = deep_strs_to_RPs(v)
    })
    return obj
  }
  return o
}
