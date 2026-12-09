import { app, shell, BrowserWindow, nativeTheme } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import {
  FULL_MIN_SIZE,
  registerWindowIpc,
  revealWindow,
  THEME_COLORS,
  TITLE_BAR_HEIGHT
} from './window'
import { createTray } from './tray'
import { registerNtsIpc } from './nts/ipc'
import { registerLibraryIpc } from './library/ipc'

let mainWindow: BrowserWindow | null = null
// Set when the user really quits (Cmd+Q, tray "Quit", updater), so the
// close handler knows to let the window go instead of hiding it.
let isQuitting = false

function createWindow(): void {
  // The app only has a dark theme; this keeps native UI (window frame, context
  // menus, scrollbars) dark even when the OS is in light mode.
  nativeTheme.themeSource = 'dark'

  const win = new BrowserWindow({
    width: 1000,
    height: 720,
    minWidth: FULL_MIN_SIZE.width,
    minHeight: FULL_MIN_SIZE.height,
    show: false,
    autoHideMenuBar: true,
    title: 'NTS Station',
    // Painted before the renderer loads, so there's no white flash on open.
    backgroundColor: THEME_COLORS.base100,
    // The app draws its own title strip (<TitleBar />); the OS window controls sit on top of it.
    titleBarStyle: 'hidden',
    ...(process.platform === 'darwin'
      ? // Centres the traffic lights vertically in the 40px strip.
        { trafficLightPosition: { x: 16, y: 13 } }
      : {
          titleBarOverlay: {
            color: THEME_COLORS.base100,
            symbolColor: THEME_COLORS.baseContent,
            height: TITLE_BAR_HEIGHT
          }
        }),
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })
  mainWindow = win

  win.on('ready-to-show', () => win.show())

  // Closing the window hides it so the radio keeps playing. Quit from the
  // tray / Cmd+Q to actually exit.
  win.on('close', (e) => {
    if (isQuitting) return
    e.preventDefault()
    if (win.isFullScreen()) {
      // Hiding a full-screen window on macOS leaves a black Space behind.
      win.once('leave-full-screen', () => win.hide())
      win.setFullScreen(false)
    } else {
      win.hide()
    }
  })

  win.on('closed', () => {
    mainWindow = null
  })

  win.on('enter-full-screen', () => win.webContents.send('window:fullscreen', true))
  win.on('leave-full-screen', () => win.webContents.send('window:fullscreen', false))

  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// Only one copy of the app: launching it again just brings the window back
// instead of starting a second, competing audio stream.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) revealWindow(mainWindow)
  })

  app.whenReady().then(() => {
    electronApp.setAppUserModelId('com.ntsstation.app')

    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    registerWindowIpc(() => mainWindow)
    registerNtsIpc()
    registerLibraryIpc()
    createWindow()
    createTray(icon, () => mainWindow)

    app.on('activate', () => {
      if (mainWindow) revealWindow(mainWindow)
      else createWindow()
    })
  })

  app.on('before-quit', () => {
    isQuitting = true
  })

  // With hide-on-close this only fires on a real quit, but keep the usual
  // non-macOS behaviour as a fallback.
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
