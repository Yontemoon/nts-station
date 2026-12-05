import { useState } from 'react'
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import {
  fetchEpisodes,
  fetchShow,
  type EpisodePage,
  type ShowEpisode
} from '@renderer/lib/nts-shows'

export const Route = createFileRoute('/_authed/shows/$showAlias')({
  loader: async ({ params, abortController }) => {
    const [show, firstPage] = await Promise.all([
      fetchShow(params.showAlias, abortController.signal),
      fetchEpisodes(params.showAlias, 0, abortController.signal)
    ])
    return { show, firstPage }
  },
  pendingComponent: PageSpinner,
  errorComponent: ShowError,
  component: ShowPage
})

const SOURCE_LABELS: Record<string, string> = {
  soundcloud: 'SoundCloud',
  mixcloud: 'Mixcloud'
}

function ShowPage() {
  const { show, firstPage } = Route.useLoaderData()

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
                <span key={g} className="badge badge-ghost badge-sm">
                  {g}
                </span>
              ))}
            </div>
          )}
          <a
            href={show.url}
            target="_blank"
            rel="noreferrer"
            className="link link-hover text-xs opacity-60"
          >
            Open on nts.live
          </a>
        </div>
      </header>

      {/* Keyed so navigating between shows drops the previous show's extra pages. */}
      <EpisodeList key={show.alias} showAlias={show.alias} firstPage={firstPage} />
    </div>
  )
}

function EpisodeList({ showAlias, firstPage }: { showAlias: string; firstPage: EpisodePage }) {
  const [episodes, setEpisodes] = useState(firstPage.episodes)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const hasMore = episodes.length < firstPage.total

  const loadMore = async (): Promise<void> => {
    setLoadingMore(true)
    setError(null)
    try {
      const page = await fetchEpisodes(showAlias, episodes.length)
      setEpisodes((prev) => [...prev, ...page.episodes])
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoadingMore(false)
    }
  }

  if (episodes.length === 0) return <p className="opacity-70">No episodes yet.</p>

  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">
        Episodes <span className="font-normal opacity-50">({firstPage.total})</span>
      </h2>

      <ul className="list rounded-box bg-base-200">
        {episodes.map((episode) => (
          <EpisodeRow key={episode.alias} episode={episode} />
        ))}
      </ul>

      {error && <div className="alert alert-error mt-4 text-sm">{error}</div>}

      {hasMore && (
        <div className="mt-4 flex justify-center">
          <button className="btn btn-sm" onClick={() => void loadMore()} disabled={loadingMore}>
            {loadingMore && <span className="loading loading-spinner loading-xs" />}
            Load more
          </button>
        </div>
      )}
    </section>
  )
}

// Opens in the default browser via setWindowOpenHandler until SoundCloud/Mixcloud
// playback is supported in-app.
function EpisodeRow({ episode }: { episode: ShowEpisode }) {
  const source = episode.audioSources[0]?.source

  return (
    <li>
      <a
        href={episode.url}
        target="_blank"
        rel="noreferrer"
        className="list-row items-center hover:bg-base-300"
        title={episode.description}
      >
        <div className="size-12 overflow-hidden rounded bg-base-300">
          {episode.artwork && (
            <img src={episode.artwork} alt="" loading="lazy" className="size-full object-cover" />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium">{episode.title}</p>
          <p className="truncate text-xs opacity-60">
            {formatBroadcastDate(episode.broadcast)}
            {episode.location && ` · ${episode.location}`}
            {episode.genres.length > 0 && ` · ${episode.genres.slice(0, 3).join(', ')}`}
          </p>
        </div>
        {source ? (
          <span className="badge badge-ghost badge-xs">{SOURCE_LABELS[source] ?? source}</span>
        ) : (
          <span />
        )}
      </a>
    </li>
  )
}

function formatBroadcastDate(date: Date): string {
  return date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
}

function ShowError({ error }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <div className="p-6">
      <div className="alert alert-error">
        <span>
          Couldn&apos;t load this show: {error instanceof Error ? error.message : String(error)}
        </span>
        <button className="btn btn-sm" onClick={() => void router.invalidate()}>
          Retry
        </button>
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
