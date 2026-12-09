import { isAlias } from '../lib/library.js'
import { fetchLatestEpisodes } from '../lib/nts.js'
import { getJson, putJson } from '../lib/s3.js'
import { downloads } from './downloads.js'

// Underscore can't appear in a show alias, so this never collides with an episode key.
const SUBSCRIPTIONS_KEY = '_meta/subscriptions.json'

const CHECK_INTERVAL_MS = 30 * 60 * 1000

type Stored = { shows: string[] }

class Subscriptions {
  private shows: Set<string> | null = null
  private timer: NodeJS.Timeout | null = null
  private checking = false

  async list(): Promise<string[]> {
    return [...(await this.load())].sort()
  }

  async set(showAlias: string, subscribed: boolean): Promise<string[]> {
    if (!isAlias(showAlias)) throw new Error('Invalid show alias.')
    const shows = await this.load()
    const isNew = subscribed && !shows.has(showAlias)
    if (subscribed) shows.add(showAlias)
    else shows.delete(showAlias)
    await putJson(SUBSCRIPTIONS_KEY, { shows: [...shows] } satisfies Stored)
    // Grab the latest episode now instead of making the user wait for the next check.
    if (isNew) void this.checkShow(showAlias)
    return this.list()
  }

  start(): void {
    if (this.timer) return
    this.timer = setInterval(() => void this.checkAll(), CHECK_INTERVAL_MS)
    void this.checkAll()
  }

  // Only the newest episode is fetched: subscribing is "keep up from here",
  // not "download the whole back catalogue".
  private async checkShow(showAlias: string): Promise<void> {
    try {
      const [latest] = await fetchLatestEpisodes(showAlias, 1)
      if (latest?.audioUrl) await downloads.enqueue(showAlias, latest.episodeAlias)
    } catch (err) {
      console.error(`[subscriptions] ${showAlias}:`, err instanceof Error ? err.message : err)
    }
  }

  private async checkAll(): Promise<void> {
    if (this.checking) return
    this.checking = true
    try {
      for (const show of await this.load()) await this.checkShow(show)
    } catch (err) {
      console.error('[subscriptions] check failed:', err)
    } finally {
      this.checking = false
    }
  }

  private async load(): Promise<Set<string>> {
    if (!this.shows) {
      const stored = await getJson<Stored>(SUBSCRIPTIONS_KEY)
      this.shows = new Set((stored?.shows ?? []).filter(isAlias))
    }
    return this.shows
  }
}

const subscriptions = new Subscriptions()

export { subscriptions }
