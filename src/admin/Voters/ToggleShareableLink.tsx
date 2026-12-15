import { UsergroupAddOutlined } from '@ant-design/icons'
import { useState } from 'react'

import { api } from '../../api-helper'
import { useUser } from '../auth'
import { Switch } from '../BallotDesign/Switch'
import { Spinner } from '../Spinner'
import { revalidate, useStored } from '../useStored'
import { ElectionQR } from './ElectionQR'

export const ToggleShareableLink = () => {
  const { isFree } = useUser()
  const [updating, setUpdating] = useState(false)
  const { election_id, voter_applications_allowed } = useStored()
  // ponytail: Preview the Free default locally until election creation enables public links.
  const [previewEnabled, setPreviewEnabled] = useState(true)
  const enabled = isFree ? previewEnabled : !!voter_applications_allowed
  if (!election_id) return null

  async function toggleVoterApplications() {
    if (isFree) return setPreviewEnabled(!previewEnabled)
    setUpdating(true)
    const response = await api(`election/${election_id}/admin/set-voter-applications-allowed`, {
      voter_applications_allowed: !voter_applications_allowed,
    })

    if (response.status === 201) {
      revalidate(election_id)
      setUpdating(false)
    } else {
      throw await response.json()
    }
  }

  const link = `${window.location.origin}/election/${election_id}/vote?auth=link`

  return (
    <section
      className={`mb-16 p-1 ml-[-5px] ${
        enabled && 'border-3 border-solid border-orange-100/90 rounded-xl px-3 mb-4 shadow-sm'
      }`}
    >
      <label className="cursor-pointer" onClick={toggleVoterApplications}>
        <UsergroupAddOutlined className="text-[20px] mr-1.5" />
        Allow new voters to join via shareable link?
      </label>
      <span className="relative bottom-[3px] ml-2">
        <Switch checked={enabled} label="" onClick={toggleVoterApplications} />
      </span>
      {updating && <Spinner />}
      {isFree && (
        <div className="mb-3 mt-2 text-sm leading-6 text-neutral-600">
          <p className="m-0">
            Your free plan includes up to <strong>50 votes per election</strong>.
          </p>
          <p className="mb-0 mt-2">
            As people vote, their names will appear in the table below. Review the list and approve eligible voters.
            Only approved votes will count toward the final results.
          </p>
        </div>
      )}

      {isFree && enabled !== !!voter_applications_allowed && (
        <p className="my-1 text-xs text-neutral-600" role="status">
          Preview only. Public voting is {voter_applications_allowed ? 'on' : 'off'} for this election.
        </p>
      )}
      {enabled && (
        <>
          <div className="mt-1 mb-2">
            <span className="text-xs opacity-90">Shareable link:</span>{' '}
            <a className="break-all" href={link} rel="noreferrer" target="_blank">
              {link}
            </a>
          </div>
          <ElectionQR url={link} />
        </>
      )}
    </section>
  )
}
