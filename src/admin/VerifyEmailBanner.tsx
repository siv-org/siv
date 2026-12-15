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
    <div className="-mx-4 sm:-mx-8 -mt-4 mb-4 bg-blue-50 border-0 border-l-4 border-solid border-blue-600 pl-3 pr-4 sm:pl-7 sm:pr-8 py-3 text-sm text-blue-950 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="flex items-start gap-2">
        <MailWarning aria-hidden="true" className="shrink-0 text-blue-700" size={20} />
        Verify your email to finish setting up your account.
      </span>

      {/* Resend */}
      <button
        className="p-0 text-sm font-semibold text-blue-800 underline underline-offset-4 decoration-blue-600/50 bg-transparent border-0 cursor-pointer transition-colors enabled:hover:decoration-current disabled:cursor-default disabled:no-underline disabled:text-blue-800 disabled:break-all"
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
