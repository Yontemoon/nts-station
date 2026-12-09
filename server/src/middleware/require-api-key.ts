import { createHash, timingSafeEqual } from 'crypto'
import type { MiddlewareHandler } from 'hono'

const digest = (value: string): Buffer => createHash('sha256').update(value).digest()

// Every route here can make the server download, upload or delete files, so
// nothing runs without the shared key the desktop app holds.
const requireApiKey: MiddlewareHandler = async (c, next) => {
  const expected = process.env.API_KEY
  if (!expected) return c.json({ error: 'API_KEY is not configured on the server.' }, 500)

  const given = c.req.header('x-api-key') ?? ''
  // Hashing first gives equal-length buffers, which timingSafeEqual requires.
  if (!timingSafeEqual(digest(given), digest(expected))) {
    return c.json({ error: 'Unauthorized' }, 401)
  }
  await next()
}

export { requireApiKey }
