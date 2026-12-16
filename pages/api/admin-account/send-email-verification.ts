import { randomBytes } from 'crypto'
import { NextApiRequest } from 'next'
import { safeOrigin } from 'src/_shared/safeOrigin'

import { firebase, sendEmail } from '../_services'
import { button } from './login'

/** Store a fresh verification token and email the admin a magic link. */
export async function sendAdminEmailVerification(req: NextApiRequest, email: string) {
  // Fresh single-use token
  const token = randomBytes(8).toString('base64url')
  await firebase.firestore().collection('admins').doc(email).update({ email_verification_token: token })

  // Build magic link
  const origin = safeOrigin(req)
  if (typeof origin !== 'string') throw new Error(JSON.stringify(origin))
  const link = `${origin}/verify-admin-email?email=${encodeURIComponent(email)}&token=${token}`

  // Email it
  // Note: buildEmailHtml turns \n into <br />, so avoid blank lines (they stack with margins).
  await sendEmail({
    from: 'SIV',
    recipient: email,
    subject: 'Verify your admin email',
    text: `<div style="font-family: Helvetica, Arial, sans-serif; font-size: 22px; font-weight: 700; color: #010b26; line-height: 1.3;">Welcome to SIV</div>
<div style="font-family: Helvetica, Arial, sans-serif; margin-top: 6px; font-size: 15px; line-height: 1.45; color: #333;"><em>Secure Internet Voting</em> — private, verifiable elections you can run from any device.</div>
<div style="font-family: Helvetica, Arial, sans-serif; margin-top: 18px; font-size: 15px; color: #333;">Finish setup by confirming your email address:</div>
${button(link, 'Verify Email')}

<em style="font-size:11px; opacity: 0.6;">If you did not create this SIV Admin account, press reply to let us know.</em>`,
  })
}
