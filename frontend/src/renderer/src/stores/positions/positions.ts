import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { EpisodePosition, TPositionsStore } from './positions.types'

// Trying an episode for a moment shouldn't leave a resume point.
const MIN_SECONDS = 10
// Close enough to the end to count as finished, so it starts over next time.
const END_MARGIN_SECONDS = 30
// Stops localStorage growing forever.
const MAX_POSITIONS = 500

function mostRecentFirst(positions: TPositionsStore['positions']): [string, EpisodePosition][] {
  const entries = Object.entries(positions) as [string, EpisodePosition][]
  return entries.sort(([, a], [, b]) => b.updatedAt - a.updatedAt)
}

function dropOldest(positions: TPositionsStore['positions']): TPositionsStore['positions'] {
  if (Object.keys(positions).length <= MAX_POSITIONS) return positions
  return Object.fromEntries(mostRecentFirst(positions).slice(0, MAX_POSITIONS))
}

// Its own store rather than part of the player's, which only remembers preferences.
const usePositions = create<TPositionsStore>()(
  persist(
    (set, get) => ({
      positions: {},

      save: (id, seconds, duration) => {
        const finished = duration !== null && seconds > duration - END_MARGIN_SECONDS
        if (seconds < MIN_SECONDS || finished) return get().clear(id)
        set((s) => {
          // Pausing before the audio has loaded shouldn't lose a duration we already knew.
          const known = duration ?? s.positions[id]?.duration ?? null
          const position = { seconds, duration: known, updatedAt: Date.now() }
          return { positions: dropOldest({ ...s.positions, [id]: position }) }
        })
      },

      clear: (id) => {
        if (!get().positions[id]) return
        set((s) => {
          const positions = { ...s.positions }
          delete positions[id]
          return { positions }
        })
      }
    }),
    { name: 'nts-positions' }
  )
)

export { mostRecentFirst, usePositions }
