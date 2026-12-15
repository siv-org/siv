import type { AdminAllElectionsResponse, Election } from 'api/admin-all-elections'

import { ChevronDown, Layers } from 'lucide-react'
import Link from 'next/link'
import { useReducer, useRef, useState } from 'react'
import { api } from 'src/api-helper'
import useSWR, { mutate } from 'swr'
import TimeAgo from 'timeago-react'

import { Spinner } from './Spinner'

export const fetcher = (url: string) =>
  fetch(url).then(async (resp) => {
    if (!resp.ok) throw await resp.json()
    return await resp.json()
  })

export const useAllYourElections = () => useSWR('/api/admin-all-elections', fetcher)

export const AllYourElections = () => {
  const [show, toggle] = useReducer((state) => !state, false)
  const [inArchiveMode, setInArchiveMode] = useState(false)
  const [draftActiveIds, setDraftActiveIds] = useState<Set<string>>(() => new Set())
  const [isSaving, setIsSaving] = useState(false)
  const prevActiveIdsRef = useRef<Set<string>>(new Set())

  // Load the aggregated count on first render
  const { data: counts } = useSWR('/api/admin-elections-count', fetcher)

  // Only start fetching the full list when expanded
  const { data: listData, isLoading: listLoading } = useSWR<AdminAllElectionsResponse>(
    show ? '/api/admin-all-elections' : null,
    fetcher,
  )
  const elections = listData?.elections
  const total_count = elections?.length ?? 0

  const active_elections = elections?.filter((e: Election) => !e.archived_at) ?? []
  const archived_count = total_count - active_elections.length

  if (!counts || (!counts.election_count && !counts.archived_count)) return null

  return (
    <section className="mt-5 rounded-2xl border border-solid border-black/5 bg-white">
      <h2 className="m-0 font-normal">
        <button
          aria-expanded={show}
          className="flex min-h-16 w-full cursor-pointer items-center gap-2.5 rounded-2xl border-0 bg-transparent px-5 py-5 text-left text-[15px] font-normal text-h26-text hover:text-h26-green focus-visible:outline-h26-green sm:px-8 xl:px-10"
          disabled={isSaving}
          onClick={() => {
            toggle()
            if (!show) {
              setInArchiveMode(false)
              setDraftActiveIds(new Set())
            }
          }}
          type="button"
        >
          <Layers aria-hidden="true" className="shrink-0" size={18} strokeWidth={1.6} />
          <span className="font-serif26 text-xl">Your ballots</span>
          <span className="ml-auto tabular-nums text-h26-textSecondary">
            {counts.election_count || `${counts.archived_count} archived`}
          </span>
          <ChevronDown aria-hidden="true" className={show ? 'rotate-180' : ''} size={16} />
        </button>
      </h2>

      {show && (
        <ul className="m-0 px-5 pb-5 sm:px-8 xl:px-10">
          {/* Loading... message */}
          {listLoading && (
            <li className="animate-pulse" role="status">
              Loading…
            </li>
          )}

          {inArchiveMode && !!elections?.length && (
            <li className="mb-2 list-none border-0 border-b border-solid border-h26-border">
              <label className="inline-flex min-h-11 cursor-pointer items-center font-medium text-h26-green">
                <input
                  checked={draftActiveIds.size === total_count}
                  className="mr-2 cursor-pointer accent-h26-green"
                  disabled={isSaving}
                  onChange={(event) =>
                    setDraftActiveIds(new Set(event.target.checked ? elections.map((e) => e.id) : []))
                  }
                  ref={(input) => {
                    if (input) input.indeterminate = draftActiveIds.size > 0 && draftActiveIds.size < total_count
                  }}
                  type="checkbox"
                />
                Select all
              </label>
              <span className="ml-3 text-sm text-h26-textSecondary">Only checked ballots will be active.</span>
            </li>
          )}

          {!inArchiveMode
            ? // Normal list, not in archive mode
              active_elections.map(({ created_at, election_title, id }: Election) => (
                <li className="ml-5 min-h-[1.25rem] break-words" key={id}>
                  <Link
                    className="text-h26-green hover:underline focus-visible:outline-h26-green"
                    href={`/admin/${id}/voters`}
                  >
                    <TimeAgo datetime={new Date(created_at._seconds * 1000)} />: {election_title}
                  </Link>
                </li>
              ))
            : // Archive mode list — active + archived, & checkboxes to toggle
              elections?.map(({ archived_at, created_at, election_title, id }: Election) => (
                <li
                  className={`flex items-baseline min-h-[1.25rem] break-words ${archived_at ? 'opacity-60' : ''}`}
                  key={id}
                >
                  {/* Checkbox: Shown/hidden */}
                  <input
                    aria-label={`Keep ${election_title} active`}
                    checked={draftActiveIds.has(id)}
                    className="mr-2 cursor-pointer shrink-0 accent-h26-green"
                    disabled={isSaving}
                    onChange={function toggleDraftActive() {
                      setDraftActiveIds((prev) => {
                        const next = new Set(prev)
                        if (next.has(id)) next.delete(id)
                        else next.add(id)

                        return next
                      })
                    }}
                    type="checkbox"
                  />
                  {/* Link to Election */}
                  <Link href={`/admin/${id}/voters`}>
                    <TimeAgo datetime={new Date(created_at._seconds * 1000)} />: {election_title}
                    {archived_at ? <span className="text-[12px] ml-1 opacity-70">(archived)</span> : null}
                  </Link>
                </li>
              ))}

          {/* Archive controls */}
          {!listLoading && !!elections?.length && (
            <li className="mt-3 mb-2 list-none">
              {!inArchiveMode ? (
                // Start Archive mode
                <button
                  className="text-[15px] cursor-pointer border border-solid border-black/30 bg-white rounded-md p-2 text-neutral-600 hover:bg-black/5 active:bg-black/10"
                  onClick={() => {
                    if (!elections?.length) return
                    const prev = new Set<string>(
                      elections.filter((e: Election) => !e.archived_at).map((e: Election) => e.id),
                    )
                    prevActiveIdsRef.current = prev
                    setDraftActiveIds(new Set(prev))
                    setInArchiveMode(true)
                  }}
                  type="button"
                >
                  {archived_count} election{archived_count === 1 ? '' : 's'} archived
                </button>
              ) : (
                // Save button
                <button
                  className="p-2 bg-blue-50 rounded-md border border-solid cursor-pointer text-[15px] border-blue-500 hover:bg-blue-100 active:bg-blue-200"
                  disabled={isSaving}
                  onClick={async function saveArchiveChanges() {
                    if (!elections?.length) return
                    const prev = prevActiveIdsRef.current
                    const draft = draftActiveIds
                    const toArchive = [...prev].filter((i) => !draft.has(i))
                    const toUnarchive = [...draft].filter((i) => !prev.has(i))
                    if (!toArchive.length && !toUnarchive.length) {
                      setInArchiveMode(false)
                      setDraftActiveIds(new Set())
                      return
                    }

                    setIsSaving(true)
                    for (const i of toArchive) {
                      const resp = await api(`election/${i}/admin/archive-election`)
                      if (!resp.ok) {
                        const err = await resp.json().catch(() => ({}))
                        alert((err as { error?: string }).error || 'Archive failed')
                        await Promise.all([mutate('/api/admin-all-elections'), mutate('/api/admin-elections-count')])
                        setIsSaving(false)
                        return
                      }
                    }
                    for (const i of toUnarchive) {
                      const resp = await api(`election/${i}/admin/archive-election`, { unarchive: true })
                      if (!resp.ok) {
                        const err = await resp.json().catch(() => ({}))
                        alert((err as { error?: string }).error || 'Restore failed')
                        await Promise.all([mutate('/api/admin-all-elections'), mutate('/api/admin-elections-count')])
                        setIsSaving(false)
                        return
                      }
                    }
                    await Promise.all([mutate('/api/admin-all-elections'), mutate('/api/admin-elections-count')])
                    setInArchiveMode(false)
                    setDraftActiveIds(new Set())
                    setIsSaving(false)
                  }}
                  type="button"
                >
                  {isSaving && <Spinner />} &nbsp;Sav{!isSaving ? 'e' : 'ing'}: {draftActiveIds.size} active,{' '}
                  {total_count - draftActiveIds.size} archived
                </button>
              )}
            </li>
          )}
        </ul>
      )}
    </section>
  )
}
