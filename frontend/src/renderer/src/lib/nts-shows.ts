import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'

const SHOWS_URL = 'https://www.nts.live/api/v2/shows'

type ApiMedia = {
  picture_large?: string
  picture_medium_large?: string
  picture_medium?: string
  picture_thumb?: string
}

type ApiGenre = { id: string; value: string }

type ApiShow = {
  show_alias: string
  name: string
  description?: string
  location_long?: string | null
  genres?: ApiGenre[]
  media?: ApiMedia
}

type ApiEpisode = {
  episode_alias: string
  show_alias: string
  name: string
  description?: string
  broadcast: string
  location_long?: string | null
  genres?: ApiGenre[]
  media?: ApiMedia
  audio_sources?: { url: string; source: string }[]
}

type ApiEpisodeList = {
  metadata: { resultset: { count: number; offset: number; limit: number } }
  results: ApiEpisode[]
}

type ShowDetails = {
  alias: string
  name: string
  description?: string
  location?: string
  genres: string[]
  artwork?: string
  url: string
}

type ShowEpisode = {
  alias: string
  title: string
  description?: string
  broadcast: Date
  location?: string
  genres: string[]
  artwork?: string
  audioSources: { url: string; source: string }[]
  url: string
}

type EpisodePage = {
  episodes: ShowEpisode[]
  total: number
}

const EPISODE_PAGE_SIZE = 24

const SOURCE_LABELS: Record<string, string> = {
  soundcloud: 'SoundCloud',
  mixcloud: 'Mixcloud'
}

function formatBroadcastDate(date: Date): string {
  return date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
}

// NTS returns "" for unset text fields, which would otherwise render as empty rows.
function clean(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal })
  if (res.status === 404) throw new Error('Not found on NTS')
  if (!res.ok) throw new Error(`NTS shows API returned ${res.status}`)
  return (await res.json()) as T
}

function toShow(s: ApiShow): ShowDetails {
  return {
    alias: s.show_alias,
    name: s.name,
    description: clean(s.description),
    location: clean(s.location_long),
    genres: s.genres?.map((g) => g.value) ?? [],
    artwork: s.media?.picture_medium_large ?? s.media?.picture_large,
    url: `https://www.nts.live/shows/${s.show_alias}`
  }
}

function toEpisode(e: ApiEpisode): ShowEpisode {
  return {
    alias: e.episode_alias,
    title: e.name,
    description: clean(e.description),
    broadcast: new Date(e.broadcast),
    location: clean(e.location_long),
    genres: e.genres?.map((g) => g.value) ?? [],
    artwork: e.media?.picture_medium ?? e.media?.picture_thumb,
    audioSources: e.audio_sources ?? [],
    url: `https://www.nts.live/shows/${e.show_alias}/episodes/${e.episode_alias}`
  }
}

async function fetchShow(alias: string, signal?: AbortSignal): Promise<ShowDetails> {
  const data = await getJson<ApiShow>(`${SHOWS_URL}/${encodeURIComponent(alias)}`, signal)
  return toShow(data)
}

async function fetchEpisodes(
  alias: string,
  offset = 0,
  signal?: AbortSignal
): Promise<EpisodePage> {
  const url = `${SHOWS_URL}/${encodeURIComponent(alias)}/episodes?offset=${offset}&limit=${EPISODE_PAGE_SIZE}`
  const data = await getJson<ApiEpisodeList>(url, signal)
  return {
    episodes: data.results.map(toEpisode),
    total: data.metadata.resultset.count
  }
}

async function fetchEpisode(
  showAlias: string,
  episodeAlias: string,
  signal?: AbortSignal
): Promise<ShowEpisode> {
  const url = `${SHOWS_URL}/${encodeURIComponent(showAlias)}/episodes/${encodeURIComponent(episodeAlias)}`
  return toEpisode(await getJson<ApiEpisode>(url, signal))
}

function showQueryOptions(showAlias: string) {
  return queryOptions({
    queryKey: ['show', showAlias],
    queryFn: ({ signal }) => fetchShow(showAlias, signal)
  })
}

function episodesQueryOptions(showAlias: string) {
  return infiniteQueryOptions({
    queryKey: ['show', showAlias, 'episodes'],
    queryFn: ({ pageParam, signal }) => fetchEpisodes(showAlias, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((count, page) => count + page.episodes.length, 0)
      // An empty page means NTS has no more, whatever its total says.
      return lastPage.episodes.length > 0 && loaded < lastPage.total ? loaded : undefined
    },
    // The default of three retries would spin for seven seconds before showing the error.
    retry: 1
  })
}

export {
  EPISODE_PAGE_SIZE,
  SOURCE_LABELS,
  formatBroadcastDate,
  fetchShow,
  fetchEpisodes,
  fetchEpisode,
  showQueryOptions,
  episodesQueryOptions
}
export type { ShowDetails, ShowEpisode, EpisodePage }
