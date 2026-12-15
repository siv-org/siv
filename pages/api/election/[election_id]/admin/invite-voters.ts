import { NextApiRequest, NextApiResponse } from 'next'
import { safeOrigin } from 'src/_shared/safeOrigin'
import { isProAdmin } from 'src/admin/isProAdmin'
import throat from 'throat'

import { firebase } from '../../../_services'
import { buildSubject, send_invitation_email } from '../../../invite-voters'
import { checkJwtOwnsElection } from '../../../validate-admin-jwt'

export type QueueLog = { result: string; time: Date }

export default async (req: NextApiRequest, res: NextApiResponse) => {
  const { election_id } = req.query as { election_id: string }
  const { voters } = req.body

  // Confirm they're a valid admin that created this election
  const jwt = await checkJwtOwnsElection(req, res, election_id)
  if (!jwt.valid) return

  // Pro feature check
  if (!isProAdmin(jwt)) return res.status(402).json({ error: 'Email invitations require a Pro plan.' })

  const origin = safeOrigin(req)
  if (typeof origin !== 'string') return res.status(500).json(origin)

  // Lookup election title and custom invitation text
  const electionDoc = firebase.firestore().collection('elections').doc(election_id)
  const { custom_email_headerbar, custom_invitation_text, election_manager, election_title } = (
    await electionDoc.get()
  ).data() as {
    custom_email_headerbar?: string
    custom_invitation_text?: string
    election_manager?: string
    election_title?: string
  }

  // Email each voter their auth token
  await Promise.all(
    voters.map(
      throat(10, async (email: string) => {
        // Lookup voter info
        const voter_doc = electionDoc.collection('voters').doc(email)
        const voter = await voter_doc.get()
        if (!voter.exists) return { error: `Can't find voter ${email}` }
        const { auth_token, invite_queued } = { ...voter.data() } as { auth_token: string; invite_queued?: QueueLog[] }

        const link = `${origin}/election/${election_id}/vote?auth=${auth_token}`
        // const link = `https://siv.org/election/${election_id}/vote?auth=${auth_token}`

        return send_invitation_email({
          custom_email_headerbar,
          custom_text: custom_invitation_text,
          from: election_manager,
          link,
          subject_line: buildSubject(election_title),
          tag: `invite-voter-${election_id}`,
          voter: email,
        }).then((result) => {
          console.log(email, result)
          return Promise.all([
            // Store queued_log in DB
            voter_doc.update({ invite_queued: [...(invite_queued || []), { result, time: new Date() }] }),

            // Wait at least a second before starting next Mailgun send
            new Promise((res) => setTimeout(res, 1000)),
          ])
        })
      }),
    ),
  ).catch((error) => {
    console.log('🟥 Error sending voter invitations:', error)
    throw res.status(400).json({ error: error.message || JSON.stringify(error) })
  })

  return res.status(201).json({ message: 'Done' })
}
