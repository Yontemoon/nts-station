import { Hono } from 'hono'
import { downloads } from '../class/downloads.js'
import { isAlias } from '../lib/library.js'

const downloadsRoute = new Hono()

downloadsRoute.get('/', (c) => c.json({ jobs: downloads.list() }))

downloadsRoute.get('/:id', (c) => {
  const job = downloads.get(c.req.param('id'))
  return job ? c.json({ job }) : c.json({ error: 'Job not found' }, 404)
})

downloadsRoute.post('/', async (c) => {
  const body = await c.req.json().catch(() => null)
  const { showAlias, episodeAlias } = (body ?? {}) as Record<string, unknown>
  if (!isAlias(showAlias) || !isAlias(episodeAlias)) {
    return c.json({ error: 'showAlias and episodeAlias are required.' }, 400)
  }
  try {
    const job = await downloads.enqueue(showAlias, episodeAlias)
    return c.json({ job }, job.status === 'ready' ? 200 : 202)
  } catch (err) {
    console.error('[downloads] enqueue failed:', err)
    return c.json({ error: 'Could not start the download.' }, 500)
  }
})

export { downloadsRoute }
