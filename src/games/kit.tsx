import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Confetti } from '../components/Celebration'
import { BackLink, Button, Card, ProgressBar } from '../components/ui'
import { categoryById } from '../data/categories'
import { useSpeech } from '../hooks/useSpeech'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import { GAMES } from '../data/games'
import { setLabel, type WordGameId } from './wordGames'

/** Colours and labels for a game on a word set. */
export function useGameLook(game: WordGameId, set: string) {
  const info = GAMES.find((g) => g.id === game)!
  const cat = set === 'mix' ? undefined : categoryById(set)
  return {
    info,
    title: setLabel(set),
    color: cat?.color ?? '#8C5CE6',
    bg: cat?.bg ?? info.bg,
  }
}

/** Intro card shared by every word game. */
export function GameIntro({ game, set, rules, count, onStart }: { game: WordGameId; set: string; rules: [string, string][]; count: string; onStart: () => void }) {
  const { info, title, color, bg } = useGameLook(game, set)
  return (
    <div className="space-y-5">
      <BackLink to={`/games?play=${game}`} label="Games" />
      <Card className="relative mx-auto max-w-xl overflow-hidden p-8 text-center" style={{ background: `radial-gradient(100% 70% at 50% 0%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 60%), ${bg}` }}>
        <div className="relative mx-auto grid h-36 w-36 place-items-center rounded-full bg-white/80 shadow-[inset_0_2px_0_#fff,0_14px_30px_-12px_rgba(60,30,90,0.35)] ring-4 ring-white">
          <motion.p className="emoji-3d text-8xl" animate={{ rotate: [0, -10, 10, 0] }} transition={{ duration: 2, repeat: Infinity }} aria-hidden>{info.emoji}</motion.p>
        </div>
        <h1 className="relative mt-4 font-display text-4xl font-bold text-[#2B1F4A]">{info.name}</h1>
        <p className="relative font-display font-semibold" style={{ color }}>{title}</p>
        <ol className="relative mx-auto mt-5 max-w-sm space-y-2 text-left text-lg text-[#3B2F55]">
          {rules.map(([icon, text]) => (
            <li key={text} className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-2.5 shadow-[0_2px_0_rgba(43,31,74,0.05)]"><span aria-hidden className="text-2xl">{icon}</span>{text}</li>
          ))}
        </ol>
        <p className="relative mt-4 text-[#6B5F86]">{count} · no rush, take your time!</p>
        <Button className="relative mt-6" size="lg" tone="leaf" onClick={onStart} autoFocus>Start ▶</Button>
      </Card>
    </div>
  )
}

/** Quit link, progress bar and star counter. */
export function GameTopBar({ game, value, color, stars }: { game: WordGameId; value: number; color: string; stars: number }) {
  return (
    <div className="flex items-center gap-3">
      <BackLink to={`/games?play=${game}`} label="Quit" />
      <ProgressBar className="flex-1" value={value} color={color} />
      <motion.span key={stars} initial={{ scale: 1.35 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}
        className="inline-flex items-center gap-1 rounded-full bg-gradient-to-b from-[#FFF7D6] to-[#FFE89A] px-3 py-1.5 font-display font-bold text-[#8A5A00] ring-1 ring-[#F5D66B] shadow-[0_3px_0_#EFCB52]">⭐ {stars}</motion.span>
    </div>
  )
}

/** Green "well done" or yellow hint banner under the play area. */
export function Feedback({ kind, text, onNext, nextLabel }: { kind: 'ok' | 'hint' | null; text: string; onNext?: () => void; nextLabel?: string }) {
  return (
    <div className="mx-auto min-h-24 max-w-3xl" aria-live="polite">
      <AnimatePresence mode="wait">
        {kind === 'ok' ? (
          <motion.div key={'ok' + text} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="flex flex-wrap items-center gap-4 rounded-[28px] bg-gradient-to-b from-[#EEFBF1] to-[#DDF5E2] p-5 ring-1 ring-[#BDEBC8] shadow-[0_6px_0_#BDEBC8,0_16px_30px_-14px_rgba(46,142,72,0.45)]">
            <motion.span className="emoji-3d text-5xl" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 10 }} aria-hidden>🎉</motion.span>
            <p className="flex-1 font-display text-2xl font-bold text-[#2B8A3E]">{text}</p>
            {onNext && <Button tone="leaf" onClick={onNext} autoFocus>{nextLabel ?? 'Next'} →</Button>}
          </motion.div>
        ) : kind === 'hint' ? (
          <motion.div key={'hint' + text} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            className="flex items-center gap-4 rounded-[28px] bg-gradient-to-b from-[#FFFBEB] to-[#FFF1C7] p-5 ring-1 ring-[#F8DE8A] shadow-[0_6px_0_#F8DE8A]">
            <span className="emoji-3d text-4xl" aria-hidden>💡</span>
            <p className="font-display text-xl font-semibold text-[#8A5A00]">{text}</p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

/** Results screen: saves the game once, then offers replay / another set. */
export function GameResults({ game, set, stars, max, correct, total, onReplay, extra }: {
  game: WordGameId; set: string; stars: number; max: number; correct: number; total: number; onReplay: () => void; extra?: ReactNode
}) {
  const nav = useNavigate()
  const { completeGame } = useProgress()
  const { speak } = useSpeech()
  const { title, color, bg } = useGameLook(game, set)
  const [first, setFirst] = useState(false)
  const saved = useRef(false)
  useEffect(() => {
    if (saved.current) return
    saved.current = true
    setFirst(completeGame(`${game}/${set}`, stars, correct, total))
    sfx.celebrate()
    void speak(stars >= max - 1 ? 'Amazing! You are a superstar!' : 'Well done! You did it!')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const trophies = stars >= max ? 3 : stars >= max * 0.6 ? 2 : 1
  return (
    <div className="space-y-5">
      <Confetti />
      <Card className="relative mx-auto max-w-xl overflow-hidden p-8 text-center" style={{ background: `linear-gradient(180deg, ${bg} 0%, #FFFFFF 45%)` }}>
        <span className="rays pointer-events-none absolute left-1/2 top-24 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70" aria-hidden />
        <p className="relative inline-block rounded-full bg-white px-4 py-1 font-display text-base font-semibold shadow-[0_3px_0_rgba(43,31,74,0.06)]" style={{ color }}>{title}</p>
        <h1 className="relative mt-2 font-display text-4xl font-bold text-[#2B1F4A] sm:text-5xl">{trophies === 3 ? 'Perfect!' : trophies === 2 ? 'Great job!' : 'Well done!'}</h1>
        <div className="relative my-5 flex items-end justify-center gap-2" aria-label={`${trophies} of 3 big stars`}>
          {[0, 1, 2].map((k) => (
            <motion.span key={k} className={`emoji-3d ${k === 1 ? 'text-7xl sm:text-8xl' : 'text-6xl sm:text-7xl'}`} initial={{ scale: 0, rotate: -90, y: 20 }} animate={{ scale: 1, rotate: 0, y: k === 1 ? -8 : 0 }}
              transition={{ delay: 0.3 + k * 0.25, type: 'spring', stiffness: 220, damping: 10 }}
              style={{ filter: k < trophies ? 'drop-shadow(0 6px 10px rgba(217,154,0,0.45))' : 'grayscale(1) opacity(0.3)' }} aria-hidden>⭐</motion.span>
          ))}
        </div>
        <div className="relative grid grid-cols-2 gap-3">
          <Stat label="Stars won" value={`+${stars}`} />
          <Stat label="First try" value={`${correct}/${total}`} />
        </div>
        {extra}
        {first && <p className="pop-in relative mt-4 rounded-2xl bg-gradient-to-b from-[#FFF7D6] to-[#FFEBA6] p-3 font-display font-semibold text-[#8A5A00] ring-1 ring-[#F5D66B]">🏆 First time playing this one. Well done!</p>}
        <div className="relative mt-6 flex flex-wrap justify-center gap-3">
          <Button tone="sun" onClick={onReplay}>🔁 Play again</Button>
          <Button tone="leaf" onClick={() => nav(`/games?play=${game}`)}>More words →</Button>
          <Button tone="white" onClick={() => nav('/games')}>Games</Button>
        </div>
      </Card>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/90 p-3 ring-1 ring-[#ECE6F5] shadow-[0_4px_0_#ECE6F5]">
      <p className="font-display text-2xl font-bold text-[#2B1F4A]">{value}</p>
      <p className="text-sm text-[#6B5F86]">{label}</p>
    </div>
  )
}

/** Big round "hear it again" button. */
export function SpeakButton({ onClick, color, label, children }: { onClick: () => void; color: string; label: string; children?: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className="gloss press inline-flex min-h-14 items-center gap-2 rounded-full px-5 font-display text-lg font-semibold text-white focus-visible:outline-4 focus-visible:outline-sky-400"
      style={{ background: color, boxShadow: `0 4px 0 ${color}aa, 0 10px 18px -8px ${color}` }}>
      🔊 {children}
    </button>
  )
}
