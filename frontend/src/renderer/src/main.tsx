import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createHashHistory, createRouter } from '@tanstack/react-router'
import './app.css'
import { queryClient } from './lib/query-client'
import { useAuth } from './stores/auth/auth'
import { PageLoader } from './components/page-loader'
import { SplashScreen } from './components/splash-screen'

import { routeTree } from './routeTree.gen'

const router = createRouter({
  routeTree,
  context: { queryClient },
  // The packaged app opens index.html from disk, so the URL's path is a file location rather
  // than a route. Keeping the route after the # works there and on the dev server.
  history: createHashHistory(),
  defaultPendingComponent: PageLoader
})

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
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
      <SplashScreen />
    </StrictMode>
  )
}
