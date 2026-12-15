import { NextApiRequest, NextApiResponse } from 'next'

import { firebase } from '../_services'
import { setJWT } from '../admin-check-login-code'
import { checkJwt } from '../validate-admin-jwt'
import { sendAdminEmailVerification } from './send-email-verification'

export default async (req: NextApiRequest, res: NextApiResponse) => {
  // Auth required
  const jwt = await checkJwt(req, res)
  if (!jwt.valid) return

  // Look up admin
  const admin = await firebase.firestore().collection('admins').doc(jwt.email).get()
  if (!admin.exists) return res.status(404).json({ error: 'Unknown account' })

  const data = admin.data() || {}

  // Already verified? Refresh JWT so a stale laptop banner can clear (no new email)
  if (data.email_verified_at) {
    setJWT({
      email: jwt.email,
      email_verified_at: data.email_verified_at,
      name: data.name || jwt.name,
      plan: data.plan,
      req,
      res,
    })
    return res.status(200).json({ message: 'Already verified' })
  }

  // Send fresh magic link
  await sendAdminEmailVerification(req, jwt.email)
  return res.status(200).json({ message: 'Verification email sent' })
}
