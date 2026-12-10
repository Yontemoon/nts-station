import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import './app.css'
import { useAuth } from './stores/auth/auth'
import { PageLoader } from './components/page-loader'
import { SplashScreen } from './components/splash-screen'

import { routeTree } from './routeTree.gen'

const router = createRouter({ routeTree, defaultPendingComponent: PageLoader })

// Re-run route guards whenever auth changes, so signing out (or the session
// expiring) immediately bounces protected pages to /signin.
useAuth.subscribe((state, prev) => {
  if (state.status !== prev.status) void router.invalidate()
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <StrictMode>
      <RouterProvider router={router} />
      <SplashScreen />
    </StrictMode>
  )
}
