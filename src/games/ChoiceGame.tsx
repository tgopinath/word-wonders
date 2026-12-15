import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { AnimatedObject } from '../components/AnimatedObject'
import { Card } from '../components/ui'
import { useSpeech } from '../hooks/useSpeech'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import type { VocabItem } from '../types'
import { Feedback, GameIntro, GameResults, GameTopBar, SpeakButton, useGameLook } from './kit'
import { choiceRounds, oddRounds, poolFor, roundStars, type ChoiceRound, type WordGameId } from './wordGames'

type Variant = Extract<WordGameId, 'listen' | 'picture' | 'shadow' | 'odd'>

const RULES: Record<Variant, [string, string][]> = {
  listen: [['👂', 'Listen to the word.'], ['👆', 'Tap the picture you heard.'], ['⭐', '2 stars on the first try.']],
  picture: [['🖼️', 'Look at the picture.'], ['🔤', 'Tap its name. Tap 🔊 to hear a name.'], ['⭐', '2 stars on the first try.']],
  shadow: [['👤', 'Look at the shadow.'], ['👆', 'Tap the thing that makes it.'], ['⭐', '2 stars on the first try.']],
  odd: [['👀', 'Look at all four.'], ['🤔', 'Three go together. Tap the one that does not belong.'], ['⭐', '2 stars on the first try.']],
}

const build = (v: Variant, set: string): ChoiceRound[] => (v === 'odd' ? oddRounds(set) : choiceRounds(v, poolFor(v, set)))

/** Listen and Identify, Picture Quiz, Shadow Matching and Odd One Out share this engine. */
export function ChoiceGame({ variant, set }: { variant: Variant; set: string }) {
  const { answer } = useProgress()
  const { speak } = useSpeech()
  const { color } = useGameLook(variant, set)
  const [phase, setPhase] = useState<'intro' | 'play' | 'results'>('intro')
  const [rounds, setRounds] = useState(() => build(variant, set))
  const [i, setI] = useState(0)
  const [wrongs, setWrongs] = useState<string[]>([])
  const [solved, setSolved] = useState(false)
  const [scores, setScores] = useState<number[]>([])
  const round = rounds[i]
  const target = round?.target

  const prompt = (r: ChoiceRound) =>
    variant === 'listen' ? r.target.word
      : variant === 'picture' ? 'What is this called?'
        : variant === 'shadow' ? 'Whose shadow is this?'
          : 'Which one does not belong?'

  useEffect(() => { if (phase === 'play' && round) void speak(prompt(round)) }, [phase, i]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'intro') {
    return <GameIntro game={variant} set={set} rules={RULES[variant]} count={`${rounds.length} rounds`} onStart={() => setPhase('play')} />
  }
  if (phase === 'results' || !round) {
    const stars = scores.reduce((a, b) => a + b, 0)
    return <GameResults game={variant} set={set} stars={stars} max={rounds.length * 2} correct={scores.filter((s) => s === 2).length} total={rounds.length}
      onReplay={() => { setRounds(build(variant, set)); setI(0); setWrongs([]); setSolved(false); setScores([]); setPhase('play') }} />
  }

  const success = variant === 'odd'
    ? `Yes! ${target.word} is from ${round.otherCat?.name}. The others are ${round.mainCat?.name}.`
    : variant === 'listen' ? `Yes! That is the ${target.word}.` : `Yes! It is the ${target.word}.`

  const pick = (w: VocabItem) => {
    if (solved) return
    if (w.id === target.id) {
      sfx.correct()
      setSolved(true)
      setScores((s) => [...s, roundStars(wrongs.length)])
      if (wrongs.length === 0) answer(target.id, true)
      setTimeout(() => sfx.star(), 350)
      void speak(success)
    } else {
      if (wrongs.includes(w.id)) return
      sfx.tryAgain()
      if (wrongs.length === 0) answer(target.id, false)
      setWrongs((ws) => [...ws, w.id])
      void speak(variant === 'odd' ? `${w.word} belongs with the others. Try again!` : `That is the ${w.word}. Try again!`)
    }
  }
  const next = () => {
    if (i + 1 >= rounds.length) { setPhase('results'); return }
    setI(i + 1); setWrongs([]); setSolved(false)
  }

  const hint = wrongs.length
    ? variant === 'odd' ? `Look for the one that is not from ${round.mainCat?.name}.` : `Hint: ${target.hint}`
    : ''

  return (
    <div className="space-y-5">
      <GameTopBar game={variant} value={(i + (solved ? 1 : 0)) / rounds.length} color={color} stars={scores.reduce((a, b) => a + b, 0)} />

      {/* Prompt */}
      <div className="flex flex-col items-center gap-3 text-center">
        {variant === 'listen' && (
          <>
            <h1 className="font-display text-3xl font-bold text-[#2B1F4A] sm:text-4xl">Listen! Which one is it?</h1>
            <div className="flex flex-wrap justify-center gap-3">
              <SpeakButton color={color} label="Hear the word again" onClick={() => void speak(target.word)}>Again</SpeakButton>
              <SpeakButton color="#8C5CE6" label="Hear the word slowly" onClick={() => void speak(target.word, { slow: true })}>🐢 Slow</SpeakButton>
            </div>
          </>
        )}
        {variant === 'odd' && <h1 className="font-display text-3xl font-bold text-[#2B1F4A] sm:text-4xl">Which one does <span style={{ color }}>not</span> belong?</h1>}
        {(variant === 'picture' || variant === 'shadow') && (
          <>
            <h1 className="font-display text-3xl font-bold text-[#2B1F4A] sm:text-4xl">{variant === 'picture' ? 'What is this called?' : 'Whose shadow is this?'}</h1>
            <Card className="grid h-48 w-48 place-items-center sm:h-56 sm:w-56" style={{ background: variant === 'shadow' && !solved ? '#F4F1FA' : undefined }}>
              <div style={variant === 'shadow' && !solved ? { filter: 'brightness(0) opacity(0.78)' } : undefined}>
                <AnimatedObject item={target} size={150} playKey={solved ? 1 : 0} idle={!solved} label={variant === 'shadow' ? 'A shadow' : 'The picture'} />
              </div>
            </Card>
          </>
        )}
      </div>

      {/* Options */}
      {variant === 'picture' ? (
        <div className="mx-auto grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
          {round.options.map((w) => {
            const isWrong = wrongs.includes(w.id)
            const isRight = solved && w.id === target.id
            return (
              <motion.div key={w.id} animate={isWrong ? { x: [0, -10, 10, -6, 6, 0] } : isRight ? { scale: [1, 1.06, 1] } : {}}
                className={`flex items-center gap-2 rounded-[24px] border-4 p-2 ${isRight ? 'border-[#4CC26B] bg-[#F0FCF2]' : isWrong ? 'border-[#FFB4B2] bg-[#FFF4F3] opacity-60' : 'border-white bg-white'}`}
                style={{ boxShadow: `0 6px 0 ${color}22` }}>
                <button type="button" onClick={() => pick(w)} disabled={isWrong}
                  className="press min-h-16 flex-1 rounded-[18px] px-4 text-left font-display text-2xl font-bold text-[#2B1F4A] focus-visible:outline-4 focus-visible:outline-sky-400">
                  {w.word}
                </button>
                <button type="button" onClick={() => void speak(w.word)} aria-label={`Hear ${w.word}`}
                  className="press grid h-14 w-14 shrink-0 place-items-center rounded-full text-2xl focus-visible:outline-4 focus-visible:outline-sky-400" style={{ background: `${color}1f` }}>🔊</button>
              </motion.div>
            )
          })}
        </div>
      ) : (
        <div className="mx-auto grid max-w-3xl grid-cols-2 gap-4 sm:gap-6">
          {round.options.map((w) => {
            const isWrong = wrongs.includes(w.id)
            const isRight = solved && w.id === target.id
            const showLabel = variant === 'odd' || isWrong || isRight
            return (
              <motion.div key={w.id}
                animate={isWrong ? { x: [0, -12, 12, -8, 8, 0], opacity: 0.55 } : isRight ? { scale: [1, 1.08, 1] } : { opacity: solved && !isRight ? 0.4 : 1 }}
                className={`relative grid place-items-center rounded-[32px] border-4 p-2 ${isRight ? 'border-[#4CC26B] bg-gradient-to-b from-[#F0FCF2] to-[#D9F5DF]' : isWrong ? 'border-[#FFB4B2] bg-[#FFF4F3]' : 'border-white bg-white'}`}
                style={{ boxShadow: isRight ? '0 8px 0 #A7E3B4' : isWrong ? '0 8px 0 #FADAD9' : `0 8px 0 ${color}22, 0 16px 26px -14px ${color}80` }}>
                <AnimatedObject item={w} size={110} playKey={isRight ? 1 : 0} idle={!solved} onTap={() => pick(w)}
                  label={variant === 'odd' ? w.word : `Option${isWrong ? ' (not this one)' : ''}`} />
                {showLabel && <p className="pb-2 font-display text-lg font-bold" style={{ color: isRight ? '#2B8A3E' : isWrong ? '#9A8FB3' : '#2B1F4A' }}>{w.word}</p>}
              </motion.div>
            )
          })}
        </div>
      )}

      <Feedback kind={solved ? 'ok' : wrongs.length ? 'hint' : null} text={solved ? success : hint}
        onNext={solved ? next : undefined} nextLabel={i + 1 >= rounds.length ? 'See results' : 'Next'} />
    </div>
  )
}
