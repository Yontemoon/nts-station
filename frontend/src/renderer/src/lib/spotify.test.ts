import { describe, expect, it } from 'vitest'
import { spotifySearchUrl } from './spotify'

describe('spotifySearchUrl', () => {
  it('searches for the artist and title', () => {
    expect(spotifySearchUrl({ artist: 'Dub Squad', title: 'Blown Fruit' })).toBe(
      'https://open.spotify.com/search/Dub%20Squad%20Blown%20Fruit'
    )
  })

  it('escapes characters that would break the link', () => {
    expect(spotifySearchUrl({ artist: 'AC/DC', title: 'What? #1 & 50%' })).toBe(
      'https://open.spotify.com/search/AC%2FDC%20What%3F%20%231%20%26%2050%25'
    )
  })

  it.each([
    ['ID', 'ID'],
    ['', ''],
    ['  ', 'Duvet'],
    ['bôa', ''],
    ['??', 'I Like You Stem'],
    ['Cal1sto', 'Unknown Track'],
    ['Serenda', 'Unreleased']
  ])('has no link for "%s – %s"', (artist, title) => {
    expect(spotifySearchUrl({ artist, title })).toBeNull()
  })

  it.each([
    ['Jeff Gilson', 'Untitled'],
    ['Unknown T', 'Tug Boy'],
    ['Idles', 'Danke']
  ])('keeps real names that look like placeholders: "%s – %s"', (artist, title) => {
    expect(spotifySearchUrl({ artist, title })).not.toBeNull()
  })
})
