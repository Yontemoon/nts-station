import { describe, expect, it } from 'vitest'
import { timeLeft } from './time-left'

describe('timeLeft', () => {
  it.each([
    [600, 3600, '50 min left'],
    [601, 3600, '50 min left'],
    [3590, 3600, '1 min left'],
    [3700, 3600, '1 min left'],
    [0, 3600, '1 hr left'],
    [600, 7200, '1 hr 50 min left']
  ])('%d of %d seconds is %s', (seconds, duration, expected) => {
    expect(timeLeft(seconds, duration)).toBe(expected)
  })
})
