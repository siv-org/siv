import { firestore } from 'firebase-admin'
import { NextApiRequest, NextApiResponse } from 'next'
import { secretsMatch } from 'src/_shared/secretsMatch'

import { firebase, pushover } from '../_services'
import { setJWT } from '../admin-check-login-code'

export default async (req: NextApiRequest, res: NextApiResponse) => {
  // Validate body params
  let { email, token } = req.body
  if (!email || !token) return res.status(400).json({ error: 'Missing email or token' })
  email = String(email).trim().toLowerCase()
  token = String(token)

  // Look up admin
  const adminDoc = firebase.firestore().collection('admins').doc(email)
  const admin = await adminDoc.get()
  if (!admin.exists) return res.status(404).json({ error: 'Unknown account' })

  const data = admin.data() || {}

  // Already verified? Idempotent success (no setJWT — that would be login-by-email)
  if (data.email_verified_at) return res.status(200).json({ message: 'Email verified' })

  // Valid verification token?
  if (!data.email_verification_token || !secretsMatch(String(data.email_verification_token), token)) {
    await pushover('Invalid admin email verification', JSON.stringify({ email }))
    return res.status(401).json({ error: 'Invalid or expired verification link' })
  }

  // Mark verified + clear token
  const email_verified_at = new Date()
  await adminDoc.update({
    email_verification_token: firestore.FieldValue.delete(),
    email_verified_at,
  })

  // Refresh JWT so banner clears without re-login
  setJWT({ email, email_verified_at, name: data.name, plan: data.plan, req, res })

  return res.status(200).json({ message: 'Email verified' })
}
