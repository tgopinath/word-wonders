import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { wordsInCategory } from '../data/vocabulary'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import type { Category, VocabItem } from '../types'
import { ProgressBar } from './ui'

export function CategoryCard({ cat, index = 0 }: { cat: Category; index?: number }) {
  const { progress } = useProgress()
  const reduce = useReducedMotion()
  const words = wordsInCategory(cat.id)
  const explored = words.filter((w) => progress.words[w.id]?.explored).length
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * 0.03, 0.5) }}>
      <Link to={`/category/${cat.id}`} onClick={() => sfx.pop()}
        className="press group relative block overflow-hidden rounded-[28px] p-4 ring-1 ring-black/[0.03] transition-transform hover:-translate-y-1 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        style={{ background: `radial-gradient(120% 90% at 85% 0%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 55%), ${cat.bg}`, boxShadow: `0 6px 0 ${cat.color}33, 0 14px 24px -12px ${cat.color}66, inset 0 1px 0 rgba(255,255,255,0.9)` }}
        aria-label={`${cat.name}, ${explored} of ${words.length} words explored`}>
        <span className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full opacity-[0.12]" style={{ background: cat.color }} aria-hidden />
        <div className="relative flex items-start justify-between">
          <span className="grid h-16 w-16 place-items-center rounded-[22px] bg-white/70 shadow-[inset_0_1px_0_#fff,0_4px_10px_-4px_rgba(60,30,90,0.25)] sm:h-20 sm:w-20" aria-hidden>
            <span className="emoji-3d text-[2.6rem] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 sm:text-5xl">{cat.emoji}</span>
          </span>
          {explored === words.length && <span className="pop-in text-2xl" title="Completed" aria-hidden>🏆</span>}
        </div>
        <p className="relative mt-2.5 font-display text-lg font-bold leading-tight sm:text-xl" style={{ color: cat.color }}>{cat.name}</p>
        <p className="relative text-sm text-[#6B5F86]">{cat.blurb}</p>
        <ProgressBar className="relative mt-3 !h-2.5" value={explored / words.length} color={cat.color} />
      </Link>
    </motion.div>
  )
}

/** Small word thumbnail used in galleries, search and favorites. */
export function WordThumb({ item, color, to }: { item: VocabItem; color: string; to?: string }) {
  const { progress } = useProgress()
  const w = progress.words[item.id]
  const fav = progress.favorites.includes(item.id)
  return (
    <Link to={to ?? `/word/${item.id}`} onClick={() => sfx.pop()} aria-label={`${item.word}${w?.explored ? ', explored' : ''}${fav ? ', favorite' : ''}`}
      className="press group relative flex flex-col items-center overflow-hidden rounded-[26px] bg-white p-3 pb-4 ring-1 ring-[#ECE6F5] transition-transform hover:-translate-y-1 focus-visible:outline-4 focus-visible:outline-sky-400"
      style={{ boxShadow: `0 6px 0 ${color}22, 0 12px 22px -12px ${color}55` }}>
      <span className="pointer-events-none absolute inset-x-3 top-3 h-[5.5rem] rounded-[20px] sm:h-[6.5rem]" style={{ background: `radial-gradient(circle at 50% 60%, ${color}26 0%, ${color}0d 55%, transparent 75%)` }} aria-hidden />
      {w?.explored && <span className="absolute left-2 top-2 z-10 grid h-7 w-7 place-items-center rounded-full bg-gradient-to-b from-[#62D17F] to-[#3FB65F] text-sm font-bold text-white shadow-[0_2px_0_#2E8E48] ring-2 ring-white" aria-label="explored">✓</span>}
      {fav && <span className="absolute right-2 top-2 z-10 text-lg" aria-label="favorite">💖</span>}
      <span className="emoji-3d relative grid h-20 place-items-center text-6xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 sm:h-24 sm:text-7xl" aria-hidden>
        {item.glyph ? <span className="font-display font-bold" style={{ color }}>{item.glyph}</span> : item.emoji}
      </span>
      <span className="relative mt-1 text-center font-display text-lg font-bold leading-tight" style={{ color }}>{item.word}</span>
    </Link>
  )
}
