import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { Api, PlayerCommand, PlayerState, WindowMode } from './index.d'

function on<T>(channel: string, cb: (value: T) => void): () => void {
  const listener = (_e: IpcRendererEvent, value: T): void => cb(value)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api: Api = {
  window: {
    getMode: () => ipcRenderer.invoke('window:get-mode'),
    setMode: (mode: WindowMode) => ipcRenderer.invoke('window:set-mode', mode),
    isFullScreen: () => ipcRenderer.invoke('window:is-fullscreen'),
    toggleFullScreen: () => ipcRenderer.invoke('window:toggle-fullscreen'),
    exitFullScreen: () => ipcRenderer.invoke('window:exit-fullscreen'),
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
    getFavourites: () => ipcRenderer.invoke('shows:get-favourites'),
    getTracklist: (show, episode) => ipcRenderer.invoke('shows:get-tracklist', show, episode)
  },
  library: {
    list: () => ipcRenderer.invoke('library:list'),
    getUrl: (show, episode) => ipcRenderer.invoke('library:get-url', show, episode),
    remove: (show, episode) => ipcRenderer.invoke('library:delete', show, episode)
  },
  downloads: {
    list: () => ipcRenderer.invoke('downloads:list'),
    start: (show, episode) => ipcRenderer.invoke('downloads:start', show, episode)
  },
  subscriptions: {
    list: () => ipcRenderer.invoke('subscriptions:list'),
    set: (show, subscribed) => ipcRenderer.invoke('subscriptions:set', show, subscribed)
  }
}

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
