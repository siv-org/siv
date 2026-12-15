import { ArrowUpCircle, BookOpen, CircleHelp } from 'lucide-react'
import Link from 'next/link'
import { h26fonts } from 'src/homepage2026/fonts'

import { AllYourElections } from './AllYourElections'
import { YourConventionsLink } from './Conventions/YourConventionsLink'
import { CreateNewElection } from './CreateNewElection'

const supportLink =
  'flex min-h-11 items-center gap-3 rounded-lg hover:no-underline max-[460px]:flex-col max-[460px]:gap-1 lg:px-3'

export const AdminHome = ({ isFree }: { isFree: boolean }) => (
  <div
    className={`mx-auto flex min-h-full max-w-screen-2xl flex-col-reverse gap-6 pb-4 lg:flex-row lg:gap-10 lg:pt-4 ${h26fonts}`}
  >
    <aside className="border-0 border-solid max-lg:border-t max-lg:border-black/10 max-lg:pt-4 lg:flex lg:w-[216px] lg:shrink-0 lg:flex-col lg:justify-end lg:border-r lg:border-h26-border lg:pr-6">
      <nav
        aria-label="Support"
        className="flex justify-center gap-x-3 gap-y-1 text-center text-sm max-[460px]:justify-around max-[460px]:text-[13px] sm:gap-x-5 lg:sticky lg:bottom-0 lg:flex-col"
      >
        <a
          className={`${supportLink} text-h26-textSecondary hover:bg-black/5`}
          href="/protocol"
          rel="noreferrer"
          target="_blank"
        >
          <BookOpen aria-hidden="true" size={17} /> Protocol overview
        </a>
        <a className={`${supportLink} text-h26-textSecondary hover:bg-black/5`} href="mailto:help@siv.org">
          <CircleHelp aria-hidden="true" size={17} /> Get help
        </a>
        {isFree && (
          <Link className={`${supportLink} font-medium text-h26-green hover:bg-h26-green/5`} href="/admin/upgrade">
            <ArrowUpCircle aria-hidden="true" size={17} /> Upgrade to Pro
          </Link>
        )}
      </nav>
    </aside>
    <div className="min-w-0 flex-1 text-[15px] leading-6 [&_button]:[font-family:inherit] [&_input]:[font-family:inherit]">
      <section
        aria-labelledby="create-ballot-heading"
        className="rounded-2xl border border-solid border-black/5 bg-white p-5 sm:p-8 xl:p-10"
      >
        <h1
          className="mt-0 mb-6 font-serif26 text-[28px] font-normal leading-tight tracking-tight"
          id="create-ballot-heading"
        >
          Create a new ballot
        </h1>
        <CreateNewElection />
      </section>

      <AllYourElections />
      <YourConventionsLink />
    </div>
  </div>
)
