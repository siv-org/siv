import { ArrowUpCircle, BookOpen, Check, CircleHelp } from 'lucide-react'
import { h26fonts } from 'src/homepage2026/fonts'

import { AllYourElections } from './AllYourElections'
import { YourConventionsLink } from './Conventions/YourConventionsLink'
import { CreateNewElection } from './CreateNewElection'

export const AdminHome = () => (
  <div
    className={`mx-auto flex max-w-6xl flex-col-reverse gap-6 pb-4 lg:min-h-full lg:flex-row lg:gap-10 lg:pt-4 ${h26fonts}`}
  >
    <aside className="lg:flex lg:w-[216px] lg:shrink-0 lg:flex-col lg:justify-end lg:border-0 lg:border-r lg:border-solid lg:border-h26-border lg:pr-6">
      <nav
        aria-label="Support"
        className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[13px] text-h26-textSecondary min-[360px]:gap-x-5 min-[360px]:text-sm lg:sticky lg:bottom-0 lg:flex-col [&>a]:min-h-11 [&>a]:items-center [&>a]:gap-3 [&>a]:rounded-lg [&>a]:text-inherit [&>a:hover]:no-underline lg:[&>a]:px-3 max-[460px]:[&_svg]:hidden"
      >
        <a className="flex hover:bg-black/5" href="/protocol" rel="noreferrer" target="_blank">
          <BookOpen aria-hidden="true" size={17} /> Protocol overview
        </a>
        <a className="flex hover:bg-black/5" href="mailto:help@siv.org">
          <CircleHelp aria-hidden="true" size={17} /> Get help
        </a>
        <a
          className="flex font-medium !text-h26-green hover:bg-h26-green/5"
          href="mailto:help@siv.org?subject=SIV%20Pro%20upgrade"
        >
          <ArrowUpCircle aria-hidden="true" size={17} /> Upgrade to Pro
        </a>
      </nav>
    </aside>
    <div className="min-w-0 flex-1 text-[15px] leading-6 [&_button]:[font-family:inherit] [&_input]:[font-family:inherit]">
      <section
        aria-labelledby="create-ballot-heading"
        className="rounded-2xl border border-solid border-black/5 bg-white p-5 sm:p-8"
      >
        <h1
          className="my-0 font-serif26 text-[28px] font-normal leading-tight tracking-tight"
          id="create-ballot-heading"
        >
          Create a new ballot
        </h1>
        <ul className="mt-4 mb-7 flex list-none flex-wrap gap-x-4 gap-y-2 pl-0 text-neutral-600">
          {[
            'Multiple voting methods',
            'Anyone can vote via public voting link',
            'Free up to 50 voters per election',
          ].map((feature) => (
            <li className="flex items-start gap-1.5" key={feature}>
              <Check aria-hidden="true" className="mt-1 shrink-0 text-h26-green" size={16} strokeWidth={1.5} />
              {feature}
            </li>
          ))}
        </ul>
        <CreateNewElection />
      </section>

      <AllYourElections />
      <YourConventionsLink />
    </div>
  </div>
)
