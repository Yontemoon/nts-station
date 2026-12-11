import { Link } from '@tanstack/react-router'
import { usePlayer } from '@renderer/stores/player/player'
import type { PlayerStatus } from '@renderer/stores/player/player.types'
import { useWindow } from '@renderer/stores/window/window'
import { formatClock, useNowPlaying } from '@renderer/hooks/use-now-playing'
import {
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Volume2,
  VolumeX
} from 'lucide-react'
import { Button } from '@renderer/components/ui/button'
import { Range } from '@renderer/components/ui/range'

function PlayerBar() {
  const { status, error, volume, muted, toggle, setVolume, toggleMute } = usePlayer()
  const now = useNowPlaying()
  const { isFullScreen, toggleMini, toggleFullScreen } = useWindow()
  const silent = muted || volume === 0

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex h-20 items-center gap-4 border-t border-base-300 bg-base-200 px-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {now?.artwork ? (
          <img src={now.artwork} alt="" className="size-12 rounded object-cover" />
        ) : (
          <div className="size-12 rounded bg-base-300" />
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {now?.channel && (
              <span className="badge badge-neutral badge-sm">NTS {now.channel}</span>
            )}
            {now?.isLive && status === 'playing' && (
              <span className="badge badge-error badge-sm">LIVE</span>
            )}
            {status === 'error' && (
              <span className="badge badge-warning badge-sm" title={error ?? undefined}>
                {error ?? 'Stream error'}
              </span>
            )}
          </div>
          <div className="truncate font-semibold">
            {now?.episode ? (
              <Link
                to="/shows/$showAlias"
                params={{ showAlias: now.episode.showAlias }}
                className="link-hover"
                title="Go to show"
              >
                {now.title}
              </Link>
            ) : (
              (now?.title ?? 'Pick a channel')
            )}
          </div>
          {now?.subtitle && (
            <div className="truncate text-xs opacity-60">
              {now.episode ? (
                <Link
                  to="/shows/$showAlias/episode/$episodeAlias"
                  params={now.episode}
                  className="link-hover"
                  title="Go to episode"
                >
                  {now.subtitle}
                </Link>
              ) : (
                now.subtitle
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex w-full max-w-md flex-col items-center gap-1">
        <div className="flex items-center gap-2">
          {now && !now.isLive && <SkipButton seconds={-SKIP_SECONDS} />}
          <Button
            variant="primary"
            shape="circle"
            onClick={() => void toggle()}
            aria-label={actionLabel(status, now?.isLive ?? true)}
          >
            <ToggleIcon status={status} isLive={now?.isLive ?? true} />
          </Button>
          {now && !now.isLive && <SkipButton seconds={SKIP_SECONDS} />}
        </div>
        {now && !now.isLive && <SeekBar />}
      </div>

      <div className="flex flex-1 items-center justify-end gap-2">
        <Button
          variant="ghost"
          size="sm"
          shape="square"
          onClick={toggleMute}
          aria-label={silent ? 'Unmute' : 'Mute'}
          title={silent ? 'Unmute' : 'Mute'}
        >
          {silent ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </Button>
        <Range
          size="xs"
          min={0}
          max={1}
          step={0.01}
          value={muted ? 0 : volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="w-28"
          aria-label="Volume"
        />
        <Button
          variant="ghost"
          size="sm"
          shape="square"
          onClick={toggleMini}
          aria-label="Mini player"
          title="Mini player (⌘⇧M)"
        >
          <PictureInPicture2 className="size-5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          shape="square"
          onClick={(e) => {
            // After a mouse click the button keeps focus, so the next key press would draw a
            // focus ring on it. `detail` is 0 for keyboard clicks, which should keep their focus.
            if (e.detail > 0) e.currentTarget.blur()
            toggleFullScreen()
          }}
          aria-label={isFullScreen ? 'Exit full screen' : 'Full screen'}
          title="Full screen (⌘⇧F)"
        >
          {isFullScreen ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
        </Button>
      </div>
    </div>
  )
}

const SKIP_SECONDS = 30

function SkipButton({ seconds }: { seconds: number }) {
  const duration = usePlayer((s) => s.duration)
  const seekBy = usePlayer((s) => s.seekBy)
  const label = `${seconds < 0 ? 'Back' : 'Forward'} ${Math.abs(seconds)} seconds`
  const Icon = seconds < 0 ? RotateCcw : RotateCw

  return (
    <Button
      variant="ghost"
      size="sm"
      shape="circle"
      onClick={() => seekBy(seconds)}
      disabled={!duration}
      aria-label={label}
      title={label}
      className="relative"
    >
      <Icon className="size-6" />
      <span className="absolute text-[0.55rem] font-semibold">{Math.abs(seconds)}</span>
    </Button>
  )
}

// Its own component so timeupdate ticks only re-render the bar, not the whole player.
function SeekBar() {
  const currentTime = usePlayer((s) => s.currentTime)
  const duration = usePlayer((s) => s.duration)
  const seek = usePlayer((s) => s.seek)

  return (
    <div className="flex w-full items-center gap-2 text-xs tabular-nums opacity-80">
      <span className="w-14 text-right">{formatClock(currentTime)}</span>
      <Range
        size="xs"
        min={0}
        max={duration ?? 0}
        step={1}
        value={Math.min(currentTime, duration ?? 0)}
        disabled={!duration}
        onChange={(e) => seek(Number(e.target.value))}
        className="flex-1"
        aria-label="Seek"
      />
      <span className="w-14">{duration ? formatClock(duration) : '--:--'}</span>
    </div>
  )
}

function actionLabel(status: PlayerStatus, isLive: boolean): string {
  if (status !== 'playing' && status !== 'loading') return 'Play'
  return isLive ? 'Stop' : 'Pause'
}

function ToggleIcon({
  status,
  isLive,
  className = 'size-5'
}: {
  status: PlayerStatus
  isLive: boolean
  className?: string
}) {
  if (status === 'loading') return <span className="loading loading-spinner loading-sm" />
  // Filled to keep the solid transport-control look the custom icons had.
  if (status !== 'playing') return <Play className={className} fill="currentColor" />
  return isLive ? (
    <Square className={className} fill="currentColor" />
  ) : (
    <Pause className={className} fill="currentColor" />
  )
}

export { PlayerBar, actionLabel, ToggleIcon }
