type EpisodePosition = {
  seconds: number
  /** null until the audio has loaded far enough to know. */
  duration: number | null
  /** Epoch ms, so the oldest can be dropped first. */
  updatedAt: number
}

type TPositionsStore = {
  /** Keyed by episodeId. */
  positions: Partial<Record<string, EpisodePosition>>
  /** Forgets the episode instead if `seconds` is too close to either end to be worth resuming. */
  save: (id: string, seconds: number, duration: number | null) => void
  clear: (id: string) => void
}

export type { EpisodePosition, TPositionsStore }
