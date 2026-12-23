import { ArrowUpRight, Check, LockKeyhole } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { Dispatch, useReducer } from 'react'
import { NoSsr } from 'src/_shared/NoSsr'

import { MalwareCheck } from '../../malware-check/InitMalwareCheck'
import { generateColumnNames } from '../generateColumnNames'
import { isPreviewSubmission } from '../PreviewSubmissionScreen'
import { State } from '../vote-state'
import { AdvancedSecurityToolRow } from './AdvancedSecurityToolRow'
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
  const [showEncryption, toggleEncryption] = useReducer((state) => !state, false)
  const [showEncryptionDetails, toggleEncryptionDetails] = useReducer((state) => !state, false)

  const { columns } = generateColumnNames({ ballot_design: state.ballot_design })

  return (
    <NoSsr>
      <UnverifiedEmailModal />

      {/* 1. Confirmation Message */}
      {state.election_title && (
        <>
          <p className="m-0 text-sm font-medium tracking-wide leading-snug text-slate-600">{state.election_title}</p>
          {/* Full-width line: absolute, so it can extend past <main> */}
          <hr className="absolute inset-x-0 m-0 mt-4 border-0 border-b border-solid border-black/10" />
        </>
      )}
      <h1 className="mb-6 mt-12 flex items-center gap-2.5 text-[28px] font-semibold leading-tight">
        Vote Submitted
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-h26-green text-white">
          <Check aria-hidden className="size-3.5" strokeWidth={3} />
        </span>
      </h1>

      {voteAuth && !isPreviewSubmission(auth) && <InvalidatedVoteMessage auth={voteAuth} {...{ state }} />}
      {!isPreviewSubmission(auth) && <MissingAuthInfoBanner {...{ auth, dispatch, election_id, state }} />}

      {/* 2. Verification number: what it is, how to use it, where it came from */}
      <UnlockedVote {...{ columns, state }} />

      <h2 className="mb-1.5 mt-7 text-[17px] font-semibold">How to verify your vote:</h2>
      <p className="m-0 text-[15px] leading-relaxed">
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
        using its <em>Verification #</em>.
      </p>
      <p className="m-0 mt-2.5 text-[15px] leading-relaxed text-black/60">
        This secret <em>Verification #</em> is a random number, generated and encrypted on your own device.
        <br />
        No one else can possibly know it.
      </p>

      {!disabledLinkToStatusPage.includes(election_id) && (
        <Link
          as={`/election/${election_id}`}
          className="mt-5 flex items-center justify-center gap-1.5 rounded-lg border border-solid border-h26-green/30 px-2 py-3 text-[13px] font-semibold text-h26-green sm:px-5 sm:text-[15px] transition-colors hover:bg-h26-green/5 hover:no-underline sm:inline-flex"
          href="/election/[election_id]"
          target="_blank"
        >
          Click here to visit the Election Status page.
          <ArrowUpRight aria-hidden className="size-4" />
        </Link>
      )}

      {/* 3. Advanced security tools */}
      <h2 className="mb-1.5 mt-12 text-[17px] font-semibold">Advanced security tools</h2>
      <p className="m-0 mb-4 text-[15px] leading-relaxed text-black/60">
        Optional ways to protect and check your vote.
      </p>

      <div className="overflow-hidden mb-8 rounded-xl border border-solid border-black/10">
        {/* 3a. Customize your Verification Number + 3b. Check with another device */}
        {voteAuth && <MalwareCheck auth={voteAuth} {...{ dispatch, election_id, state }} />}

        {/* 3c. See how your vote was encrypted */}
        <AdvancedSecurityToolRow
          description="Inspect the sealed vote you sent."
          icon={LockKeyhole}
          isOpen={showEncryption}
          onToggle={toggleEncryption}
          title="See how your vote was encrypted"
        >
          <h3 className="m-0 mb-1.5 text-[15px] font-semibold">How your vote was submitted:</h3>
          <p className="m-0 mb-3 leading-relaxed">
            To protect your privacy, your vote was encrypted before submission:
          </p>

          <EncryptedVote {...{ auth, columns, state }} />

          <p className="m-0 mt-3 leading-relaxed text-black/60">
            Its contents will only be unlocked after the election closes and all votes have been shuffled for safe
            anonymization.
          </p>

          <button
            aria-expanded={showEncryptionDetails}
            className="mt-3 cursor-pointer border-0 bg-transparent p-0 py-1 font-[inherit] text-[13px] font-medium text-h26-green hover:underline"
            onClick={toggleEncryptionDetails}
            type="button"
          >
            {showEncryptionDetails ? '[-] Hide' : '[+] Show'} Encryption Details
          </button>

          {showEncryptionDetails && (
            <div className="mt-3">
              <h3 className="m-0 mb-3 text-[15px] font-semibold">Encryption Receipt:</h3>
              <DetailedEncryptionReceipt {...{ auth, election_id, state }} />
            </div>
          )}
        </AdvancedSecurityToolRow>
      </div>
    </NoSsr>
  )
}
