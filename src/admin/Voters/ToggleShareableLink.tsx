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
  if (!election_id) return null

  async function toggleVoterApplications() {
    // Free accounts always keep public link enabled
    if (isFree && voter_applications_allowed)
      return alert('For free accounts, public election links are always enabled.')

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
        voter_applications_allowed && 'border-3 border-solid border-orange-100/90 rounded-xl px-3 mb-4 shadow-sm'
      }`}
    >
      <label className="cursor-pointer" onClick={toggleVoterApplications}>
        <UsergroupAddOutlined className="text-[20px] mr-1.5" />
        Allow new voters to join via shareable link?
      </label>
      <span className="relative bottom-[3px] ml-2">
        <Switch checked={!!voter_applications_allowed} label="" onClick={toggleVoterApplications} />
      </span>
      {updating && <Spinner />}
      {isFree && (
        <div className="mt-2 mb-3 text-sm leading-6 text-neutral-600">
          <p className="m-0">
            Your free plan includes up to <strong>50 votes per election</strong>.
          </p>
          <p className="mt-2 mb-0">
            As people vote, their names will appear in the table below. Review the list and approve eligible voters.
            Only approved votes will count toward the final results.
          </p>
        </div>
      )}

      {voter_applications_allowed && (
        <>
          <div className="mt-1 mb-2">
            <span className="text-xs opacity-90">Shareable link:</span>{' '}
            <a href={link} rel="noreferrer" target="_blank">
              {link}
            </a>
          </div>
          <ElectionQR url={link} />
        </>
      )}
    </section>
  )
}
