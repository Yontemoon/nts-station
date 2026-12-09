import { useEffect } from 'react'
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import {
  fetchEpisode,
  fetchShow,
  formatBroadcastDate,
  SOURCE_LABELS
} from '@renderer/lib/nts-shows'
import type { EpisodeTrack } from '@renderer/stores/player'
import { ensureLibraryLoaded } from '@renderer/stores/library'
import { EpisodeAction } from '@renderer/components/episode-action'
import { Button } from '@renderer/components/ui/button'

export const Route = createFileRoute('/_authed/shows/$showAlias/episode/$episodeAlias')({
  loader: async ({ params, abortController }) => {
    // The episode payload has no show name, which the back link and player subtitle need.
    const [show, episode] = await Promise.all([
      fetchShow(params.showAlias, abortController.signal),
      fetchEpisode(params.showAlias, params.episodeAlias, abortController.signal)
    ])
    return { show, episode }
  },
  pendingComponent: PageSpinner,
  errorComponent: EpisodeError,
  component: EpisodePage
})

function EpisodePage() {
  const { show, episode } = Route.useLoaderData()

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
                <span key={g} className="badge badge-ghost badge-sm">
                  {g}
                </span>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <EpisodeAction track={track} downloadable={!!source} />
            {source && (
              <span className="badge badge-ghost badge-sm">{SOURCE_LABELS[source] ?? source}</span>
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
    </div>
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

function PageSpinner() {
  return (
    <div className="flex justify-center p-10">
      <span className="loading loading-spinner loading-lg" />
    </div>
  )
}
