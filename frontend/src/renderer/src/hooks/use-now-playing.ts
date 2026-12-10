import { usePlayer } from '@renderer/stores/player/player'
import { useLive } from '@renderer/stores/live/live'
import { formatTimeRange, type ChannelId } from '@renderer/lib/nts'

type NowPlaying = {
  isLive: boolean
  channel: ChannelId | null
  title: string
  subtitle?: string
  artwork?: string
  /** Unset for live radio: a broadcast's episode is still pending on NTS while it airs. */
  episode?: { showAlias: string; episodeAlias: string }
}

function useNowPlaying(): NowPlaying | null {
  const source = usePlayer((s) => s.source)
  const liveNow = useLive((s) =>
    source?.kind === 'live' ? s.channels[source.channel]?.now : undefined
  )

  if (!source) return null

  if (source.kind === 'episode') {
    const { title, subtitle, artwork, showAlias, episodeAlias } = source.track
    return {
      isLive: false,
      channel: null,
      title,
      subtitle,
      artwork,
      episode: { showAlias, episodeAlias }
    }
  }

  return {
    isLive: true,
    channel: source.channel,
    title: liveNow?.title ?? `NTS ${source.channel}`,
    subtitle: liveNow
      ? `${formatTimeRange(liveNow.start, liveNow.end)}${liveNow.location ? ` · ${liveNow.location}` : ''}`
      : undefined,
    artwork: liveNow?.artwork
  }
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

export { useNowPlaying, formatClock }
export type { NowPlaying }
