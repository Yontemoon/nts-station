import { create } from 'zustand'
import type { TAuthStore } from './auth.types'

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

// Memoised so every route guard awaits the same IPC call; without it a guard
// could redirect to /signin before the saved session has loaded.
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

export { useAuth, ensureSessionLoaded, isSignedIn }
