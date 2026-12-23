import { ReactNode, useState } from 'react'

/** Smoothly slides its contents open & closed */
export const SlideOpen = ({
  children,
  isOpen,
  resetOnClose,
}: {
  children: ReactNode
  isOpen: boolean
  /** Remove the contents once closed, so they start fresh next time */
  resetOnClose?: boolean
}) => {
  // Contents stay on the page until the closing slide ends
  const [isRendered, setIsRendered] = useState(isOpen)
  if (isOpen && !isRendered) setIsRendered(true)

  return (
    // Animating the grid row from 0fr to 1fr slides to the content's own height.
    // Reduced motion uses 1ms rather than none, so onTransitionEnd still runs
    <div
      className={`grid transition-all duration-300 ease-out motion-reduce:duration-[1ms] ${
        isOpen ? 'grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0'
      }`}
      onTransitionEnd={(e) => {
        // Ignore transitions of buttons etc. inside
        if (e.target === e.currentTarget) setIsRendered(isOpen)
      }}
    >
      <div className="min-h-0 overflow-hidden">{(isRendered || !resetOnClose) && children}</div>
    </div>
  )
}
