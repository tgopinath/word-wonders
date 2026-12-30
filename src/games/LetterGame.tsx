import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { AnimatedObject } from '../components/AnimatedObject'
import { Card } from '../components/ui'
import { useSpeech } from '../hooks/useSpeech'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import { Feedback, GameIntro, GameResults, GameTopBar, SpeakButton, useGameLook } from './kit'
import { firstLetter, letterRounds, poolFor, roundStars } from './wordGames'

const RULES: [string, string][] = [['🖼️', 'Look at the picture and listen.'], ['🔤', 'Tap the letter its name starts with.'], ['⭐', '2 stars on the first try.']]

/** First Letter: the Picture Quiz engine with letters as the answers (early phonics). */
export function LetterGame({ set }: { set: string }) {
  const game = 'first-letter'
  const { answer } = useProgress()
  const { speak } = useSpeech()
  const { color } = useGameLook(game, set)
  const make = () => letterRounds(poolFor(game, set))
  const [phase, setPhase] = useState<'intro' | 'play' | 'results'>('intro')
  const [rounds, setRounds] = useState(make)
  const [i, setI] = useState(0)
  const [wrongs, setWrongs] = useState<string[]>([])
  const [solved, setSolved] = useState(false)
  const [scores, setScores] = useState<number[]>([])
  const r = rounds[i]

  useEffect(() => { if (phase === 'play' && r) void speak(`${r.target.word}. What letter does it start with?`) }, [phase, i]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'intro') return <GameIntro game={game} set={set} rules={RULES} count={`${rounds.length} rounds`} onStart={() => setPhase('play')} />
  if (phase === 'results' || !r) {
    return <GameResults game={game} set={set} stars={scores.reduce((a, b) => a + b, 0)} max={rounds.length * 2} correct={scores.filter((s) => s === 2).length} total={rounds.length}
      onReplay={() => { setRounds(make()); setI(0); setWrongs([]); setSolved(false); setScores([]); setPhase('play') }} />
  }

  const right = firstLetter(r.target)
  const pick = (l: string) => {
    if (solved || wrongs.includes(l)) return
    if (l === right) {
      sfx.correct(); setSolved(true); setScores((s) => [...s, roundStars(wrongs.length)])
      answer(r.target.id, wrongs.length === 0); setTimeout(() => sfx.star(), 350)
      void speak(`Yes! ${r.target.word} starts with ${l}.`)
    } else {
      sfx.tryAgain(); setWrongs((w) => [...w, l])
      if (wrongs.length === 0) answer(r.target.id, false)
      void speak(`Not ${l}. Listen: ${r.target.word}. Try again!`)
    }
  }
  const next = () => { if (i + 1 >= rounds.length) { setPhase('results'); return } setI(i + 1); setWrongs([]); setSolved(false) }

  return (
    <div className="space-y-5">
      <GameTopBar game={game} value={(i + (solved ? 1 : 0)) / rounds.length} color={color} stars={scores.reduce((a, b) => a + b, 0)} />
      <div className="flex flex-col items-center gap-3 text-center">
        <h1 className="font-display text-3xl font-bold text-[#2B1F4A] sm:text-4xl">What letter does it start with?</h1>
        <Card className="grid h-44 w-44 place-items-center sm:h-52 sm:w-52">
          <AnimatedObject item={r.target} size={140} playKey={solved ? 1 : 0} idle={!solved} onTap={() => void speak(r.target.word)} label="The picture. Tap to hear its name" />
        </Card>
        <SpeakButton color={color} label="Hear the name again" onClick={() => void speak(r.target.word, { slow: true })}>Hear it</SpeakButton>
        {solved && (
          <p className="font-display text-3xl font-bold text-[#2B1F4A]"><span style={{ color }}>{r.target.word.charAt(0)}</span>{r.target.word.slice(1)}</p>
        )}
      </div>
      <div className="mx-auto grid max-w-xl grid-cols-4 gap-3">
        {r.letters.map((l) => {
          const isWrong = wrongs.includes(l), isRight = solved && l === right
          return (
            <motion.button key={l} type="button" onClick={() => pick(l)} disabled={isWrong} aria-label={`Letter ${l}`}
              animate={isWrong ? { x: [0, -10, 10, -6, 6, 0], opacity: 0.45 } : isRight ? { scale: [1, 1.12, 1] } : {}}
              className={`press grid aspect-square place-items-center rounded-[24px] border-4 font-display text-4xl font-bold sm:text-5xl focus-visible:outline-4 focus-visible:outline-sky-400 ${isRight ? 'border-[#4CC26B] bg-[#F0FCF2] text-[#2B8A3E]' : isWrong ? 'border-[#FFB4B2] bg-[#FFF4F3] text-[#9A8FB3]' : 'border-white bg-white text-[#2B1F4A]'}`}
              style={{ boxShadow: `0 6px 0 ${color}22` }}>
              {l}
            </motion.button>
          )
        })}
      </div>
      <Feedback kind={solved ? 'ok' : wrongs.length ? 'hint' : null} text={solved ? `Yes! ${r.target.word} starts with ${right}!` : `Say it slowly: ${r.target.word}. Listen to the first sound.`}
        onNext={solved ? next : undefined} nextLabel={i + 1 >= rounds.length ? 'See results' : 'Next'} />
    </div>
  )
}
