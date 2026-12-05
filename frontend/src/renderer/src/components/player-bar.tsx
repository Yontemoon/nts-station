import { usePlayer } from '@renderer/stores/player'
import { useLive } from '@renderer/stores/live'
import { useWindow } from '@renderer/stores/window'
import { formatTimeRange } from '@renderer/lib/nts'
import { ExitFullScreenIcon, FullScreenIcon, MiniIcon, PlayIcon, StopIcon } from './icons'

/** Persistent bottom bar. Mounted once in the root layout. */
export function PlayerBar() {
  const { channel, status, volume, muted, toggle, setVolume, toggleMute } = usePlayer()
  const live = useLive((s) => (channel ? s.channels[channel] : undefined))
  const now = live?.now
  const { isFullScreen, toggleMini, toggleFullScreen } = useWindow()

  const isActive = status === 'playing' || status === 'loading'

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex h-20 items-center gap-4 border-t border-base-300 bg-base-200 px-4">
      {/* Now playing */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {now?.artwork ? (
          <img src={now.artwork} alt="" className="size-12 rounded object-cover" />
        ) : (
          <div className="size-12 rounded bg-base-300" />
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {channel && <span className="badge badge-neutral badge-sm">NTS {channel}</span>}
            {status === 'playing' && <span className="badge badge-error badge-sm">LIVE</span>}
            {status === 'error' && <span className="badge badge-warning badge-sm">Stream error</span>}
          </div>
          <div className="truncate font-semibold">{now?.title ?? 'Pick a channel'}</div>
          {now && (
            <div className="truncate text-xs opacity-60">
              {formatTimeRange(now.start, now.end)}
              {now.location && ` · ${now.location}`}
            </div>
          )}
        </div>
      </div>

      {/* Play / stop */}
      <button
        className="btn btn-circle btn-primary"
        onClick={() => void toggle()}
        aria-label={isActive ? 'Stop' : 'Play'}
      >
        {status === 'loading' ? (
          <span className="loading loading-spinner loading-sm" />
        ) : isActive ? (
          <StopIcon />
        ) : (
          <PlayIcon />
        )}
      </button>

      {/* Volume */}
      <div className="flex flex-1 items-center justify-end gap-2">
        <button className="btn btn-ghost btn-sm" onClick={toggleMute} aria-label="Mute">
          {muted || volume === 0 ? 'Unmute' : 'Mute'}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={muted ? 0 : volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="range range-xs w-28"
          aria-label="Volume"
        />
        <button
          className="btn btn-ghost btn-square btn-sm"
          onClick={toggleMini}
          aria-label="Mini player"
          title="Mini player (⌘⇧M)"
        >
          <MiniIcon />
        </button>
        <button
          className="btn btn-ghost btn-square btn-sm"
          onClick={toggleFullScreen}
          aria-label={isFullScreen ? 'Exit full screen' : 'Full screen'}
          title="Full screen (⌘⇧F)"
        >
          {isFullScreen ? <ExitFullScreenIcon /> : <FullScreenIcon />}
        </button>
      </div>
    </div>
  )
}
