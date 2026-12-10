import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const HOUR = 3600

describe('positions store', () => {
  let store: typeof import('./positions')
  let stored: Map<string, string>

  const positions = (): ReturnType<typeof store.usePositions.getState>['positions'] =>
    store.usePositions.getState().positions
  const save = (id: string, seconds: number, duration: number | null = HOUR): void =>
    store.usePositions.getState().save(id, seconds, duration)

  async function load(): Promise<void> {
    vi.resetModules()
    store = await import('./positions')
  }

  // Saved positions are read on import, so each test needs a fresh module.
  beforeEach(async () => {
    vi.useFakeTimers({ now: 1_000 })
    stored = new Map()
    const localStorage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
      removeItem: (key: string) => void stored.delete(key)
    }
    vi.stubGlobal('localStorage', localStorage)
    vi.stubGlobal('window', { localStorage })
    await load()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('remembers a position per episode, across launches', async () => {
    save('show/a', 120)
    save('show/b', 300)
    await load()
    expect(positions()).toEqual({
      'show/a': { seconds: 120, duration: HOUR, updatedAt: 1_000 },
      'show/b': { seconds: 300, duration: HOUR, updatedAt: 1_000 }
    })
  })

  it('does not save the first 10 seconds', () => {
    save('show/a', 9.9)
    expect(positions()).toEqual({})
    save('show/a', 10)
    expect(positions()['show/a']?.seconds).toBe(10)
  })

  it('forgets an episode that was rewound to the start', () => {
    save('show/a', 120)
    save('show/a', 0)
    expect(positions()).toEqual({})
  })

  it('forgets an episode within 30 seconds of its end', () => {
    save('show/a', HOUR - 30)
    expect(positions()['show/a']?.seconds).toBe(HOUR - 30)
    save('show/a', HOUR - 29)
    expect(positions()).toEqual({})
  })

  it('saves while the duration is still unknown', () => {
    save('show/a', 120, null)
    expect(positions()['show/a']).toMatchObject({ seconds: 120, duration: null })
  })

  it('keeps a known duration when a later save has none', () => {
    save('show/a', 120)
    save('show/a', 120, null)
    expect(positions()['show/a']?.duration).toBe(HOUR)
  })

  it('mostRecentFirst orders by when each episode was last played', () => {
    save('show/a', 120)
    vi.setSystemTime(2_000)
    save('show/b', 120)
    vi.setSystemTime(3_000)
    save('show/a', 130)
    expect(store.mostRecentFirst(positions()).map(([id]) => id)).toEqual(['show/a', 'show/b'])
  })

  it('clears only the episode asked for', () => {
    save('show/a', 120)
    save('show/b', 300)
    store.usePositions.getState().clear('show/a')
    expect(Object.keys(positions())).toEqual(['show/b'])
  })

  it('drops the least recently played past 500 episodes', () => {
    for (let i = 0; i < 500; i++) {
      vi.setSystemTime(1_000 + i)
      save(`show/${i}`, 120)
    }
    vi.setSystemTime(5_000)
    save('show/0', 200)
    save('show/new', 120)

    expect(Object.keys(positions())).toHaveLength(500)
    expect(positions()['show/1']).toBeUndefined()
    expect(positions()['show/0']?.seconds).toBe(200)
    expect(positions()['show/new']?.seconds).toBe(120)
  })
})
