import { mapValues } from 'lodash'

import { AsyncReturnType } from './async-return-type'
import { Point } from './curve'
import { generate_partial_decryption_proof } from './threshold-keygen'

export const stringifyPartial = (proof: AsyncReturnType<typeof generate_partial_decryption_proof>) =>
  mapValues(proof, String)

export const destringifyPartial = (
  proof: ReturnType<typeof stringifyPartial>,
): AsyncReturnType<typeof generate_partial_decryption_proof> => ({
  LR: Point.fromHex(proof.LR),
  O: BigInt(proof.O),
  R: Point.fromHex(proof.R),
})
