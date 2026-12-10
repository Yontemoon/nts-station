import { useEffect, useRef, type FocusEvent } from 'react'
import { Toast, ToastMessage } from '@renderer/components/ui/toast'
import { useToast } from '@renderer/stores/toast/toast'

const TOASTER_SELECTOR = '[data-toaster]'

function Toaster() {
  const toasts = useToast((s) => s.toasts)
  const dismiss = useToast((s) => s.dismiss)
  const setPaused = useToast((s) => s.setPaused)
  const hovered = useRef(false)

  // Pause while the pointer is over the stack or focus is inside it, so a toast can't
  // disappear while someone is reading it or about to click it.
  const sync = (focused: Element | null = document.activeElement): void => {
    setPaused(hovered.current || !!focused?.closest(TOASTER_SELECTOR))
  }

  // Clicking a toast removes its button without a blur event, so re-check focus whenever
  // the list changes. Otherwise the stack would stay paused after the pointer leaves.
  useEffect(() => sync(), [toasts])

  return (
    // Always mounted: screen readers only announce changes to a live region that already exists.
    // Centred and lifted above the fixed player bar, clear of the dev playground FAB at bottom-end.
    <Toast
      data-toaster=""
      horizontal="center"
      role="status"
      aria-live="polite"
      className="bottom-24 z-50"
      onMouseEnter={() => {
        hovered.current = true
        sync()
      }}
      onMouseLeave={() => {
        hovered.current = false
        sync()
      }}
      onFocus={() => sync()}
      // During blur, activeElement is still on its way; relatedTarget is where focus is going.
      onBlur={(e: FocusEvent) => sync(e.relatedTarget as Element | null)}
    >
      {toasts.map((t) => (
        <ToastMessage key={t.id} variant={t.variant} className="p-0">
          {/* A real button, so keyboard users can focus and dismiss it too. */}
          <button
            type="button"
            title="Click to dismiss"
            className="cursor-pointer px-4 py-2 text-left"
            onClick={() => dismiss(t.id)}
          >
            {t.message}
          </button>
        </ToastMessage>
      ))}
    </Toast>
  )
}

export { Toaster }
