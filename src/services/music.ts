/**
 * Tiny Web Audio melody player for the sing-along songs (no audio files).
 * Notes are written like "C4 D4 E4:2 R:0.5" — name+octave, ":beats" (default 1), R = rest.
 */
let ctx: AudioContext | null = null
function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!C) return null
    ctx = new C()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
export function noteFreq(name: string): number | null {
  const m = name.match(/^([A-G])([#b]?)(\d)$/)
  if (!m) return null
  const semis = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12
  return 440 * Math.pow(2, (semis - 69) / 12)
}

export interface Note { freq: number | null; beats: number }
export function parseMelody(src: string): Note[] {
  return src.trim().split(/\s+/).map((tok) => {
    const [n, b] = tok.split(':')
    return { freq: n === 'R' ? null : noteFreq(n), beats: b ? Number(b) : 1 }
  })
}
export const melodyBeats = (src: string) => parseMelody(src).reduce((a, n) => a + n.beats, 0)

const live = new Set<OscillatorNode>()

/** Play a phrase; resolves when it ends (or right away when audio is unavailable). */
export function playMelody(src: string, bpm: number, onBeat?: (index: number) => void): Promise<void> {
  const c = ac()
  const notes = parseMelody(src)
  const beat = 60 / bpm
  const total = notes.reduce((a, n) => a + n.beats, 0) * beat
  if (!c) return new Promise((r) => setTimeout(r, total * 1000))
  let t = c.currentTime + 0.05
  const timers: ReturnType<typeof setTimeout>[] = []
  notes.forEach((n, i) => {
    const dur = n.beats * beat
    if (onBeat) timers.push(setTimeout(() => onBeat(i), (t - c.currentTime) * 1000))
    if (n.freq) {
      for (const [mult, type, vol] of [[1, 'triangle', 0.16], [2, 'sine', 0.04]] as const) {
        const o = c.createOscillator()
        const g = c.createGain()
        o.type = type
        o.frequency.setValueAtTime(n.freq * mult, t)
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(vol, t + 0.02)
        g.gain.exponentialRampToValueAtTime(vol * 0.5, t + Math.min(0.25, dur * 0.5))
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.95)
        o.connect(g).connect(c.destination)
        o.start(t)
        o.stop(t + dur)
        live.add(o)
        o.onended = () => live.delete(o)
      }
    }
    t += dur
  })
  return new Promise((r) => { timers.push(setTimeout(r, total * 1000 + 60)); stopHooks.add(() => { timers.forEach(clearTimeout); r() }) })
}

const stopHooks = new Set<() => void>()
export function stopMusic() {
  live.forEach((o) => { try { o.stop() } catch { /* already stopped */ } })
  live.clear()
  stopHooks.forEach((f) => f())
  stopHooks.clear()
}
