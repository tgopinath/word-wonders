// Headless-Chrome smoke test: plays every game (and the new ways to play), a story, a song, Tamil mode and offline mode.
// Usage: npm run build && npx vite preview --port 4317 & node tools/smoke.mjs  (BASE env to override)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'

const BASE = process.env.BASE || 'http://localhost:4317'
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-smoke-'))
const port = 9400 + Math.floor(Math.random() * 300)
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}`, 'about:blank'], { stdio: 'ignore' })
let failures = 0
const ok = (c, m) => { console.log(c ? '  ok ' : '  FAIL', m); if (!c) failures++ }

let ws
for (let i = 0; i < 160 && !ws; i++) {
  try { const p = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl) } catch { /* not up yet */ }
  if (!ws) await sleep(250)
}
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j })
let id = 0
const pending = {}
const errors = []
ws.onmessage = (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending[m.id]) { pending[m.id](m); delete pending[m.id] }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '))
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({ id: i, method, params })) })
const js = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result?.result?.value }
const go = async (hash) => { await js(`location.hash = ${JSON.stringify(hash)}`); await sleep(700) }
const text = () => js('document.body.innerText')
const clickText = (t) => js(`(() => { const b = [...document.querySelectorAll('button,a')].find((x) => x.innerText.trim().includes(${JSON.stringify(t)})); if (!b) return false; b.click(); return true })()`)
const waitFor = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await sleep(150) } return false }
const hasText = (t) => async () => (await text()).includes(t)
const finished = async () => /Perfect!|Great job!|Well done!/.test(await text())

await send('Runtime.enable')
await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
await send('Page.navigate', { url: BASE + '/' })
ok(await waitFor(hasText('Hello'), 15000), 'home renders')

// Choice games: tap options until the green "Yes!" banner, then Next.
async function playChoice(game, set) {
  await go(`/play/${game}/${set}`)
  await clickText('Start')
  for (let round = 0; round < 6; round++) {
    await waitFor(async () => (await js(`document.querySelectorAll('main [aria-label^="Option"], main button[aria-label]').length`)) > 0)
    const n = await js(`(() => { const opts = ${['picture', 'es-picture', 'shadow-name', 'odd-words', 'es-shadow'].includes(game)
      ? `[...document.querySelectorAll('main button')].filter((b) => !b.getAttribute('aria-label') && b.innerText.trim() && !/Quit|Next|See results/.test(b.innerText))`
      : `[...document.querySelectorAll('main .grid button[aria-label]')]`}; window.__opts = opts; return opts.length })()`)
    let solved = false
    for (let k = 0; k < n && !solved; k++) {
      await js(`window.__opts[${k}].click()`)
      await sleep(250)
      solved = /Yes!|¡Sí!/.test(await text())
    }
    if (!solved) return ok(false, `${game}/${set}: round ${round + 1} solvable`)
    await clickText(round === 5 ? 'See results' : 'Next')
    await sleep(300)
  }
  ok(await waitFor(finished), `${game}/${set}: played 6 rounds to results`)
}
for (const [g, s] of [['listen', 'fruits'], ['picture', 'animals'], ['shadow', 'vehicles'], ['odd', 'mix'], ['listen', 'alphabets'],
  ['es-listen', 'fruits'], ['es-picture', 'animals'], ['picture', 'fruits-L2'], ['listen', 'letter-b'], ['odd', 'animals-L1'],
  // ways to play
  ['read', 'school'], ['first-letter', 'animals'], ['spell-missing', 'food'], ['shadow-name', 'group-living'], ['odd-words', 'level-2'],
  ['es-read', 'fruits'], ['es-shadow', 'animals']]) await playChoice(g, s)
await go('/play/es-picture/fruits'); ok((await text()).includes('Spanish Picture Quiz'), 'Spanish game intro opens')
await clickText('Start'); await sleep(500)
ok(/\b(el|la|los|las) [a-záéíóúñ]+/.test(await text()), 'Spanish picture quiz shows Spanish names')

// Spell: try tiles until each slot fills.
await go('/play/spell/animals')
await clickText('Start')
for (let w = 0; w < 5; w++) {
  for (let guard = 0; guard < 80; guard++) {
    if ((await text()).includes('You spelled')) break
    await js(`(() => { const t = [...document.querySelectorAll('button[aria-label^="Letter"]')].filter((b) => !b.disabled); const i = (window.__k = ((window.__k ?? 0) + 1)) % t.length; t[i]?.click() })()`)
    await sleep(120)
  }
  ok((await text()).includes('You spelled'), `spell: word ${w + 1} spelled`)
  await clickText(w === 4 ? 'See results' : 'Next')
  await sleep(300)
}
ok(await waitFor(finished), 'spell: results shown')

// Memory: flip in pairs, remembering what each card was.
await go('/play/memory/fruits')
await clickText('Start')
await sleep(400)
const seen = {}
const nCards = await js(`document.querySelectorAll('main .grid > button').length`)
const flip = async (i) => { await js(`document.querySelectorAll('main .grid > button')[${i}].click()`); await sleep(200); return js(`document.querySelectorAll('main .grid > button')[${i}].getAttribute('aria-label')`) }
const name = (l) => l.replace(/^(Word |Picture of )/, '')
const matched = new Set()
for (let guard = 0; guard < 40 && matched.size < nCards; guard++) {
  const unknown = [...Array(nCards).keys()].filter((i) => !matched.has(i) && !(i in seen))
  const pair = Object.entries(seen).map(([a, n]) => [Number(a), n]).filter(([a]) => !matched.has(a))
  const dup = pair.find(([a, n]) => pair.some(([b, m]) => b !== a && m === n))
  let a, b
  if (dup) { a = dup[0]; b = pair.find(([x, m]) => x !== a && m === dup[1])[0] } else { a = unknown[0]; b = undefined }
  const la = name(await flip(a)); seen[a] = la
  if (b === undefined) {
    const known = pair.find(([x, n]) => x !== a && n === la)
    b = known ? known[0] : [...Array(nCards).keys()].find((i) => i !== a && !matched.has(i) && !(i in seen))
  }
  const lb = name(await flip(b)); seen[b] = lb
  if (la === lb) { matched.add(a); matched.add(b) }
  await sleep(1300)
}
ok(matched.size === nCards, `memory: all ${nCards / 2} pairs matched`)
await clickText('See results')
ok(await waitFor(finished), 'memory: results shown')

// Sort: try baskets until the word moves on.
await go('/play/sort/fruits')
await clickText('Start')
for (let k = 0; k < 8; k++) {
  await sleep(500)
  const before = await text()
  for (const b of [0, 1]) {
    await js(`document.querySelectorAll('button[aria-label^="Put it in"]')[${b}].click()`)
    await sleep(300)
    if ((await text()).includes('goes in') || (await finished())) break
  }
  await waitFor(async () => (await text()) !== before && !(await text()).includes('goes in'), 3000)
}
ok(await waitFor(finished, 4000), 'sort: 8 words sorted to results')

// Story: page through to the end.
await go('/stories')
ok((await text()).includes('The Rainy Day Picnic'), 'storybook library lists stories')
await go('/stories/walk-fruits')
await clickText('I’ll read')
for (let p = 0; p < 20 && !(await text()).includes('The end!'); p++) { await js(`document.querySelector('button[aria-label="Next page"],button[aria-label="Finish the book"]')?.click()`); await sleep(400) }
ok((await text()).includes('The end!'), 'story read to the end')

// Song: music only, wait for it to finish.
await go('/songs/colour-song')
await clickText('Music only')
ok(await waitFor(async () => !!(await js(`[...document.querySelectorAll('button')].some((b) => b.innerText.includes('Stop'))`)), 3000), 'song started')
ok(await waitFor(async () => /new song|Lovely singing/.test(await text()), 60000), 'song played to the end')

// Watch: open an episode, play it, jump near the end and let it finish (marked watched).
await go('/watch')
ok((await text()).includes('Mia’s Fruit Basket'), 'Watch lists the episodes')
await go('/watch/fruits')
await js(`[...document.querySelectorAll('button[aria-label="Play"]')].at(-1).click()`)
const seekTo = (t) => js(`(() => { const r = document.querySelector('input[aria-label="Seek"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(r, String(${t})); r.dispatchEvent(new Event('input', { bubbles: true })) })()`)
await sleep(1500)
ok(Number(await js(`document.querySelector('input[aria-label="Seek"]').value`)) > 0.5, 'episode clock runs')
await seekTo(`r.max - 0.5`)
ok(await waitFor(hasText('+3 stars'), 8000), 'episode watched to the end')
await js(`[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Stay')?.click()`)

// Tamil mode.
await js(`(() => { const s = JSON.parse(localStorage.getItem('wordwonders:v1')); s.settings.tamil = true; localStorage.setItem('wordwonders:v1', JSON.stringify(s)) })()`)
await send('Page.reload'); await sleep(1500)
await go('/word/fruits-mango')
await js(`document.querySelector('main button[aria-label^="Tap the"]').click()`); await sleep(800)
ok((await text()).includes('மாம்பழம்'), 'Tamil name shown in Tamil mode')

// Spanish via the language switch on the word page.
ok(await js(`(() => { const b = document.querySelector('[role="radio"][aria-label="Spanish"]'); if (!b) return false; b.click(); return true })()`), 'language switch has Spanish')
await sleep(400)
ok((await text()).includes('el mango'), 'Spanish name shown after switching to Spanish')
ok(await js(`JSON.parse(localStorage.getItem('wordwonders:v1')).settings.secondLanguage === 'es'`), 'Spanish choice saved')

// Badges and progress persisted.
const prog = await js(`(() => { const s = JSON.parse(localStorage.getItem('wordwonders:v1')); const p = s.progress[s.activeProfileId]; return { games: Object.keys(p.games || {}), stories: Object.keys(p.stories || {}), songs: Object.keys(p.songs || {}), episodes: Object.keys(p.episodes || {}), badges: Object.keys(p.badges) } })()`)
ok(prog.games.length >= 7 && prog.stories.length === 1 && prog.songs.length === 1 && prog.episodes.length === 1, `progress saved: ${JSON.stringify(prog)}`)
ok(prog.badges.includes('game-explorer'), 'Game Explorer badge earned')

// Offline: service worker controls the page, then reload with the network off.
await send('Page.navigate', { url: BASE + '/' }); await sleep(2500)
await send('Page.reload'); await sleep(2000)
ok(await js('!!navigator.serviceWorker.controller'), 'service worker controls the page')
await send('Network.enable')
await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
await send('Page.reload'); await sleep(2500)
ok((await text()).includes('Hello'), 'app loads offline')
await go('/stories/rainy-day')
ok((await text()).includes('Rainy Day'), 'story opens offline')
await go('/watch/sea')
ok((await text()).includes('Dolly Dives Down'), 'episode opens offline')
await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })

const real = errors.filter((e) => !/baniantree|ERR_INTERNET_DISCONNECTED|Failed to load resource|fonts\.g/.test(e))
ok(real.length === 0, `no page errors${real.length ? ': ' + real.slice(0, 3).join(' | ') : ''}`)
ws.close(); chrome.kill()
await sleep(500)
try { fs.rmSync(tmp, { recursive: true, force: true }) } catch { /* Chrome may still be closing */ }
console.log(failures ? `${failures} smoke check(s) failed` : 'Smoke test passed')
process.exit(failures ? 1 : 0)
