import type { HTMLAttributes } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them.
const VARIANTS = {
  default: '',
  neutral: 'badge-neutral',
  primary: 'badge-primary',
  secondary: 'badge-secondary',
  accent: 'badge-accent',
  info: 'badge-info',
  success: 'badge-success',
  warning: 'badge-warning',
  error: 'badge-error'
} as const

// Separate from the colour, because DaisyUI combines them (an outlined error badge, etc.).
const APPEARANCES = {
  default: '',
  outline: 'badge-outline',
  dash: 'badge-dash',
  soft: 'badge-soft',
  ghost: 'badge-ghost'
} as const

const SIZES = {
  xs: 'badge-xs',
  sm: 'badge-sm',
  md: 'badge-md',
  lg: 'badge-lg',
  xl: 'badge-xl'
} as const

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: keyof typeof VARIANTS
  appearance?: keyof typeof APPEARANCES
  size?: keyof typeof SIZES
}

function Badge({
  variant = 'default',
  appearance = 'default',
  size = 'md',
  className = '',
  ...props
}: BadgeProps) {
  const classes = ['badge', VARIANTS[variant], APPEARANCES[appearance], SIZES[size], className]
    .filter(Boolean)
    .join(' ')

  return <span className={classes} {...props} />
}

export { Badge }
