import { useEffect, useReducer, useState } from 'react'

import { useStored } from '../useStored'
import { InvalidVotersTable } from './InvalidVotersTable'
import { NumVotedRow } from './NumVotedRow'
import { getStatus } from './Signature'
import { StrengthenedCounts } from './StrengthenedCounts'
import { TopBarButtons } from './TopBarButtons'
import { UnlockedStatus } from './UnlockedStatus'
import { use_latest_mailgun_events } from './use-latest-mailgun-events'
import { ValidVotersTable } from './ValidVotersTable'
import { VotesAwaitingApprovalTable } from './VotesAwaitingApprovalTable'

export const ExistingVoters = () => {
  const { election_id, election_manager, esignature_requested, pending_votes, valid_voters, voters } = useStored()
  use_latest_mailgun_events(election_id, voters, election_manager)
  const [checked, set_checked] = useState<boolean[]>(new Array(valid_voters?.length).fill(false))
  const num_voted = valid_voters?.filter((v) => v.has_voted).length || 0
  const num_approved = !esignature_requested
    ? num_voted
    : valid_voters?.filter(({ esignature_review }) => getStatus(esignature_review) === 'approve').length || 0

  const [hide_voted, toggle_hide_voted] = useReducer((state) => !state, false)
  const [hide_approved, toggle_hide_approved] = useReducer((state) => !state, false)

  // Grow checked array to match voters list
  useEffect(() => {
    if (valid_voters && checked.length !== valid_voters.length) {
      const new_checked = [...checked]
      new_checked.length = valid_voters.length
      set_checked(new_checked)
    }
  }, [valid_voters?.length])

  // Don't show anything if we don't have any voters yet
  if (!voters?.length && !pending_votes?.length) return null

  return (
    <>
      {/* Group around Accepted Voters table */}
      {!!valid_voters?.length && (
        <div className="pt-3 pb-1 pl-4 mt-8 -ml-4 rounded shadow-md bg-blue-200/40">
          <UnlockedStatus />
          <StrengthenedCounts />
          <div className="pr-4">
            <TopBarButtons
              {...{
                checked,
                clear_checked: () => set_checked(new Array(valid_voters?.length).fill(false)),
                num_approved,
                num_voted,
              }}
            />
          </div>

          <NumVotedRow
            {...{ hide_approved, hide_voted, num_approved, num_voted, toggle_hide_approved, toggle_hide_voted }}
          />

          <ValidVotersTable {...{ checked, hide_approved, hide_voted, num_voted, set_checked }} />
        </div>
      )}

      <VotesAwaitingApprovalTable />

      <InvalidVotersTable {...{ checked, hide_approved, hide_voted, set_checked }} />
    </>
  )
}
