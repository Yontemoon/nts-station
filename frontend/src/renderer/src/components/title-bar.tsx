import type { ReactNode } from 'react'
import { useWindow } from '@renderer/stores/window/window'

type TitleBarProps = {
  className?: string
  // Anything clickable in here needs `app-no-drag`, or clicks drag the window instead.
  children?: ReactNode
}

// Stands in for the hidden native title bar: the window is dragged by this strip,
// and the OS window controls are drawn on top of it. h-10 must match
// TITLE_BAR_HEIGHT in main/window.ts.
function TitleBar({ className = '', children }: TitleBarProps) {
  const isFullScreen = useWindow((s) => s.isFullScreen)
  // Full screen hides the OS window controls, so an empty strip would just be a blank gap.
  if (isFullScreen && !children) return null
  const classes = ['h-10 shrink-0', !isFullScreen && 'app-drag', className]
    .filter(Boolean)
    .join(' ')
  return <div className={classes}>{children}</div>
}

export { TitleBar }
