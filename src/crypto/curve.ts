import * as modular from '@noble/curves/abstract/modular.js'
import { decaf448 } from '@noble/curves/ed448.js'
import { randomBytes } from 'crypto'

import { pick_random_bigint } from './pick-random-bigint'

export const Point = decaf448.Point
export type Point = InstanceType<typeof Point> // eslint-disable-line no-redeclare
export const CURVE_ORDER = Point.Fn.ORDER

export const mod = (a: bigint, b = CURVE_ORDER) => modular.mod(a, b)
export const invert = (a: bigint, b = CURVE_ORDER) => modular.invert(a, b)
export const G = Point.BASE

export const POINT_BYTES = 56 // Bytes in a Curve point

/** We have POINT_BYTES bytes to start,
minus the first one for storing length,
minus one more for min random entropy needed to find a valid point. */
export const maxLength = POINT_BYTES - 2

/** Embed binary data into a valid point on our Curve */
function embed(data: Uint8Array): Point {
  const { length } = data
  if (length > maxLength) throw new Error(`Too much data to embed: ${length} > ${maxLength}`)

  const maxAttempts = 1000
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    // Fill w/ random bytes
    const bytes = new Uint8Array(randomBytes(POINT_BYTES))

    // Store the data's length in the first byte
    // BUT Decaf needs the first bit to always be off
    // so shift it left by one bit, then undo later
    bytes[0] = length << 1

    bytes.set(data, 1) // Copy in data

    // Now check if it's a valid point
    let point: Point
    try {
      point = Point.fromBytes(bytes)
    } catch {
      continue // Invalid point, retry
    }

    // console.log(`Attempts needed to embed: ${attempt + 1}`)

    return point // Success
  }

  throw new Error(`Ran out of embedding attempts: ${maxAttempts}`)
}

/** Embed string data into a Curve point */
export const stringToPoint = (message: string): Point => embed(new TextEncoder().encode(message))

/** Extract embedded data from a Curve point */
function extract(point: Point): Uint8Array {
  const bytes = point.toBytes()
  const length = bytes[0] >> 1 // Extract length from 1st byte, undoing embed()'s left shift
  if (length > maxLength) throw new Error(`extract length ${length} > maxLength ${maxLength}`)
  return bytes.subarray(1, 1 + length)
}

/** Extract string data from a Curve point */
export const pointToString = (point: Point): string => new TextDecoder().decode(extract(point))

/** Wrap pointToString in try/catch, returning '' on failure. */
export const safePointToString = (point: Point): string => {
  try {
    return pointToString(point)
  } catch {
    return ''
  }
}

/** Give a cryptographically random bigint less than the group order `l` */
export const random_bigint = (): bigint => pick_random_bigint(CURVE_ORDER)

/** Sum up an array of bigints in mod */
export const sum_bigints = (bigs: bigint[], modulo = CURVE_ORDER): bigint =>
  bigs.reduce((memo, term) => mod(memo + term, modulo))

/** Sum up an array of Points */
export const sum_points = (points: Point[]): Point => points.reduce((memo, term) => memo.add(term))
