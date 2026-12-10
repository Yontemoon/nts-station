import { useEffect } from 'react'
import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { PlayerBar } from '@renderer/components/player-bar'
import { MiniPlayer } from '@renderer/components/mini-player'
import { startLivePolling } from '@renderer/stores/live/live'
import { startWindowSync, useWindow } from '@renderer/stores/window/window'
import { usePlayerIntegrations } from '@renderer/hooks/use-player-integrations'
import { useAuth } from '@renderer/stores/auth/auth'
import { AccountMenu } from '@renderer/components/account-menu'
import { Sidebar } from '@renderer/components/sidebar'
import { TitleBar } from '@renderer/components/title-bar'
import { Toaster } from '@renderer/components/toaster'
import { Blocks } from 'lucide-react'
import { Fab } from '@renderer/components/ui/fab'
import { Tooltip } from '@renderer/components/ui/tooltip'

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

  if (!signedIn) {
    return (
      <>
        {/* Fixed so the centred sign-in card isn't pushed down by the strip. */}
        <TitleBar className="fixed inset-x-0 top-0" />
        <Outlet />
        <Toaster />
      </>
    )
  }

  // Audio lives outside React, so swapping layouts never interrupts playback.
  if (mode === 'mini') return <MiniPlayer />

  return (
    <>
      <div className="flex min-h-screen">
        <Sidebar />
        {/* pb-24 keeps content clear of the fixed player bar */}
        <main className="min-w-0 flex-1 pb-24">
          {/* Sticky and opaque so scrolled content never shows behind the window controls. */}
          <TitleBar className="sticky top-0 z-20 flex items-center justify-end bg-base-100 pr-window-controls">
            <AccountMenu />
          </TitleBar>
          <Outlet />
        </main>
      </div>
      <PlayerBar />
      <Toaster />
      {import.meta.env.DEV && (
        <TanStackRouterDevtools
          position="top-right"
          // Its default spot is inside the draggable title strip (and under the
          // Windows/Linux window buttons), where it can't be clicked.
          toggleButtonProps={{ style: { top: '3rem' } }}
        />
      )}
      {import.meta.env.DEV && (
        // bottom-24 lifts it above the fixed player bar, which it would otherwise cover.
        <Fab className="bottom-24">
          <Tooltip tip="UI playground · dev builds only" position="left">
            <Link
              to="/playground"
              className="btn btn-lg btn-circle btn-primary"
              aria-label="UI playground (dev builds only)"
            >
              <Blocks className="size-6" />
            </Link>
          </Tooltip>
        </Fab>
      )}
    </>
  )
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout
})
