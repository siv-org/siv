import { useEffect } from 'react'
import { sharedDemoMethod } from 'src/demo/interactiveDemo/content'

/** Let the embedded demo notify the parent wrapper on submission and page resize */
export function DemoEmbedBridge({ election_id, submitted }: { election_id: string; submitted: boolean }) {
  useEffect(() => {
    // Only for embedded demo elections
    if (!sharedDemoMethod(election_id) || window.parent === window) return

    // Set up post() helper
    const post = (message: Record<string, unknown>) =>
      window.parent.postMessage({ channel: 'siv-backend-demo', election_id, ...message }, window.location.origin)

    // Tell the parent that a vote was submitted
    if (submitted) post({ type: 'submitted' })

    // Tell the parent window the embedded's resized height
    const main = document.querySelector('main')
    if (!main) return
    // Measure children, not main's min-height:100vh box — that box tracks the iframe and feeds back.
    // Clearing minHeight breaks Safari (under-reports height and the short iframe sticks).
    const resize = () => {
      const { paddingBottom, paddingTop } = getComputedStyle(main)
      const content = [...main.children].reduce((sum, child) => sum + (child as HTMLElement).offsetHeight, 0)
      post({ height: Math.ceil(content + parseFloat(paddingTop) + parseFloat(paddingBottom)) + 16, type: 'resize' })
    }
    const observer = new ResizeObserver(resize)
    for (const child of main.children) observer.observe(child)
    resize()

    // Clean up
    return () => observer.disconnect()
  }, [election_id, submitted])
  return null
}
