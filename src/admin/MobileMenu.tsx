import SwipeableDrawer from '@mui/material/SwipeableDrawer'
import { startCase } from 'lodash-es'
import { useRouter } from 'next/router'
import { useState } from 'react'

import { SidebarContent, steps } from './Sidebar'

export const MobileMenu = () => {
  const { section } = useRouter().query
  const [menu_open, set_menu] = useState(false)

  const name = startCase(section as string)

  const iOS = process?.browser && /iPad|iPhone|iPod/.test(navigator.userAgent)

  return (
    /* Hidden for all but small screens */
    <div className="sm:hidden">
      {/* Activation button */}
      <button
        aria-expanded={menu_open}
        className="mb-2 min-h-[44px] cursor-pointer rounded-lg border border-solid border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-700 focus-visible:outline-h26-green"
        onClick={() => set_menu(true)}
        type="button"
      >
        {section && steps.includes(name) ? `Step ${steps.indexOf(name) + 1}: ${name}` : 'Menu'}
      </button>

      {/* Sliding in Sidebar */}
      <SwipeableDrawer
        anchor="left"
        disableBackdropTransition={!iOS}
        disableDiscovery={iOS}
        onClose={() => set_menu(false)}
        onOpen={() => set_menu(true)}
        open={menu_open}
      >
        <SidebarContent closeMenu={() => set_menu(false)} />
      </SwipeableDrawer>
    </div>
  )
}
