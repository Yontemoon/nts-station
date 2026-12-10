import { useWindow } from '@renderer/stores/window/window'

// Stands in for the hidden native title bar: the window is dragged by this strip,
// and the OS window controls are drawn on top of it. h-10 must match
// TITLE_BAR_HEIGHT in main/window.ts.
function TitleBar({ className = '' }: { className?: string }) {
  const isFullScreen = useWindow((s) => s.isFullScreen)
  // Full screen hides the OS window controls, so the strip would just be a blank gap.
  if (isFullScreen) return null
  return <div className={`app-drag h-10 shrink-0 ${className}`} />
}

export { TitleBar }
