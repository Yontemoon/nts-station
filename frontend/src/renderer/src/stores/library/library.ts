import { create } from 'zustand'
import type { DownloadJob, LibraryItem } from '../../../../preload/index.d'
import { episodeId } from '@renderer/lib/episode-id'
import { usePositions } from '../positions/positions'
import { toast } from '../toast/toast'
import type { TLibraryStore } from './library.types'

const POLL_MS = 2000

const ACTIVE_STATUSES: DownloadJob['status'][] = [
  'queued',
  'downloading',
  'processing',
  'uploading'
]

let pollTimer: ReturnType<typeof setTimeout> | null = null
// Remembered so a poll that recovers clears only its own error, not one from another action.
let pollError: string | null = null

function hasActiveJobs(jobs: Record<string, DownloadJob>): boolean {
  return Object.values(jobs).some((j) => ACTIVE_STATUSES.includes(j.status))
}

// Jobs come back newest-first, so the first one seen per episode wins.
function indexJobs(jobs: DownloadJob[]): Record<string, DownloadJob> {
  const byEpisode: Record<string, DownloadJob> = {}
  for (const job of jobs) {
    const id = episodeId(job.showAlias, job.episodeAlias)
    byEpisode[id] ??= job
  }
  return byEpisode
}

function announceReady(job: DownloadJob): void {
  toast(`Saved to your library: ${job.title ?? job.episodeAlias}`, { variant: 'success' })
}

// Only jobs we already knew about and saw in progress count, so the first load
// doesn't toast every episode that was downloaded in an earlier session.
function newlyReady(
  before: Record<string, DownloadJob>,
  after: Record<string, DownloadJob>
): DownloadJob[] {
  return Object.entries(after)
    .filter(([id, job]) => job.status === 'ready' && before[id] && before[id].status !== 'ready')
    .map(([, job]) => job)
}

function setItems(items: LibraryItem[]): Pick<TLibraryStore, 'items' | 'saved'> {
  return { items, saved: new Set(items.map((i) => episodeId(i.showAlias, i.episodeAlias))) }
}

const useLibrary = create<TLibraryStore>((set, get) => ({
  items: [],
  saved: new Set(),
  jobs: {},
  subscriptions: new Set(),
  loaded: false,
  error: null,

  refresh: async () => {
    const [library, jobs, subs] = await Promise.all([
      window.api.library.list(),
      window.api.downloads.list(),
      window.api.subscriptions.list()
    ])
    const error = [library, jobs, subs].find((r) => !r.ok)
    if (jobs.ok) newlyReady(get().jobs, indexJobs(jobs.data)).forEach(announceReady)
    set({
      ...(library.ok ? setItems(library.data) : {}),
      ...(jobs.ok ? { jobs: indexJobs(jobs.data) } : {}),
      ...(subs.ok ? { subscriptions: new Set(subs.data) } : {}),
      loaded: true,
      error: error && !error.ok ? error.error : null
    })
    schedulePoll()
  },

  download: async (showAlias, episodeAlias) => {
    const res = await window.api.downloads.start(showAlias, episodeAlias)
    if (!res.ok) {
      set({ error: res.error })
      return
    }
    set((s) => ({
      jobs: { ...s.jobs, [episodeId(showAlias, episodeAlias)]: res.data },
      error: null
    }))
    if (res.data.status === 'ready') {
      announceReady(res.data)
      await get().refresh()
    } else schedulePoll()
  },

  remove: async (showAlias, episodeAlias) => {
    const res = await window.api.library.remove(showAlias, episodeAlias)
    if (!res.ok) {
      set({ error: res.error })
      return
    }
    const id = episodeId(showAlias, episodeAlias)
    usePositions.getState().clear(id)
    set((s) => {
      const jobs = { ...s.jobs }
      delete jobs[id]
      return {
        ...setItems(s.items.filter((i) => episodeId(i.showAlias, i.episodeAlias) !== id)),
        jobs
      }
    })
  },

  setSubscribed: async (showAlias, subscribed) => {
    const res = await window.api.subscriptions.set(showAlias, subscribed)
    if (!res.ok) {
      set({ error: res.error })
      return
    }
    set({ subscriptions: new Set(res.data), error: null })
    // Subscribing queues the show's latest episode on the server right away.
    if (subscribed) setTimeout(() => void get().refresh(), 1000)
  }
}))

// Polls only while something is downloading; a finished job triggers one
// library refresh so the new episode becomes playable.
function schedulePoll(): void {
  if (pollTimer || !hasActiveJobs(useLibrary.getState().jobs)) return
  pollTimer = setTimeout(async () => {
    pollTimer = null
    const before = useLibrary.getState().jobs
    const res = await window.api.downloads.list()
    if (!res.ok) {
      pollError = res.error
      useLibrary.setState({ error: res.error })
      // Keep going through a network blip, but retrying can't bring back a lost session.
      if (!res.signedOut) schedulePoll()
      return
    }
    const jobs = indexJobs(res.data)
    const finished = newlyReady(before, jobs).length > 0
    // Compared with the current jobs, not `before`: a refresh may have finished during the
    // request and already announced these.
    newlyReady(useLibrary.getState().jobs, jobs).forEach(announceReady)
    useLibrary.setState((s) => ({ jobs, error: s.error === pollError ? null : s.error }))
    pollError = null
    if (finished) await useLibrary.getState().refresh()
    else schedulePoll()
  }, POLL_MS)
}

let started: Promise<void> | null = null

/** Loads the library once per app session; pages call it on mount. */
function ensureLibraryLoaded(): Promise<void> {
  started ??= useLibrary.getState().refresh()
  return started
}

export { useLibrary, ensureLibraryLoaded, ACTIVE_STATUSES }
