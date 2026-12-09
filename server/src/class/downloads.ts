import { randomUUID } from 'crypto'
import { mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import path from 'path'
import { contentType, DOWNLOAD_EXT, episodeKey } from '../lib/library.js'
import { fetchEpisode } from '../lib/nts.js'
import { objectExists, uploadFile } from '../lib/s3.js'
import { downloadAudio, toStreamableM4a } from '../lib/yt-dlp.js'

type JobStatus = 'queued' | 'downloading' | 'processing' | 'uploading' | 'ready' | 'failed'

type DownloadJob = {
  id: string
  showAlias: string
  episodeAlias: string
  title: string | null
  status: JobStatus
  /** 0..1 within the current status; only meaningful while downloading/uploading. */
  progress: number
  error: string | null
  key: string | null
  createdAt: string
  updatedAt: string
}

const ACTIVE: JobStatus[] = ['queued', 'downloading', 'processing', 'uploading']

// Each download holds a yt-dlp process, a temp file and an S3 multipart upload,
// so a small cap keeps a burst of new episodes from swamping a small server.
const MAX_CONCURRENT = 2

// Finished jobs stay visible long enough for the app to notice the result.
const FINISHED_TTL_MS = 60 * 60 * 1000

class Downloads {
  private jobs = new Map<string, DownloadJob>()
  private queue: string[] = []
  private running = 0

  list(): DownloadJob[] {
    this.prune()
    return [...this.jobs.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  get(id: string): DownloadJob | undefined {
    return this.jobs.get(id)
  }

  /** Returns the existing job when the episode is already queued, running or saved. */
  async enqueue(showAlias: string, episodeAlias: string): Promise<DownloadJob> {
    const active = [...this.jobs.values()].find(
      (j) =>
        j.showAlias === showAlias && j.episodeAlias === episodeAlias && ACTIVE.includes(j.status),
    )
    if (active) return active

    const job = this.create(showAlias, episodeAlias)
    const saved = await this.findSavedKey(showAlias, episodeAlias)
    if (saved) {
      this.update(job, { status: 'ready', progress: 1, key: saved })
      return job
    }

    this.queue.push(job.id)
    this.pump()
    return job
  }

  private async findSavedKey(showAlias: string, episodeAlias: string): Promise<string | null> {
    for (const ext of [DOWNLOAD_EXT, 'mp3'] as const) {
      const key = episodeKey(showAlias, episodeAlias, ext)
      if (await objectExists(key)) return key
    }
    return null
  }

  private create(showAlias: string, episodeAlias: string): DownloadJob {
    const now = new Date().toISOString()
    const job: DownloadJob = {
      id: randomUUID(),
      showAlias,
      episodeAlias,
      title: null,
      status: 'queued',
      progress: 0,
      error: null,
      key: null,
      createdAt: now,
      updatedAt: now,
    }
    this.jobs.set(job.id, job)
    return job
  }

  private update(job: DownloadJob, patch: Partial<DownloadJob>): void {
    Object.assign(job, patch, { updatedAt: new Date().toISOString() })
  }

  private pump(): void {
    while (this.running < MAX_CONCURRENT && this.queue.length > 0) {
      const job = this.jobs.get(this.queue.shift()!)
      if (!job) continue
      this.running++
      void this.run(job).finally(() => {
        this.running--
        this.pump()
      })
    }
  }

  private async run(job: DownloadJob): Promise<void> {
    const workDir = await mkdtemp(path.join(tmpdir(), 'nts-dl-'))
    try {
      const episode = await fetchEpisode(job.showAlias, job.episodeAlias)
      if (!episode) throw new Error('Episode not found on NTS.')
      if (!episode.audioUrl) throw new Error('This episode has no audio on NTS yet.')
      this.update(job, { title: episode.title, status: 'downloading' })

      const { filePath } = await downloadAudio(episode.audioUrl, workDir, 'source', (p) =>
        this.update(job, { progress: p }),
      )

      this.update(job, { status: 'processing', progress: 0 })
      const output = path.join(workDir, `episode.${DOWNLOAD_EXT}`)
      await toStreamableM4a(filePath, output)

      const key = episodeKey(job.showAlias, job.episodeAlias, DOWNLOAD_EXT)
      this.update(job, { status: 'uploading', progress: 0 })
      await uploadFile(key, output, contentType(DOWNLOAD_EXT), (p) =>
        this.update(job, { progress: p }),
      )

      this.update(job, { status: 'ready', progress: 1, key })
      console.log(`[downloads] saved ${key}`)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(`[downloads] ${job.showAlias}/${job.episodeAlias} failed:`, message)
      this.update(job, { status: 'failed', error: message })
    } finally {
      await rm(workDir, { recursive: true, force: true })
    }
  }

  private prune(): void {
    const cutoff = Date.now() - FINISHED_TTL_MS
    for (const [id, job] of this.jobs) {
      if (!ACTIVE.includes(job.status) && Date.parse(job.updatedAt) < cutoff) this.jobs.delete(id)
    }
  }
}

const downloads = new Downloads()

export { downloads }
export type { JobStatus, DownloadJob }
