import { create } from 'zustand'
import type { ToastMessage } from '@renderer/components/ui/toast'

const DEFAULT_DURATION_MS = 4_000
// Older toasts are dropped past this so a burst of errors can't fill the screen.
const MAX_TOASTS = 5
const MIN_RESUME_MS = 1_000

type ToastVariant = NonNullable<Parameters<typeof ToastMessage>[0]['variant']>

type ToastItem = {
  id: number
  message: string
  variant: ToastVariant
}

type ToastOptions = {
  variant?: ToastVariant
  // 0 keeps the toast until it's dismissed.
  duration?: number
}

type TToastStore = {
  toasts: ToastItem[]
  show: (message: string, options?: ToastOptions) => number
  dismiss: (id: number) => void
  clear: () => void
  // Freezes every auto-dismiss countdown, e.g. while the user is hovering or focused on a toast.
  setPaused: (paused: boolean) => void
}

type Countdown = {
  remaining: number
  startedAt: number
  handle?: ReturnType<typeof setTimeout>
}

let nextId = 1
let paused = false
// Kept outside the store: timer handles aren't UI state, and nothing should re-render on them.
const countdowns = new Map<number, Countdown>()

function startCountdown(id: number, countdown: Countdown): void {
  countdown.startedAt = Date.now()
  // A floor so a toast doesn't vanish the instant the pointer leaves it.
  const delay = Math.max(countdown.remaining, MIN_RESUME_MS)
  countdown.handle = setTimeout(() => useToast.getState().dismiss(id), delay)
}

function cancelCountdown(id: number): void {
  clearTimeout(countdowns.get(id)?.handle)
  countdowns.delete(id)
}

const useToast = create<TToastStore>((set, get) => ({
  toasts: [],
  show: (message, { variant = 'default', duration = DEFAULT_DURATION_MS } = {}) => {
    const id = nextId++
    const toasts = [...get().toasts, { id, message, variant }]
    const dropped = toasts.slice(0, -MAX_TOASTS)
    dropped.forEach((t) => cancelCountdown(t.id))
    set({ toasts: toasts.slice(-MAX_TOASTS) })

    if (duration > 0) {
      const countdown: Countdown = { remaining: duration, startedAt: 0 }
      countdowns.set(id, countdown)
      // Toasts that arrive while paused wait for the resume to start counting.
      if (!paused) startCountdown(id, countdown)
    }
    return id
  },
  dismiss: (id) => {
    cancelCountdown(id)
    set({ toasts: get().toasts.filter((t) => t.id !== id) })
  },
  clear: () => {
    countdowns.forEach((c) => clearTimeout(c.handle))
    countdowns.clear()
    set({ toasts: [] })
  },
  setPaused: (next) => {
    if (next === paused) return
    paused = next
    countdowns.forEach((countdown, id) => {
      if (paused) {
        clearTimeout(countdown.handle)
        countdown.handle = undefined
        if (countdown.startedAt) countdown.remaining -= Date.now() - countdown.startedAt
      } else {
        startCountdown(id, countdown)
      }
    })
  }
}))

// For callers outside React, e.g. stores and player integrations.
function toast(message: string, options?: ToastOptions): number {
  return useToast.getState().show(message, options)
}

export { useToast, toast }
export type { ToastItem, ToastOptions, ToastVariant }
