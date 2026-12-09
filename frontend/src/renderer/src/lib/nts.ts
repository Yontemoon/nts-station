// Public NTS endpoints. Both are CORS-open and need no auth, so the renderer
// can call them directly.

type ChannelId = '1' | '2'

const STREAM_URLS: Record<ChannelId, string> = {
  '1': 'https://stream-relay-geo.ntslive.net/stream',
  '2': 'https://stream-relay-geo.ntslive.net/stream2'
}

const LIVE_URL = 'https://www.nts.live/api/v2/live'

type ApiBroadcast = {
  broadcast_title: string
  start_timestamp: string
  end_timestamp: string
  embeds?: {
    details?: {
      name?: string
      description?: string
      location_long?: string | null
      genres?: { id: string; value: string }[]
      media?: { picture_medium?: string; picture_large?: string }
    }
  }
}

type ApiLiveResponse = {
  results: {
    channel_name: string
    now: ApiBroadcast
    next?: ApiBroadcast
  }[]
}

type Broadcast = {
  title: string
  start: Date
  end: Date
  description?: string
  location?: string
  genres: string[]
  artwork?: string
}

type LiveChannel = {
  id: ChannelId
  now: Broadcast
  next?: Broadcast
}

function toBroadcast(b: ApiBroadcast): Broadcast {
  const d = b.embeds?.details
  return {
    title: b.broadcast_title,
    start: new Date(b.start_timestamp),
    end: new Date(b.end_timestamp),
    description: d?.description,
    location: d?.location_long ?? undefined,
    genres: d?.genres?.map((g) => g.value) ?? [],
    artwork: d?.media?.picture_large ?? d?.media?.picture_medium
  }
}

async function fetchLive(signal?: AbortSignal): Promise<LiveChannel[]> {
  const res = await fetch(LIVE_URL, { signal })
  if (!res.ok) throw new Error(`NTS live API returned ${res.status}`)
  const data = (await res.json()) as ApiLiveResponse

  return data.results
    .filter((r): r is typeof r & { channel_name: ChannelId } => r.channel_name in STREAM_URLS)
    .map((r) => ({
      id: r.channel_name,
      now: toBroadcast(r.now),
      next: r.next ? toBroadcast(r.next) : undefined
    }))
}

function formatTimeRange(start: Date, end: Date): string {
  const fmt = (d: Date): string => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return `${fmt(start)} – ${fmt(end)}`
}

export { STREAM_URLS, fetchLive, formatTimeRange }
export type { ChannelId, Broadcast, LiveChannel }
