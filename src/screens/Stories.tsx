import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Confetti } from '../components/Celebration'
import { BackLink, Button, Card, ProgressBar } from '../components/ui'
import { STORIES, storyById, type Story } from '../data/stories'
import { wordById } from '../data/vocabulary'
import { useSpeech } from '../hooks/useSpeech'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'

/** Library of read-aloud storybooks. */
export function Stories() {
  const { progress } = useProgress()
  const read = progress.stories ?? {}
  const shelf = (title: string, list: Story[]) => (
    <section aria-label={title}>
      <h2 className="mb-3 font-display text-2xl font-bold text-[#2B1F4A]">{title}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {list.map((s) => (
          <Link key={s.id} to={`/stories/${s.id}`} onClick={() => sfx.pop()}
            className="press relative rounded-[26px] p-4 ring-1 ring-black/[0.03] shadow-[0_6px_0_rgba(43,31,74,0.08),0_14px_24px_-12px_rgba(43,31,74,0.35)] focus-visible:outline-4 focus-visible:outline-sky-400"
            style={{ background: `radial-gradient(120% 90% at 85% 0%, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 55%), ${s.bg}` }}>
            <span className="grid h-16 w-16 place-items-center rounded-[22px] bg-white/70 shadow-[inset_0_1px_0_#fff]" aria-hidden><span className="emoji-3d text-[2.6rem]">{s.emoji}</span></span>
            <p className="mt-2 font-display text-lg font-bold leading-tight text-[#2B1F4A]">{s.title}</p>
            <p className="text-sm text-[#6B5F86]">{s.pages.length} pages</p>
            {read[s.id] ? <span className="absolute right-3 top-3 rounded-full bg-[#4CC26B] px-2 py-0.5 text-xs font-bold text-white">Read ✓</span> : null}
          </Link>
        ))}
      </div>
    </section>
  )
  return (
    <div className="space-y-6">
      <BackLink to="/games" label="Games" />
      <h1 className="font-display text-4xl font-bold text-[#2B1F4A]">📚 Storybooks</h1>
      <p className="text-[#6B5F86]">Tap a book. Press “Read to me” and follow the words. Tap a coloured word to learn it.</p>
      {shelf('Stories', STORIES.filter((s) => !s.id.startsWith('walk-')))}
      {shelf('Word walks', STORIES.filter((s) => s.id.startsWith('walk-')))}
    </div>
  )
}

/** Turns a page's text into spans, colouring the vocabulary words and linking them. */
function PageText({ text, words, color }: { text: string; words: string[]; color: string }) {
  const names = words.map((id) => wordById(id)).filter(Boolean).map((w) => ({ id: w!.id, re: w!.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }))
  if (!names.length) return <>{text}</>
  const re = new RegExp(`\\b(${names.map((n) => n.re).join('|')})\\b`, 'gi')
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0
    out.push(text.slice(last, idx))
    const id = names.find((n) => new RegExp(`^${n.re}$`, 'i').test(m[0]))!.id
    out.push(<Link key={idx} to={`/word/${id}`} className="rounded-lg px-1 font-bold underline decoration-2 underline-offset-4" style={{ background: `${color}1f`, color }}>{m[0]}</Link>)
    last = idx + m[0].length
  }
  out.push(text.slice(last))
  return <>{out}</>
}

export function StoryReader() {
  const { storyId = '' } = useParams()
  const story = storyById(storyId)
  if (!story) return <Card className="space-y-4 p-10 text-center"><p className="text-6xl" aria-hidden>📕</p><p className="font-display text-2xl font-bold">We couldn’t find that book.</p><BackLink to="/stories" label="Storybooks" /></Card>
  return <Reader key={story.id} story={story} />
}

function Reader({ story }: { story: Story }) {
  const nav = useNavigate()
  const reduce = useReducedMotion()
  const { finishStory } = useProgress()
  const { speak, stop, speaking } = useSpeech()
  const [page, setPage] = useState(-1) // -1 = cover, pages.length = the end
  const [auto, setAuto] = useState(false)
  const [firstTime, setFirstTime] = useState(false)
  const autoRef = useRef(false)
  useEffect(() => { autoRef.current = auto }, [auto])
  const total = story.pages.length
  const p = story.pages[page]

  const go = (n: number) => {
    stop()
    sfx.tap()
    const next = Math.max(-1, Math.min(total, n))
    setPage(next)
    if (next === total) { setAuto(false); setFirstTime(finishStory(story.id)); sfx.celebrate() }
  }

  // Read the page aloud when "Read to me" is on, then turn the page.
  useEffect(() => {
    if (!auto || !p) return
    let cancelled = false
    void speak(p.text).then(() => {
      if (cancelled || !autoRef.current) return
      setTimeout(() => { if (!cancelled && autoRef.current) go(page + 1) }, 700)
    })
    return () => { cancelled = true }
  }, [auto, page]) // eslint-disable-line react-hooks/exhaustive-deps

  if (page === -1) {
    return (
      <div className="space-y-5">
        <BackLink to="/stories" label="Storybooks" />
        <Card className="relative mx-auto max-w-xl overflow-hidden p-8 text-center" style={{ background: `radial-gradient(100% 70% at 50% 0%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 60%), ${story.bg}` }}>
          <motion.p className="emoji-3d text-9xl" animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 2.4, repeat: Infinity }} aria-hidden>{story.emoji}</motion.p>
          <h1 className="mt-4 font-display text-4xl font-bold text-[#2B1F4A]">{story.title}</h1>
          <p className="mt-2 text-lg text-[#6B5F86]">{story.blurb}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button size="lg" tone="leaf" onClick={() => { setAuto(true); go(0) }} autoFocus>🔊 Read to me</Button>
            <Button size="lg" tone="sun" onClick={() => go(0)}>📖 I’ll read</Button>
          </div>
        </Card>
      </div>
    )
  }

  if (page >= total) {
    return (
      <div className="space-y-5">
        <Confetti />
        <Card className="mx-auto max-w-xl p-8 text-center" style={{ background: `linear-gradient(180deg, ${story.bg} 0%, #FFFFFF 50%)` }}>
          <p className="emoji-3d text-8xl" aria-hidden>📚</p>
          <h1 className="mt-3 font-display text-4xl font-bold text-[#2B1F4A]">The end!</h1>
          <p className="mt-2 text-lg text-[#6B5F86]">You finished “{story.title}”.</p>
          {firstTime && <p className="pop-in mt-4 rounded-2xl bg-gradient-to-b from-[#FFF7D6] to-[#FFEBA6] p-3 font-display font-semibold text-[#8A5A00] ring-1 ring-[#F5D66B]">⭐ +3 stars for reading a new book!</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button tone="sun" onClick={() => go(-1)}>🔁 Read again</Button>
            <Button tone="leaf" onClick={() => nav('/stories')}>More books →</Button>
          </div>
        </Card>
      </div>
    )
  }

  const reading = speaking === p.text
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <BackLink to="/stories" label="Books" />
        <ProgressBar className="flex-1" value={(page + 1) / total} color={story.color} />
        <span className="font-display font-semibold text-[#6B5F86]">{page + 1}/{total}</span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={page} initial={reduce ? false : { opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.25 }}
          drag={reduce ? false : 'x'} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.3}
          onDragEnd={(_, info) => { if (info.offset.x < -80) go(page + 1); else if (info.offset.x > 80) go(page - 1) }}>
          <Card className="mx-auto max-w-2xl overflow-hidden">
            <div className="flex min-h-48 items-center justify-center gap-3 p-6" style={{ background: story.bg }} aria-hidden>
              {p.scene.map((e, i) => (
                <motion.span key={i} className="emoji-3d text-6xl sm:text-7xl" initial={reduce ? false : { scale: 0, y: 20 }} animate={{ scale: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.2, type: 'spring', stiffness: 220, damping: 12 }}>{e}</motion.span>
              ))}
            </div>
            <p className={`p-6 font-display text-2xl leading-relaxed text-[#2B1F4A] sm:text-3xl ${reading ? 'bg-[#FFFBEB]' : ''}`} aria-live="polite">
              <PageText text={p.text} words={p.words} color={story.color} />
            </p>
          </Card>
        </motion.div>
      </AnimatePresence>
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
        <Button tone="white" onClick={() => go(page - 1)} aria-label="Previous page">←</Button>
        <div className="flex flex-wrap justify-center gap-2">
          <Button size="sm" tone="sky" onClick={() => { setAuto(false); void speak(p.text) }}>🔊 Read page</Button>
          <Button size="sm" tone={auto ? 'berry' : 'grape'} onClick={() => { if (auto) { setAuto(false); stop() } else setAuto(true) }}>{auto ? '⏸ Stop' : '▶ Read to me'}</Button>
        </div>
        <Button tone="leaf" onClick={() => go(page + 1)} aria-label={page + 1 === total ? 'Finish the book' : 'Next page'}>→</Button>
      </div>
    </div>
  )
}
