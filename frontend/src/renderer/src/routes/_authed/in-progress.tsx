import { useEffect, useMemo } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { EpisodeAction } from '@renderer/components/episode-action'
import { PageLoader } from '@renderer/components/page-loader'
import { Button } from '@renderer/components/ui/button'
import { List, ListRow } from '@renderer/components/ui/list'
import { useEpisodeMetadata } from '@renderer/hooks/use-episode-metadata'
import { formatClock } from '@renderer/hooks/use-now-playing'
import { parseEpisodeId } from '@renderer/lib/episode-id'
import { formatBroadcastDate } from '@renderer/lib/nts-shows'
import { timeLeft } from '@renderer/lib/time-left'
import { ensureLibraryLoaded, useLibrary } from '@renderer/stores/library/library'
import { isSameTrack, usePlayer } from '@renderer/stores/player/player'
import { mostRecentFirst, usePositions } from '@renderer/stores/positions/positions'
import type { EpisodePosition } from '@renderer/stores/positions/positions.types'

export const Route = createFileRoute('/_authed/in-progress')({
  component: InProgress
})

function InProgress() {
  const positions = usePositions((s) => s.positions)
  const loaded = useLibrary((s) => s.loaded)
  const error = useLibrary((s) => s.error)
  const entries = useMemo(() => mostRecentFirst(positions), [positions])

  // The play buttons need to know which episodes are saved; without it they'd offer a download.
  useEffect(() => void ensureLibraryLoaded(), [])

  return (
    <div className="p-6">
      <h1 className="mb-4 text-2xl font-bold">In progress</h1>

      {error && <div className="alert alert-warning mb-4 text-sm">{error}</div>}

      {entries.length === 0 ? (
        <p className="opacity-70">
          Nothing in progress. Episodes you start from your{' '}
          <Link to="/library" className="link">
            library
          </Link>{' '}
          show up here until you finish them.
        </p>
      ) : !loaded ? (
        <PageLoader />
      ) : (
        <List>
          {entries.map(([id, position]) => (
            <InProgressRow key={id} id={id} position={position} />
          ))}
        </List>
      )}
    </div>
  )
}

function InProgressRow({ id, position }: { id: string; position: EpisodePosition }) {
  const { showAlias, episodeAlias } = parseEpisodeId(id)
  const meta = useEpisodeMetadata(showAlias, episodeAlias)
  const clear = usePositions((s) => s.clear)
  const isCurrent = usePlayer(
    (s) => s.source?.kind === 'episode' && isSameTrack(s.source.track, { showAlias, episodeAlias })
  )

  const title = meta?.title ?? episodeAlias
  const date = meta ? formatBroadcastDate(meta.broadcast) : undefined
  const { seconds, duration } = position

  return (
    <ListRow className="items-center">
      <div className="size-12 overflow-hidden rounded bg-base-300">
        {meta?.artwork && <img src={meta.artwork} alt="" className="size-full object-cover" />}
      </div>
      <div className="min-w-0">
        {meta === undefined ? (
          <span className="skeleton inline-block h-4 w-40" />
        ) : (
          <Link
            to="/shows/$showAlias/episode/$episodeAlias"
            params={{ showAlias, episodeAlias }}
            className="link link-hover block truncate font-medium"
          >
            {title}
          </Link>
        )}
        <p className="truncate text-xs opacity-60">
          <Link to="/shows/$showAlias" params={{ showAlias }} className="link-hover">
            {showAlias}
          </Link>
          {date && ` · ${date}`}
        </p>
        <div className="mt-1 flex items-center gap-3 text-xs">
          {duration && (
            <progress
              className="progress h-1 max-w-64 progress-primary"
              value={seconds}
              max={duration}
              aria-label={`Progress through ${title}`}
            />
          )}
          <span className="shrink-0 tabular-nums opacity-60">
            {duration ? timeLeft(seconds, duration) : `Stopped at ${formatClock(seconds)}`}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <EpisodeAction
          downloadable={!!meta?.audioSources.length}
          track={{ showAlias, episodeAlias, title, subtitle: date, artwork: meta?.artwork }}
        />
        <Button
          variant="ghost"
          size="sm"
          shape="circle"
          onClick={() => clear(id)}
          // The player would save this episode's position again straight away.
          disabled={isCurrent}
          aria-label={`Remove ${title} from in progress`}
          title="Remove from this list"
        >
          <X className="size-4" />
        </Button>
      </div>
    </ListRow>
  )
}
