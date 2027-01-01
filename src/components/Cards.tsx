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
        className="press group relative flex aspect-[3/4] flex-col justify-end sm:aspect-[4/5] overflow-hidden rounded-[28px] p-2.5 ring-1 ring-black/5 transition-transform hover:-translate-y-1 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        style={{ background: cat.bg, boxShadow: `0 6px 0 ${cat.color}33, 0 14px 24px -12px ${cat.color}66` }}
        aria-label={`${cat.name}, ${explored} of ${words.length} words explored`}>
        <img src={`/cards/categories/${cat.id}.webp`} alt="" aria-hidden loading="lazy" decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        {explored === words.length && <span className="pop-in absolute right-3 top-3 text-2xl" title="Completed" aria-hidden>🏆</span>}
        <span className="relative -mx-1.5 -mb-1.5 flex flex-col gap-0.5 rounded-[20px] bg-white/92 p-2.5 sm:p-3 shadow-[0_6px_18px_-8px_rgba(43,31,74,0.45)] ring-1 ring-white/70 backdrop-blur-md">
          <span className="font-display text-base font-bold leading-tight sm:text-xl" style={{ color: cat.color }}>{cat.name}</span>
          <span className="line-clamp-2 text-xs leading-snug text-[#6B5F86] sm:text-sm">{cat.blurb}</span>
          <ProgressBar className="mt-1.5 !h-2.5" value={explored / words.length} color={cat.color} />
        </span>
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
      <span className="relative mt-1 text-center font-display text-lg font-bold leading-tight" translate="no" style={{ color }}>{item.word}</span>
    </Link>
  )
}
