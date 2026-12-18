// Data and game-logic checks: node tools/check.mjs (npm test). Loads the TypeScript modules through Vite.
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const load = (p) => server.ssrLoadModule(p)
let failures = 0
const ok = (cond, msg) => { if (!cond) { failures++; console.error('FAIL', msg) } }

try {
  const { VOCABULARY, wordById } = await load('/src/data/vocabulary.ts')
  const { TAMIL } = await load('/src/data/tamil.ts')
  const { STORIES } = await load('/src/data/stories.ts')
  const { SONGS } = await load('/src/data/songs.ts')
  const { parseMelody } = await load('/src/services/music.ts')
  const G = await load('/src/games/wordGames.ts')
  const { CATEGORIES } = await load('/src/data/categories.ts')
  const { GAMES } = await load('/src/data/games.ts')

  ok(VOCABULARY.length === 326, `326 words (got ${VOCABULARY.length})`)
  for (const id of Object.keys(TAMIL)) ok(!!wordById(id), `Tamil key ${id} is a real word`)
  for (const [id, ta] of Object.entries(TAMIL)) ok(/^[஀-௿ ]+$/.test(ta), `Tamil text for ${id} is Tamil script`)
  const withTa = VOCABULARY.filter((w) => w.translations?.ta).length
  console.log(`Tamil names: ${withTa} of ${VOCABULARY.length} words`)

  ok(STORIES.length >= 30, `at least 30 storybooks (got ${STORIES.length})`)
  for (const s of STORIES) {
    ok(s.pages.length >= 7, `${s.id} has 7+ pages`)
    for (const p of s.pages) {
      ok(p.text.length > 10 && !/undefined|\[\[/.test(p.text), `${s.id} page text is clean: ${p.text}`)
      for (const id of p.words) {
        const w = wordById(id)
        ok(w && new RegExp(`\\b${w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(p.text), `${s.id}: word ${id} appears in "${p.text}"`)
      }
    }
  }
  const pages = STORIES.reduce((n, s) => n + s.pages.length, 0)
  console.log(`Storybooks: ${STORIES.length}, ${pages} pages`)

  ok(SONGS.length >= 30, `at least 30 songs (got ${SONGS.length})`)
  for (const s of SONGS) for (const l of s.lines) {
    const notes = parseMelody(l.notes)
    ok(notes.length > 0 && notes.every((n) => (n.freq === null || (n.freq > 100 && n.freq < 1200)) && n.beats > 0), `${s.id} melody parses: ${l.notes}`)
    ok(l.scene.length > 0, `${s.id} line has a scene`)
  }
  console.log(`Songs: ${SONGS.length}`)

  const games = ['listen', 'picture', 'shadow', 'odd', 'spell', 'memory', 'sort']
  let sets = 0
  for (const g of games) {
    const cats = G.categoriesFor(g)
    ok(cats.length >= 15, `${g} offers 15+ categories (got ${cats.length})`)
    for (const set of ['mix', ...cats.map((c) => c.id)]) {
      sets++
      for (let rep = 0; rep < 20; rep++) {
        if (g === 'odd') {
          for (const r of G.oddRounds(set)) {
            ok(r.options.length === 4 && r.options.includes(r.target), `odd/${set} has 4 options incl. target`)
            ok(r.options.filter((o) => o.categoryId === r.mainCat.id).length === 3, `odd/${set}: three from main category`)
            ok(!G.sameGroup(r.mainCat.id, r.otherCat.id), `odd/${set}: unrelated odd category`)
            ok(new Set(r.options.map((o) => o.word.toLowerCase())).size === 4, `odd/${set}: distinct words`)
          }
        } else if (g === 'sort') {
          const s = G.sortSetup(set)
          ok(s.items.length === 8 && s.cats[0].id !== s.cats[1].id, `sort/${set}: 8 items, 2 baskets`)
          ok(s.items.every((w) => s.cats.some((c) => c.id === w.categoryId)), `sort/${set}: every item has a basket`)
          ok(new Set(s.items.map((w) => w.word.toLowerCase())).size === 8, `sort/${set}: distinct words`)
        } else if (g === 'memory') {
          const d = G.memoryDeck(G.poolFor(g, set), 6)
          ok(d.length === 12, `memory/${set}: 12 cards`)
          ok(new Set(d.map((c) => c.key)).size === 12, `memory/${set}: unique cards`)
        } else if (g === 'spell') {
          const pool = G.poolFor(g, set)
          ok(pool.length >= 4 && pool.every((w) => /^[A-Za-z]{2,9}$/.test(w.word)), `spell/${set}: spellable words`)
          const w = pool[0]
          const tiles = G.spellTiles(w.word, 3)
          ok(tiles.length === w.word.length + 3, `spell/${set}: tiles = letters + decoys`)
          const letters = tiles.map((t) => t.ch)
          ok(w.word.toUpperCase().split('').every((ch) => { const i = letters.indexOf(ch); if (i < 0) return false; letters.splice(i, 1); return true }), `spell/${set}: every letter available`)
        } else {
          const rounds = G.choiceRounds(g, G.poolFor(g, set))
          ok(rounds.length === 6, `${g}/${set}: 6 rounds (got ${rounds.length})`)
          for (const r of rounds) {
            ok(r.options.length === 4 && r.options.some((o) => o.id === r.target.id), `${g}/${set}: 4 options incl. target`)
            ok(new Set(r.options.map((o) => o.word.toLowerCase())).size === r.options.length, `${g}/${set}: no two options share a spelling`)
          }
        }
      }
    }
  }
  // Count and Add: every round's answer is among the options and inside the age range
  for (const age of ['3-5', '6-8', '9-10']) {
    for (let k = 0; k < 50; k++) {
      for (const r of G.countRounds(G.poolFor('count', 'mix'), age)) {
        ok(r.options.includes(r.answer), `count/${age}: answer in options`)
        ok(r.kind === 'more' || (r.answer >= 0 && r.answer <= G.countMax(age)), `count/${age}: answer in range (${r.kind} ${r.a} ${r.b})`)
        if (r.kind === 'more') ok(r.a !== r.b && r.answer === (r.a > r.b ? 0 : 1), `count/${age}: one group has more`)
      }
    }
  }
  ok(G.categoriesFor('count').length >= 12, 'count offers 12+ categories')
  console.log(`Word games: ${games.length} new + Find the Object, ${sets} game/word-set combinations`)
  ok(GAMES.every((g) => g.ready), 'every listed game is playable')
  ok(CATEGORIES.length === 26, '26 categories')
} catch (e) {
  failures++
  console.error(e)
} finally {
  await server.close()
}
if (failures) { console.error(`${failures} check(s) failed`); process.exit(1) }
console.log('All checks passed')
