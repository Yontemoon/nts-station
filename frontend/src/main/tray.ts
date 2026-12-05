import { app, ipcMain, Menu, nativeImage, Tray, type BrowserWindow } from 'electron'
import { getWindowMode, onWindowModeChange, revealWindow, setWindowMode } from './window'

/** What the renderer reports about playback, for the tray menu + tooltip. */
type PlayerState = {
  channel: '1' | '2' | null
  playing: boolean
  title: string | null
}

let tray: Tray | null = null
let player: PlayerState = { channel: null, playing: false, title: null }

export function createTray(icon: string, getWin: () => BrowserWindow | null): void {
  const image = nativeImage.createFromPath(icon).resize({ width: 18, height: 18 })
  tray = new Tray(image)

  const sendCommand = (cmd: unknown): void => getWin()?.webContents.send('player:command', cmd)

  const rebuild = (): void => {
    if (!tray) return
    const nowPlaying = player.playing && player.title ? `NTS ${player.channel} · ${player.title}` : null
    tray.setToolTip(nowPlaying ?? 'NTS Station')

    const mode = getWindowMode()
    tray.setContextMenu(
      Menu.buildFromTemplate([
        ...(nowPlaying ? [{ label: nowPlaying, enabled: false }, { type: 'separator' as const }] : []),
        {
          label: player.playing ? 'Stop' : 'Play',
          click: () => sendCommand({ type: 'toggle' })
        },
        {
          label: 'NTS 1',
          type: 'radio',
          checked: player.playing && player.channel === '1',
          click: () => sendCommand({ type: 'play', channel: '1' })
        },
        {
          label: 'NTS 2',
          type: 'radio',
          checked: player.playing && player.channel === '2',
          click: () => sendCommand({ type: 'play', channel: '2' })
        },
        { type: 'separator' },
        {
          label: 'Show Window',
          click: () => {
            const win = getWin()
            if (win) revealWindow(win)
          }
        },
        {
          label: mode === 'mini' ? 'Exit Mini Player' : 'Mini Player',
          click: () => {
            const win = getWin()
            if (win) void setWindowMode(win, mode === 'mini' ? 'full' : 'mini')
          }
        },
        { type: 'separator' },
        { label: 'Quit NTS Station', role: 'quit' }
      ])
    )
  }

  // On Windows/Linux a left-click should bring the app back; macOS shows the menu.
  if (process.platform !== 'darwin') {
    tray.on('click', () => {
      const win = getWin()
      if (win) revealWindow(win)
    })
  }

  ipcMain.on('player:state', (_e, state: PlayerState) => {
    player = state
    rebuild()
  })
  onWindowModeChange(rebuild)
  app.on('before-quit', () => tray?.destroy())

  rebuild()
}
