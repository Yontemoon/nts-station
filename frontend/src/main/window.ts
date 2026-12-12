import { BrowserWindow, ipcMain, screen, type Rectangle } from 'electron'

type WindowMode = 'full' | 'mini'

// Keep in sync with the layout in mini-player.tsx.
const MINI_SIZE = { width: 380, height: 96 }
const FULL_MIN_SIZE = { width: 640, height: 520 }
const SCREEN_MARGIN = 16

// Electron can't read CSS variables, so these are hex copies of the dracula
// daisyUI theme set in renderer/src/app.css. Update both if the theme changes.
const THEME_COLORS = {
  base100: '#282a36',
  baseContent: '#f8f8f3'
}

// Keep in sync with <TitleBar /> (h-10) in renderer/src/components/title-bar.tsx.
const TITLE_BAR_HEIGHT = 40
// The mini layout has no title strip, so the Windows/Linux overlay buttons are
// shrunk to sit above its vertically centred controls.
const MINI_TITLE_BAR_HEIGHT = 28
const isMac = process.platform === 'darwin'

function setTitleBarControls(win: BrowserWindow, next: WindowMode): void {
  if (isMac) {
    // Mini mode is a borderless widget; the traffic lights would cover its artwork.
    win.setWindowButtonVisibility(next === 'full')
  } else {
    win.setTitleBarOverlay({
      color: THEME_COLORS.base100,
      symbolColor: THEME_COLORS.baseContent,
      height: next === 'full' ? TITLE_BAR_HEIGHT : MINI_TITLE_BAR_HEIGHT
    })
  }
}

let mode: WindowMode = 'full'
let fullBounds: Rectangle | null = null

const listeners = new Set<(mode: WindowMode) => void>()

function getWindowMode(): WindowMode {
  return mode
}

function onWindowModeChange(fn: (mode: WindowMode) => void): void {
  listeners.add(fn)
}

function leaveFullScreen(win: BrowserWindow): Promise<void> {
  if (!win.isFullScreen()) return Promise.resolve()
  return new Promise((resolve) => {
    // macOS ignores resizes issued during the exit animation, so give it a beat.
    win.once('leave-full-screen', () => setTimeout(resolve, 100))
    win.setFullScreen(false)
  })
}

async function setWindowMode(win: BrowserWindow, next: WindowMode): Promise<void> {
  if (next === mode) return

  if (next === 'mini') {
    await leaveFullScreen(win)
    if (win.isMaximized()) win.unmaximize()
    fullBounds = win.getBounds()

    // Tell the renderer first so it swaps to the compact layout before shrinking.
    broadcast(win, next)
    setTitleBarControls(win, next)

    win.setFullScreenable(false)
    win.setMaximizable(false)
    win.setMinimumSize(1, 1)
    win.setContentSize(MINI_SIZE.width, MINI_SIZE.height)
    win.setResizable(false)
    win.setAlwaysOnTop(true, 'floating')

    const { workArea } = screen.getDisplayMatching(fullBounds)
    const [w, h] = win.getSize()
    win.setPosition(
      workArea.x + workArea.width - w - SCREEN_MARGIN,
      workArea.y + workArea.height - h - SCREEN_MARGIN
    )
  } else {
    win.setAlwaysOnTop(false)
    win.setResizable(true)
    win.setMaximizable(true)
    win.setFullScreenable(true)
    if (fullBounds) win.setBounds(fullBounds)
    win.setMinimumSize(FULL_MIN_SIZE.width, FULL_MIN_SIZE.height)
    setTitleBarControls(win, next)
    broadcast(win, next)
  }

  win.show()
}

function broadcast(win: BrowserWindow, next: WindowMode): void {
  mode = next
  win.webContents.send('window:mode', next)
  listeners.forEach((fn) => fn(next))
}

async function toggleFullScreen(win: BrowserWindow): Promise<void> {
  if (mode === 'mini') await setWindowMode(win, 'full')
  win.setFullScreen(!win.isFullScreen())
}

function revealWindow(win: BrowserWindow): void {
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}

function registerWindowIpc(getWin: () => BrowserWindow | null): void {
  ipcMain.handle('window:get-mode', () => mode)
  ipcMain.handle('window:set-mode', async (_e, next: WindowMode) => {
    const win = getWin()
    if (win && (next === 'full' || next === 'mini')) await setWindowMode(win, next)
  })
  ipcMain.handle('window:toggle-fullscreen', async () => {
    const win = getWin()
    if (win) await toggleFullScreen(win)
  })
  // Separate from the toggle so pressing Esc twice can't put the window back in full screen.
  ipcMain.handle('window:exit-fullscreen', () => {
    const win = getWin()
    if (win?.isFullScreen()) win.setFullScreen(false)
  })
  ipcMain.handle('window:is-fullscreen', () => getWin()?.isFullScreen() ?? false)
}

export {
  THEME_COLORS,
  TITLE_BAR_HEIGHT,
  getWindowMode,
  onWindowModeChange,
  setWindowMode,
  toggleFullScreen,
  revealWindow,
  registerWindowIpc,
  FULL_MIN_SIZE
}
export type { WindowMode }
