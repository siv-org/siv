import { generate_key_pair } from 'src/crypto/generate-key-pair'
import { mapValues } from 'src/utils'

import { firebase } from '../_services'

/** Server-only encryption key (empty trustees / Skip path). Sets threshold_public_key + SIV trustee. */
export async function mintServerEncryptionKey(election_id: string) {
  const { ADMIN_EMAIL } = process.env
  if (!ADMIN_EMAIL) throw new Error('Missing process.env.ADMIN_EMAIL')

  const pair = mapValues(generate_key_pair(), String)
  const threshold_public_key = pair.public_key
  const election = firebase.firestore().collection('elections').doc(election_id)

  await Promise.all([
    election.collection('trustees').doc(ADMIN_EMAIL).set({
      email: ADMIN_EMAIL,
      index: 0,
      name: 'The SIV Server',
      partial_decryption: 'stage = 12',
      private_keyshare: pair.decryption_key,
    }),
    election.update({ t: 1, threshold_public_key }),
  ])

  return threshold_public_key
}
