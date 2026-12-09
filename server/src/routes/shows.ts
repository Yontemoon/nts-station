import { Hono } from 'hono'
import { isAlias } from '../lib/library.js'
import { fetchTracklist } from '../lib/nts.js'

const showsRoute = new Hono()

showsRoute.get('/:show/episodes/:episode/tracklist', async (c) => {
  const { show, episode } = c.req.param()
  if (!isAlias(show) || !isAlias(episode)) return c.json({ error: 'Invalid alias.' }, 400)
  const tracks = await fetchTracklist(show, episode)
  if (!tracks) return c.json({ error: 'Episode not found.' }, 404)
  return c.json({ tracks })
})

export { showsRoute }
