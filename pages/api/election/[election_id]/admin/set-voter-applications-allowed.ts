import { NextApiRequest, NextApiResponse } from 'next'
import { isProAdmin } from 'src/admin/isProAdmin'

import { firebase } from '../../../_services'
import { checkJwtOwnsElection } from '../../../validate-admin-jwt'

export default async (req: NextApiRequest, res: NextApiResponse) => {
  const { voter_applications_allowed } = req.body
  const { election_id } = req.query as { election_id: string }

  // Confirm they're a valid admin that created this election
  const jwt = await checkJwtOwnsElection(req, res, election_id)
  if (!jwt.valid) return

  // Free admins keep public link always-on
  if (!isProAdmin(jwt) && !voter_applications_allowed)
    return res.status(402).json({ error: 'Free accounts cannot disable the public election link.' })

  // Store in db
  await firebase.firestore().collection('elections').doc(election_id).update({ voter_applications_allowed })

  return res.status(201).json({ message: 'Saved voter_applications_allowed' })
}
