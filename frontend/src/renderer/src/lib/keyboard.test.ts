import { describe, expect, it } from 'vitest'
import { isTextEntry } from './keyboard'

describe('isTextEntry', () => {
  it.each(['text', 'search', 'email', 'password', 'url', 'tel', 'number'])(
    'counts a %s input as typing',
    (type) => expect(isTextEntry({ tagName: 'INPUT', type })).toBe(true)
  )

  it.each(['range', 'checkbox', 'radio', 'button', 'color', 'file'])(
    'does not count a %s input as typing',
    (type) => expect(isTextEntry({ tagName: 'INPUT', type })).toBe(false)
  )

  it('counts an input with no type as typing', () => {
    expect(isTextEntry({ tagName: 'INPUT' })).toBe(true)
  })

  it.each(['TEXTAREA', 'SELECT'])('counts a %s as typing', (tagName) => {
    expect(isTextEntry({ tagName })).toBe(true)
  })

  it('counts editable content as typing', () => {
    expect(isTextEntry({ tagName: 'DIV', isContentEditable: true })).toBe(true)
  })

  it('does not count a button or the page itself as typing', () => {
    expect(isTextEntry({ tagName: 'BUTTON', type: 'submit' })).toBe(false)
    expect(isTextEntry({ tagName: 'BODY' })).toBe(false)
  })
})
