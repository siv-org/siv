import { unTruncateSelection } from 'src/status/un-truncate-selection'

import { State } from '../vote-state'

/** Card showing the voter's verification number and their selections */
export const UnlockedVote = ({ columns, state }: { columns: string[]; state: State }) => (
  <div className="overflow-hidden rounded-xl border border-solid border-black/10 shadow-sm">
    {/* Top: verification number section */}
    <div className="bg-[#eaf5ee] px-4 py-5 text-center">
      <p className="m-0 text-[13px] font-medium text-h26-green">Verification number</p>
      <p className="m-0 mt-1 whitespace-nowrap text-[28px] font-semibold leading-tight tracking-wide tabular-nums text-h26-text">
        {state.tracking?.padStart(14, '0')}
      </p>
    </div>

    {/* Bottom: one row per question */}
    <dl className="px-4 m-0 sm:px-5">
      {columns.map((c) => {
        const vote = state.plaintext[c]
        return (
          <div
            className="flex gap-6 justify-between items-baseline py-3 border-0 border-t border-solid border-black/10 first:border-t-0"
            key={c}
          >
            {/* Left: question id */}
            <dt className="min-w-0 break-words text-[13px] text-black/60">{c === 'vote' ? 'Your vote' : c}</dt>
            {/* Right: what they voted for (empty if left blank) */}
            <dd className="m-0 min-w-0 break-words text-right text-[15px] font-medium">
              {vote === 'BLANK' ? '' : unTruncateSelection(vote, state.ballot_design || [], c)}
            </dd>
          </div>
        )
      })}
    </dl>
  </div>
)
