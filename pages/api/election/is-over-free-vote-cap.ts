import { isProAdmin } from 'src/admin/isProAdmin'

import { firebase, pushover } from '../_services'

export const FREE_VOTE_CAP = 50

export const FREE_VOTE_CAP_MESSAGE = `This election has reached the Free plan limit of ${FREE_VOTE_CAP} votes. Contact the election administrator.`

type ElectionCapFields = {
  cached_creator_plan?: 'free' | 'pro'
  creator?: string
  num_votes?: number
}

/** Returns `true` when a free admin hits their election vote cap.
 * TODO: Update the stamp on account upgrade, and refresh their JWT cookie (it still holds the old plan). */
export async function isOverFreeVoteCap(
  election: ElectionCapFields,
  electionDoc: { update: (data: { cached_creator_plan: 'free' | 'pro' }) => Promise<unknown> },
) {
  // Skip if under the cap
  if ((election.num_votes || 0) < FREE_VOTE_CAP) return false

  // Skip if already checked
  if (election.cached_creator_plan === 'pro') return false
  if (election.cached_creator_plan === 'free') return true

  // Extra guard for missing .creator field
  // Should never happen, so warn if it does
  if (!election.creator) {
    await pushover('Free vote cap: election missing creator', JSON.stringify(election))
    return false // fail open
  }

  // Lookup the admin
  const admin = (await firebase.firestore().collection('admins').doc(election.creator).get()).data()
  const isFree = !isProAdmin(admin)

  // Stamp the election so later voters skip the extra read.
  await electionDoc.update({ cached_creator_plan: isFree ? 'free' : 'pro' }).catch(() => {})

  return isFree
}
