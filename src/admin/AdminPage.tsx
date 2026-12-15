import { useRouter } from 'next/router'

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

export const AdminPage = (): JSX.Element => {
  const { isFree, loading, loggedOut } = useUser()
  const { election_id, section } = useRouter().query

  useLoginRequired(loggedOut)
  usePusher(election_id as string | undefined)
  if (loading || loggedOut) return <p className="p-4 text-[21px]">Loading...</p>

  return (
    <>
      <Head title="Create new election" />

      <HeaderBar community={!election_id} />
      <main className="flex w-full">
        {election_id && <Sidebar />}
        <div
          className={`w-full p-4 overflow-auto absolute top-[66px] right-0 bottom-0 sm:px-8 ${
            election_id ? 'sm:left-[215px] sm:w-auto' : 'bg-h26-bg'
          }`}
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
    </>
  )
}
