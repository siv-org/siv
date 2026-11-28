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
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xl text-blue-900"
            >
              <UserOutlined />
            </div>
            <h1 className="min-w-0 text-[clamp(1rem,5vw,1.875rem)] font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              One last step for your vote to count
            </h1>
          </div>

          <div className="my-6 text-base text-slate-700">
            <p>Please provide your identifying information.</p>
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
