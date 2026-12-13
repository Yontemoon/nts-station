import type { ProgressHTMLAttributes } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them.
const VARIANTS = {
  default: '',
  neutral: 'progress-neutral',
  primary: 'progress-primary',
  secondary: 'progress-secondary',
  accent: 'progress-accent',
  info: 'progress-info',
  success: 'progress-success',
  warning: 'progress-warning',
  error: 'progress-error'
} as const

// DaisyUI has no size classes for progress; set height and width with className (e.g. h-1 w-32).
// Leave out `value` for the animated "in progress, amount unknown" bar.
type ProgressProps = ProgressHTMLAttributes<HTMLProgressElement> & {
  variant?: keyof typeof VARIANTS
}

function Progress({ variant = 'default', className = '', ...props }: ProgressProps) {
  const classes = ['progress', VARIANTS[variant], className].filter(Boolean).join(' ')

  return <progress className={classes} {...props} />
}

export { Progress }
