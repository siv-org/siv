import { ArrowUpRight, Check, LockKeyhole, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { Dispatch, useReducer } from 'react'
import { NoSsr } from 'src/_shared/NoSsr'

import { MalwareCheck } from '../../malware-check/InitMalwareCheck'
import { generateColumnNames } from '../generateColumnNames'
import { isPreviewSubmission } from '../PreviewSubmissionScreen'
import { State } from '../vote-state'
import { AdvancedSecurityToolRow } from './AdvancedSecurityToolRow'
import { CollapsibleSection } from './CollapsibleSection'
import { DetailedEncryptionReceipt } from './DetailedEncryptionReceipt'
import { EncryptedVote } from './EncryptedVote'
import { InvalidatedVoteMessage } from './InvalidatedVoteMessage'
import { MissingAuthInfoBanner } from './MissingAuthInfoBanner'
import { UnlockedVote } from './UnlockedVote'
import { UnverifiedEmailModal } from './UnverifiedEmailModal'
import { VerificationNumberInstructions } from './VerificationNumberInstructions'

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
      {/* Header: election title on the left, status page link on the right. Stacked on phones */}
      <header className="flex flex-col gap-1 text-sm font-medium leading-snug sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
        <span className="tracking-wide text-slate-600">{state.election_title}</span>
        {!disabledLinkToStatusPage.includes(election_id) && (
          <Link
            as={`/election/${election_id}`}
            className="flex shrink-0 items-center gap-1 text-[13px] text-h26-green"
            href="/election/[election_id]"
            target="_blank"
          >
            Election Status
            <ArrowUpRight aria-hidden className="size-3.5" />
          </Link>
        )}
      </header>
      {/* Full-width line: absolute, so it can extend past <main> */}
      <hr className="absolute inset-x-0 m-0 mt-4 border-0 border-b border-solid border-black/10" />

      <h1 className="mb-6 mt-14 flex items-center gap-2.5 text-[28px] font-semibold leading-tight">
        Vote Submitted
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-h26-green text-white">
          <Check aria-hidden className="size-3.5" strokeWidth={3} />
        </span>
      </h1>

      {voteAuth && !isPreviewSubmission(auth) && <InvalidatedVoteMessage auth={voteAuth} {...{ state }} />}
      {!isPreviewSubmission(auth) && <MissingAuthInfoBanner {...{ auth, dispatch, election_id, state }} />}

      {/* 2. Verification number: what it is, how to use it, where it came from */}
      <UnlockedVote {...{ columns, state }} />

      <VerificationNumberInstructions {...{ election_id }} />

      {/* 3. Advanced security tools */}
      <CollapsibleSection
        description="Additional ways to protect and check your vote."
        icon={ShieldCheck}
        title="Advanced security tools"
      >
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
      </CollapsibleSection>
    </NoSsr>
  )
}
