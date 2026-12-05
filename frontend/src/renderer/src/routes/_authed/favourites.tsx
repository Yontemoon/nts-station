import { useCallback, useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useAuth } from '@renderer/stores/auth'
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

function ShowCard({ show }: { show: FavouriteShow }) {
  const body = (
    <>
      <figure className="aspect-square bg-base-300">
        {show.artwork && <img src={show.artwork} alt="" className="size-full object-cover" />}
      </figure>
      <div className="card-body gap-1 p-3">
        <h2 className="line-clamp-2 font-semibold">{show.name}</h2>
        {show.location && <p className="text-xs opacity-60">{show.location}</p>}
        {show.genres.length > 0 && (
          <p className="truncate text-xs opacity-50">{show.genres.slice(0, 3).join(' · ')}</p>
        )}
      </div>
    </>
  )

  // Episodes play from Mixcloud/SoundCloud, so for now link out to the show page.
  // setWindowOpenHandler in the main process opens this in the default browser.
  return show.url ? (
    <a
      href={show.url}
      target="_blank"
      rel="noreferrer"
      className="card bg-base-200 shadow transition hover:ring-2 hover:ring-primary"
    >
      {body}
    </a>
  ) : (
    <div className="card bg-base-200 shadow">{body}</div>
  )
}

function PageSpinner() {
  return (
    <div className="flex justify-center p-10">
      <span className="loading loading-spinner loading-lg" />
    </div>
  )
}
