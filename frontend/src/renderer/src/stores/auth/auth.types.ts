import type { SessionUser } from '../../../../preload/index.d'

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

export type { AuthStatus, TAuthStore }
