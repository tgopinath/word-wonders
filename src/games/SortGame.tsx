import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { AnimatedObject } from '../components/AnimatedObject'
import { Card } from '../components/ui'
import { useSpeech } from '../hooks/useSpeech'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import { Feedback, GameIntro, GameResults, GameTopBar, useGameLook } from './kit'
import { roundStars, sortSetup } from './wordGames'

const RULES: [string, string][] = [['👀', 'Look at the picture.'], ['🧺', 'Tap or drag it into the right basket.'], ['⭐', '2 stars on the first try.']]

/** Word Sorting: put each word into its category basket (tap a basket, or drag the card onto it). */
export function SortGame({ set }: { set: string }) {
  const { answer } = useProgress()
  const { speak } = useSpeech()
  const { color } = useGameLook('sort', set)
  const [phase, setPhase] = useState<'intro' | 'play' | 'results'>('intro')
  const [setup, setSetup] = useState(() => sortSetup(set))
  const [i, setI] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [wrongBasket, setWrongBasket] = useState<string | null>(null)
  const [placed, setPlaced] = useState<Record<string, string[]>>({})
  const [scores, setScores] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const baskets = useRef<Record<string, HTMLDivElement | null>>({})
  const item = setup.items[i]

  useEffect(() => { if (phase === 'play' && item) void speak(`${item.word}. Where does it go?`) }, [phase, i]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'intro') return <GameIntro game="sort" set={set} rules={RULES} count={`${setup.items.length} words, 2 baskets`} onStart={() => setPhase('play')} />
  if (phase === 'results' || !item) {
    return <GameResults game="sort" set={set} stars={scores.reduce((a, b) => a + b, 0)} max={setup.items.length * 2} correct={scores.filter((s) => s === 2).length} total={setup.items.length}
      onReplay={() => { setSetup(sortSetup(set)); setI(0); setMistakes(0); setPlaced({}); setScores([]); setSolved(false); setPhase('play') }} />
  }

  const drop = (catId: string) => {
    if (solved) return
    if (catId === item.categoryId) {
      sfx.correct()
      setSolved(true)
      setPlaced((p) => ({ ...p, [catId]: [...(p[catId] ?? []), item.id] }))
      setScores((s) => [...s, roundStars(mistakes)])
      answer(item.id, mistakes === 0)
      void speak(`Yes! ${item.word} goes in ${setup.cats.find((c) => c.id === catId)!.name}.`)
      setTimeout(() => {
        if (i + 1 >= setup.items.length) setPhase('results')
        else { setI(i + 1); setMistakes(0); setSolved(false) }
      }, 1300)
    } else {
      sfx.tryAgain()
      setMistakes((m) => m + 1)
      setWrongBasket(catId)
      setTimeout(() => setWrongBasket(null), 600)
      void speak(`Hmm, not there. ${item.hint}`)
    }
  }

  const onDragEnd = (_: unknown, info: { point: { x: number; y: number } }) => {
    const x = info.point.x - window.scrollX
    const y = info.point.y - window.scrollY
    for (const [id, el] of Object.entries(baskets.current)) {
      const r = el?.getBoundingClientRect()
      if (r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) { drop(id); return }
    }
  }

  return (
    <div className="space-y-5">
      <GameTopBar game="sort" value={(i + (solved ? 1 : 0)) / setup.items.length} color={color} stars={scores.reduce((a, b) => a + b, 0)} />
      <h1 className="text-center font-display text-3xl font-bold text-[#2B1F4A]">Where does it go?</h1>
      <div className="flex justify-center">
        <motion.div key={item.id} drag={!solved} dragSnapToOrigin onDragEnd={onDragEnd} whileDrag={{ scale: 1.1, zIndex: 30 }}
          initial={{ scale: 0, y: -20 }} animate={solved ? { scale: 0.4, opacity: 0 } : { scale: 1, y: 0, opacity: 1 }}
          className="touch-none cursor-grab">
          <Card className="grid w-44 place-items-center p-3">
            <AnimatedObject item={item} size={110} idle={!solved} onTap={() => void speak(item.word)} label={`${item.word}. Tap to hear it, drag it to a basket`} />
            <p className="font-display text-2xl font-bold text-[#2B1F4A]" translate="no">{item.word}</p>
          </Card>
        </motion.div>
      </div>
      <div className="mx-auto grid max-w-2xl grid-cols-2 gap-4">
        {setup.cats.map((c) => (
          <motion.div key={c.id} ref={(el) => { baskets.current[c.id] = el }} animate={wrongBasket === c.id ? { x: [0, -10, 10, -6, 6, 0] } : {}}>
            <button type="button" onClick={() => drop(c.id)} aria-label={`Put it in ${c.name}`}
              className="press flex min-h-40 w-full flex-col items-center justify-center gap-1 rounded-[28px] border-4 border-dashed p-3 focus-visible:outline-4 focus-visible:outline-sky-400"
              style={{ background: c.bg, borderColor: c.color }}>
              <span className="emoji-3d text-5xl" aria-hidden>{c.emoji}</span>
              <span className="font-display text-xl font-bold" style={{ color: c.color }}>{c.name}</span>
              <span className="flex min-h-8 flex-wrap justify-center gap-1 text-2xl" aria-hidden>
                {(placed[c.id] ?? []).map((id) => <span key={id}>{setup.items.find((w) => w.id === id)?.emoji}</span>)}
              </span>
            </button>
          </motion.div>
        ))}
      </div>
      <Feedback kind={solved ? 'ok' : mistakes ? 'hint' : null}
        text={solved ? `Yes! ${item.word} goes in ${setup.cats.find((c) => c.id === item.categoryId)!.name}.` : `Hint: ${item.hint}`} />
    </div>
  )
}
