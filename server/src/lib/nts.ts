import { NTS_URL } from './constant.js'

type ApiEpisode = {
  episode_alias: string
  show_alias: string
  name: string
  broadcast: string
  audio_sources?: { url: string; source: string }[]
}

export type NtsEpisode = {
  showAlias: string
  episodeAlias: string
  title: string
  broadcast: string
  audioUrl: string | null
}

function toEpisode(e: ApiEpisode): NtsEpisode {
  return {
    showAlias: e.show_alias,
    episodeAlias: e.episode_alias,
    title: e.name,
    broadcast: e.broadcast,
    audioUrl: e.audio_sources?.[0]?.url ?? null,
  }
}

async function getJson<T>(path: string): Promise<T | null> {
  const res = await fetch(`${NTS_URL}${path}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`NTS API returned ${res.status} for ${path}`)
  return (await res.json()) as T
}

// The audio URL comes from NTS rather than the caller, so the server only
// ever hands yt-dlp links NTS itself published.
export async function fetchEpisode(
  showAlias: string,
  episodeAlias: string,
): Promise<NtsEpisode | null> {
  const data = await getJson<ApiEpisode>(`/shows/${showAlias}/episodes/${episodeAlias}`)
  return data ? toEpisode(data) : null
}

export async function fetchLatestEpisodes(showAlias: string, limit = 1): Promise<NtsEpisode[]> {
  const data = await getJson<{ results: ApiEpisode[] }>(
    `/shows/${showAlias}/episodes?offset=0&limit=${limit}`,
  )
  return data?.results.map(toEpisode) ?? []
}
