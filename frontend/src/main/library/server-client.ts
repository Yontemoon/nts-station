import type {
  DownloadJob,
  EpisodeStreamUrl,
  LibraryItem,
  TracklistTrack
} from '../../preload/index.d'

const SERVER_URL = import.meta.env.MAIN_VITE_SERVER_URL ?? 'http://localhost:3000'
const API_KEY = import.meta.env.MAIN_VITE_SERVER_API_KEY

// Lives in the main process so the server key never reaches renderer code.
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_KEY) throw new Error('MAIN_VITE_SERVER_API_KEY is not set in frontend/.env.')

  let res: Response
  try {
    res = await fetch(`${SERVER_URL}${path}`, {
      ...init,
      headers: { 'x-api-key': API_KEY, 'content-type': 'application/json', ...init.headers }
    })
  } catch {
    throw new Error(`Can't reach the download server at ${SERVER_URL}.`)
  }

  const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null
  if (!res.ok) throw new Error(body?.error ?? `Download server returned ${res.status}.`)
  return body as T
}

const segment = encodeURIComponent

async function listLibrary(): Promise<LibraryItem[]> {
  return (await request<{ items: LibraryItem[] }>('/library')).items
}

function getEpisodeUrl(showAlias: string, episodeAlias: string): Promise<EpisodeStreamUrl> {
  return request(`/library/${segment(showAlias)}/${segment(episodeAlias)}/url`)
}

async function deleteEpisode(showAlias: string, episodeAlias: string): Promise<void> {
  await request(`/library/${segment(showAlias)}/${segment(episodeAlias)}`, { method: 'DELETE' })
}

async function listDownloads(): Promise<DownloadJob[]> {
  return (await request<{ jobs: DownloadJob[] }>('/downloads')).jobs
}

async function startDownload(showAlias: string, episodeAlias: string): Promise<DownloadJob> {
  const { job } = await request<{ job: DownloadJob }>('/downloads', {
    method: 'POST',
    body: JSON.stringify({ showAlias, episodeAlias })
  })
  return job
}

async function listSubscriptions(): Promise<string[]> {
  return (await request<{ shows: string[] }>('/subscriptions')).shows
}

async function setSubscription(showAlias: string, subscribed: boolean): Promise<string[]> {
  const { shows } = await request<{ shows: string[] }>(`/subscriptions/${segment(showAlias)}`, {
    method: subscribed ? 'PUT' : 'DELETE'
  })
  return shows
}

async function getTracklist(showAlias: string, episodeAlias: string): Promise<TracklistTrack[]> {
  const path = `/shows/${segment(showAlias)}/episodes/${segment(episodeAlias)}/tracklist`
  return (await request<{ tracks: TracklistTrack[] }>(path)).tracks
}

export {
  listLibrary,
  getEpisodeUrl,
  deleteEpisode,
  listDownloads,
  startDownload,
  listSubscriptions,
  setSubscription,
  getTracklist
}
