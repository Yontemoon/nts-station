import { usePlayer } from '@renderer/stores/player'
import { useLive } from '@renderer/stores/live'
import { useWindow } from '@renderer/stores/window'
import type { ChannelId } from '@renderer/lib/nts'
import { ExpandIcon, PlayIcon, StopIcon } from './icons'

// The main process fixes the window at 380×96 (MINI_SIZE in main/window.ts),
// so this layout can't grow.
export function MiniPlayer() {
  const { channel, status, play, toggle } = usePlayer()
  const now = useLive((s) => (channel ? s.channels[channel]?.now : undefined))
  const setMode = useWindow((s) => s.setMode)
  const isActive = status === 'playing' || status === 'loading'

  return (
    <div className="flex h-screen items-center gap-3 overflow-hidden bg-base-200 p-3 select-none">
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
              className={`btn btn-xs ${channel === id && isActive ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => void play(id)}
            >
              NTS {id}
            </button>
          ))}
          {status === 'playing' && <span className="badge badge-error badge-xs">LIVE</span>}
          {status === 'error' && <span className="badge badge-warning badge-xs">Error</span>}
        </div>
        <div className="truncate text-sm font-semibold" title={now?.title}>
          {now?.title ?? 'Pick a channel'}
        </div>
      </div>

      <button
        className="btn btn-circle btn-primary btn-sm shrink-0"
        onClick={() => void toggle()}
        aria-label={isActive ? 'Stop' : 'Play'}
      >
        {status === 'loading' ? (
          <span className="loading loading-spinner loading-xs" />
        ) : isActive ? (
          <StopIcon className="size-4" />
        ) : (
          <PlayIcon className="size-4" />
        )}
      </button>

      <button
        className="btn btn-ghost btn-square btn-sm shrink-0"
        onClick={() => setMode('full')}
        aria-label="Expand to full player"
        title="Expand (⌘⇧M)"
      >
        <ExpandIcon className="size-4" />
      </button>
    </div>
  )
}
