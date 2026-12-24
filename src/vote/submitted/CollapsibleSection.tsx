import { ChevronDown, LucideIcon } from 'lucide-react'
import { ReactNode, useReducer } from 'react'

import { SlideOpen } from './SlideOpen'

/** A card that smoothly slides open & closed when its heading is tapped. Closed by default */
export const CollapsibleSection = ({
  children,
  description,
  icon: Icon,
  title,
}: {
  children: ReactNode
  description: string
  icon: LucideIcon
  title: string
}) => {
  const [isOpen, toggle] = useReducer((isOpen) => !isOpen, false)

  return (
    <section className="mb-8 mt-14 overflow-hidden rounded-xl border border-solid border-black/10 shadow-sm">
      {/* Heading, always visible. Pale slate while open */}
      <h2 className="m-0 font-normal">
        <button
          aria-expanded={isOpen}
          className={`flex w-full cursor-pointer items-center gap-2.5 border-0 p-4 text-left font-[inherit] text-h26-text transition-colors duration-300 hover:bg-slate-50 sm:px-5 ${
            isOpen ? 'bg-slate-50' : 'bg-transparent'
          }`}
          onClick={toggle}
          type="button"
        >
          {/* Icon. Blue for tools, since green means "submitted" on this page */}
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-h26-blue/10 text-h26-blue">
            <Icon aria-hidden className="size-4" strokeWidth={1.75} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-semibold leading-snug">{title}</span>
            <span className="mt-0.5 block text-balance text-[13px] leading-snug text-black/60">{description}</span>
          </span>
          <ChevronDown
            aria-hidden
            className={`size-5 shrink-0 text-black/40 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </h2>

      {/* Contents. Soft navy shadow at the top only, as if tucked under the heading */}
      <SlideOpen isOpen={isOpen}>
        <div className="border-0 border-t border-solid border-black/10 shadow-[inset_0_10px_10px_-10px_rgb(30_58_95/0.2)]">
          {children}
        </div>
      </SlideOpen>
    </section>
  )
}
