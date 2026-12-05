import { afterEach, describe, expect, it, vi } from 'vitest'
import { EPISODE_PAGE_SIZE, fetchEpisodes, fetchShow } from './nts-shows'

function mockFetch(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: async () => body
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchShow', () => {
  it('maps show details and drops blank text fields', async () => {
    const fetchMock = mockFetch({
      show_alias: 'the-trilogy-tapes',
      name: 'The Trilogy Tapes',
      description: '  ',
      location_long: 'London',
      genres: [{ id: 'g', value: 'Post Punk' }],
      media: { picture_medium_large: 'ml.jpg', picture_large: 'l.jpg' }
    })

    const show = await fetchShow('the-trilogy-tapes')

    expect(fetchMock).toHaveBeenCalledWith(
      'https://www.nts.live/api/v2/shows/the-trilogy-tapes',
      expect.anything()
    )
    expect(show).toEqual({
      alias: 'the-trilogy-tapes',
      name: 'The Trilogy Tapes',
      description: undefined,
      location: 'London',
      genres: ['Post Punk'],
      artwork: 'ml.jpg',
      url: 'https://www.nts.live/shows/the-trilogy-tapes'
    })
  })

  it('reports a missing show clearly', async () => {
    mockFetch({}, { ok: false, status: 404 })

    await expect(fetchShow('nope')).rejects.toThrow('Not found on NTS')
  })
})

describe('fetchEpisodes', () => {
  it('requests a page at the given offset and maps episodes', async () => {
    const fetchMock = mockFetch({
      metadata: { resultset: { count: 160, offset: 24, limit: EPISODE_PAGE_SIZE } },
      results: [
        {
          episode_alias: 'ttt-9th-november-2026',
          show_alias: 'the-trilogy-tapes',
          name: 'The Trilogy Tapes',
          broadcast: '2026-11-09T17:00:00+00:00',
          location_long: '',
          audio_sources: [{ url: 'https://soundcloud.com/x', source: 'soundcloud' }]
        }
      ]
    })

    const page = await fetchEpisodes('the-trilogy-tapes', 24)

    expect(fetchMock.mock.calls[0][0]).toBe(
      `https://www.nts.live/api/v2/shows/the-trilogy-tapes/episodes?offset=24&limit=${EPISODE_PAGE_SIZE}`
    )
    expect(page.total).toBe(160)
    expect(page.episodes[0]).toMatchObject({
      alias: 'ttt-9th-november-2026',
      location: undefined,
      genres: [],
      audioSources: [{ source: 'soundcloud' }],
      url: 'https://www.nts.live/shows/the-trilogy-tapes/episodes/ttt-9th-november-2026'
    })
    expect(page.episodes[0].broadcast).toEqual(new Date('2026-11-09T17:00:00Z'))
  })
})
