import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { ensureSessionLoaded, isSignedIn } from '@renderer/stores/auth/auth'

/**
 * Pathless layout: every route under routes/_authed/ requires an NTS login.
 * Signed-out users are sent to /signin and brought back here afterwards.
 */
export const Route = createFileRoute('/_authed')({
  beforeLoad: async ({ location }) => {
    await ensureSessionLoaded()
    if (!isSignedIn()) {
      throw redirect({ to: '/signin', search: { redirect: location.href } })
    }
  },
  component: Outlet
})
