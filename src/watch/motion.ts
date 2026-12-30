import type { AnimType } from '../types'

/** Splits text into the characters a reader sees (emoji with modifiers stay whole). */
const seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null
export const graphemes = (s: string) => (seg ? [...seg.segment(s)].map((x) => x.segment) : [...s])

// ---- simple motion for each word animation type (percent of the picture box, degrees, scale)
export interface M { x: number; y: number; r: number; s: number }
export const NO_MOTION: M = { x: 0, y: 0, r: 0, s: 1 }
export function wordMotion(anim: AnimType, t: number): M {
  const s1 = Math.sin(t * 3), s2 = Math.sin(t * 6), ab = Math.abs(Math.sin(t * 3.2))
  switch (anim) {
    case 'bounce': case 'jump': case 'hop': return { x: 0, y: -ab * 14, r: 0, s: 1 }
    case 'rotate': case 'spin': return { x: 0, y: 0, r: anim === 'spin' ? (t * 120) % 360 : s1 * 10, s: 1 }
    case 'float': case 'rain': return { x: 0, y: s1 * 6, r: 0, s: 1 }
    case 'wiggle': case 'shake': return { x: anim === 'shake' ? s2 * 4 : 0, y: 0, r: anim === 'wiggle' ? s2 * 7 : 0, s: 1 }
    case 'fly': case 'flap': case 'path': return { x: Math.sin(t * 1.5) * 12, y: Math.sin(t * 3) * 8 - 6, r: s1 * 6, s: 1 }
    case 'walk': case 'drive': case 'swim': return { x: Math.sin(t * 1.2) * 14, y: anim === 'drive' ? 0 : s2 * 2, r: anim === 'swim' ? s1 * 4 : 0, s: 1 }
    case 'grow': case 'pulse': case 'open': case 'split': case 'peel': return { x: 0, y: 0, r: 0, s: 1 + Math.sin(t * 3.5) * 0.06 }
    case 'roar': return { x: 0, y: 0, r: s2 * 2, s: 1 + Math.max(0, Math.sin(t * 2)) * 0.1 }
    case 'swing': case 'sway': case 'wave': return { x: 0, y: 0, r: s1 * 10, s: 1 }
    default: return NO_MOTION
  }
}
