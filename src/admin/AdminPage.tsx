import { useRouter } from 'next/router'
import { useState } from 'react'

import { GlobalCSS } from '../GlobalCSS'
import { Head } from '../Head'
import { AdminHome } from './AdminHome'
import { useLoginRequired, useUser } from './auth'
import { BallotDesign } from './BallotDesign/BallotDesign'
import { HeaderBar } from './HeaderBar'
import { MarkedBallots } from './MarkedBallots/MarkedBallots'
import { MobileMenu } from './MobileMenu'
import { SetPrivacyProtectors } from './PrivacyPage/SetPrivacyProtectors'
import { ProFeature } from './ProFeature'
import { Sidebar } from './Sidebar'
import { usePusher } from './usePusher'
import { VerifyEmailBanner } from './VerifyEmailBanner'
import { AddVoters } from './Voters/AddVoters'

const sidebarKey = 'admin-sidebar-collapsed'

export const AdminPage = (): JSX.Element => {
  const { isFree, loading, loggedOut } = useUser()
  const { election_id, section } = useRouter().query

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem(sidebarKey) === 'true'
    } catch {
      return false
    }
  })

  function toggleSidebar() {
    setCollapsed(!collapsed)
    try {
      localStorage.setItem(sidebarKey, String(!collapsed))
    } catch {
      // Keep the toggle usable when browser storage is disabled.
    }
  }

  useLoginRequired(loggedOut)
  usePusher(election_id as string | undefined)
  if (loading || loggedOut) return <p className="p-4 text-[21px]">Loading...</p>

  return (
    <div
      className={`flex h-screen supports-[height:100dvh]:h-dvh flex-col ${
        collapsed ? '[--sidebar-width:76px]' : '[--sidebar-width:15rem]'
      }`}
    >
      <Head title="Create new election" />

      <HeaderBar community sidebar={election_id ? { collapsed, toggle: toggleSidebar } : undefined} />
      <main className="flex min-h-0 flex-1">
        {election_id && <Sidebar collapsed={collapsed} />}
        <div
          className={`relative flex-1 overflow-auto p-4 sm:px-8 ${election_id ? '' : 'bg-h26-bg'}`}
          id="main-content"
        >
          <VerifyEmailBanner />
          {election_id ? <MobileMenu /> : <AdminHome isFree={isFree} />}

          {section === 'privacy' && <SetPrivacyProtectors />}
          {section === 'ballot-design' && <BallotDesign />}
          {section === 'voters' && <AddVoters />}
          {section === 'marked-ballots' &&
            (isFree ? (
              <ProFeature plan="Government" title="Marked Ballots">
                Turn digital votes into printable paper ballots. Preview individual marked ballots and download them all
                as a single PDF for printing or auditing.
              </ProFeature>
            ) : (
              <MarkedBallots />
            ))}
        </div>
      </main>
      <GlobalCSS />
      <style global jsx>{`
        body {
          overflow: hidden;
        }
      `}</style>
    </div>
  )
}
