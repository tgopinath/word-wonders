import type { Lesson, VocabItem } from '../types'
import { CATEGORIES, categoryById } from './categories'
import { SPANISH } from './spanish'
import { TAMIL } from './tamil'
import { MORE_WORDS } from './moreWords'
import { ALPHABET, WORDS } from './words'

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

/** Words that have a custom animated SVG instead of the emoji fallback. */
const CUSTOM_ASSETS: Record<string, string> = {
  'fruits-apple': 'apple',
  'fruits-banana': 'banana',
}

export const LESSON_SIZE = 6

function build(): VocabItem[] {
  const out: VocabItem[] = []
  for (const cat of CATEGORIES) {
    if (cat.id === 'alphabets') {
      ALPHABET.forEach(([letter, example, emoji], i) => {
        out.push({
          id: `alphabets-${letter.toLowerCase()}`,
          word: letter,
          categoryId: 'alphabets',
          subcategory: i < 13 ? 'A to M' : 'N to Z',
          glyph: letter,
          animation: (['bounce', 'jump', 'spin', 'wiggle'] as const)[i % 4],
          pronunciation: letter,
          definition: `The letter ${letter}. ${letter} is for ${example}.`,
          sentence: `${letter} is for ${example}.`,
          hint: `${letter} is for ${example} ${emoji}`,
          scene: [letter, '➡️', emoji],
          level: 1,
          related: [],
          translations: { es: { word: SPANISH[`alphabets-${letter.toLowerCase()}`] } },
        })
      })
      continue
    }
    const rows = [...(WORDS[cat.id] ?? []), ...(MORE_WORDS[cat.id] ?? [])]
    rows.forEach(([word, emoji, animation, definition, sentence, hint, scene]) => {
      const id = `${cat.id}-${slug(word)}`
      out.push({
        id,
        word,
        categoryId: cat.id,
        subcategory: cat.name,
        emoji,
        asset: CUSTOM_ASSETS[id],
        animation,
        pronunciation: word,
        definition,
        sentence,
        hint: hint ?? definition,
        scene: (scene ?? `${emoji}`).split(' '),
        level: cat.level,
        related: [],
        translations: { es: { word: SPANISH[id] }, ...(TAMIL[id] ? { ta: { word: TAMIL[id] } } : {}) },
      })
    })
  }
  // related words: neighbours in the same category
  const byCat = groupBy(out, (w) => w.categoryId)
  for (const list of Object.values(byCat)) {
    list.forEach((w, i) => {
      w.related = [list[(i + 1) % list.length], list[(i + 2) % list.length], list[(i + list.length - 1) % list.length]]
        .filter((r) => r.id !== w.id)
        .map((r) => r.id)
    })
  }
  return out
}

function groupBy<T>(arr: T[], key: (t: T) => string): Record<string, T[]> {
  const r: Record<string, T[]> = {}
  for (const x of arr) (r[key(x)] ??= []).push(x)
  return r
}

export const VOCABULARY: VocabItem[] = build()
const BY_ID = new Map(VOCABULARY.map((w) => [w.id, w]))

export const wordById = (id: string) => BY_ID.get(id)
export const wordsInCategory = (catId: string) => VOCABULARY.filter((w) => w.categoryId === catId)

export function lessonsForCategory(catId: string): Lesson[] {
  const words = wordsInCategory(catId)
  const cat = categoryById(catId)
  const lessons: Lesson[] = []
  // Lessons of 6 words. A leftover of 4 or 5 words is its own lesson; a leftover of 1–3 joins the last lesson (7–9 words).
  const starts: number[] = []
  for (let i = 0; i < words.length; i += LESSON_SIZE) starts.push(i)
  if (starts.length > 1 && words.length - starts[starts.length - 1] < 4) starts.pop()
  starts.forEach((start, index) => {
    const end = index + 1 < starts.length ? starts[index + 1] : words.length
    lessons.push({
      id: `${catId}-L${index + 1}`,
      categoryId: catId,
      index,
      title: `${cat?.name ?? ''} ${index + 1}`,
      wordIds: words.slice(start, end).map((w) => w.id),
    })
  })
  return lessons
}

export function lessonById(id: string): Lesson | undefined {
  const m = id.match(/^(.*)-L(\d+)$/)
  if (!m) return undefined
  return lessonsForCategory(m[1]).find((l) => l.id === id)
}

/** Words whose English spelling appears in more than one category (Orange, Hot, Teacher…). */
const COUNT = new Map<string, number>()
for (const w of VOCABULARY) COUNT.set(w.word.toLowerCase(), (COUNT.get(w.word.toLowerCase()) ?? 0) + 1)
export const isAmbiguous = (w: VocabItem) => (COUNT.get(w.word.toLowerCase()) ?? 0) > 1
