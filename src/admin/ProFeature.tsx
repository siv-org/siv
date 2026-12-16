import { LockKeyhole } from 'lucide-react'
import Link from 'next/link'

import { api } from '../api-helper'
import { useUser } from './auth'

export const ProFeature = ({ children, title }: { children: React.ReactNode; title: string }) => {
  return (
    <section className="px-4 py-3 mt-5 text-sm rounded-xl border border-solid border-black/5 bg-neutral-50 text-neutral-600">
      <div className="flex flex-col-reverse gap-y-1 gap-x-2 items-start sm:flex-row sm:flex-wrap sm:items-center">
        <h2 className="my-0 text-base font-medium">{title}</h2>
        <FeatureBadge title={title} />
      </div>
      <div className="mt-1 text-pretty">{children}</div>
    </section>
  )
}

export const FeatureBadge = ({
  children,
  className = 'bg-neutral-200 text-neutral-700 hover:text-h26-blue',
  title,
}: { children?: React.ReactNode; className?: string; title: string }) => {
  const { user } = useUser()

  return (
    <Link
      aria-label={`Pro feature — see upgrade options for ${title}`}
      className={`inline-flex min-h-6 items-center gap-1.5 rounded-full px-2 text-xs font-medium transition-colors
        hover:bg-h26-blue/10 hover:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-h26-blue ${className}`}
      href={`/admin/upgrade?from=${encodeURIComponent(title)}`}
      onClick={() => {
        // Soft interest ping
        api('pushover', {
          message: [
            user?.email ? `admin: ${user.name ? `${user.name} ` : ''}<${user.email}>` : null,
            `feature: ${title}`,
            `page: ${typeof window !== 'undefined' ? window.location.href : ''}`,
          ]
            .filter(Boolean)
            .join('\n'),
          title: `Pro interest: ${title}`,
        })
      }}
    >
      <LockKeyhole aria-hidden="true" size={13} />
      {children ?? 'Pro feature'}
    </Link>
  )
}
