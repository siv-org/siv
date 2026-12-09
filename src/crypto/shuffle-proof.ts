import { modPow } from 'bigint-mod-arith'

import { bigint_from_seed } from './bigint-from-seed'
import { bytesToHex } from './bytes-to-hex'
import { CURVE_ORDER, G, invert, mod, Point, random_bigint, sum_bigints, sum_points } from './curve'
import { sha256 } from './sha256'

export const SHUFFLE_PROOF_VERSION = 3 as const

export type SequencesOfPairs = ElGamalPair[]

export type Shuffle_Proof = {
  As: Point[]
  Cs: Point[]
  Ds: Point[]
  Gamma: Point
  H: Point // Public_Threshold_Key aka Encryption_Address
  Lambda1: Point
  Lambda2: Point
  sigmas: bigint[]
  simple_shuffle_proof: Simple_Shuffle_Proof
  tau: bigint
  Us: Point[]
  version: typeof SHUFFLE_PROOF_VERSION
  Ws: Point[]
}

export type Simple_Shuffle_Proof = {
  alphas: bigint[]
  Gamma: Point
  Thetas: Point[]
  Xs: Point[]
  Ys: Point[]
}

type ElGamalPair = { c1: Point; c2: Point }

export async function generate_shuffle_proof(
  inputs: SequencesOfPairs,
  outputs: SequencesOfPairs,
  reencrypts: bigint[],
  permutes: number[],
  H: Point,
): Promise<Shuffle_Proof> {
  // All 4 input arrays need the same length
  const { length } = inputs
  if (outputs.length !== length || reencrypts.length !== length || permutes.length !== length) {
    throw new TypeError('Lengths mismatch')
  }

  // We'll use this permutation inverse a few times
  const permutation_inverse: number[] = []
  permutes.forEach((p, i) => (permutation_inverse[p] = i))

  // Prover generates lots of secret random values
  const us = inputs.map(random_bigint)
  const ws = inputs.map(random_bigint)
  const tau_0 = random_bigint()

  const as = inputs.map(random_bigint)
  const gamma = random_bigint()

  // Prover projects all these into p space
  const Us = us.map((u) => G.multiply(u))
  const Ws = ws.map((w) => G.multiply(mod(gamma * w)))
  const As = as.map((a) => G.multiply(a))
  const Cs = As.map((_, i) => As[permutes[i]].multiply(gamma))
  const Gamma = G.multiply(gamma)

  // Prover calculates... some things
  const sum = sum_bigints(ws.map((w, i) => w * reencrypts[permutes[i]]))

  const product1 = sum_points(inputs.map(({ c1 }, i) => c1.multiply(mod(ws[permutation_inverse[i]] - us[i]))))
  const Lambda1 = G.multiply(mod(tau_0 + sum)).add(product1)

  const product2 = sum_points(inputs.map(({ c2 }, i) => c2.multiply(mod(ws[permutation_inverse[i]] - us[i]))))
  const Lambda2 = H.multiply(mod(tau_0 + sum)).add(product2)

  // Replace Verifier's rho randoms with deterministic PRNG
  const prng = await make_prng(inputs, outputs, H)
  const rhos = await prng.rhos(As, Cs, Us, Ws, Gamma, Lambda1, Lambda2)

  const bs = rhos.map((rho, i) => mod(rho - us[i]))
  const ds = inputs.map((_, i) => mod(gamma * bs[permutes[i]]))
  const Ds = ds.map((d) => G.multiply(d))

  // Challenger sends another deterministic PRNG value
  const lambda = await prng.lambda(Ds)

  const rs = as.map((a, i) => mod(a + lambda * bs[i]))
  const ss = rs.map((_, i) => mod(gamma * rs[permutes[i]]))
  const sigmas = ws.map((sigma, i) => mod(sigma + bs[permutes[i]]))

  const tau = mod(sum_bigints(bs.map((b, i) => b * reencrypts[i])) - tau_0)

  const simple_shuffle_proof = await generate_simple_shuffle_proof(rs, ss, gamma, prng)

  return {
    As,
    Cs,
    Ds,
    Gamma,
    H,
    Lambda1,
    Lambda2,
    sigmas,
    simple_shuffle_proof,
    tau,
    Us,
    version: SHUFFLE_PROOF_VERSION,
    Ws,
  }
}

export async function verify_shuffle_proof(
  inputs: SequencesOfPairs,
  outputs: SequencesOfPairs,
  { As, Cs, Ds, Gamma, H, Lambda1, Lambda2, sigmas, simple_shuffle_proof, tau, Us, version, Ws }: Shuffle_Proof,
  election_public_key: Point,
  { debug } = { debug: false },
): Promise<boolean> {
  if (version !== SHUFFLE_PROOF_VERSION)
    throw new Error(`Unsupported shuffle proof version: ${version ?? 'missing'} (need ${SHUFFLE_PROOF_VERSION})`)

  // Don't trust H from the proof — verify it against the election's public key
  if (!H.equals(election_public_key)) return false

  // Fail immediately if lengths don't match
  const { length } = inputs
  if (
    outputs.length !== length ||
    As.length !== length ||
    Cs.length !== length ||
    Us.length !== length ||
    Ws.length !== length ||
    Ds.length !== length ||
    sigmas.length !== length
  )
    return false

  const log = debug ? console.log : () => {}

  // Recalculate Deterministic PRNG values
  const prng = await make_prng(inputs, outputs, H)
  const rhos = await prng.rhos(As, Cs, Us, Ws, Gamma, Lambda1, Lambda2)
  log(`rhos = ${rhos.join(', ')}`)
  const lambda = await prng.lambda(Ds)
  log(`lambda = ${lambda}`)

  const Bs = rhos.map((rho, i) => G.multiplyUnsafe(rho).subtract(Us[i]))

  const Rs = As.map((A, i) => A.add(Bs[i].multiplyUnsafe(lambda)))
  const Ss = Cs.map((C, i) => C.add(Ds[i].multiplyUnsafe(lambda)))

  log(`Rs = ${Rs.join(', ')}`)
  log(`Ss = ${Ss.join(', ')}`)

  // Check all the simple_shuffle_proof values match
  if (!Gamma.equals(simple_shuffle_proof.Gamma)) return false
  if (Rs.length !== simple_shuffle_proof.Xs.length) return false
  if (Ss.length !== simple_shuffle_proof.Ys.length) return false
  if (!Rs.every((R, i) => R.equals(simple_shuffle_proof.Xs[i]))) return false
  if (!Ss.every((S, i) => S.equals(simple_shuffle_proof.Ys[i]))) return false
  log('all simple_shuffle_proof values match')

  if (!(await verify_simple_shuffle_proof(simple_shuffle_proof, prng))) return false
  log('simple_shuffle_proof is valid')

  const Phi1 = outputs.reduce(
    (accum, output, i) =>
      accum.add(output.c1.multiplyUnsafe(sigmas[i])).add(inputs[i].c1.multiplyUnsafe(mod(-rhos[i]))),
    Point.ZERO,
  )

  const Phi2 = outputs.reduce(
    (accum, output, i) =>
      accum.add(output.c2.multiplyUnsafe(sigmas[i])).add(inputs[i].c2.multiplyUnsafe(mod(-rhos[i]))),
    Point.ZERO,
  )

  // Sigma equality checks
  if (
    !sigmas.every((sigma, i) => {
      const left = Gamma.multiplyUnsafe(sigma)
      const right = Ws[i].add(Ds[i])
      log(`Sigma ${i}: ${left} ==? ${right}`)
      return left.equals(right)
    })
  ) {
    return false
  }

  // Lambda equality checks
  {
    const left = Lambda1.add(G.multiplyUnsafe(tau))
    const right = Phi1
    log(`Lambda1: ${left} ==? ${right}`)
    if (!left.equals(right)) return false
  }

  {
    const left = Lambda2.add(H.multiplyUnsafe(tau))
    const right = Phi2
    log(`Lambda2: ${left} ==? ${right}`)
    if (!left.equals(right)) return false
  }

  return true
}

async function digest(s: string) {
  return bytesToHex(new Uint8Array(await sha256(s)))
}

// based on http://www.cs.tau.ac.il/~fiat/crypt07/papers/neff.pdf
// g - prime group generator
// x - k-length array
// y - k-length array
// pi - permutation array
// gamma - exponent
// X[i] = g.modPow(x[i], p)
// Y[i] = g.modPow(y[i], p)
// Y[i] = X[pi[i]]^gamma
async function generate_simple_shuffle_proof(
  xs: bigint[],
  ys: bigint[],
  gamma: bigint,
  prng: Awaited<ReturnType<typeof make_prng>>,
): Promise<Simple_Shuffle_Proof> {
  const k = xs.length

  const Xs = xs.map((x) => G.multiply(x))
  const Ys = ys.map((y) => G.multiply(y))

  // SSA. 1. V generates a random t ∈ Zq and gives t to P as a challenge.
  const t = await prng.t(Xs, Ys)

  // console.log(`t = ${t}`)

  // SSA. 2.
  const x_hats = xs.map((x) => mod(x - t))
  const y_hats = ys.map((y) => mod(y - mod(gamma * t)))

  // console.log(`x_hats = ${x_hats}, y_hats = ${y_hats}`)
  // console.log(
  //   `X_hats = ${x_hats.map((x_hat) => G.multiply(x_hat))}, Y_hats = ${y_hats.map((y_hat) =>
  //     G.multiply(y_hat),
  //   )}`,
  // )

  const thetas = new Array(2 * k - 1).fill('').map(random_bigint)

  // console.log(`thetas = ${thetas}`)

  const Thetas = thetas.map((theta, i) => {
    if (i === 0) return G.multiply(mod(-theta * y_hats[0]))
    if (i < k) return G.multiply(mod(thetas[i - 1] * x_hats[i] - theta * y_hats[i]))
    if (i < 2 * k - 1) return G.multiply(mod(gamma * thetas[i - 1] - theta))
    throw new Error('count mismatch')
  })
  Thetas.push(G.multiply(mod(gamma * thetas[2 * k - 2])))

  // SSA. 3. V generates a random challenge c ∈ Zq and reveals it to P
  const c = await prng.c(Thetas)

  // console.log(`c = ${c}`)

  // SSA. 4. P computes 2k − 1 elements, α1, . . . , α2k−1, of Zq
  let product = BigInt(1) // intermediate value
  const alphas = thetas.map((theta, i) => {
    let multiplicand: bigint
    if (i < k) {
      product = mod(product * x_hats[i] * invert(y_hats[i]))
      multiplicand = product
    } else {
      multiplicand = modPow(gamma, mod(BigInt(i - 2 * k)), CURVE_ORDER)
    }
    return mod(theta + c * multiplicand)
  })

  // 2nd way to calculate alphas
  // var prod = big(1)
  // for (var i = k - 2; i >= 0; i--) {
  //     prod = prod.multiply(y_hat[i + 1]).multiply(x_hat[i + 1].modInverse(q)).mod(q)
  //     alpha[i] = theta[i]
  //       .add(c.multiply(gamma.modPow(big(-k).mod(q.subtract(big(1))), q)).multiply(prod))
  //       .mod(q)
  // }

  // var add_me = big(1).subtract(big(2).multiply(big(k)))
  // for (var i = k - 1; i < 2*k - 1; i++) {
  //     alpha[i] = theta[i]
  //       .add(c.multiply(gamma.modPow(big(i).add(add_me).mod(q.subtract(big(1))), q)))
  //       .mod(q)
  // }

  return {
    alphas,
    Gamma: G.multiply(gamma),
    Thetas,
    Xs,
    Ys,
  }
}

/** Fiat–Shamir deterministic PRNG challenge integers.
Bind H+inputs+outputs once, derive rho_i from digest||i,
chain prior messages into lambda/t/c, distinct labels per challenge.
Compress to a fixed-size digest after each step so hashing stays O(n), not O(n²). */
async function make_prng(
  inputs: SequencesOfPairs,
  outputs: SequencesOfPairs,
  H: Point,
): Promise<{
  c: (Thetas: Point[]) => Promise<bigint>
  lambda: (Ds: Point[]) => Promise<bigint>
  rhos: (
    As: Point[],
    Cs: Point[],
    Us: Point[],
    Ws: Point[],
    Gamma: Point,
    Lambda1: Point,
    Lambda2: Point,
  ) => Promise<bigint[]>
  t: (Xs: Point[], Ys: Point[]) => Promise<bigint>
}> {
  const flat = (ps: ElGamalPair[]) => ps.flatMap(({ c1, c2 }) => [c1, c2])
  let prior = await digest([H, ...flat(inputs), ...flat(outputs)].join(','))

  const challenge = async (label: string, parts: Point[]) => {
    const d = await digest([label, prior, ...parts].join(','))
    prior = d
    return bigint_from_seed(d)
  }

  return {
    c: (Thetas) => challenge('shuffle_proof.c', Thetas),
    lambda: (Ds) => challenge('shuffle_proof.lambda', Ds),
    rhos: async (As, Cs, Us, Ws, Gamma, Lambda1, Lambda2) => {
      const d = await digest(
        ['shuffle_proof.rhos', prior, ...As, ...Cs, ...Us, ...Ws, Gamma, Lambda1, Lambda2].join(','),
      )
      prior = d
      return Promise.all(As.map((_, i) => bigint_from_seed(`${d},${i}`)))
    },
    t: (Xs, Ys) => challenge('shuffle_proof.t', [...Xs, ...Ys]),
  }
}

async function verify_simple_shuffle_proof(
  { alphas, Gamma, Thetas, Xs, Ys }: Simple_Shuffle_Proof,
  prng: Awaited<ReturnType<typeof make_prng>>,
) {
  // console.log('Beginning verify_simple_shuffle_proof...')

  const k = Xs.length

  // SSA. 1. V generates a random t ∈ Zq and gives t to P as a challenge.
  const t = await prng.t(Xs, Ys)

  // console.log(`t = ${t}`)

  // SSA. 3. V generates a random challenge c ∈ Zq and reveals it to P
  const c = await prng.c(Thetas)

  // console.log(`c = ${c}`)

  // SSA. 5. V computes
  const U = G.multiplyUnsafe(mod(-t))
  const W = Gamma.multiplyUnsafe(mod(-t))

  // console.log(`U = ${U}, W = ${W}`)

  const X_hats = Xs.map((X) => X.add(U))
  const Y_hats = Ys.map((Y) => Y.add(W))
  // console.log(`X_hats = ${X_hats}, Y_hats = ${Y_hats}`)

  // and checks each of the following 2k equations:
  for (let i = 0; i < k; i += 1) {
    const left = X_hats[i].multiplyUnsafe(i === 0 ? c : alphas[i - 1]).add(Y_hats[i].multiplyUnsafe(mod(-alphas[i])))
    const right = Thetas[i]
    // console.log(`left = ${left}, right = ${right}`)
    if (!left.equals(right)) return false
  }

  // console.log('halfway there..')

  for (let i = k; i < 2 * k; i += 1) {
    const left = Gamma.multiplyUnsafe(alphas[i - 1]).add(G.multiplyUnsafe(mod(i < 2 * k - 1 ? -alphas[i] : -c)))
    const right = Thetas[i]
    // console.log(`left = ${left}, right = ${right}`)
    if (!left.equals(right)) return false
  }

  // console.log('Simple shuffle proof passed')

  return true
}
