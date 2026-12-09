import { decaf448 } from '@noble/curves/ed448.js'
import { RistrettoPoint } from '@noble/ed25519'
import { expect, test } from 'bun:test'
import { randomBytes } from 'crypto'

test('embed valid-encoding rate: Ristretto255 (~12.5%) vs Decaf448 (~50%)', () => {
  /** Count how often random bytes (with an even first byte, as in curve.ts embed()) decode to a valid point */
  function validEncodingRate(byteLength: number, decode: (bytes: Uint8Array) => unknown) {
    const TRIALS = 2000

    let valid = 0
    for (let i = 0; i < TRIALS; i++) {
      const bytes = new Uint8Array(randomBytes(byteLength))
      bytes[0] &= 0xfe // clear LSB, same effect as (length << 1) in curve.ts
      try {
        decode(bytes)
        valid++
      } catch {
        continue
      }
    }
    return valid / TRIALS
  }

  const ristrettoRate = validEncodingRate(32, (b) => RistrettoPoint.fromHex(b)) // ~12.5%
  const decafRate = validEncodingRate(56, (b) => decaf448.Point.fromBytes(b)) // ~50%

  // Wide bounds so random flakiness is very rare (< 1 / 1M)
  expect(ristrettoRate).toBeGreaterThan(0.08)
  expect(ristrettoRate).toBeLessThan(0.2)

  expect(decafRate).toBeGreaterThan(0.4)
  expect(decafRate).toBeLessThan(0.6)
})
