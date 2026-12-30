import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card } from '../components/ui'
import { CATEGORIES, categoryById } from '../data/categories'
import { EPISODES } from '../data/episodes'
import { GAMES } from '../data/games'
import { EpisodeThumb } from './Watch'
import { lessonsForCategory } from '../data/vocabulary'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import { familyOf, setsFor, WORD_GAMES, type SetKind, type WordGameId } from '../games/wordGames'

const SECTIONS = [['mode', 'Learning modes'], ['mini', 'Mini-games'], ['spanish', 'Spanish practice · Español'], ['read', 'Read, sing and watch']] as const
const SET_GROUPS: [SetKind, string][] = [['category', 'Categories'], ['group', 'Big groups'], ['lesson', 'Lessons'], ['level', 'Levels'], ['letter', 'Starts with a letter']]

export function Games() {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const play = params.get('play')
  const picking = play === 'find'
  const wordGame = WORD_GAMES.find((g) => g === play)

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl font-bold text-[#2B1F4A]">Games</h1>
      {SECTIONS.map(([kind, heading]) => (
        <section key={kind} aria-labelledby={`${kind}-h`}>
          <h2 id={`${kind}-h`} className="mb-3 font-display text-2xl font-bold text-[#2B1F4A]">{heading}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {GAMES.filter((g) => g.kind === kind).map((g) => (
              <button key={g.id} type="button" disabled={!g.ready}
                onClick={() => { sfx.pop(); if (g.path?.startsWith('/games?play=')) setParams({ play: g.id }); else if (g.path) nav(g.path) }}
                className={`group relative flex flex-col overflow-hidden rounded-[26px] bg-white text-left ring-1 ring-black/5 transition-transform enabled:hover:-translate-y-1 disabled:cursor-not-allowed focus-visible:outline-4 focus-visible:outline-sky-400 ${g.ready ? 'press shadow-[0_6px_0_rgba(43,31,74,0.08),0_14px_24px_-12px_rgba(43,31,74,0.35)]' : 'shadow-[0_4px_0_rgba(43,31,74,0.04)]'}`}>
                <span className="relative block aspect-[3/4] overflow-hidden" style={{ background: g.bg }}>
                  {g.id === 'watch'
                    ? <span className="absolute inset-0 transition duration-500 group-hover:scale-105"><EpisodeThumb ep={EPISODES[2]} showTime={false} tall /></span>
                    : <img src={`/cards/games/${g.id}.webp`} alt="" aria-hidden loading="lazy" decoding="async"
                    className={`absolute inset-0 h-full w-full object-cover object-[50%_62%] transition duration-500 group-hover:scale-105 ${g.ready ? '' : 'opacity-60 grayscale'}`} />}
                </span>
                <span className="flex flex-1 flex-col gap-0.5 p-2.5 sm:p-3">
                  <span className="flex items-center gap-1">
                    <span className="min-w-0 flex-1 font-display text-base font-bold leading-tight text-[#2B1F4A] sm:text-lg">{g.name}</span>
                    <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs text-white sm:size-7 sm:text-sm ${g.ready ? 'bg-[#4CC26B]' : 'bg-[#B9B1CC]'}`} aria-hidden>{g.ready ? '▶' : '…'}</span>
                  </span>
                  <span className="line-clamp-2 text-xs leading-snug text-[#6B5F86] sm:text-sm">{g.description}</span>
                  {!g.ready && <span className="text-xs font-bold text-[#9A8FB3]">Coming soon</span>}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}

      <AnimatePresence>{picking && <LessonPicker onClose={() => setParams({})} />}</AnimatePresence>
      <AnimatePresence>{wordGame && <SetPicker game={wordGame} onClose={() => setParams({})} />}</AnimatePresence>
    </div>
  )
}

/** Choose which lesson to play "Find the Object" with. Locked until its words are explored. */
function LessonPicker({ onClose }: { onClose: () => void }) {
  const nav = useNavigate()
  const { progress } = useProgress()
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-end bg-[#2B1F4A]/40 sm:place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      role="dialog" aria-modal="true" aria-label="Choose a lesson" onClick={onClose}>
      <motion.div initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }} onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full overflow-y-auto rounded-t-[32px] bg-gradient-to-b from-[#FFFDF8] to-[#FFF6EA] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-20px_50px_-20px_rgba(43,31,74,0.45)] sm:max-w-2xl sm:rounded-[32px]">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#2B1F4A]/15 sm:hidden" aria-hidden />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#2B1F4A]">🎯 Pick a lesson</h2>
          <Button size="sm" tone="white" onClick={onClose} aria-label="Close">✕</Button>
        </div>
        <Card className="mb-4 flex items-center gap-3 p-4">
          <span className="text-3xl" aria-hidden>🔁</span>
          <p className="flex-1 font-display font-semibold text-[#2B1F4A]">Revision: practise tricky words</p>
          <Button size="sm" tone="grape" onClick={() => nav('/play/find/review')}>Play</Button>
        </Card>
        <div className="space-y-2">
          {CATEGORIES.map((c) => lessonsForCategory(c.id).map((l) => {
            const explored = l.wordIds.filter((id) => progress.words[id]?.explored).length
            const open = explored === l.wordIds.length
            const res = progress.lessons[l.id]
            return (
              <div key={l.id} className="flex items-center gap-3 rounded-[20px] p-3 ring-1 ring-black/[0.03] shadow-[0_3px_0_rgba(43,31,74,0.05)]" style={{ background: c.bg }}>
                <span className="emoji-3d text-3xl" aria-hidden>{c.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-[#2B1F4A]">{c.name} · Lesson {l.index + 1}</p>
                  <p className="text-sm text-[#6B5F86]">{open ? (res ? `Best ⭐ ${res.best}` : 'Ready to play') : `Explore ${l.wordIds.length - explored} more word${l.wordIds.length - explored === 1 ? '' : 's'} to unlock`}</p>
                </div>
                {open
                  ? <Button size="sm" tone="leaf" onClick={() => nav(`/play/find/${l.id}`)}>Play</Button>
                  : <Button size="sm" tone="white" onClick={() => nav(`/category/${c.id}`)}>🔒 Explore</Button>}
              </div>
            )
          }))}
        </div>
      </motion.div>
    </motion.div>
  )
}

/** Choose the word set for a word game: a mix, a category, one lesson, a level, or words that start with a letter. */
function SetPicker({ game, onClose }: { game: WordGameId; onClose: () => void }) {
  const nav = useNavigate()
  const [, setParams] = useSearchParams()
  const { progress } = useProgress()
  const info = GAMES.find((g) => g.id === game)!
  const family = familyOf(game)
  const best = (set: string) => progress.games?.[`${game}/${set}`]?.best
  const sets = setsFor(game).filter((x) => x.kind !== 'mix')
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-end bg-[#2B1F4A]/40 sm:place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      role="dialog" aria-modal="true" aria-label={`Choose words for ${info.name}`} onClick={onClose}>
      <motion.div initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }} onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full overflow-y-auto rounded-t-[32px] bg-gradient-to-b from-[#FFFDF8] to-[#FFF6EA] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-20px_50px_-20px_rgba(43,31,74,0.45)] sm:max-w-2xl sm:rounded-[32px]">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#2B1F4A]/15 sm:hidden" aria-hidden />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#2B1F4A]">{info.emoji} {info.name}</h2>
          <Button size="sm" tone="white" onClick={onClose} aria-label="Close">✕</Button>
        </div>
        {family.length > 1 && (
          <section className="mb-4" aria-label="Ways to play">
            <h3 className="mb-2 font-display text-lg font-bold text-[#2B1F4A]">Ways to play</h3>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Ways to play">
              {family.map((id) => {
                const g = GAMES.find((x) => x.id === id)!
                const on = id === game
                return (
                  <button key={id} type="button" role="radio" aria-checked={on} onClick={() => { sfx.pop(); setParams({ play: id }, { replace: true }) }}
                    className={`press inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full px-3.5 py-1.5 text-left font-display text-sm font-bold ring-2 focus-visible:outline-4 focus-visible:outline-sky-400 sm:text-base ${on ? 'bg-[#5B3CC4] text-white ring-[#5B3CC4]' : 'bg-white text-[#2B1F4A] ring-[#E3DCF0]'}`}>
                    <span className="emoji-3d" aria-hidden>{g.emoji}</span><span className="min-w-0">{g.name}</span>
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-sm text-[#6B5F86]">{info.description}</p>
          </section>
        )}
        <p className="mb-3 font-display font-semibold text-[#6B5F86]">Which words shall we play with?</p>
        <button type="button" onClick={() => nav(`/play/${game}/mix`)}
          className="press mb-4 flex min-h-20 w-full items-center gap-3 rounded-[20px] bg-gradient-to-br from-[#E9E0FF] to-[#FFE3F1] p-3 text-left ring-1 ring-black/[0.03] shadow-[0_3px_0_rgba(43,31,74,0.06)] focus-visible:outline-4 focus-visible:outline-sky-400">
          <span className="emoji-3d text-3xl" aria-hidden>🎲</span>
          <span><span className="block font-display font-bold text-[#2B1F4A]">Mix of everything</span>{best('mix') != null && <span className="text-sm text-[#6B5F86]">Best ⭐ {best('mix')}</span>}</span>
        </button>
        {SET_GROUPS.map(([kind, heading]) => {
          const list = sets.filter((x) => x.kind === kind)
          if (!list.length) return null
          return (
            <section key={kind} className="mb-4" aria-label={heading}>
              <h3 className="mb-2 font-display text-lg font-bold text-[#2B1F4A]">{heading} <span className="text-sm font-semibold text-[#9A8FB3]">· {list.length}</span></h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {list.map((x) => {
                  const c = x.categoryId ? categoryById(x.categoryId) : undefined
                  return (
                    <button key={x.id} type="button" onClick={() => nav(`/play/${game}/${x.id}`)}
                      className="press flex min-h-16 items-center gap-3 rounded-[20px] p-3 text-left ring-1 ring-black/[0.03] shadow-[0_3px_0_rgba(43,31,74,0.06)] focus-visible:outline-4 focus-visible:outline-sky-400" style={{ background: c?.bg ?? '#F6F2FF' }}>
                      <span className={kind === 'letter' ? 'grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white font-display text-xl font-bold text-[#5B3CC4]' : 'emoji-3d text-3xl'} aria-hidden>{x.emoji}</span>
                      <span className="min-w-0"><span className="block font-display font-bold leading-tight text-[#2B1F4A]">{kind === 'letter' ? `${x.emoji} words` : x.label}</span>{best(x.id) != null && <span className="text-sm text-[#6B5F86]">Best ⭐ {best(x.id)}</span>}</span>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </motion.div>
    </motion.div>
  )
}
