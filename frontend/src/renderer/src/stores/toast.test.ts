import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useToast } from './toast'

const ids = (): number[] => useToast.getState().toasts.map((t) => t.id)

describe('toast store', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    useToast.getState().setPaused(false)
    useToast.getState().clear()
    vi.useRealTimers()
  })

  it('auto-dismisses after its duration', () => {
    const id = useToast.getState().show('hi', { duration: 1_000 })
    vi.advanceTimersByTime(999)
    expect(ids()).toEqual([id])
    vi.advanceTimersByTime(1)
    expect(ids()).toEqual([])
  })

  it('keeps a duration-0 toast until dismissed', () => {
    const id = useToast.getState().show('sticky', { duration: 0 })
    vi.advanceTimersByTime(60_000)
    expect(ids()).toEqual([id])
  })

  it('freezes the countdown while paused and resumes with the time left', () => {
    const id = useToast.getState().show('hi', { duration: 4_000 })
    vi.advanceTimersByTime(2_500)
    useToast.getState().setPaused(true)
    vi.advanceTimersByTime(60_000)
    expect(ids()).toEqual([id])

    useToast.getState().setPaused(false)
    vi.advanceTimersByTime(1_499)
    expect(ids()).toEqual([id])
    vi.advanceTimersByTime(1)
    expect(ids()).toEqual([])
  })

  it('gives at least a second after resuming, even if almost no time was left', () => {
    const id = useToast.getState().show('hi', { duration: 4_000 })
    vi.advanceTimersByTime(3_900)
    useToast.getState().setPaused(true)
    useToast.getState().setPaused(false)
    vi.advanceTimersByTime(999)
    expect(ids()).toEqual([id])
    vi.advanceTimersByTime(1)
    expect(ids()).toEqual([])
  })

  it('holds toasts shown while paused until resumed', () => {
    useToast.getState().setPaused(true)
    const id = useToast.getState().show('hi', { duration: 1_000 })
    vi.advanceTimersByTime(10_000)
    expect(ids()).toEqual([id])
    useToast.getState().setPaused(false)
    vi.advanceTimersByTime(1_000)
    expect(ids()).toEqual([])
  })

  it('drops the oldest past five toasts', () => {
    const shown = Array.from({ length: 6 }, (_, i) => useToast.getState().show(`t${i}`))
    expect(ids()).toEqual(shown.slice(1))
  })
})
