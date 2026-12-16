import { useRouter } from 'next/router'
import { Dispatch, useEffect, useState } from 'react'
import { api } from 'src/api-helper'

import { State } from '../vote-state'
import { decideMissingAuth, type MissingAuthDecision } from './decideMissingAuth'

export function MissingAuthInfoBanner({
  auth,
  dispatch,
  election_id,
  state,
}: {
  auth: string
  dispatch: Dispatch<Record<string, string>>
  election_id: string
  state: State & { submitted_at: Date }
}) {
  const router = useRouter()
  const knownLinkAuth =
    (typeof router.query.link_auth === 'string' && router.query.link_auth) || state.link_auth || null
  const [outcome, setOutcome] = useState<MissingAuthDecision>({ action: 'skip' })
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    const base = {
      auth,
      auth_added_at: state.auth_added_at,
      election_id,
      encrypted: state.encrypted as Record<string, unknown> | undefined,
      knownLinkAuth,
    }

    const first = decideMissingAuth(base)
    if (first.action !== 'fetch') {
      setOutcome(first)
      setChecking(false)
      return
    }

    let cancelled = false
    setChecking(true)
    setOutcome({ action: 'skip' })
    ;(async () => {
      try {
        const response = await api(`election/${election_id}/lookup-link-auth`, first.body)
        if (cancelled) return

        if (!response.ok) {
          setOutcome(decideMissingAuth({ ...base, lookup: { kind: 'http', ok: false } }))
          setChecking(false)
          return
        }

        const result = await response.json()
        if (cancelled) return
        const decided = decideMissingAuth({ ...base, lookup: { ok: true, result } })
        if (decided.action === 'mark_complete')
          dispatch({ auth_added_at: new Date().toISOString(), link_auth: decided.link_auth })
        else if (decided.action === 'cta' && !knownLinkAuth) dispatch({ link_auth: decided.link_auth })

        setOutcome(decided)
        setChecking(false)
      } catch {
        if (cancelled) return
        setOutcome(decideMissingAuth({ ...base, lookup: { kind: 'network', ok: false } }))
        setChecking(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [auth, dispatch, election_id, knownLinkAuth, state.auth_added_at, state.encrypted])

  if (checking || outcome.action === 'skip' || outcome.action === 'fetch' || outcome.action === 'mark_complete')
    return null

  return (
    <div className="block p-4 mb-10 text-center bg-amber-50 rounded border-2 border-amber-400 border-dashed">
      {outcome.action === 'error' ? (
        <p className="m-0 text-sm">{outcome.message}</p>
      ) : (
        <>
          <h3 className="m-0 text-lg">Your Voter Authentication Info is still missing</h3>
          <p className="mt-2 mb-3 text-sm">Please finish so your vote can be counted.</p>
          <a
            className="inline-block px-4 py-2 text-sm font-semibold text-white bg-cyan-600 rounded cursor-pointer hover:no-underline hover:bg-cyan-700"
            href={`/election/${election_id}/auth?link=${outcome.link_auth}`}
          >
            Complete Voter Authentication
          </a>
        </>
      )}
    </div>
  )
}
