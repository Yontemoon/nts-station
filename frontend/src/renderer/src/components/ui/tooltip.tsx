import type { HTMLAttributes, ReactNode } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them.
const VARIANTS = {
  default: '',
  primary: 'tooltip-primary',
  secondary: 'tooltip-secondary',
  accent: 'tooltip-accent',
  neutral: 'tooltip-neutral',
  error: 'tooltip-error'
} as const

const POSITIONS = {
  top: 'tooltip-top',
  bottom: 'tooltip-bottom',
  left: 'tooltip-left',
  right: 'tooltip-right'
} as const

type TooltipProps = HTMLAttributes<HTMLDivElement> & {
  tip: ReactNode
  variant?: keyof typeof VARIANTS
  position?: keyof typeof POSITIONS
  open?: boolean
}

function Tooltip({
  tip,
  variant = 'default',
  position = 'top',
  open = false,
  className = '',
  children,
  ...props
}: TooltipProps) {
  const classes = [
    'tooltip',
    VARIANTS[variant],
    POSITIONS[position],
    open && 'tooltip-open',
    className
  ]
    .filter(Boolean)
    .join(' ')

  // data-tip only takes text; anything richer needs DaisyUI's tooltip-content slot.
  const isText = typeof tip === 'string'

  return (
    <div className={classes} data-tip={isText ? tip : undefined} {...props}>
      {!isText && <div className="tooltip-content">{tip}</div>}
      {children}
    </div>
  )
}

export { Tooltip }
