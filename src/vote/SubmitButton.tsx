import * as Sentry from '@sentry/browser'
import router, { useRouter } from 'next/router'
import { Dispatch, useEffect, useState } from 'react'

import { OnClickButton } from '../_shared/Button'
import { api } from '../api-helper'
import { AirGappedSubmission } from './AirGappedSubmission'
import { generateColumnNames } from './generateColumnNames'
import { State } from './vote-state'

export const SubmitButton = ({
  auth,
  dispatch,
  election_id,
  setRedirectingToAuth,
  state,
}: {
  auth?: string
  dispatch: Dispatch<Record<string, string>>
  election_id?: string
  setRedirectingToAuth: Dispatch<boolean>
  state: State
}) => {
  const [buttonText, setButtonText] = useState('Submit')
  const [expectedColumns, setExpectedColumns] = useState<null | string[]>(null)
  const [authRedirectFailed, setAuthRedirectFailed] = useState<null | string>(null)
  const { embed } = useRouter().query as { embed?: string }

  useEffect(() => {
    // The SubmitButton's onClick might add missing BLANKs (to avoid visible holes)
    // but these additions are asynchronous, so this useEffect waits for them to finish.

    // Before Submit.onClick, expectedColumns=null
    if (expectedColumns === null) return

    // Check if all expected columns exist in state.encrypted
    const allPresent = expectedColumns.every((columnId) => state.encrypted[columnId])
    if (!allPresent) return
    const voter_pubkey = state.voter_pubkey || state.replacement_pubkey // safe to drop replacement_* after 2026-09-29
    if (!voter_pubkey) return
    ;(async () => {
      // All columns are present, submit now
      const response = await api('submit-vote', {
        auth,
        election_id,
        embed,
        encrypted_vote: state.encrypted,
        voter_pubkey,
      })

      // Stop if there was an error
      if (response.status !== 200) {
        const { error } = (await response.json()) as { error: string }
        Sentry.captureMessage(error, {
          extra: { auth, election_id, encrypted_vote: state.encrypted },
          level: 'error',
        })
        console.log(error)

        if (error.startsWith('Vote already recorded')) {
          setButtonText('Submitted.')
        } else {
          setButtonText('Error')
        }

        return setExpectedColumns(null)
      }

      // If auth is `link`, persist link_auth then redirect to /auth page
      if (auth === 'link') {
        const { link_auth, visit_to_add_auth } = await response.json()
        dispatch({ link_auth })
        if (embed) {
          // console.log('SIV submit button', link_auth, embed)
          window.parent.postMessage({ link_auth }, embed)
          dispatch({ submitted_at: new Date().toString() })
        }

        if (visit_to_add_auth) {
          // ponytail: keep the ballot mounted during navigation; persist success even if navigation fails.
          setRedirectingToAuth(true)
          dispatch({ link_auth, submitted_at: new Date().toString() })
          setExpectedColumns(null)
          try {
            if (!(await router.push(visit_to_add_auth))) setAuthRedirectFailed(visit_to_add_auth)
          } catch {
            setAuthRedirectFailed(visit_to_add_auth)
          }
          return
        }
      }

      dispatch({ submitted_at: new Date().toString() })
      setExpectedColumns(null)

      // Scroll page to top
      window.scrollTo(0, 0)
    })()
  }, [
    expectedColumns,
    state.encrypted,
    state.voter_pubkey,
    state.replacement_pubkey,
    auth,
    election_id,
    embed,
    dispatch,
    setRedirectingToAuth,
  ])

  if (authRedirectFailed)
    return (
      <p className="text-right" role="status">
        Vote submitted. <a href={authRedirectFailed}>Continue to the authentication step →</a>
      </p>
    )

  return (
    <>
      <AirGappedSubmission {...{ auth, election_id, state }} />

      <div className="text-right">
        <OnClickButton
          disabled={
            !state.ballot_design_finalized ||
            !state.public_key ||
            !(state.voter_pubkey || state.replacement_pubkey) ||
            Object.values(state.plaintext).filter((v) => v !== 'BLANK').length === 0 ||
            buttonText !== 'Submit'
          }
          onClick={() => {
            if (auth === 'preview') return alert('You are in preview mode.\n\nNot submitting.')

            if (state.submission_confirmation) {
              if (!confirm(state.submission_confirmation)) return
            }

            // Guard against multiple clicks
            if (expectedColumns !== null) return

            setButtonText('Submitting...')

            // Determine expected columns from ballot design (type-agnostic)
            const { columns } = generateColumnNames({ ballot_design: state.ballot_design })

            // Check which columns are missing from state.encrypted
            const missingColumns = columns.filter((columnId) => !state.encrypted[columnId])

            // Dispatch BLANKs for missing columns
            if (missingColumns.length > 0) {
              const blanksToDispatch: Record<string, string> = {}
              missingColumns.forEach((columnId) => (blanksToDispatch[columnId] = 'BLANK'))

              dispatch(blanksToDispatch)
            }

            // Always set expectedColumns, for useEffect to wait for
            setExpectedColumns(columns)
          }}
          style={{ marginRight: 0 }}
        >
          {buttonText}
        </OnClickButton>
      </div>
    </>
  )
}
