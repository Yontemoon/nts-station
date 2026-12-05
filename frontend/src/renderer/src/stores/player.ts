import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STREAM_URLS, type ChannelId } from '@renderer/lib/nts'
import { isSignedIn, useAuth } from '@renderer/stores/auth'

// One audio element for the whole app. It lives outside React, so route
// changes, re-renders, and (later) mini mode never interrupt playback.
const audio = new Audio()
audio.preload = 'none'

type PlayerStatus = 'idle' | 'loading' | 'playing' | 'error'

type TPlayerStore = {
  channel: ChannelId | null
  status: PlayerStatus
  volume: number // 0..1
  muted: boolean
  play: (channel: ChannelId) => Promise<void>
  stop: () => void
  toggle: () => Promise<void>
  setVolume: (volume: number) => void
  toggleMute: () => void
}

const usePlayer = create<TPlayerStore>()(
  persist(
    (set, get) => ({
      channel: null,
      status: 'idle',
      volume: 0.8,
      muted: false,

      play: async (channel) => {
        // Listening requires an NTS login. Covers the UI, tray, media keys and shortcuts.
        if (!isSignedIn()) return
        set({ channel, status: 'loading' })
        // Always set a fresh src: with live radio, "resume" should jump to
        // the live edge instead of replaying a stale buffer.
        audio.src = STREAM_URLS[channel]
        try {
          await audio.play()
        } catch (err) {
          // AbortError happens when the user switches channels mid-load.
          if (err instanceof DOMException && err.name === 'AbortError') return
          console.error('Playback failed', err)
          set({ status: 'error' })
        }
      },

      stop: () => {
        audio.pause()
        // Drop the connection so we don't keep downloading in the background.
        audio.removeAttribute('src')
        audio.load()
        set({ status: 'idle' })
      },

      toggle: async () => {
        const { status, channel, play, stop } = get()
        if (status === 'playing' || status === 'loading') stop()
        else await play(channel ?? '1')
      },

      setVolume: (volume) => {
        const v = Math.min(1, Math.max(0, volume))
        set({ volume: v, muted: v === 0 ? true : false })
      },

      toggleMute: () => set((s) => ({ muted: !s.muted }))
    }),
    {
      name: 'nts-player',
      // Only remember preferences, not playback state.
      partialize: (s) => ({ channel: s.channel, volume: s.volume, muted: s.muted })
    }
  )
)

// Keep the <audio> element in sync with the store.
function applyVolume(): void {
  const { volume, muted } = usePlayer.getState()
  audio.volume = volume
  audio.muted = muted
}
applyVolume()
usePlayer.subscribe(applyVolume)

audio.addEventListener('playing', () => usePlayer.setState({ status: 'playing' }))
audio.addEventListener('waiting', () => {
  if (usePlayer.getState().status === 'playing') usePlayer.setState({ status: 'loading' })
})
audio.addEventListener('error', () => {
  // Ignore the error fired by stop() clearing the src.
  if (!audio.getAttribute('src')) return
  usePlayer.setState({ status: 'error' })
})
// Paused from outside our UI (e.g. headphones unplugged). Only react while
// actually playing, so a channel switch mid-load isn't treated as a stop.
audio.addEventListener('pause', () => {
  if (usePlayer.getState().status === 'playing') usePlayer.getState().stop()
})

// Signing out (or the session expiring) stops the radio.
useAuth.subscribe((state) => {
  if (state.status === 'signed-out' && usePlayer.getState().status !== 'idle') {
    usePlayer.getState().stop()
  }
})

export { usePlayer, type PlayerStatus }
