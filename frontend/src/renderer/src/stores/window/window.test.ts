import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WindowMode } from '../../../../preload/index.d'
import { useAuth } from '../auth/auth'
import { startWindowSync, useWindow } from './window'

type Api = Window['api']['window']

const api = {
  getMode: vi.fn<Api['getMode']>(),
  setMode: vi.fn<Api['setMode']>(),
  isFullScreen: vi.fn<Api['isFullScreen']>(),
  toggleFullScreen: vi.fn<Api['toggleFullScreen']>(),
  exitFullScreen: vi.fn<Api['exitFullScreen']>(),
  onModeChange: vi.fn<Api['onModeChange']>(),
  onFullScreenChange: vi.fn<Api['onFullScreenChange']>()
}

describe('window store', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { api: { window: api } })
    useWindow.setState(useWindow.getInitialState(), true)
    useAuth.setState({ user: null, status: 'signed-in' })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  it('setMode asks the main process and waits for it to confirm', () => {
    useWindow.getState().setMode('mini')
    expect(api.setMode).toHaveBeenCalledWith('mini')
    expect(useWindow.getState().mode).toBe('full')
  })

  it('toggleFullScreen asks the main process and waits for it to confirm', () => {
    useWindow.getState().toggleFullScreen()
    expect(api.toggleFullScreen).toHaveBeenCalledOnce()
    expect(useWindow.getState().isFullScreen).toBe(false)
  })

  it('exitFullScreen asks the main process and waits for it to confirm', () => {
    useWindow.setState({ isFullScreen: true })
    useWindow.getState().exitFullScreen()
    expect(api.exitFullScreen).toHaveBeenCalledOnce()
    expect(useWindow.getState().isFullScreen).toBe(true)
  })

  describe('toggleMini', () => {
    it('switches to mini when signed in', () => {
      useWindow.getState().toggleMini()
      expect(api.setMode).toHaveBeenCalledWith('mini')
    })

    it('does not open mini when signed out', () => {
      useAuth.setState({ status: 'signed-out' })
      useWindow.getState().toggleMini()
      expect(api.setMode).not.toHaveBeenCalled()
    })

    it('can always leave mini, even when signed out', () => {
      useAuth.setState({ status: 'signed-out' })
      useWindow.setState({ mode: 'mini' })
      useWindow.getState().toggleMini()
      expect(api.setMode).toHaveBeenCalledWith('full')
    })
  })

  describe('startWindowSync', () => {
    const offMode = vi.fn()
    const offFullScreen = vi.fn()

    beforeEach(() => {
      api.getMode.mockResolvedValue('full')
      api.isFullScreen.mockResolvedValue(false)
      api.onModeChange.mockReturnValue(offMode)
      api.onFullScreenChange.mockReturnValue(offFullScreen)
    })

    it('loads the current window state', async () => {
      api.getMode.mockResolvedValue('mini')
      api.isFullScreen.mockResolvedValue(true)
      startWindowSync()
      await vi.waitFor(() =>
        expect(useWindow.getState()).toMatchObject({ mode: 'mini', isFullScreen: true })
      )
    })

    it('follows changes from the main process', () => {
      startWindowSync()
      const changeMode: (mode: WindowMode) => void = api.onModeChange.mock.calls[0][0]
      const changeFullScreen = api.onFullScreenChange.mock.calls[0][0]

      changeMode('mini')
      changeFullScreen(true)
      expect(useWindow.getState()).toMatchObject({ mode: 'mini', isFullScreen: true })
    })

    it('stops listening when cleaned up', () => {
      const stop = startWindowSync()
      expect(offMode).not.toHaveBeenCalled()
      stop()
      expect(offMode).toHaveBeenCalledOnce()
      expect(offFullScreen).toHaveBeenCalledOnce()
    })
  })
})
