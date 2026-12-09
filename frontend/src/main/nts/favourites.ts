import type { AudioSource, FavouriteEpisode, FavouriteShow } from '../../preload/index.d'
import { getIdToken } from './auth'
import { FAVOURITES_URL } from './constants'

type NtsImage = {
  medium_large?: string
  thumb?: string
}

type NtsLatestEpisode = {
  name: string
  episode_alias: string
  broadcast_date: string
  episode_pathname: string | null
  location_long?: string
  image?: NtsImage
  audio_sources?: AudioSource[]
}

type NtsFavouriteArticle = {
  show_alias: string
  name: string
  description?: string
  location_long?: string
  image?: NtsImage
  latest_episode?: NtsLatestEpisode | null
}

type NtsFavourite = {
  article?: NtsFavouriteArticle | null
  show_alias: string
  // Empty string for show favourites; episode favourites aren't handled yet.
  episode_alias: string
  created_at: string
  doc_ids: string[]
  device_id: string
}

type NtsFavouritesResponse = {
  result?: NtsFavourite[]
  error?: { message?: string; status?: string }
}

const NTS_SITE = 'https://www.nts.live'

// NTS descriptions come straight from a CMS and often carry "\r\n" padding.
function clean(text?: string | null): string | undefined {
  const trimmed = text?.trim()
  return trimmed || undefined
}

function toEpisode(showAlias: string, ep: NtsLatestEpisode): FavouriteEpisode {
  return {
    alias: ep.episode_alias,
    title: ep.name,
    broadcastDate: ep.broadcast_date,
    location: clean(ep.location_long),
    artwork: ep.image?.medium_large,
    audioSources: ep.audio_sources ?? [],
    url: `${NTS_SITE}${ep.episode_pathname ?? `/shows/${showAlias}/episodes/${ep.episode_alias}`}`
  }
}

function toShow(fav: NtsFavourite): FavouriteShow | null {
  const article = fav.article
  // A favourite whose show was unpublished comes back without an article.
  if (!article) return null

  return {
    alias: article.show_alias,
    name: article.name,
    description: clean(article.description),
    location: clean(article.location_long),
    artwork: article.image?.medium_large,
    thumbnail: article.image?.thumb,
    url: `${NTS_SITE}/shows/${article.show_alias}`,
    favouritedAt: fav.created_at,
    latestEpisode: article.latest_episode
      ? toEpisode(article.show_alias, article.latest_episode)
      : undefined
  }
}

async function getFavourites(): Promise<FavouriteShow[]> {
  const token = await getIdToken()

  const res = await fetch(FAVOURITES_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      data: { order_direction: 'desc', order_by: 'broadcast_date', paginate: false, cursor: null }
    })
  })
  if (!res.ok) throw new Error(`NTS favourites returned ${res.status}`)

  const body = (await res.json()) as NtsFavouritesResponse
  if (body.error) throw new Error(body.error.message ?? 'NTS favourites failed')

  return (body.result ?? []).map(toShow).filter((s): s is FavouriteShow => s !== null)
}

export { getFavourites }
