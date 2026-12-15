import { randomBytes } from 'crypto'
import { NextApiRequest } from 'next'
import { safeOrigin } from 'src/_shared/safeOrigin'

import { firebase, sendEmail } from '../_services'
import { button } from '../admin-login'

/** Store a fresh verification token and email the admin a magic link. */
export async function sendAdminEmailVerification(req: NextApiRequest, email: string) {
  // Fresh single-use token
  const token = randomBytes(20).toString('hex')
  await firebase.firestore().collection('admins').doc(email).update({ email_verification_token: token })

  // Build magic link
  const origin = safeOrigin(req)
  if (typeof origin !== 'string') throw new Error(JSON.stringify(origin))
  const link = `${origin}/verify-admin-email?email=${encodeURIComponent(email)}&token=${token}`

  // Email it
  await sendEmail({
    from: 'SIV',
    recipient: email,
    subject: 'Verify your admin email',
    text: `Welcome to SIV — Secure Internet Voting: private, verifiable elections you can run from any device.

Please confirm your email address:

${button(link, 'Verify Email')}

Or open this link: ${link}

<em style="font-size:10px; opacity: 0.6;">If you did not create this SIV Admin account, press reply to let us know.</em>`,
  })
}
