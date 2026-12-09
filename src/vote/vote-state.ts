import { mapValues, merge, pick } from 'lodash-es'
import { Point, random_bigint, stringToPoint } from 'src/crypto/curve'
import { CipherStrings } from 'src/crypto/stringify-shuffle'

import { encrypt } from '../crypto/encrypt'
import { Item } from './storeElectionInfo'
import { generateTrackingNum } from './tracking-num'
import { useLocalStorageReducer } from './useLocalStorage'

export type State = VoteData & {
  auth_added_at?: string
  ballot_design?: Item[]
  ballot_design_finalized?: boolean
  custom_invitation_text?: string
  election_manager?: string
  election_title?: string
  esignature_requested?: boolean
  last_modified_at?: Date
  link_auth?: string
  previous_submissions?: (VoteData & { replaced_at: string })[]
  privacy_protectors_statements?: string
  public_key?: string
  // replacement_pub/privkey renamed to voter_pub/privkey. Safe to delete after 2026-09-29
  replacement_privkey?: string
  replacement_pubkey?: string
  submission_confirmation?: string
  voter_privkey?: string
  voter_pubkey?: string
}

type Map = Record<string, string>
type VoteData = {
  encoded: Map
  encrypted: Record<string, CipherStrings>
  plaintext: Map
  randomizer: Map
  submitted_at?: Date
  tracking?: string
}

/** Core state logic */
export function reducer(prev: State, payload: Map) {
  // Special handler for customizing verification number.
  // Re-encrypt under the new tracking, & archive prior
  if (payload.tracking && payload.tracking !== prev.tracking) {
    if (!prev.public_key) return fail(prev, 'prev.public_key')
    if (!prev.tracking) return fail(prev, 'prev.tracking')
    if (!prev.plaintext || !Object.keys(prev.plaintext).length) return fail(prev, 'prev.plaintext')

    return {
      ...prev,
      ...encryptSelections(prev.plaintext, payload.tracking, prev.public_key),
      last_modified_at: new Date(),
      previous_submissions: [
        ...(prev.previous_submissions || []),
        {
          ...pick(prev, ['encoded', 'encrypted', 'plaintext', 'randomizer', 'submitted_at', 'tracking']),
          replaced_at: new Date().toISOString(),
        },
      ],
      tracking: payload.tracking,
    }
  }

  // Public key just arrived (e.g. Privacy Protectors finalized since last visit)
  if (payload.public_key && !prev.public_key) {
    const next = { ...prev, ...payload }
    // Encrypt any waiting plaintext
    if (
      Object.keys(next.plaintext).length &&
      !Object.keys(next.encrypted).length // skip if ciphertext already exists
    ) {
      if (!next.tracking) next.tracking = generateTrackingNum()
      return { ...next, ...encryptSelections(next.plaintext, next.tracking, payload.public_key) }
    }
    return next
  }

  // Special handler for other election-info state updates
  // that don't require encryption
  if (
    payload.ballot_design ||
    payload.submitted_at ||
    payload.esigned_at ||
    payload.link_auth ||
    payload.voter_privkey ||
    payload.voter_pubkey
  ) {
    return { ...prev, ...payload }
  }

  // Merge in new state from payload
  const newState = merge({ ...prev }, { last_modified_at: new Date(), plaintext: payload })

  // Filter out empty values
  Object.keys(newState.plaintext).forEach((key) => {
    if (newState.plaintext[key] == '') {
      Object.keys(initState).forEach((group) => {
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- don't encrypt empty strings
        delete (newState as never)[group][key]
      })
    }
  })

  // Preview before Privacy Protectors finalized: keep plaintext, skip encryption
  if (!prev.public_key) return newState

  // Generate Verification number if needed
  if (!newState.tracking) newState.tracking = generateTrackingNum()

  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  return merge(newState, encryptSelections(newState.plaintext, newState.tracking, prev.public_key!))
}

function encryptSelections(plaintext: Map, tracking: string, public_key: string) {
  // Initialize empty dicts for intermediary steps
  const randomizer: Map = {}
  const encoded: Map = {}

  // For each key in plaintext
  const encrypted = mapValues(plaintext, (value, key) => {
    // Encode the string into an element of our Prime Order Group
    encoded[key] = stringToPoint(`${tracking}:${value}`).toHex()

    // Generate & store a randomizer
    const random = random_bigint()
    randomizer[key] = String(random)

    // Encrypt the encoded value w/ its randomizer
    const cipher = encrypt(Point.fromHex(public_key), random, Point.fromHex(encoded[key]))

    // Store the encrypted cipher as strings
    return mapValues(cipher, String)
  })
  return { encoded, encrypted, randomizer }
}

function fail(prev: State, item: string) {
  if (process.env.NODE_ENV !== 'test') {
    const msg = `Error: ${item} missing`
    console.error(msg, prev)
    alert(msg)
  }
  return prev
}

const initState = {
  encoded: {},
  encrypted: {},
  plaintext: {},
  randomizer: {},
}

/** Export consumable hook that returns [state, dispatch] */
export const useVoteState = (storage_key: string) => useLocalStorageReducer(storage_key, reducer, initState)
