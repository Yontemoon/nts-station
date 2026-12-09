import 'dotenv/config'

import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { downloadsRoute, library, showsRoute, subscriptionsRoute } from './routes/index.js'
import { requireApiKey } from './middleware/require-api-key.js'
import { subscriptions } from './class/subscriptions.js'

if (!process.env.API_KEY) {
  console.warn('API_KEY is not set: /downloads, /library, /shows and /subscriptions will refuse requests.')
}

const app = new Hono()

app.use(logger())

app.get('/health', (c) => c.json({ ok: true }))

app.use('/downloads/*', requireApiKey)
app.use('/library/*', requireApiKey)
app.use('/shows/*', requireApiKey)
app.use('/subscriptions/*', requireApiKey)

app.route('/downloads', downloadsRoute)
app.route('/library', library)
app.route('/shows', showsRoute)
app.route('/subscriptions', subscriptionsRoute)

subscriptions.start()

serve(
  {
    fetch: app.fetch,
    // Railway injects PORT; 3000 is the local default.
    port: Number(process.env.PORT) || 3000,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`)
  },
)

export default app
