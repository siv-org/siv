import { h26fonts } from 'src/homepage2026/fonts'

import { AllYourElections } from './AllYourElections'
import { YourConventionsLink } from './Conventions/YourConventionsLink'
import { CreateNewElection } from './CreateNewElection'
import { SupportLinks } from './Sidebar'

export const AdminHome = ({ isFree }: { isFree: boolean }) => (
  <div
    className={`mx-auto flex min-h-full max-w-screen-2xl flex-col-reverse gap-6 pb-4 lg:flex-row lg:gap-10 lg:pt-4 ${h26fonts}`}
  >
    <aside className="border-0 border-solid max-lg:border-t max-lg:border-black/10 max-lg:pt-4 lg:flex lg:w-[216px] lg:shrink-0 lg:flex-col lg:justify-end lg:border-r lg:border-h26-border lg:pr-6">
      <SupportLinks isFree={isFree} />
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
