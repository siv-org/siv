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

  const link = `${window.location.origin}/election/${election_id}/vote?auth=link`

  // For free accounts: no switch, always on
  if (isFree)
    return (
      <section className="mb-4 ml-[-5px] rounded-xl border-3 border-solid border-orange-100/90 px-3 py-3 shadow-sm">
        {/* Section title */}
        <h3 className="my-0 text-base font-medium">
          <UsergroupAddOutlined className="relative top-px mr-1.5 text-[20px]" />
          Invite new voters via this shareable link
        </h3>

        {/* Free-plan 50-vote note */}
        <div className="mt-2 mb-3 text-sm leading-6 text-neutral-600">
          <p className="m-0">
            Your free plan includes up to <strong>50 votes per election</strong>.
          </p>
          <p className="mt-2 mb-0">
            As people vote, their names will appear in the table below. Review the list and approve eligible voters.
            Only approved votes will count toward the final results.
          </p>
        </div>

        {/* Share UI */}
        <LinkAndQR {...{ link }} />
      </section>
    )

  async function toggleVoterApplications() {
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

      {voter_applications_allowed && <LinkAndQR {...{ link }} />}
    </section>
  )
}

const LinkAndQR = ({ link }: { link: string }) => (
  <>
    {/* Link */}
    <div className="mt-1 mb-2">
      <span className="text-xs opacity-90">Shareable link:</span>{' '}
      <a href={link} rel="noreferrer" target="_blank">
        {link}
      </a>
    </div>

    {/* QR */}
    <ElectionQR url={link} />
  </>
)
