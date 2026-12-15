import { EditOutlined, ExportOutlined } from '@ant-design/icons'
import { TextField } from '@mui/material'
import { validate as validateEmail } from 'email-validator'
import { CircleCheck, Copy, EyeOff, ShieldCheck } from 'lucide-react'
import { useState } from 'react'

import { api } from '../../api-helper'
import { useUser } from '../auth'
import { ProFeature } from '../ProFeature'
import { SaveButton } from '../SaveButton'
import { revalidate, useStored } from '../useStored'
import { DeliveriesAndFailures } from '../Voters/DeliveriesAndFailures'
import { EncryptionAddress } from './EncryptionAddress'
import { useLatestMailgunEvents } from './use-latest-mailgun'

export type Trustee = { email: string; error?: string; name?: string }
const admin_email = 'admin@siv.org'

export const SetPrivacyProtectors = () => {
  const { isFree } = useUser()
  return isFree ? <FreePlanPrivacy /> : <PrivacyProtectorSetup />
}

const FreePlanPrivacy = () => (
  <div className="max-w-[50rem]">
    <h2 className="hidden sm:block">Privacy</h2>
    <div className="space-y-3 pb-1 leading-6 text-neutral-600">
      <p className="m-0 flex gap-3">
        <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-h26-blue" size={19} />
        <span>
          Every vote is <strong className="font-medium text-neutral-900">encrypted on the voter’s device</strong> before
          submission.
        </span>
      </p>
      <p className="m-0 flex gap-3">
        <EyeOff aria-hidden="true" className="mt-0.5 shrink-0 text-h26-blue" size={19} />
        <span>
          <strong className="font-medium text-neutral-900">Each voter’s choices are private.</strong> Neither election
          administrators nor other voters can see who voted for what.
        </span>
      </p>
    </div>
    <FreeEncryptionAddress />
    <ProFeature title="Privacy Protectors">
      Add an extra layer of privacy by inviting independent people to participate in the vote anonymization ceremony,
      unlock results together, and receive cryptographic proofs of vote privacy.
    </ProFeature>
  </div>
)

const FreeEncryptionAddress = () => {
  const { threshold_public_key: address } = useStored()
  const [feedback, setFeedback] = useState('')
  if (!address) return null

  return (
    <section className="mt-4 flex items-start gap-3 border-0 border-t border-solid border-neutral-200 pt-5">
      <CircleCheck aria-hidden="true" className="mt-0.5 shrink-0 text-h26-green" size={19} />
      <div className="min-w-0">
        <h3 className="m-0 text-sm font-medium leading-6">Election unlocking key created</h3>
        <p className="mb-0 mt-2 text-xs text-neutral-600">Encryption address</p>
        <div className="flex items-center gap-2">
          <code className="min-w-0 select-all break-all text-xs leading-5">{address}</code>
          <button
            aria-label="Copy encryption address"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-h26-blue hover:bg-h26-blue/5 focus-visible:outline-h26-blue"
            onBlur={() => setFeedback('')}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(address)
                setFeedback('Copied')
              } catch {
                setFeedback('Select the address and copy it manually.')
              }
            }}
            title="Copy encryption address"
            type="button"
          >
            <Copy aria-hidden="true" size={16} />
          </button>
        </div>
        <div className="text-xs text-neutral-600" role="status">
          {feedback}
        </div>
      </div>
    </section>
  )
}

const PrivacyProtectorSetup = () => {
  const { election_id, election_manager, threshold_public_key, trustees } = useStored()
  const [new_trustees, set_new_trustees] = useState<Trustee[]>([{ email: '' }])

  useLatestMailgunEvents(election_id, trustees, election_manager)

  return (
    <div className="container">
      <h2 className="hidden sm:block">
        Privacy Protectors <span>(Optional)</span>
      </h2>
      <p>This gives independent Privacy Protectors cryptographic proof that votes are private & anonymous.</p>
      <p>
        ⚠️ If you add them, <b>votes cannot be unlocked and tallied</b> until their same computers run the automatic
        decryption steps.
      </p>
      <p>
        <a href="https://docs.siv.org/privacy/privacy-protectors" rel="noreferrer" target="_blank">
          <ExportOutlined className="mr-1" />
          Learn more
        </a>
      </p>

      <br />

      {!trustees?.length ? (
        <div>
          <p>
            <i>Privacy Protectors:</i>
          </p>
          {new_trustees.map((_, i) => (
            <div className="row" key={i}>
              <span>{i + 1}.</span>
              <TextField
                error={!!new_trustees[i].error}
                helperText={new_trustees[i].error}
                label="Email"
                onChange={(event) => {
                  const update = [...new_trustees]
                  update[i].email = event.target.value
                  delete update[i].error
                  set_new_trustees(update)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') document.getElementById(`name-input-${i}`)?.focus()
                }}
                size="small"
                style={{ marginBottom: 5, marginRight: 15, width: 220 }}
                value={new_trustees[i].email || ''}
                variant="outlined"
              />
              <TextField
                className="name-input"
                id={`name-input-${i}`}
                label="Name"
                onChange={(event) => {
                  const update = [...new_trustees]
                  update[i].name = event.target.value
                  set_new_trustees(update)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') document.getElementById('add-another')?.click()
                }}
                size="small"
                style={{ width: 220 }}
                value={new_trustees[i].name || ''}
                variant="outlined"
              />
            </div>
          ))}

          <a id="add-another" onClick={() => set_new_trustees([...new_trustees, { email: '' }])}>
            + Add another
          </a>

          <SaveButton
            onPress={async () => {
              // Remove empty rows
              const not_empty = new_trustees.filter(({ email, name }) => email || name)
              set_new_trustees(not_empty)

              // Validate emails
              let errored = false
              not_empty.map(({ email }, i) => {
                if (!email) {
                  errored = true
                  const update = [...not_empty]
                  update[i].error = 'Missing email'
                  return set_new_trustees(update)
                }

                if (!validateEmail(email)) {
                  errored = true
                  const update = [...not_empty]
                  update[i].error = 'Invalid email'
                  return set_new_trustees(update)
                }
              })
              if (errored) return

              const trustees: Trustee[] = not_empty.map(({ email, name }) => ({
                email: email.trim().toLowerCase(),
                name: name?.trim(),
              }))

              const response = await api(`election/${election_id}/admin/add-trustees`, { trustees })

              if (response.status === 201) {
                revalidate(election_id)
              } else {
                alert(JSON.stringify(await response.json()))
                throw await response.json()
              }
            }}
            text={
              !new_trustees.some((t) => t.email || t.name)
                ? 'Skip'
                : `Finalize & Send Invitation${new_trustees.length > 1 ? 's' : ''}`
            }
          />
        </div>
      ) : (
        trustees.length > 1 && (
          <table className="block w-full pb-3 overflow-auto border-collapse [&_tr>*]:[border:1px_solid_#ccc] [&_tr>*]:px-2.5 [&_tr>*]:py-[3px]">
            <thead>
              <tr className="bg-[#f9f9f9] text-[11px]">
                <th>#</th>
                <th>email</th>
                <th>name</th>
                <th style={{ width: 50 }}>invite delivered</th>
                <th style={{ width: 100 }}>setup stage completed</th>
                <th>device</th>
              </tr>
            </thead>
            <tbody>
              {trustees.slice(1).map(({ device, email, mailgun_events, name, stage = 0 }, index) => (
                <tr key={email}>
                  <td>{index + 1}</td>
                  <td>
                    <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>{email}</span>
                      {/* Edit email btn */}
                      <span
                        className="visible-on-parent-hover"
                        onClick={async () => {
                          const new_email = prompt('Edit email?', email)

                          if (!new_email || new_email === email) return

                          if (!validateEmail(new_email)) return alert(`Invalid email: '${new_email}'`)

                          // Store new email in API
                          const response = await api(`election/${election_id}/admin/edit-trustee-email`, {
                            new_email,
                            old_email: email,
                          })

                          if (response.status === 201) {
                            revalidate(election_id)
                          } else {
                            const json = await response.json()
                            console.error(json)
                            alert(json.error)
                          }
                        }}
                      >
                        &nbsp;
                        <EditOutlined />
                      </span>
                    </span>
                  </td>
                  <td>{name}</td>
                  {email === admin_email ? (
                    <td style={{ textAlign: 'center' }}>✓</td>
                  ) : (
                    <DeliveriesAndFailures {...mailgun_events} checkmarkOnly />
                  )}

                  <td style={{ textAlign: 'center' }}>{stage} of 12</td>

                  <td style={{ fontSize: 12, textAlign: 'center' }}>{device}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}
      {(trustees?.length || 0) > 1 && !threshold_public_key && (
        <p>
          <br />
          <i>Waiting for Privacy Protectors to complete the Pre-Election setup...</i>
        </p>
      )}
      <EncryptionAddress />
      <style global jsx>{`
        @media (max-width: 780px) {
          .name-input {
            margin-left: 47px;
            margin-top: 7px;
          }

          #default-trustee {
            display: block;
          }
        }
      `}</style>
      <style jsx>{`
        h2 span {
          font-size: 12px;
          font-weight: 500;
          margin-left: 5px;
          opacity: 0.8;
        }

        li {
          padding-left: 8px;
          margin-bottom: 5px;
        }

        li span {
          margin-right: 26px;
        }

        .row {
          margin-bottom: 15px;
        }

        .row span {
          margin-right: 15px;
          margin-left: 20px;
          position: relative;
          top: 9px;
        }

        .row input {
          margin-right: 15px;
          margin-top: 21px;
          padding: 5px 5px;
        }

        #add-another {
          display: block;
          margin-left: 20px;
          cursor: pointer;
        }

        td .visible-on-parent-hover {
          opacity: 0;
        }
        td:hover .visible-on-parent-hover {
          opacity: 0.5;
        }

        .visible-on-parent-hover:hover {
          cursor: pointer;
          opacity: 1 !important;
        }
      `}</style>
    </div>
  )
}
