import { useEffect, useRef, useState } from 'react'
import { useInfiniteQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import {
  episodesQueryOptions,
  formatBroadcastDate,
  showQueryOptions,
  SOURCE_LABELS,
  type ShowEpisode
} from '@renderer/lib/nts-shows'
import type { EpisodeTrack } from '@renderer/stores/player/player.types'
import { ensureLibraryLoaded, useLibrary } from '@renderer/stores/library/library'
import { EpisodeAction } from '@renderer/components/episode-action'
import { Button } from '@renderer/components/ui/button'
import { Loader } from '@renderer/components/ui/loader'
import { Badge } from '@renderer/components/ui/badge'

export const Route = createFileRoute('/_authed/shows/$showAlias/')({
  // 'static' accepts cached data of any age, so going back to a show never waits. If the data is
  // stale, the component's query refreshes it in the background.
  loader: async ({ params, context: { queryClient } }) => {
    await Promise.all([
      queryClient.query({ ...showQueryOptions(params.showAlias), staleTime: 'static' }),
      queryClient.infiniteQuery({ ...episodesQueryOptions(params.showAlias), staleTime: 'static' })
    ])
  },
  errorComponent: ShowError,
  component: ShowPage
})

function ShowPage() {
  const { showAlias } = Route.useParams()
  const { data: show } = useSuspenseQuery(showQueryOptions(showAlias))

  useEffect(() => {
    void ensureLibraryLoaded()
  }, [])

  return (
    <div className="p-6">
      <Link to="/favourites" className="btn btn-ghost btn-sm mb-4 -ml-2">
        ← Favourites
      </Link>

      <header className="mb-8 flex flex-col gap-6 sm:flex-row">
        {show.artwork && (
          <img
            src={show.artwork}
            alt=""
            className="size-40 shrink-0 rounded-box object-cover shadow"
          />
        )}
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">{show.name}</h1>
          {show.location && <p className="text-sm opacity-60">{show.location}</p>}
          {show.description && <p className="max-w-prose text-sm opacity-80">{show.description}</p>}
          {show.genres.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {show.genres.map((g) => (
                <Badge key={g} appearance="ghost" size="sm">
                  {g}
                </Badge>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <AutoDownloadToggle showAlias={show.alias} />
            <a
              href={show.url}
              target="_blank"
              rel="noreferrer"
              className="link link-hover text-xs opacity-60"
            >
              Open on nts.live
            </a>
          </div>
        </div>
      </header>

      <EpisodeList showAlias={showAlias} showName={show.name} />
    </div>
  )
}

function AutoDownloadToggle({ showAlias }: { showAlias: string }) {
  const subscribed = useLibrary((s) => s.subscriptions.has(showAlias))
  const loaded = useLibrary((s) => s.loaded)
  const setSubscribed = useLibrary((s) => s.setSubscribed)
  const [saving, setSaving] = useState(false)

  const onChange = async (next: boolean): Promise<void> => {
    setSaving(true)
    await setSubscribed(showAlias, next)
    setSaving(false)
  }

  return (
    <label
      className="flex cursor-pointer items-center gap-2 text-sm"
      title="The server checks every 30 minutes and saves each new episode to your library"
    >
      <input
        type="checkbox"
        className="toggle toggle-primary toggle-sm"
        checked={subscribed}
        disabled={!loaded || saving}
        onChange={(e) => void onChange(e.target.checked)}
      />
      Auto-download new episodes
    </label>
  )
}

type EpisodeListProps = { showAlias: string; showName: string }

function EpisodeList({ showAlias, showName }: EpisodeListProps) {
  const {
    data,
    error,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage
  } = useInfiniteQuery(episodesQueryOptions(showAlias))
  const episodes = data?.pages.flatMap((page) => page.episodes) ?? []
  const total = data?.pages[0].total ?? 0
  const sentinelRef = useRef<HTMLDivElement>(null)

  // Re-observing after each fetch makes the observer report again, so a page that
  // doesn't fill the screen keeps loading until it does. Stops on error so a failing
  // request isn't retried in a loop; the Retry button takes over.
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasNextPage || isFetching || isFetchNextPageError) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        // By default a second call cancels and restarts the request already in flight.
        if (entry.isIntersecting) void fetchNextPage({ cancelRefetch: false })
      },
      { rootMargin: '600px 0px' }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetching, isFetchNextPageError, fetchNextPage])

  if (episodes.length === 0) return <p className="opacity-70">No episodes yet.</p>

  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">
        Episodes <span className="font-normal opacity-50">({total})</span>
      </h2>

      <ul className="list rounded-box bg-base-200">
        {episodes.map((episode) => (
          <EpisodeRow
            key={episode.alias}
            episode={episode}
            showAlias={showAlias}
            showName={showName}
          />
        ))}
      </ul>

      {isFetchNextPageError && (
        <div className="alert alert-error mt-4 text-sm">
          <span>{error.message}</span>
          <Button size="sm" onClick={() => void fetchNextPage()} loading={isFetchingNextPage}>
            Retry
          </Button>
        </div>
      )}

      {hasNextPage && (
        <div ref={sentinelRef} className="mt-4 flex h-10 justify-center">
          {isFetchingNextPage && !isFetchNextPageError && <Loader />}
        </div>
      )}
    </section>
  )
}

type EpisodeRowProps = { episode: ShowEpisode; showAlias: string; showName: string }

function EpisodeRow({ episode, showAlias, showName }: EpisodeRowProps) {
  const source = episode.audioSources[0]?.source
  const date = formatBroadcastDate(episode.broadcast)
  const track: EpisodeTrack = {
    showAlias,
    episodeAlias: episode.alias,
    title: episode.title,
    subtitle: episode.title === showName ? date : `${showName} · ${date}`,
    artwork: episode.artwork
  }

  return (
    <li className="list-row items-center" title={episode.description}>
      {/* A bigger click target for the mouse only: the title beside it is the same link, so
          keyboard and screen reader users would otherwise meet it twice. */}
      <Link
        to="/shows/$showAlias/episode/$episodeAlias"
        params={{ showAlias, episodeAlias: episode.alias }}
        tabIndex={-1}
        aria-hidden="true"
        className="block size-12 overflow-hidden rounded bg-base-300"
      >
        {episode.artwork && (
          <img src={episode.artwork} alt="" loading="lazy" className="size-full object-cover" />
        )}
      </Link>
      <div className="min-w-0">
        <Link
          to="/shows/$showAlias/episode/$episodeAlias"
          params={{ showAlias, episodeAlias: episode.alias }}
          className="link link-hover block truncate font-medium"
        >
          {episode.title}
        </Link>
        <p className="truncate text-xs opacity-60">
          {date}
          {episode.location && ` · ${episode.location}`}
          {episode.genres.length > 0 && ` · ${episode.genres.slice(0, 3).join(', ')}`}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {source && (
          <Badge appearance="ghost" size="xs">
            {SOURCE_LABELS[source] ?? source}
          </Badge>
        )}
        <EpisodeAction track={track} downloadable={!!source} />
        {/* target="_blank" hands the link to the default browser via setWindowOpenHandler. */}
        <a
          href={episode.url}
          target="_blank"
          rel="noreferrer"
          className="btn btn-ghost btn-xs"
          title="Open on nts.live"
        >
          ↗
        </a>
      </div>
    </li>
  )
}

function ShowError({ error }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <div className="p-6">
      <div className="alert alert-error">
        <span>
          Couldn&apos;t load this show: {error instanceof Error ? error.message : String(error)}
        </span>
        <Button size="sm" onClick={() => void router.invalidate()}>
          Retry
        </Button>
      </div>
    </div>
  )
}
