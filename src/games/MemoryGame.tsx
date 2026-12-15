import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { AnimatedObject } from '../components/AnimatedObject'
import { wordById } from '../data/vocabulary'
import { useSpeech } from '../hooks/useSpeech'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import { Feedback, GameIntro, GameResults, GameTopBar, useGameLook } from './kit'
import { memoryDeck, poolFor } from './wordGames'

const RULES: [string, string][] = [['🃏', 'Flip two cards.'], ['🖼️', 'Match each picture with its word.'], ['⭐', 'Fewer flips, more stars.']]

/** Memory Match: picture cards pair with word cards. */
export function MemoryGame({ set }: { set: string }) {
  const { answer, profile } = useProgress()
  const { speak } = useSpeech()
  const { color, bg } = useGameLook('memory', set)
  const pairs = profile.ageGroup === '3-5' ? 4 : 6
  const [phase, setPhase] = useState<'intro' | 'play' | 'results'>('intro')
  const [deck, setDeck] = useState(() => memoryDeck(poolFor('memory', set), pairs))
  const [open, setOpen] = useState<string[]>([])
  const [matched, setMatched] = useState<string[]>([])
  const [misses, setMisses] = useState(0)
  const [missedWords, setMissedWords] = useState<string[]>([])
  const busy = useRef(false)
  const total = deck.length / 2
  const done = matched.length === total

  useEffect(() => { if (phase === 'play') void speak('Find the pairs!') }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'intro') return <GameIntro game="memory" set={set} rules={RULES} count={`${total} pairs`} onStart={() => setPhase('play')} />
  if (phase === 'results') {
    const stars = Math.max(total, total * 2 - misses)
    return <GameResults game="memory" set={set} stars={stars} max={total * 2} correct={total - missedWords.length} total={total}
      onReplay={() => { setDeck(memoryDeck(poolFor('memory', set), pairs)); setOpen([]); setMatched([]); setMisses(0); setMissedWords([]); setPhase('play') }} />
  }

  const flip = (key: string) => {
    if (busy.current || open.includes(key) || done) return
    const card = deck.find((c) => c.key === key)!
    if (matched.includes(card.wordId)) return
    sfx.pop()
    const w = wordById(card.wordId)!
    void speak(w.word)
    const now = [...open, key]
    setOpen(now)
    if (now.length < 2) return
    const [a, b] = now.map((k) => deck.find((c) => c.key === k)!)
    busy.current = true
    if (a.wordId === b.wordId) {
      setTimeout(() => {
        sfx.correct()
        setMatched((m) => [...m, a.wordId])
        answer(a.wordId, !missedWords.includes(a.wordId))
        setOpen([]); busy.current = false
      }, 450)
    } else {
      setTimeout(() => {
        sfx.tryAgain()
        setMisses((m) => m + 1)
        setMissedWords((m) => [...new Set([...m, a.wordId, b.wordId])])
        setOpen([]); busy.current = false
      }, 1100)
    }
  }

  const cols = deck.length <= 8 ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-4'
  return (
    <div className="space-y-5">
      <GameTopBar game="memory" value={matched.length / total} color={color} stars={Math.max(matched.length, matched.length * 2 - misses)} />
      <h1 className="text-center font-display text-3xl font-bold text-[#2B1F4A]">Find the pairs!</h1>
      <div className={`mx-auto grid max-w-2xl gap-3 ${cols}`}>
        {deck.map((c) => {
          const w = wordById(c.wordId)!
          const faceUp = open.includes(c.key) || matched.includes(c.wordId)
          const isMatched = matched.includes(c.wordId)
          return (
            <motion.button key={c.key} type="button" onClick={() => flip(c.key)} aria-label={faceUp ? (c.face === 'word' ? `Word ${w.word}` : `Picture of ${w.word}`) : 'Hidden card'}
              animate={{ rotateY: faceUp ? 0 : 180, scale: isMatched ? 0.96 : 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="press relative aspect-[3/4] rounded-[22px] focus-visible:outline-4 focus-visible:outline-sky-400"
              style={{ transformStyle: 'preserve-3d' }}>
              {faceUp ? (
                <span className={`absolute inset-0 grid place-items-center rounded-[22px] border-4 p-1 ${isMatched ? 'border-[#4CC26B] bg-[#F0FCF2]' : 'border-white bg-white'}`} style={{ boxShadow: `0 5px 0 ${color}33` }}>
                  {c.face === 'picture'
                    ? <AnimatedObject item={w} size={64} idle={false} />
                    : <span className="break-words px-1 text-center font-display text-lg font-bold leading-tight text-[#2B1F4A] sm:text-2xl">{w.word}</span>}
                </span>
              ) : (
                <span className="absolute inset-0 grid place-items-center rounded-[22px] text-4xl" style={{ background: `linear-gradient(160deg, ${color}, ${color}cc)`, boxShadow: `0 5px 0 ${color}88`, transform: 'rotateY(180deg)' }} aria-hidden>
                  <span className="rounded-full p-2" style={{ background: bg }}>❓</span>
                </span>
              )}
            </motion.button>
          )
        })}
      </div>
      <Feedback kind={done ? 'ok' : null} text="All pairs found!" onNext={() => setPhase('results')} nextLabel="See results" />
    </div>
  )
}
