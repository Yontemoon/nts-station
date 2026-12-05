import { usePlayer } from '@renderer/stores/player'
import { useWindow } from '@renderer/stores/window'
import { useNowPlaying } from '@renderer/hooks/use-now-playing'
import type { ChannelId } from '@renderer/lib/nts'
import { ExpandIcon } from './icons'
import { actionLabel, ToggleIcon } from './player-bar'

// The main process fixes the window at 380×96 (MINI_SIZE in main/window.ts),
// so this layout can't grow.
export function MiniPlayer() {
  const { status, play, toggle } = usePlayer()
  const now = useNowPlaying()
  const setMode = useWindow((s) => s.setMode)
  const isActive = status === 'playing' || status === 'loading'
  const isLive = now?.isLive ?? true

  return (
    <div className="relative flex h-screen items-center gap-3 overflow-hidden bg-base-200 p-3 select-none">
      {now?.artwork ? (
        <img src={now.artwork} alt="" className="size-[72px] shrink-0 rounded object-cover" />
      ) : (
        <div className="size-[72px] shrink-0 rounded bg-base-300" />
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-1">
          {(['1', '2'] as ChannelId[]).map((id) => (
            <button
              key={id}
              className={`btn btn-xs ${now?.channel === id && isActive ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => void play(id)}
            >
              NTS {id}
            </button>
          ))}
          {isLive && status === 'playing' && (
            <span className="badge badge-error badge-xs">LIVE</span>
          )}
          {status === 'error' && <span className="badge badge-warning badge-xs">Error</span>}
        </div>
        <div className="truncate text-sm font-semibold" title={now?.title}>
          {now?.title ?? 'Pick a channel'}
        </div>
      </div>

      <button
        className="btn btn-circle btn-primary btn-sm shrink-0"
        onClick={() => void toggle()}
        aria-label={actionLabel(status, isLive)}
      >
        <ToggleIcon status={status} isLive={isLive} className="size-4" />
      </button>

      <button
        className="btn btn-ghost btn-square btn-sm shrink-0"
        onClick={() => setMode('full')}
        aria-label="Expand to full player"
        title="Expand (⌘⇧M)"
      >
        <ExpandIcon className="size-4" />
      </button>

      {!isLive && <MiniProgress />}
    </div>
  )
}

function MiniProgress() {
  const currentTime = usePlayer((s) => s.currentTime)
  const duration = usePlayer((s) => s.duration)
  const pct = duration ? Math.min(100, (currentTime / duration) * 100) : 0

  return (
    <div className="absolute inset-x-0 bottom-0 h-0.5 bg-base-300">
      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
    </div>
  )
}
