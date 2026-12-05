// Episodes live at "{show}/{episode}.{ext}". Older downloads are .mp3; new ones
// keep the source AAC as .m4a. Anything else in the bucket isn't an episode.

const ALIAS = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const EPISODE_KEY = /^([a-z0-9-]+)\/([a-z0-9-]+)\.(mp3|m4a)$/

export type AudioExt = 'mp3' | 'm4a'

export const DOWNLOAD_EXT: AudioExt = 'm4a'

export type LibraryItem = {
  showAlias: string
  episodeAlias: string
  key: string
  size: number
  savedAt: string
}

export function isAlias(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 200 && ALIAS.test(value)
}

export function episodeKey(showAlias: string, episodeAlias: string, ext: AudioExt): string {
  return `${showAlias}/${episodeAlias}.${ext}`
}

export function parseEpisodeKey(key: string): { showAlias: string; episodeAlias: string } | null {
  const match = EPISODE_KEY.exec(key)
  return match ? { showAlias: match[1], episodeAlias: match[2] } : null
}

export function contentType(ext: AudioExt): string {
  return ext === 'mp3' ? 'audio/mpeg' : 'audio/mp4'
}
