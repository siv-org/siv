import { CircleAlert, LoaderCircle } from 'lucide-react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { api } from 'src/api-helper'
import { TailwindPreflight } from 'src/TailwindPreflight'
import { mutate } from 'swr'

type Status = { kind: 'error'; message: string } | { kind: 'loading' }

export default function VerifyAdminEmailPage() {
  const router = useRouter()
  const { email, token } = router.query
  const [status, setStatus] = useState<Status>({ kind: 'loading' })

  // Hit verify API once query params are ready
  useEffect(() => {
    if (!router.isReady) return

    if (typeof email !== 'string' || typeof token !== 'string')
      return setStatus({ kind: 'error', message: 'This verification link is incomplete.' })

    api('admin-account/verify-email', { email, token })
      .then(async (response) => {
        // Success → refresh session + go to /admin
        if (response.status === 200) {
          await mutate('/api/validate-admin-jwt')
          await router.replace('/admin')
          return
        }

        // Error handling: Bad token
        const data = await response.json().catch(() => ({}))
        setStatus({
          kind: 'error',
          message: typeof data.error === 'string' ? data.error : 'This verification link is invalid.',
        })
      })
      .catch(() => {
        // Error handling: Connection error
        setStatus({
          kind: 'error',
          message: 'Please check your connection and refresh the page to try again.',
        })
      })
  }, [email, token, router.isReady])

  return (
    <>
      <Head>
        <title>Verify admin email | SIV</title>
      </Head>

      <section className="px-4 py-12">
        <div
          className={`p-6 mx-auto max-w-lg text-center rounded-xl border shadow-sm ${
            status.kind === 'error' ? 'border-red-200 bg-red-50/50' : 'bg-white border-gray-200'
          }`}
        >
          {status.kind === 'error' ? (
            <>
              <CircleAlert aria-hidden className="mx-auto mb-4 text-red-600" size={40} />
              <h1 className="m-0 text-2xl font-semibold text-gray-900">We couldn’t verify this link</h1>
              <p className="mt-2 mb-0 text-base text-black/70">{status.message}</p>
              <p className="mt-4 mb-0 text-sm">
                <a className="underline text-black/70 hover:text-gray-900" href="/login">
                  Back to login
                </a>
              </p>
            </>
          ) : (
            <>
              <LoaderCircle aria-hidden className="mx-auto mb-4 text-cyan-700 animate-spin" size={36} />
              <h1 className="m-0 text-2xl font-semibold text-gray-900">Verifying your email…</h1>
              <p className="mt-2 mb-0 text-base text-black/60">This should only take a moment.</p>
            </>
          )}
        </div>
        <TailwindPreflight />
      </section>
    </>
  )
}
