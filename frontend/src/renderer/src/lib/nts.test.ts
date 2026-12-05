import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchLive, formatTimeRange } from './nts'

function broadcast(title: string, extra: Record<string, unknown> = {}) {
  return {
    broadcast_title: title,
    start_timestamp: '2026-12-05T18:00:00Z',
    end_timestamp: '2026-12-05T20:00:00Z',
    ...extra
  }
}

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

describe('fetchLive', () => {
  it('maps both channels with now and next broadcasts', async () => {
    mockFetch({
      results: [
        {
          channel_name: '1',
          now: broadcast('Detroit Jazz', {
            embeds: {
              details: {
                description: 'A guide',
                location_long: 'London',
                genres: [{ id: 'jazz', value: 'Jazz' }],
                media: { picture_medium: 'medium.jpg', picture_large: 'large.jpg' }
              }
            }
          }),
          next: broadcast('Field Work')
        },
        { channel_name: '2', now: broadcast('Samuel Kerridge') }
      ]
    })

    const [one, two] = await fetchLive()

    expect(one).toMatchObject({
      id: '1',
      now: {
        title: 'Detroit Jazz',
        description: 'A guide',
        location: 'London',
        genres: ['Jazz'],
        artwork: 'large.jpg'
      },
      next: { title: 'Field Work' }
    })
    expect(one.now.start).toEqual(new Date('2026-12-05T18:00:00Z'))
    expect(two).toMatchObject({ id: '2', now: { title: 'Samuel Kerridge', genres: [] } })
    expect(two.next).toBeUndefined()
  })

  it('drops channels that have no stream', async () => {
    mockFetch({ results: [{ channel_name: '3', now: broadcast('Unknown') }] })

    await expect(fetchLive()).resolves.toEqual([])
  })

  it('throws on a non-OK response', async () => {
    mockFetch({}, { ok: false, status: 503 })

    await expect(fetchLive()).rejects.toThrow('NTS live API returned 503')
  })
})

describe('formatTimeRange', () => {
  it('joins start and end with an en dash', () => {
    const range = formatTimeRange(
      new Date('2026-12-05T18:00:00Z'),
      new Date('2026-12-05T20:00:00Z')
    )

    expect(range).toMatch(/^.+ – .+$/)
  })
})
