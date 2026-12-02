import bluebird from 'bluebird'
import { validate } from 'email-validator'
import { NextApiRequest, NextApiResponse } from 'next'
import { safeOrigin } from 'src/_shared/safeOrigin'

import { firebase, pushover, sendEmail } from '../../../_services'
import { checkJwtOwnsElection } from '../../../validate-admin-jwt'

export default async (req: NextApiRequest, res: NextApiResponse) => {
  const { election_id } = req.query as { election_id?: string }

  // Check required params
  if (!election_id) return res.status(401).json({ error: `Missing election_id` })

  const election = firebase
    .firestore()
    .collection('elections')
    .doc(election_id as string)

  // Begin preloading all these docs
  const loadElection = election.get()
  const loadVoters = election.collection('voters').orderBy('index', 'asc').get()
  const loadVotes = election.collection('votes').get()

  // Confirm they're a valid admin that created this election
  const jwt = await checkJwtOwnsElection(req, res, election_id)
  if (!jwt.valid) return

  const origin = safeOrigin(req)
  if (typeof origin !== 'string') return res.status(500).json(origin)

  // Is election_id in DB?
  const electionDoc = await loadElection
  if (!electionDoc.exists) return res.status(400).json({ error: `Unknown Election ID: '${election_id}'` })

  const { election_manager, election_title } = {
    ...electionDoc.data(),
  } as {
    election_manager?: string
    election_title?: string
  }

  // Gather who's voted already
  const votesByAuth: Record<string, [boolean, string?]> = (await loadVotes).docs.reduce((acc, doc) => {
    const data = doc.data()
    return { ...acc, [data.auth]: [true, data.esignature] }
  }, {})

  // Eligible = voted with valid email; skip anyone already notified
  const toNotify: string[] = []
  let totalVoted = 0
  let alreadyNotified = 0
  ;(await loadVoters).docs.forEach((doc) => {
    const { auth_token, email, invalidated_at, notified_unlocked_at } = { ...doc.data() } as {
      auth_token: string
      email: string
      invalidated_at?: Date
      notified_unlocked_at?: unknown
    }

    if (!validate(email)) return
    if (invalidated_at) return
    if (!votesByAuth[auth_token]) return

    totalVoted++

    if (notified_unlocked_at) return alreadyNotified++

    toNotify.push(email)
  })

  // Notify each remaining voter
  let sent = 0
  try {
    await bluebird.map(
      toNotify,
      async (email: string) => {
        await sendEmail({
          from: election_manager,
          recipient: email,
          subject: 'Election Results Posted',
          tag: `notify-unlocked-${election_id}`,
          text: `<h2 style="margin: 0">Election Results Posted</h2>
          ${totalVoted} vote${totalVoted !== 1 ? 's' : ''} for "${election_title}" ha${
            totalVoted !== 1 ? 've' : 's'
          } been unlocked: ${origin}/election/${election_id}
          `,
        })
        await election.collection('voters').doc(email).update({ notified_unlocked_at: new Date() })
        sent++

        // Wait a second after sending to not overload Mailgun
        await new Promise((r) => setTimeout(r, 1000))
      },
      { concurrency: 10 },
    )
  } catch (error) {
    // Note: Server timeouts still can't reach this error handling, since the process is killed.
    // With 300s maxDuration, expected to timeout a bit below 3000 voters.

    const message = error instanceof Error ? error.message : String(error)
    const notified = alreadyNotified + sent
    const remaining = totalVoted - notified
    await election.update({ notified_unlocked: notified })
    await pushover(
      'notify-unlocked failed',
      `${election_title || election_id}\n[${election_id}] sent ${sent}, remaining ${remaining}\n${message}`,
    )
    return res.status(400).json({ error: message, remaining, sent })
  }

  // Store num notified on electionDoc
  await election.update({ notified_unlocked: totalVoted })

  return res.status(200).json({ remaining: 0, sent })
}
