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
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-[0.9rem] text-amber-950 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      <span>Verify your email to finish setting up your account.</span>

      {/* Resend */}
      <button
        className="font-medium underline disabled:opacity-60"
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
        {sending ? <Spinner /> : sent ? `Sent to ${user.email}` : 'Resend verification email'}
      </button>
    </div>
  )
}
