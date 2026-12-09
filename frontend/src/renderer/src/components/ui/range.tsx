import type { InputHTMLAttributes } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them.
const VARIANTS = {
  default: '',
  primary: 'range-primary',
  secondary: 'range-secondary',
  accent: 'range-accent',
  neutral: 'range-neutral',
  error: 'range-error'
} as const

const SIZES = {
  xs: 'range-xs',
  sm: 'range-sm',
  md: 'range-md',
  lg: 'range-lg'
} as const

// `size` clashes with the native numeric `size` attribute, so it's replaced.
type RangeProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> & {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
}

function Range({ variant = 'default', size = 'md', className = '', ...props }: RangeProps) {
  const classes = ['range', VARIANTS[variant], SIZES[size], className].filter(Boolean).join(' ')

  return <input type="range" className={classes} {...props} />
}

export { Range }
