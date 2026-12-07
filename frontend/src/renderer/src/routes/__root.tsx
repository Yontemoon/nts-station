import { useEffect } from 'react'
import { createRootRoute, Link, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { PlayerBar } from '@renderer/components/player-bar'
import { MiniPlayer } from '@renderer/components/mini-player'
import { startLivePolling } from '@renderer/stores/live'
import { startWindowSync, useWindow } from '@renderer/stores/window'
import { usePlayerIntegrations } from '@renderer/hooks/use-player-integrations'
import { useAuth } from '@renderer/stores/auth'
import { Button } from '@renderer/components/ui/button'

const RootLayout = () => {
  useEffect(() => startLivePolling(), [])
  useEffect(() => startWindowSync(), [])
  usePlayerIntegrations()

  const mode = useWindow((s) => s.mode)
  const authStatus = useAuth((s) => s.status)
  const signedIn = authStatus === 'signed-in'

  // Mini mode is for listening. If the session ends there (or the tray opens
  // mini while signed out), go back to the full window for the sign-in screen.
  useEffect(() => {
    if (authStatus === 'signed-out' && mode === 'mini') useWindow.getState().setMode('full')
  }, [authStatus, mode])

  if (!signedIn) return <Outlet />

  // Audio lives outside React, so swapping layouts never interrupts playback.
  if (mode === 'mini') return <MiniPlayer />

  return (
    <>
      <nav className="flex items-center gap-4 p-2">
        <Link to="/" className="[&.active]:font-bold">
          Live
        </Link>
        <Link to="/favourites" className="[&.active]:font-bold">
          Favourites
        </Link>
        <Link to="/library" className="[&.active]:font-bold">
          Library
        </Link>
        <Link to="/about" className="[&.active]:font-bold">
          About
        </Link>
        <AccountMenu />
      </nav>
      <hr />
      {/* pb-24 keeps content clear of the fixed player bar */}
      <main className="pb-24">
        <Outlet />
      </main>
      <PlayerBar />
      {import.meta.env.DEV && <TanStackRouterDevtools position="top-right" />}
    </>
  )
}

function AccountMenu() {
  const { user, signOut } = useAuth()
  if (!user) return null
  return (
    <div className="ml-auto flex items-center gap-2">
      <span className="text-sm opacity-70">{user.displayName ?? user.email}</span>
      <Button variant="ghost" size="sm" onClick={() => void signOut()}>
        Sign out
      </Button>
    </div>
  )
}

export const Route = createRootRoute({ component: RootLayout })
