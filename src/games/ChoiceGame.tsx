import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { onVoicesChanged, spanishVoice, speakSpanish } from '../services/audio'
import { AnimatedObject } from '../components/AnimatedObject'
import { Card } from '../components/ui'
import { useSpeech } from '../hooks/useSpeech'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import type { VocabItem } from '../types'
import { Feedback, GameIntro, GameResults, GameTopBar, SpeakButton, useGameLook } from './kit'
import { choiceRounds, isSpanishGame, nameIn, oddRounds, poolFor, roundStars, type ChoiceRound, type WordGameId } from './wordGames'

/** How a round looks: what the prompt is and whether the options are pictures or names. */
type Variant = 'listen' | 'read' | 'picture' | 'shadow' | 'shadow-name' | 'odd' | 'odd-words'
export type ChoiceGameId = Extract<WordGameId, 'listen' | 'read' | 'picture' | 'shadow' | 'shadow-name' | 'odd' | 'odd-words' | 'es-listen' | 'es-picture' | 'es-read' | 'es-shadow'>
const VARIANT: Record<ChoiceGameId, Variant> = {
  listen: 'listen', read: 'read', picture: 'picture', shadow: 'shadow', 'shadow-name': 'shadow-name', odd: 'odd', 'odd-words': 'odd-words',
  'es-listen': 'listen', 'es-picture': 'picture', 'es-read': 'read', 'es-shadow': 'shadow-name',
}
const TEXT_OPTIONS: Variant[] = ['picture', 'shadow-name', 'odd-words']

const RULES: Record<Variant, [string, string][]> = {
  listen: [['👂', 'Listen to the word.'], ['👆', 'Tap the picture you heard.'], ['⭐', '2 stars on the first try.']],
  picture: [['🖼️', 'Look at the picture.'], ['🔤', 'Tap its name. Tap 🔊 to hear a name.'], ['⭐', '2 stars on the first try.']],
  shadow: [['👤', 'Look at the shadow.'], ['👆', 'Tap the thing that makes it.'], ['⭐', '2 stars on the first try.']],
  odd: [['👀', 'Look at all four.'], ['🤔', 'Three go together. Tap the one that does not belong.'], ['⭐', '2 stars on the first try.']],
  read: [['📖', 'Read the word.'], ['👆', 'Tap its picture.'], ['⭐', '2 stars on the first try.']],
  'shadow-name': [['👤', 'Look at the shadow.'], ['🔤', 'Tap the name of the thing that makes it.'], ['⭐', '2 stars on the first try.']],
  'odd-words': [['📖', 'Read all four words.'], ['🤔', 'Three go together. Tap the one that does not belong.'], ['⭐', '2 stars on the first try.']],
}

const ES_RULES: Partial<Record<Variant, [string, string][]>> = {
  listen: [['👂', 'Listen to the Spanish word (and read it).'], ['👆', 'Tap the picture it names.'], ['⭐', '2 stars on the first try.']],
  picture: [['🖼️', 'Look at the picture.'], ['🇪🇸', 'Tap its Spanish name. Tap 🔊 to hear it.'], ['⭐', '2 stars on the first try.']],
  read: [['📖', 'Read the Spanish word.'], ['👆', 'Tap the picture it names.'], ['⭐', '2 stars on the first try.']],
  'shadow-name': [['👤', 'Look at the shadow.'], ['🇪🇸', 'Tap its Spanish name.'], ['⭐', '2 stars on the first try.']],
}

const build = (g: WordGameId, set: string): ChoiceRound[] => (g === 'odd' || g === 'odd-words' ? oddRounds(set) : choiceRounds(g, poolFor(g, set)))

/**
 * Listen and Identify, Read and Find, Picture Quiz, Shadow Matching, Shadow Names, Odd One Out and Odd Word Out
 * share this engine; the Spanish games (es-*) play them with the Spanish names.
 */
export function ChoiceGame({ game, set }: { game: ChoiceGameId; set: string }) {
  const variant = VARIANT[game]
  const spanish = isSpanishGame(game)
  const textOptions = TEXT_OPTIONS.includes(variant)
  const isOdd = variant === 'odd' || variant === 'odd-words'
  const isShadow = variant === 'shadow' || variant === 'shadow-name'
  const { answer } = useProgress()
  const { speak: speakEn } = useSpeech()
  const { color } = useGameLook(game, set)
  const [esVoice, setEsVoice] = useState(() => !!spanishVoice())
  useEffect(() => (spanish ? onVoicesChanged(() => setEsVoice(!!spanishVoice())) : undefined), [spanish])
  const name = (w: VocabItem) => nameIn(game, w)
  /** Say a word's name in the game's language (Spanish voice in Spanish games). */
  const sayName = (w: VocabItem, slow?: boolean) => (spanish ? speakSpanish(name(w), slow) : speakEn(w.word, slow === undefined ? {} : { slow }))
  const speak = speakEn
  const [phase, setPhase] = useState<'intro' | 'play' | 'results'>('intro')
  const [rounds, setRounds] = useState(() => build(game, set))
  const [i, setI] = useState(0)
  const [wrongs, setWrongs] = useState<string[]>([])
  const [solved, setSolved] = useState(false)
  const [scores, setScores] = useState<number[]>([])
  const round = rounds[i]
  const target = round?.target

  const prompt = (r: ChoiceRound) =>
    variant === 'listen' ? r.target.word
      : variant === 'read' ? (spanish ? 'Read the Spanish word.' : 'Read the word.')
        : variant === 'picture' ? (spanish ? 'What is this in Spanish?' : 'What is this called?')
          : isShadow ? 'Whose shadow is this?'
            : 'Which one does not belong?'

  useEffect(() => {
    if (phase !== 'play' || !round) return
    if (spanish && variant === 'listen') void sayName(round.target)
    else void speak(prompt(round))
  }, [phase, i]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'intro') {
    return <GameIntro game={game} set={set} rules={(spanish ? ES_RULES[variant] : undefined) ?? RULES[variant]} count={`${rounds.length} rounds`} onStart={() => setPhase('play')} />
  }
  if (phase === 'results' || !round) {
    const stars = scores.reduce((a, b) => a + b, 0)
    return <GameResults game={game} set={set} stars={stars} max={rounds.length * 2} correct={scores.filter((s) => s === 2).length} total={rounds.length}
      onReplay={() => { setRounds(build(game, set)); setI(0); setWrongs([]); setSolved(false); setScores([]); setPhase('play') }} />
  }

  const success = spanish
    ? `¡Sí! ${name(target)} = ${target.word}`
    : isOdd
      ? `Yes! ${target.word} is from ${round.otherCat?.name}. The others are ${round.mainCat?.name}.`
      : variant === 'listen' || variant === 'read' ? `Yes! That is the ${target.word}.` : `Yes! It is the ${target.word}.`

  const pick = (w: VocabItem) => {
    if (solved) return
    if (w.id === target.id) {
      sfx.correct()
      setSolved(true)
      setScores((s) => [...s, roundStars(wrongs.length)])
      if (wrongs.length === 0) answer(target.id, true)
      setTimeout(() => sfx.star(), 350)
      if (spanish) void sayName(target).then(() => speak(`Yes! That means ${target.word}.`))
      else void speak(success)
    } else {
      if (wrongs.includes(w.id)) return
      sfx.tryAgain()
      if (wrongs.length === 0) answer(target.id, false)
      setWrongs((ws) => [...ws, w.id])
      if (spanish) void sayName(w).then(() => speak(`That means ${w.word}. Try again!`))
      else void speak(isOdd ? `${w.word} belongs with the others. Try again!` : `That is the ${w.word}. Try again!`)
    }
  }
  const next = () => {
    if (i + 1 >= rounds.length) { setPhase('results'); return }
    setI(i + 1); setWrongs([]); setSolved(false)
  }

  const hint = wrongs.length
    ? isOdd ? `Look for the one that is not from ${round.mainCat?.name}.` : spanish && textOptions ? `Hint: in English it is "${target.word}".` : `Hint: ${target.hint}`
    : ''

  return (
    <div className="space-y-5">
      <GameTopBar game={game} value={(i + (solved ? 1 : 0)) / rounds.length} color={color} stars={scores.reduce((a, b) => a + b, 0)} />

      {/* Prompt */}
      <div className="flex flex-col items-center gap-3 text-center">
        {variant === 'listen' && (
          <>
            <h1 className="font-display text-3xl font-bold text-[#2B1F4A] sm:text-4xl">{spanish ? '¡Escucha! Which one is it?' : 'Listen! Which one is it?'}</h1>
            {spanish && <p lang="es" className="rounded-full bg-white px-6 py-2 font-display text-3xl font-bold shadow-[0_4px_0_#F1E7DA]" style={{ color }}>{name(target)}</p>}
            {(!spanish || esVoice) && (
              <div className="flex flex-wrap justify-center gap-3">
                <SpeakButton color={color} label="Hear the word again" onClick={() => void sayName(target)}>Again</SpeakButton>
                <SpeakButton color="#8C5CE6" label="Hear the word slowly" onClick={() => void sayName(target, true)}>🐢 Slow</SpeakButton>
              </div>
            )}
            {spanish && !esVoice && <p className="text-sm font-semibold text-[#9A8FB3]">This device has no Spanish voice, so read the word.</p>}
          </>
        )}
        {variant === 'read' && (
          <>
            <h1 className="font-display text-3xl font-bold text-[#2B1F4A] sm:text-4xl">{spanish ? '¡Lee! Which one is it?' : 'Read it! Which one is it?'}</h1>
            <p translate="no" lang={spanish ? 'es' : undefined} className="max-w-full break-words rounded-full bg-white px-6 py-2 font-display text-3xl font-bold shadow-[0_4px_0_#F1E7DA] sm:text-4xl" style={{ color }}>{name(target)}</p>
            {solved && (!spanish || esVoice) && <SpeakButton color={color} label="Hear the word" onClick={() => void sayName(target)}>Hear it</SpeakButton>}
          </>
        )}
        {isOdd && <h1 className="font-display text-3xl font-bold text-[#2B1F4A] sm:text-4xl">Which one does <span style={{ color }}>not</span> belong?</h1>}
        {(variant === 'picture' || isShadow) && (
          <>
            <h1 className="font-display text-3xl font-bold text-[#2B1F4A] sm:text-4xl">{variant === 'picture' ? (spanish ? '¿Qué es? Pick the Spanish name' : 'What is this called?') : spanish ? '¿De quién es la sombra? Pick the Spanish name' : 'Whose shadow is this?'}</h1>
            <Card className="grid h-48 w-48 place-items-center sm:h-56 sm:w-56" style={{ background: isShadow && !solved ? '#F4F1FA' : undefined }}>
              <div style={isShadow && !solved ? { filter: 'brightness(0) opacity(0.78)' } : undefined}>
                <AnimatedObject item={target} size={150} playKey={solved ? 1 : 0} idle={!solved} label={isShadow ? 'A shadow' : 'The picture'} />
              </div>
            </Card>
          </>
        )}
      </div>

      {/* Options */}
      {textOptions ? (
        <div className="mx-auto grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
          {round.options.map((w) => {
            const isWrong = wrongs.includes(w.id)
            const isRight = solved && w.id === target.id
            return (
              <motion.div key={w.id} animate={isWrong ? { x: [0, -10, 10, -6, 6, 0] } : isRight ? { scale: [1, 1.06, 1] } : {}}
                className={`flex items-center gap-2 rounded-[24px] border-4 p-2 ${isRight ? 'border-[#4CC26B] bg-[#F0FCF2]' : isWrong ? 'border-[#FFB4B2] bg-[#FFF4F3] opacity-60' : 'border-white bg-white'}`}
                style={{ boxShadow: `0 6px 0 ${color}22` }}>
                <button type="button" onClick={() => pick(w)} disabled={isWrong} lang={spanish ? 'es' : undefined}
                  className="press min-h-16 min-w-0 flex-1 break-words rounded-[18px] px-4 text-left font-display text-2xl font-bold text-[#2B1F4A] focus-visible:outline-4 focus-visible:outline-sky-400">
                  <span translate="no">{name(w)}</span>
                </button>
                {(!spanish || esVoice) && <button type="button" onClick={() => void sayName(w)} aria-label={`Hear ${name(w)}`}
                  className="press grid h-14 w-14 shrink-0 place-items-center rounded-full text-2xl focus-visible:outline-4 focus-visible:outline-sky-400" style={{ background: `${color}1f` }}>🔊</button>}
              </motion.div>
            )
          })}
        </div>
      ) : (
        <div className="mx-auto grid max-w-3xl grid-cols-2 gap-4 sm:gap-6">
          {round.options.map((w) => {
            const isWrong = wrongs.includes(w.id)
            const isRight = solved && w.id === target.id
            const showLabel = isOdd || isWrong || isRight
            return (
              <motion.div key={w.id}
                animate={isWrong ? { x: [0, -12, 12, -8, 8, 0], opacity: 0.55 } : isRight ? { scale: [1, 1.08, 1] } : { opacity: solved && !isRight ? 0.4 : 1 }}
                className={`relative grid place-items-center rounded-[32px] border-4 p-2 ${isRight ? 'border-[#4CC26B] bg-gradient-to-b from-[#F0FCF2] to-[#D9F5DF]' : isWrong ? 'border-[#FFB4B2] bg-[#FFF4F3]' : 'border-white bg-white'}`}
                style={{ boxShadow: isRight ? '0 8px 0 #A7E3B4' : isWrong ? '0 8px 0 #FADAD9' : `0 8px 0 ${color}22, 0 16px 26px -14px ${color}80` }}>
                <AnimatedObject item={w} size={110} playKey={isRight ? 1 : 0} idle={!solved} onTap={() => pick(w)}
                  label={isOdd ? w.word : `Option${isWrong ? ' (not this one)' : ''}`} />
                {showLabel && <p translate="no" className="pb-2 font-display text-lg font-bold" style={{ color: isRight ? '#2B8A3E' : isWrong ? '#9A8FB3' : '#2B1F4A' }}>{spanish ? `${name(w)} · ${w.word}` : w.word}</p>}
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
