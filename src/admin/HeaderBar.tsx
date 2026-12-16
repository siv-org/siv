import { UserOutlined } from '@ant-design/icons'
import { PanelLeft, Pencil } from 'lucide-react'
import Head from 'next/head'
import Image from 'next/image'
import Link from 'next/link'
import { h26fonts } from 'src/homepage2026/fonts'

import { api } from '../api-helper'
import logo from '../homepage/logo.png'
import { promptLogout, useUser } from './auth'
import { IconTooltip } from './IconTooltip'
import { revalidate, useStored } from './useStored'

const logoWidth = 45

export const HeaderBar = ({
  community,
  sidebar,
}: {
  community?: boolean
  sidebar?: { collapsed: boolean; toggle: () => void }
}): JSX.Element => {
  const { user } = useUser()
  const { election_id, election_title } = useStored()

  const scrollToTop = () => document.getElementById('main-content')?.scrollTo(0, 0)

  async function renameElection() {
    const new_title = prompt('Rename Election? Current: ' + election_title)
    if (!new_title) return

    try {
      const response = await api(`election/${election_id}/admin/rename-election`, { new_title })

      if (!response.ok) {
        const error = await response.json()
        alert('Failed to rename election: ' + (error.error || 'Unknown error'))
        return
      }

      revalidate(election_id)
    } catch (error) {
      console.error('Error renaming election:', error)
      alert('Failed to rename election. Please try again.')
    }
  }

  const electionTitle = election_id && (
    <div className="min-w-0 flex-1">
      <Head>
        <title key="title">{`SIV: Manage ${election_title}`}</title>
      </Head>
      <button
        className={`group flex max-w-full items-center gap-2 cursor-pointer border-0 bg-transparent p-0 text-left text-inherit [font-family:inherit] [overflow-wrap:anywhere] ${
          community
            ? 'text-base font-semibold hover:text-h26-blue focus-visible:outline-h26-blue'
            : 'text-sm italic hover:opacity-90'
        }`}
        onClick={renameElection}
        title="Rename election"
        type="button"
      >
        {election_title}
        {community && (
          <Pencil
            aria-hidden="true"
            className="shrink-0 text-neutral-400/75 transition-colors group-hover:text-h26-blue group-focus-visible:text-h26-blue"
            size={12}
          />
        )}
      </button>
      <div className={community ? 'mt-0.5 text-xs text-neutral-500' : 'text-[10px] opacity-80'}>ID: {election_id}</div>
    </div>
  )

  if (!community)
    return (
      <div
        className="bg-gradient-to-r from-[#010b26] to-[#072054] text-white flex w-full justify-between"
        id="admin-headerbar"
      >
        {/* Logo */}
        <section className="min-w-[80px] py-4 sm:min-w-[281px]">
          <Link
            className="relative flex items-center p-1.5 ml-3 top-px active:opacity-60 hover:opacity-80"
            href="/admin"
            onClick={scrollToTop}
          >
            <Image
              alt="SIV"
              className="opacity-90 brightness-0 invert"
              src={logo}
              style={{ height: (logoWidth * 219) / 482, width: logoWidth }}
            />
          </Link>
        </section>

        <section className="flex min-w-0 items-center justify-end py-4 w-full sm:relative sm:right-8">
          {electionTitle}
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

  const homeLink = (
    <Link className="flex h-11 shrink-0 items-center" href="/admin" onClick={scrollToTop}>
      <Image alt="SIV" height={18} src="/logo.png" width={39} />
    </Link>
  )
  const account = (
    <button
      aria-label={`${user.name}, log out`}
      className={`group flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent p-0 text-sm text-h26-blue focus-visible:outline-h26-blue ${
        election_id ? 'max-w-[30%] max-sm:hidden' : ''
      }`}
      onClick={promptLogout}
      type="button"
    >
      <UserOutlined aria-hidden="true" />
      <span className="truncate group-hover:text-h26-blue/80">{user.name}</span>
    </button>
  )

  if (!sidebar)
    return (
      <header className={`shrink-0 bg-h26-bg px-4 sm:px-8 ${h26fonts}`} id="admin-headerbar">
        <div className="mx-auto flex min-h-[76px] max-w-screen-2xl items-center justify-between gap-4 border-0 border-b border-solid border-black/10">
          {homeLink}
          {account}
        </div>
      </header>
    )

  return (
    <header
      className={`flex min-h-[76px] shrink-0 gap-4 bg-white px-4 sm:gap-8 sm:pl-0 sm:pr-8 ${h26fonts}`}
      id="admin-headerbar"
    >
      <div
        className={`flex shrink-0 items-center justify-between sm:w-[var(--sidebar-width)] sm:border-0 sm:border-r sm:border-solid sm:border-black/5 sm:bg-h26-bg/80 motion-safe:transition-[width] ${
          sidebar.collapsed ? 'sm:relative sm:justify-center' : 'sm:pl-7 sm:pr-4'
        }`}
      >
        {homeLink}
        <IconTooltip title="Toggle sidebar">
          <button
            aria-controls="election-sidebar"
            aria-expanded={!sidebar.collapsed}
            aria-label="Toggle sidebar"
            className={`hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-neutral-500 transition-colors hover:bg-black/5 hover:text-h26-blue focus-visible:outline-h26-blue sm:flex ${
              sidebar.collapsed ? 'absolute top-full -mt-4 z-10' : ''
            }`}
            onClick={sidebar.toggle}
            type="button"
          >
            <PanelLeft aria-hidden="true" size={17} strokeWidth={1.5} />
          </button>
        </IconTooltip>
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-4 border-0 border-b border-solid border-black/5 py-2 text-[#010b26]">
        {electionTitle}
        {account}
      </div>
    </header>
  )
}
