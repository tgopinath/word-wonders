import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { AnimatedObject } from '../components/AnimatedObject'
import { Button, Card } from '../components/ui'
import { useSpeech } from '../hooks/useSpeech'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import { shuffle } from './findLogic'
import { Feedback, GameIntro, GameResults, GameTopBar, SpeakButton, useGameLook } from './kit'
import { poolFor, roundStars, spellTiles } from './wordGames'

const RULES: [string, string][] = [['👂', 'Look and listen.'], ['🔤', 'Tap the letters in the right order.'], ['💡', 'Stuck? Tap Help for the next letter.']]

/** Spell the Word: tap letter tiles in order. Younger children get no decoy letters. */
export function SpellGame({ set }: { set: string }) {
  const { answer, profile } = useProgress()
  const { speak } = useSpeech()
  const { color } = useGameLook('spell', set)
  const decoys = profile.ageGroup === '3-5' ? 0 : profile.ageGroup === '6-8' ? 2 : 3
  const maxLen = profile.ageGroup === '3-5' ? 5 : 9
  const makeWords = () => {
    const pool = poolFor('spell', set)
    const fit = pool.filter((w) => w.word.length <= maxLen)
    return shuffle(fit.length >= 3 ? fit : pool).slice(0, 5)
  }
  const [phase, setPhase] = useState<'intro' | 'play' | 'results'>('intro')
  const [words, setWords] = useState(makeWords)
  const [i, setI] = useState(0)
  const [tiles, setTiles] = useState(() => spellTiles(words[0]?.word ?? '', decoys))
  const [used, setUsed] = useState<number[]>([])
  const [shake, setShake] = useState<number | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [scores, setScores] = useState<number[]>([])
  const w = words[i]
  const letters = w ? w.word.toUpperCase().split('') : []
  const typed = used.length
  const done = !!w && typed === letters.length

  useEffect(() => { if (phase === 'play' && w) void speak(`Spell ${w.word}`) }, [phase, i]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'intro') return <GameIntro game="spell" set={set} rules={RULES} count={`${words.length} words`} onStart={() => setPhase('play')} />
  if (phase === 'results' || !w) {
    return <GameResults game="spell" set={set} stars={scores.reduce((a, b) => a + b, 0)} max={words.length * 2} correct={scores.filter((s) => s === 2).length} total={words.length}
      onReplay={() => { const ws = makeWords(); setWords(ws); setI(0); setTiles(spellTiles(ws[0].word, decoys)); setUsed([]); setMistakes(0); setScores([]); setPhase('play') }} />
  }

  const tap = (id: number, ch: string, penalty = 0) => {
    if (done || used.includes(id)) return
    if (ch === letters[typed]) {
      sfx.pop()
      const nextUsed = [...used, id]
      setUsed(nextUsed)
      if (nextUsed.length === letters.length) {
        sfx.correct()
        setScores((s) => [...s, roundStars(mistakes + penalty)])
        answer(w.id, mistakes + penalty === 0)
        setTimeout(() => sfx.star(), 350)
        void speak(`${w.word}! ${w.word.split('').join(', ')}. Well done!`)
      }
    } else {
      sfx.tryAgain()
      setMistakes((m) => m + 1)
      setShake(id)
      setTimeout(() => setShake(null), 450)
    }
  }
  const help = () => {
    const t = tiles.find((x) => !used.includes(x.id) && x.ch === letters[typed])
    if (!t) return
    setMistakes((m) => m + 1)
    tap(t.id, t.ch, 1)
  }
  const next = () => {
    if (i + 1 >= words.length) { setPhase('results'); return }
    setI(i + 1); setTiles(spellTiles(words[i + 1].word, decoys)); setUsed([]); setMistakes(0)
  }

  return (
    <div className="space-y-5">
      <GameTopBar game="spell" value={(i + (done ? 1 : 0)) / words.length} color={color} stars={scores.reduce((a, b) => a + b, 0)} />
      <div className="flex flex-col items-center gap-3 text-center">
        <Card className="grid h-40 w-40 place-items-center sm:h-48 sm:w-48">
          <AnimatedObject item={w} size={120} playKey={done ? 1 : 0} idle={!done} onTap={() => void speak(w.word)} label={`Picture. Tap to hear the word`} />
        </Card>
        <SpeakButton color={color} label="Hear the word again" onClick={() => void speak(w.word, { slow: true })}>Hear it</SpeakButton>
      </div>

      {/* Answer slots */}
      <div className="flex flex-wrap justify-center gap-2" aria-label={`${typed} of ${letters.length} letters`}>
        {letters.map((ch, k) => (
          <motion.span key={k} initial={false} animate={k < typed ? { scale: [1.25, 1] } : {}}
            className={`grid h-14 w-12 place-items-center rounded-2xl font-display text-3xl font-bold sm:h-16 sm:w-14 ${k < typed ? 'bg-white text-[#2B1F4A] shadow-[0_4px_0_#E3DCF0]' : 'border-4 border-dashed border-[#D9D0EA] text-transparent'}`}>
            {k < typed ? ch : '_'}
          </motion.span>
        ))}
      </div>

      {/* Tiles */}
      <div className="mx-auto flex max-w-2xl flex-wrap justify-center gap-3">
        {tiles.map((t) => {
          const isUsed = used.includes(t.id)
          return (
            <motion.button key={t.id} type="button" disabled={isUsed || done} onClick={() => tap(t.id, t.ch)}
              animate={shake === t.id ? { x: [0, -10, 10, -6, 6, 0] } : { opacity: isUsed ? 0.25 : 1 }}
              aria-label={`Letter ${t.ch}`}
              className="gloss press grid h-16 w-16 place-items-center rounded-[20px] font-display text-3xl font-bold text-white focus-visible:outline-4 focus-visible:outline-sky-400 disabled:cursor-default"
              style={{ background: shake === t.id ? '#EC4441' : color, boxShadow: `0 6px 0 ${color}99` }}>
              {t.ch}
            </motion.button>
          )
        })}
      </div>
      {!done && <div className="text-center"><Button size="sm" tone="white" onClick={help}>💡 Help</Button></div>}

      <Feedback kind={done ? 'ok' : mistakes ? 'hint' : null} text={done ? `You spelled ${w.word}!` : `Hint: ${w.hint}`}
        onNext={done ? next : undefined} nextLabel={i + 1 >= words.length ? 'See results' : 'Next'} />
    </div>
  )
}
