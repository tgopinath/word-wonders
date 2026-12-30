import type { CSSProperties, ReactNode } from 'react'
import { AppleArt, BananaArt } from '../art/FruitArt'
import { categoryById } from '../data/categories'
import { type Episode } from '../data/episodes'
import { wordById } from '../data/vocabulary'
import type { VocabItem } from '../types'
import { BearArt, type BearPart } from './BearArt'
import { frameAt, type Frame } from './player'
import { Scenery } from './Scenery'
import { graphemes, NO_MOTION, wordMotion } from './motion'

/**
 * Draws one frame of an episode at time `t`. Every position is computed from t,
 * so pausing freezes the picture and scrubbing shows the right moment.
 * Sizes use container units (cqw), so the cartoon scales from a 360 px phone to full screen.
 */
export function Stage({ ep, t, captions, still, children }: { ep: Episode; t: number; captions: boolean; still: boolean; children?: ReactNode }) {
  const f = frameAt(ep, t)
  const cat = categoryById(ep.categoryId)
  const color = cat?.color ?? '#8C5CE6'
  const bearMode = ep.words[0]?.pic?.startsWith('bear:') ?? false
  const mood = f.beat.mood
  return (
    <div className="absolute inset-0 overflow-hidden select-none" style={{ containerType: 'inline-size' }}>
      <Scenery kind={ep.scene} mood={mood} t={t} still={still} />
      {f.phase === 'intro' && <Intro ep={ep} f={f} still={still} color={color} bearMode={bearMode} />}
      {(f.phase === 'story' || f.phase === 'spell') && <WordScene ep={ep} f={f} t={t} still={still} color={color} bearMode={bearMode} />}
      {f.phase === 'outro' && <Outro ep={ep} f={f} still={still} color={color} bearMode={bearMode} />}
      {captions && <Caption ep={ep} f={f} />}
      {children}
    </div>
  )
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const easeOutBack = (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2) }
const cqw = (n: number) => `${n}cqw`

function Hero({ ep, x, y = 0, r = 0, size = 15, bearPart, bearMode, t }: { ep: Episode; x: number; y?: number; r?: number; size?: number; bearPart?: BearPart; bearMode: boolean; t: number }) {
  if (bearMode) {
    return (
      <div className="absolute bottom-[8%]" style={{ left: `${x}%`, transform: `translate(-50%, ${y}cqw)` }}>
        <BearArt part={bearPart} t={t} size={cqw(size * 1.9)} />
      </div>
    )
  }
  return (
    <span className="emoji-3d absolute bottom-[9%] leading-none" style={{ left: `${x}%`, fontSize: cqw(size), transform: `translate(-50%, ${y}cqw) rotate(${r}deg)` }} aria-hidden>{ep.hero}</span>
  )
}

function Intro({ ep, f, still, color, bearMode }: { ep: Episode; f: Frame; still: boolean; color: string; bearMode: boolean }) {
  const walk = still ? 1 : clamp01(f.local / 2.2)
  const bob = still ? 0 : -Math.abs(Math.sin(f.local * 7)) * 1.4 * (1 - walk * 0.6)
  const titleIn = still ? 1 : easeOutBack(clamp01(f.local / 0.6))
  const fadeOut = 1 - clamp01((f.progress - 0.82) / 0.18)
  const cat = categoryById(ep.categoryId)
  return (
    <>
      <div className="absolute left-1/2 top-[9%] w-[78%] rounded-[3cqw] bg-white/90 text-center shadow-[0_1cqw_3cqw_rgba(43,31,74,0.25)]"
        style={{ transform: `translateX(-50%) scale(${titleIn})`, opacity: fadeOut, padding: `${cqw(1.6)} ${cqw(2.5)}` }}>
        <p className="font-display font-bold uppercase tracking-wider" style={{ color, fontSize: cqw(2.4) }}>Episode {ep.number} · {cat?.name}</p>
        <p className="font-display font-bold leading-tight text-[#2B1F4A]" style={{ fontSize: cqw(5.2) }}>{ep.title}</p>
      </div>
      <Hero ep={ep} x={bearMode ? 50 : -10 + walk * 26} y={bob} bearMode={bearMode} t={f.local} size={bearMode ? 13 : 16} />
    </>
  )
}

function WordScene({ ep, f, t, still, color, bearMode }: { ep: Episode; f: Frame; t: number; still: boolean; color: string; bearMode: boolean }) {
  const item = f.beat.wordId ? wordById(f.beat.wordId) : undefined
  if (!item) return null
  const word = item.word
  const pop = still ? 1 : easeOutBack(clamp01(f.local / 0.45))
  const fade = clamp01((f.beat.end - f.beat.start - f.local) / 0.3)
  const m = still ? NO_MOTION : wordMotion(item.animation, f.local)
  const hop = still ? 0 : -Math.max(0, Math.sin(Math.min(f.local, 0.6) / 0.6 * Math.PI)) * 4
  const talk = still || f.phase !== 'story' ? 0 : -Math.abs(Math.sin(f.local * 6)) * 0.6
  const bearPart = f.beat.pic?.startsWith('bear:') ? (f.beat.pic.slice(5) as BearPart) : undefined
  return (
    <>
      {bearMode
        ? <Hero ep={ep} x={50} y={0} bearMode t={t} bearPart={bearPart} size={13} />
        : <Hero ep={ep} x={16} y={hop + talk} bearMode={false} t={t} />}
      {!bearMode && (
        <div className="absolute bottom-[12%] left-[64%] grid place-items-center"
          style={{ width: cqw(30), height: cqw(30), opacity: fade, transform: `translate(-50%, 0) translate(${m.x}%, ${m.y}%) rotate(${m.r}deg) scale(${pop * m.s})` }}>
          <Pic item={item} pic={f.beat.pic} t={f.local} />
        </div>
      )}
      {f.phase === 'spell' && <SpellCard word={word} f={f} color={color} still={still} />}
    </>
  )
}

/** The word's picture: the episode's own picture if it has one, the custom apple/banana art, or the word's emoji. */
function Pic({ item, pic, t }: { item: VocabItem; pic?: string; t: number }) {
  // The custom apple / banana art, sized to the stage (the svg's width attribute is overridden by CSS).
  if (!pic && (item.asset === 'apple' || item.asset === 'banana')) {
    return (
      <div className="[&>svg]:h-auto [&>svg]:w-full" style={{ width: cqw(19) }}>
        {item.asset === 'apple' ? <AppleArt size={150} active={t > 0.4 && t < 1.6} /> : <BananaArt size={150} peeled={t > 0.6} />}
      </div>
    )
  }
  const art = pic ?? item.emoji ?? item.glyph ?? '❓'
  const parts = graphemes(art)
  if (parts.length > 1) {
    const per = parts.length <= 3 ? 9 : parts.length <= 6 ? 7 : 5.6
    return (
      <div className="flex flex-wrap items-center justify-center" style={{ width: cqw(34), gap: cqw(0.6) }}>
        {parts.map((p, i) => <span key={i} className="emoji-3d leading-none" style={{ fontSize: cqw(per) }}>{p}</span>)}
      </div>
    )
  }
  return <span className="emoji-3d leading-none" style={{ fontSize: cqw(20) }}>{art}</span>
}

function SpellCard({ word, f, color, still }: { word: string; f: Frame; color: string; still: boolean }) {
  const chars = [...word]
  const letterIdx: number[] = []
  let k = 0
  for (const c of chars) letterIdx.push(/[A-Za-z]/.test(c) ? k++ : -1)
  const single = k <= 1
  const fs = Math.min(11, 118 / Math.max(4, chars.length))
  const since = f.local - ((f.beat.spellAt ?? f.beat.start) - f.beat.start)
  const pop = still ? 1 : easeOutBack(clamp01(since / 0.35))
  const current = f.spelled ? -1 : f.lettersShown - 1
  const style: CSSProperties = { transform: `translateX(-50%) scale(${pop * (f.spelled && !still ? 1 + Math.max(0, Math.sin((since - 3) * 6)) * 0.04 : 1)})`, padding: `${cqw(1)} ${cqw(2.4)}` }
  return (
    <div className="absolute left-1/2 top-[6%] max-w-[94%] rounded-[3cqw] bg-white/95 text-center shadow-[0_1cqw_3cqw_rgba(43,31,74,0.28)]" style={style} aria-hidden>
      <p className="whitespace-nowrap font-display font-bold leading-none" style={{ fontSize: cqw(fs) }}>
        {chars.map((c, i) => {
          const li = letterIdx[i]
          const shown = single ? f.lettersShown > 0 : li < 0 ? f.lettersShown > (letterIdx[i - 1] ?? -1) + 1 : li < f.lettersShown
          const isCur = li >= 0 && li === current
          return (
            <span key={i} className="inline-block" style={{
              color: f.spelled || isCur ? color : '#2B1F4A',
              opacity: shown ? 1 : 0.12,
              transform: isCur && !still ? 'translateY(-0.08em) scale(1.22)' : 'none',
              transition: 'transform 120ms, color 120ms, opacity 120ms',
              minWidth: c === ' ' ? '0.35em' : undefined,
            }}>{c}</span>
          )
        })}
      </p>
    </div>
  )
}

function Outro({ ep, f, still, color, bearMode }: { ep: Episode; f: Frame; still: boolean; color: string; bearMode: boolean }) {
  const items = ep.words.map((w) => ({ w, item: wordById(w.id) })).filter((x) => x.item)
  const endIn = still ? 1 : easeOutBack(clamp01((f.local - 0.6) / 0.6))
  return (
    <>
      <div className="absolute left-1/2 top-[7%] -translate-x-1/2 text-center">
        <p className="font-display font-bold leading-none text-white [text-shadow:0_0.5cqw_0_rgba(43,31,74,0.35)]" style={{ fontSize: cqw(9), transform: `scale(${endIn})`, WebkitTextStroke: `0.25cqw ${color}` }}>The End</p>
      </div>
      <div className="absolute left-1/2 top-[34%] flex w-[86%] -translate-x-1/2 flex-wrap justify-center" style={{ gap: cqw(1.2) }}>
        {items.map(({ w, item }, i) => {
          const y = still ? 0 : -Math.max(0, Math.sin(f.local * 5 - i * 0.6)) * 1.6
          const p = graphemes(w.pic && !w.pic.startsWith('bear:') ? w.pic : item!.emoji ?? item!.glyph ?? '')
          return <span key={w.id} className="emoji-3d leading-none" style={{ fontSize: cqw(6.4), transform: `translateY(${y}cqw)` }}>{bearMode ? '⭐' : p[0]}</span>
        })}
      </div>
      <Hero ep={ep} x={50} y={still ? 0 : -Math.abs(Math.sin(f.local * 4)) * 3} bearMode={bearMode} t={f.local} size={bearMode ? 9 : 14} />
    </>
  )
}

function Caption({ ep, f }: { ep: Episode; f: Frame }) {
  let text: ReactNode = null
  if (f.phase === 'intro') text = f.local < 2.3 ? ep.title : ep.intro
  else if (f.phase === 'outro') text = ep.outro
  else {
    const item = f.beat.wordId ? wordById(f.beat.wordId) : undefined
    if (f.phase === 'story' || !item) text = highlight(f.beat.text, item?.word)
    else {
      const letters = [...item.word].filter((c) => /[A-Za-z]/.test(c))
      text = <><b style={{ color: '#FFE27A' }}>{item.word}</b>{letters.length > 1 ? ` · ${letters.slice(0, Math.max(0, f.lettersShown)).join(' - ').toUpperCase()}` : ''}</>
    }
  }
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[3%] flex justify-center px-[3%]">
      <p className="max-w-full rounded-[1.6cqw] bg-[#140C28]/75 text-center font-display font-semibold leading-snug text-white" style={{ fontSize: 'max(12px, 3.1cqw)', padding: `${cqw(0.6)} ${cqw(1.6)}` }} aria-live="off">{text}</p>
    </div>
  )
}

function highlight(line: string, word: string | undefined): ReactNode {
  if (!word) return line
  const i = line.toLowerCase().indexOf(word.toLowerCase())
  if (i < 0) return line
  return <>{line.slice(0, i)}<b style={{ color: '#FFE27A' }}>{line.slice(i, i + word.length)}</b>{line.slice(i + word.length)}</>
}
