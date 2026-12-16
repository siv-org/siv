import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect } from 'react'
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
  const router = useRouter()
  const link_auth_query = router.query.link_auth

  // Redirect auth=link voters who submitted their vote but haven't added their auth info yet.
  const needsAuth =
    auth === 'link' && state.submitted_at && state.link_auth && state.auth_added_at === null && !link_auth_query // Prevent redirect loops if the local auth timestamp wasn't saved.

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

  // Redirect to /auth when needed, otherwise sync link_auth between the URL and localStorage.
  useEffect(() => {
    if (auth !== 'link' || !router.isReady) return

    if (needsAuth) return void router.replace(`/election/${election_id}/auth?link=${state.link_auth}`)

    // Restore the token for receipts and signatures.
    if (typeof link_auth_query === 'string') {
      if (!secretsMatch(link_auth_query, state.link_auth)) dispatch({ link_auth: link_auth_query })
      return
    }

    // Stop if they haven't submitted or we don't have a link_auth
    if (!state.submitted_at || !state.link_auth) return

    // Stick link_auth into the URL
    const [path, hash = ''] = router.asPath.split('#')
    const url = new URL(path, window.location.origin)
    url.searchParams.set('link_auth', state.link_auth)
    router.replace(url.pathname + url.search + (hash ? `#${hash}` : ''))
  }, [auth, dispatch, election_id, link_auth_query, needsAuth, router, state.link_auth, state.submitted_at])

  if (isPreviewSubmission(auth)) return <PreviewSubmissionBody {...{ auth, dispatch, election_id, state }} />

  return (
    <>
      <DemoEmbedBridge {...{ election_id, submitted: !!state.submitted_at }} />
      {state.submitted_at && !needsAuth ? (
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
            <Ballot {...{ dispatch, election_id, state }} />
            <SubmitButton {...{ auth, dispatch, election_id, state }} />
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
