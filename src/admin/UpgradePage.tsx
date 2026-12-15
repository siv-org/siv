import { ArrowLeft, ChartColumnIncreasing, Mail, ShieldCheck, Signature, Users } from 'lucide-react'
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
    icon: Mail,
    title: 'Voter lists & email invitations',
  },
  {
    blurb: 'Collect more than 50 votes per election.',
    icon: ChartColumnIncreasing,
    title: 'Higher vote limits',
  },
  {
    blurb: 'Invite independent people into the anonymization ceremony and unlock results together.',
    icon: ShieldCheck,
    title: 'Privacy Protectors',
  },
  {
    blurb: 'Run multiple ballots in a day with reusable voter login across devices.',
    icon: Users,
    title: 'In-Person Conventions',
  },
  {
    blurb: 'Let voters draw a signature on their device, for added security.',
    icon: Signature,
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
      <div className="min-h-screen bg-h26-bg">
        <Head title="Upgrade" />
        <HeaderBar community />
        <main className="mx-auto max-w-[40rem] p-4 sm:p-8">
          <h1 className="my-0 text-2xl font-semibold text-[#010b26]">You’re on Pro</h1>
          <p className="mt-3 text-neutral-600">This account already has Pro access.</p>
          <Link className="inline-flex items-center gap-1.5 mt-6 text-h26-blue" href="/admin">
            <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.75} /> Back to admin
          </Link>
        </main>
        <GlobalCSS />
      </div>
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
    <div className="min-h-screen bg-h26-bg">
      <Head title="Upgrade to Pro" />
      <HeaderBar community />
      <main className="mx-auto max-w-[52rem] px-4 py-6 sm:py-8">
        <section className="overflow-hidden bg-white rounded-2xl border border-solid border-black/5">
          <header className="p-5 sm:p-8">
            <p className="mt-0 mb-2 text-xs font-semibold tracking-wider uppercase text-slate-500">
              For higher-stakes votes
            </p>
            <h1 className="my-0 text-3xl font-semibold tracking-tight text-[#010b26]">Upgrade to SIV Pro</h1>
            <p className="mt-3 mb-0 text-base leading-6 text-slate-600">
              Run larger elections, send personalized voting invitations, and add extra layers of privacy.
            </p>

            <div className="flex flex-wrap gap-y-3 gap-x-5 items-center mt-5">
              <button
                className="cursor-pointer rounded-lg border-0 bg-[#072054] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors enabled:hover:bg-h26-blue disabled:cursor-default disabled:opacity-60"
                disabled={status === 'sending' || status === 'sent'}
                onClick={requestPro}
                type="button"
              >
                {status === 'idle' || status === 'error'
                  ? 'Request Pro Access'
                  : status === 'sending'
                  ? 'Sending…'
                  : 'Request sent'}
              </button>
              <a className="text-sm font-medium text-h26-blue" href="mailto:help@siv.org?subject=SIV%20Pro%20upgrade">
                Email help@siv.org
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
          </header>
          <ul className="px-5 my-0 list-none border-0 border-t border-solid sm:px-8 border-slate-200">
            {PRO_FEATURES.map(({ blurb, icon: Icon, title }) => (
              <li className="flex gap-3 py-4 border-0 border-b border-solid border-slate-100 last:border-0" key={title}>
                <Icon aria-hidden="true" className="mt-0.5 shrink-0 text-h26-blue" size={20} />
                <div>
                  <h2 className="m-0 text-base font-semibold text-[#010b26]">{title}</h2>
                  <p className="mt-1 mb-0 text-sm leading-5 text-neutral-600">{blurb}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <Link
          className="inline-flex items-center gap-1.5 mt-5 text-sm text-slate-600 hover:text-h26-blue"
          href="/admin"
        >
          <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.75} /> Back to admin
        </Link>
      </main>
      <GlobalCSS />
    </div>
  )
}
