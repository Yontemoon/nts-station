import { execFile } from 'child_process'
import { existsSync } from 'fs'
import type { ResolvedStream } from '../../preload/index.d'

// Apps launched from Finder/Dock don't inherit the shell PATH, so Homebrew's
// bin directories have to be checked explicitly.
const YTDLP_CANDIDATES = [
  process.env.YTDLP_PATH,
  '/opt/homebrew/bin/yt-dlp',
  '/usr/local/bin/yt-dlp',
  '/usr/bin/yt-dlp'
]

const ALLOWED_HOSTS = ['soundcloud.com', 'mixcloud.com']

// Signed SoundCloud URLs last longer than this, but staying well under their
// expiry means a cached URL never dies halfway through an episode's first load.
const CACHE_TTL_MS = 10 * 60 * 1000
const RESOLVE_TIMEOUT_MS = 30_000

type YtDlpFormat = {
  url: string
  protocol?: string
  acodec?: string
  vcodec?: string
  abr?: number | null
  tbr?: number | null
}

type YtDlpInfo = {
  duration?: number | null
  formats?: YtDlpFormat[]
}

const cache = new Map<string, { stream: ResolvedStream; expiresAt: number }>()
const inFlight = new Map<string, Promise<ResolvedStream>>()

function findYtDlp(): string {
  return YTDLP_CANDIDATES.find((p): p is string => !!p && existsSync(p)) ?? 'yt-dlp'
}

// The URL comes from the renderer and is handed to a subprocess, so only
// accept the hosts NTS actually publishes episodes on.
function assertAllowed(audioUrl: string): void {
  let host: string
  try {
    const url = new URL(audioUrl)
    if (url.protocol !== 'https:') throw new Error()
    host = url.hostname
  } catch {
    throw new Error('Not a valid episode link.')
  }
  if (!ALLOWED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
    throw new Error(`Can't play episodes from ${host} yet.`)
  }
}

function runYtDlp(audioUrl: string): Promise<YtDlpInfo> {
  return new Promise((resolve, reject) => {
    execFile(
      findYtDlp(),
      // "--" stops a crafted URL from being read as a yt-dlp option.
      ['-J', '--no-playlist', '--no-warnings', '--', audioUrl],
      { timeout: RESOLVE_TIMEOUT_MS, maxBuffer: 32 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
            reject(new Error('yt-dlp is not installed. Install it with `brew install yt-dlp`.'))
          } else if (err.killed) {
            reject(new Error('Timed out finding the episode stream.'))
          } else {
            const reason = stderr.split('\n').find((l) => l.startsWith('ERROR:'))
            reject(
              new Error(reason?.replace('ERROR: ', '') ?? 'Could not find the episode stream.')
            )
          }
          return
        }
        try {
          resolve(JSON.parse(stdout) as YtDlpInfo)
        } catch {
          reject(new Error('yt-dlp returned unreadable output.'))
        }
      }
    )
  })
}

const isAudio = (f: YtDlpFormat): boolean =>
  !!f.url && f.acodec !== 'none' && (!f.vcodec || f.vcodec === 'none')
const bitrate = (f: YtDlpFormat): number => f.abr ?? f.tbr ?? 0

// Progressive files play natively and seek with plain range requests, so they
// win over HLS when a host offers both.
export function pickFormat(formats: YtDlpFormat[]): Pick<ResolvedStream, 'url' | 'kind'> | null {
  const audio = formats.filter(isAudio).sort((a, b) => bitrate(b) - bitrate(a))
  const progressive = audio.find((f) => f.protocol === 'https' || f.protocol === 'http')
  if (progressive) return { url: progressive.url, kind: 'progressive' }
  const hls = audio.find((f) => f.protocol?.startsWith('m3u8'))
  if (hls) return { url: hls.url, kind: 'hls' }
  return null
}

async function resolveFresh(audioUrl: string): Promise<ResolvedStream> {
  const info = await runYtDlp(audioUrl)
  const picked = pickFormat(info.formats ?? [])
  if (!picked) throw new Error('No playable audio found for this episode.')
  return { ...picked, duration: info.duration ?? null }
}

export async function resolveEpisodeStream(
  audioUrl: string,
  { fresh = false }: { fresh?: boolean } = {}
): Promise<ResolvedStream> {
  assertAllowed(audioUrl)

  const cached = cache.get(audioUrl)
  if (!fresh && cached && cached.expiresAt > Date.now()) return cached.stream

  // Double-clicking play shouldn't spawn two yt-dlp processes.
  const pending = inFlight.get(audioUrl)
  if (pending) return pending

  const promise = resolveFresh(audioUrl)
    .then((stream) => {
      cache.set(audioUrl, { stream, expiresAt: Date.now() + CACHE_TTL_MS })
      return stream
    })
    .finally(() => inFlight.delete(audioUrl))
  inFlight.set(audioUrl, promise)
  return promise
}
