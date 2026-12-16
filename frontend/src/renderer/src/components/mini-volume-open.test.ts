import { describe, expect, it } from 'vitest'
import {
  CLOSED_VOLUME_OVERLAY,
  CLOSE_DELAY_MS,
  reduceVolumeOverlay,
  type VolumeOverlayEvent,
  type VolumeOverlayState
} from './mini-volume-open'

// #45: the overlay closed the moment the pointer left the slider, and a drag that ended
// outside it closed too. These cases pin the wanted behaviour (open for the delay, cancel
// on return, hold while pressed) from the issue's acceptance list.
function run(state: VolumeOverlayState, events: VolumeOverlayEvent[]): VolumeOverlayState {
  return events.reduce(reduceVolumeOverlay, state)
}

describe('mini player volume overlay (#45)', () => {
  it('uses a delay long enough to survive a small drift, but still short', () => {
    expect(CLOSE_DELAY_MS).toBeGreaterThanOrEqual(300)
    expect(CLOSE_DELAY_MS).toBeLessThanOrEqual(500)
  })

  it('opens when the pointer reaches the mute button or the slider', () => {
    expect(run(CLOSED_VOLUME_OVERLAY, ['enter'])).toEqual({ open: true, pinned: false, closing: false })
  })

  it('stays open after the pointer leaves until the delay has passed', () => {
    const left = run(CLOSED_VOLUME_OVERLAY, ['enter', 'leave'])
    expect(left.open).toBe(true)
    expect(left.closing).toBe(true)
    expect(run(left, ['timeout'])).toEqual(CLOSED_VOLUME_OVERLAY)
  })

  it('cancels the close when the pointer comes back', () => {
    const back = run(CLOSED_VOLUME_OVERLAY, ['enter', 'leave', 'enter'])
    expect(back).toEqual({ open: true, pinned: false, closing: false })
    // A timer that fires after the return must not close it.
    expect(run(back, ['timeout']).open).toBe(true)
  })

  it('holds the overlay open while the slider is pressed, even when the pointer leaves', () => {
    const dragging = run(CLOSED_VOLUME_OVERLAY, ['enter', 'press', 'leave'])
    expect(dragging).toEqual({ open: true, pinned: true, closing: false })
    expect(run(dragging, ['timeout']).open).toBe(true)
  })

  it('keeps the overlay open after a release outside it, so the volume does not jump', () => {
    const released = run(CLOSED_VOLUME_OVERLAY, ['enter', 'press', 'leave', 'release'])
    expect(released).toEqual({ open: true, pinned: false, closing: false })
    expect(released.open).toBe(true)
    // The next leave closes it as usual.
    expect(run(released, ['leave', 'timeout'])).toEqual(CLOSED_VOLUME_OVERLAY)
  })

  it('still opens for the keyboard and closes after focus moves on', () => {
    const focused = run(CLOSED_VOLUME_OVERLAY, ['focus'])
    expect(focused.open).toBe(true)
    expect(run(focused, ['blur', 'timeout'])).toEqual(CLOSED_VOLUME_OVERLAY)
  })

  it('ignores a stray timeout when nothing is closing', () => {
    const open = run(CLOSED_VOLUME_OVERLAY, ['enter'])
    expect(run(open, ['timeout'])).toEqual(open)
  })
})
