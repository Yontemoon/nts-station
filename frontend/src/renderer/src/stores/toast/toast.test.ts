import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast, useToast } from './toast'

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

  it('dismisses only the toast asked for', () => {
    const first = useToast.getState().show('first')
    const second = useToast.getState().show('second')
    useToast.getState().dismiss(first)
    expect(ids()).toEqual([second])
  })

  it('clears every toast and its countdown', () => {
    useToast.getState().show('a')
    useToast.getState().show('b', { duration: 0 })
    useToast.getState().clear()
    expect(ids()).toEqual([])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('toast() adds to the same store, using the default variant unless given one', () => {
    toast('plain')
    toast('saved', { variant: 'success' })
    expect(useToast.getState().toasts).toMatchObject([
      { message: 'plain', variant: 'default' },
      { message: 'saved', variant: 'success' }
    ])
  })
})
