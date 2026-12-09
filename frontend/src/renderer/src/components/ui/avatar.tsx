import type { HTMLAttributes, ReactNode } from 'react'

// Full class names are spelled out so Tailwind's source scanner can find them.
// DaisyUI sizes the avatar by its inner element, so sizes are width plus a matching text size
// for the placeholder.
const SIZES = {
  xs: 'w-8 text-xs',
  sm: 'w-12 text-sm',
  md: 'w-16 text-xl',
  lg: 'w-24 text-3xl'
} as const

const SHAPES = {
  circle: 'rounded-full',
  rounded: 'rounded-box',
  square: ''
} as const

const STATUSES = {
  none: '',
  online: 'avatar-online',
  offline: 'avatar-offline'
} as const

type AvatarProps = HTMLAttributes<HTMLDivElement> & {
  src?: string
  alt?: string
  // Shown when there's no src, e.g. initials or an icon.
  placeholder?: ReactNode
  size?: keyof typeof SIZES
  shape?: keyof typeof SHAPES
  status?: keyof typeof STATUSES
}

function Avatar({
  src,
  alt = '',
  placeholder,
  size = 'md',
  shape = 'circle',
  status = 'none',
  className = '',
  ...props
}: AvatarProps) {
  const classes = ['avatar', !src && 'avatar-placeholder', STATUSES[status], className]
    .filter(Boolean)
    .join(' ')
  const inner = [SIZES[size], SHAPES[shape], !src && 'bg-neutral text-neutral-content']
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes} {...props}>
      <div className={inner}>{src ? <img src={src} alt={alt} /> : <span>{placeholder}</span>}</div>
    </div>
  )
}

// Overlaps its avatars; DaisyUI expects a negative space utility alongside avatar-group.
function AvatarGroup({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  const classes = ['avatar-group -space-x-6', className].filter(Boolean).join(' ')
  return <div className={classes} {...props} />
}

export { Avatar, AvatarGroup }
