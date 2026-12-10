import { expect, it } from 'vitest'
import { episodeId, parseEpisodeId } from './episode-id'

it('parseEpisodeId undoes episodeId', () => {
  const aliases = { showAlias: 'morning-mix', episodeAlias: 'morning-mix-5th-december-2026' }
  expect(parseEpisodeId(episodeId(aliases.showAlias, aliases.episodeAlias))).toEqual(aliases)
})
