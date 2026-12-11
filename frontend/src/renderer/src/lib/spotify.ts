// What NTS puts in place of an artist or title it doesn't know. "Untitled" isn't here
// because plenty of real tracks are called that.
const PLACEHOLDER = /^(id|\?+|unknown( (artist|track|title))?|unreleased)$/i

function isKnown(value: string): boolean {
  return value.trim() !== '' && !PLACEHOLDER.test(value.trim())
}

/** null when the track isn't identified well enough to search for. */
function spotifySearchUrl({ artist, title }: { artist: string; title: string }): string | null {
  if (!isKnown(artist) || !isKnown(title)) return null
  const query = `${artist.trim()} ${title.trim()}`
  return `https://open.spotify.com/search/${encodeURIComponent(query)}`
}

export { spotifySearchUrl }
