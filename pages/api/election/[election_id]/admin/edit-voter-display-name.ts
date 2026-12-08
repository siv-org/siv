import { NextApiRequest, NextApiResponse } from 'next'

import { firebase } from '../../../_services'
import { checkJwtOwnsElection } from '../../../validate-admin-jwt'

export default async (req: NextApiRequest, res: NextApiResponse) => {
  const { email, new_display_name } = req.body as { email?: string; new_display_name?: string }
  if (!email) return res.status(401).json({ error: 'email is required' })
  if (typeof new_display_name !== 'string') return res.status(401).json({ error: 'new_display_name is required' })

  const display_name = new_display_name.trim()
  const { election_id } = req.query as { election_id: string }

  // Confirm they're a valid admin that created this election
  const jwt = await checkJwtOwnsElection(req, res, election_id)
  if (!jwt.valid) return

  const voterRef = firebase.firestore().collection('elections').doc(election_id).collection('voters').doc(email)
  const voter_doc = await voterRef.get()
  if (!voter_doc.exists) return res.status(401).json({ error: `Can't find voter ${email}` })

  const voter_data = voter_doc.data() || {}
  const old_display_name = typeof voter_data.display_name === 'string' ? voter_data.display_name : ''
  if (display_name === old_display_name.trim())
    return res.status(401).json({ error: 'new_display_name must be different from current display_name' })

  // Store record of edit
  await voterRef.update({
    display_name,
    display_name_edits: [
      ...(voter_data.display_name_edits || []),
      { display_name: old_display_name, edited_at: new Date() },
    ],
  })

  return res.status(201).json({ message: 'Changed display name' })
}
