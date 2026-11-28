import { TextField } from '@mui/material'
import { validate as validateEmail } from 'email-validator'
import { useRouter } from 'next/router'
import { InputHTMLAttributes, RefObject, useRef, useState } from 'react'
import { OnClickButton } from 'src/_shared/Button'
import { api } from 'src/api-helper'

import {
  optionalEmail,
  requiresAdditionalAuthInfo,
  validateAdditionalAuthInfo,
  validateAuthNames,
} from './linkAuthInfo'

export const VoterAuthInfoForm = () => {
  const [emailError, setEmailError] = useState('')
  const [submissionError, setSubmissionError] = useState('')
  const [first_name, setFirstName] = useState('')
  const [last_name, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [birthMonth, setBirthMonth] = useState('')
  const [birthDay, setBirthDay] = useState('')
  const [birthYear, setBirthYear] = useState('')
  const [statusNumber, setStatusNumber] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submitBtn = useRef<HTMLAnchorElement>(null)
  const router = useRouter()
  const { election_id, link: link_auth } = router.query as { election_id?: string; link?: string }

  const enableAdditionalAuthInfo = requiresAdditionalAuthInfo(election_id || '')
  const currentYear = new Date().getFullYear()

  return (
    <section>
      <Row>
        <Item autoFocus label="First Name" required setter={setFirstName} />
        <Item label="Last Name" required setter={setLastName} />
      </Row>

      <Row>
        <Item
          errorSetter={setEmailError}
          errorString={emailError}
          label={`Email (${optionalEmail.includes(election_id || '') ? 'optional' : 'to be verified'})`}
          onEnter={submitBtn}
          setter={setEmail}
        />
      </Row>

      {enableAdditionalAuthInfo && (
        <>
          <fieldset className="mb-5 min-w-0">
            <legend className="mb-3 text-sm font-medium text-slate-700">Date of Birth</legend>
            <div className="grid grid-cols-[1.3fr_0.8fr_1fr] gap-2 sm:gap-3">
              <Item
                inputProps={{ autoComplete: 'bday-month' }}
                label="Month"
                options={Array.from({ length: 12 }, (_, i) => ({
                  label: `${i + 1} - ${new Date(2000, i, 1).toLocaleString('en', { month: 'short' })}`,
                  value: i + 1,
                }))}
                required
                setter={setBirthMonth}
              />
              <Item
                inputProps={{ autoComplete: 'bday-day' }}
                label="Day"
                options={Array.from({ length: 31 }, (_, i) => ({ label: i + 1, value: i + 1 }))}
                required
                setter={setBirthDay}
              />
              <Item
                inputProps={{ autoComplete: 'bday-year' }}
                label="Year"
                // ponytail: Birth years go back to 1900; extend the range if earlier dates are needed.
                options={Array.from({ length: currentYear - 1899 }, (_, i) => ({
                  label: currentYear - i,
                  value: currentYear - i,
                }))}
                required
                setter={setBirthYear}
              />
            </div>
          </fieldset>
          <Row>
            <Item
              inputProps={{ inputMode: 'numeric', maxLength: 10 }}
              label="10-digit Status Number"
              required
              setter={setStatusNumber}
            />
          </Row>
        </>
      )}

      <OnClickButton
        background="#002868"
        className="w-full text-base text-center shadow-sm"
        disabled={(!validateEmail(email) && !optionalEmail.includes(election_id || '')) || !!emailError || submitting}
        error={!!submissionError}
        helperText={submissionError}
        invertColor
        onClick={async () => {
          setSubmissionError('')
          const nameError = validateAuthNames(first_name, last_name)
          if (nameError) return setSubmissionError(nameError)

          // Validate email if present
          if (email && !validateEmail(email) && !optionalEmail.includes(election_id || ''))
            return setEmailError('Invalid email address')

          const additionalAuthInfo = {
            birthday:
              birthYear && birthMonth && birthDay
                ? `${birthYear}${birthMonth.padStart(2, '0')}${birthDay.padStart(2, '0')}`
                : '',
            statusNumber,
          }
          if (enableAdditionalAuthInfo) {
            const error = validateAdditionalAuthInfo(additionalAuthInfo)
            if (error) return setSubmissionError(error)
          }

          setSubmitting(true)
          const payload = {
            email,
            first_name,
            last_name,
            link_auth,
            ...(enableAdditionalAuthInfo ? { additionalAuthInfo } : {}),
          }

          const response = await api(`election/${election_id}/submit-link-auth-info`, payload)
          setSubmitting(false)

          // Handle errors from server
          if (!response.ok) {
            const responseJson = await response.json()
            if (!responseJson?.error) {
              console.error('submission responseJson', responseJson)
              return setSubmissionError('Unknown error')
            }
            console.error('submission responseJson.error', responseJson?.error)
            return setSubmissionError(responseJson?.error)
          }

          // Store the email address locally so we can remind them later to check it
          if (email) localStorage.setItem(`registration-${link_auth}`, email)

          // Seed auth_added_at for a future incomplete-voter /auth bounce (no redirect yet)
          try {
            const voteKey = `voter-${election_id}-link`
            const voteState = JSON.parse(localStorage.getItem(voteKey) || '{}')

            // Manually instead of dispatch(), since we don't have access to the dispatch function here
            localStorage.setItem(voteKey, JSON.stringify({ ...voteState, auth_added_at: new Date().toISOString() }))
          } catch {
            // ignore
          }

          // Redirect back to submission screen
          router.push(`${window.location.origin}/election/${election_id}/vote?auth=link&link_auth=${link_auth}`)
        }}
        ref={submitBtn}
        style={{ borderColor: '#002868', borderRadius: 10, margin: 0, padding: '14px 16px' }}
      >
        <>Submit{submitting ? 'ting...' : ''}</>
      </OnClickButton>
    </section>
  )
}

function Item({
  autoFocus,
  errorSetter,
  errorString,
  inputProps,
  label,
  onEnter,
  options,
  required,
  setter,
}: {
  autoFocus?: boolean
  errorSetter?: (v: string) => void
  errorString?: string
  inputProps?: InputHTMLAttributes<HTMLInputElement>
  label: string
  onEnter?: RefObject<HTMLAnchorElement>
  options?: { label: number | string; value: number }[]
  required?: boolean
  setter: (v: string) => void
}) {
  return (
    <TextField
      autoFocus={autoFocus}
      InputLabelProps={{ shrink: options ? true : undefined }}
      {...{ inputProps, label, required }}
      error={!!errorString}
      helperText={errorString}
      onChange={(event) => {
        errorSetter?.('')
        setter(event.target.value)
      }}
      onKeyDown={(event) => event.key === 'Enter' && onEnter?.current?.click()}
      select={!!options}
      SelectProps={{ native: true }}
      sx={{
        '& .MuiInputLabel-root': { fontSize: 16 },
        // ponytail: Hide the unused notch instead of animating it closed, avoiding stale border gaps.
        '& .MuiInputLabel-root:not(.MuiInputLabel-shrink) ~ .MuiOutlinedInput-root legend': { display: 'none' },
        '& .MuiOutlinedInput-root': {
          '&.Mui-focused fieldset': { borderColor: '#002868' },
          '&:hover fieldset': { borderColor: '#94a3b8' },
          '& fieldset': { borderColor: '#cbd5e1' },
          borderRadius: '10px',
          fontSize: 16,
        },
        flex: 1,
        minWidth: 0,
      }}
      variant="outlined"
    >
      {options && <option value="">—</option>}
      {options?.map(({ label, value }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </TextField>
  )
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="mb-5 flex flex-col gap-3 sm:flex-row">{children}</div>
}
