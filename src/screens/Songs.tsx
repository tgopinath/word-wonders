import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Confetti } from '../components/Celebration'
import { BackLink, Button, Card } from '../components/ui'
import { SONGS, songById, type Song } from '../data/songs'
import { useSpeech } from '../hooks/useSpeech'
import { playMelody, stopMusic } from '../services/music'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'

/** List of sing-along songs. */
export function Songs() {
  const { progress } = useProgress()
  const sung = progress.songs ?? {}
  const shelf = (title: string, list: Song[]) => (
    <section aria-label={title}>
      <h2 className="mb-3 font-display text-2xl font-bold text-[#2B1F4A]">{title}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {list.map((s) => (
          <Link key={s.id} to={`/songs/${s.id}`} onClick={() => sfx.pop()}
            className="press relative rounded-[26px] p-4 ring-1 ring-black/[0.03] shadow-[0_6px_0_rgba(43,31,74,0.08),0_14px_24px_-12px_rgba(43,31,74,0.35)] focus-visible:outline-4 focus-visible:outline-sky-400"
            style={{ background: `radial-gradient(120% 90% at 85% 0%, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 55%), ${s.bg}` }}>
            <span className="grid h-16 w-16 place-items-center rounded-[22px] bg-white/70 shadow-[inset_0_1px_0_#fff]" aria-hidden><span className="emoji-3d text-[2.6rem]">{s.emoji}</span></span>
            <p className="mt-2 font-display text-lg font-bold leading-tight text-[#2B1F4A]">{s.title}</p>
            <p className="text-sm text-[#6B5F86]">{s.tune}</p>
            {sung[s.id] ? <span className="absolute right-3 top-3 rounded-full bg-[#4CC26B] px-2 py-0.5 text-xs font-bold text-white">Sung ✓</span> : null}
          </Link>
        ))}
      </div>
    </section>
  )
  return (
    <div className="space-y-6">
      <BackLink to="/games" label="Games" />
      <h1 className="font-display text-4xl font-bold text-[#2B1F4A]">🎵 Sing-along Songs</h1>
      <p className="text-[#6B5F86]">Original rhymes with music. Watch the pictures dance and sing along!</p>
      {shelf('Rhymes', SONGS.filter((s) => !s.id.startsWith('words-')))}
      {shelf('Word songs', SONGS.filter((s) => s.id.startsWith('words-')))}
    </div>
  )
}

type Mode = 'sing' | 'music' | 'read'

export function SongPlayer() {
  const { songId = '' } = useParams()
  const song = songById(songId)
  if (!song) return <Card className="space-y-4 p-10 text-center"><p className="text-6xl" aria-hidden>🎵</p><p className="font-display text-2xl font-bold">We couldn’t find that song.</p><BackLink to="/songs" label="Songs" /></Card>
  return <Player key={song.id} song={song} />
}

function Player({ song }: { song: Song }) {
  const reduce = useReducedMotion()
  const { finishSong } = useProgress()
  const { speak, stop } = useSpeech()
  const [line, setLine] = useState(-1)
  const [beat, setBeat] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [done, setDone] = useState<null | boolean>(null)
  const run = useRef(0)

  const halt = () => { run.current++; stopMusic(); stop(); setPlaying(false) }
  useEffect(() => () => { run.current++; stopMusic() }, [])

  const play = async (mode: Mode) => {
    halt()
    const me = ++run.current
    setPlaying(true); setDone(null)
    for (let i = 0; i < song.lines.length; i++) {
      if (run.current !== me) return
      setLine(i)
      const l = song.lines[i]
      const tasks: Promise<void>[] = []
      if (mode !== 'read') tasks.push(playMelody(l.notes, song.bpm, (b) => setBeat(b)))
      if (mode !== 'music') tasks.push(speak(l.text))
      await Promise.all(tasks)
    }
    if (run.current !== me) return
    setPlaying(false); setLine(-1)
    sfx.celebrate()
    setDone(finishSong(song.id))
  }

  const scene = song.lines[Math.max(0, line)].scene
  return (
    <div className="space-y-4">
      {done !== null && <Confetti />}
      <BackLink to="/songs" label="Songs" />
      {/* Animated "video" stage: the line's pictures dance to the beat. Sticky so it stays in view while singing. */}
      <div className="sticky top-[max(0.5rem,env(safe-area-inset-top))] z-10 mx-auto max-w-2xl">
        <div className="relative flex min-h-44 items-center justify-center gap-4 overflow-hidden rounded-[28px] p-5 ring-1 ring-white shadow-[0_14px_34px_-14px_rgba(80,60,140,0.35)] sm:min-h-56" style={{ background: `radial-gradient(90% 80% at 50% 100%, #FFFFFFaa, transparent), ${song.bg}` }} aria-hidden>
          {['🎵', '🎶', '✨'].map((n, k) => playing && !reduce && (
            <motion.span key={k} className="absolute text-3xl" style={{ left: `${15 + k * 32}%`, bottom: 10 }}
              animate={{ y: [-10, -150], opacity: [0, 1, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: k * 0.7 }}>{n}</motion.span>
          ))}
          {scene.map((e, i) => (
            <motion.span key={`${line}-${i}`} className="emoji-3d text-7xl sm:text-8xl"
              initial={reduce ? false : { scale: 0, rotate: -20 }}
              animate={reduce ? { scale: 1 } : { scale: 1, rotate: 0, y: playing ? (beat + i) % 2 === 0 ? -14 : 0 : 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 14 }}>{e}</motion.span>
          ))}
        </div>
      </div>
      <div className="mx-auto flex max-w-2xl flex-wrap justify-center gap-3">
        {playing
          ? <Button tone="berry" onClick={halt}>⏹ Stop</Button>
          : <>
            <Button tone="leaf" onClick={() => void play('sing')}>🎤 Sing along</Button>
            <Button tone="sky" onClick={() => void play('music')}>🎹 Music only</Button>
            <Button tone="white" onClick={() => void play('read')}>🗣️ Say the words</Button>
          </>}
      </div>
      <Card className="mx-auto max-w-2xl p-5">
        <h1 className="font-display text-3xl font-bold text-[#2B1F4A]">{song.emoji} {song.title}</h1>
        <p className="text-sm text-[#9A8FB3]">{song.tune} · Original words</p>
        <ol className="mt-4 space-y-1.5">
          {song.lines.map((l, i) => (
            <li key={i} ref={i === line ? (el) => el?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }) : undefined}
              className={`scroll-mb-28 scroll-mt-64 rounded-2xl px-3 py-1.5 font-display text-xl transition-colors sm:text-2xl ${i === line ? 'font-bold text-white' : 'text-[#3B2F55]'}`}
              style={i === line ? { background: song.color } : undefined}>{l.text}</li>
          ))}
        </ol>
      </Card>
      {done && <p className="pop-in mx-auto max-w-2xl rounded-2xl bg-gradient-to-b from-[#FFF7D6] to-[#FFEBA6] p-3 text-center font-display font-semibold text-[#8A5A00] ring-1 ring-[#F5D66B]">⭐ +3 stars for a new song!</p>}
      {done === false && <p className="mx-auto max-w-2xl text-center font-display text-xl font-semibold text-[#2B8A3E]">Lovely singing! 🎉</p>}
    </div>
  )
}
