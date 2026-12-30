// Data and game-logic checks: node tools/check.mjs (npm test). Loads the TypeScript modules through Vite.
import fs from 'node:fs'
import { createServer } from 'vite'
import { checkWatch } from './watch-check.mjs'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const load = (p) => server.ssrLoadModule(p)
let failures = 0
const ok = (cond, msg) => { if (!cond) { failures++; console.error('FAIL', msg) } }

try {
  const { VOCABULARY, wordById } = await load('/src/data/vocabulary.ts')
  const { TAMIL } = await load('/src/data/tamil.ts')
  const { SPANISH } = await load('/src/data/spanish.ts')
  const { countActivities } = await load('/src/games/activities.ts')
  const { STORIES } = await load('/src/data/stories.ts')
  const { SONGS } = await load('/src/data/songs.ts')
  const { parseMelody } = await load('/src/services/music.ts')
  const G = await load('/src/games/wordGames.ts')
  const { CATEGORIES } = await load('/src/data/categories.ts')
  const { GAMES } = await load('/src/data/games.ts')
  const { MORE_WORDS } = await load('/src/data/moreWords.ts')
  const { lessonsForCategory } = await load('/src/data/vocabulary.ts')

  ok(VOCABULARY.length >= 500, `500+ words (got ${VOCABULARY.length})`)
  ok(new Set(VOCABULARY.map((w) => w.id)).size === VOCABULARY.length, 'word ids are unique')
  // Pictures: every new word's emoji has a realistic image font in public/bt-emoji (one .ttf per code point)
  const fonts = new Set(fs.readdirSync('public/bt-emoji').filter((f) => f.endsWith('.ttf')).map((f) => parseInt(f, 16)))
  const css = fs.readFileSync('public/bt-emoji/bt-emoji.css', 'utf8')
  const codepoints = (e) => [...e].map((c) => c.codePointAt(0)).filter((c) => c !== 0xfe0f && c !== 0x200d && c !== 0x20e3)
  const SYMBOLS = new Set(['➡️', '↔️', '⬆️', '⬇️', '1️⃣', '2️⃣', '3️⃣', '5️⃣']) // plain arrows and digits used in existing scenes
  for (const [cat, rows] of Object.entries(MORE_WORDS)) {
    ok(CATEGORIES.some((c) => c.id === cat), `moreWords category ${cat} exists`)
    for (const [word, emoji, , definition, sentence, hint, scene] of rows) {
      ok([...emoji].filter((c) => c !== '\ufe0f').length === 1, `${word}: one emoji picture (${emoji})`)
      for (const cp of codepoints(emoji)) {
        ok(fonts.has(cp), `${word}: picture ${emoji} has a bt-emoji image (${cp.toString(16)}.ttf)`)
        ok(css.includes(`U+${cp.toString(16).toUpperCase()};`), `${word}: picture ${emoji} is in bt-emoji.css`)
      }
      for (const e of (scene ?? '').split(' ')) if (!SYMBOLS.has(e)) for (const cp of codepoints(e)) ok(fonts.has(cp), `${word}: scene emoji ${e} has a bt-emoji image`)
      ok(/^[A-Z][A-Za-z -]+$/.test(word), `${word}: English word spelling`)
      ok([definition, sentence, hint].every((t) => t && /^[A-Z“].*[.!?…]$/.test(t)), `${word}: definition, sentence and hint are full sentences`)
    }
  }
  // Lessons: 4 to 9 words each, every word in exactly one lesson
  for (const c of CATEGORIES) {
    const ls = lessonsForCategory(c.id)
    ok(ls.every((l) => l.wordIds.length >= 4 && l.wordIds.length <= 9), `${c.id}: lessons have 4–9 words (${ls.map((l) => l.wordIds.length)})`)
    ok(ls.flatMap((l) => l.wordIds).length === VOCABULARY.filter((w) => w.categoryId === c.id).length, `${c.id}: every word is in a lesson`)
  }
  const lessonCount = CATEGORIES.reduce((n, c) => n + lessonsForCategory(c.id).length, 0)
  console.log(`Words: ${VOCABULARY.length} in ${CATEGORIES.length} categories, ${lessonCount} lessons`)
  for (const id of Object.keys(TAMIL)) ok(!!wordById(id), `Tamil key ${id} is a real word`)
  for (const [id, ta] of Object.entries(TAMIL)) ok(/^[஀-௿ ]+$/.test(ta), `Tamil text for ${id} is Tamil script`)
  const withTa = VOCABULARY.filter((w) => w.translations?.ta).length
  console.log(`Tamil names: ${withTa} of ${VOCABULARY.length} words`)

  // Spanish: every word has a Spanish name, written in Spanish letters, with a valid article on nouns
  for (const id of Object.keys(SPANISH)) ok(!!wordById(id), `Spanish key ${id} is a real word`)
  for (const w of VOCABULARY) {
    const es = w.translations?.es?.word
    ok(!!es, `${w.id} has a Spanish name`)
    if (!es) continue
    ok(/^[a-záéíóúüñ ]+$/.test(es) || es === 'la Tierra', `Spanish for ${w.id} uses Spanish letters: ${es}`)
    ok(es === es.trim() && !/\s{2}/.test(es), `Spanish for ${w.id} has clean spacing`)
    const art = es.split(' ')[0]
    if (['el', 'la', 'los', 'las'].includes(art)) ok(es.split(' ').length >= 2, `${w.id}: article followed by a noun`)
  }
  // spot checks against known translations (gender and spelling)
  const known = { 'fruits-apple': 'la manzana', 'animals-dog': 'el perro', 'birds-eagle': 'el águila', 'food-water': 'el agua', 'body-hand': 'la mano',
    'colors-red': 'rojo', 'numbers-ten': 'diez', 'actions-eat': 'comer', 'vehicles-ship': 'el barco', 'alphabets-h': 'hache', 'weather-umbrella': 'el paraguas',
    'animals-pig': 'el cerdo', 'animals-mouse': 'el ratón', 'school-classroom': 'el aula', 'school-map': 'el mapa', 'nature-forest': 'el bosque', 'food-cheese': 'el queso',
    'everyday-kite': 'la cometa', 'vehicles-traffic-light': 'el semáforo', 'actions-laugh': 'reír', 'opposites-night': 'la noche', 'science-earth': 'la Tierra' }
  for (const [id, es] of Object.entries(known)) ok(wordById(id)?.translations?.es?.word === es, `Spanish for ${id} is ${es}`)
  const withEs = VOCABULARY.filter((w) => w.translations?.es).length
  ok(withEs === VOCABULARY.length, `Spanish for all ${VOCABULARY.length} words (got ${withEs})`)
  console.log(`Spanish names: ${withEs} of ${VOCABULARY.length} words`)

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

  const games = G.WORD_GAMES.filter((g) => G.ENGINE[g] !== 'count')
  for (const g of G.WORD_GAMES) {
    const info = GAMES.find((x) => x.id === g)
    ok(!!info, `${g} has a game entry`)
    const card = info?.kind === 'way' ? GAMES.find((x) => x.id === info.parent) : info
    ok(!!card && card.kind !== 'way' && fs.existsSync(`public/cards/games/${card.id}.webp`), `${g} is listed under a game card with a photo`)
    ok(G.familyOf(g).includes(g) && G.familyOf(g)[0] === (card?.id ?? g), `${g} shows under its card's ways to play`)
  }
  let sets = 0
  for (const g of games) {
    const cats = G.categoriesFor(g)
    ok(cats.length >= 15, `${g} offers 15+ categories (got ${cats.length})`)
    const all = G.setsFor(g)
    ok(all.some((s) => s.id === 'mix') && cats.every((c) => all.some((s) => s.id === c.id)), `${g}: mix and every category are still offered`)
    const e = G.ENGINE[g]
    for (const ws of all) {
      const set = ws.id
      sets++
      const name = (w) => G.nameIn(g, w).toLowerCase()
      const reps = ws.kind === 'mix' || ws.kind === 'category' ? 20 : 3
      for (let rep = 0; rep < reps; rep++) {
        if (g === 'first-letter') {
          for (const r of G.letterRounds(G.poolFor(g, set))) {
            ok(r.letters.length === 4 && new Set(r.letters).size === 4 && r.letters.includes(G.firstLetter(r.target)), `first-letter/${set}: 4 different letters incl. the answer`)
          }
        } else if (g === 'spell-missing') {
          const pool = G.poolFor(g, set)
          ok(pool.length >= 4 && pool.every((w) => /^[A-Za-z]{2,9}$/.test(w.word)), `spell-missing/${set}: spellable words`)
          const m = G.missingLetter(pool[0].word)
          ok(m.options.length === 4 && new Set(m.options).size === 4 && m.options.includes(pool[0].word[m.index].toUpperCase()), `spell-missing/${set}: answer among 4 letters`)
        } else if (e === 'odd') {
          for (const r of G.oddRounds(set)) {
            ok(r.options.length === 4 && r.options.includes(r.target), `odd/${set} has 4 options incl. target`)
            ok(r.options.filter((o) => o.categoryId === r.mainCat.id).length === 3, `odd/${set}: three from main category`)
            ok(!G.sameGroup(r.mainCat.id, r.otherCat.id), `odd/${set}: unrelated odd category`)
            ok(new Set(r.options.map((o) => o.word.toLowerCase())).size === 4, `odd/${set}: distinct words`)
            ok(new Set(r.options.map(G.pictureOf)).size === 4, `odd/${set}: distinct pictures`)
          }
        } else if (g === 'sort') {
          const s = G.sortSetup(set)
          ok(s.items.length === 8 && s.cats[0].id !== s.cats[1].id, `sort/${set}: 8 items, 2 baskets`)
          ok(s.items.every((w) => s.cats.some((c) => c.id === w.categoryId)), `sort/${set}: every item has a basket`)
          ok(new Set(s.items.map((w) => w.word.toLowerCase())).size === 8, `sort/${set}: distinct words`)
          ok(new Set(s.items.map(G.pictureOf)).size === 8, `sort/${set}: distinct pictures`)
        } else if (e === 'memory' || e === 'es-memory') {
          const pairs = G.memoryPairs(g, '6-8')
          const d = G.memoryDeck(G.poolFor(g, set), pairs, Math.random, (w) => G.nameIn(g, w))
          ok(d.length === pairs * 2, `${g}/${set}: ${pairs * 2} cards`)
          ok(new Set(d.filter((c) => c.face === 'word').map((c) => name(wordById(c.wordId)))).size === pairs, `${g}/${set}: word cards all differ`)
          ok(new Set(d.filter((c) => c.face === 'picture').map((c) => G.pictureOf(wordById(c.wordId)))).size === pairs, `${g}/${set}: picture cards all differ`)
          ok(new Set(d.map((c) => c.key)).size === pairs * 2, `memory/${set}: unique cards`)
        } else if (e === 'spell') {
          const pool = G.poolFor(g, set)
          ok(pool.length >= 4 && pool.every((w) => /^[A-Za-z]{2,9}$/.test(w.word)), `spell/${set}: spellable words`)
          const w = pool[0]
          const tiles = G.spellTiles(w.word, 3)
          ok(tiles.length === w.word.length + 3, `spell/${set}: tiles = letters + decoys`)
          const letters = tiles.map((t) => t.ch)
          ok(w.word.toUpperCase().split('').every((ch) => { const i = letters.indexOf(ch); if (i < 0) return false; letters.splice(i, 1); return true }), `spell/${set}: every letter available`)
        } else {
          const rounds = G.choiceRounds(g, G.poolFor(g, set))
          const want = ws.kind === 'mix' || ws.kind === 'category' ? 6 : 4 // small sets (a lesson, a letter) play one round per word
          ok(rounds.length >= want && rounds.length <= 6, `${g}/${set}: ${want}+ rounds (got ${rounds.length})`)
          for (const r of rounds) {
            ok(r.options.length === 4 && r.options.some((o) => o.id === r.target.id), `${g}/${set}: 4 options incl. target`)
            ok(new Set(r.options.map(name)).size === r.options.length, `${g}/${set}: no two options share a name`)
            ok(new Set(r.options.map(G.pictureOf)).size === r.options.length, `${g}/${set}: no two options share a picture`)
            if (g.startsWith('es-')) ok(r.options.every((o) => o.translations?.es && o.categoryId !== 'alphabets'), `${g}/${set}: Spanish options are real words`)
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
  for (const [g, kinds] of Object.entries(G.COUNT_KINDS)) {
    for (const ws of G.setsFor(g)) {
      const rs = G.countRounds(G.poolFor(g, ws.id), '6-8', Math.random, undefined, kinds)
      ok(rs.length === 6 && rs.every((r) => kinds.includes(r.kind) && r.options.includes(r.answer)), `${g}/${ws.id}: 6 rounds of ${kinds}`)
    }
  }
  for (const ws of G.setsFor('count')) for (let k = 0; k < 3; k++) {
    const rs = G.countRounds(G.poolFor('count', ws.id), '6-8')
    ok(rs.length === 6 && rs.every((r) => r.item && r.options.includes(r.answer)), `count/${ws.id}: 6 playable rounds`)
  }
  for (const ws of G.allSets()) if (ws.kind === 'letter') ok(ws.words.every((w) => w.word.toUpperCase().startsWith(ws.id.slice(-1).toUpperCase())), `${ws.id}: every word starts with its letter`)
  for (const ws of G.allSets()) if (ws.kind === 'group') ok(ws.words.length >= 20 && G.GROUP_SETS.some((g) => ws.id === `group-${g.id}`), `${ws.id}: a big group of words`)
  const acts = countActivities()
  ok(acts.total >= 2500, `at least 2,500 distinct activities (got ${acts.total})`)
  ok(acts.list.length === acts.total && new Set(acts.list).size === acts.total, 'every activity has its own address')
  console.log(`Distinct activities: ${acts.total} (${acts.wordGames} game × word-set, ${acts.findLessons} Find the Object, ${acts.stories} stories, ${acts.songs} songs, ${acts.episodes} Watch episodes)`)
  console.log(`Word games checked: ${games.length} + ${Object.keys(G.COUNT_KINDS).length + 1} Count and Add games + Find the Object, ${sets} game/word-set combinations`)
  ok(GAMES.every((g) => g.ready), 'every listed game is playable')
  ok(CATEGORIES.length === 26, '26 categories')
  for (const c of CATEGORIES) ok(fs.existsSync(`public/cards/categories/${c.id}.webp`), `${c.id} has its photo card`)
  await checkWatch(load, ok)
} catch (e) {
  failures++
  console.error(e)
} finally {
  await server.close()
}
if (failures) { console.error(`${failures} check(s) failed`); process.exit(1) }
console.log('All checks passed')
