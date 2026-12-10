import type { WindowMode } from '../../../../preload/index.d'

type TWindowStore = {
  mode: WindowMode
  isFullScreen: boolean
  setMode: (mode: WindowMode) => void
  toggleMini: () => void
  toggleFullScreen: () => void
}

export type { TWindowStore }
