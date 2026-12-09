import { ipcMain } from 'electron'
import { wrap } from '../nts/ipc'
import {
  deleteEpisode,
  getEpisodeUrl,
  getTracklist,
  listDownloads,
  listLibrary,
  listSubscriptions,
  setSubscription,
  startDownload
} from './server-client'

const str = (value: unknown): string => {
  if (typeof value !== 'string' || !value) throw new Error('Invalid request.')
  return value
}

function registerLibraryIpc(): void {
  ipcMain.handle('library:list', () => wrap(listLibrary))
  ipcMain.handle('library:get-url', (_e, show: unknown, episode: unknown) =>
    wrap(() => getEpisodeUrl(str(show), str(episode)))
  )
  ipcMain.handle('library:delete', (_e, show: unknown, episode: unknown) =>
    wrap(() => deleteEpisode(str(show), str(episode)))
  )
  ipcMain.handle('downloads:list', () => wrap(listDownloads))
  ipcMain.handle('downloads:start', (_e, show: unknown, episode: unknown) =>
    wrap(() => startDownload(str(show), str(episode)))
  )
  ipcMain.handle('shows:get-tracklist', (_e, show: unknown, episode: unknown) =>
    wrap(() => getTracklist(str(show), str(episode)))
  )
  ipcMain.handle('subscriptions:list', () => wrap(listSubscriptions))
  ipcMain.handle('subscriptions:set', (_e, show: unknown, subscribed: unknown) =>
    wrap(() => setSubscription(str(show), subscribed === true))
  )
}

export { registerLibraryIpc }
