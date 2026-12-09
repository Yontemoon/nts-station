import { app, safeStorage } from 'electron'
import { readFile, rm, writeFile } from 'fs/promises'
import { join } from 'path'
import type { SessionUser } from '../../preload/index.d'
import { REFRESH_URL, SIGN_IN_URL } from './constants'

/**
 * Auth lives entirely in the main process. The renderer never sees a token:
 * - the refresh token is encrypted with the OS keychain (safeStorage) on disk
 * - the short-lived ID token is kept in memory and refreshed on demand
 */

type StoredSession = { user: SessionUser; refreshToken: string }

type FirebaseError = { error: { code: number; message: string } }

type SignInResponse = {
  localId: string
  email: string
  displayName?: string
  idToken: string
  refreshToken: string
  expiresIn: string
}

type RefreshResponse = {
  id_token: string
  refresh_token: string
  expires_in: string
  user_id: string
}

// Refresh a minute early so a request never goes out with a token that
// expires mid-flight.
const EXPIRY_SKEW_MS = 60_000

let session: StoredSession | null = null
let idToken: { value: string; expiresAt: number } | null = null
let refreshing: Promise<string> | null = null
let loaded = false

const sessionPath = (): string => join(app.getPath('userData'), 'session.bin')

class AuthError extends Error {}

const FRIENDLY_ERRORS: Record<string, string> = {
  EMAIL_NOT_FOUND: 'No NTS account with that email.',
  INVALID_PASSWORD: 'Wrong password.',
  INVALID_LOGIN_CREDENTIALS: 'Wrong email or password.',
  INVALID_EMAIL: "That doesn't look like a valid email.",
  USER_DISABLED: 'This account has been disabled.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many attempts. Try again in a few minutes.',
  TOKEN_EXPIRED: 'Your session expired. Please sign in again.',
  INVALID_REFRESH_TOKEN: 'Your session expired. Please sign in again.',
  USER_NOT_FOUND: 'Your session expired. Please sign in again.'
}

function toAuthError(code: string): AuthError {
  // Firebase sometimes appends detail: "TOO_MANY_ATTEMPTS_TRY_LATER : Access to..."
  const key = code.split(' ')[0]
  return new AuthError(FRIENDLY_ERRORS[key] ?? `Sign-in failed (${key}).`)
}

async function persist(s: StoredSession | null): Promise<void> {
  if (!s) {
    await rm(sessionPath(), { force: true })
    return
  }
  if (!safeStorage.isEncryptionAvailable()) {
    // e.g. Linux without a keyring. Stay signed in for this run only rather
    // than writing a token to disk in plain text.
    console.warn('[auth] OS encryption unavailable; session will not be remembered')
    return
  }
  await writeFile(sessionPath(), safeStorage.encryptString(JSON.stringify(s)))
}

async function load(): Promise<void> {
  if (loaded) return
  loaded = true
  try {
    if (!safeStorage.isEncryptionAvailable()) return
    const raw = await readFile(sessionPath())
    session = JSON.parse(safeStorage.decryptString(raw)) as StoredSession
  } catch {
    // No session yet, or it couldn't be decrypted (e.g. keychain reset).
    session = null
  }
}

async function getSessionUser(): Promise<SessionUser | null> {
  await load()
  return session?.user ?? null
}

async function signIn(email: string, password: string): Promise<SessionUser> {
  const res = await fetch(SIGN_IN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  })
  const data = (await res.json()) as SignInResponse | FirebaseError
  if ('error' in data) throw toAuthError(data.error.message)

  const user: SessionUser = {
    id: data.localId,
    email: data.email,
    displayName: data.displayName || null
  }
  session = { user, refreshToken: data.refreshToken }
  idToken = { value: data.idToken, expiresAt: Date.now() + Number(data.expiresIn) * 1000 }
  loaded = true
  await persist(session)
  return user
}

async function signOut(): Promise<void> {
  session = null
  idToken = null
  loaded = true
  await persist(null)
}

async function refresh(): Promise<string> {
  if (!session) throw new AuthError('Not signed in.')
  const res = await fetch(REFRESH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: session.refreshToken })
  })
  const data = (await res.json()) as RefreshResponse | FirebaseError

  if ('error' in data) {
    // Refresh token revoked/expired: the user has to sign in again.
    await signOut()
    throw toAuthError(data.error.message)
  }

  idToken = { value: data.id_token, expiresAt: Date.now() + Number(data.expires_in) * 1000 }
  if (data.refresh_token !== session.refreshToken) {
    session = { ...session, refreshToken: data.refresh_token }
    await persist(session)
  }
  return data.id_token
}

// Concurrent callers share one refresh so a burst of requests doesn't each hit Firebase.
async function getIdToken(): Promise<string> {
  await load()
  if (!session) throw new AuthError('Not signed in.')
  if (idToken && idToken.expiresAt - EXPIRY_SKEW_MS > Date.now()) return idToken.value

  refreshing ??= refresh().finally(() => {
    refreshing = null
  })
  return refreshing
}

export { AuthError, getSessionUser, signIn, signOut, getIdToken }
