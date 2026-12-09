import {
  createFileRoute,
  Link,
  redirect,
  useRouter,
  useRouterState,
  type ErrorComponentProps
} from '@tanstack/react-router'
import { useAuth } from '@renderer/stores/auth'
import { ensureLibraryLoaded, useLibrary } from '@renderer/stores/library'
import { EpisodeAction } from '@renderer/components/episode-action'
import type { FavouriteShow } from '../../../../preload/index.d'
import { Button } from '@renderer/components/ui/button'

export const Route = createFileRoute('/_authed/favourites')({
  loader: async ({ location }) => {
    // Not awaited: the cards render without it and only the toggles wait on it.
    void ensureLibraryLoaded()

    const res = await window.api.shows.getFavourites()
    if (res.ok) return { shows: res.data }
    // The _authed guard ran before this request, so the session expired mid-flight.
    if (res.signedOut) {
      useAuth.getState().handleSignedOut()
      throw redirect({ to: '/signin', search: { redirect: location.href } })
    }
    throw new Error(res.error)
  },
  pendingComponent: PageSpinner,
  errorComponent: FavouritesError,
  component: Favourites
})

function Favourites() {
  const { shows } = Route.useLoaderData()
  const router = useRouter()
  const isLoading = useRouterState({ select: (s) => s.isLoading })

  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your favourites</h1>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void router.invalidate()}
          loading={isLoading}
        >
          Refresh
        </Button>
      </div>

      {shows.length === 0 ? (
        <p className="opacity-70">
          No favourites yet. Follow shows on nts.live or in the NTS app and they&apos;ll show up
          here.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {shows.map((show) => (
            <ShowCard key={show.alias} show={show} />
          ))}
        </div>
      )}
    </div>
  )
}

function FavouritesError({ error }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <div className="p-6">
      <div className="alert alert-error">
        <span>
          Couldn&apos;t load favourites: {error instanceof Error ? error.message : String(error)}
        </span>
        <Button size="sm" onClick={() => void router.invalidate()}>
          Retry
        </Button>
      </div>
    </div>
  )
}

const SOURCE_LABELS: Record<string, string> = {
  soundcloud: 'SoundCloud',
  mixcloud: 'Mixcloud'
}

function formatBroadcastDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
}

function ShowCard({ show }: { show: FavouriteShow }) {
  const episode = show.latestEpisode
  const source = episode?.audioSources[0]?.source
  const subscribed = useLibrary((s) => s.subscriptions.has(show.alias))
  const libraryLoaded = useLibrary((s) => s.loaded)
  const setSubscribed = useLibrary((s) => s.setSubscribed)

  return (
    <div className="card bg-base-200 shadow">
      <Link to="/shows/$showAlias" params={{ showAlias: show.alias }} className="group">
        <figure className="aspect-square bg-base-300">
          {show.artwork && (
            <img
              src={show.artwork}
              alt=""
              loading="lazy"
              className="size-full object-cover transition group-hover:opacity-80"
            />
          )}
        </figure>
        <div className="flex flex-col gap-1 px-3 pt-3">
          <h2 className="line-clamp-2 font-semibold group-hover:underline">{show.name}</h2>
          {show.location && <p className="text-xs opacity-60">{show.location}</p>}
          {show.description && (
            <p className="line-clamp-2 text-xs opacity-50" title={show.description}>
              {show.description}
            </p>
          )}
        </div>
      </Link>

      <div className="mt-auto flex flex-col gap-2 p-3">
        {episode ? (
          <div className="flex items-center justify-between gap-2 rounded bg-base-300 py-1 pr-1 pl-2 text-xs">
            <span className="truncate" title={episode.title}>
              <span className="opacity-60">Latest · </span>
              {formatBroadcastDate(episode.broadcastDate)}
              {source && (
                <span className="badge badge-ghost badge-xs ml-1">
                  {SOURCE_LABELS[source] ?? source}
                </span>
              )}
            </span>
            <EpisodeAction
              size="xs"
              downloadable={!!source}
              track={{
                showAlias: show.alias,
                episodeAlias: episode.alias,
                title: episode.title,
                subtitle: `${show.name} · ${formatBroadcastDate(episode.broadcastDate)}`,
                artwork: episode.artwork ?? show.artwork
              }}
            />
          </div>
        ) : (
          <p className="text-xs opacity-40">No episodes yet</p>
        )}
        <label className="flex cursor-pointer items-center gap-2 text-xs opacity-80">
          <input
            type="checkbox"
            className="toggle toggle-primary toggle-xs"
            checked={subscribed}
            disabled={!libraryLoaded}
            onChange={(e) => void setSubscribed(show.alias, e.target.checked)}
          />
          Auto-download
        </label>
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
