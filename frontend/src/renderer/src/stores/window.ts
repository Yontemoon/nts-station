import { create } from 'zustand'
import type { WindowMode } from '../../../preload/index.d'
import { isSignedIn } from './auth'

type TWindowStore = {
  mode: WindowMode
  isFullScreen: boolean
  setMode: (mode: WindowMode) => void
  toggleMini: () => void
  toggleFullScreen: () => void
}

const useWindow = create<TWindowStore>((_set, get) => ({
  mode: 'full',
  isFullScreen: false,
  // The main process owns the window; it echoes the new mode back via onModeChange.
  setMode: (mode) => void window.api.window.setMode(mode),
  toggleMini: () => {
    if (get().mode === 'mini') get().setMode('full')
    else if (isSignedIn()) get().setMode('mini') // the mini player is for listening
  },
  toggleFullScreen: () => void window.api.window.toggleFullScreen()
}))

/** Mirror the main-process window state into the store. Returns cleanup. */
function startWindowSync(): () => void {
  void window.api.window.getMode().then((mode) => useWindow.setState({ mode }))
  void window.api.window.isFullScreen().then((isFullScreen) => useWindow.setState({ isFullScreen }))
  const offMode = window.api.window.onModeChange((mode) => useWindow.setState({ mode }))
  const offFs = window.api.window.onFullScreenChange((isFullScreen) =>
    useWindow.setState({ isFullScreen })
  )
  return () => {
    offMode()
    offFs()
  }
}

export { useWindow, startWindowSync }
