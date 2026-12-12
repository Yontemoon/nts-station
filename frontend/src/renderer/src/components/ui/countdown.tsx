import type { CSSProperties, HTMLAttributes } from 'react'

type CountdownProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  value: number
  /** Minimum digits shown, padding with leading zeros: 2 shows 5 as "05". */
  digits?: 1 | 2 | 3
}

// DaisyUI draws the digits with CSS from --value, and can only draw whole numbers from 0 to 999.
// Clamping here keeps the accessible label the same as the number on screen.
function clamp(value: number): number {
  return Math.min(999, Math.max(0, Math.round(value)))
}

/**
 * One number from 0 to 999 that rolls to each new value. Size it with text classes. For a clock,
 * put several side by side in a `flex leading-none` wrapper, or the separators sit too low.
 */
function Countdown({ value, digits = 1, className = '', ...props }: CountdownProps) {
  const shown = clamp(value)
  const classes = ['countdown', className].filter(Boolean).join(' ')
  const style = { '--value': shown, '--digits': digits } as CSSProperties

  return (
    // The visible digits are a pseudo-element listing 00–99, which a screen reader would read
    // out in full, so the number is given as a label instead. Pass aria-live to announce
    // changes; it's off by default because a ticking timer would interrupt every second.
    <span
      role="timer"
      aria-label={String(shown).padStart(digits, '0')}
      className={classes}
      {...props}
    >
      <span style={style} aria-hidden="true" />
    </span>
  )
}

export { Countdown }
