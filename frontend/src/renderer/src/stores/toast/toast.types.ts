import type { ToastMessage } from '@renderer/components/ui/toast'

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

export type { ToastItem, ToastOptions, ToastVariant, TToastStore }
