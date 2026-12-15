import router from 'next/router'
import { useState } from 'react'

import { api } from '../api-helper'

export const CreateNewElection = () => {
  const [election_title, set_title] = useState('')
  const [pending, set_pending] = useState(false)
  const [error, set_error] = useState('')

  return (
    <form
      className="mt-0"
      onSubmit={async (event) => {
        event.preventDefault()
        if (pending || !election_title.trim()) return
        set_pending(true)
        set_error('')
        try {
          const response = await api('create-election', { election_title: election_title.trim() })
          if (response.status !== 201) throw new Error('Unable to create your ballot. Please try again.')
          const { election_id } = await response.json()
          await router.push(`/admin/${election_id}/ballot-design`)
        } catch {
          set_error('Unable to create your ballot. Please try again. Your title is still here.')
        } finally {
          set_pending(false)
        }
      }}
    >
      <div className="flex flex-col items-stretch gap-3 pt-2 sm:flex-row xl:gap-5">
        <label
          className="relative min-w-0 flex-1 text-neutral-600 antialiased focus-within:text-h26-green"
          htmlFor="election-title"
        >
          <span className="absolute left-2.5 top-0 -translate-y-1/2 bg-white px-1.5 text-sm">
            Ballot title
          </span>
          <input
            className="block w-full rounded-lg border border-solid border-gray-800/50 bg-white px-4 pb-3.5 pt-5 text-base tracking-[0.01em] text-h26-text placeholder:text-[15px] placeholder:text-neutral-500 focus:border-h26-green focus:outline-none focus:ring-2 focus:ring-h26-green/20"
            id="election-title"
            onChange={(event) => set_title(event.target.value)}
            placeholder="e.g. Board election 2026"
            required
            value={election_title}
          />
        </label>
        <button
          aria-busy={pending}
          className="min-h-[48px] shrink-0 cursor-pointer rounded-lg border border-solid border-h26-green bg-h26-green px-5 py-2.5 text-[15px] font-medium text-white transition-colors hover:bg-h26-greenHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-h26-green disabled:cursor-default disabled:opacity-60"
          disabled={pending || !election_title.trim()}
          id="election-title-save"
          type="submit"
        >
          {pending ? 'Creating…' : 'Create ballot'}
        </button>
      </div>
      {error && (
        <p className="mt-3 text-red-700" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
