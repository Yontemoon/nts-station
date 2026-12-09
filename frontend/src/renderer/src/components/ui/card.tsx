import type { HTMLAttributes, ReactNode } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them.
const SIZES = {
  xs: 'card-xs',
  sm: 'card-sm',
  md: 'card-md',
  lg: 'card-lg'
} as const

type CardProps = HTMLAttributes<HTMLDivElement> & {
  size?: keyof typeof SIZES
  bordered?: boolean
  image?: ReactNode
}

function Card({
  size = 'md',
  bordered = false,
  image,
  className = '',
  children,
  ...props
}: CardProps) {
  const classes = ['card bg-base-200', SIZES[size], bordered && 'card-border', className]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes} {...props}>
      {image && <figure>{image}</figure>}
      <div className="card-body">{children}</div>
    </div>
  )
}

function CardTitle({ className = '', ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={`card-title ${className}`} {...props} />
}

function CardActions({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`card-actions justify-end ${className}`} {...props} />
}

export { Card, CardTitle, CardActions }
