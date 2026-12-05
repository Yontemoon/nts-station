import { is } from '@electron-toolkit/utils'
import type { FavouriteShow } from '../../preload/index.d'
import { getIdToken } from './auth'
import { FAVOURITES_URL } from './constants'

// The favourites endpoint is a private Firebase callable function, so the
// item shape isn't documented. Read fields defensively and fall back to
// whatever looks right. Matches NTS's public v2 "show" objects where possible.
type RawShow = Record<string, unknown> & {
  show_alias?: string
  alias?: string
  name?: string
  title?: string
  description?: string
  location_long?: string
  genres?: { value?: string; name?: string }[]
  media?: { picture_medium?: string; picture_large?: string; picture_small?: string }
  image?: string
  show?: RawShow
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v : undefined
}

function normalise(raw: RawShow): FavouriteShow | null {
  // Some shapes wrap the show: { show: {...}, created_at: ... }
  const s = raw.show && typeof raw.show === 'object' ? { ...raw, ...raw.show } : raw

  const alias = str(s.show_alias) ?? str(s.alias)
  const name = str(s.name) ?? str(s.title)
  if (!alias && !name) return null

  return {
    alias: alias ?? name!,
    name: name ?? alias!,
    description: str(s.description),
    location: str(s.location_long),
    genres: (s.genres ?? []).map((g) => g.value ?? g.name).filter((g): g is string => !!g),
    artwork:
      str(s.media?.picture_large) ??
      str(s.media?.picture_medium) ??
      str(s.media?.picture_small) ??
      str(s.image),
    url: alias ? `https://www.nts.live/shows/${alias}` : undefined
  }
}

export async function getFavourites(): Promise<FavouriteShow[]> {
  const token = await getIdToken()

  const res = await fetch(FAVOURITES_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      data: { order_direction: 'desc', order_by: 'broadcast_date', paginate: false, cursor: null }
    })
  })
  if (!res.ok) throw new Error(`NTS favourites returned ${res.status}`)

  const body = (await res.json()) as { result?: unknown; error?: { message?: string } }
  if (body.error) throw new Error(body.error.message ?? 'NTS favourites failed')

  const items = Array.isArray(body.result) ? (body.result as RawShow[]) : []
  if (items.length && is.dev) {
    // Handy while the response shape is still unknown.
    console.log('[favourites] first raw item:', JSON.stringify(items[0]).slice(0, 1500))
  }
  return items.map(normalise).filter((s): s is FavouriteShow => s !== null)
}
