import { createFileRoute } from '@tanstack/react-router'
import { useLive } from '@renderer/stores/live'
import { usePlayer } from '@renderer/stores/player'
import { formatTimeRange, type ChannelId } from '@renderer/lib/nts'

export const Route = createFileRoute('/_authed/')({
  component: Index
})

const CHANNELS: ChannelId[] = ['1', '2']

function Index() {
  const error = useLive((s) => s.error)

  return (
    <div className="p-6">
      <h1 className="mb-4 text-2xl font-bold">Live now</h1>
      {error && (
        <div className="alert alert-warning mb-4">Couldn&apos;t load schedule: {error}</div>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        {CHANNELS.map((id) => (
          <ChannelCard key={id} id={id} />
        ))}
      </div>
    </div>
  )
}

function ChannelCard({ id }: { id: ChannelId }) {
  const live = useLive((s) => s.channels[id])
  const isCurrent = usePlayer(
    (s) =>
      s.source?.kind === 'live' &&
      s.source.channel === id &&
      (s.status === 'playing' || s.status === 'loading')
  )
  const play = usePlayer((s) => s.play)
  const stop = usePlayer((s) => s.stop)

  return (
    <div className={`card bg-base-200 shadow ${isCurrent ? 'ring-2 ring-primary' : ''}`}>
      <figure className="aspect-square bg-base-300">
        {live?.now.artwork && (
          <img src={live.now.artwork} alt="" className="size-full object-cover" />
        )}
      </figure>
      <div className="card-body">
        <div className="flex items-center gap-2">
          <span className="badge badge-neutral">NTS {id}</span>
          {live && (
            <span className="text-sm opacity-60">
              {formatTimeRange(live.now.start, live.now.end)}
            </span>
          )}
        </div>
        {live ? (
          <>
            <h2 className="card-title">{live.now.title}</h2>
            {live.now.location && <p className="text-sm opacity-70">{live.now.location}</p>}
            {live.now.genres.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {live.now.genres.slice(0, 4).map((g) => (
                  <span key={g} className="badge badge-outline badge-sm">
                    {g}
                  </span>
                ))}
              </div>
            )}
            {live.next && (
              <p className="text-xs opacity-50">
                Up next: {live.next.title} ({formatTimeRange(live.next.start, live.next.end)})
              </p>
            )}
          </>
        ) : (
          <div className="skeleton h-6 w-3/4" />
        )}
        <div className="card-actions justify-end">
          <button
            className={`btn ${isCurrent ? 'btn-outline' : 'btn-primary'}`}
            onClick={() => (isCurrent ? stop() : void play(id))}
          >
            {isCurrent ? 'Stop' : `Listen to NTS ${id}`}
          </button>
        </div>
      </div>
    </div>
  )
}
