import { expect, test } from 'bun:test'
import { range } from 'lodash'

import { bigint_from_seed } from '../bigint-from-seed'
import { CURVE_ORDER, G } from '../curve'

test('Deterministically generate a pseudorandom integer less than `max`, from a given `seed` string.', async () => {
  // Make multiple versions
  const bigints = await Promise.all(range(5).map(() => bigint_from_seed('foobar')))

  // Between zero & max (zero inclusive)
  expect(bigints[0]).toBeGreaterThanOrEqual(BigInt(0))
  expect(bigints[0]).toBeLessThan(CURVE_ORDER)

  // Determinism: Test all are the same value
  bigints.forEach((b) => {
    expect(b).toBe(bigints[0])
  })
})

test("Points implicitly cast .toHex() when .join()'d", () => {
  // If this breaks, Fiat-Shamir PRNGs could lose soundness, letting in invalid proofs.
  // So we explicitly test for it, to protect against future library updates or similar.
  const point = G.multiply(BigInt(12345))

  const explicitHex = point.toHex()
  const joined = [point, point].join(',')

  expect(joined).toBe(`${explicitHex},${explicitHex}`)
})

test('Point.toString() is stable and canonical', () => {
  // This test warns against changes in Point.toString(),
  // which would invalidate existing Fiat–Shamir proofs.
  const point = G.multiply(BigInt(12345))
  const expected =
    '248a826d2688dea6fe2b534ff851d82f735aa255b4e943816f6e5c77d94310a2013b52a13f2d596c93da30c50c312f22700d862d7bc02aa7'
  expect(point.toString()).toBe(expected)
})
