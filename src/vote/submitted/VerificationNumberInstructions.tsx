import { ChevronDown, ListCheck } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

/** "How to verify your vote". Starts as a short preview that fades to white, with a button to show the rest */
export const VerificationNumberInstructions = ({ election_id }: { election_id: string }) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <section className="mt-12 text-[15px] leading-relaxed">
      <h2 className="m-0 mb-1.5 flex items-center gap-2 text-[17px] font-semibold">
        <ListCheck aria-hidden className="size-5 shrink-0 text-h26-green" />
        How to verify your vote
      </h2>

      {/* Animating the grid row from 0fr to 1fr slides from the preview's min-height to the full height */}
      <div
        className={`relative grid transition-all duration-300 ease-out motion-reduce:transition-none ${
          isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        {/* 73px = 3 lines of text. onFocus: open if someone tabs to the link while it's hidden */}
        <div className="min-h-[73px] overflow-hidden" onFocus={() => setIsOpen(true)}>
          <p className="m-0">
            Once the election closes and results are published, you can find your vote on the Election Status page using
            its Verification Number. To access your Verification Number, you can open your voting link again, but make
            sure you open it on the same device, using the same browser you used to vote.
          </p>

          <p className="m-0 mt-4 font-semibold">After the results are published:</p>
          <ol className="pl-6 m-0 mt-1 space-y-1">
            <li>
              Go to the{' '}
              <Link
                as={`/election/${election_id}`}
                className="font-semibold text-h26-green"
                href="/election/[election_id]"
                target="_blank"
              >
                Election Status page
              </Link>
              .
            </li>
            <li>Find your Verification Number.</li>
            <li>Check that the vote next to it is yours.</li>
          </ol>

          <p className="m-0 mt-4 text-black/60">
            <span className="font-semibold text-h26-text">Why it&apos;s private:</span> Your secret Verification Number
            is a random number, generated and encrypted on your own device. It never leaves your device unencrypted. No
            one else can possibly know it.
          </p>
          <div className="mt-3 text-black/60">
            <span className="font-semibold text-h26-text">Finding your vote faster</span> - search the page for your
            Verification Number:
            <ul className="pl-6 m-0 mt-1 space-y-1">
              <li>Computer: Ctrl+F (⌘F on a Mac)</li>
              <li>iPhone: Share button → &quot;Find on Page&quot;</li>
              <li>Android: ⋮ menu → &quot;Find in page&quot;</li>
            </ul>
          </div>
        </div>

        {/* White fade, starting at the second line of text */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 top-6 bg-gradient-to-b from-transparent to-white transition-opacity duration-300 ${
            isOpen ? 'opacity-0' : ''
          }`}
        />
      </div>

      {/* Overlaps the fade while closed, sits below the text while open */}
      <div className={`relative text-center transition-all duration-300 ${isOpen ? 'mt-4' : '-mt-4'}`}>
        <button
          aria-expanded={isOpen}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-solid border-black/10 bg-white px-4 py-1.5 font-[inherit] text-[13px] font-medium text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-800"
          onClick={() => setIsOpen(!isOpen)}
          type="button"
        >
          {isOpen ? 'Show less' : 'Show full instructions'}
          <ChevronDown
            aria-hidden
            className={`size-4 text-black/40 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>
    </section>
  )
}
