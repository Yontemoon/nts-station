import { describe, expect, it } from 'vitest'
import { initials } from './initials'

const email = 'listener@example.com'

describe('initials', () => {
  it.each([
    ['Ada Lovelace', 'AL'],
    ['ada', 'A'],
    ['  Ada  King   Lovelace ', 'AL'],
    ['🎧 Radio', '🎧R']
  ])('%j becomes %s', (displayName, expected) => {
    expect(initials({ displayName, email })).toBe(expected)
  })

  it.each([null, '', '   '])('falls back to the email when the name is %j', (displayName) => {
    expect(initials({ displayName, email })).toBe('L')
  })
})
