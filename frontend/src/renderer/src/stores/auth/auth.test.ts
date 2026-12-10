import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SessionUser } from '../../../../preload/index.d'

const user: SessionUser = { id: 'u1', email: 'listener@example.com', displayName: 'Listener' }

const api = {
  getSession: vi.fn<Window['api']['auth']['getSession']>(),
  signIn: vi.fn<Window['api']['auth']['signIn']>(),
  signOut: vi.fn<Window['api']['auth']['signOut']>()
}

describe('auth store', () => {
  let auth: typeof import('./auth')

  // The session promise is memoised at module level, so each test needs a fresh module.
  beforeEach(async () => {
    vi.resetModules()
    vi.stubGlobal('window', { api: { auth: api } })
    auth = await import('./auth')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  it('starts loading, which does not count as signed in', () => {
    expect(auth.useAuth.getState()).toMatchObject({ user: null, status: 'loading' })
    expect(auth.isSignedIn()).toBe(false)
  })

  describe('signIn', () => {
    it('stores the user and resolves to null on success', async () => {
      api.signIn.mockResolvedValue({ ok: true, data: user })

      expect(await auth.useAuth.getState().signIn(user.email, 'secret')).toBeNull()
      expect(api.signIn).toHaveBeenCalledWith(user.email, 'secret')
      expect(auth.useAuth.getState()).toMatchObject({ user, status: 'signed-in' })
      expect(auth.isSignedIn()).toBe(true)
    })

    it('resolves to the error and leaves the state alone on failure', async () => {
      auth.useAuth.setState({ user: null, status: 'signed-out' })
      api.signIn.mockResolvedValue({ ok: false, error: 'Wrong password' })

      expect(await auth.useAuth.getState().signIn(user.email, 'nope')).toBe('Wrong password')
      expect(auth.useAuth.getState()).toMatchObject({ user: null, status: 'signed-out' })
    })
  })

  it('signOut ends the session and clears the user', async () => {
    auth.useAuth.setState({ user, status: 'signed-in' })
    api.signOut.mockResolvedValue({ ok: true, data: undefined })

    await auth.useAuth.getState().signOut()

    expect(api.signOut).toHaveBeenCalledOnce()
    expect(auth.useAuth.getState()).toMatchObject({ user: null, status: 'signed-out' })
  })

  it('handleSignedOut clears the user without calling the API', () => {
    auth.useAuth.setState({ user, status: 'signed-in' })

    auth.useAuth.getState().handleSignedOut()

    expect(api.signOut).not.toHaveBeenCalled()
    expect(auth.useAuth.getState()).toMatchObject({ user: null, status: 'signed-out' })
  })

  describe('ensureSessionLoaded', () => {
    it('restores a saved session', async () => {
      api.getSession.mockResolvedValue({ ok: true, data: user })
      await auth.ensureSessionLoaded()
      expect(auth.useAuth.getState()).toMatchObject({ user, status: 'signed-in' })
    })

    it('signs out when there is no saved session', async () => {
      api.getSession.mockResolvedValue({ ok: true, data: null })
      await auth.ensureSessionLoaded()
      expect(auth.useAuth.getState()).toMatchObject({ user: null, status: 'signed-out' })
    })

    it('signs out when the session fails to load', async () => {
      api.getSession.mockResolvedValue({ ok: false, error: 'Offline' })
      await auth.ensureSessionLoaded()
      expect(auth.useAuth.getState()).toMatchObject({ user: null, status: 'signed-out' })
    })

    it('loads the session once however many callers ask', async () => {
      api.getSession.mockResolvedValue({ ok: true, data: user })
      await Promise.all([auth.ensureSessionLoaded(), auth.ensureSessionLoaded()])
      await auth.ensureSessionLoaded()
      expect(api.getSession).toHaveBeenCalledOnce()
    })

    it('keeps a sign-in that finishes while the session is loading', async () => {
      let finishLoading!: (res: { ok: true; data: null }) => void
      api.getSession.mockReturnValue(new Promise((resolve) => (finishLoading = resolve)))
      api.signIn.mockResolvedValue({ ok: true, data: user })

      const loading = auth.ensureSessionLoaded()
      await auth.useAuth.getState().signIn(user.email, 'secret')
      finishLoading({ ok: true, data: null })
      await loading

      expect(auth.useAuth.getState()).toMatchObject({ user, status: 'signed-in' })
    })
  })
})
