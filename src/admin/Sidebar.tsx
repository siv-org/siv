import {
  ArrowUpCircle,
  BookOpen,
  ChartColumn,
  Circle,
  CircleCheck,
  CircleHelp,
  FileCheck2,
  FilePenLine,
  LogOut,
  type LucideIcon,
  ShieldCheck,
  Users,
  Vote,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/router'

import { promptLogout, useUser } from './auth'
import { IconTooltip } from './IconTooltip'
import { useStored } from './useStored'

export const Sidebar = ({ collapsed }: { collapsed: boolean }) => (
  <div
    className="hidden w-[var(--sidebar-width)] shrink-0 motion-safe:transition-[width] sm:block"
    id="election-sidebar"
  >
    <SidebarContent collapsed={collapsed} />
  </div>
)

const logoutLabel = 'Logout'
const stepIcons = { 'Ballot Design': FilePenLine, Privacy: ShieldCheck, Voters: Users }
export const steps = Object.keys(stepIcons)
const linkClasses =
  'flex min-h-11 items-center gap-3 rounded-lg px-3 text-base font-medium text-slate-700 transition-colors hover:bg-black/[0.04] hover:no-underline aria-[current=page]:bg-h26-green/[0.07] aria-[current=page]:text-h26-green'

const SidebarLink = ({
  children: name,
  className = linkClasses,
  collapsed,
  complete,
  icon: Icon,
  iconSize = 18,
  ...props
}: React.ComponentProps<typeof Link> & {
  children: string
  collapsed?: boolean
  complete?: boolean
  icon: LucideIcon
  iconSize?: number
}) => {
  const Status = complete ? CircleCheck : Circle
  return (
    <IconTooltip title={collapsed ? name : undefined}>
      <Link className={className} {...props}>
        <Icon aria-hidden="true" size={iconSize} />
        <span>{name}</span>
        {!collapsed && complete !== undefined && (
          <Status
            aria-label={`${name} ${complete ? 'complete' : 'incomplete'}`}
            className={`ml-auto ${complete ? 'text-h26-green' : 'text-neutral-400'}`}
            role="img"
            size={16}
          />
        )}
      </Link>
    </IconTooltip>
  )
}

export const SidebarContent = ({ closeMenu, collapsed = false }: { closeMenu?: () => void; collapsed?: boolean }) => {
  const { isFree } = useUser()
  const { election_id, section } = useRouter().query
  const { ballot_design_finalized, threshold_public_key } = useStored()

  const completed: Partial<Record<string, boolean>> = {
    'Ballot Design': !!ballot_design_finalized,
    Privacy: !!threshold_public_key,
  }

  function adminLink(name: string, Icon: LucideIcon) {
    const slug = name.toLowerCase().replaceAll(' ', '-')
    return (
      <SidebarLink
        aria-current={slug === section ? 'page' : undefined}
        collapsed={collapsed}
        complete={completed[name]}
        href={`/admin/${election_id}/${slug}`}
        icon={Icon}
        key={name}
        onClick={closeMenu}
      >
        {name}
      </SidebarLink>
    )
  }

  return (
    <aside
      className={`sidebar flex h-full flex-col justify-between gap-8 overflow-y-auto border-0 border-r border-solid border-black/5 bg-h26-bg/80 px-4 pb-4 w-60 sm:w-full ${
        collapsed
          ? 'border-t-[20px] border-t-transparent [&_span]:sr-only [&_h2]:sr-only [&_a]:justify-center [&_button]:justify-center'
          : ''
      }`}
    >
      <nav aria-label="Election" className={collapsed ? '[&_h2+a]:mt-4' : ''}>
        <Link className="mt-4 block px-3 text-2xl font-bold text-[#010b26] sm:hidden" href="/admin" onClick={closeMenu}>
          SIV
        </Link>
        {election_id && (
          <>
            <Label>Election Management</Label>
            {Object.entries(stepIcons).map(([name, Icon]) => adminLink(name, Icon))}

            <Label>Post Election</Label>
            {adminLink('Marked Ballots', FileCheck2)}

            <Label>Public Pages</Label>
            <SidebarLink collapsed={collapsed} href={`/election/${election_id}/vote`} icon={Vote} target="_blank">
              Cast Vote
            </SidebarLink>
            <SidebarLink collapsed={collapsed} href={`/election/${election_id}`} icon={ChartColumn} target="_blank">
              Election Results
            </SidebarLink>
          </>
        )}
      </nav>

      <div className="border-0 border-t border-solid border-h26-border pt-3 text-sm">
        <SupportLinks collapsed={collapsed} isFree={isFree} sidebar />
        <IconTooltip title={collapsed ? logoutLabel : undefined}>
          <button
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border-0 bg-transparent px-3 text-neutral-600 [font:inherit] hover:bg-black/5"
            onClick={promptLogout}
            type="button"
          >
            <LogOut aria-hidden="true" size={17} /> <span>{logoutLabel}</span>
          </button>
        </IconTooltip>
      </div>
    </aside>
  )
}

const Label = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mb-2 mt-7 px-3 text-[11px] font-medium tracking-wide text-neutral-500">{children}</h2>
)

export const SupportLinks = ({
  collapsed,
  isFree,
  sidebar = false,
}: {
  collapsed?: boolean
  isFree: boolean
  sidebar?: boolean
}) => {
  const supportLayout = `flex min-h-11 items-center gap-3 rounded-lg hover:no-underline ${
    sidebar ? 'px-3' : 'max-[460px]:flex-col max-[460px]:gap-1 lg:px-3'
  }`
  const supportProps = {
    className: `${supportLayout} text-h26-textSecondary hover:bg-black/5`,
    collapsed,
    iconSize: 17,
  }
  return (
    <nav
      aria-label="Support"
      className={
        sidebar
          ? 'flex flex-col gap-1'
          : 'flex justify-center gap-x-3 gap-y-1 text-center text-sm max-[460px]:justify-around max-[460px]:text-[13px] sm:gap-x-5 lg:sticky lg:bottom-0 lg:flex-col'
      }
    >
      <SidebarLink {...supportProps} href="/protocol" icon={BookOpen} prefetch={false} rel="noreferrer" target="_blank">
        Protocol overview
      </SidebarLink>
      <SidebarLink {...supportProps} href="mailto:help@siv.org" icon={CircleHelp}>
        Get help
      </SidebarLink>
      {isFree && (
        <SidebarLink
          {...supportProps}
          className={`${supportLayout} font-medium text-h26-green hover:bg-h26-green/5`}
          href="/admin/upgrade"
          icon={ArrowUpCircle}
        >
          Upgrade to Pro
        </SidebarLink>
      )}
    </nav>
  )
}
