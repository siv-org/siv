import { EditOutlined } from '@ant-design/icons'
import { validate as validateEmail } from 'email-validator'
import { useReducer, useState } from 'react'
import { api } from 'src/api-helper'

import { useUser } from '../auth'
import { revalidate, useStored } from '../useStored'
import { CheckboxCell, CheckboxHeaderCell, hoverable } from './CheckboxCell'
import { DeliveriesAndFailures } from './DeliveriesAndFailures'
import { mask } from './mask-token'
import { QueuedCell } from './QueuedCell'
import { getStatus, Signature } from './Signature'
import { Tooltip } from './Tooltip'
import { use_multi_select } from './use-multi-select'
import { useVoterInvites } from './useVoterInvites'
import { voteTimestampsTooltip } from './VoteTimestampsTooltip'

export const ValidVotersTable = ({
  checked,
  hide_approved,
  hide_voted,
  num_voted,
  set_checked,
}: {
  checked: boolean[]
  hide_approved: boolean
  hide_voted: boolean
  num_voted: number
  set_checked: (checked: boolean[]) => void
}) => {
  const { isFree } = useUser()
  const { election_id, esignature_requested, voters } = useStored()
  const [mask_tokens, toggle_tokens] = useReducer((state) => !state, true)
  const { last_selected, pressing_shift, set_last_selected } = use_multi_select()
  const [showAll, setShowAll] = useState(false)

  const voterInvites = useVoterInvites()

  if (!voters) return null

  // Use validIndex for checked[] array, not displayIndex
  const valid_voters_list = voters.filter(({ invalidated }) => !invalidated)
  const shown_voters = valid_voters_list
    .map((voter, validIndex) => ({ ...voter, validIndex }))
    .filter(
      ({ esignature_review, has_voted }) =>
        (!has_voted || !hide_voted) && (getStatus(esignature_review) !== 'approve' || !hide_approved),
    )

  const visible_indices = shown_voters.map((v) => v.validIndex)

  const shouldShowDisplayNameColumn = shown_voters.some(({ display_name }) => !!display_name?.trim())

  const shouldShowRegistrationColumns =
    // eslint-disable-next-line no-prototype-builtins
    shown_voters.some((voter) => voter.hasOwnProperty('is_email_verified'))

  // Pagination logic
  const pageSize = 200
  const totalPages = Math.ceil(shown_voters.length / pageSize)
  const page = 1
  const onThisPage = shown_voters.slice((page - 1) * pageSize, page * pageSize)

  return (
    <>
      <div>Approved Voters</div>
      <table className="block w-full mt-1 pb-3 overflow-auto border-collapse [&_tr>*]:[border:1px_solid_#ccc] [&_tr>*]:px-2.5 [&_tr>*]:py-[3px]">
        <thead>
          <tr className="bg-[#f9f9f9] text-[11px]">
            <CheckboxHeaderCell {...{ checked, set_checked, set_last_selected, visible_indices }} />
            <th>#</th>
            {shouldShowRegistrationColumns && (
              <>
                <th>first name</th>
                <th>last name</th>
              </>
            )}
            {shouldShowDisplayNameColumn && <th>display name</th>}
            <th>email</th>
            {shouldShowRegistrationColumns && <th>email verified?</th>}
            <th className={hoverable} onClick={toggle_tokens}>
              {mask_tokens ? 'masked' : 'full'}
              <br />
              auth token
            </th>
            {!isFree && (
              <>
                <th className="w-[50px]">invite queued</th>
                <th className="w-[50px]">invite delivered</th>
              </>
            )}
            <th>voted</th>
            {esignature_requested && (
              <th
                className={hoverable}
                onClick={() => {
                  if (confirm(`Do you want to approve all ${num_voted} signatures?`)) {
                    api(`election/${election_id}/admin/review-signature`, {
                      emails: shown_voters.filter(({ has_voted }) => has_voted).map((v) => v.email),
                      review: 'approve',
                    })
                  }
                }}
              >
                signature
              </th>
            )}
          </tr>
        </thead>
        <tbody className="[&_td]:whitespace-nowrap bg-white">
          {(showAll ? shown_voters : onThisPage).map(
            (
              {
                added_at,
                auth_added_at,
                auth_token,
                created_at,
                display_name,
                email,
                esignature,
                esignature_review,
                first_name,
                has_voted,
                invite_queued,
                is_email_verified,
                last_name,
                mailgun_events,
                validIndex,
                verified_email_at,
              },
              displayIndex,
            ) => {
              const timestampsTooltip = voteTimestampsTooltip({
                added_at,
                auth_added_at,
                created_at,
                verified_email_at,
                was_manually_approved: email.endsWith('.approved'),
              })
              return (
                <tr className={`${checked[validIndex] && 'bg-[#f1f1f1]'}`} key={email}>
                  <CheckboxCell
                    {...{
                      checked,
                      index: validIndex,
                      last_selected,
                      pressing_shift,
                      set_checked,
                      set_last_selected,
                      visible_indices,
                    }}
                  />

                  <Tooltip placement="top" tooltip={timestampsTooltip}>
                    <td className={`${timestampsTooltip ? 'cursor-help' : ''}`}>{displayIndex + 1}</td>
                  </Tooltip>
                  {shouldShowRegistrationColumns && (
                    <>
                      <td>{first_name}</td>
                      <td>{last_name}</td>
                    </>
                  )}
                  {shouldShowDisplayNameColumn && (
                    <td>
                      <span className="flex justify-between group">
                        <span>{display_name}</span>
                        {/* Edit display name btn */}
                        <span
                          className="group-hover:opacity-50 opacity-0 cursor-pointer hover:!opacity-100"
                          onClick={async () => {
                            const new_display_name = prompt('Edit display name?', display_name || '')
                            if (new_display_name === null) return
                            if (new_display_name.trim() === (display_name || '').trim()) return

                            const response = await api(`election/${election_id}/admin/edit-voter-display-name`, {
                              email,
                              new_display_name,
                            })

                            if (response.status === 201) {
                              revalidate(election_id)
                            } else {
                              console.error(await response.json())
                            }
                          }}
                        >
                          &nbsp;
                          <EditOutlined />
                        </span>
                      </span>
                    </td>
                  )}

                  <td>
                    <span className="flex justify-between group">
                      <span>{email}</span>
                      {/* Edit email btn */}
                      <span
                        className="group-hover:opacity-50 opacity-0 cursor-pointer hover:!opacity-100"
                        onClick={async () => {
                          const new_email = prompt('Edit email?', email)

                          if (!new_email || new_email === email) return

                          if (!validateEmail(new_email)) return alert(`Invalid email: '${new_email}'`)

                          // Store new email in API
                          const response = await api(`election/${election_id}/admin/edit-voter-email`, {
                            new_email,
                            old_email: email,
                          })

                          if (response.status === 201) {
                            revalidate(election_id)
                          } else {
                            console.error(response.json())
                            // throw await response.json()
                          }
                        }}
                      >
                        &nbsp;
                        <EditOutlined />
                      </span>
                    </span>
                  </td>
                  {shouldShowRegistrationColumns && <td className="text-center">{is_email_verified ? '✓' : ''}</td>}
                  <td className="font-mono text-[12px]">{mask_tokens ? mask(auth_token) : auth_token}</td>

                  {!isFree && (
                    <>
                      <QueuedCell {...{ invite_queued }} />
                      <DeliveriesAndFailures {...mailgun_events} deliveries={voterInvites[email]} />
                    </>
                  )}

                  {has_voted ? (
                    <Tooltip placement="top" tooltip={timestampsTooltip}>
                      <td className="font-bold text-center cursor-help">✓</td>
                    </Tooltip>
                  ) : (
                    <td className="font-bold text-center" />
                  )}

                  {esignature_requested &&
                    (has_voted ? <Signature {...{ election_id, email, esignature, esignature_review }} /> : <td />)}
                </tr>
              )
            },
          )}
        </tbody>
      </table>
      {totalPages > 1 && !showAll && (
        <div className="text-[13px] mt-2.5">
          Showing only first {pageSize} of {shown_voters.length}.{' '}
          <a className="cursor-pointer" onClick={() => setShowAll(true)}>
            (Show All)
          </a>
        </div>
      )}
    </>
  )
}
