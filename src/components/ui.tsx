import { motion, useReducedMotion } from 'framer-motion'
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { sfx } from '../services/sfx'

type Tone = 'sun' | 'sky' | 'leaf' | 'berry' | 'grape' | 'white'
const TONES: Record<Tone, string> = {
  sun: 'bg-gradient-to-b from-[#FFD95E] to-[#FFC028] text-[#5A3B00] shadow-[0_6px_0_#D99A00,0_12px_20px_-6px_rgba(217,154,0,0.45)]',
  sky: 'bg-gradient-to-b from-[#5CB9FA] to-[#2E9BEF] text-white shadow-[0_6px_0_#1F78BF,0_12px_20px_-6px_rgba(31,120,191,0.45)] [text-shadow:0_1px_0_rgba(0,0,0,0.15)]',
  leaf: 'bg-gradient-to-b from-[#62D17F] to-[#3FB65F] text-white shadow-[0_6px_0_#2E8E48,0_12px_20px_-6px_rgba(46,142,72,0.45)] [text-shadow:0_1px_0_rgba(0,0,0,0.15)]',
  berry: 'bg-gradient-to-b from-[#FF6D69] to-[#EC4441] text-white shadow-[0_6px_0_#B5302D,0_12px_20px_-6px_rgba(181,48,45,0.45)] [text-shadow:0_1px_0_rgba(0,0,0,0.15)]',
  grape: 'bg-gradient-to-b from-[#A077F0] to-[#7F4DE0] text-white shadow-[0_6px_0_#6236B8,0_12px_20px_-6px_rgba(98,54,184,0.5)] [text-shadow:0_1px_0_rgba(0,0,0,0.15)]',
  white: 'bg-gradient-to-b from-white to-[#F8F5FF] text-[#3B2F55] ring-1 ring-[#ECE6F5] shadow-[0_6px_0_#E3DCF0,0_12px_20px_-8px_rgba(80,60,140,0.25)]',
}

/** Chunky, tactile 3D button. */
export function Button({ tone = 'sun', size = 'md', className = '', children, onClick, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; size?: 'sm' | 'md' | 'lg' }) {
  const sz = size === 'lg' ? 'text-2xl px-8 py-4 min-h-16' : size === 'sm' ? 'text-base px-4 py-2 min-h-11' : 'text-xl px-6 py-3 min-h-14'
  return (
    <button
      {...rest}
      onClick={(e) => { sfx.tap(); onClick?.(e) }}
      className={`gloss font-display font-semibold rounded-[22px] transition-[transform,box-shadow] duration-150 ease-[cubic-bezier(.34,1.56,.64,1)] hover:-translate-y-0.5 active:translate-y-[5px] active:scale-[0.98] active:shadow-[0_1px_0_rgba(0,0,0,0.15)] disabled:opacity-50 disabled:active:translate-y-0 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-400 inline-flex items-center justify-center gap-2 ${TONES[tone]} ${sz} ${className}`}
    >
      {children}
    </button>
  )
}

export function Card({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`rounded-[28px] bg-white ring-1 ring-[#ECE6F5]/80 shadow-[0_1px_0_rgba(255,255,255,0.9)_inset,0_2px_4px_rgba(80,60,140,0.05),0_14px_34px_-10px_rgba(80,60,140,0.18)] ${className}`} style={style}>{children}</div>
}

export function BackLink({ to, label = 'Back' }: { to: string; label?: string }) {
  return (
    <Link to={to} onClick={() => sfx.tap()} className="press inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 font-display font-semibold text-[#3B2F55] ring-1 ring-[#ECE6F5] shadow-[0_3px_0_#E3DCF0,0_8px_16px_-8px_rgba(80,60,140,0.3)] min-h-11 focus-visible:outline-4 focus-visible:outline-sky-400" aria-label={label}>
      <span aria-hidden className="text-xl">←</span> {label}
    </Link>
  )
}

export function ProgressBar({ value, color = '#4CC26B', className = '' }: { value: number; color?: string; className?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div className={`h-4 rounded-full bg-[#2B1F4A]/[0.07] shadow-[inset_0_2px_3px_rgba(43,31,74,0.1)] overflow-hidden ${className}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className="bar-shine h-full rounded-full shadow-[inset_0_-2px_0_rgba(0,0,0,0.12)]" style={{ backgroundColor: color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
    </div>
  )
}

export function StarPill({ count }: { count: number }) {
  return (
    <motion.span key={count} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#FFF7D6] to-[#FFE89A] px-3 py-1.5 font-display font-bold text-[#8A5A00] ring-1 ring-[#F5D66B] shadow-[0_3px_0_#EFCB52,0_6px_12px_-6px_rgba(217,154,0,0.5)]">
      <span aria-hidden>⭐</span>{count}<span className="sr-only"> stars</span>
    </motion.span>
  )
}

/** Animated waveform bars, shown while audio is playing. */
export function Waveform({ active, color = '#3BA7F5' }: { active: boolean; color?: string }) {
  const reduce = useReducedMotion()
  return (
    <span className="inline-flex items-end gap-1 h-8" aria-hidden>
      {[0.5, 0.9, 0.6, 1, 0.7, 0.4].map((h, i) => (
        <motion.span key={i} className="w-1.5 rounded-full" style={{ background: color, height: 32 }}
          animate={active && !reduce ? { scaleY: [0.3, h, 0.4, h * 0.8, 0.3] } : { scaleY: 0.25 }}
          transition={active ? { duration: 0.8, repeat: Infinity, delay: i * 0.08 } : { duration: 0.2 }} />
      ))}
    </span>
  )
}
