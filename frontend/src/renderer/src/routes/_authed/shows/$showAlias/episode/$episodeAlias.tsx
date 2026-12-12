import { useEffect } from 'react'
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import {
  fetchEpisode,
  fetchShow,
  formatBroadcastDate,
  SOURCE_LABELS
} from '@renderer/lib/nts-shows'
import { isSameTrack, usePlayer } from '@renderer/stores/player/player'
import type { EpisodeTrack } from '@renderer/stores/player/player.types'
import { formatClock } from '@renderer/hooks/use-now-playing'
import { spotifySearchUrl } from '@renderer/lib/spotify'
import type { TracklistTrack } from '../../../../../../../preload/index.d'
import { ensureLibraryLoaded } from '@renderer/stores/library/library'
import { EpisodeAction } from '@renderer/components/episode-action'
import { SpotifyIcon } from '@renderer/components/spotify-icon'
import { Button } from '@renderer/components/ui/button'
import { Badge } from '@renderer/components/ui/badge'

export const Route = createFileRoute('/_authed/shows/$showAlias/episode/$episodeAlias')({
  loader: async ({ params, abortController }) => {
    // The episode payload has no show name, which the back link and player subtitle need.
    const [show, episode, tracklist] = await Promise.all([
      fetchShow(params.showAlias, abortController.signal),
      fetchEpisode(params.showAlias, params.episodeAlias, abortController.signal),
      window.api.shows.getTracklist(params.showAlias, params.episodeAlias)
    ])
    // A missing tracklist shouldn't take the whole page down with it.
    return { show, episode, tracklist }
  },
  errorComponent: EpisodeError,
  component: EpisodePage
})

function EpisodePage() {
  const { show, episode, tracklist } = Route.useLoaderData()

  // EpisodeAction reads download state from the library store.
  useEffect(() => {
    void ensureLibraryLoaded()
  }, [])

  const date = formatBroadcastDate(episode.broadcast)
  const source = episode.audioSources[0]?.source
  const track: EpisodeTrack = {
    showAlias: show.alias,
    episodeAlias: episode.alias,
    title: episode.title,
    subtitle: episode.title === show.name ? date : `${show.name} · ${date}`,
    artwork: episode.artwork ?? show.artwork
  }

  return (
    <div className="p-6">
      <Link
        to="/shows/$showAlias"
        params={{ showAlias: show.alias }}
        className="btn btn-ghost btn-sm mb-4 -ml-2"
      >
        ← {show.name}
      </Link>

      <header className="flex flex-col gap-6 sm:flex-row">
        {(episode.artwork ?? show.artwork) && (
          <img
            src={episode.artwork ?? show.artwork}
            alt=""
            className="size-40 shrink-0 rounded-box object-cover shadow"
          />
        )}
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">{episode.title}</h1>
          <p className="text-sm opacity-60">
            {date}
            {episode.location && ` · ${episode.location}`}
          </p>
          {episode.genres.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {episode.genres.map((g) => (
                <Badge key={g} appearance="ghost" size="sm">
                  {g}
                </Badge>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <EpisodeAction track={track} downloadable={!!source} />
            {source && (
              <Badge appearance="ghost" size="sm">
                {SOURCE_LABELS[source] ?? source}
              </Badge>
            )}
            {/* target="_blank" hands the link to the default browser via setWindowOpenHandler. */}
            <a
              href={episode.url}
              target="_blank"
              rel="noreferrer"
              className="link link-hover text-xs opacity-60"
            >
              Open on nts.live
            </a>
          </div>
        </div>
      </header>

      {episode.description && (
        <p className="mt-8 max-w-prose text-sm whitespace-pre-line opacity-80">
          {episode.description}
        </p>
      )}

      <Tracklist episode={track} result={tracklist} />
    </div>
  )
}

function Tracklist({
  episode,
  result
}: {
  episode: EpisodeTrack
  result: Awaited<ReturnType<typeof window.api.shows.getTracklist>>
}) {
  const source = usePlayer((s) => s.source)
  const seek = usePlayer((s) => s.seek)
  // Timestamps can only jump within the episode that's already loaded in the player.
  const isPlaying = source?.kind === 'episode' && isSameTrack(source.track, episode)

  const hasTimes = result.ok && result.data.some((t) => t.offset !== null)
  const hasEstimates = result.ok && result.data.some((t) => t.offset !== null && t.estimated)

  return (
    <section className="mt-8 max-w-2xl">
      <h2 className="text-lg font-semibold">Tracklist</h2>
      {hasTimes && (
        <p className="text-xs opacity-60">
          Times are approximate.{hasEstimates && ' Those marked ~ are NTS’s best guess.'}
        </p>
      )}
      {!result.ok ? (
        <p className="mt-2 text-sm opacity-60">Couldn&apos;t load the tracklist: {result.error}</p>
      ) : result.data.length === 0 ? (
        <p className="mt-2 text-sm opacity-60">No tracklist for this episode.</p>
      ) : (
        <ol className="list mt-2 rounded-box bg-base-200">
          {result.data.map((t) => (
            <li key={t.id} className="list-row items-center py-2">
              <TrackTime track={t} onSeek={isPlaying ? seek : undefined} />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{t.title}</div>
                <div className="truncate text-xs opacity-60">{t.artist}</div>
              </div>
              <SpotifyLink track={t} />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function TrackTime({
  track,
  onSeek
}: {
  track: TracklistTrack
  onSeek?: (seconds: number) => void
}) {
  if (track.offset === null) return <span className="w-14" />
  const offset = track.offset
  const label = `${track.estimated ? '~' : ''}${formatClock(offset)}`
  const title = track.estimated ? 'Approximate time' : undefined

  if (!onSeek) {
    return (
      <span className="w-14 text-xs tabular-nums opacity-60" title={title}>
        {label}
      </span>
    )
  }
  return (
    <button
      type="button"
      className="link link-hover w-14 text-left text-xs tabular-nums opacity-80"
      onClick={() => onSeek(offset)}
      title={title ?? 'Jump to this track'}
    >
      {label}
    </button>
  )
}

function SpotifyLink({ track }: { track: TracklistTrack }) {
  const url = spotifySearchUrl(track)
  if (!url) return null
  const label = `Find ${track.title} on Spotify`

  return (
    // target="_blank" hands the link to the default browser via setWindowOpenHandler.
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="btn btn-ghost btn-sm btn-circle"
      aria-label={label}
      title={label}
    >
      <SpotifyIcon className="size-4" />
    </a>
  )
}

function EpisodeError({ error }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <div className="p-6">
      <div className="alert alert-error">
        <span>
          Couldn&apos;t load this episode: {error instanceof Error ? error.message : String(error)}
        </span>
        <Button size="sm" onClick={() => void router.invalidate()}>
          Retry
        </Button>
      </div>
    </div>
  )
}
