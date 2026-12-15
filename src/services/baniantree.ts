/* Baniantree account (games.baniantreee.com)
   When Word Wonders runs inside the games site, the SDK (loaded by a script tag
   in index.html) turns the game's badges into account trophies, posts the
   active learner's stars as the score, and keeps a small progress snapshot per
   learner profile in the account. Only progress is synced: never names, ages,
   avatars, settings or the parent PIN. On its own, or when the SDK is missing,
   blocked or offline, nothing changes. */
import { BADGES } from '../data/badges'
import { emptyProgress, type AppState, type ChildProgress } from './progress'

type BtSdk = {
  ready(): Promise<{ embedded: boolean }>
  trophy(id: string, title: string, emoji: string): Promise<unknown>
  score(n: number): Promise<unknown>
  save(data: unknown): Promise<unknown>
  load(): Promise<unknown>
}
const sdk = (): BtSdk | undefined => (window as unknown as { Baniantree?: BtSdk }).Baniantree

const awarded = new Set<string>()
/** Award each badge as a trophy (once per page; the SDK also keeps them once). */
export function awardBadges(badges: Record<string, number>) {
  if (!sdk()) return
  for (const id of Object.keys(badges)) {
    if (awarded.has(id)) continue
    const b = BADGES.find((x) => x.id === id)
    if (!b) continue
    awarded.add(id)
    try { sdk()?.trophy(b.id, b.name, b.emoji)?.catch(() => {}) } catch { /* optional */ }
  }
}

let lastScore = 0
export function btScore(n: number) {
  if (!(n > lastScore) || !sdk()) return
  lastScore = n
  try { sdk()?.score(n)?.catch(() => {}) } catch { /* optional */ }
}

/** Per learner: stars, best stars per game lesson, and earned badge ids. */
type Kid = { stars: number; lessons: Record<string, number>; badges: string[] }
type Snapshot = { v: 1; kids: Record<string, Kid> }

const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? n : 0)
let cloud: Record<string, Kid> = {}
let cloudReady = false
let timer: ReturnType<typeof setTimeout> | undefined

const kidOf = (p: ChildProgress): Kid => ({
  stars: p.stars,
  lessons: Object.fromEntries(Object.entries(p.lessons).map(([id, l]) => [id, l.best])),
  badges: Object.keys(p.badges),
})

export function cloudSave(s: AppState) {
  if (!cloudReady) return
  clearTimeout(timer)
  timer = setTimeout(() => {
    const kids: Record<string, Kid> = { ...cloud }
    for (const p of s.profiles) if (s.progress[p.id]) kids[p.id] = kidOf(s.progress[p.id])
    const top = Object.entries(kids).sort((a, b) => b[1].stars - a[1].stars).slice(0, 6)
    try { sdk()?.save({ v: 1, kids: Object.fromEntries(top) } satisfies Snapshot)?.catch(() => {}) } catch { /* optional */ }
  }, 1500)
}

/** Merge saved progress into this device's learners, never lowering anything. */
export function mergeCloud(s: AppState): AppState {
  const saved = Object.entries(cloud)
  if (!saved.length) return s
  let changed = false
  const progress = { ...s.progress }
  for (const prof of s.profiles) {
    const k = cloud[prof.id] ?? (s.profiles.length === 1 ? [...saved].sort((a, b) => b[1].stars - a[1].stars)[0][1] : undefined)
    if (!k) continue
    const p = progress[prof.id] ?? emptyProgress()
    const lessons = { ...p.lessons }
    for (const [id, best] of Object.entries(k.lessons)) {
      const cur = lessons[id]
      if (!cur) lessons[id] = { stars: best, best, plays: 1, completedAt: Date.now() }
      else if (best > cur.best) lessons[id] = { ...cur, best }
    }
    const badges = { ...p.badges }
    for (const id of k.badges) if (!badges[id] && BADGES.some((b) => b.id === id)) badges[id] = Date.now()
    const next: ChildProgress = { ...p, stars: Math.max(p.stars, k.stars), lessons, badges }
    if (JSON.stringify(next) !== JSON.stringify(p)) { progress[prof.id] = next; changed = true }
  }
  return changed ? { ...s, progress } : s
}

let started = false
/** Once the SDK has loaded and says we're inside the games site, fetch the saved snapshot. */
export function cloudLoad(apply: () => void) {
  if (started) return
  started = true
  const run = async () => {
    try {
      const bt = sdk()
      if (!bt || !(await bt.ready()).embedded) return
      const d = (await bt.load()) as Snapshot | null
      if (d && d.v === 1 && d.kids && typeof d.kids === 'object') {
        for (const [id, k] of Object.entries(d.kids)) {
          if (!k || typeof k !== 'object') continue
          const lessons: Record<string, number> = {}
          if (k.lessons && typeof k.lessons === 'object') for (const [l, n] of Object.entries(k.lessons)) if (num(n) > 0) lessons[l] = num(n)
          cloud[id] = { stars: num(k.stars), lessons, badges: Array.isArray(k.badges) ? k.badges.filter((x): x is string => typeof x === 'string') : [] }
        }
      }
      cloudReady = true
      apply()
    } catch { /* optional */ }
  }
  if (sdk()) void run()
  else document.getElementById('btsdk')?.addEventListener('load', () => void run(), { once: true })
}
