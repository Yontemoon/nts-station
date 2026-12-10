import type { HTMLAttributes } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them.
// DaisyUI's toast defaults to bottom-end, so those are the '' entries.
const HORIZONTAL = {
  start: 'toast-start',
  center: 'toast-center',
  end: ''
} as const

const VERTICAL = {
  top: 'toast-top',
  middle: 'toast-middle',
  bottom: ''
} as const

const VARIANTS = {
  default: '',
  info: 'alert-info',
  success: 'alert-success',
  warning: 'alert-warning',
  error: 'alert-error'
} as const

type ToastProps = HTMLAttributes<HTMLDivElement> & {
  horizontal?: keyof typeof HORIZONTAL
  vertical?: keyof typeof VERTICAL
}

// Only the fixed-position stack; showing, queueing and dismissing toasts is the caller's job.
function Toast({ horizontal = 'end', vertical = 'bottom', className = '', ...props }: ToastProps) {
  const classes = ['toast', HORIZONTAL[horizontal], VERTICAL[vertical], className]
    .filter(Boolean)
    .join(' ')
  return <div className={classes} {...props} />
}

type ToastMessageProps = HTMLAttributes<HTMLDivElement> & {
  variant?: keyof typeof VARIANTS
}

function ToastMessage({ variant = 'default', className = '', ...props }: ToastMessageProps) {
  const classes = ['alert', VARIANTS[variant], className].filter(Boolean).join(' ')
  return <div className={classes} {...props} />
}

export { Toast, ToastMessage }
