import { Hono } from 'hono'
import { subscriptions } from '../class/subscriptions.js'
import { isAlias } from '../lib/library.js'

const subscriptionsRoute = new Hono()

subscriptionsRoute.get('/', async (c) => c.json({ shows: await subscriptions.list() }))

subscriptionsRoute.put('/:show', async (c) => {
  const show = c.req.param('show')
  if (!isAlias(show)) return c.json({ error: 'Invalid show alias.' }, 400)
  return c.json({ shows: await subscriptions.set(show, true) })
})

subscriptionsRoute.delete('/:show', async (c) => {
  const show = c.req.param('show')
  if (!isAlias(show)) return c.json({ error: 'Invalid show alias.' }, 400)
  return c.json({ shows: await subscriptions.set(show, false) })
})

export { subscriptionsRoute }
