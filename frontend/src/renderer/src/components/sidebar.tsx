import { Link } from '@tanstack/react-router'
import { CirclePlay, Heart, Library, Radio, type LucideIcon } from 'lucide-react'
import { TitleBar } from '@renderer/components/title-bar'

type NavItem = {
  to: '/' | '/favourites' | '/in-progress' | '/library'
  label: string
  icon: LucideIcon
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Live', icon: Radio },
  { to: '/favourites', label: 'Favourites', icon: Heart },
  { to: '/in-progress', label: 'In progress', icon: CirclePlay },
  { to: '/library', label: 'Library', icon: Library }
]

// Below md the sidebar collapses to icons; labels move into tooltips, which are
// only enabled at that size so the expanded sidebar doesn't repeat its own text.
const COLLAPSED_TOOLTIP = 'max-md:tooltip max-md:tooltip-right'

function Sidebar() {
  return (
    // pb-20 matches the fixed player bar's height so nothing hides behind it.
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
    </aside>
  )
}

export { Sidebar }
