import { app, shell, BrowserWindow } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { FULL_MIN_SIZE, registerWindowIpc, revealWindow } from './window'
import { createTray } from './tray'
import { registerNtsIpc } from './nts/ipc'

let mainWindow: BrowserWindow | null = null
// Set when the user really quits (Cmd+Q, tray "Quit", updater), so the
// close handler knows to let the window go instead of hiding it.
let isQuitting = false

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1000,
    height: 720,
    minWidth: FULL_MIN_SIZE.width,
    minHeight: FULL_MIN_SIZE.height,
    show: false,
    autoHideMenuBar: true,
    title: 'NTS Station',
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

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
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

    // Default open or close DevTools by F12 in development
    // and ignore CommandOrControl + R in production.
    // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    registerWindowIpc(() => mainWindow)
    registerNtsIpc()
    createWindow()
    createTray(icon, () => mainWindow)

    // Dock icon clicked on macOS: bring the hidden window back.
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
