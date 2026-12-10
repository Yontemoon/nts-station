import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchLive, type ChannelId, type LiveChannel } from '@renderer/lib/nts'
import { startLivePolling, useLive } from './live'

vi.mock('@renderer/lib/nts', () => ({ fetchLive: vi.fn() }))

const NOW = new Date('2026-12-05T18:00:00Z')
const POLL_MS = 60_000

function channel(id: ChannelId, endsInMs: number, title = `Show ${id}`): LiveChannel {
  return {
    id,
    now: { title, start: NOW, end: new Date(Date.now() + endsInMs), genres: [] }
  }
}

describe('live store', () => {
  const fetchMock = vi.mocked(fetchLive)
  let stop: (() => void) | undefined

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
    useLive.setState(useLive.getInitialState(), true)
  })

  afterEach(() => {
    stop?.()
    stop = undefined
    vi.useRealTimers()
    vi.resetAllMocks()
  })

  describe('refresh', () => {
    it('stores the channels by id and when they were fetched', async () => {
      const one = channel('1', POLL_MS)
      const two = channel('2', POLL_MS)
      fetchMock.mockResolvedValue([one, two])

      await useLive.getState().refresh()

      expect(useLive.getState()).toMatchObject({
        channels: { '1': one, '2': two },
        error: null,
        lastUpdated: NOW
      })
    })

    it('keeps the last schedule when a later fetch fails', async () => {
      const one = channel('1', POLL_MS)
      fetchMock.mockResolvedValueOnce([one])
      await useLive.getState().refresh()

      fetchMock.mockRejectedValueOnce(new Error('Offline'))
      await useLive.getState().refresh()

      expect(useLive.getState()).toMatchObject({ channels: { '1': one }, error: 'Offline' })
    })

    it('clears the error once a fetch succeeds', async () => {
      fetchMock.mockRejectedValueOnce(new Error('Offline'))
      await useLive.getState().refresh()
      fetchMock.mockResolvedValueOnce([])
      await useLive.getState().refresh()
      expect(useLive.getState().error).toBeNull()
    })

    it('falls back to a generic message for non-Error failures', async () => {
      fetchMock.mockRejectedValueOnce('nope')
      await useLive.getState().refresh()
      expect(useLive.getState().error).toBe('Failed to load live schedule')
    })
  })

  describe('startLivePolling', () => {
    it('fetches straight away, then every minute', async () => {
      fetchMock.mockImplementation(async () => [channel('1', 60 * POLL_MS)])
      stop = startLivePolling()
      expect(fetchMock).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(POLL_MS - 1)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(1)
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })

    it('refreshes five seconds after the first show to end', async () => {
      fetchMock.mockResolvedValue([channel('1', 60 * POLL_MS), channel('2', 10_000)])
      stop = startLivePolling()

      await vi.advanceTimersByTimeAsync(14_999)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(1)
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })

    it('waits the full minute when the schedule still lists a show that has ended', async () => {
      fetchMock.mockResolvedValue([channel('1', -10_000)])
      stop = startLivePolling()

      await vi.advanceTimersByTimeAsync(POLL_MS - 1)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(1)
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })

    it('keeps polling after a failure', async () => {
      fetchMock.mockRejectedValue(new Error('Offline'))
      stop = startLivePolling()
      await vi.advanceTimersByTimeAsync(POLL_MS)
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })

    it('stops when cleaned up between polls', async () => {
      fetchMock.mockResolvedValue([])
      stop = startLivePolling()
      await vi.advanceTimersByTimeAsync(0)
      stop()
      await vi.advanceTimersByTimeAsync(POLL_MS * 5)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('schedules nothing when cleaned up during a fetch', async () => {
      let finishFetch!: (channels: LiveChannel[]) => void
      fetchMock.mockReturnValue(new Promise((resolve) => (finishFetch = resolve)))
      stop = startLivePolling()
      stop()
      finishFetch([])
      await vi.advanceTimersByTimeAsync(POLL_MS * 5)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })
  })
})
