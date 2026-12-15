import Head from 'next/head'
import { Dispatch, useEffect } from 'react'

import { generateColumnNames } from './generateColumnNames'
import { Item } from './storeElectionInfo'
import { SubmittedScreen } from './submitted/SubmittedScreen'
import { State } from './vote-state'

const PREVIEW_SUBMISSION_AUTH = 'preview-submission'

export const isPreviewSubmission = (auth?: string) => auth === PREVIEW_SUBMISSION_AUTH

/** Own render tree for auth=preview-submission — keeps AuthenticatedContent free of preview branches. */
export function PreviewSubmissionBody({
  auth,
  dispatch,
  election_id,
  state,
}: {
  auth: string
  dispatch: Dispatch<Record<string, string>>
  election_id: string
  state: State
}) {
  usePreviewSubmissionSeed(state, dispatch)

  if (!state.submitted_at) return <h1>Loading submission preview…</h1>

  return (
    <>
      <Head>
        <title key="title">SIV: Vote Submitted</title>
      </Head>

      <PreviewSubmissionNotice />
      <h1>Vote Submitted.</h1>
      <SubmittedScreen {...{ auth, dispatch, election_id, state: state as State & { submitted_at: Date } }} />
    </>
  )
}

/** Placeholder selections — vote-state handles tracking + encryption. */
function buildPreviewPlaintext(ballot_design: Item[]): Record<string, string> {
  const { columns } = generateColumnNames({ ballot_design })
  return Object.fromEntries(columns.map((col) => [col, 'preview']))
}

function PreviewSubmissionNotice() {
  return (
    <p
      className="mb-6 flex items-center gap-3 rounded-lg border border-amber-300 border-solid bg-amber-50 px-4 py-3 text-[0.92rem] leading-snug text-amber-950"
      role="status"
    >
      <span aria-hidden className="shrink-0 text-[0.9rem] leading-none">
        🔍
      </span>
      <span>Preview of the submission screen — no vote actually cast.</span>
    </p>
  )
}

function usePreviewSubmissionSeed(state: State, dispatch: Dispatch<Record<string, string>>) {
  // Count, not object ref (since vote-state can mutate .encrypted in place)
  const encCount = Object.keys(state.encrypted || {}).length

  useEffect(() => {
    // 1) Normal encrypt-selection path
    if (!state.ballot_design?.length || !state.public_key) return
    if (!encCount) return dispatch(buildPreviewPlaintext(state.ballot_design))

    // 2) Mark submitted once ciphertext exists
    if (state.submitted_at) return
    dispatch({ submitted_at: new Date('2026-01-15T16:00:00Z') } as never) // arbitrary fixed date
  }, [dispatch, encCount, state.ballot_design, state.public_key, state.submitted_at])
}
