import { CATEGORIES, categoryById } from '../data/categories'
import { isAmbiguous, lessonsForCategory, VOCABULARY, wordsInCategory } from '../data/vocabulary'
import type { Category, VocabItem } from '../types'
import { shuffle } from './findLogic'

/**
 * Pure logic for the word games (no React). Every game is built from the
 * existing vocabulary: a "set" is a category id, or "mix" for a random mix.
 */
export type WordGameId = 'listen' | 'picture' | 'shadow' | 'odd' | 'spell' | 'memory' | 'sort' | 'count' | SpanishGameId

/** Spanish practice: the Listen, Picture Quiz and Memory engines played with the Spanish names. */
export type SpanishGameId = 'es-listen' | 'es-picture' | 'es-memory'
export const SPANISH_GAMES: SpanishGameId[] = ['es-listen', 'es-picture', 'es-memory']
export const WORD_GAMES: WordGameId[] = ['listen', 'picture', 'shadow', 'odd', 'spell', 'memory', 'sort', 'count', ...SPANISH_GAMES]
export const isSpanishGame = (g: WordGameId): g is SpanishGameId => g.startsWith('es-')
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
export function eligible(game: WordGameId, w: VocabItem): boolean {
  // Spanish games: every real word (letters are names of letters, not things to find)
  if (isSpanishGame(game)) return !!w.translations?.es && w.categoryId !== 'alphabets'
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
export type SetKind = 'mix' | 'category' | 'lesson' | 'level' | 'letter'
export interface WordSet { id: string; kind: SetKind; label: string; emoji: string; categoryId?: string; words: VocabItem[] }

export const LEVEL_NAMES = ['', 'Level 1 · Starter words', 'Level 2 · Explorer words', 'Level 3 · Champion words']

let SETS: WordSet[] | null = null
export function allSets(): WordSet[] {
  if (SETS) return SETS
  const real = VOCABULARY.filter((w) => w.categoryId !== 'alphabets')
  const out: WordSet[] = [{ id: 'mix', kind: 'mix', label: 'Mix of everything', emoji: '🎲', words: real }]
  for (const c of CATEGORIES) out.push({ id: c.id, kind: 'category', label: c.name, emoji: c.emoji, categoryId: c.id, words: wordsInCategory(c.id) })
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
  return game === 'listen' || game === 'picture' || game === 'shadow' || game === 'spell' || game === 'memory'
}

/** Categories that can be the "main" group of an odd-one-out or sorting round for a set, with the words to use. */
function mainGroups(game: 'odd' | 'sort', set: string): { cat: Category; words: VocabItem[] }[] {
  const need = game === 'odd' ? 3 : 4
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
    if (game === 'odd' || game === 'sort') return mainGroups(game, s.id).length > 0
    const words = distinct(s.words.filter((w) => eligible(game, w)), (w) => nameIn(game, w))
    return words.length >= (game === 'memory' || game === 'es-memory' ? 6 : 4)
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

export interface ChoiceRound { target: VocabItem; options: VocabItem[]; otherCat?: Category; mainCat?: Category }

/** Listen / picture / shadow: one target per round, 3 distractors from the pool (then from anywhere). */
export function choiceRounds(game: WordGameId, pool: VocabItem[], rand = Math.random, n = ROUNDS, optionCount = 4): ChoiceRound[] {
  const targets = distinct(shuffle(pool, rand), (w) => nameIn(game, w)).slice(0, Math.min(n, pool.length))
  return targets.map((target) => {
    const near = shuffle(pool.filter((w) => w.id !== target.id), rand)
    const far = shuffle(VOCABULARY.filter((w) => eligible(game, w) && w.categoryId === target.categoryId && w.id !== target.id), rand)
    const opts = distinct([target, ...near, ...far], (w) => nameIn(game, w)).slice(0, optionCount)
    return { target, options: shuffle(opts, rand) }
  })
}

/** Odd one out: three words from one category and one from an unrelated category. */
export function oddRounds(set: string, rand = Math.random, n = ROUNDS): ChoiceRound[] {
  const cats = categoriesFor('odd')
  const groups = mainGroups('odd', set)
  const rounds: ChoiceRound[] = []
  for (let r = 0; r < n; r++) {
    const g = groups[Math.floor(rand() * groups.length)]
    const main = g.cat
    const others = cats.filter((c) => c.id !== main.id && !sameGroup(c.id, main.id))
    const other = others[Math.floor(rand() * others.length)]
    const three = distinct(shuffle(g.words, rand)).slice(0, 3)
    const odd = shuffle(wordsInCategory(other.id).filter((w) => eligible('odd', w) && !three.some((t) => t.word.toLowerCase() === w.word.toLowerCase())), rand)[0]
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

export interface MemoryCard { key: string; wordId: string; face: 'picture' | 'word' }
/** Memory: each word becomes a picture card and a word card. */
export function memoryDeck(pool: VocabItem[], pairs: number, rand = Math.random, name: (w: VocabItem) => string = (w) => w.word): MemoryCard[] {
  const words = distinct(shuffle(pool, rand), name).slice(0, pairs)
  return shuffle(words.flatMap((w) => [
    { key: `${w.id}:p`, wordId: w.id, face: 'picture' as const },
    { key: `${w.id}:w`, wordId: w.id, face: 'word' as const },
  ]), rand)
}

/** Sorting: the set's category plus one unrelated category, four words from each. */
export function sortSetup(set: string, rand = Math.random): { cats: [Category, Category]; items: VocabItem[] } {
  const cats = categoriesFor('sort')
  const groups = mainGroups('sort', set)
  const g = groups[Math.floor(rand() * groups.length)]
  const a = g.cat
  const others = cats.filter((c) => c.id !== a.id && !sameGroup(c.id, a.id))
  const b = others[Math.floor(rand() * others.length)]
  const first = distinct(shuffle(g.words, rand)).slice(0, 4)
  const second = distinct(shuffle(wordsInCategory(b.id).filter((w) => eligible('sort', w) && !first.some((f) => f.word.toLowerCase() === w.word.toLowerCase())), rand)).slice(0, 4)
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
export function countRounds(pool: VocabItem[], age: string, rand = Math.random, n = ROUNDS): CountRound[] {
  const max = countMax(age)
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1))
  const kinds: CountKind[] = age === '3-5' ? ['count', 'count', 'more', 'add', 'count', 'more'] : ['count', 'add', 'more', 'take', 'add', 'take']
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
