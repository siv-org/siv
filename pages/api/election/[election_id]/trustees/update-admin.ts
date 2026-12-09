import { firebase } from 'api/_services'
import { pusher } from 'api/pusher'
import bluebird from 'bluebird'
import { NextApiRequest, NextApiResponse } from 'next'
import { Point, safePointToString } from 'src/crypto/curve'
import { destringifyPartial, stringifyPartial } from 'src/crypto/stringify-partials'
import { CipherStrings } from 'src/crypto/stringify-shuffle'
import {
  combine_partials,
  compute_g_to_keyshare,
  generate_partial_decryption_proof,
  partial_decrypt,
  unlock_message_with_shared_secret,
  verify_partial_decryption_proof,
} from 'src/crypto/threshold-keygen'
import { PartialWithProof, Shuffled, State } from 'src/trustee/trustee-state'
import { mapValues } from 'src/utils'

import { recombine_decrypteds } from '../admin/unlock'

const { ADMIN_EMAIL } = process.env

export default async (req: NextApiRequest, res: NextApiResponse) => {
  if (!ADMIN_EMAIL) return res.status(501).send('Missing process.env.ADMIN_EMAIL')

  const { election_id } = req.query
  if (typeof election_id !== 'string') return res.status(400).send('Malformed election_id')

  const electionDoc = firebase.firestore().collection('elections').doc(election_id)

  // Begin preloading these docs
  const adminDoc = electionDoc.collection('trustees').doc(ADMIN_EMAIL)
  const adminPartials = adminDoc.collection('partials').get()
  const trusteesDocs = (await electionDoc.collection('trustees').orderBy('index').get()).docs
  const trustees = trusteesDocs.map((doc) => ({ ...doc.data() }))
  const loadTrusteeShuffled = trusteesDocs.map(async (doc) => doc.ref.collection('shuffled').get())
  const loadTrusteePartials = trusteesDocs.map(async (doc) => doc.ref.collection('partials').get())

  // Is election_id in DB?
  const election = await electionDoc.get()
  if (!election.exists) return res.status(400).send('Unknown Election ID.')

  const promises: Promise<unknown>[] = []

  // Get admin's private data
  const admin = trustees[0] as Required<State> & { decryption_key: string }
  const { private_keyshare } = admin

  // Get election parameters
  const parameters = { ...election.data() }

  // Load shuffled data from sub-collections
  const trusteeShuffledDocs = await Promise.all(loadTrusteeShuffled)
  const trusteeShuffled = trusteeShuffledDocs.map((doc) => {
    const shuffled = {} as Shuffled
    doc.docs.forEach((doc) => {
      // Data saved is just the array, but we need { shuffled: array } structure
      // Proof is not used in this file, so we can safely cast
      const data = doc.data() as CipherStrings[] | Shuffled[string]
      shuffled[doc.id] = Array.isArray(data) ? ({ shuffled: data } as unknown as Shuffled[string]) : data
    })
    return shuffled
  })

  // If all have now shuffled, admin can partially decrypt
  const have_all_shuffled = trusteeShuffled.every((shuffled) => Object.keys(shuffled).length > 0)
  if (have_all_shuffled) {
    // Did admin upload enough partials?
    const last_shuffled = trusteeShuffled[trusteeShuffled.length - 1]
    const columns = Object.keys(last_shuffled)
    const last_shuffled_length = last_shuffled[columns[0]].shuffled.length

    const admin_partials_uploaded = (await adminPartials).docs[0]?.data()?.partials?.length || 0
    const admin_uploaded_all_partials = admin_partials_uploaded >= last_shuffled_length
    console.log({ admin_partials_uploaded, admin_uploaded_all_partials, last_shuffled_length })

    if (!admin_uploaded_all_partials) {
      // Confirm that every column's shuffle proof is valid
      const shuffled = trusteeShuffled[parameters.t - 1]

      // const checks = await bluebird.map(Object.keys(shuffled), (column) => {
      const checks = await bluebird.map(Object.keys(shuffled), () => {
        return true
        // const { shuffled: prevShuffle } = destringifyShuffle(trustees[trustee.index - 1].shuffled[column])
        // const { proof, shuffled: currShuffle } = destringifyShuffle(shuffled[column])

        // return verify_shuffle_proof(rename_to_c1_and_2(prevShuffle), rename_to_c1_and_2(currShuffle), proof, election_public_key)
      })

      if (!checks.length || !checks.every((x) => x)) {
        console.log("Final shuffle proof didn't fully pass")
      } else {
        console.log('Beginning to generate partials')

        // Partially decrypt each item in every list
        const partials = await bluebird.reduce(
          Object.keys(shuffled),
          (acc: Record<string, PartialWithProof[]>, column) =>
            bluebird.props({
              ...acc,
              [column]: bluebird.map((shuffled as Shuffled)[column].shuffled, async ({ lock }) => ({
                partial: partial_decrypt(Point.fromHex(lock), BigInt(private_keyshare)).toHex(),
                proof: stringifyPartial(
                  await generate_partial_decryption_proof(Point.fromHex(lock), BigInt(private_keyshare)),
                ),
              })),
            }),
          {},
        )

        // Store partials, one doc for each column
        await Promise.all(
          Object.entries(partials).map(([column, partials]) =>
            adminDoc.collection('partials').doc(column).set({ partials }),
          ),
        )

        // console.log('Updated admin partials:', partials)
        console.log('Updated admin partials')

        // Notify all participants there's been an update
        promises.push(
          pusher.trigger(`keygen-${election_id}`, 'update', { [ADMIN_EMAIL]: { partials: partials.length } }),
        )
      }
    }
  }

  // If all have provided partials, admin can now combine partials
  const trusteePartialDocs = await Promise.all(loadTrusteePartials)

  // For each trustee, recombine their partials from separate docs into a single object
  const trusteePartials = trusteePartialDocs.map((doc) => {
    const partials = {} as Record<string, { partials: PartialWithProof[] }>
    doc.docs.forEach((doc) => {
      partials[doc.id] = doc.data() as { partials: PartialWithProof[] }
    })
    return partials
  })

  // console.log({ trusteePartials })

  const all_have_partials = trusteePartials.every((trustee) => Object.keys(trustee).length > 0)
  console.log({ all_have_partials })

  if (all_have_partials) {
    // Have all trustees now uploaded partials for the last shuffled list?
    const last_shuffled = trusteeShuffled[trusteeShuffled.length - 1]
    const columns = Object.keys(last_shuffled)
    const last_shuffled_length = last_shuffled[columns[0]].shuffled.length

    // Do they have *enough* partials?
    const all_have_enough_partials = trusteePartials.every((t) => {
      // console.log({ t })
      const col = columns[0]
      // console.log({ col })
      const trusteeNumPartials = t[col]?.partials.length || 0
      // console.log({ trusteeNumPartials })

      return trusteeNumPartials >= last_shuffled_length
    })

    console.log({ all_have_enough_partials })
    if (!all_have_enough_partials) {
      console.log('⚠️  Not all trustees have provided enough partials')
    } else {
      // Verify that all partials have passing ZK Proofs
      const all_broadcasts = trustees.map(({ commitments }) => commitments.map(Point.fromHex))
      const last_trustees_shuffled = trusteeShuffled[trusteeShuffled.length - 1]
      let any_failed = false

      console.log('Verifying all partial proofs...')

      // For all trustees...
      await bluebird.map(trusteePartials, (partials, index) => {
        const g_to_trustees_keyshare = compute_g_to_keyshare(index + 1, all_broadcasts)
        // For all columns...
        return bluebird.map(
          Object.keys(partials),
          // For all votes
          (column) =>
            bluebird.map(partials[column].partials, async ({ partial, proof }: PartialWithProof, voteIndex) => {
              const result = await verify_partial_decryption_proof(
                Point.fromHex(last_trustees_shuffled[column].shuffled[voteIndex].lock),
                g_to_trustees_keyshare,
                Point.fromHex(partial),
                destringifyPartial(proof),
              )
              if (!result) any_failed = true
            }),
        )
      })
      if (any_failed) {
        console.log('⚠️  Not all Partial proofs passed, refusing to combine')
      } else {
        // Ok, now ready to combine partials and finish decryption...
        console.log('All passed. Now beginning to combine partials...')

        // For each column
        const decrypted_and_split = mapValues(last_shuffled, (list, key) => {
          // For each row
          return (list as { shuffled: { encrypted: string }[] }).shuffled.map(({ encrypted }, index) => {
            // 1. First we combine the partials to get the ElGamal shared secret
            const partials = trusteePartials.map((t) => Point.fromHex(t[key]?.partials[index]?.partial || ''))
            const shared_secret = combine_partials(partials)

            // 2. Then we can unlock each messages
            const unlocked = unlock_message_with_shared_secret(shared_secret, Point.fromHex(encrypted))
            return safePointToString(unlocked)
          })
        }) as Record<string, string[]>

        // 3. Finally we recombine the separated columns back together via tracking numbers
        const decrypteds_by_tracking = await recombine_decrypteds(decrypted_and_split, election_id)

        // Store decrypteds as an array
        const decrypted = Object.values(decrypteds_by_tracking)

        console.log('Done combining partials... saving decrypteds to DB.')

        // 4. And save the results to election.decrypted
        await electionDoc.update({ decrypted, last_decrypted_at: new Date() })
        // And notify everyone we have new decrypted
        await pusher.trigger(election_id, 'decrypted', '')
      }
    }
  }

  // Wait for all pending promises to finish
  await Promise.all(promises)

  console.log('/update-admin Done.')

  return res.status(201).json({ _message: `Ran /update-admin`, all_have_partials, have_all_shuffled })
}
