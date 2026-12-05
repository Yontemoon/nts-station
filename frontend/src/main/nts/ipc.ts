import { ipcMain } from 'electron'
import type { Result } from '../../preload/index.d'
import { AuthError, getSessionUser, signIn, signOut } from './auth'
import { getFavourites } from './favourites'
import { resolveEpisodeStream } from './episode-stream'

/**
 * Errors thrown inside ipcMain.handle reach the renderer as
 * "Error invoking remote method ...", so return a Result instead.
 */
async function wrap<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (err) {
    if (!(err instanceof AuthError)) console.error('[nts]', err)
    const message = err instanceof Error ? err.message : 'Something went wrong.'
    return { ok: false, error: message, signedOut: err instanceof AuthError }
  }
}

export function registerNtsIpc(): void {
  ipcMain.handle('auth:get-session', () => wrap(getSessionUser))
  ipcMain.handle('auth:sign-out', () => wrap(signOut))
  ipcMain.handle('auth:sign-in', (_e, email: unknown, password: unknown) =>
    wrap(() => {
      if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
        throw new AuthError('Enter your email and password.')
      }
      return signIn(email.trim(), password)
    })
  )
  ipcMain.handle('shows:get-favourites', () => wrap(getFavourites))
  ipcMain.handle('episodes:resolve-stream', (_e, audioUrl: unknown, fresh: unknown) =>
    wrap(() => {
      if (typeof audioUrl !== 'string') throw new Error('Not a valid episode link.')
      return resolveEpisodeStream(audioUrl, { fresh: fresh === true })
    })
  )
}
