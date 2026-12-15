import { LockKeyhole } from 'lucide-react'

// TODO: Once the login response includes the plan, show this card only to free admins and link others to /admin/conventions.
export const YourConventionsLink = () => (
  <section className="mt-5 rounded-xl border border-solid border-black/5 bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
    <div className="flex flex-col-reverse items-start gap-x-2 gap-y-1 sm:flex-row sm:flex-wrap sm:items-center">
      <h2 className="my-0 text-base font-medium">In-Person Conventions</h2>
      {/* ponytail: use email until the upgrade request endpoint is available. */}
      <a
        aria-label="Pro feature — request a Conventions upgrade by email"
        className="inline-flex min-h-6 items-center gap-1.5 rounded-full px-2
          bg-neutral-200 text-xs font-medium text-neutral-700 transition-colors
          hover:bg-h26-blue/10 hover:text-h26-blue hover:no-underline
          focus-visible:outline focus-visible:outline-2 focus-visible:outline-h26-blue"
        href="mailto:help@siv.org?subject=SIV%20Conventions%20upgrade"
      >
        <LockKeyhole aria-hidden="true" size={13} />
        Pro feature
      </a>
    </div>
    <p className="mb-0 mt-1 text-pretty">
      Let participants vote on their own devices, reusing one login for different ballots throughout a day.
    </p>
  </section>
)
