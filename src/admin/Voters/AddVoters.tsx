import { UploadOutlined } from '@ant-design/icons'
import { ChevronDown, Mail } from 'lucide-react'
import { useState } from 'react'

import { api } from '../../api-helper'
import { useUser } from '../auth'
import { FeatureBadge } from '../ProFeature'
import { SaveButton } from '../SaveButton'
import { useHashedEmailAccess } from '../useHashedEmailAccess'
import { revalidate, useStored } from '../useStored'
import { AddVoterTextarea } from './AddVotersTextarea'
import { CustomEmailHeaderbar } from './CustomEmailHeaderbar'
import { CustomInvitationEditor } from './CustomInvitationEditor'
import { DuplicatesNotAdded } from './DuplicatesNotAdded'
import { ExistingVoters } from './ExistingVoters'
import { PrivacyProtectorsWarning } from './PrivacyProtectorsWarning'
import { PublishWhosVoted } from './PublishWhosVoted'
import { RequestEsignatures } from './RequestEsignatures'
import { StopAcceptingVotes } from './StopAcceptingVotes'
import { ToggleShareableLink } from './ToggleShareableLink'
import { UploadVoterRollPanel } from './UploadVoterRollPanel'
import { VoterRollUploadsTable } from './VoterRollUploadsTable'

export const AddVoters = () => {
  const { isFree } = useUser()

  return (
    <div className="max-w-[50rem]">
      <PrivacyProtectorsWarning />
      <h2 className="hidden sm:block">Voters</h2>
      {!isFree && <EmailInvitations />}
      <ToggleShareableLink />
      {!isFree && <RequestEsignatures />}
      <StopAcceptingVotes />
      {!isFree && <PublishWhosVoted />}
      <ExistingVoters />
      {isFree && <AuthenticationPreview />}
    </div>
  )
}

const AuthenticationPreview = () => {
  const [expanded, setExpanded] = useState(false)
  const title = 'Additional Vote Invitation Options'

  return (
    <section className="mt-[3.25rem] rounded-xl border border-solid border-slate-200 bg-white text-sm text-neutral-600 shadow-sm">
      <div className="relative flex items-center gap-2 rounded-xl py-4 pl-3 pr-9 transition-colors hover:bg-slate-50 sm:gap-3 sm:pl-5 sm:pr-12">
        <h2 className="my-0 text-base font-medium">
          <button
            aria-expanded={expanded}
            className="flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-left text-slate-900 [font:inherit] after:absolute after:inset-0 after:content-[''] focus-visible:outline-h26-blue sm:gap-3"
            onClick={() => setExpanded(!expanded)}
            type="button"
          >
            <Mail
              aria-hidden="true"
              className="shrink-0 text-h26-blue max-[360px]:hidden"
              size={19}
              strokeWidth={1.75}
            />
            {title}
            <ChevronDown
              aria-hidden="true"
              className={`absolute right-3 text-slate-500 motion-safe:transition-transform sm:right-4 ${
                expanded ? 'rotate-180' : ''
              }`}
              size={17}
            />
          </button>
        </h2>
        <FeatureBadge className="relative shrink-0 bg-blue-50 text-h26-blue" title={title}>
          <span>
            Pro<span className="max-sm:hidden"> feature</span>
          </span>
        </FeatureBadge>
      </div>
      {expanded && (
        <div
          className="mx-4 border-0 border-t border-solid border-slate-100 pb-4 opacity-70 sm:mx-5"
          {...{ inert: '' }}
        >
          <EmailInvitations />
          <RequestEsignatures />
          <PublishWhosVoted />
        </div>
      )}
    </section>
  )
}

const EmailInvitations = () => {
  const [new_voters, set_new_voters] = useState('')
  const [removedDuplicates, setRemovedDuplicates] = useState<string[]>([])
  const [showUpload, setShowUpload] = useState(false)
  const { election_id } = useStored()
  const { isFree, user } = useUser()
  const uploadVoterRollAllowed = useHashedEmailAccess(user?.email, voterRollUploadAllowlist)

  return (
    <>
      <h4>Add new voters by email address:</h4>
      <AddVoterTextarea disabled={isFree} state={new_voters} update={set_new_voters} />

      {/* Row for Upload & Save */}
      <div className="flex gap-3 justify-between items-center min-h-[74px]">
        {/* Upload button */}
        {!isFree && !uploadVoterRollAllowed ? (
          <div /> // Blank, to keep Save btn on right
        ) : (
          <button
            className="inline-flex gap-1.5 items-center px-3 py-1 relative bottom-2 text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 border-solid rounded-md cursor-pointer transition-colors hover:text-gray-900 hover:bg-gray-100"
            onClick={() => setShowUpload((v) => !v)}
            type="button"
          >
            <UploadOutlined />
            {showUpload ? 'Hide upload' : 'Or upload'}
          </button>
        )}

        {/* Save button, if voters added */}
        {new_voters !== '' && (
          <SaveButton
            onPress={async () => {
              const response = await api(`election/${election_id}/admin/add-voters`, { new_voters })

              if (response.status === 201) {
                const data = await response.json()
                setRemovedDuplicates(data.all_duplicates)
                revalidate(election_id)
                set_new_voters('')
              } else {
                throw await response.json()
              }
            }}
          />
        )}
      </div>

      {/* Upload panel */}
      {showUpload && (
        <div className="-mt-3 mb-4">
          <UploadVoterRollPanel election_id={election_id} />
        </div>
      )}

      <VoterRollUploadsTable />

      {/* Show message if duplicates were removed */}
      <DuplicatesNotAdded {...{ removedDuplicates, setRemovedDuplicates }} />

      <CustomEmailHeaderbar />
      <CustomInvitationEditor />
    </>
  )
}

// import { printEmailHashes } from '../useHashedEmailAccess'
// void printEmailHashes(['example@test.com'])
const voterRollUploadAllowlist: Record<string, string> = {
  '378b22ada9f31e7': 'cd1@g',
  '1471fccb124bbf4': 's@A',
  cb547b8468a4642: 'D@s',
  d12bc8d54668685: 'A@s',
}
