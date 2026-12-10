import { useEffect, useState } from 'react'
import { episodeId } from '@renderer/lib/episode-id'
import { fetchEpisode, type ShowEpisode } from '@renderer/lib/nts-shows'

// The library and saved positions only know aliases; titles and artwork come from NTS and are
// cached for the session so revisiting a page doesn't refetch every episode.
const cache = new Map<string, Promise<ShowEpisode | null>>()

function episodeMetadata(showAlias: string, episodeAlias: string): Promise<ShowEpisode | null> {
  const id = episodeId(showAlias, episodeAlias)
  let pending = cache.get(id)
  if (!pending) {
    pending = fetchEpisode(showAlias, episodeAlias).catch(() => null)
    cache.set(id, pending)
  }
  return pending
}

/** undefined while loading, null when NTS couldn't provide it. */
function useEpisodeMetadata(
  showAlias: string,
  episodeAlias: string
): ShowEpisode | null | undefined {
  const [meta, setMeta] = useState<ShowEpisode | null | undefined>(undefined)

  useEffect(() => {
    let cancelled = false
    void episodeMetadata(showAlias, episodeAlias).then((m) => !cancelled && setMeta(m))
    return () => {
      cancelled = true
    }
  }, [showAlias, episodeAlias])

  return meta
}

export { useEpisodeMetadata }
