import type { ChannelId } from '@renderer/lib/nts'

type EpisodeTrack = {
  showAlias: string
  episodeAlias: string
  title: string
  subtitle?: string
  artwork?: string
}

type PlayerSource = { kind: 'live'; channel: ChannelId } | { kind: 'episode'; track: EpisodeTrack }

type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

type TPlayerStore = {
  source: PlayerSource | null
  /** Remembered so Play from the tray or media keys has something to start. */
  lastChannel: ChannelId
  status: PlayerStatus
  error: string | null
  currentTime: number
  duration: number | null
  volume: number // 0..1
  muted: boolean
  play: (channel: ChannelId) => Promise<void>
  /** Without `startAt`, picks up where the user left off. Pass 0 to start from the beginning. */
  playEpisode: (track: EpisodeTrack, startAt?: number) => Promise<void>
  pause: () => void
  resume: () => Promise<void>
  stop: () => void
  toggle: () => Promise<void>
  seek: (seconds: number) => void
  seekBy: (delta: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
}

export type { EpisodeTrack, PlayerSource, PlayerStatus, TPlayerStore }
