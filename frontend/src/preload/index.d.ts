import { ElectronAPI } from '@electron-toolkit/preload'

export type WindowMode = 'full' | 'mini'

export type PlayerState = {
  channel: '1' | '2' | null
  playing: boolean
  /** Already formatted for the tray, e.g. "NTS 1 · Show" or an episode title. */
  title: string | null
}

export type PlayerCommand = { type: 'toggle' } | { type: 'play'; channel: '1' | '2' }

export type Result<T> =
  | { ok: true; data: T }
  /** signedOut: the session is gone (expired/revoked); send the user to sign in. */
  | { ok: false; error: string; signedOut?: boolean }

export type SessionUser = {
  id: string
  email: string
  displayName: string | null
}

export type AudioSource = {
  url: string
  source: 'soundcloud' | 'mixcloud' | (string & {})
}

export type FavouriteEpisode = {
  alias: string
  title: string
  /** ISO string rather than Date so the type matches what crosses IPC. */
  broadcastDate: string
  location?: string
  artwork?: string
  audioSources: AudioSource[]
  url: string
}

export type FavouriteShow = {
  alias: string
  name: string
  description?: string
  location?: string
  artwork?: string
  thumbnail?: string
  url: string
  favouritedAt: string
  latestEpisode?: FavouriteEpisode
}

export type ResolvedStream = {
  url: string
  /** HLS needs hls.js in the renderer; progressive URLs go straight into <audio>. */
  kind: 'hls' | 'progressive'
  /** Seconds, when the host reports it. */
  duration: number | null
}

export type Api = {
  window: {
    getMode: () => Promise<WindowMode>
    setMode: (mode: WindowMode) => Promise<void>
    isFullScreen: () => Promise<boolean>
    toggleFullScreen: () => Promise<void>
    onModeChange: (cb: (mode: WindowMode) => void) => () => void
    onFullScreenChange: (cb: (fullScreen: boolean) => void) => () => void
  }
  player: {
    /** Tell the main process what's playing (tray menu + tooltip). */
    reportState: (state: PlayerState) => void
    onCommand: (cb: (cmd: PlayerCommand) => void) => () => void
  }
  /** NTS account. Tokens never leave the main process. */
  auth: {
    getSession: () => Promise<Result<SessionUser | null>>
    signIn: (email: string, password: string) => Promise<Result<SessionUser>>
    signOut: () => Promise<Result<void>>
  }
  shows: {
    getFavourites: () => Promise<Result<FavouriteShow[]>>
  }
  episodes: {
    /** Pass fresh after a playback failure, since a cached signed URL may have expired. */
    resolveStream: (audioUrl: string, opts?: { fresh?: boolean }) => Promise<Result<ResolvedStream>>
  }
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: Api
  }
}
