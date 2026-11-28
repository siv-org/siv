import { UserOutlined } from '@ant-design/icons'
import { useRouter } from 'next/router'
import { Head } from 'src/Head'
import { TailwindPreflight } from 'src/TailwindPreflight'

import { Footer } from '../Footer'
import { hasCustomAuthFlow } from './11choosesAuth/CustomAuthFlow'
import { ProvisionalFlow } from './11choosesAuth/Provisional/ProvisionalFlow'
import { useWarnOnClose } from './useWarnOnClose'
import { VoterAuthInfoForm } from './VoterAuthInfoForm'

export const AuthPage = () => {
  const { election_id } = useRouter().query as { election_id?: string }
  useWarnOnClose()

  if (hasCustomAuthFlow(election_id || '')) return <ProvisionalFlow />

  return (
    <>
      <Head title="Election Auth" />
      <main className="max-w-[620px] w-full mx-auto px-6 py-6 flex flex-col min-h-dvh">
        <section className="flex flex-1 flex-col justify-center py-6">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">One last step for your vote to count</h1>

          <div className="my-6 text-base text-slate-700">
            <p>
              <UserOutlined className="mr-1" /> Please provide your identifying information.
            </p>
            <p className="mt-1 text-sm text-slate-500">Your vote selections remain private.</p>
          </div>

          <VoterAuthInfoForm />
        </section>

        <Footer />
        <TailwindPreflight />
      </main>
    </>
  )
}
