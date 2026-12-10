import type { SessionUser } from '../../../preload/index.d'

// NTS accounts have no picture, so the avatar shows initials. Spread rather than
// indexed, so a name that starts with an emoji isn't cut in half.
function initials({ displayName, email }: Pick<SessionUser, 'displayName' | 'email'>): string {
  const words = displayName?.trim().split(/\s+/).filter(Boolean) ?? []
  if (words.length === 0) return [...email][0]?.toUpperCase() ?? '?'
  const ends = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]]
  return ends.map((word) => [...word][0].toUpperCase()).join('')
}

export { initials }
