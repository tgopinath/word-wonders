import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatedObject } from '../components/AnimatedObject'
import { Confetti } from '../components/Celebration'
import { BackLink, Button, Card, ProgressBar, Waveform } from '../components/ui'
import { categoryById } from '../data/categories'
import { lessonById, lessonsForCategory, VOCABULARY, wordById, wordsInCategory } from '../data/vocabulary'
import { useSpeech } from '../hooks/useSpeech'
import { dueWords } from '../services/progress'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import type { VocabItem } from '../types'
import { buildRounds, MAX_STARS_PER_ROUND, starsFor, type Round } from './findLogic'

type Phase = 'intro' | 'play' | 'results'

export function FindObjectGame() {
  const { lessonId = '' } = useParams()
  const { progress } = useProgress()

  // Resolve the word pool once per mount: a lesson, or the revision list.
  const setup = useMemo(() => {
    if (lessonId === 'review') {
      const ids = dueWords(progress)
      const fill = progress.recent.filter((id) => !ids.includes(id))
      const pool = [...ids, ...fill].map((id) => wordById(id)).filter((w): w is VocabItem => !!w).slice(0, 8)
      return { title: 'Revision time', pool, distractors: VOCABULARY, backTo: '/learning', backLabel: 'My Learning', color: '#8C5CE6', bg: '#EEE6FF', lessonKey: null as string | null }
    }
    const lesson = lessonById(lessonId)
    if (!lesson) return null
    const cat = categoryById(lesson.categoryId)!
    return {
      title: `${cat.name} · Lesson ${lesson.index + 1}`,
      pool: lesson.wordIds.map((id) => wordById(id)!),
      distractors: wordsInCategory(cat.id),
      backTo: `/category/${cat.id}`, backLabel: cat.name, color: cat.color, bg: cat.bg, lessonKey: lesson.id,
    }
  }, [lessonId]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!setup) {
    return <Card className="p-10 text-center"><p className="text-6xl">🧐</p><p className="mt-3 font-display text-2xl font-bold">That game could not be found.</p><BackLink to="/games" label="Games" /></Card>
  }
  if (setup.pool.length < 2) {
    return (
      <div className="space-y-4">
        <BackLink to={setup.backTo} label={setup.backLabel} />
        <Card className="p-10 text-center">
          <p className="text-6xl" aria-hidden>🌱</p>
          <h1 className="mt-3 font-display text-2xl font-bold text-[#2B1F4A]">Nothing to practise yet</h1>
          <p className="mt-2 text-[#6B5F86]">Explore some words and play a game first. Words you find tricky will come back here.</p>
        </Card>
      </div>
    )
  }
  return <Game key={lessonId} {...setup} />
}

interface GameProps {
  title: string; pool: VocabItem[]; distractors: VocabItem[]
  backTo: string; backLabel: string; color: string; bg: string; lessonKey: string | null
}

function Game({ title, pool, distractors, backTo, backLabel, color, bg, lessonKey }: GameProps) {
  const nav = useNavigate()
  const { answer, completeLesson, addStars } = useProgress()
  const { speak, speaking } = useSpeech()
  const [phase, setPhase] = useState<Phase>('intro')
  const [rounds, setRounds] = useState<Round[]>(() => buildRounds(pool, distractors))
  const [i, setI] = useState(0)
  const [wrongs, setWrongs] = useState<string[]>([])
  const [solved, setSolved] = useState(false)
  const [playKey, setPlayKey] = useState(0)
  const [scores, setScores] = useState<number[]>([])
  const [reward, setReward] = useState<{ bonus: number; firstTime: boolean } | null>(null)
  const savedRef = useRef(false)

  const round = rounds[i]
  const target = round?.target
  const question = target ? `Where is the ${target.word}?` : ''

  useEffect(() => {
    if (phase === 'play' && target) void speak(question)
  }, [phase, i]) // eslint-disable-line react-hooks/exhaustive-deps

  // Save the result exactly once when the results screen appears.
  useEffect(() => {
    if (phase !== 'results' || savedRef.current) return
    savedRef.current = true
    const total = scores.reduce((a, b) => a + b, 0)
    if (lessonKey) setReward(completeLesson(lessonKey, total))
    else { addStars(total); setReward({ bonus: 0, firstTime: false }) }
    sfx.celebrate()
    void speak(total >= rounds.length * MAX_STARS_PER_ROUND - 1 ? 'Amazing! You are a superstar!' : 'Well done! You did it!')
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (w: VocabItem) => {
    if (solved || !target) return
    if (w.id === target.id) {
      sfx.correct()
      setSolved(true)
      setPlayKey((k) => k + 1)
      const s = starsFor(wrongs.length)
      setScores((sc) => [...sc, s])
      if (wrongs.length === 0) answer(target.id, true)
      setTimeout(() => sfx.star(), 350)
      void speak(`Excellent! You found the ${target.word}!`)
    } else {
      if (wrongs.includes(w.id)) return
      sfx.tryAgain()
      if (wrongs.length === 0) answer(target.id, false)
      setWrongs((ws) => [...ws, w.id])
      void speak(`That is the ${w.word}. ${target.hint} Try again!`)
    }
  }

  const nextRound = () => {
    if (i + 1 >= rounds.length) { setPhase('results'); return }
    setI(i + 1); setWrongs([]); setSolved(false); setPlayKey(0)
  }

  const replay = () => {
    setRounds(buildRounds(pool, distractors))
    setI(0); setWrongs([]); setSolved(false); setScores([]); setReward(null); setPlayKey(0)
    savedRef.current = false
    setPhase('play')
  }

  // ---------- Intro ----------
  if (phase === 'intro') {
    return (
      <div className="space-y-5">
        <BackLink to={backTo} label={backLabel} />
        <Card className="relative mx-auto max-w-xl overflow-hidden p-8 text-center" style={{ background: `radial-gradient(100% 70% at 50% 0%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 60%), ${bg}` }}>
          <span className="pointer-events-none absolute -left-10 -top-10 h-36 w-36 rounded-full opacity-[0.12]" style={{ background: color }} aria-hidden />
          <span className="pointer-events-none absolute -bottom-14 -right-10 h-44 w-44 rounded-full opacity-[0.10]" style={{ background: color }} aria-hidden />
          <div className="relative mx-auto grid h-36 w-36 place-items-center rounded-full bg-white/80 shadow-[inset_0_2px_0_#fff,0_14px_30px_-12px_rgba(60,30,90,0.35)] ring-4 ring-white">
            <motion.p className="emoji-3d text-8xl" animate={{ rotate: [0, -10, 10, 0] }} transition={{ duration: 2, repeat: Infinity }} aria-hidden>🎯</motion.p>
          </div>
          <h1 className="relative mt-4 font-display text-4xl font-bold text-[#2B1F4A]">Find the Object</h1>
          <p className="relative font-display font-semibold" style={{ color }}>{title}</p>
          <ol className="relative mx-auto mt-5 max-w-sm space-y-2 text-left text-lg text-[#3B2F55]">
            <li className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-2.5 shadow-[0_2px_0_rgba(43,31,74,0.05)]"><span aria-hidden className="text-2xl">👂</span>Listen to the question.</li>
            <li className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-2.5 shadow-[0_2px_0_rgba(43,31,74,0.05)]"><span aria-hidden className="text-2xl">👆</span>Tap the right picture.</li>
            <li className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-2.5 shadow-[0_2px_0_rgba(43,31,74,0.05)]"><span aria-hidden className="text-2xl">⭐</span>Win 2 stars on the first try, 1 star after a hint.</li>
          </ol>
          <p className="relative mt-4 text-[#6B5F86]">{rounds.length} rounds · no rush, take your time!</p>
          <Button className="relative mt-6" size="lg" tone="leaf" onClick={() => setPhase('play')} autoFocus>Start ▶</Button>
        </Card>
      </div>
    )
  }

  // ---------- Results ----------
  if (phase === 'results') {
    const total = scores.reduce((a, b) => a + b, 0)
    const max = rounds.length * MAX_STARS_PER_ROUND
    const firstTry = scores.filter((s) => s === MAX_STARS_PER_ROUND).length
    const lesson = lessonKey ? lessonById(lessonKey) : undefined
    const nextLesson = lesson ? lessonsForCategory(lesson.categoryId)[lesson.index + 1] : undefined
    const trophies = total >= max ? 3 : total >= max * 0.6 ? 2 : 1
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
          <div className="relative grid grid-cols-3 gap-3">
            <Stat label="Stars won" value={`+${total}`} />
            <Stat label="First try" value={`${firstTry}/${rounds.length}`} />
            <Stat label="Bonus" value={reward?.bonus ? `+${reward.bonus}` : '—'} />
          </div>
          {reward?.firstTime && <p className="pop-in relative mt-4 rounded-2xl bg-gradient-to-b from-[#FFF7D6] to-[#FFEBA6] p-3 font-display font-semibold text-[#8A5A00] ring-1 ring-[#F5D66B]">🏆 Lesson complete! You earned a 5-star bonus.</p>}
          <div className="relative mt-6 flex flex-wrap justify-center gap-3">
            <Button tone="sun" onClick={replay}>🔁 Play again</Button>
            {nextLesson && <Button tone="leaf" onClick={() => nav(`/word/${nextLesson.wordIds[0]}`)}>Next lesson →</Button>}
            <Button tone="white" onClick={() => nav(backTo)}>{backLabel}</Button>
          </div>
        </Card>
      </div>
    )
  }

  // ---------- Play ----------
  const showHelp = wrongs.length >= 2
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <BackLink to={backTo} label="Quit" />
        <ProgressBar className="flex-1" value={(i + (solved ? 1 : 0)) / rounds.length} color={color} />
        <motion.span key={scores.length} initial={{ scale: 1.35 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}
          className="inline-flex items-center gap-1 rounded-full bg-gradient-to-b from-[#FFF7D6] to-[#FFE89A] px-3 py-1.5 font-display font-bold text-[#8A5A00] ring-1 ring-[#F5D66B] shadow-[0_3px_0_#EFCB52]">⭐ {scores.reduce((a, b) => a + b, 0)}</motion.span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 text-center">
        <h1 className="font-display text-3xl font-bold text-[#2B1F4A] sm:text-4xl">
          Where is the <span translate="no" style={{ color }}>{target.word}</span>?
        </h1>
        <button type="button" onClick={() => void speak(question)} aria-label="Hear the question again"
          className="gloss press inline-flex min-h-12 items-center gap-2 rounded-full px-4 text-white focus-visible:outline-4 focus-visible:outline-sky-400" style={{ background: color, boxShadow: `0 4px 0 ${color}aa, 0 10px 18px -8px ${color}` }}>
          🔊 <Waveform active={speaking === question} color="#fff" />
        </button>
      </div>

      <div className="mx-auto grid max-w-3xl grid-cols-2 gap-4 sm:gap-6">
        {round.options.map((w) => {
          const isWrong = wrongs.includes(w.id)
          const isRight = solved && w.id === target.id
          const glow = showHelp && !solved && w.id === target.id
          return (
            <motion.div key={w.id}
              animate={isWrong ? { x: [0, -12, 12, -8, 8, 0], opacity: 0.55 } : isRight ? { scale: [1, 1.08, 1] } : glow ? { scale: [1, 1.05, 1] } : { opacity: solved && !isRight ? 0.4 : 1 }}
              transition={glow ? { duration: 1, repeat: Infinity } : isRight ? { type: 'spring', stiffness: 300, damping: 12 } : { duration: 0.5 }}
              className={`relative grid place-items-center rounded-[32px] border-4 p-2 transition-colors ${isRight ? 'border-[#4CC26B] bg-gradient-to-b from-[#F0FCF2] to-[#D9F5DF]' : isWrong ? 'border-[#FFB4B2] bg-[#FFF4F3]' : glow ? 'border-[#FFC83D] bg-[#FFFBEB]' : 'border-white bg-white'}`}
              style={{ boxShadow: isRight ? '0 8px 0 #A7E3B4, 0 18px 30px -12px rgba(46,142,72,0.5)' : isWrong ? '0 8px 0 #FADAD9' : glow ? '0 8px 0 #F5D66B, 0 0 0 8px rgba(255,200,61,0.25)' : `0 8px 0 ${color}22, 0 16px 26px -14px ${color}80` }}>
              {!isWrong && !isRight && <span className="pointer-events-none absolute inset-4 rounded-[24px]" style={{ background: `radial-gradient(circle at 50% 55%, ${color}1f 0%, transparent 70%)` }} aria-hidden />}
              {isRight && <CorrectBurst />}
              {isRight && <span className="pop-in absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-[#62D17F] to-[#3FB65F] text-lg font-bold text-white shadow-[0_3px_0_#2E8E48] ring-2 ring-white" aria-hidden>✓</span>}
              {isWrong && <span className="pop-in absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-[#F0524F] text-lg font-bold text-white shadow-[0_3px_0_#B5302D] ring-2 ring-white" aria-hidden>✕</span>}
              <AnimatedObject item={w} size={120} playKey={isRight ? playKey : 0} idle={!solved} onTap={() => pick(w)}
                label={`Option: ${w.glyph ?? 'picture'} ${isWrong ? '(not this one)' : ''}`} />
              <AnimatePresence>
                {(isWrong || isRight) && (
                  <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="pb-2 font-display text-lg font-bold" style={{ color: isRight ? '#2B8A3E' : '#9A8FB3' }}>
                    <span translate="no">{w.word}</span>
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}
      </div>

      <div className="mx-auto min-h-24 max-w-3xl" aria-live="polite">
        <AnimatePresence mode="wait">
          {solved ? (
            <motion.div key="ok" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              className="flex flex-wrap items-center gap-4 rounded-[28px] bg-gradient-to-b from-[#EEFBF1] to-[#DDF5E2] p-5 ring-1 ring-[#BDEBC8] shadow-[0_6px_0_#BDEBC8,0_16px_30px_-14px_rgba(46,142,72,0.45)]">
              <motion.span className="emoji-3d text-5xl" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 10 }} aria-hidden>🎉</motion.span>
              <div className="flex-1">
                <p className="font-display text-2xl font-bold text-[#2B8A3E]">Excellent! You found the <span translate="no">{target.word}</span>!</p>
                <p className="font-display font-semibold text-[#8A5A00]">+{scores[scores.length - 1]} ⭐</p>
              </div>
              <Button tone="leaf" onClick={nextRound} autoFocus>{i + 1 >= rounds.length ? 'See results' : 'Next'} →</Button>
            </motion.div>
          ) : wrongs.length > 0 ? (
            <motion.div key={`hint-${wrongs.length}`} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              className="flex items-center gap-4 rounded-[28px] bg-gradient-to-b from-[#FFFBEB] to-[#FFF1C7] p-5 ring-1 ring-[#F8DE8A] shadow-[0_6px_0_#F8DE8A]">
              <span className="emoji-3d text-4xl" aria-hidden>💡</span>
              <p className="font-display text-xl font-semibold text-[#8A5A00]">
                Good try! That’s the {wordById(wrongs[wrongs.length - 1])?.word}. Hint: {target.hint}
                {showHelp && ' Look for the glowing one!'}
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}

/** Little star burst around a correct pick. Purely decorative; skipped for reduced motion. */
function CorrectBurst() {
  const reduce = useReducedMotion()
  if (reduce) return null
  return (
    <span className="pointer-events-none absolute inset-0 z-10" aria-hidden>
      {Array.from({ length: 8 }).map((_, k) => {
        const a = (k / 8) * Math.PI * 2
        return (
          <motion.span key={k} className="absolute left-1/2 top-1/2 -ml-2.5 -mt-2.5 text-xl"
            initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
            animate={{ x: Math.cos(a) * 90, y: Math.sin(a) * 90, scale: [0.3, 1.1, 0.8], opacity: [0, 1, 0] }}
            transition={{ duration: 0.9, ease: 'easeOut', delay: 0.05 }}>{k % 2 ? '✨' : '⭐'}</motion.span>
        )
      })}
    </span>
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
