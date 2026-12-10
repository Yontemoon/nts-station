import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STREAM_URLS } from '@renderer/lib/nts'
import { episodeId } from '@renderer/lib/episode-id'
import { isSignedIn, useAuth } from '@renderer/stores/auth/auth'
import { usePositions } from '../positions/positions'
import type { EpisodeTrack, TPlayerStore } from './player.types'

// One audio element for the whole app. It lives outside React, so route
// changes, re-renders, and mini mode never interrupt playback.
const audio = new Audio()
audio.preload = 'none'

// Bumped on every load so a slow URL lookup can't start an episode the user
// has already moved on from.
let loadToken = 0

// Presigned S3 URLs expire, so a very long pause can leave the player holding a
// dead URL. One silent refetch covers that without retry loops.
let retriedCurrentEpisode = false

// Resuming on an expired URL fails, so resume fetches a new URL when the old one is about to expire.
let episodeUrlExpiresAt = 0
const URL_EXPIRY_MARGIN_MS = 60_000

// The audio element reports 0:00 until its metadata loads and it can seek. Until then the
// store's currentTime is where playback should start, so it mustn't be overwritten.
let positionReady = false

const SAVE_POSITION_EVERY_MS = 5_000
let positionSavedAt = 0

function isSameTrack(a: EpisodeTrack, b: { showAlias: string; episodeAlias: string }): boolean {
  return a.showAlias === b.showAlias && a.episodeAlias === b.episodeAlias
}

function detach(): void {
  positionReady = false
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
}

function attach(url: string): void {
  detach()
  audio.src = url
}

function savePosition(): void {
  const { source, currentTime, duration } = usePlayer.getState()
  if (source?.kind !== 'episode') return
  positionSavedAt = Date.now()
  const { showAlias, episodeAlias } = source.track
  usePositions.getState().save(episodeId(showAlias, episodeAlias), currentTime, duration)
}

async function startPlayback(token: number): Promise<void> {
  try {
    await audio.play()
  } catch (err) {
    // AbortError happens when the user switches source mid-load.
    if (token !== loadToken) return
    if (err instanceof DOMException && err.name === 'AbortError') return
    const name = err instanceof DOMException ? err.name : 'Error'
    console.error('Playback failed', name, err)
    if (name === 'NotAllowedError') {
      usePlayer.setState({ status: 'error', error: 'Playback was blocked.' })
    } else if (usePlayer.getState().source?.kind === 'episode') {
      // A bad or expired URL usually fires the `error` event before play() rejects, and
      // that event already started a retry. Handling the rejection here as well covers
      // the case where no `error` event fires.
      await handleEpisodeFailure(`${name}: ${err instanceof Error ? err.message : String(err)}`)
    } else {
      usePlayer.setState({ status: 'error', error: 'Playback failed.' })
    }
  }
}

async function handleEpisodeFailure(reason: string): Promise<void> {
  const { source, currentTime, playEpisode } = usePlayer.getState()
  if (source?.kind !== 'episode') return
  if (!retriedCurrentEpisode) {
    retriedCurrentEpisode = true
    await playEpisode(source.track, currentTime)
    return
  }
  console.error('Episode playback failed', reason)
  // Without this, a play() rejection that is still pending sees a matching token
  // and overwrites this message.
  ++loadToken
  detach()
  usePlayer.setState({ status: 'error', error: 'This episode stopped playing.' })
}

const usePlayer = create<TPlayerStore>()(
  persist(
    (set, get) => ({
      source: null,
      lastChannel: '1',
      status: 'idle',
      error: null,
      currentTime: 0,
      duration: null,
      volume: 0.8,
      muted: false,

      play: async (channel) => {
        // Listening requires an NTS login. Covers the UI, tray, media keys and shortcuts.
        if (!isSignedIn()) return
        savePosition()
        const token = ++loadToken
        set({
          source: { kind: 'live', channel },
          lastChannel: channel,
          status: 'loading',
          error: null,
          currentTime: 0,
          duration: null
        })
        // Always set a fresh src: with live radio, "resume" should jump to
        // the live edge instead of replaying a stale buffer.
        attach(STREAM_URLS[channel])
        await startPlayback(token)
      },

      playEpisode: async (track, startAt) => {
        if (!isSignedIn()) return
        savePosition()
        const saved =
          usePositions.getState().positions[episodeId(track.showAlias, track.episodeAlias)]
        const token = ++loadToken
        const current = get().source
        const sameTrack = current?.kind === 'episode' && isSameTrack(current.track, track)
        if (!sameTrack) retriedCurrentEpisode = false
        detach()
        set({
          source: { kind: 'episode', track },
          status: 'loading',
          error: null,
          currentTime: startAt ?? saved?.seconds ?? 0,
          duration: sameTrack ? get().duration : null
        })

        const res = await window.api.library.getUrl(track.showAlias, track.episodeAlias)
        if (token !== loadToken) return
        if (!res.ok) {
          set({ status: 'error', error: res.error })
          return
        }

        attach(res.data.url)
        episodeUrlExpiresAt = Date.parse(res.data.expiresAt)
        await startPlayback(token)
      },

      pause: () => {
        if (get().source?.kind !== 'episode') return get().stop()
        // Cancels a URL lookup still in flight, which would otherwise start playing when it lands.
        ++loadToken
        audio.pause()
        set({ status: 'paused' })
        savePosition()
      },

      resume: async () => {
        const { source, status, play, playEpisode, lastChannel, currentTime } = get()
        if (!source) return play(lastChannel)
        if (source.kind === 'live') return play(source.channel)
        const urlStillValid = Date.now() < episodeUrlExpiresAt - URL_EXPIRY_MARGIN_MS
        if (status === 'paused' && audio.getAttribute('src') && urlStillValid) {
          set({ status: 'loading' })
          return startPlayback(loadToken)
        }
        return playEpisode(source.track, currentTime)
      },

      stop: () => {
        savePosition()
        ++loadToken
        // Drop the connection so we don't keep downloading in the background.
        detach()
        set({ status: 'idle' })
      },

      toggle: async () => {
        const { status, pause, resume } = get()
        if (status === 'playing' || status === 'loading') pause()
        else await resume()
      },

      seek: (seconds) => {
        if (get().source?.kind !== 'episode') return
        const max = get().duration ?? Infinity
        const t = Math.min(Math.max(0, seconds), max)
        audio.currentTime = t
        set({ currentTime: t })
      },

      seekBy: (delta) => get().seek(get().currentTime + delta),

      setVolume: (volume) => {
        const v = Math.min(1, Math.max(0, volume))
        set({ volume: v, muted: v === 0 })
      },

      toggleMute: () => set((s) => ({ muted: !s.muted }))
    }),
    {
      name: 'nts-player',
      // Only remember preferences, not playback state.
      partialize: (s) => ({ lastChannel: s.lastChannel, volume: s.volume, muted: s.muted })
    }
  )
)

function applyVolume(): void {
  const { volume, muted } = usePlayer.getState()
  audio.volume = volume
  audio.muted = muted
}
applyVolume()
usePlayer.subscribe(applyVolume)

audio.addEventListener('playing', () => {
  // Once playback works again, a later failure (for example, the URL expiring during
  // another long pause) gets its own retry.
  retriedCurrentEpisode = false
  usePlayer.setState({ status: 'playing' })
})
audio.addEventListener('waiting', () => {
  if (usePlayer.getState().status === 'playing') usePlayer.setState({ status: 'loading' })
})
audio.addEventListener('loadedmetadata', () => {
  const { source, currentTime } = usePlayer.getState()
  if (source?.kind === 'episode' && currentTime > 0) audio.currentTime = currentTime
  positionReady = true
})
audio.addEventListener('timeupdate', () => {
  if (!positionReady || usePlayer.getState().source?.kind !== 'episode') return
  usePlayer.setState({ currentTime: audio.currentTime })
  if (Date.now() - positionSavedAt >= SAVE_POSITION_EVERY_MS) savePosition()
})
// Saved here rather than in seek(), which runs for every step while the seek bar is dragged.
audio.addEventListener('seeked', savePosition)
audio.addEventListener('durationchange', () => {
  if (usePlayer.getState().source?.kind === 'episode' && Number.isFinite(audio.duration)) {
    usePlayer.setState({ duration: audio.duration })
  }
})
audio.addEventListener('ended', () => {
  usePlayer.setState({ status: 'idle', currentTime: 0 })
  savePosition()
})
audio.addEventListener('error', () => {
  // Ignore the error fired by detach() clearing the src.
  if (!audio.getAttribute('src')) return
  if (usePlayer.getState().source?.kind === 'episode') void handleEpisodeFailure('media error')
  else usePlayer.setState({ status: 'error', error: 'Stream error.' })
})
// Paused from outside our UI (e.g. headphones unplugged). Only react while
// actually playing, so a source switch mid-load isn't treated as a stop.
audio.addEventListener('pause', () => {
  if (usePlayer.getState().status === 'playing') usePlayer.getState().pause()
})

// Quitting doesn't go through pause or stop.
window.addEventListener('pagehide', savePosition)

useAuth.subscribe((state) => {
  if (state.status === 'signed-out' && usePlayer.getState().status !== 'idle') {
    usePlayer.getState().stop()
  }
})

export { isSameTrack, usePlayer }
