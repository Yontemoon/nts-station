import { ElectronAPI } from '@electron-toolkit/preload'

type WindowMode = 'full' | 'mini'

type PlayerState = {
  channel: '1' | '2' | null
  playing: boolean
  /** Already formatted for the tray, e.g. "NTS 1 · Show" or an episode title. */
  title: string | null
}

type PlayerCommand = { type: 'toggle' } | { type: 'play'; channel: '1' | '2' }

type Result<T> =
  | { ok: true; data: T }
  /** signedOut: the session is gone (expired/revoked); send the user to sign in. */
  | { ok: false; error: string; signedOut?: boolean }

type SessionUser = {
  id: string
  email: string
  displayName: string | null
}

type AudioSource = {
  url: string
  source: 'soundcloud' | 'mixcloud' | (string & {})
}

type FavouriteEpisode = {
  alias: string
  title: string
  /** ISO string rather than Date so the type matches what crosses IPC. */
  broadcastDate: string
  location?: string
  artwork?: string
  audioSources: AudioSource[]
  url: string
}

type FavouriteShow = {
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

type LibraryItem = {
  showAlias: string
  episodeAlias: string
  key: string
  size: number
  savedAt: string
}

type DownloadStatus = 'queued' | 'downloading' | 'processing' | 'uploading' | 'ready' | 'failed'

type DownloadJob = {
  id: string
  showAlias: string
  episodeAlias: string
  title: string | null
  status: DownloadStatus
  /** 0..1 within the current status. */
  progress: number
  error: string | null
  key: string | null
  createdAt: string
  updatedAt: string
}

type TracklistTrack = {
  id: string
  artist: string
  title: string
  /** Seconds into the episode. */
  offset: number | null
  duration: number | null
  /** NTS guessed the timing rather than matching the audio. */
  estimated: boolean
  isrc: string | null
  deezerTrackId: number | null
}

type EpisodeStreamUrl = {
  url: string
  expiresAt: string
}

type Api = {
  window: {
    getMode: () => Promise<WindowMode>
    setMode: (mode: WindowMode) => Promise<void>
    isFullScreen: () => Promise<boolean>
    toggleFullScreen: () => Promise<void>
    /** Does nothing if the window isn't full screen. */
    exitFullScreen: () => Promise<void>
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
    getTracklist: (showAlias: string, episodeAlias: string) => Promise<Result<TracklistTrack[]>>
  }
  /** Episodes saved to S3 by the download server. */
  library: {
    list: () => Promise<Result<LibraryItem[]>>
    getUrl: (showAlias: string, episodeAlias: string) => Promise<Result<EpisodeStreamUrl>>
    remove: (showAlias: string, episodeAlias: string) => Promise<Result<void>>
  }
  downloads: {
    list: () => Promise<Result<DownloadJob[]>>
    start: (showAlias: string, episodeAlias: string) => Promise<Result<DownloadJob>>
  }
  /** Shows whose new episodes the server downloads automatically. */
  subscriptions: {
    list: () => Promise<Result<string[]>>
    set: (showAlias: string, subscribed: boolean) => Promise<Result<string[]>>
  }
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: Api
  }
}

export type {
  WindowMode,
  PlayerState,
  PlayerCommand,
  Result,
  SessionUser,
  AudioSource,
  FavouriteEpisode,
  FavouriteShow,
  LibraryItem,
  DownloadStatus,
  DownloadJob,
  TracklistTrack,
  EpisodeStreamUrl,
  Api
}
