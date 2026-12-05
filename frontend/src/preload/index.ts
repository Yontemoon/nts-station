import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { Api, PlayerCommand, PlayerState, WindowMode } from './index.d'

/** Subscribe to a main → renderer channel; returns an unsubscribe fn. */
function on<T>(channel: string, cb: (value: T) => void): () => void {
  const listener = (_e: IpcRendererEvent, value: T): void => cb(value)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

// Custom APIs for renderer
const api: Api = {
  window: {
    getMode: () => ipcRenderer.invoke('window:get-mode'),
    setMode: (mode: WindowMode) => ipcRenderer.invoke('window:set-mode', mode),
    isFullScreen: () => ipcRenderer.invoke('window:is-fullscreen'),
    toggleFullScreen: () => ipcRenderer.invoke('window:toggle-fullscreen'),
    onModeChange: (cb) => on<WindowMode>('window:mode', cb),
    onFullScreenChange: (cb) => on<boolean>('window:fullscreen', cb)
  },
  player: {
    reportState: (state: PlayerState) => ipcRenderer.send('player:state', state),
    onCommand: (cb) => on<PlayerCommand>('player:command', cb)
  },
  auth: {
    getSession: () => ipcRenderer.invoke('auth:get-session'),
    signIn: (email, password) => ipcRenderer.invoke('auth:sign-in', email, password),
    signOut: () => ipcRenderer.invoke('auth:sign-out')
  },
  shows: {
    getFavourites: () => ipcRenderer.invoke('shows:get-favourites')
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
