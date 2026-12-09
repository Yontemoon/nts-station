import type { HTMLAttributes } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them.
const SIZES = {
  xs: 'loading-xs',
  sm: 'loading-sm',
  md: 'loading-md',
  lg: 'loading-lg',
  xl: 'loading-xl'
} as const

// DaisyUI draws the loader with currentColor, so variants are text colours.
const VARIANTS = {
  default: '',
  primary: 'text-primary',
  secondary: 'text-secondary',
  accent: 'text-accent',
  neutral: 'text-neutral',
  error: 'text-error'
} as const

type LoaderProps = HTMLAttributes<HTMLSpanElement> & {
  size?: keyof typeof SIZES
  variant?: keyof typeof VARIANTS
}

function Loader({ size = 'md', variant = 'default', className = '', ...props }: LoaderProps) {
  const classes = ['loading loading-bars', SIZES[size], VARIANTS[variant], className]
    .filter(Boolean)
    .join(' ')

  // The animation alone says nothing to screen readers.
  return <span role="status" aria-label="Loading" className={classes} {...props} />
}

export { Loader }
