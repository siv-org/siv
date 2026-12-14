import Link from 'next/link'
import { useRouter } from 'next/router'
import { Dispatch, useEffect, useReducer } from 'react'
import { NoSsr } from 'src/_shared/NoSsr'

import { MalwareCheck } from '../../malware-check/InitMalwareCheck'
import { generateColumnNames } from '../generateColumnNames'
import { isPreviewSubmission } from '../PreviewSubmissionScreen'
import { State } from '../vote-state'
import { DetailedEncryptionReceipt } from './DetailedEncryptionReceipt'
import { EncryptedVote } from './EncryptedVote'
import { InvalidatedVoteMessage } from './InvalidatedVoteMessage'
import { MissingAuthInfoBanner } from './MissingAuthInfoBanner'
import { UnlockedVote } from './UnlockedVote'
import { UnverifiedEmailModal } from './UnverifiedEmailModal'

const disabledLinkToStatusPage = ['1764273267967', '1764288582801', '1778654905486', '1778786340160', '1783637746011']

export function SubmittedScreen({
  auth,
  dispatch,
  election_id,
  state,
}: {
  auth: string
  dispatch: Dispatch<Record<string, string>>
  election_id: string
  state: State & { submitted_at: Date }
}): JSX.Element {
  const { link_auth } = useRouter().query
  // For auth=link, the real token is in ?link_auth= or local vote state — not the literal "link"
  const voteAuth = auth === 'link' ? (typeof link_auth === 'string' && link_auth) || state.link_auth || null : auth
  const [showEncryptionDetails, toggleEncryptionDetails] = useReducer((state) => !state, false)

  // Widen the page for the tables
  useEffect(() => {
    const mainEl = document.getElementsByTagName('main')[0]
    if (mainEl) mainEl.style.maxWidth = '880px'
  })

  const { columns } = generateColumnNames({ ballot_design: state.ballot_design })

  return (
    <NoSsr>
      <UnverifiedEmailModal />
      {voteAuth && !isPreviewSubmission(auth) && <InvalidatedVoteMessage auth={voteAuth} {...{ state }} />}
      {!isPreviewSubmission(auth) && <MissingAuthInfoBanner {...{ auth, election_id, state }} />}

      {!disabledLinkToStatusPage.includes(election_id) && (
        <Link
          as={`/election/${election_id}`}
          className="mb-8 inline-block text-[19px] font-bold"
          href="/election/[election_id]"
          target="_blank"
        >
          <img alt="" className="relative top-px mr-[7px] opacity-80" src="/vote/externallinkicon.jpg" width="15px" />
          Click here to visit the Election Status page.
        </Link>
      )}

      <h2 className="my-[1.17em] text-[1.17em]">How to verify your vote:</h2>
      <p>
        Once the election closes and votes are unlocked, you can find yours on the{' '}
        <Link
          as={`/election/${election_id}`}
          className="font-semibold"
          href="/election/[election_id]"
          style={{ color: '#333' }}
          target="_blank"
        >
          Election Status page
        </Link>{' '}
        using its <em>Verification #</em>:
      </p>

      <UnlockedVote {...{ columns, state }} />

      <p className="text-xs opacity-[0.62]">
        This secret <em>Verification #</em> is a random number, generated and encrypted on your own device.
        <br />
        No one else can possibly know it.
      </p>

      {voteAuth && <MalwareCheck auth={voteAuth} {...{ dispatch, election_id, state }} />}

      {/* Encryption */}
      <h2 className="mt-16 mb-[1.17em] text-[1.17em]">How your vote was submitted:</h2>

      <p>
        <img alt="" className="relative top-[3px] mr-[7px] opacity-80" src="/vote/lock.png" width="12px" />
        To protect your privacy, your vote was encrypted before submission:
      </p>

      <EncryptedVote {...{ auth, columns, state }} />

      <p className="text-xs opacity-[0.62]">
        Its contents will only be unlocked after the election closes and all votes have been shuffled for safe
        anonymization.
      </p>

      <p className="mt-3 text-xs opacity-70">
        <a className="cursor-pointer" onClick={toggleEncryptionDetails}>
          {showEncryptionDetails ? '[-] Hide' : '[+] Show'} Encryption Details
        </a>
      </p>

      {showEncryptionDetails && (
        <>
          <h3 className="my-[1.33em] text-[1em]">Encryption Receipt:</h3>

          <DetailedEncryptionReceipt {...{ auth, election_id, state }} />
        </>
      )}
    </NoSsr>
  )
}
