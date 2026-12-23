import { ChevronDown, LucideIcon } from 'lucide-react'
import { ReactNode } from 'react'

import { SlideOpen } from './SlideOpen'

/** One expandable row in the "Advanced Security Tools" card */
export const AdvancedSecurityToolRow = ({
  children,
  description,
  icon: Icon,
  isOpen,
  onToggle,
  title,
}: {
  children: ReactNode
  description: string
  icon: LucideIcon
  isOpen: boolean
  onToggle: () => void
  title: string
}) => (
  <div className="border-0 border-t border-solid border-black/10 first:border-t-0">
    <button
      aria-expanded={isOpen}
      className="flex w-full cursor-pointer items-center gap-2.5 border-0 bg-transparent p-4 text-left font-[inherit] text-h26-text transition-colors hover:bg-black/[0.02] sm:px-5"
      onClick={onToggle}
      type="button"
    >
      {/* As wide as the section's round icon, so all the text lines up with the heading above */}
      <Icon aria-hidden className="h-5 w-7 shrink-0 text-h26-blue" strokeWidth={1.75} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium leading-snug">{title}</span>
        <span className="mt-0.5 block text-balance text-[13px] leading-snug text-black/60">{description}</span>
      </span>
      <ChevronDown
        aria-hidden
        className={`size-5 shrink-0 text-black/40 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
      />
    </button>
    <SlideOpen isOpen={isOpen} resetOnClose>
      <div className="px-4 pb-5 sm:px-5">{children}</div>
    </SlideOpen>
  </div>
)
