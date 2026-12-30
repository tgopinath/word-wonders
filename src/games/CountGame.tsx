import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Card } from '../components/ui'
import { useSpeech } from '../hooks/useSpeech'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import { Feedback, GameIntro, GameResults, GameTopBar, useGameLook } from './kit'
import { COUNT_KINDS, countRounds, NUMBER_WORDS, poolFor, roundStars, type CountRound, type WordGameId } from './wordGames'

const RULES: [string, string][] = [['👀', 'Look at the pictures.'], ['🧮', 'Count, add or take away.'], ['👆', 'Tap the right number.']]
const KIND_RULES: Record<string, [string, string][]> = {
  'count-only': [['👀', 'Look at the pictures.'], ['👆', 'Point at each one and count.'], ['🔢', 'Tap how many there are.']],
  'count-add': [['👀', 'Look at the two groups.'], ['🧮', 'Put them together.'], ['🔢', 'Tap how many in all.']],
  'count-take': [['👀', 'Look at the pictures.'], ['🧮', 'The crossed-out ones go away.'], ['🔢', 'Tap how many are left.']],
  'count-more': [['👀', 'Look at the two groups.'], ['🔢', 'Count each group.'], ['👆', 'Tap the group that has more.']],
}
export type CountGameId = Extract<WordGameId, 'count' | 'count-only' | 'count-add' | 'count-take' | 'count-more'>
const plural = (w: string, n: number) => (n === 1 ? w.toLowerCase() : /(s|sh|ch|x)$/i.test(w) ? `${w.toLowerCase()}es` : `${w.toLowerCase()}s`)

function question(r: CountRound) {
  const name = r.item.word
  if (r.kind === 'count') return `How many ${plural(name, 2)}?`
  if (r.kind === 'add') return `${r.a} ${plural(name, r.a)} and ${r.b} more. How many in all?`
  if (r.kind === 'take') return `${r.a} ${plural(name, r.a)}. ${r.b} go away. How many are left?`
  return 'Which group has more?'
}

/** A row of the same picture, wrapping; crossed-out ones for "take away". */
function Group({ emoji, n, crossed = 0, size = 34 }: { emoji: string; n: number; crossed?: number; size?: number }) {
  return (
    <div className="flex max-w-[300px] flex-wrap justify-center gap-1" aria-label={`${n} pictures`}>
      {Array.from({ length: n }, (_, i) => (
        <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1, opacity: i >= n - crossed ? 0.28 : 1 }} transition={{ delay: i * 0.04 }}
          className="relative" style={{ fontSize: size, lineHeight: 1.1 }}>
          {emoji}{i >= n - crossed && <span className="absolute inset-0 grid place-items-center text-[#E0473B]" style={{ fontSize: size * 0.9 }}>✕</span>}
        </motion.span>
      ))}
    </div>
  )
}

/** Count and Add: early maths with the app's own word pictures (counting, adding, taking away, comparing). */
export function CountGame({ set, game = 'count' }: { set: string; game?: CountGameId }) {
  const { answer, profile } = useProgress()
  const { speak } = useSpeech()
  const { color } = useGameLook(game, set)
  const make = () => countRounds(poolFor(game, set), profile.ageGroup, Math.random, undefined, COUNT_KINDS[game])
  const [phase, setPhase] = useState<'intro' | 'play' | 'results'>('intro')
  const [rounds, setRounds] = useState(make)
  const [i, setI] = useState(0)
  const [wrongs, setWrongs] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [scores, setScores] = useState<number[]>([])
  const r = rounds[i]

  useEffect(() => { if (phase === 'play' && r) void speak(question(r)) }, [phase, i]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'intro') return <GameIntro game={game} set={set} rules={KIND_RULES[game] ?? RULES} count={`${rounds.length} questions`} onStart={() => setPhase('play')} />
  if (phase === 'results' || !r) {
    return <GameResults game={game} set={set} stars={scores.reduce((a, b) => a + b, 0)} max={rounds.length * 2} correct={scores.filter((s) => s === 2).length} total={rounds.length}
      onReplay={() => { setRounds(make()); setI(0); setWrongs([]); setSolved(false); setScores([]); setPhase('play') }} />
  }

  const success = r.kind === 'more'
    ? `Yes! ${Math.max(r.a, r.b)} is more than ${Math.min(r.a, r.b)}.`
    : r.kind === 'add' ? `${r.a} plus ${r.b} is ${r.answer}. ${NUMBER_WORDS[r.answer] ?? ''}!`
    : r.kind === 'take' ? `${r.a} take away ${r.b} is ${r.answer}!`
    : `${NUMBER_WORDS[r.answer] ?? r.answer}! There are ${r.answer}.`
  const pick = (v: number) => {
    if (solved || wrongs.includes(v)) return
    if (v === r.answer) {
      sfx.correct(); setSolved(true); setScores((s) => [...s, roundStars(wrongs.length)])
      answer(r.item.id, wrongs.length === 0); setTimeout(() => sfx.star(), 350); void speak(success)
    } else { sfx.tryAgain(); setWrongs((w) => [...w, v]); void speak(r.kind === 'more' ? 'Count both groups again!' : 'Count again, slowly!') }
  }
  const next = () => { if (i + 1 >= rounds.length) { setPhase('results'); return } setI(i + 1); setWrongs([]); setSolved(false) }
  const btn = (v: number, label: React.ReactNode, sub?: string) => {
    const isWrong = wrongs.includes(v), isRight = solved && v === r.answer
    return (
      <motion.button key={v} type="button" onClick={() => pick(v)} disabled={isWrong}
        animate={isWrong ? { x: [0, -10, 10, -6, 6, 0], opacity: 0.5 } : isRight ? { scale: [1, 1.08, 1] } : {}}
        className={`press grid min-h-24 place-items-center rounded-[28px] border-4 px-4 py-3 ${isRight ? 'border-[#4CC26B] bg-[#F0FCF2]' : isWrong ? 'border-[#FFB4B2] bg-[#FFF4F3]' : 'border-white bg-white'}`}
        style={{ boxShadow: `0 8px 0 ${color}22` }}>
        <span className="font-display text-4xl font-bold text-[#2B1F4A]">{label}</span>
        {sub && <span className="font-display text-base font-semibold text-[#6B5F86]">{sub}</span>}
      </motion.button>
    )
  }

  return (
    <div className="space-y-5">
      <GameTopBar game={game} value={(i + (solved ? 1 : 0)) / rounds.length} color={color} stars={scores.reduce((a, b) => a + b, 0)} />
      <h1 className="text-center font-display text-3xl font-bold text-[#2B1F4A] sm:text-4xl">{question(r)}</h1>
      <Card className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-4 p-5">
        {r.kind === 'more' ? (
          <div className="grid w-full grid-cols-2 gap-4">
            {[0, 1].map((g) => btn(g, <Group emoji={(g === 0 ? r.item : r.item2!).emoji ?? ""} n={g === 0 ? r.a : r.b} size={28} />, solved ? String(g === 0 ? r.a : r.b) : undefined))}
          </div>
        ) : r.kind === 'add' ? (
          <><Group emoji={r.item.emoji ?? ""} n={r.a} /><span className="font-display text-4xl font-bold" style={{ color }}>+</span><Group emoji={r.item.emoji ?? ""} n={r.b} /></>
        ) : r.kind === 'take' ? (
          <Group emoji={r.item.emoji ?? ""} n={r.a} crossed={r.b} />
        ) : (
          <Group emoji={r.item.emoji ?? ""} n={r.a} />
        )}
      </Card>
      {r.kind !== 'more' && <div className="mx-auto grid max-w-xl grid-cols-3 gap-4">{r.options.map((v) => btn(v, v, NUMBER_WORDS[v]))}</div>}
      <Feedback kind={solved ? 'ok' : wrongs.length ? 'hint' : null} text={solved ? success : 'Point at each one and count out loud.'}
        onNext={solved ? next : undefined} nextLabel={i + 1 >= rounds.length ? 'See results' : 'Next'} />
    </div>
  )
}
