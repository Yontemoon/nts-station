import { useEffect } from 'react'
import { usePlayer } from '@renderer/stores/player/player'
import { useWindow } from '@renderer/stores/window/window'
import { isTextEntry } from '@renderer/lib/keyboard'
import { useNowPlaying } from './use-now-playing'

const SEEK_STEP_SECONDS = 15

// Mounted at the root rather than in the player bar so media keys, the tray
// and shortcuts keep working in mini mode.
function usePlayerIntegrations(): void {
  useMediaSession()
  useTrayBridge()
  useShortcuts()
}

function otherChannel(): '1' | '2' {
  const { source, lastChannel } = usePlayer.getState()
  const current = source?.kind === 'live' ? source.channel : lastChannel
  return current === '1' ? '2' : '1'
}

function isEpisode(): boolean {
  return usePlayer.getState().source?.kind === 'episode'
}

function useMediaSession(): void {
  const now = useNowPlaying()
  const status = usePlayer((s) => s.status)
  const duration = usePlayer((s) => s.duration)
  const isLive = now?.isLive

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    const { resume, pause, stop, play, seek } = usePlayer.getState()
    ms.setActionHandler('play', () => void resume())
    ms.setActionHandler('pause', pause)
    ms.setActionHandler('stop', stop)
    // Next/previous have no meaning inside a single episode, so they always
    // jump between the live channels.
    ms.setActionHandler('nexttrack', () => void play(otherChannel()))
    ms.setActionHandler('previoustrack', () => void play(otherChannel()))
    ms.setActionHandler(
      'seekforward',
      (d) => isEpisode() && usePlayer.getState().seekBy(d.seekOffset ?? SEEK_STEP_SECONDS)
    )
    ms.setActionHandler(
      'seekbackward',
      (d) => isEpisode() && usePlayer.getState().seekBy(-(d.seekOffset ?? SEEK_STEP_SECONDS))
    )
    ms.setActionHandler('seekto', (d) => d.seekTime != null && seek(d.seekTime))
  }, [])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    ms.playbackState = status === 'playing' || status === 'loading' ? 'playing' : 'paused'
    ms.metadata = now
      ? new MediaMetadata({
          title: now.title,
          artist: now.isLive ? `NTS ${now.channel}` : (now.subtitle ?? 'NTS'),
          album: now.isLive ? 'NTS Radio — Live' : 'NTS Radio — Episodes',
          artwork: now.artwork ? [{ src: now.artwork, sizes: '600x600' }] : []
        })
      : null
  }, [now?.title, now?.subtitle, now?.artwork, now?.isLive, now?.channel, status])

  // Position is pushed on status/duration changes rather than every timeupdate;
  // the OS extrapolates from playbackRate in between. Chromium rejects a rate of
  // 0, so pausing is conveyed by playbackState above, not by the rate.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    if (isLive !== false || !duration || !Number.isFinite(duration)) {
      ms.setPositionState()
      return
    }
    const { currentTime } = usePlayer.getState()
    ms.setPositionState({
      duration,
      position: Math.min(Math.max(0, currentTime), duration),
      playbackRate: 1
    })
  }, [isLive, duration, status])
}

function useTrayBridge(): void {
  const now = useNowPlaying()
  const status = usePlayer((s) => s.status)
  const playing = status === 'playing' || status === 'loading'
  const channel = now?.channel ?? null
  const title = now ? (now.isLive ? `NTS ${now.channel} · ${now.title}` : now.title) : null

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
  return target instanceof HTMLElement && isTextEntry(target)
}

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
      // An open dialog needs Space for its buttons and Esc to close.
      if (document.querySelector('dialog[open]')) return

      if (e.code === 'Space') {
        // Don't also "click" a focused button. Repeats need this too, so it comes before the check.
        e.preventDefault()
        if (!e.repeat) void usePlayer.getState().toggle()
      } else if (e.key === 'Escape') {
        // Esc closes an open menu first.
        if (!useWindow.getState().isFullScreen || document.querySelector(':popover-open')) return
        e.preventDefault()
        useWindow.getState().exitFullScreen()
      } else if (e.key === '1' || e.key === '2') {
        void usePlayer.getState().play(e.key)
      } else if (
        (e.key === 'ArrowRight' || e.key === 'ArrowLeft') &&
        isEpisode() &&
        // A focused slider uses the arrow keys itself.
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault()
        usePlayer.getState().seekBy(e.key === 'ArrowRight' ? SEEK_STEP_SECONDS : -SEEK_STEP_SECONDS)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

export { usePlayerIntegrations }
