// Opens EVERY activity in headless Chrome and checks that it loads: no "could not be found", no script
// errors, the game starts (first round on screen) and nothing overflows sideways. Runs on a 360px phone;
// every 8th activity is also opened on a 768px tablet.
// Usage: npm run build && npx vite preview --port 4317 & node tools/every-activity.mjs
// Env: BASE (default http://localhost:4317), CHROME (path), ONLY=/play/find/ to open a subset.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { countActivities } = await vite.ssrLoadModule('/src/games/activities.ts')
const LIST = countActivities().list.filter((r) => !process.env.ONLY || r.includes(process.env.ONLY))
await vite.close()

const BASE = process.env.BASE || 'http://localhost:4317'
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-every-'))
const port = 9700 + Math.floor(Math.random() * 200)
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--mute-audio', `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}`, 'about:blank'], { stdio: 'ignore' })
const quit = (code) => { try { ws?.close() } catch { /* closed */ } chrome.kill(); process.exit(code) }

let ws
for (let i = 0; i < 160 && !ws; i++) {
  try { const p = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl) } catch { /* not up yet */ }
  if (!ws) await sleep(250)
}
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j })
let id = 0
const pending = {}
let errors = []
ws.onmessage = (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending[m.id]) { pending[m.id](m); delete pending[m.id] }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '))
}
// every DevTools call gives up after 10 s, so one stuck page cannot hang the whole run
const send = (method, params = {}) => new Promise((r) => {
  const i = ++id
  const t = setTimeout(() => { delete pending[i]; r({ timeout: true }) }, 10000)
  pending[i] = (m) => { clearTimeout(t); r(m) }
  ws.send(JSON.stringify({ id: i, method, params }))
})
const js = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result?.result?.value }
const waitFor = async (expr, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await js(expr)) return true; await sleep(60) } return false }
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 })
const overflow = () => js('document.documentElement.scrollWidth - document.documentElement.clientWidth')

await send('Runtime.enable')
await send('Page.enable')
await size(360, 780)
await send('Page.navigate', { url: BASE + '/' })
if (!(await waitFor(`document.body.innerText.includes('Hello')`, 15000))) { console.error('app did not load at', BASE); quit(1) }

const MAIN = `(document.querySelector('main')?.innerText ?? '')`
const fails = []
async function open(route, width) {
  errors = []
  await js(`location.hash = ${JSON.stringify(route)}`)
  await sleep(320) // the previous screen fades out first
  const loaded = await waitFor(`location.hash === ${JSON.stringify('#' + route)} && ${MAIN}.length > 30 && !/could not be found|Oops/.test(${MAIN})`)
  if (!loaded) return `did not load: ${(await js(MAIN))?.slice(0, 80)}`
  if (route.startsWith('/play/') && route !== '/play/find/review') {
    const start = `[...document.querySelectorAll('main button')].find((b) => b.innerText.includes('Start'))`
    if (!(await waitFor(`!!${start}`))) return 'no Start button'
    if ((await overflow()) > 0) return `intro overflows sideways at ${width}px`
    await js(`${start}.click()`)
    // first round on screen: the Quit link and answer buttons
    if (!(await waitFor(`${MAIN}.includes('Quit') && !${start} && document.querySelectorAll('main button, main [aria-label]').length >= 3`))) return 'first round did not appear'
    await sleep(250)
  } else {
    await sleep(200)
  }
  const o = await overflow()
  if (o > 0) return `overflows sideways by ${o}px at ${width}px`
  if (errors.length) return `script error: ${errors[0].slice(0, 160)}`
  return null
}

const t0 = Date.now()
for (const [i, route] of LIST.entries()) {
  const err = await open(route, 360)
  if (err) { fails.push(`${route}: ${err}`); console.log('FAIL', route, err) }
  if (i % 8 === 0) {
    await size(768, 1024)
    await js(`location.hash = '/'`); await waitFor(`location.hash === '#/' && document.body.innerText.includes('Hello')`)
    const e2 = await open(route, 768)
    if (e2) { fails.push(`${route} (tablet): ${e2}`); console.log('FAIL', route, '(tablet)', e2) }
    await size(360, 780)
  }
  if ((i + 1) % 250 === 0) console.log(`  ${i + 1}/${LIST.length} opened (${Math.round((Date.now() - t0) / 1000)}s)`)
}
console.log(`${LIST.length} activities opened at 360px (${Math.ceil(LIST.length / 8)} also at 768px), ${fails.length} failed`)
quit(fails.length ? 1 : 0)
