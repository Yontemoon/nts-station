import { useCallback, useEffect, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useAuth } from '@renderer/stores/auth'
import { usePlayer } from '@renderer/stores/player'
import { PauseIcon, PlayIcon } from '@renderer/components/icons'
import type { FavouriteShow } from '../../../../preload/index.d'

export const Route = createFileRoute('/_authed/favourites')({
  component: Favourites
})

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; shows: FavouriteShow[] }

// The _authed layout guarantees a session; if it expires mid-request,
// handleSignedOut() flips the store and the router sends us to /signin.
function Favourites() {
  const handleSignedOut = useAuth((s) => s.handleSignedOut)
  const [state, setState] = useState<LoadState>({ kind: 'loading' })

  const load = useCallback(async () => {
    setState({ kind: 'loading' })
    const res = await window.api.shows.getFavourites()
    if (res.ok) setState({ kind: 'ready', shows: res.data })
    else if (res.signedOut) handleSignedOut()
    else setState({ kind: 'error', message: res.error })
  }, [handleSignedOut])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your favourites</h1>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => void load()}
          disabled={state.kind === 'loading'}
        >
          Refresh
        </button>
      </div>

      {state.kind === 'loading' && <PageSpinner />}

      {state.kind === 'error' && (
        <div className="alert alert-error">
          <span>Couldn&apos;t load favourites: {state.message}</span>
          <button className="btn btn-sm" onClick={() => void load()}>
            Retry
          </button>
        </div>
      )}

      {state.kind === 'ready' && state.shows.length === 0 && (
        <p className="opacity-70">
          No favourites yet. Follow shows on nts.live or in the NTS app and they&apos;ll show up
          here.
        </p>
      )}

      {state.kind === 'ready' && state.shows.length > 0 && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {state.shows.map((show) => (
            <ShowCard key={show.alias} show={show} />
          ))}
        </div>
      )}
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
  const source = episode?.audioSources[0]
  const isCurrent = usePlayer(
    (s) => !!episode && s.source?.kind === 'episode' && s.source.track.pageUrl === episode.url
  )
  const isActive = usePlayer((s) => isCurrent && (s.status === 'playing' || s.status === 'loading'))

  const onPlay = (): void => {
    if (!episode || !source) return
    const player = usePlayer.getState()
    if (isCurrent) {
      void player.toggle()
      return
    }
    void player.playEpisode({
      pageUrl: episode.url,
      audioUrl: source.url,
      title: episode.title,
      subtitle: `${show.name} · ${formatBroadcastDate(episode.broadcastDate)}`,
      artwork: episode.artwork ?? show.artwork
    })
  }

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

      <div className="mt-auto p-3">
        {episode ? (
          <button
            className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-base-100 disabled:cursor-not-allowed disabled:opacity-50 ${
              isCurrent ? 'bg-primary/20' : 'bg-base-300'
            }`}
            onClick={onPlay}
            disabled={!source}
            title={episode.title}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {isActive ? <PauseIcon className="size-3.5" /> : <PlayIcon className="size-3.5" />}
              <span className="truncate">
                <span className="opacity-60">Latest · </span>
                {formatBroadcastDate(episode.broadcastDate)}
              </span>
            </span>
            {source && (
              <span className="badge badge-ghost badge-xs shrink-0">
                {SOURCE_LABELS[source.source] ?? source.source}
              </span>
            )}
          </button>
        ) : (
          <p className="text-xs opacity-40">No episodes yet</p>
        )}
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
