import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import { secretsMatch } from 'src/_shared/secretsMatch'
import { generateVoterKeypair } from 'src/crypto/voter-key'

import { GlobalCSS } from '../GlobalCSS'
import { CustomAuthFlow, hasCustomAuthFlow } from './auth/11choosesAuth/CustomAuthFlow'
import { Ballot } from './Ballot'
import { DemoEmbedBridge } from './DemoEmbedBridge'
import { ESignScreen } from './esign/ESignScreen'
import { Instructions } from './Instructions'
import { isPreviewSubmission, PreviewSubmissionBody } from './PreviewSubmissionScreen'
import { PrivacyProtectorsStatements } from './PrivacyProtectorsStatements'
import { storeElectionInfo } from './storeElectionInfo'
import { SubmitButton } from './SubmitButton'
import { SubmittedScreen } from './submitted/SubmittedScreen'
import { useVoteState } from './vote-state'
import { YourAuthToken } from './YourAuthToken'

export const AuthenticatedContent = ({ auth, election_id }: { auth: string; election_id: string }): JSX.Element => {
  // Initialize local vote state on client
  const [state, dispatch] = useVoteState(`voter-${election_id}-${auth}`)
  const [redirectingToAuth, setRedirectingToAuth] = useState(false)
  const router = useRouter()
  const link_auth_query = router.query.link_auth
  const wasAlreadySubmittedOnPageLoad = useRef(!!state.submitted_at && !!state.link_auth).current

  storeElectionInfo(dispatch, election_id)

  // Generate voter keypair on load
  useEffect(() => {
    if (state.voter_privkey && state.voter_pubkey) return
    if (state.replacement_privkey && state.replacement_pubkey) return // pre-rename localStorage; drop after 2026-09-29
    if (state.submitted_at) return // don't invent a new keypair after submit — it wouldn't match the server
    generateVoterKeypair().then(dispatch)
  }, [
    dispatch,
    state.voter_privkey,
    state.voter_pubkey,
    state.replacement_privkey,
    state.replacement_pubkey,
    state.submitted_at,
  ])

  // Keep link_auth in localStorage and restore it on the URL for subsequent visits
  useEffect(() => {
    if (auth !== 'link' || !router.isReady) return

    if (typeof link_auth_query === 'string') {
      if (!secretsMatch(link_auth_query, state.link_auth)) dispatch({ link_auth: link_auth_query })
      return
    }

    if (!state.link_auth) return
    if (!wasAlreadySubmittedOnPageLoad) return // Restore only on revisit, not during original submission.

    const [path, hash = ''] = router.asPath.split('#')
    const url = new URL(path, window.location.origin)
    url.searchParams.set('link_auth', state.link_auth)
    router.replace(url.pathname + url.search + (hash ? `#${hash}` : ''))
  }, [auth, dispatch, link_auth_query, router, state.link_auth, wasAlreadySubmittedOnPageLoad])

  if (isPreviewSubmission(auth)) return <PreviewSubmissionBody {...{ auth, dispatch, election_id, state }} />

  return (
    <>
      <DemoEmbedBridge {...{ election_id, submitted: !!state.submitted_at }} />
      {state.submitted_at && !redirectingToAuth ? (
        hasCustomAuthFlow(election_id) ? (
          <CustomAuthFlow {...{ auth, election_id }} />
        ) : state.esignature_requested && !state.esigned_at ? (
          <ESignScreen {...{ auth, dispatch, election_id, state }} />
        ) : (
          <>
            <Head>
              <title key="title">SIV: Vote Submitted</title>
            </Head>
            <h1>Vote Submitted.</h1>
            <SubmittedScreen {...{ auth, dispatch, election_id, state }} />
          </>
        )
      ) : (
        <>
          <h1>Cast Your Vote</h1>
          <YourAuthToken {...{ auth, election_id }} />
          <div className="fade-in">
            <Instructions {...{ election_id, state }} />
            <PrivacyProtectorsStatements {...{ state }} />
            <div {...{ inert: redirectingToAuth ? '' : undefined }}>
              <Ballot {...{ dispatch, election_id, state }} />
            </div>
            <SubmitButton {...{ auth, dispatch, election_id, setRedirectingToAuth, state }} />
          </div>
        </>
      )}

      <style jsx>{`
        .fade-in {
          animation: fadeIn ease 2s;
        }
        @keyframes fadeIn {
          0% {
            opacity: 0;
          }
          100% {
            opacity: 1;
          }
        }
      `}</style>
      <GlobalCSS />
    </>
  )
}
