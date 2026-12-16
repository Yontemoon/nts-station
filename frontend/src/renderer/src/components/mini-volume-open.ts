// The mini player's volume overlay used to be shown by `group-hover` alone, so it closed
// the instant the pointer left and there was no way to hold it open while adjusting (#45).
// The policy is a pure reducer so the timing can be tested without a DOM: the component
// owns the timer and the CSS, this file owns the decisions.

// Long enough that a pointer drifting a few pixels off the slider stays inside, short
// enough that the title comes back once the pointer has clearly moved away.
export const CLOSE_DELAY_MS = 400

export type VolumeOverlayState = {
  // The overlay is drawn.
  open: boolean
  // The pointer is down on the slider: no close until it is released.
  pinned: boolean
  // The pointer has left and the timer is running; coming back cancels it.
  closing: boolean
}

export type VolumeOverlayEvent =
  | 'enter'
  | 'leave'
  | 'timeout'
  | 'press'
  | 'release'
  | 'focus'
  | 'blur'

export const CLOSED_VOLUME_OVERLAY: VolumeOverlayState = { open: false, pinned: false, closing: false }

function opened(state: VolumeOverlayState): VolumeOverlayState {
  return { open: true, pinned: state.pinned, closing: false }
}

function closing(state: VolumeOverlayState): VolumeOverlayState {
  // A drag or a held key outranks the timer: the overlay waits for the release.
  if (state.pinned) return { ...state, closing: false }
  return { open: state.open, pinned: false, closing: state.open }
}

export function reduceVolumeOverlay(
  state: VolumeOverlayState,
  event: VolumeOverlayEvent
): VolumeOverlayState {
  switch (event) {
    case 'enter':
    case 'focus':
      return opened(state)
    case 'leave':
    case 'blur':
      return closing(state)
    case 'press':
      return { open: true, pinned: true, closing: false }
    case 'release':
      // Keep it open after the drag: the volume just changed and the next move decides.
      return { open: true, pinned: false, closing: false }
    case 'timeout':
      return state.closing ? CLOSED_VOLUME_OVERLAY : state
    default:
      return state
  }
}
