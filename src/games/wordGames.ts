import { CATEGORIES, categoryById } from '../data/categories'
import { isAmbiguous, VOCABULARY, wordsInCategory } from '../data/vocabulary'
import type { Category, VocabItem } from '../types'
import { shuffle } from './findLogic'

/**
 * Pure logic for the word games (no React). Every game is built from the
 * existing vocabulary: a "set" is a category id, or "mix" for a random mix.
 */
export type WordGameId = 'listen' | 'picture' | 'shadow' | 'odd' | 'spell' | 'memory' | 'sort' | 'count'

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

/** The word pool for a game and set ("mix" = 12 random words from every category). */
export function poolFor(game: WordGameId, set: string, rand = Math.random): VocabItem[] {
  if (set === 'mix') return shuffle(VOCABULARY.filter((w) => eligible(game, w) && w.categoryId !== 'alphabets'), rand).slice(0, 12)
  return wordsInCategory(set).filter((w) => eligible(game, w))
}

export const setLabel = (set: string) => (set === 'mix' ? 'Mix of everything' : categoryById(set)?.name ?? set)

/** No two options in a round may share a spelling (Orange the fruit vs the colour). */
function distinct(words: VocabItem[]): VocabItem[] {
  const seen = new Set<string>()
  return words.filter((w) => { const k = w.word.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
}

export interface ChoiceRound { target: VocabItem; options: VocabItem[]; otherCat?: Category; mainCat?: Category }

/** Listen / picture / shadow: one target per round, 3 distractors from the pool (then from anywhere). */
export function choiceRounds(game: WordGameId, pool: VocabItem[], rand = Math.random, n = ROUNDS, optionCount = 4): ChoiceRound[] {
  const targets = shuffle(pool, rand).slice(0, Math.min(n, pool.length))
  return targets.map((target) => {
    const near = shuffle(pool.filter((w) => w.id !== target.id), rand)
    const far = shuffle(VOCABULARY.filter((w) => eligible(game, w) && w.categoryId === target.categoryId && w.id !== target.id), rand)
    const opts = distinct([target, ...near, ...far]).slice(0, optionCount)
    return { target, options: shuffle(opts, rand) }
  })
}

/** Odd one out: three words from one category and one from an unrelated category. */
export function oddRounds(set: string, rand = Math.random, n = ROUNDS): ChoiceRound[] {
  const cats = categoriesFor('odd')
  const rounds: ChoiceRound[] = []
  for (let r = 0; r < n; r++) {
    const main = set === 'mix' ? cats[Math.floor(rand() * cats.length)] : categoryById(set)!
    const others = cats.filter((c) => c.id !== main.id && !sameGroup(c.id, main.id))
    const other = others[Math.floor(rand() * others.length)]
    const three = shuffle(wordsInCategory(main.id).filter((w) => eligible('odd', w)), rand).slice(0, 3)
    const odd = shuffle(wordsInCategory(other.id).filter((w) => eligible('odd', w)), rand)[0]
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
export function memoryDeck(pool: VocabItem[], pairs: number, rand = Math.random): MemoryCard[] {
  const words = distinct(shuffle(pool, rand)).slice(0, pairs)
  return shuffle(words.flatMap((w) => [
    { key: `${w.id}:p`, wordId: w.id, face: 'picture' as const },
    { key: `${w.id}:w`, wordId: w.id, face: 'word' as const },
  ]), rand)
}

/** Sorting: the set's category plus one unrelated category, four words from each. */
export function sortSetup(set: string, rand = Math.random): { cats: [Category, Category]; items: VocabItem[] } {
  const cats = categoriesFor('sort')
  const a = set === 'mix' ? cats[Math.floor(rand() * cats.length)] : categoryById(set)!
  const others = cats.filter((c) => c.id !== a.id && !sameGroup(c.id, a.id))
  const b = others[Math.floor(rand() * others.length)]
  const pick = (c: Category) => shuffle(wordsInCategory(c.id).filter((w) => eligible('sort', w)), rand).slice(0, 4)
  return { cats: [a, b], items: shuffle([...pick(a), ...pick(b)], rand) }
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
