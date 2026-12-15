import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'

import { api } from '../api-helper'
import { GlobalCSS } from '../GlobalCSS'
import { Head } from '../Head'
import { useLoginRequired, useUser } from './auth'
import { HeaderBar } from './HeaderBar'

const PRO_FEATURES = [
  {
    blurb: 'Upload a list and send personalized invitations with a unique link for each voter.',
    title: 'Voter lists & email invitations',
  },
  {
    blurb: 'Collect more than 50 votes per election on a public link.',
    title: 'Higher vote limits',
  },
  {
    blurb: 'Invite independent people into the anonymization ceremony and unlock results together.',
    title: 'Privacy Protectors',
  },
  {
    blurb: 'Run multiple ballots in a day with one participant login across devices.',
    title: 'In-Person Conventions',
  },
  {
    blurb: 'Let voters draw a signature on their device, for added security.',
    title: 'Drawn Signatures',
  },
]

export const UpgradePage = (): JSX.Element => {
  const { isFree, loading, loggedOut, user } = useUser()
  const { query } = useRouter()
  const from = typeof query.from === 'string' ? query.from : undefined

  const [status, setStatus] = useState<'error' | 'idle' | 'sending' | 'sent'>('idle')

  useLoginRequired(loggedOut)

  if (loading || loggedOut) return <p className="p-4 text-[21px]">Loading...</p>

  // Already Pro (or grandfathered) — nothing to request
  if (!isFree)
    return (
      <>
        <Head title="Upgrade" />
        <HeaderBar />
        <main className="mx-auto max-w-[40rem] p-4 sm:p-8">
          <h1 className="my-0 text-2xl font-semibold text-[#010b26]">You’re on Pro</h1>
          <p className="mt-3 text-neutral-600">This account already has Pro access.</p>
          <Link className="inline-block mt-6 text-h26-blue" href="/admin">
            ← Back to admin
          </Link>
        </main>
        <GlobalCSS />
      </>
    )

  async function requestPro() {
    setStatus('sending')

    try {
      // ponytail: reuse public pushover until dedicated request-pro endpoint (C-ii)
      await api('pushover', {
        message: [
          user?.email ? `admin: ${user.name ? `${user.name} ` : ''}<${user.email}>` : null,
          from ? `from_feature: ${from}` : null,
          `page: ${typeof window !== 'undefined' ? window.location.href : ''}`,
        ]
          .filter(Boolean)
          .join('\n'),
        title: 'Request Pro',
      })
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  return (
    <>
      <Head title="Upgrade to Pro" />
      <HeaderBar />
      <main className="mx-auto max-w-[40rem] p-4 sm:p-8">
        <p className="m-0 text-sm font-medium text-neutral-500">SIV Community Edition → Pro</p>
        <h1 className="mt-1 mb-0 text-2xl font-semibold text-[#010b26]">Upgrade to Pro</h1>
        <p className="mt-3 mb-0 leading-6 text-neutral-600">
          Free covers ballot design and public election links (up to 50 votes). Pro unlocks the tools below.
        </p>

        <ul className="p-0 mt-8 mb-0 space-y-4 list-none">
          {PRO_FEATURES.map(({ blurb, title }) => (
            <li className="px-4 py-3 rounded-xl border border-solid border-black/5 bg-neutral-50" key={title}>
              <h2 className="my-0 text-base font-medium text-neutral-900">{title}</h2>
              <p className="mt-1 mb-0 text-sm leading-6 text-neutral-600">{blurb}</p>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-3 items-center mt-8">
          <button
            className="cursor-pointer rounded-lg border-0 bg-[#072054] px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-default disabled:opacity-60"
            disabled={status === 'sending' || status === 'sent'}
            onClick={requestPro}
            type="button"
          >
            {status === 'idle' || status === 'error'
              ? 'Request Pro'
              : status === 'sending'
              ? 'Sending…'
              : 'Request sent'}
          </button>
          <a className="text-sm text-h26-blue" href="mailto:help@siv.org?subject=SIV%20Pro%20upgrade">
            Or email help@siv.org
          </a>
        </div>

        {status === 'sent' && (
          <p className="mt-4 mb-0 text-sm text-neutral-600" role="status">
            Thanks — we’ll follow up with next steps.
          </p>
        )}
        {status === 'error' && (
          <p className="mt-4 mb-0 text-sm text-red-700" role="status">
            Couldn’t send the request. Email help@siv.org and we’ll sort it out.
          </p>
        )}

        <Link className="inline-block mt-10 text-sm text-neutral-500 hover:text-h26-blue" href="/admin">
          ← Back to admin
        </Link>
      </main>
      <GlobalCSS />
    </>
  )
}
