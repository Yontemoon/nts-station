// The key for an episode wherever something is stored per episode.
function episodeId(showAlias: string, episodeAlias: string): string {
  return `${showAlias}/${episodeAlias}`
}

// Safe to split on the slash: aliases are URL path segments on nts.live, so they can't contain one.
function parseEpisodeId(id: string): { showAlias: string; episodeAlias: string } {
  const [showAlias, episodeAlias] = id.split('/')
  return { showAlias, episodeAlias }
}

export { episodeId, parseEpisodeId }
