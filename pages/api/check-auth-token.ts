import { NextApiRequest, NextApiResponse } from 'next'
import { exampleAuthToken } from 'src/vote/EnterAuthToken'
import { format } from 'timeago.js'

import { firebase, pushover } from './_services'
import { withApiErrorLogs } from './_with-api-error-logs'
import { FREE_VOTE_CAP_MESSAGE, isOverFreeVoteCap } from './election/is-over-free-vote-cap'

export default withApiErrorLogs(async (req: NextApiRequest, res: NextApiResponse) => {
  const { auth, election_id } = req.body

  await validateAuthToken(auth, election_id, {
    fail: (message) => res.status(400).send(message),
    pass: (message) => res.status(200).send(message),
  })
})

type Response = (message: string) => void

export async function validateAuthToken(
  auth: string,
  election_id: string,
  { fail, pass }: { fail: Response; pass: Response },
) {
  // Begin preloading these docs
  const electionDoc = firebase.firestore().collection('elections').doc(election_id)
  const getElection = electionDoc.get()
  const voters = electionDoc.collection('voters').where('auth_token', '==', auth).get()
  const votes = electionDoc.collection('votes').where('auth', '==', auth).get()

  // Did they send us an Auth Token?
  if (!auth) return fail('Missing Auth Token. Only registered voters are allowed to vote.')

  // Is Auth token malformed?
  if (!/^[0-9a-f]{10}$/.test(auth) && auth !== 'link') return fail('Malformed Auth Token.')

  // Did they send us an Election ID?
  if (!election_id) return fail('Missing Election ID.')

  // Is election_id in DB?
  const election = await getElection
  if (!election.exists) return fail('Unknown Election ID. It may have been deleted.')

  const electionData = election.data()
  if (electionData?.stop_accepting_votes) return fail('The election administrator has stopped accepting new votes.')

  // Is this auth=link?
  if (auth === 'link') {
    if (!electionData?.voter_applications_allowed) return fail('The election admin turned off voting via public link.')

    // Cap free plan votes at limit
    if (await isOverFreeVoteCap(electionData || {}, electionDoc)) return fail(FREE_VOTE_CAP_MESSAGE)

    return pass('link_active')
  }

  // Is there a voter w/ this Auth Token?
  const [voter] = (await voters).docs
  if (!voter) {
    if (auth !== exampleAuthToken)
      if (auth !== '1a2b3c4d5e')
        await pushover(
          'SIV auth token lookup miss',
          `election: ${election_id}\nbad auth: ${auth}\nPossible brute force attack?`,
        )

    if (customFailureMessages[election_id]) return fail(customFailureMessages[election_id])

    return fail('Invalid Auth Token.')
  }

  // Has Auth Token already been used?
  const [vote] = (await votes).docs
  if (vote) {
    const previous_at = new Date(vote.data().created_at?._seconds * 1000)
    return fail(`Vote already recorded. (${format(previous_at)})`)
  }

  // Has Auth Token been invalidated?
  if (voter.data().invalidated_at) return fail('This voter authorization token was invalidated.')

  // Passed all checks
  pass('Your Voter Authorization Token is valid.')
}

/** election_id: text */
const customFailureMessages: Record<string, string> = {
  '1764187291234': 'Invalid Voter Code — press Back button to try again.',
}
