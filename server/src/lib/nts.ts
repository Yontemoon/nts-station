import { NTS_URL } from './constant.js'

type ApiEpisode = {
  episode_alias: string
  show_alias: string
  name: string
  broadcast: string
  audio_sources?: { url: string; source: string }[]
}

type NtsEpisode = {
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
async function fetchEpisode(
  showAlias: string,
  episodeAlias: string,
): Promise<NtsEpisode | null> {
  const data = await getJson<ApiEpisode>(`/shows/${showAlias}/episodes/${episodeAlias}`)
  return data ? toEpisode(data) : null
}

async function fetchLatestEpisodes(showAlias: string, limit = 1): Promise<NtsEpisode[]> {
  const data = await getJson<{ results: ApiEpisode[] }>(
    `/shows/${showAlias}/episodes?offset=0&limit=${limit}`,
  )
  return data?.results.map(toEpisode) ?? []
}

type ApiTrack = {
  uid: string
  artist: string
  title: string
  offset: number | null
  duration: number | null
  offset_estimate: number | null
  duration_estimate: number | null
  isrc_id: string | null
  deezer_track_id: number | null
}

type NtsTrack = {
  id: string
  artist: string
  title: string
  // Seconds into the episode. NTS only estimates some tracks, so the caller
  // can show those as approximate.
  offset: number | null
  duration: number | null
  estimated: boolean
  isrc: string | null
  deezerTrackId: number | null
}

function toTrack(t: ApiTrack): NtsTrack {
  return {
    id: t.uid,
    artist: t.artist,
    title: t.title,
    offset: t.offset ?? t.offset_estimate,
    duration: t.duration ?? t.duration_estimate,
    estimated: t.offset === null && t.offset_estimate !== null,
    isrc: t.isrc_id,
    deezerTrackId: t.deezer_track_id,
  }
}

// NTS answers an unknown episode with an empty tracklist rather than a 404, so
// [] can mean either.
async function fetchTracklist(
  showAlias: string,
  episodeAlias: string,
): Promise<NtsTrack[] | null> {
  const data = await getJson<{ results: ApiTrack[] }>(
    `/shows/${showAlias}/episodes/${episodeAlias}/tracklist`,
  )
  return data ? data.results.map(toTrack) : null
}

export { fetchEpisode, fetchLatestEpisodes, fetchTracklist }
export type { NtsEpisode, NtsTrack }
