import { useDecryptedVotes } from 'src/status/use-decrypted-votes'

import { useUser } from '../auth'
import { ProFeature } from '../ProFeature'
import { DownloadAllButton } from './DownloadAllButton'
import { EmbeddedPdf } from './EmbeddedPdf'

export const MarkedBallots = () => {
  const { isFree } = useUser()
  if (!isFree) return <MarkedBallotList />

  return (
    <ProFeature plan="Government" title="Marked Ballots">
      Turn digital votes into printable paper ballots. Preview individual marked ballots and download them all as a single
      PDF for printing or auditing.
    </ProFeature>
  )
}

const MarkedBallotList = () => {
  const votes = useDecryptedVotes()

  return (
    <>
      <h2>Marked Ballots</h2>
      {!votes?.length ? (
        <>
          <p>There are no Unlocked votes yet.</p>
          <p>
            You can unlock votes from the <b>Voters</b> tab.
          </p>
        </>
      ) : (
        <>
          <div>
            This shows printing votes onto a sample ballot design.
            <p>
              Please contact <a href="mailto:help@siv.org">help@siv.org</a> to configure SIV with your existing ballot
              equipment.
            </p>
          </div>
          <DownloadAllButton {...{ votes }} />
          {votes.slice(0, 5).map((vote, index) => (
            <div key={index}>
              {/* <p key={vote.verification}>{JSON.stringify(vote)}</p> */}
              <EmbeddedPdf {...{ index, vote }} />
            </div>
          ))}
          <p style={{ textAlign: 'center' }}>
            <i>Displaying the first 5 examples</i>
          </p>
        </>
      )}
    </>
  )
}
