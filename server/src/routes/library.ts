import { Hono } from 'hono'
import { DOWNLOAD_EXT, episodeKey, isAlias, parseEpisodeKey, type LibraryItem } from '../lib/library.js'
import { deleteObject, listObjects, objectExists, presignGet } from '../lib/s3.js'

const library = new Hono()

// Long enough to cover a long mix plus pauses; the app asks again on failure.
const URL_TTL_SECONDS = 6 * 60 * 60

async function findKey(showAlias: string, episodeAlias: string): Promise<string | null> {
  for (const ext of [DOWNLOAD_EXT, 'mp3'] as const) {
    const key = episodeKey(showAlias, episodeAlias, ext)
    if (await objectExists(key)) return key
  }
  return null
}

library.get('/', async (c) => {
  const items: LibraryItem[] = []
  for (const obj of await listObjects()) {
    const parsed = obj.Key ? parseEpisodeKey(obj.Key) : null
    if (!parsed) continue
    items.push({
      ...parsed,
      key: obj.Key!,
      size: obj.Size ?? 0,
      savedAt: (obj.LastModified ?? new Date(0)).toISOString(),
    })
  }
  items.sort((a, b) => b.savedAt.localeCompare(a.savedAt))
  return c.json({ items })
})

library.get('/:show/:episode/url', async (c) => {
  const { show, episode } = c.req.param()
  if (!isAlias(show) || !isAlias(episode)) return c.json({ error: 'Invalid alias.' }, 400)
  const key = await findKey(show, episode)
  if (!key) return c.json({ error: 'Episode is not in the library.' }, 404)
  const url = await presignGet(key, URL_TTL_SECONDS)
  return c.json({ url, expiresAt: new Date(Date.now() + URL_TTL_SECONDS * 1000).toISOString() })
})

library.delete('/:show/:episode', async (c) => {
  const { show, episode } = c.req.param()
  if (!isAlias(show) || !isAlias(episode)) return c.json({ error: 'Invalid alias.' }, 400)
  const key = await findKey(show, episode)
  if (!key) return c.json({ error: 'Episode is not in the library.' }, 404)
  await deleteObject(key)
  return c.json({ deleted: key })
})

export { library }
