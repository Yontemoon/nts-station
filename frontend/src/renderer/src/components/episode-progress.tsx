import { Progress } from '@renderer/components/ui/progress'
import { formatClock } from '@renderer/hooks/use-now-playing'
import { timeLeft } from '@renderer/lib/time-left'
import type { EpisodePosition } from '@renderer/stores/positions/positions.types'

type EpisodeProgressProps = {
  position: EpisodePosition
  /** For the screen reader label. */
  title: string
  className?: string
}

// Shared by In progress and Library so the two pages show listening progress the same way.
function EpisodeProgress({ position, title, className = '' }: EpisodeProgressProps) {
  const { seconds, duration } = position
  const classes = ['flex items-center gap-3 text-xs', className].filter(Boolean).join(' ')

  return (
    <div className={classes}>
      {duration && (
        <Progress
          variant="primary"
          className="h-1 max-w-64"
          value={seconds}
          max={duration}
          aria-label={`Progress through ${title}`}
        />
      )}
      <span className="shrink-0 tabular-nums opacity-60">
        {/* The duration is unknown if playback stopped before the audio loaded far enough. */}
        {duration ? timeLeft(seconds, duration) : `Stopped at ${formatClock(seconds)}`}
      </span>
    </div>
  )
}

export { EpisodeProgress }
