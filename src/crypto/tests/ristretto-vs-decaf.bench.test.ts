import { decaf448 } from '@noble/curves/ed448.js'
import { ristretto255 } from '@noble/curves/ed25519.js'
import { CURVE as LegacyCURVE, RistrettoPoint as LegacyRP } from '@noble/ed25519'
import { expect, test } from 'bun:test'
import { randomBytes } from 'crypto'

/*
Microbench: Ristretto255 vs Decaf448 for SIV's hot path ops.

Not a migration — standalone via @noble/curves (+ current @noble/ed25519 for apples-to-apples
with production). Skipped in normal unit runs; enable with:
  BENCH=1 bun test src/crypto/tests/ristretto-vs-decaf.bench.test.ts

Ops mirror encrypt / reencrypt-shuffle costs (scalar mul dominates). Full Neff ZK proof is
omitted: it's curve-agnostic mul/add volume on top of shuffle; scale roughly with the mul ratio.
*/

type PointOps<P> = { add: (other: P) => P; multiply: (scalar: bigint) => P }

type Row = { curve: string; ms: number; n: number; op: string; perOpUs: number }

function benchCurve<P extends PointOps<P>>(name: string, G: P, order: bigint): Row[] {
  const MUL_ROUNDS = 200
  const ENCRYPT_ROUNDS = 100
  const SHUFFLE_N = 50 // ballots — trustee shuffle scale sample
  const SHUFFLE_ROUNDS = 5
  const rows: Row[] = []
  const scalars = Array.from({ length: MUL_ROUNDS }, () => randomScalar(order))

  // BASE mul benefits from wNAF tables after warmup — optimistic lower bound
  const baseMulMs = timeMs(() => {
    for (const s of scalars) G.multiply(s)
  }, 5)
  rows.push(row(name, `BASE mul ×${MUL_ROUNDS}`, baseMulMs, MUL_ROUNDS))

  // Arbitrary-point mul = typical cost for pk·r / proof generators
  const pts = Array.from({ length: MUL_ROUNDS }, () => G.multiply(randomScalar(order)))
  const arbMulMs = timeMs(() => {
    for (let i = 0; i < MUL_ROUNDS; i++) pts[i].multiply(scalars[i])
  }, 5)
  rows.push(row(name, `arbitrary mul ×${MUL_ROUNDS}`, arbMulMs, MUL_ROUNDS))

  const pk = G.multiply(randomScalar(order))
  const msgs = Array.from({ length: ENCRYPT_ROUNDS }, () => G.multiply(randomScalar(order)))
  const rs = Array.from({ length: ENCRYPT_ROUNDS }, () => randomScalar(order))
  const encMs = timeMs(() => {
    for (let i = 0; i < ENCRYPT_ROUNDS; i++) encryptOnce(G, pk, msgs[i], rs[i])
  }, 5)
  rows.push(row(name, `ElGamal encrypt ×${ENCRYPT_ROUNDS}`, encMs, ENCRYPT_ROUNDS))

  const ballots = Array.from({ length: SHUFFLE_N }, () =>
    encryptOnce(G, pk, G.multiply(randomScalar(order)), randomScalar(order)),
  )
  const reenc = Array.from({ length: SHUFFLE_N }, () => randomScalar(order))
  const shuffleMs = timeMs(() => {
    reencryptShuffle(G, pk, ballots, reenc)
  }, SHUFFLE_ROUNDS)
  rows.push(row(name, `reencrypt shuffle n=${SHUFFLE_N}`, shuffleMs, SHUFFLE_N))

  return rows
}

function encryptOnce<P extends PointOps<P>>(G: P, pk: P, msg: P, r: bigint) {
  // encrypted = msg + pk·r ; lock = G·r
  return { encrypted: msg.add(pk.multiply(r)), lock: G.multiply(r) }
}

function median(ms: number[]): number {
  const s = [...ms].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

function randomScalar(order: bigint): bigint {
  // Rejection sample in (0, order) — same idea as pick_random_bigint
  const bytes = Math.ceil(order.toString(2).length / 8)
  for (;;) {
    const n = BigInt('0x' + Buffer.from(randomBytes(bytes)).toString('hex'))
    if (n > BigInt(0) && n < order) return n
  }
}

function reencryptShuffle<P extends PointOps<P>>(G: P, pk: P, ciphers: { encrypted: P; lock: P }[], rs: bigint[]) {
  // permute identity (order doesn't affect mul count); 2 muls + 2 adds per ballot
  return ciphers.map((c, i) => ({
    encrypted: c.encrypted.add(pk.multiply(rs[i])),
    lock: c.lock.add(G.multiply(rs[i])),
  }))
}

function row(curve: string, op: string, ms: number, n: number): Row {
  return { curve, ms: +ms.toFixed(3), n, op, perOpUs: +((ms * 1000) / n).toFixed(1) }
}

function timeMs(fn: () => void, rounds: number): number {
  const samples: number[] = []
  // warmup
  for (let i = 0; i < Math.min(3, rounds); i++) fn()
  for (let i = 0; i < rounds; i++) {
    const t0 = performance.now()
    fn()
    samples.push(performance.now() - t0)
  }
  return median(samples)
}

test.skipIf(!process.env.BENCH)('bench: ristretto255 vs decaf448 hot ops', () => {
  const legacyBytes = LegacyRP.BASE.toRawBytes().length
  const curvesBytes = ristretto255.Point.BASE.toBytes().length
  const decafBytes = decaf448.Point.BASE.toBytes().length

  const rows = [
    ...benchCurve('ristretto255 (@noble/ed25519 prod)', LegacyRP.BASE, LegacyCURVE.l),
    ...benchCurve('ristretto255 (@noble/curves)', ristretto255.Point.BASE, ristretto255.Point.Fn.ORDER),
    ...benchCurve('decaf448 (@noble/curves)', decaf448.Point.BASE, decaf448.Point.Fn.ORDER),
  ]

  // Summary table
  console.log('\n=== Ristretto255 vs Decaf448 ===')
  console.log(`point encoding bytes: ristretto255=${curvesBytes}, decaf448=${decafBytes}`)
  console.log(
    'order bits:',
    `ristretto=${ristretto255.Point.Fn.ORDER.toString(2).length}, decaf=${decaf448.Point.Fn.ORDER.toString(2).length}`,
  )
  console.table(rows)

  const pick = (curvePrefix: string, opPrefix: string) => {
    const found = rows.find((r) => r.curve.startsWith(curvePrefix) && r.op.startsWith(opPrefix))
    if (!found) throw new Error(`missing row: ${curvePrefix} / ${opPrefix}`)
    return found
  }

  const ratios: Record<string, number> = {}
  for (const op of ['BASE mul', 'arbitrary mul', 'ElGamal encrypt', 'reencrypt shuffle']) {
    const a = pick('ristretto255 (@noble/ed25519', op)
    const b = pick('decaf448', op)
    ratios[`${op} (decaf / prod ristretto)`] = +(b.ms / a.ms).toFixed(2)
  }
  console.log('slowdown vs production @noble/ed25519 Ristretto:')
  console.table(ratios)

  // Sanity: both curves produce distinct encodings / non-trivial work
  expect(decafBytes).toBe(56)
  expect(curvesBytes).toBe(32)
  expect(legacyBytes).toBe(32)
  expect(pick('decaf448', 'arbitrary mul').ms).toBeGreaterThan(0)
  expect(pick('ristretto255 (@noble/ed25519', 'arbitrary mul').ms).toBeGreaterThan(0)
})
