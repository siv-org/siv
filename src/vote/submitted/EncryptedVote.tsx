import { State } from '../vote-state'

const label = 'text-[13px] text-black/60'
const value = 'm-0 mb-3 break-all font-mono text-xs leading-relaxed last:mb-0'

/** Stacked rather than tabular, so the full ciphertext is readable on phones */
export const EncryptedVote = ({ auth, columns, state }: { auth: string; columns: string[]; state: State }) => (
  <dl className="m-0 rounded-lg bg-black/[0.03] p-4">
    <dt className={label}>auth</dt>
    <dd className={value}>{auth}</dd>

    {columns.map((c) => (
      <div className="mb-3 last:mb-0" key={c}>
        <dt className={label}>{c}: encrypted</dt>
        <dd className={value}>{state.encrypted[c]?.encrypted}</dd>
        <dt className={label}>{c}: lock</dt>
        <dd className={value}>{state.encrypted[c]?.lock}</dd>
      </div>
    ))}
  </dl>
)
