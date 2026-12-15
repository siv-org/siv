import { LockKeyhole } from 'lucide-react'
import Link from 'next/link'

import { useUser } from '../auth'
import { notifyFeatureInterest } from '../ProFeature'

export const YourConventionsLink = () => {
  const { isFree, user } = useUser()
  const title = 'In-Person Conventions'
  return (
    <section className="mt-5 flex flex-col gap-5 rounded-2xl border border-solid border-black/5 bg-stone-100/70 p-5 sm:px-8 sm:py-6 md:flex-row md:items-center md:justify-between xl:px-10 xl:py-8">
      <div className="text-h26-textSecondary">
        <h2 className="my-0 flex flex-col-reverse items-start gap-x-3 gap-y-2 text-xl font-normal sm:flex-row sm:flex-wrap sm:items-center">
          <span className="font-serif26">{title}</span>
          {isFree && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-700">
              <LockKeyhole aria-hidden="true" size={13} />
              Pro feature
            </span>
          )}
        </h2>
        <p className="mb-0 mt-2 text-balance md:tracking-[-0.015em]">
          Let participants vote on their own devices, reusing one login for different ballots throughout a day.
        </p>
      </div>
      <Link
        className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-solid border-h26-green/30 bg-white px-5 font-medium text-h26-green transition-colors hover:border-h26-green hover:bg-h26-green/5 hover:no-underline focus-visible:outline-h26-green"
        href={isFree ? `/admin/upgrade?from=${encodeURIComponent(title)}` : '/admin/conventions'}
        onClick={isFree ? () => notifyFeatureInterest(user, title) : undefined}
      >
        {isFree ? 'Upgrade' : 'Your Conventions'}
      </Link>
    </section>
  )
}
