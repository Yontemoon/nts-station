import type { InputHTMLAttributes } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them.
const VARIANTS = {
  default: '',
  primary: 'input-primary',
  secondary: 'input-secondary',
  accent: 'input-accent',
  neutral: 'input-neutral',
  ghost: 'input-ghost',
  error: 'input-error'
} as const

const SIZES = {
  xs: 'input-xs',
  sm: 'input-sm',
  md: 'input-md',
  lg: 'input-lg'
} as const

// `size` clashes with the native numeric `size` attribute, so it's replaced.
type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
}

function Input({ variant = 'default', size = 'md', className = '', ...props }: InputProps) {
  const classes = ['input', VARIANTS[variant], SIZES[size], className].filter(Boolean).join(' ')

  return <input className={classes} {...props} />
}

export { Input }
