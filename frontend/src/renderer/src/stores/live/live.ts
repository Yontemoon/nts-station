import { create } from 'zustand'
import { fetchLive } from '@renderer/lib/nts'
import type { TLiveStore } from './live.types'

const POLL_MS = 60_000

const useLive = create<TLiveStore>((set) => ({
  channels: {},
  error: null,
  lastUpdated: null,
  refresh: async () => {
    try {
      const list = await fetchLive()
      const channels: TLiveStore['channels'] = {}
      for (const c of list) channels[c.id] = c
      set({ channels, error: null, lastUpdated: new Date() })
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to load live schedule' })
    }
  }
}))

// Besides the regular poll, refresh just after the current show ends so the
// title flips over on time instead of up to a minute late.
function startLivePolling(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false

  const tick = async (): Promise<void> => {
    await useLive.getState().refresh()
    if (stopped) return

    const ends = Object.values(useLive.getState().channels).map((c) => c!.now.end.getTime())
    const untilNextShow = Math.min(...ends) - Date.now() + 5_000
    const delay = untilNextShow > 0 ? Math.min(POLL_MS, untilNextShow) : POLL_MS
    timer = setTimeout(tick, delay)
  }

  void tick()
  return () => {
    stopped = true
    clearTimeout(timer)
  }
}

export { useLive, startLivePolling }
