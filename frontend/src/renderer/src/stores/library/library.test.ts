import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DownloadJob, DownloadStatus, LibraryItem } from '../../../../preload/index.d'

type Api = Window['api']

const POLL_MS = 2000

const api = {
  library: {
    list: vi.fn<Api['library']['list']>(),
    remove: vi.fn<Api['library']['remove']>()
  },
  downloads: {
    list: vi.fn<Api['downloads']['list']>(),
    start: vi.fn<Api['downloads']['start']>()
  },
  subscriptions: {
    list: vi.fn<Api['subscriptions']['list']>(),
    set: vi.fn<Api['subscriptions']['set']>()
  }
}

function ok<T>(data: T): { ok: true; data: T } {
  return { ok: true, data }
}

const fail = { ok: false as const, error: 'Server down' }

function item(episodeAlias: string): LibraryItem {
  return { showAlias: 'show', episodeAlias, key: episodeAlias, size: 1, savedAt: '2026-01-01' }
}

function job(status: DownloadStatus, extra: Partial<DownloadJob> = {}): DownloadJob {
  return {
    id: 'job',
    showAlias: 'show',
    episodeAlias: 'ep',
    title: 'Morning mix',
    status,
    progress: 0,
    error: null,
    key: null,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    ...extra
  }
}

describe('library store', () => {
  let library: typeof import('./library')
  let toasts: typeof import('../toast/toast')
  let positions: typeof import('../positions/positions')

  const state = (): ReturnType<typeof library.useLibrary.getState> => library.useLibrary.getState()
  const messages = (): string[] => toasts.useToast.getState().toasts.map((t) => t.message)

  // The poll timer and first-load promise live at module level, so each test needs fresh modules.
  beforeEach(async () => {
    vi.useFakeTimers()
    vi.resetModules()
    const localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} }
    vi.stubGlobal('localStorage', localStorage)
    vi.stubGlobal('window', { api, localStorage })
    api.library.list.mockResolvedValue(ok([]))
    api.downloads.list.mockResolvedValue(ok([]))
    api.subscriptions.list.mockResolvedValue(ok([]))
    library = await import('./library')
    toasts = await import('../toast/toast')
    positions = await import('../positions/positions')
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  describe('refresh', () => {
    it('loads items, jobs and subscriptions', async () => {
      api.library.list.mockResolvedValue(ok([item('ep')]))
      api.downloads.list.mockResolvedValue(ok([job('ready')]))
      api.subscriptions.list.mockResolvedValue(ok(['show']))

      await state().refresh()

      expect(state()).toMatchObject({ items: [item('ep')], loaded: true, error: null })
      expect(state().saved).toEqual(new Set(['show/ep']))
      expect(state().jobs).toEqual({ 'show/ep': job('ready') })
      expect(state().subscriptions).toEqual(new Set(['show']))
    })

    it('keeps the newest job when an episode has several', async () => {
      api.downloads.list.mockResolvedValue(
        ok([job('ready', { id: 'new' }), job('failed', { id: 'old' })])
      )
      await state().refresh()
      expect(state().jobs['show/ep'].id).toBe('new')
    })

    it('keeps what did load when one request fails', async () => {
      api.library.list.mockResolvedValue(ok([item('ep')]))
      api.subscriptions.list.mockResolvedValue(fail)

      await state().refresh()

      expect(state()).toMatchObject({ items: [item('ep')], loaded: true, error: 'Server down' })
    })

    it('does not toast downloads that finished in an earlier session', async () => {
      api.downloads.list.mockResolvedValue(ok([job('ready')]))
      await state().refresh()
      expect(messages()).toEqual([])
    })
  })

  describe('download', () => {
    it('polls until the job finishes, then toasts once and refreshes the library', async () => {
      api.downloads.start.mockResolvedValue(ok(job('queued')))
      await state().download('show', 'ep')

      api.downloads.list.mockResolvedValue(ok([job('downloading')]))
      await vi.advanceTimersByTimeAsync(POLL_MS)
      expect(state().jobs['show/ep'].status).toBe('downloading')
      expect(messages()).toEqual([])

      api.downloads.list.mockResolvedValue(ok([job('ready')]))
      api.library.list.mockResolvedValue(ok([item('ep')]))
      await vi.advanceTimersByTimeAsync(POLL_MS)
      expect(messages()).toEqual(['Saved to your library: Morning mix'])
      expect(state().saved.has('show/ep')).toBe(true)

      api.downloads.list.mockClear()
      await vi.advanceTimersByTimeAsync(POLL_MS * 5)
      expect(api.downloads.list).not.toHaveBeenCalled()
    })

    it('toasts once when a refresh sees the finished job during a poll', async () => {
      api.downloads.start.mockResolvedValue(ok(job('downloading')))
      await state().download('show', 'ep')

      let finishPoll!: (res: { ok: true; data: DownloadJob[] }) => void
      api.downloads.list.mockReturnValueOnce(new Promise((resolve) => (finishPoll = resolve)))
      await vi.advanceTimersByTimeAsync(POLL_MS)

      api.downloads.list.mockResolvedValue(ok([job('ready')]))
      await state().refresh()
      finishPoll(ok([job('ready')]))
      await vi.advanceTimersByTimeAsync(0)

      expect(messages()).toHaveLength(1)
    })

    it('keeps polling after a failed poll and clears its error on recovery', async () => {
      api.downloads.start.mockResolvedValue(ok(job('downloading')))
      await state().download('show', 'ep')

      api.downloads.list.mockResolvedValue(fail)
      await vi.advanceTimersByTimeAsync(POLL_MS)
      expect(state().error).toBe('Server down')

      api.downloads.list.mockResolvedValue(ok([job('downloading')]))
      await vi.advanceTimersByTimeAsync(POLL_MS)
      expect(state().error).toBeNull()

      api.downloads.list.mockResolvedValue(ok([job('ready')]))
      await vi.advanceTimersByTimeAsync(POLL_MS)
      expect(messages()).toEqual(['Saved to your library: Morning mix'])
    })

    it('leaves an error from another action alone when a poll succeeds', async () => {
      api.downloads.start.mockResolvedValue(ok(job('downloading')))
      await state().download('show', 'ep')
      api.library.remove.mockResolvedValue({ ok: false, error: 'Could not remove' })
      await state().remove('show', 'other')

      api.downloads.list.mockResolvedValue(ok([job('downloading')]))
      await vi.advanceTimersByTimeAsync(POLL_MS)
      expect(state().error).toBe('Could not remove')
    })

    it('stops polling once the session is gone', async () => {
      api.downloads.start.mockResolvedValue(ok(job('downloading')))
      await state().download('show', 'ep')
      api.downloads.list.mockResolvedValue({ ok: false, error: 'Signed out', signedOut: true })
      await vi.advanceTimersByTimeAsync(POLL_MS * 5)
      expect(api.downloads.list).toHaveBeenCalledOnce()
    })

    it('toasts straight away when the server already has the episode', async () => {
      api.downloads.start.mockResolvedValue(ok(job('ready', { title: null })))
      api.downloads.list.mockResolvedValue(ok([job('ready', { title: null })]))
      await state().download('show', 'ep')
      expect(messages()).toEqual(['Saved to your library: ep'])
    })

    it('stores the error when the download cannot start', async () => {
      api.downloads.start.mockResolvedValue(fail)
      await state().download('show', 'ep')
      expect(state()).toMatchObject({ jobs: {}, error: 'Server down' })
    })

    it('does not toast a failed job', async () => {
      api.downloads.start.mockResolvedValue(ok(job('downloading')))
      await state().download('show', 'ep')
      api.downloads.list.mockResolvedValue(ok([job('failed')]))
      await vi.advanceTimersByTimeAsync(POLL_MS)
      expect(state().jobs['show/ep'].status).toBe('failed')
      expect(messages()).toEqual([])
    })
  })

  describe('remove', () => {
    beforeEach(async () => {
      api.library.list.mockResolvedValue(ok([item('ep'), item('other')]))
      api.downloads.list.mockResolvedValue(ok([job('ready')]))
      await state().refresh()
      positions.usePositions.getState().save('show/ep', 600, null)
    })

    it('drops the episode, its job and its playback position, leaving the others', async () => {
      api.library.remove.mockResolvedValue(ok(undefined))
      await state().remove('show', 'ep')
      expect(state()).toMatchObject({ items: [item('other')], jobs: {} })
      expect(state().saved).toEqual(new Set(['show/other']))
      expect(positions.usePositions.getState().positions).toEqual({})
    })

    it('keeps the episode when the server refuses', async () => {
      api.library.remove.mockResolvedValue(fail)
      await state().remove('show', 'ep')
      expect(state().saved.has('show/ep')).toBe(true)
      expect(state().error).toBe('Server down')
      expect(positions.usePositions.getState().positions['show/ep']?.seconds).toBe(600)
    })
  })

  describe('setSubscribed', () => {
    it('refreshes shortly after subscribing to pick up the queued episode', async () => {
      api.subscriptions.set.mockResolvedValue(ok(['show']))
      await state().setSubscribed('show', true)
      expect(state().subscriptions).toEqual(new Set(['show']))
      expect(api.library.list).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(1000)
      expect(api.library.list).toHaveBeenCalledOnce()
    })

    it('does not refresh after unsubscribing', async () => {
      api.subscriptions.set.mockResolvedValue(ok([]))
      await state().setSubscribed('show', false)
      await vi.advanceTimersByTimeAsync(5000)
      expect(api.library.list).not.toHaveBeenCalled()
    })

    it('stores the error on failure', async () => {
      api.subscriptions.set.mockResolvedValue(fail)
      await state().setSubscribed('show', true)
      expect(state().error).toBe('Server down')
      expect(state().subscriptions.size).toBe(0)
    })
  })

  it('ensureLibraryLoaded loads once however many callers ask', async () => {
    await Promise.all([library.ensureLibraryLoaded(), library.ensureLibraryLoaded()])
    expect(api.library.list).toHaveBeenCalledOnce()
  })
})
