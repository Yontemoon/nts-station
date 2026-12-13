import { formatClock } from '@renderer/hooks/use-now-playing'
import { Countdown } from '@renderer/components/ui/countdown'

type RollingClockProps = {
  seconds: number
  className?: string
}

// Same format as formatClock (m:ss, or h:mm:ss past an hour), with each part rolling to its
// new value.
function RollingClock({ seconds, className = '' }: RollingClockProps) {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const classes = ['flex leading-none', className].filter(Boolean).join(' ')

  return (
    <span role="timer" aria-label={formatClock(s)} className={classes}>
      {h > 0 && (
        <>
          <Countdown value={h} aria-hidden="true" />:
        </>
      )}
      <Countdown value={m} digits={h > 0 ? 2 : 1} aria-hidden="true" />:
      <Countdown value={s % 60} digits={2} aria-hidden="true" />
    </span>
  )
}

export { RollingClock }
