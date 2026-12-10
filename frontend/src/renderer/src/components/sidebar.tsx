import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { CirclePlay, Heart, Info, Library, LogOut, Radio, type LucideIcon } from 'lucide-react'
import { useAuth } from '@renderer/stores/auth/auth'
import { Button } from '@renderer/components/ui/button'
import { Modal } from '@renderer/components/ui/modal'
import { TitleBar } from '@renderer/components/title-bar'

type NavItem = {
  to: '/' | '/favourites' | '/in-progress' | '/library' | '/about'
  label: string
  icon: LucideIcon
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Live', icon: Radio },
  { to: '/favourites', label: 'Favourites', icon: Heart },
  { to: '/in-progress', label: 'In progress', icon: CirclePlay },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/about', label: 'About', icon: Info }
]

// Below md the sidebar collapses to icons; labels move into tooltips, which are
// only enabled at that size so the expanded sidebar doesn't repeat its own text.
const COLLAPSED_TOOLTIP = 'max-md:tooltip max-md:tooltip-right'

function Sidebar() {
  return (
    // pb-20 matches the fixed player bar's height so the account section stays above it.
    // z-10 lifts the sticky stacking context so collapsed tooltips draw over the page.
    <aside className="sticky top-0 z-10 flex h-screen w-16 shrink-0 flex-col border-r border-base-300 bg-base-200 pb-20 md:w-56">
      {/* The macOS traffic lights sit in this part of the strip. */}
      <TitleBar />
      <ul className="menu w-full gap-1 p-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to} className={COLLAPSED_TOOLTIP} data-tip={label}>
            <Link
              to={to}
              aria-label={label}
              className="max-md:justify-center"
              activeProps={{ className: 'menu-active' }}
            >
              <Icon className="size-4 shrink-0" />
              <span className="max-md:hidden">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <AccountSection />
    </aside>
  )
}

function AccountSection() {
  const { user, signOut } = useAuth()
  const [confirming, setConfirming] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  if (!user) return null
  const name = user.displayName ?? user.email

  // On success the signed-out layout unmounts the sidebar, so there's nothing to reset.
  const confirmSignOut = async (): Promise<void> => {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="mt-auto flex flex-col gap-2 border-t border-base-300 p-2 md:p-4">
      <span className="truncate text-sm opacity-70 max-md:hidden" title={name}>
        {name}
      </span>
      <div className={COLLAPSED_TOOLTIP} data-tip={`Sign out (${name})`}>
        <Button
          variant="ghost"
          size="sm"
          className="w-full"
          aria-label="Sign out"
          onClick={() => setConfirming(true)}
        >
          <LogOut className="size-4 shrink-0" />
          <span className="max-md:hidden">Sign out</span>
        </Button>
      </div>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Sign out?"
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button variant="error" loading={signingOut} onClick={() => void confirmSignOut()}>
              Sign out
            </Button>
          </>
        }
      >
        <p className="py-4 text-sm">
          You&apos;re signed in as <span className="font-semibold">{name}</span>. Signing out stops
          playback, and you&apos;ll need to sign in again to use the app.
        </p>
      </Modal>
    </div>
  )
}

export { Sidebar }
