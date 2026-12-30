import type { Beat, Cue, Episode } from '../data/episodes'

/**
 * The episode player as a pure state machine, so it can be tested without a browser.
 *   ready ──play──▶ playing ──pause──▶ paused ──play──▶ playing
 *   playing ──tick past the end──▶ ended (+ autoplay countdown when there is a next episode)
 *   ended ──countdown reaches 0──▶ shouldAdvance() is true; the screen loads the next episode
 *   any ──limit──▶ limit (parent time limit reached; play does nothing)
 */
export type Status = 'ready' | 'playing' | 'paused' | 'ended' | 'limit'

export interface PlayerState {
  status: Status
  /** seconds into the episode */
  t: number
  duration: number
  autoplay: boolean
  hasNext: boolean
  /** seconds left before the next episode starts (only while ended with autoplay on) */
  countdown: number | null
}

export type PlayerEvent =
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'toggle' }
  | { type: 'tick'; dt: number }
  | { type: 'seek'; t: number }
  | { type: 'replay' }
  | { type: 'limit' }
  | { type: 'cancelNext' }
  | { type: 'autoplay'; on: boolean }
  | { type: 'load'; duration: number; hasNext: boolean; autostart?: boolean }

export const AUTOPLAY_DELAY = 6

export const initialPlayer = (duration: number, hasNext: boolean, autoplay = true): PlayerState =>
  ({ status: 'ready', t: 0, duration, autoplay, hasNext, countdown: null })

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function playerReducer(s: PlayerState, e: PlayerEvent): PlayerState {
  if (s.status === 'limit' && e.type !== 'autoplay' && e.type !== 'load') return s
  switch (e.type) {
    case 'load':
      return { ...initialPlayer(e.duration, e.hasNext, s.autoplay), status: e.autostart ? 'playing' : 'ready' }
    case 'play':
      if (s.status === 'playing') return s
      if (s.status === 'ended') return { ...s, status: 'playing', t: 0, countdown: null }
      return { ...s, status: 'playing', countdown: null }
    case 'pause':
      return s.status === 'playing' ? { ...s, status: 'paused' } : s
    case 'toggle':
      return playerReducer(s, { type: s.status === 'playing' ? 'pause' : 'play' })
    case 'tick': {
      if (e.dt <= 0) return s
      if (s.status === 'playing') {
        const t = s.t + e.dt
        if (t < s.duration) return { ...s, t }
        return { ...s, t: s.duration, status: 'ended', countdown: s.autoplay && s.hasNext ? AUTOPLAY_DELAY : null }
      }
      if (s.status === 'ended' && s.countdown !== null && s.countdown > 0) return { ...s, countdown: Math.max(0, s.countdown - e.dt) }
      return s
    }
    case 'seek': {
      const t = clamp(e.t, 0, s.duration)
      // Seeking from the end screen (or to the very end) leaves the player paused there.
      if (s.status === 'ended' || s.status === 'ready') return { ...s, t, status: 'paused', countdown: null }
      return { ...s, t: t >= s.duration ? Math.max(0, s.duration - 0.01) : t }
    }
    case 'replay':
      return { ...s, t: 0, status: 'playing', countdown: null }
    case 'limit':
      return { ...s, status: 'limit', countdown: null }
    case 'cancelNext':
      return { ...s, countdown: null }
    case 'autoplay':
      return { ...s, autoplay: e.on, countdown: e.on ? s.countdown : null }
  }
}

/** True once the autoplay countdown has run out: time to load the next episode. */
export const shouldAdvance = (s: PlayerState) => s.status === 'ended' && s.countdown !== null && s.countdown <= 0

/** Cues whose time falls in (from, to]. Used to speak what the clock just passed. */
export function cuesBetween(cues: Cue[], from: number, to: number): Cue[] {
  return cues.filter((c) => c.t > from && c.t <= to)
}

/** The cue being said at time t (last cue at or before t), if any. */
export function cueAt(cues: Cue[], t: number): Cue | undefined {
  let found: Cue | undefined
  for (const c of cues) { if (c.t <= t) found = c; else break }
  return found
}

export interface Frame {
  beatIndex: number
  beat: Beat
  /** seconds into the beat */
  local: number
  /** 0..1 through the beat */
  progress: number
  phase: 'intro' | 'story' | 'spell' | 'outro'
  /** word beats: how many letters are showing (0 before spelling starts) */
  lettersShown: number
  /** word beats: the whole word has been spelled and said again */
  spelled: boolean
}

/** Everything the stage needs to draw the picture at time t. */
export function frameAt(ep: Pick<Episode, 'beats' | 'duration'>, t: number): Frame {
  const tt = clamp(t, 0, ep.duration)
  let beatIndex = ep.beats.findIndex((b) => tt >= b.start && tt < b.end)
  if (beatIndex < 0) beatIndex = ep.beats.length - 1
  const beat = ep.beats[beatIndex]
  const local = tt - beat.start
  const progress = clamp(local / (beat.end - beat.start), 0, 1)
  if (beat.kind !== 'word') return { beatIndex, beat, local, progress, phase: beat.kind, lettersShown: 0, spelled: false }
  const inSpell = tt >= (beat.spellAt ?? beat.end)
  const letters = beat.letterAt ?? []
  const lettersShown = !inSpell ? 0 : letters.length ? letters.filter((lt) => lt <= tt).length : 1
  const lastLetter = letters.length ? letters[letters.length - 1] : (beat.spellAt ?? 0)
  return { beatIndex, beat, local, progress, phase: inSpell ? 'spell' : 'story', lettersShown, spelled: inSpell && tt >= lastLetter + LETTER_DONE }
}
const LETTER_DONE = 0.6

/** Start time of the next / previous word beat, for skip buttons and arrow keys. */
export function beatStarts(ep: Pick<Episode, 'beats'>): number[] { return ep.beats.map((b) => b.start) }

export const formatTime = (sec: number) => {
  const s = Math.max(0, Math.floor(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
