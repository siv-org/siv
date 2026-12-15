import { UserOutlined } from '@ant-design/icons'
import Head from 'next/head'
import Image from 'next/image'
import Link from 'next/link'
import { h26fonts } from 'src/homepage2026/fonts'

import { api } from '../api-helper'
import logo from '../homepage/logo.png'
import { promptLogout, useUser } from './auth'
import { useDynamicHeaderbarHeight } from './useDynamicHeaderbarHeight'
import { revalidate, useStored } from './useStored'

const logoWidth = 45

export const HeaderBar = ({ community }: { community?: boolean }): JSX.Element => {
  const { user } = useUser()
  const { election_id, election_title } = useStored()

  const headerId = useDynamicHeaderbarHeight(election_title)

  if (community)
    return (
      <header className={`bg-h26-bg px-4 sm:px-8 ${h26fonts}`} id={headerId}>
        <div className="mx-auto flex h-[76px] max-w-6xl items-center justify-between gap-3 border-0 border-b border-solid border-black/10">
          <Link
            className="flex h-11 shrink-0 items-center gap-3 text-h26-blue hover:no-underline"
            href="/admin"
            onClick={() => document.getElementById('main-content')?.scrollTo(0, 0)}
          >
            <Image alt="SIV" height={18} src="/logo.png" width={39} />
            <span className="border-0 border-l border-solid border-h26-blue/20 pl-3 text-[11px] font-medium uppercase leading-4 tracking-[0.18em]">
              Community
            </span>
          </Link>
          <button
            aria-label={`${user.name}, log out`}
            className="group flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent p-0 text-sm text-h26-blue focus-visible:outline-h26-blue"
            onClick={promptLogout}
            type="button"
          >
            <UserOutlined aria-hidden="true" />
            <span className="truncate group-hover:text-h26-blue/80">{user.name}</span>
          </button>
        </div>
      </header>
    )

  return (
    <div className="bg-gradient-to-r from-[#010b26] to-[#072054] text-white flex w-full justify-between" id={headerId}>
      {/* Logo */}
      <section className="min-w-[80px] py-4 sm:min-w-[281px]">
        <Link
          className="relative flex items-center p-1.5 ml-3 top-px active:opacity-60 hover:opacity-80"
          href={'/admin'}
          onClick={() => {
            const el = document.getElementById('main-content')
            if (el) el.scrollTop = 0
          }}
        >
          <Image
            alt="SIV"
            className="opacity-90 brightness-0 invert"
            src={logo}
            style={{ height: (logoWidth * 219) / 482, width: logoWidth }}
          />
        </Link>
      </section>

      <section className="flex justify-between py-4 w-full sm:relative sm:right-8">
        <div className="flex">
          {election_id && (
            <>
              <Head>
                <title key="title">SIV: Manage {election_title}</title>
              </Head>

              {/* Election title */}
              <div className="relative bottom-0.5">
                <div
                  className="text-[14px] italic cursor-pointer hover:opacity-90"
                  onClick={async () => {
                    const new_title = prompt('Rename Election? Current: ' + election_title)
                    if (!new_title) return

                    try {
                      const response = await api(`election/${election_id}/admin/rename-election`, { new_title })

                      if (!response.ok) {
                        const error = await response.json()
                        alert('Failed to rename election: ' + (error.error || 'Unknown error'))
                        return
                      }

                      // Revalidate the data to show the new title
                      revalidate(election_id)
                    } catch (error) {
                      console.error('Error renaming election:', error)
                      alert('Failed to rename election. Please try again.')
                    }
                  }}
                >
                  {election_title}
                </div>
                <div className="text-[10px] opacity-80 relative top-0.5">ID: {election_id}</div>
              </div>
            </>
          )}
        </div>

        {/* Login status */}
        <div
          className="text-base py-[3px] px-2.5 rounded-md items-center mr-4 cursor-pointer hover:bg-white/20 sm:flex hidden whitespace-nowrap"
          onClick={promptLogout}
        >
          <UserOutlined />
          &nbsp; {user.name}
        </div>
      </section>
    </div>
  )
}
