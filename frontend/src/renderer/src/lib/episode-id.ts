// The key for an episode wherever something is stored per episode.
function episodeId(showAlias: string, episodeAlias: string): string {
  return `${showAlias}/${episodeAlias}`
}

export { episodeId }
