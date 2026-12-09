import { mapValues } from 'lodash'

import { AsyncReturnType } from './async-return-type'
import { Point } from './curve'
import { shuffleWithoutProof, shuffleWithProof } from './shuffle'
import { SHUFFLE_PROOF_VERSION } from './shuffle-proof'

export type CipherStrings = ReturnType<typeof stringifyShuffle>['shuffled'][0]
export function destringifyShuffle({
  proof,
  shuffled,
}: ReturnType<typeof stringifyShuffle>): AsyncReturnType<typeof shuffleWithProof> {
  const p = proof
  if (p.version !== SHUFFLE_PROOF_VERSION) {
    throw new Error(`Unsupported shuffle proof version: ${p.version ?? 'missing'} (need ${SHUFFLE_PROOF_VERSION})`)
  }
  const simple = p.simple_shuffle_proof
  return {
    proof: {
      As: p.As.map(Point.fromHex),
      Cs: p.Cs.map(Point.fromHex),
      Ds: p.Ds.map(Point.fromHex),
      Gamma: Point.fromHex(p.Gamma),
      H: Point.fromHex(p.H),
      Lambda1: Point.fromHex(p.Lambda1),
      Lambda2: Point.fromHex(p.Lambda2),
      sigmas: p.sigmas.map(BigInt),
      simple_shuffle_proof: {
        alphas: simple.alphas.map(BigInt),
        Gamma: Point.fromHex(simple.Gamma),
        Thetas: simple.Thetas.map(Point.fromHex),
        Xs: simple.Xs.map(Point.fromHex),
        Ys: simple.Ys.map(Point.fromHex),
      },
      tau: BigInt(p.tau),
      Us: p.Us.map(Point.fromHex),
      version: SHUFFLE_PROOF_VERSION,
      Ws: p.Ws.map(Point.fromHex),
    },
    shuffled: shuffled.map((r) => mapValues(r, Point.fromHex)),
  }
}

export function destringifyShuffleWithoutProof({
  shuffled,
}: ReturnType<typeof stringifyShuffleWithoutProof>): AsyncReturnType<typeof shuffleWithoutProof> {
  return { shuffled: shuffled.map((r) => mapValues(r, Point.fromHex)) }
}

export function stringifyShuffle({ proof, shuffled }: AsyncReturnType<typeof shuffleWithProof>) {
  const p = proof
  const simple = p.simple_shuffle_proof
  return {
    proof: {
      As: p.As.map(String),
      Cs: p.Cs.map(String),
      Ds: p.Ds.map(String),
      Gamma: String(p.Gamma),
      H: String(p.H),
      Lambda1: String(p.Lambda1),
      Lambda2: String(p.Lambda2),
      sigmas: p.sigmas.map(String),
      simple_shuffle_proof: {
        alphas: simple.alphas.map(String),
        Gamma: String(simple.Gamma),
        Thetas: simple.Thetas.map(String),
        Xs: simple.Xs.map(String),
        Ys: simple.Ys.map(String),
      },
      tau: String(p.tau),
      Us: p.Us.map(String),
      version: p.version,
      Ws: p.Ws.map(String),
    },
    shuffled: shuffled.map((r) => mapValues(r, String)),
  }
}

export function stringifyShuffleWithoutProof({ shuffled }: AsyncReturnType<typeof shuffleWithoutProof>) {
  return { shuffled: shuffled.map((r) => mapValues(r, String)) }
}
