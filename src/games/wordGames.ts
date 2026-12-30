import { CATEGORIES, categoryById } from '../data/categories'
import { isAmbiguous, lessonsForCategory, VOCABULARY, wordsInCategory } from '../data/vocabulary'
import type { Category, VocabItem } from '../types'
import { shuffle } from './findLogic'

/**
 * Pure logic for the word games (no React). Every game is built from the
 * existing vocabulary: a "set" is a category id, or "mix" for a random mix.
 */
export type WordGameId = BaseGameId | VariantGameId | SpanishGameId
type BaseGameId = 'listen' | 'picture' | 'shadow' | 'odd' | 'spell' | 'memory' | 'sort' | 'count'

/**
 * Ways to play: extra activities on the same engines. Each one has its own entry
 * (picked with the "Ways to play" buttons under its game) and its own best score.
 * - read: Listen engine, but the word is written, not spoken (for readers)
 * - first-letter: Picture Quiz engine, pick the letter the picture's name starts with
 * - shadow-name: Shadow engine, pick the name of the thing that makes the shadow
 * - odd-words: Odd One Out with written words only, no pictures
 * - spell-missing: Spell engine, one letter is missing
 * - memory-big: Memory Match with 8 pairs
 * - count-only / count-add / count-take / count-more: one kind of Count and Add question
 */
export type VariantGameId = 'read' | 'first-letter' | 'shadow-name' | 'odd-words' | 'spell-missing' | 'memory-big' | 'count-only' | 'count-add' | 'count-take' | 'count-more'
export const VARIANT_GAMES: VariantGameId[] = ['read', 'first-letter', 'shadow-name', 'odd-words', 'spell-missing', 'memory-big', 'count-only', 'count-add', 'count-take', 'count-more']

/** Spanish practice: the Listen, Picture Quiz, Shadow and Memory engines played with the Spanish names. */
export type SpanishGameId = 'es-listen' | 'es-picture' | 'es-memory' | 'es-read' | 'es-shadow'
export const SPANISH_GAMES: SpanishGameId[] = ['es-listen', 'es-picture', 'es-memory', 'es-read', 'es-shadow']
export const WORD_GAMES: WordGameId[] = ['listen', 'picture', 'shadow', 'odd', 'spell', 'memory', 'sort', 'count', ...VARIANT_GAMES, ...SPANISH_GAMES]
export const isSpanishGame = (g: WordGameId): g is SpanishGameId => g.startsWith('es-')

/** The engine (and word rules) a game uses. */
export const ENGINE: Record<WordGameId, BaseGameId | 'es-listen' | 'es-picture' | 'es-memory'> = {
  listen: 'listen', picture: 'picture', shadow: 'shadow', odd: 'odd', spell: 'spell', memory: 'memory', sort: 'sort', count: 'count',
  read: 'listen', 'first-letter': 'picture', 'shadow-name': 'shadow', 'odd-words': 'odd', 'spell-missing': 'spell', 'memory-big': 'memory',
  'count-only': 'count', 'count-add': 'count', 'count-take': 'count', 'count-more': 'count',
  'es-listen': 'es-listen', 'es-picture': 'es-picture', 'es-memory': 'es-memory', 'es-read': 'es-listen', 'es-shadow': 'es-picture',
}
/** The game card a game belongs to, and the ways to play listed under each card. */
export const FAMILY: Partial<Record<WordGameId, WordGameId[]>> = {
  listen: ['listen', 'read'],
  picture: ['picture', 'first-letter'],
  shadow: ['shadow', 'shadow-name'],
  odd: ['odd', 'odd-words'],
  spell: ['spell', 'spell-missing'],
  memory: ['memory', 'memory-big'],
  count: ['count', 'count-only', 'count-add', 'count-take', 'count-more'],
  'es-listen': ['es-listen', 'es-read'],
  'es-picture': ['es-picture', 'es-shadow'],
}
export const familyOf = (g: WordGameId): WordGameId[] => Object.values(FAMILY).find((f) => f!.includes(g)) ?? [g]
/** Pairs needed for a memory game. */
export const memoryPairs = (g: WordGameId, age?: string) => (g === 'memory-big' ? 8 : age === '3-5' ? 4 : 6)
/** The kinds of question a Count and Add game asks. */
export const COUNT_KINDS: Partial<Record<WordGameId, CountKind[]>> = { 'count-only': ['count'], 'count-add': ['add'], 'count-take': ['take'], 'count-more': ['more'] }
/** The name a game shows and speaks for a word: Spanish in the Spanish games, English otherwise. */
export const nameIn = (game: WordGameId, w: VocabItem) => (isSpanishGame(game) ? w.translations?.es?.word ?? w.word : w.word)

export const ROUNDS = 6

/** Categories that mean similar things; odd-one-out and sorting never pair two from one group. */
const GROUP: Record<string, string> = {
  animals: 'living', birds: 'living', insects: 'living', sea: 'living',
  fruits: 'food', vegetables: 'food', food: 'food',
  household: 'home', kitchen: 'home', everyday: 'home', school: 'home',
  nature: 'outside', weather: 'outside',
  colors: 'describe', emotions: 'describe', opposites: 'describe', actions: 'describe',
  shapes: 'symbols', numbers: 'symbols', alphabets: 'symbols',
  occupations: 'people', body: 'people',
  vehicles: 'vehicles', clothes: 'clothes', sports: 'sports', science: 'science',
}
export const sameGroup = (a: string, b: string) => GROUP[a] === GROUP[b]

/** Words a game can use: letters only make sense in some games, and spelling needs real words. */
export function eligible(g: WordGameId, w: VocabItem): boolean {
  // Spanish shadows need a picture with an outline
  if (g === 'es-shadow') return !!w.translations?.es && w.categoryId !== 'alphabets' && !!w.emoji
  // first letter: real English words with a picture
  // (not words whose first letter is silent or sounds like another: Knife, Write, Phone, Hourglass, One)
  if (g === 'first-letter') return w.categoryId !== 'alphabets' && /^[A-Za-z]/.test(w.word) && !/^(kn|wr|ph|gn|ps|hour|one\b)/i.test(w.word)
  const game = ENGINE[g]
  // Spanish games: every real word (letters are names of letters, not things to find)
  if (isSpanishGame(g)) return !!w.translations?.es && w.categoryId !== 'alphabets'
  if (game === 'spell') return w.categoryId !== 'alphabets' && /^[A-Za-z]{2,9}$/.test(w.word)
  // counting needs a picture you can line up: real objects, not letters, numbers, colours or ideas
  if (game === 'count') return !!w.emoji && !NOT_COUNTABLE.has(w.categoryId) && [...w.emoji].length <= 3
  if (game === 'picture' || game === 'shadow' || game === 'sort' || game === 'odd') {
    if (game !== 'picture' && game !== 'odd' && w.categoryId === 'alphabets') return false
    if (game === 'shadow' && !w.emoji) return false
    return !isAmbiguous(w) || game === 'picture'
  }
  return true
}

export function categoriesFor(game: WordGameId): Category[] {
  return CATEGORIES.filter((c) => wordsInCategory(c.id).filter((w) => eligible(game, w)).length >= 4)
}

/* ---------- Word sets: what a game is played on ---------- */

/**
 * A word set is a category, one lesson of a category ("Fruits 2"), all words of
 * a level, the words that start with one letter, or "mix". Every game × set
 * pair that has enough words is a separate activity (see tools/activities.mjs).
 */
export type SetKind = 'mix' | 'category' | 'group' | 'lesson' | 'level' | 'letter'
export interface WordSet { id: string; kind: SetKind; label: string; emoji: string; categoryId?: string; words: VocabItem[] }

export const LEVEL_NAMES = ['', 'Level 1 · Starter words', 'Level 2 · Explorer words', 'Level 3 · Champion words']

/** Big groups: related categories played together ("Living things" = animals, birds, insects, sea animals). */
export const GROUP_SETS: { id: string; label: string; emoji: string }[] = [
  { id: 'living', label: 'Living things', emoji: '🐾' },
  { id: 'food', label: 'All the food', emoji: '🍽️' },
  { id: 'home', label: 'Home and school', emoji: '🏠' },
  { id: 'outside', label: 'Outdoors and weather', emoji: '🏞️' },
  { id: 'describe', label: 'Doing and feeling words', emoji: '✨' },
  { id: 'symbols', label: 'Shapes, colours and numbers', emoji: '🔷' },
  { id: 'people', label: 'People and the body', emoji: '🧒' },
]

let SETS: WordSet[] | null = null
export function allSets(): WordSet[] {
  if (SETS) return SETS
  const real = VOCABULARY.filter((w) => w.categoryId !== 'alphabets')
  const out: WordSet[] = [{ id: 'mix', kind: 'mix', label: 'Mix of everything', emoji: '🎲', words: real }]
  for (const c of CATEGORIES) out.push({ id: c.id, kind: 'category', label: c.name, emoji: c.emoji, categoryId: c.id, words: wordsInCategory(c.id) })
  for (const g of GROUP_SETS) out.push({ id: `group-${g.id}`, kind: 'group', label: g.label, emoji: g.emoji, words: real.filter((w) => GROUP[w.categoryId] === g.id) })
  for (const c of CATEGORIES) {
    for (const l of lessonsForCategory(c.id)) {
      out.push({ id: l.id, kind: 'lesson', label: `${c.name} · Part ${l.index + 1}`, emoji: c.emoji, categoryId: c.id, words: l.wordIds.map((id) => VOCABULARY.find((w) => w.id === id)!) })
    }
  }
  for (const lv of [1, 2, 3]) out.push({ id: `level-${lv}`, kind: 'level', label: LEVEL_NAMES[lv], emoji: ['', '🌱', '🌿', '🌳'][lv], words: real.filter((w) => w.level === lv) })
  for (const L of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    out.push({ id: `letter-${L.toLowerCase()}`, kind: 'letter', label: `Words that start with ${L}`, emoji: L, words: real.filter((w) => w.word.toUpperCase().startsWith(L)) })
  }
  SETS = out
  return out
}
export const setById = (id: string) => allSets().find((s) => s.id === id)

/** Which kinds of set make sense for a game: letter sets are English phonics; odd/sort/count need categories or pictures. */
function kindAllowed(game: WordGameId, kind: SetKind): boolean {
  if (kind !== 'letter') return true
  // every word in a letter set starts with the same letter, so "first letter" makes no sense there
  if (game === 'first-letter' || isSpanishGame(game)) return false
  const e = ENGINE[game]
  return e === 'listen' || e === 'picture' || e === 'shadow' || e === 'spell' || e === 'memory'
}

/** Categories that can be the "main" group of an odd-one-out or sorting round for a set, with the words to use. */
function mainGroups(game: 'odd' | 'sort' | 'odd-words', set: string): { cat: Category; words: VocabItem[] }[] {
  const need = game === 'sort' ? 4 : 3
  const cats = categoriesFor(game)
  const ws = set === 'mix' ? null : setById(set)
  return cats
    .map((cat) => ({ cat, words: (ws ? ws.words.filter((w) => w.categoryId === cat.id) : wordsInCategory(cat.id)).filter((w) => eligible(game, w)) }))
    .filter((g) => g.words.length >= need && cats.some((o) => o.id !== g.cat.id && !sameGroup(o.id, g.cat.id)))
}

/** Every set a game can be played on (enough words, sensible kind). */
export function setsFor(game: WordGameId): WordSet[] {
  return allSets().filter((s) => {
    if (!kindAllowed(game, s.kind)) return false
    if (game === 'odd' || game === 'odd-words' || game === 'sort') return mainGroups(game, s.id).length > 0
    const words = distinctPics(distinct(s.words.filter((w) => eligible(game, w)), (w) => nameIn(game, w)))
    if (game === 'first-letter') return words.length >= 4 && new Set(words.map(firstLetter)).size >= 2
    return words.length >= (game === 'memory-big' ? 8 : game === 'memory' || game === 'es-memory' ? 6 : 4)
  })
}

/** The word pool for a game and set ("mix" = 12 random words from every category). */
export function poolFor(game: WordGameId, set: string, rand = Math.random): VocabItem[] {
  if (set === 'mix') return shuffle(VOCABULARY.filter((w) => eligible(game, w) && w.categoryId !== 'alphabets'), rand).slice(0, 12)
  return (setById(set)?.words ?? []).filter((w) => eligible(game, w))
}

export const setLabel = (set: string) => setById(set)?.label ?? set
/** The category whose colours a set uses (its own category, or none for mixes, levels and letters). */
export const setCategory = (set: string) => { const c = setById(set)?.categoryId; return c ? categoryById(c) : undefined }

/** No two options in a round may share a name (Orange the fruit vs the colour; el corazón the body part vs the shape). */
function distinct(words: VocabItem[], name: (w: VocabItem) => string = (w) => w.word): VocabItem[] {
  const seen = new Set<string>()
  return words.filter((w) => { const k = name(w).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
}
/** The picture a word shows. Some words share one (Sad and Cry 😢, Pan and Cook 🍳). */
export const pictureOf = (w: VocabItem) => w.emoji ?? w.glyph ?? w.word
/** …so no two options in a round may share a picture either. */
export const distinctPics = (words: VocabItem[]) => distinct(words, pictureOf)
export const firstLetter = (w: VocabItem) => w.word.charAt(0).toUpperCase()

export interface ChoiceRound { target: VocabItem; options: VocabItem[]; otherCat?: Category; mainCat?: Category }

/** Listen / picture / shadow: one target per round, 3 distractors from the pool (then from anywhere). */
export function choiceRounds(game: WordGameId, pool: VocabItem[], rand = Math.random, n = ROUNDS, optionCount = 4): ChoiceRound[] {
  const targets = distinctPics(distinct(shuffle(pool, rand), (w) => nameIn(game, w))).slice(0, Math.min(n, pool.length))
  return targets.map((target) => {
    const near = shuffle(pool.filter((w) => w.id !== target.id), rand)
    const far = shuffle(VOCABULARY.filter((w) => eligible(game, w) && w.categoryId === target.categoryId && w.id !== target.id), rand)
    const anywhere = shuffle(VOCABULARY.filter((w) => eligible(game, w) && w.id !== target.id), rand)
    const opts = distinctPics(distinct([target, ...near, ...far, ...anywhere], (w) => nameIn(game, w))).slice(0, optionCount)
    return { target, options: shuffle(opts, rand) }
  })
}

export interface LetterRound { target: VocabItem; letters: string[] }
/** First letter: which letter does the picture's name start with? The right letter plus three others. */
export function letterRounds(pool: VocabItem[], rand = Math.random, n = ROUNDS): LetterRound[] {
  const targets = distinctPics(distinct(shuffle(pool, rand))).slice(0, n)
  return targets.map((target) => {
    const right = firstLetter(target)
    // decoys: first letters of other words in the set first (so they are real choices), then any letter
    const near = shuffle([...new Set(pool.map(firstLetter))].filter((l) => l !== right), rand)
    const any = shuffle('ABCDEFGHIJKLMNOPRSTW'.split('').filter((l) => l !== right && !near.includes(l)), rand)
    return { target, letters: shuffle([right, ...[...near, ...any].slice(0, 3)], rand) }
  })
}

/** Odd one out: three words from one category and one from an unrelated category. */
export function oddRounds(set: string, rand = Math.random, n = ROUNDS): ChoiceRound[] {
  const cats = categoriesFor('odd')
  const groups = mainGroups('odd', set).filter((g) => distinctPics(distinct(g.words)).length >= 3)
  const rounds: ChoiceRound[] = []
  for (let r = 0; r < n; r++) {
    const g = groups[Math.floor(rand() * groups.length)]
    const main = g.cat
    const others = cats.filter((c) => c.id !== main.id && !sameGroup(c.id, main.id))
    const other = others[Math.floor(rand() * others.length)]
    const three = distinctPics(distinct(shuffle(g.words, rand))).slice(0, 3)
    const odd = shuffle(wordsInCategory(other.id).filter((w) => eligible('odd', w) && !three.some((t) => t.word.toLowerCase() === w.word.toLowerCase() || pictureOf(t) === pictureOf(w))), rand)[0]
    rounds.push({ target: odd, options: shuffle([...three, odd], rand), mainCat: main, otherCat: other })
  }
  return rounds
}

/** Spelling: the letters of the word plus a few decoys for older children. */
export function spellTiles(word: string, decoys: number, rand = Math.random): { id: number; ch: string }[] {
  const letters = word.toUpperCase().split('')
  const pool = 'ABCDEFGHIJKLMNOPRSTUW'.split('').filter((c) => !letters.includes(c))
  const extra = shuffle(pool, rand).slice(0, decoys)
  return shuffle([...letters, ...extra], rand).map((ch, id) => ({ id, ch }))
}

/** Missing letter: one letter of the word is hidden; the right letter plus three decoys to choose from. */
export function missingLetter(word: string, rand = Math.random): { index: number; options: string[] } {
  const letters = word.toUpperCase().split('')
  const index = Math.floor(rand() * letters.length)
  const right = letters[index]
  const decoys = shuffle('ABCDEFGHIJKLMNOPRSTUW'.split('').filter((c) => c !== right), rand).slice(0, 3)
  return { index, options: shuffle([right, ...decoys], rand) }
}

export interface MemoryCard { key: string; wordId: string; face: 'picture' | 'word' }
/** Memory: each word becomes a picture card and a word card. */
export function memoryDeck(pool: VocabItem[], pairs: number, rand = Math.random, name: (w: VocabItem) => string = (w) => w.word): MemoryCard[] {
  const words = distinctPics(distinct(shuffle(pool, rand), name)).slice(0, pairs)
  return shuffle(words.flatMap((w) => [
    { key: `${w.id}:p`, wordId: w.id, face: 'picture' as const },
    { key: `${w.id}:w`, wordId: w.id, face: 'word' as const },
  ]), rand)
}

/** Sorting: the set's category plus one unrelated category, four words from each. */
export function sortSetup(set: string, rand = Math.random): { cats: [Category, Category]; items: VocabItem[] } {
  const cats = categoriesFor('sort')
  const groups = mainGroups('sort', set).filter((g) => distinctPics(distinct(g.words)).length >= 4)
  const g = groups[Math.floor(rand() * groups.length)]
  const a = g.cat
  const others = cats.filter((c) => c.id !== a.id && !sameGroup(c.id, a.id))
  const b = others[Math.floor(rand() * others.length)]
  const first = distinctPics(distinct(shuffle(g.words, rand))).slice(0, 4)
  const second = distinctPics(distinct(shuffle(wordsInCategory(b.id).filter((w) => eligible('sort', w) && !first.some((f) => f.word.toLowerCase() === w.word.toLowerCase() || pictureOf(f) === pictureOf(w))), rand))).slice(0, 4)
  return { cats: [a, b], items: shuffle([...first, ...second], rand) }
}

/** Stars for one answer: 2 on the first try, 1 after a mistake. */
export const roundStars = (mistakes: number) => (mistakes === 0 ? 2 : 1)

/* ---------- Count and Add (maths with the word pictures) ---------- */

const NOT_COUNTABLE = new Set(['alphabets', 'numbers', 'colors', 'shapes', 'emotions', 'actions', 'opposites', 'weather'])
export const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']

export type CountKind = 'count' | 'add' | 'take' | 'more'
export interface CountRound { kind: CountKind; item: VocabItem; item2?: VocabItem; a: number; b: number; answer: number; options: number[] }

/** Biggest number used, by age: 3–5 up to 5, 6–8 up to 10, 9–10 up to 20. */
export const countMax = (age: string) => (age === '3-5' ? 5 : age === '6-8' ? 10 : 20)

/** Six rounds mixing: count the pictures, add two groups, take some away, which group has more. */
export function countRounds(pool: VocabItem[], age: string, rand = Math.random, n = ROUNDS, only?: CountKind[]): CountRound[] {
  const max = countMax(age)
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1))
  const kinds: CountKind[] = only ?? (age === '3-5' ? ['count', 'count', 'more', 'add', 'count', 'more'] : ['count', 'add', 'more', 'take', 'add', 'take'])
  const opts = (answer: number) => {
    const set = new Set([answer])
    while (set.size < 3) { const d = int(1, 3) * (rand() < 0.5 ? -1 : 1); const v = answer + d; if (v >= 0 && v <= max) set.add(v) }
    return shuffle([...set], rand)
  }
  const out: CountRound[] = []
  for (let i = 0; i < n; i++) {
    const kind = kinds[i % kinds.length]
    const [item, item2] = shuffle(pool, rand)
    if (kind === 'count') { const a = int(1, max); out.push({ kind, item, a, b: 0, answer: a, options: opts(a) }) }
    else if (kind === 'add') { const a = int(1, max - 1), b = int(1, max - a); out.push({ kind, item, a, b, answer: a + b, options: opts(a + b) }) }
    else if (kind === 'take') { const a = int(2, max), b = int(1, a - 1); out.push({ kind, item, a, b, answer: a - b, options: opts(a - b) }) }
    else { let a = int(1, max), b = int(1, max); while (b === a) b = int(1, max); out.push({ kind, item, item2: item2 ?? item, a, b, answer: a > b ? 0 : 1, options: [0, 1] }) }
  }
  return out
}
