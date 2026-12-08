import { Link } from '@tanstack/react-router'
import { Heart, Info, Library, LogOut, Radio, type LucideIcon } from 'lucide-react'
import { useAuth } from '@renderer/stores/auth'
import { Button } from '@renderer/components/ui/button'

type NavItem = { to: '/' | '/favourites' | '/library' | '/about'; label: string; icon: LucideIcon }

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Live', icon: Radio },
  { to: '/favourites', label: 'Favourites', icon: Heart },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/about', label: 'About', icon: Info }
]

// Below md the sidebar collapses to icons; labels move into tooltips, which are
// only enabled at that size so the expanded sidebar doesn't repeat its own text.
const COLLAPSED_TOOLTIP = 'max-md:tooltip max-md:tooltip-right'

export function Sidebar() {
  return (
    // pb-20 matches the fixed player bar's height so the account section stays above it.
    // z-10 lifts the sticky stacking context so collapsed tooltips draw over the page.
    <aside className="sticky top-0 z-10 flex h-screen w-16 shrink-0 flex-col border-r border-base-300 bg-base-200 pb-20 md:w-56">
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
  if (!user) return null
  const name = user.displayName ?? user.email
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
          onClick={() => void signOut()}
        >
          <LogOut className="size-4 shrink-0" />
          <span className="max-md:hidden">Sign out</span>
        </Button>
      </div>
    </div>
  )
}
