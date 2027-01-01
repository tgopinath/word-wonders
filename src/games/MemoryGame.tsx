import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { speakSpanish } from '../services/audio'
import { AnimatedObject } from '../components/AnimatedObject'
import { wordById } from '../data/vocabulary'
import { useSpeech } from '../hooks/useSpeech'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import { Feedback, GameIntro, GameResults, GameTopBar, useGameLook } from './kit'
import { memoryDeck, memoryPairs, nameIn, poolFor } from './wordGames'

const RULES: [string, string][] = [['🃏', 'Flip two cards.'], ['🖼️', 'Match each picture with its word.'], ['⭐', 'Fewer flips, more stars.']]

const ES_RULES: [string, string][] = [['🃏', 'Flip two cards.'], ['🇪🇸', 'Match each picture with its Spanish name.'], ['⭐', 'Fewer flips, more stars.']]

/** Memory Match: picture cards pair with word cards (Spanish names in Parejas, es-memory). */
export function MemoryGame({ set, game = 'memory' }: { set: string; game?: 'memory' | 'es-memory' | 'memory-big' }) {
  const { answer, profile } = useProgress()
  const { speak } = useSpeech()
  const { color, bg } = useGameLook(game, set)
  const spanish = game === 'es-memory'
  const label = (w: Parameters<typeof nameIn>[1]) => nameIn(game, w)
  const newDeck = () => memoryDeck(poolFor(game, set), pairs, Math.random, label)
  const pairs = memoryPairs(game, profile.ageGroup)
  const [phase, setPhase] = useState<'intro' | 'play' | 'results'>('intro')
  const [deck, setDeck] = useState(newDeck)
  const [open, setOpen] = useState<string[]>([])
  const [matched, setMatched] = useState<string[]>([])
  const [misses, setMisses] = useState(0)
  const [missedWords, setMissedWords] = useState<string[]>([])
  const busy = useRef(false)
  const total = deck.length / 2
  const done = matched.length === total

  useEffect(() => { if (phase === 'play') void speak(spanish ? 'Find the Spanish pairs!' : 'Find the pairs!') }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'intro') return <GameIntro game={game} set={set} rules={spanish ? ES_RULES : RULES} count={`${total} pairs`} onStart={() => setPhase('play')} />
  if (phase === 'results') {
    const stars = Math.max(total, total * 2 - misses)
    return <GameResults game={game} set={set} stars={stars} max={total * 2} correct={total - missedWords.length} total={total}
      onReplay={() => { setDeck(newDeck()); setOpen([]); setMatched([]); setMisses(0); setMissedWords([]); setPhase('play') }} />
  }

  const flip = (key: string) => {
    if (busy.current || open.includes(key) || done) return
    const card = deck.find((c) => c.key === key)!
    if (matched.includes(card.wordId)) return
    sfx.pop()
    const w = wordById(card.wordId)!
    if (spanish) void speakSpanish(label(w))
    else void speak(w.word)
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
      <GameTopBar game={game} value={matched.length / total} color={color} stars={Math.max(matched.length, matched.length * 2 - misses)} />
      <h1 className="text-center font-display text-3xl font-bold text-[#2B1F4A]">Find the pairs!</h1>
      <div className={`mx-auto grid max-w-2xl gap-3 ${cols}`}>
        {deck.map((c) => {
          const w = wordById(c.wordId)!
          const faceUp = open.includes(c.key) || matched.includes(c.wordId)
          const isMatched = matched.includes(c.wordId)
          return (
            <motion.button key={c.key} type="button" onClick={() => flip(c.key)} aria-label={faceUp ? (c.face === 'word' ? `Word ${label(w)}` : `Picture of ${w.word}`) : 'Hidden card'}
              animate={{ rotateY: faceUp ? 0 : 180, scale: isMatched ? 0.96 : 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="press relative aspect-[3/4] rounded-[22px] focus-visible:outline-4 focus-visible:outline-sky-400"
              style={{ transformStyle: 'preserve-3d' }}>
              {faceUp ? (
                <span className={`absolute inset-0 grid place-items-center rounded-[22px] border-4 p-1 ${isMatched ? 'border-[#4CC26B] bg-[#F0FCF2]' : 'border-white bg-white'}`} style={{ boxShadow: `0 5px 0 ${color}33` }}>
                  {c.face === 'picture'
                    ? <AnimatedObject item={w} size={64} idle={false} />
                    : <span translate="no" lang={spanish ? 'es' : undefined} className="break-words px-1 text-center font-display text-lg font-bold leading-tight text-[#2B1F4A] sm:text-2xl">{label(w)}</span>}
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
