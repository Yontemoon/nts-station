import { spawn } from 'child_process'
import { existsSync } from 'fs'

const YTDLP = process.env.YTDLP_PATH || 'yt-dlp'
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg'

const PROGRESS_PREFIX = 'PROGRESS '
const FILEPATH_PREFIX = 'FILEPATH '

// Two-hour mixes over HLS take a few minutes; anything far past that is stuck.
const DOWNLOAD_TIMEOUT_MS = 30 * 60 * 1000

type DownloadedAudio = { filePath: string }

/** Downloads the best audio track as-is; see toStreamableM4a for the final file. */
function downloadAudio(
  url: string,
  outDir: string,
  baseName: string,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<DownloadedAudio> {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      YTDLP,
      [
        '-f',
        'bestaudio',
        '--no-playlist',
        '--no-warnings',
        '--newline',
        '--progress',
        '--progress-template',
        `download:${PROGRESS_PREFIX}%(progress._percent_str)s`,
        '--print',
        `after_move:${FILEPATH_PREFIX}%(filepath)s`,
        '-o',
        `${outDir}/${baseName}.%(ext)s`,
        // "--" stops a crafted URL from being read as a yt-dlp option.
        '--',
        url,
      ],
      { signal },
    )

    let filePath: string | null = null
    let stderr = ''
    const timer = setTimeout(() => proc.kill('SIGKILL'), DOWNLOAD_TIMEOUT_MS)

    proc.stdout.setEncoding('utf8')
    proc.stdout.on('data', (chunk: string) => {
      for (const line of chunk.split('\n')) {
        if (line.startsWith(PROGRESS_PREFIX)) {
          const percent = Number.parseFloat(line.slice(PROGRESS_PREFIX.length))
          if (Number.isFinite(percent)) onProgress(percent / 100)
        } else if (line.startsWith(FILEPATH_PREFIX)) {
          filePath = line.slice(FILEPATH_PREFIX.length).trim()
        }
      }
    })
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString()
    })

    proc.on('error', (err) => {
      clearTimeout(timer)
      const notFound = (err as NodeJS.ErrnoException).code === 'ENOENT'
      reject(notFound ? new Error('yt-dlp is not installed on the server.') : err)
    })
    proc.on('close', (code) => {
      clearTimeout(timer)
      if (code !== 0) {
        const reason = stderr.split('\n').find((l) => l.startsWith('ERROR:'))
        reject(new Error(reason?.replace('ERROR: ', '') ?? `yt-dlp exited with code ${code}`))
        return
      }
      if (!filePath || !existsSync(filePath)) {
        reject(new Error('yt-dlp finished but the audio file is missing.'))
        return
      }
      resolve({ filePath })
    })
  })
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn(FFMPEG, ['-v', 'error', '-y', ...args])
    let stderr = ''
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString()
    })
    proc.on('error', (err) => {
      const notFound = (err as NodeJS.ErrnoException).code === 'ENOENT'
      reject(notFound ? new Error('ffmpeg is not installed on the server.') : err)
    })
    proc.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(stderr.trim() || `ffmpeg exited with ${code}`)),
    )
  })
}

/**
 * Writes a plain (non-fragmented) .m4a with the index at the front, so the file
 * plays and seeks straight from S3 via range requests. yt-dlp skips its own
 * post-processing when the download is already .m4a, so this runs ffmpeg directly.
 * AAC (all of SoundCloud) is copied; anything else is encoded once.
 */
async function toStreamableM4a(input: string, output: string): Promise<void> {
  const base = ['-i', input, '-vn', '-map_metadata', '-1']
  const tail = ['-movflags', '+faststart', '-f', 'ipod', output]
  try {
    await runFfmpeg([...base, '-c:a', 'copy', ...tail])
  } catch {
    await runFfmpeg([...base, '-c:a', 'aac', '-b:a', '192k', ...tail])
  }
}

export { downloadAudio, toStreamableM4a }
export type { DownloadedAudio }
