import { create } from 'zustand'
import type { SessionUser } from '../../../preload/index.d'

type AuthStatus = 'loading' | 'signed-in' | 'signed-out'

type TAuthStore = {
  user: SessionUser | null
  status: AuthStatus
  /** Resolves to an error message, or null on success. */
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
  /** Call when an API result says the session is gone. */
  handleSignedOut: () => void
}

const useAuth = create<TAuthStore>((set) => ({
  user: null,
  status: 'loading',

  signIn: async (email, password) => {
    const res = await window.api.auth.signIn(email, password)
    if (!res.ok) return res.error
    set({ user: res.data, status: 'signed-in' })
    return null
  },

  signOut: async () => {
    await window.api.auth.signOut()
    set({ user: null, status: 'signed-out' })
  },

  handleSignedOut: () => set({ user: null, status: 'signed-out' })
}))

let restoring: Promise<void> | null = null

/**
 * Load the remembered session from the main process. Runs once; later calls
 * share the same promise. Route guards await this before deciding to redirect.
 */
function ensureSessionLoaded(): Promise<void> {
  restoring ??= window.api.auth.getSession().then((res) => {
    const user = res.ok ? res.data : null
    // Don't clobber a sign-in that finished while we were loading.
    if (useAuth.getState().status === 'loading') {
      useAuth.setState({ user, status: user ? 'signed-in' : 'signed-out' })
    }
  })
  return restoring
}

function isSignedIn(): boolean {
  return useAuth.getState().status === 'signed-in'
}

export { useAuth, ensureSessionLoaded, isSignedIn, type AuthStatus }
