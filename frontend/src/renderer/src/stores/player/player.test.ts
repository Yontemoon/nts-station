import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STREAM_URLS } from '@renderer/lib/nts'
import type { EpisodeTrack } from './player.types'

type GetUrl = Window['api']['library']['getUrl']

const NOW = new Date('2026-12-05T18:00:00Z')
const HOUR_MS = 3_600_000
const track: EpisodeTrack = { showAlias: 'show', episodeAlias: 'ep', title: 'Morning mix' }
const otherTrack: EpisodeTrack = { ...track, episodeAlias: 'other' }
const user = { id: 'u1', email: 'listener@example.com', displayName: null }

// Just enough of HTMLAudioElement for the store; tests fire the media events themselves.
class FakeAudio extends EventTarget {
  preload = ''
  volume = 1
  muted = false
  currentTime = 0
  duration = NaN
  private url: string | null = null
  private loaded = false

  play = vi.fn(async () => {
    this.loadMetadata()
    this.emit('playing')
  })
  pause = vi.fn()
  load = vi.fn()

  set src(url: string) {
    this.url = url
    this.loaded = false
    this.currentTime = 0
  }
  getAttribute(): string | null {
    return this.url
  }
  removeAttribute(): void {
    this.url = null
  }
  loadMetadata(): void {
    if (this.loaded) return
    this.loaded = true
    this.emit('loadedmetadata')
  }
  tick(seconds: number): void {
    this.currentTime = seconds
    this.emit('timeupdate')
  }
  emit(type: string): void {
    this.dispatchEvent(new Event(type))
  }
}

describe('player store', () => {
  let audio: FakeAudio
  let player: typeof import('./player')
  let auth: typeof import('../auth/auth')
  let positions: typeof import('../positions/positions')
  let saved: Map<string, string>
  let page: EventTarget
  const getUrl = vi.fn<GetUrl>()

  const state = (): ReturnType<typeof player.usePlayer.getState> => player.usePlayer.getState()

  function urlResult(url: string, expiresInMs = HOUR_MS): Awaited<ReturnType<GetUrl>> {
    return { ok: true, data: { url, expiresAt: new Date(Date.now() + expiresInMs).toISOString() } }
  }

  async function load(): Promise<void> {
    vi.resetModules()
    auth = await import('../auth/auth')
    positions = await import('../positions/positions')
    player = await import('./player')
  }

  // The audio element and its listeners are created on import, so each test needs fresh modules.
  beforeEach(async () => {
    vi.useFakeTimers({ now: NOW })
    saved = new Map()
    const localStorage = {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
      removeItem: (key: string) => void saved.delete(key)
    }
    vi.stubGlobal('localStorage', localStorage)
    page = Object.assign(new EventTarget(), { api: { library: { getUrl } }, localStorage })
    vi.stubGlobal('window', page)
    vi.stubGlobal(
      'Audio',
      class extends FakeAudio {
        constructor() {
          super()
          // eslint-disable-next-line @typescript-eslint/no-this-alias
          audio = this
        }
      }
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})
    getUrl.mockImplementation(async () => urlResult('https://s3/ep'))
    await load()
    auth.useAuth.setState({ user, status: 'signed-in' })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    getUrl.mockReset()
  })

  it('isSameTrack compares the show and episode, not the title', () => {
    expect(player.isSameTrack(track, { ...track, title: 'Renamed' } as EpisodeTrack)).toBe(true)
    expect(player.isSameTrack(track, otherTrack)).toBe(false)
  })

  describe('live', () => {
    it('plays the channel and remembers it', async () => {
      await state().play('2')
      expect(audio.getAttribute()).toBe(STREAM_URLS['2'])
      expect(state()).toMatchObject({
        source: { kind: 'live', channel: '2' },
        lastChannel: '2',
        status: 'playing'
      })
    })

    it('pausing drops the stream, and resuming reconnects at the live edge', async () => {
      await state().play('1')
      state().pause()
      expect(state().status).toBe('idle')
      expect(audio.getAttribute()).toBeNull()

      await state().resume()
      expect(audio.getAttribute()).toBe(STREAM_URLS['1'])
      expect(state().status).toBe('playing')
    })

    it('cannot seek', async () => {
      await state().play('1')
      state().seek(30)
      expect(audio.currentTime).toBe(0)
    })

    it('reports a stream error', async () => {
      await state().play('1')
      audio.emit('error')
      expect(state()).toMatchObject({ status: 'error', error: 'Stream error.' })
    })
  })

  describe('signed out', () => {
    beforeEach(() => auth.useAuth.setState({ user: null, status: 'signed-out' }))

    it('refuses to play anything', async () => {
      await state().play('1')
      await state().playEpisode(track)
      expect(audio.play).not.toHaveBeenCalled()
      expect(getUrl).not.toHaveBeenCalled()
      expect(state()).toMatchObject({ source: null, status: 'idle' })
    })
  })

  it('stops when the session ends', async () => {
    await state().play('1')
    auth.useAuth.getState().handleSignedOut()
    expect(state().status).toBe('idle')
    expect(audio.getAttribute()).toBeNull()
  })

  describe('episodes', () => {
    it('looks up the URL and plays it', async () => {
      await state().playEpisode(track)
      expect(getUrl).toHaveBeenCalledWith('show', 'ep')
      expect(audio.getAttribute()).toBe('https://s3/ep')
      expect(state()).toMatchObject({ source: { kind: 'episode', track }, status: 'playing' })
    })

    it('starts part-way through once the metadata has loaded', async () => {
      audio.play.mockImplementationOnce(async () => {})
      await state().playEpisode(track, 90)
      expect(state().currentTime).toBe(90)
      expect(audio.currentTime).toBe(0)
      audio.loadMetadata()
      expect(audio.currentTime).toBe(90)
    })

    it('shows the error when the URL lookup fails', async () => {
      getUrl.mockResolvedValue({ ok: false, error: 'Not in your library' })
      await state().playEpisode(track)
      expect(state()).toMatchObject({ status: 'error', error: 'Not in your library' })
      expect(audio.play).not.toHaveBeenCalled()
    })

    it('ignores a slow URL lookup after switching to another episode', async () => {
      let finishFirst!: (res: Awaited<ReturnType<GetUrl>>) => void
      getUrl.mockReturnValueOnce(new Promise((resolve) => (finishFirst = resolve)))
      const first = state().playEpisode(track)

      getUrl.mockResolvedValueOnce(urlResult('https://s3/other'))
      await state().playEpisode(otherTrack)
      finishFirst(urlResult('https://s3/ep'))
      await first

      expect(audio.getAttribute()).toBe('https://s3/other')
      expect(audio.play).toHaveBeenCalledOnce()
    })

    it('stays paused when paused during the URL lookup, and resumes from the same spot', async () => {
      let finishLookup!: (res: Awaited<ReturnType<GetUrl>>) => void
      getUrl.mockReturnValueOnce(new Promise((resolve) => (finishLookup = resolve)))
      const starting = state().playEpisode(track, 90)
      state().pause()
      finishLookup(urlResult('https://s3/ep'))
      await starting

      expect(state().status).toBe('paused')
      expect(audio.play).not.toHaveBeenCalled()

      await state().resume()
      expect(getUrl).toHaveBeenCalledTimes(2)
      expect(state()).toMatchObject({ status: 'playing', currentTime: 90 })
    })

    it('resumes with the same URL while it is still valid', async () => {
      await state().playEpisode(track)
      state().pause()
      expect(state().status).toBe('paused')

      await state().resume()
      expect(getUrl).toHaveBeenCalledOnce()
      expect(state().status).toBe('playing')
    })

    it('fetches a new URL, at the same position, when the old one is about to expire', async () => {
      await state().playEpisode(track)
      audio.currentTime = 120
      audio.emit('timeupdate')
      state().pause()
      vi.setSystemTime(Date.now() + HOUR_MS - 30_000)

      await state().resume()
      expect(getUrl).toHaveBeenCalledTimes(2)
      expect(state().currentTime).toBe(120)
    })

    it('keeps seeks within the episode', async () => {
      await state().playEpisode(track)
      audio.duration = 100
      audio.emit('durationchange')

      state().seek(40)
      state().seekBy(15)
      expect(audio.currentTime).toBe(55)
      state().seekBy(500)
      expect(audio.currentTime).toBe(100)
      state().seek(-5)
      expect(state().currentTime).toBe(0)
    })

    it('goes back to the start when the episode ends', async () => {
      await state().playEpisode(track)
      audio.currentTime = 100
      audio.emit('timeupdate')
      audio.emit('ended')
      expect(state()).toMatchObject({ status: 'idle', currentTime: 0 })
    })

    it('retries a failed episode once, then gives up', async () => {
      await state().playEpisode(track)
      // Never reaches `playing`, which would earn the episode another retry.
      audio.play.mockImplementation(async () => {})

      audio.emit('error')
      await vi.advanceTimersByTimeAsync(0)
      expect(getUrl).toHaveBeenCalledTimes(2)
      expect(state().status).toBe('loading')

      audio.emit('error')
      await vi.advanceTimersByTimeAsync(0)
      expect(getUrl).toHaveBeenCalledTimes(2)
      expect(state()).toMatchObject({ status: 'error', error: 'This episode stopped playing.' })
    })
  })

  describe('remembering the position', () => {
    const savedSeconds = (id = 'show/ep'): number | undefined =>
      positions.usePositions.getState().positions[id]?.seconds

    async function playTo(seconds: number): Promise<void> {
      await state().playEpisode(track)
      audio.duration = 3600
      audio.emit('durationchange')
      audio.tick(seconds)
    }

    it('picks up where it left off after switching to another episode', async () => {
      await playTo(600)
      await state().playEpisode(otherTrack)
      expect(savedSeconds()).toBe(600)
      expect(audio.currentTime).toBe(0)

      await state().playEpisode(track)
      expect(state().currentTime).toBe(600)
      expect(audio.currentTime).toBe(600)
    })

    it('picks up where it left off after live radio', async () => {
      await playTo(600)
      await state().play('1')
      expect(audio.currentTime).toBe(0)
      await state().playEpisode(track)
      expect(audio.currentTime).toBe(600)
    })

    it('picks up where it left off after a restart', async () => {
      await playTo(600)
      page.dispatchEvent(new Event('pagehide'))
      await load()
      auth.useAuth.setState({ user, status: 'signed-in' })
      await state().playEpisode(track)
      expect(audio.currentTime).toBe(600)
    })

    it('an explicit start time beats the saved position', async () => {
      positions.usePositions.getState().save('show/ep', 600, null)
      await state().playEpisode(track, 0)
      expect(audio.currentTime).toBe(0)
    })

    it('saves every five seconds while playing, not on every tick', async () => {
      await playTo(100)
      const first = savedSeconds()
      vi.advanceTimersByTime(4_999)
      audio.tick(105)
      expect(savedSeconds()).toBe(first)
      vi.advanceTimersByTime(1)
      audio.tick(106)
      expect(savedSeconds()).toBe(106)
    })

    it('saves when paused, stopped or done seeking', async () => {
      await playTo(100)
      audio.tick(101)
      state().pause()
      expect(savedSeconds()).toBe(101)

      state().seek(300)
      audio.emit('seeked')
      expect(savedSeconds()).toBe(300)

      await state().resume()
      audio.tick(302)
      state().stop()
      expect(savedSeconds()).toBe(302)
    })

    it('keeps the saved position while the episode is still loading', async () => {
      positions.usePositions.getState().save('show/ep', 600, null)
      audio.play.mockImplementationOnce(async () => {})
      await state().playEpisode(track)
      audio.tick(0)
      vi.advanceTimersByTime(10_000)
      audio.tick(0)
      state().pause()
      expect(state().currentTime).toBe(600)
      expect(savedSeconds()).toBe(600)
    })

    it('does not carry a pending position over to the next source', async () => {
      positions.usePositions.getState().save('show/ep', 600, null)
      audio.play.mockImplementationOnce(async () => {})
      await state().playEpisode(track)
      await state().playEpisode(otherTrack)
      expect(audio.currentTime).toBe(0)
    })

    it('starts a finished episode from the beginning', async () => {
      await playTo(3600)
      audio.emit('ended')
      expect(savedSeconds()).toBeUndefined()
      await state().playEpisode(otherTrack)
      await state().playEpisode(track)
      expect(audio.currentTime).toBe(0)
    })

    it('retries an expired link from the current spot, not the last saved one', async () => {
      await playTo(100)
      audio.tick(103)
      getUrl.mockClear()
      audio.emit('error')
      await vi.advanceTimersByTimeAsync(0)
      expect(getUrl).toHaveBeenCalledOnce()
      expect(audio.currentTime).toBe(103)
    })

    it('saves nothing for live radio', async () => {
      await state().play('1')
      audio.tick(600)
      state().stop()
      expect(positions.usePositions.getState().positions).toEqual({})
    })
  })

  describe('playback failures', () => {
    it('explains when playback is blocked', async () => {
      audio.play.mockRejectedValueOnce(new DOMException('', 'NotAllowedError'))
      await state().play('1')
      expect(state()).toMatchObject({ status: 'error', error: 'Playback was blocked.' })
    })

    it('ignores the abort from switching source', async () => {
      audio.play.mockRejectedValueOnce(new DOMException('', 'AbortError'))
      await state().play('1')
      expect(state()).toMatchObject({ status: 'loading', error: null })
    })
  })

  describe('toggle', () => {
    it('starts the last channel when nothing has played yet', async () => {
      player.usePlayer.setState({ lastChannel: '2' })
      await state().toggle()
      expect(state().source).toEqual({ kind: 'live', channel: '2' })
    })

    it('pauses, then resumes', async () => {
      await state().playEpisode(track)
      await state().toggle()
      expect(state().status).toBe('paused')
      await state().toggle()
      expect(state().status).toBe('playing')
    })
  })

  describe('audio events', () => {
    it('shows loading while buffering, until playback continues', async () => {
      await state().play('1')
      audio.emit('waiting')
      expect(state().status).toBe('loading')
      audio.emit('playing')
      expect(state().status).toBe('playing')
    })

    it('follows a pause from outside the app', async () => {
      await state().playEpisode(track)
      audio.emit('pause')
      expect(state().status).toBe('paused')
    })
  })

  describe('volume', () => {
    it('clamps to 0..1 and mutes at zero', () => {
      state().setVolume(2)
      expect(audio).toMatchObject({ volume: 1, muted: false })
      state().setVolume(-1)
      expect(audio).toMatchObject({ volume: 0, muted: true })
    })

    it('toggling mute keeps the volume', () => {
      state().toggleMute()
      expect(audio).toMatchObject({ volume: 0.8, muted: true })
      state().toggleMute()
      expect(audio).toMatchObject({ volume: 0.8, muted: false })
    })
  })

  it('remembers preferences across launches, but not what was playing', async () => {
    await state().play('2')
    state().setVolume(0.3)
    await load()
    expect(state()).toMatchObject({ lastChannel: '2', volume: 0.3, source: null, status: 'idle' })
    expect(audio.volume).toBe(0.3)
  })
})
