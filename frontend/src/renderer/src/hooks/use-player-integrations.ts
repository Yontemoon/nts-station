import { useEffect } from 'react'
import { usePlayer } from '@renderer/stores/player'
import { useLive } from '@renderer/stores/live'
import { useWindow } from '@renderer/stores/window'

/**
 * Everything that connects the player to the outside world: media keys /
 * macOS Now Playing, the tray menu, and keyboard shortcuts. Mount once at the
 * root so it works in both full and mini mode.
 */
export function usePlayerIntegrations(): void {
  useMediaSession()
  useTrayBridge()
  useShortcuts()
}

function useCurrentShow() {
  const channel = usePlayer((s) => s.channel)
  const status = usePlayer((s) => s.status)
  const now = useLive((s) => (channel ? s.channels[channel]?.now : undefined))
  return { channel, status, now }
}

function otherChannel(): '1' | '2' {
  return usePlayer.getState().channel === '1' ? '2' : '1'
}

function useMediaSession(): void {
  const { channel, status, now } = useCurrentShow()

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const { play, stop } = usePlayer.getState()
    const resume = (): void => void play(usePlayer.getState().channel ?? '1')
    navigator.mediaSession.setActionHandler('play', resume)
    navigator.mediaSession.setActionHandler('pause', stop)
    navigator.mediaSession.setActionHandler('stop', stop)
    navigator.mediaSession.setActionHandler('nexttrack', () => void play(otherChannel()))
    navigator.mediaSession.setActionHandler('previoustrack', () => void play(otherChannel()))
  }, [])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.playbackState = status === 'idle' ? 'paused' : 'playing'
    navigator.mediaSession.metadata = channel
      ? new MediaMetadata({
          title: now?.title ?? `NTS ${channel}`,
          artist: `NTS ${channel}${now?.location ? ` · ${now.location}` : ''}`,
          album: 'NTS Radio — Live',
          artwork: now?.artwork ? [{ src: now.artwork, sizes: '600x600' }] : []
        })
      : null
  }, [channel, status, now])
}

function useTrayBridge(): void {
  const { channel, status, now } = useCurrentShow()
  const playing = status === 'playing' || status === 'loading'
  const title = now?.title ?? null

  useEffect(() => {
    window.api.player.reportState({ channel, playing, title })
  }, [channel, playing, title])

  useEffect(
    () =>
      window.api.player.onCommand((cmd) => {
        const { play, toggle } = usePlayer.getState()
        if (cmd.type === 'toggle') void toggle()
        else void play(cmd.channel)
      }),
    []
  )
}

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

/**
 * Space            play / stop
 * 1 / 2            switch channel
 * Cmd/Ctrl+Shift+M toggle mini player
 * Cmd/Ctrl+Shift+F toggle full screen (macOS also has Ctrl+Cmd+F natively)
 */
function useShortcuts(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault()
        useWindow.getState().toggleMini()
        return
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        useWindow.getState().toggleFullScreen()
        return
      }
      if (mod || e.altKey || isTyping(e.target)) return

      if (e.code === 'Space') {
        e.preventDefault() // don't also "click" a focused button
        void usePlayer.getState().toggle()
      } else if (e.key === '1' || e.key === '2') {
        void usePlayer.getState().play(e.key)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
