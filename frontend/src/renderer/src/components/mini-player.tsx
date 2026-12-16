import { useEffect, useReducer } from 'react'
import { usePlayer } from '@renderer/stores/player/player'
import { useWindow } from '@renderer/stores/window/window'
import { useNowPlaying } from '@renderer/hooks/use-now-playing'
import type { ChannelId } from '@renderer/lib/nts'
import { Maximize2 } from 'lucide-react'
import { actionLabel, ToggleIcon } from './player-bar'
import { MuteButton, VolumeSlider } from './volume'
import { CLOSED_VOLUME_OVERLAY, CLOSE_DELAY_MS, reduceVolumeOverlay } from './mini-volume-open'
import { Button } from '@renderer/components/ui/button'
import { Badge } from '@renderer/components/ui/badge'

// The main process fixes the window at 380×96 (MINI_SIZE in main/window.ts),
// so this layout can't grow.
function MiniPlayer() {
  const { status, play, toggle } = usePlayer()
  const now = useNowPlaying()
  const setMode = useWindow((s) => s.setMode)
  const isActive = status === 'playing' || status === 'loading'
  const isLive = now?.isLive ?? true

  return (
    // With no title bar, the whole mini window is the drag handle; its buttons opt out to stay clickable.
    <div className="app-drag relative flex h-screen items-center gap-3 overflow-hidden bg-base-200 p-3 select-none [&_button]:app-no-drag">
      {now?.artwork ? (
        <img src={now.artwork} alt="" className="size-[72px] shrink-0 rounded object-cover" />
      ) : (
        <div className="size-[72px] shrink-0 rounded bg-base-300" />
      )}

      <div className="relative flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-1">
          {(['1', '2'] as ChannelId[]).map((id) => (
            <Button
              key={id}
              size="xs"
              variant={now?.channel === id && isActive ? 'primary' : 'ghost'}
              onClick={() => void play(id)}
            >
              NTS {id}
            </Button>
          ))}
          {isLive && status === 'playing' && (
            <Badge variant="error" size="xs">
              LIVE
            </Badge>
          )}
          {status === 'error' && (
            <Badge variant="warning" size="xs">
              Error
            </Badge>
          )}
          <MiniVolume />
        </div>
        <div className="truncate text-sm font-semibold" title={now?.title}>
          {now?.title ?? 'Pick a channel'}
        </div>
      </div>

      <Button
        variant="primary"
        size="sm"
        shape="circle"
        className="shrink-0"
        onClick={() => void toggle()}
        aria-label={actionLabel(status, isLive)}
      >
        <ToggleIcon status={status} isLive={isLive} className="size-4" />
      </Button>

      <Button
        variant="ghost"
        size="sm"
        shape="square"
        className="shrink-0"
        onClick={() => setMode('full')}
        aria-label="Expand to full player"
        title="Expand (⌘⇧M)"
      >
        <Maximize2 className="size-4" />
      </Button>

      {!isLive && <MiniProgress />}
    </div>
  )
}

// The row has no room for a slider, so it covers the title while the pointer is on the mute button
// or the slider. It sits flush under the button so moving between them doesn't close it, and it
// closes on a short delay rather than the instant the pointer leaves (#45): on macOS the window is
// a drag region, so the pointer drifting a pixel off the thin slider used to make it vanish.
function MiniVolume() {
  const [overlay, dispatch] = useReducer(reduceVolumeOverlay, CLOSED_VOLUME_OVERLAY)

  // The reducer only says "this should close"; the timer here is what actually closes it, and a
  // return to the button or slider clears it before it fires.
  useEffect(() => {
    if (!overlay.closing) return
    const id = window.setTimeout(() => dispatch('timeout'), CLOSE_DELAY_MS)
    return () => window.clearTimeout(id)
  }, [overlay.closing])

  return (
    <div
      className="ml-auto flex"
      onPointerEnter={() => dispatch('enter')}
      onPointerLeave={(e) => {
        // A clicked control keeps focus, and the next key press would bring the slider back.
        const focused = document.activeElement
        if (focused instanceof HTMLElement && e.currentTarget.contains(focused)) focused.blur()
        dispatch('leave')
      }}
      onFocus={() => dispatch('focus')}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) dispatch('blur')
      }}
    >
      <MuteButton size="xs" />
      {overlay.open && (
        // Taller than the visible slider and a little wider, so a few pixels of drift stay
        // inside. It starts below the channel buttons so it can't cover them.
        <div
          className="app-no-drag absolute inset-x-0 top-4 bottom-0 z-10 flex items-center bg-base-200"
          onPointerDown={() => dispatch('press')}
          onPointerUp={() => dispatch('release')}
          onPointerCancel={() => dispatch('release')}
        >
          <VolumeSlider className="w-full" />
        </div>
      )}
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

export { MiniPlayer }
