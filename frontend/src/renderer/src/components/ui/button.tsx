import type { ButtonHTMLAttributes } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them;
// interpolated names like `btn-${variant}` would be purged.
const VARIANTS = {
  default: '',
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  accent: 'btn-accent',
  neutral: 'btn-neutral',
  ghost: 'btn-ghost',
  link: 'btn-link',
  outline: 'btn-outline',
  error: 'btn-error'
} as const

const SIZES = {
  xs: 'btn-xs',
  sm: 'btn-sm',
  md: 'btn-md',
  lg: 'btn-lg'
} as const

const SHAPES = {
  default: '',
  circle: 'btn-circle',
  square: 'btn-square'
} as const

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
  shape?: keyof typeof SHAPES
  loading?: boolean
}

function Button({
  variant = 'default',
  size = 'md',
  shape = 'default',
  loading = false,
  className = '',
  type = 'button',
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = ['btn', VARIANTS[variant], SIZES[size], SHAPES[shape], className]
    .filter(Boolean)
    .join(' ')

  return (
    <button type={type} className={classes} disabled={disabled || loading} {...props}>
      {loading && <span className="loading loading-spinner loading-sm" />}
      {children}
    </button>
  )
}

export { Button }
