import type { DownloadJob, LibraryItem } from '../../../../preload/index.d'

type TLibraryStore = {
  items: LibraryItem[]
  /** Keyed by episodeId for quick "is this saved?" checks. */
  saved: Set<string>
  /** Latest job per episode, keyed by episodeId. */
  jobs: Record<string, DownloadJob>
  subscriptions: Set<string>
  loaded: boolean
  error: string | null
  refresh: () => Promise<void>
  download: (showAlias: string, episodeAlias: string) => Promise<void>
  remove: (showAlias: string, episodeAlias: string) => Promise<void>
  setSubscribed: (showAlias: string, subscribed: boolean) => Promise<void>
}

export type { TLibraryStore }
