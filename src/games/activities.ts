import { CATEGORIES } from '../data/categories'
import { EPISODES } from '../data/episodes'
import { GAMES } from '../data/games'
import { SONGS } from '../data/songs'
import { STORIES } from '../data/stories'
import { lessonsForCategory } from '../data/vocabulary'
import { setsFor, WORD_GAMES } from './wordGames'

/**
 * Distinct activities a child can start. One activity = one thing with its own
 * entry and its own saved best score: a word game on one word set, one Find the
 * Object lesson (plus revision), one storybook, one song, one Watch episode. Ways to play (Read and
 * Find, Missing Letter…) are separate games with their own sets. Fresh rounds inside an
 * activity are not counted. tools/activities.mjs prints this.
 */
export function countActivities() {
  const byGame = WORD_GAMES.map((g) => {
    const sets = setsFor(g)
    const kinds: Record<string, number> = {}
    for (const s of sets) kinds[s.kind] = (kinds[s.kind] ?? 0) + 1
    return { game: g, name: GAMES.find((x) => x.id === g)?.name ?? g, sets: sets.length, kinds }
  })
  const wordGames = byGame.reduce((n, g) => n + g.sets, 0)
  const findLessons = CATEGORIES.reduce((n, c) => n + lessonsForCategory(c.id).length, 0) + 1 // + revision
  const total = wordGames + findLessons + STORIES.length + SONGS.length + EPISODES.length
  /** The app address (hash route) of every activity, for the checks that open each one. */
  const list = [
    ...WORD_GAMES.flatMap((g) => setsFor(g).map((s) => `/play/${g}/${s.id}`)),
    ...CATEGORIES.flatMap((c) => lessonsForCategory(c.id).map((l) => `/play/find/${l.id}`)), '/play/find/review',
    ...STORIES.map((s) => `/stories/${s.id}`),
    ...SONGS.map((s) => `/songs/${s.id}`),
    ...EPISODES.map((e) => `/watch/${e.id}`),
  ]
  return { byGame, wordGames, findLessons, stories: STORIES.length, songs: SONGS.length, episodes: EPISODES.length, total, list }
}
