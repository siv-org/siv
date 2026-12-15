import { MailWarning } from 'lucide-react'
import { useState } from 'react'
import { api } from 'src/api-helper'
import { mutate } from 'swr'

import { useUser } from './auth'
import { needsEmailVerification } from './isProAdmin'
import { Spinner } from './Spinner'

export const VerifyEmailBanner = () => {
  const { user } = useUser()
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  // Hide once verified (or legacy Pro)
  if (!needsEmailVerification(user)) return null

  return (
    // Bleed to content-pane edges (parent has p-4 / sm:px-8)
    <div className="flex flex-wrap gap-y-1 gap-x-3 items-center py-4 pr-4 pl-3 -mx-4 -mt-4 mb-4 text-sm bg-blue-50 border-0 border-l-4 border-blue-600 border-solid sm:-mx-8 sm:pl-7 sm:pr-8 text-blue-950">
      <span className="flex gap-2">
        <MailWarning aria-hidden="true" className="text-blue-700 shrink-0" size={20} />
        Verify your email to finish setting up your account.
      </span>

      {/* Resend */}
      <button
        className="p-0 text-sm font-semibold text-blue-800 underline bg-transparent border-0 transition-colors cursor-pointer underline-offset-4 decoration-blue-600/50 hover:decoration-current disabled:cursor-default disabled:no-underline disabled:break-all"
        disabled={sending || sent}
        onClick={async () => {
          setSending(true)
          const response = await api('admin-account/resend-email-verification', {})
          setSending(false)
          if (!response.ok) return alert((await response.json().catch(() => ({}))).error || 'Could not resend')

          // Refresh JWT (clears banner if already verified on another device)
          await mutate('/api/validate-admin-jwt')
          setSent(true)
        }}
        type="button"
      >
        {!sending && !sent ? 'Resend email' : sending ? <Spinner /> : `Sent to ${user.email}`}
      </button>
    </div>
  )
}
