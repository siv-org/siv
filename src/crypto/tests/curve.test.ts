import { expect, test } from 'bun:test'
import { randomBytes } from 'crypto'

import { G, Point, POINT_BYTES, pointToString, stringToPoint } from '../curve'

test('Curve points can be represented as hex strings, or raw bytes', () => {
  const point = G.multiply(BigInt(12345))
  const hex = point.toHex()
  const bytes = point.toRawBytes()
  expect(hex).toBe('b4c1b3cdef7ba1bd94fa95c7b736622046ef663285813c2293c52c5f4f9fb011')
  expect(bytes.length).toBe(32)
})

test('can embed and extract strings into Curve points', () => {
  const message = 'hello world'
  const point = stringToPoint(message)
  const extracted = pointToString(point)
  expect(extracted).toBe(message)
})

test('embedding is non-deterministic', () => {
  const message = 'hello world'
  const point1 = stringToPoint(message).toHex()
  const point2 = stringToPoint(message).toHex()
  //   console.log({ point1, point2 })
  expect(point1).not.toBe(point2)

  // But the first few bytes should match
  const initial = '1668656c6c6f20776f726c64'
  expect(point1.slice(0, initial.length)).toBe(initial)
  expect(point2.slice(0, initial.length)).toBe(initial)
})

test("Points' first bit must be 0", () => {
  // Why embed() needs to << our first bit

  // Helper: Check if a bytes array is a valid point on our curve
  const isValidPoint = (bytes: Uint8Array) => {
    try {
      Point.fromHex(bytes)
      return true
    } catch {
      return false
    }
  }

  // Generate 200 samples of random bytes
  const samples = Array.from({ length: 200 }, () => new Uint8Array(randomBytes(POINT_BYTES)))

  // Helper: Set the first bit to 0 or 1
  const setFirstBit = (zeroOrOne: number) => (bytes: Uint8Array) => {
    const copy = bytes.slice()
    copy[0] = (copy[0] & 0xfe) | zeroOrOne
    return copy
  }

  const bitOffSamples = samples.map(setFirstBit(0))
  const bitOnSamples = samples.map(setFirstBit(1))

  // We expect some of the first-bit-off random bytes to be valid points
  expect(bitOffSamples.filter(isValidPoint).length).toBeGreaterThan(0)
  expect(bitOffSamples.length).toBe(200)

  // But 0 of 200 when the first bit is on
  expect(bitOnSamples.filter(isValidPoint).length).toBe(0)
  expect(bitOnSamples.length).toBe(200)
})
