import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Confetti } from '../components/Celebration'
import { BackLink, Card } from '../components/ui'
import { categoryById } from '../data/categories'
import { EPISODES, episodeById, nextEpisode, speechSeconds, type Episode } from '../data/episodes'
import { wordById } from '../data/vocabulary'
import { pronunciation } from '../services/audio'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'
import { cueAt, cuesBetween, formatTime, frameAt, initialPlayer, playerReducer, shouldAdvance } from '../watch/player'
import { Scenery } from '../watch/Scenery'
import { graphemes } from '../watch/motion'
import { Stage } from '../watch/Stage'

const TOTAL_MIN = Math.round(EPISODES.reduce((n, e) => n + e.duration, 0) / 60)

/** The parent's daily watching limit has been reached. */
function useWatchLimit() {
  const { state, watchSecondsToday } = useProgress()
  const limit = state.settings.watchLimitMin ?? 0
  return { limit, over: limit > 0 && watchSecondsToday >= limit * 60, left: limit > 0 ? Math.max(0, limit * 60 - watchSecondsToday) : Infinity }
}

/** List of cartoon episodes, one per category. */
export function Watch() {
  const { progress } = useProgress()
  const watched = progress.episodes ?? {}
  const { over, limit } = useWatchLimit()
  const done = EPISODES.filter((e) => watched[e.id]).length
  return (
    <div className="space-y-5">
      <BackLink to="/games" label="Games" />
      <div>
        <h1 className="font-display text-4xl font-bold text-[#2B1F4A]">📺 Watch</h1>
        <p className="mt-1 text-[#6B5F86]">{EPISODES.length} cartoon episodes, about {TOTAL_MIN} minutes. Every word is said, spelled and shown big. Works offline.</p>
        <p className="mt-1 font-display font-semibold text-[#5B3CC4]">{done} of {EPISODES.length} watched{limit > 0 ? ` · ${limit} min a day` : ''}</p>
      </div>
      {over && <LimitNote />}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {EPISODES.map((e) => {
          const cat = categoryById(e.categoryId)
          return (
            <li key={e.id}>
              <Link to={`/watch/${e.id}`} onClick={() => sfx.pop()} aria-label={`Episode ${e.number}: ${e.title}, ${formatTime(e.duration)}${watched[e.id] ? ', watched' : ''}`}
                className="press group block overflow-hidden rounded-[22px] bg-white ring-1 ring-black/5 shadow-[0_6px_0_rgba(43,31,74,0.08),0_14px_24px_-12px_rgba(43,31,74,0.35)] focus-visible:outline-4 focus-visible:outline-sky-400">
                <EpisodeThumb ep={e} />
                <span className="block p-2.5 sm:p-3">
                  <span className="block font-display text-base font-bold leading-tight text-[#2B1F4A] sm:text-lg">{e.title}</span>
                  <span className="mt-0.5 block text-xs text-[#6B5F86] sm:text-sm">Ep {e.number} · {cat?.name} · {e.words.length} words</span>
                  {watched[e.id] ? <span className="mt-1 inline-block rounded-full bg-[#4CC26B] px-2 py-0.5 text-xs font-bold text-white">Watched ✓</span> : null}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** The small picture for a word of an episode: its episode picture (first of a counting row), or the word's emoji. Body Parts words show Bo the Bear. */
function episodePic(w: Episode['words'][number]) {
  if (w.pic?.startsWith('bear:')) return '🐻'
  const item = wordById(w.id)
  return graphemes(w.pic ?? item?.emoji ?? item?.glyph ?? '')[0]
}

/** A still from the episode: its scene, hero and three of its words. */
export function EpisodeThumb({ ep, showTime = true, tall = false }: { ep: Episode; showTime?: boolean; tall?: boolean }) {
  const pics = ep.words[0]?.pic?.startsWith('bear:') ? ['🍯', '🪥', '⭐'] : ep.words.slice(0, 3).map(episodePic)
  return (
    <span className={`relative block overflow-hidden ${tall ? 'h-full w-full' : 'aspect-video'}`} style={{ containerType: 'inline-size' }} aria-hidden>
      <Scenery kind={ep.scene} t={2} still />
      <span className="emoji-3d absolute bottom-[8%] left-[6%] leading-none" style={{ fontSize: tall ? '40cqw' : '24cqw' }}>{ep.hero}</span>
      <span className={`absolute right-[5%] flex gap-[1.5cqw] ${tall ? 'top-[34%] flex-col' : 'bottom-[14%]'}`}>
        {pics.map((p, i) => <span key={i} className="emoji-3d leading-none" style={{ fontSize: tall ? '20cqw' : '13cqw' }}>{p}</span>)}
      </span>
      <span className="absolute left-[4%] top-[6%] grid size-[16cqw] place-items-center rounded-full bg-white/90 text-[7cqw] text-[#2B1F4A] shadow">▶</span>
      {showTime && <span className="absolute right-[4%] top-[6%] rounded-full bg-[#140C28]/75 px-[3cqw] py-[1cqw] text-[6.5cqw] font-bold text-white">{formatTime(ep.duration)}</span>}
    </span>
  )
}

function LimitNote() {
  return (
    <Card className="flex items-center gap-4 bg-gradient-to-br from-[#E9E0FF] to-[#DDF1FD] p-5" >
      <span className="emoji-3d text-5xl" aria-hidden>🌙</span>
      <div>
        <p className="font-display text-xl font-bold text-[#2B1F4A]">That’s all the watching for today!</p>
        <p className="text-[#6B5F86]">Try a <Link className="font-semibold text-[#5B3CC4] underline" to="/stories">storybook</Link> or a <Link className="font-semibold text-[#5B3CC4] underline" to="/games">game</Link> instead.</p>
      </div>
    </Card>
  )
}

export function WatchEpisode() {
  const { episodeId = '' } = useParams()
  const ep = episodeById(episodeId)
  const loc = useLocation()
  if (!ep) return <Card className="space-y-4 p-10 text-center"><p className="text-6xl" aria-hidden>📺</p><p className="font-display text-2xl font-bold">We couldn’t find that episode.</p><BackLink to="/watch" label="Watch" /></Card>
  return <Player key={ep.id} first={ep} autostart={!!(loc.state as { autostart?: boolean } | null)?.autostart} />
}

function Player({ first, autostart }: { first: Episode; autostart: boolean }) {
  const reduce = useReducedMotion() ?? false
  const { state: app, progress, finishEpisode, addWatchSeconds, updateSettings } = useProgress()
  const { over, left } = useWatchLimit()
  const autoplay = app.settings.watchAutoplay ?? true
  const captions = app.settings.watchCaptions ?? true
  const [ep, setEp] = useState(first)
  const [s, dispatch] = useReducer(playerReducer, undefined, () => ({ ...initialPlayer(first.duration, !!nextEpisode(first.id), autoplay), status: autostart ? 'playing' as const : 'ready' as const }))
  const [stars, setStars] = useState<null | boolean>(null)
  const [fs, setFs] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const sRef = useRef(s)
  const epRef = useRef(ep)
  useLayoutEffect(() => { sRef.current = s; epRef.current = ep })
  /** time up to which cues have been spoken */
  const spokenTo = useRef(-1)
  const speaking = useRef(false)
  const hold = useRef(0)
  const watchAcc = useRef(0)

  useEffect(() => pronunciation.subscribe((v) => { speaking.current = v !== null }), [])
  useEffect(() => { dispatch({ type: 'autoplay', on: autoplay }) }, [autoplay])

  /** Re-say the line in progress when playback starts or jumps into the middle of it. */
  const resync = useCallback((t: number) => {
    pronunciation.stop()
    const c = cueAt(epRef.current.cues, t)
    spokenTo.current = c && c.kind === 'line' && t - c.t < speechSeconds(c.text) * 0.6 ? c.t - 0.001 : t
  }, [])

  // The clock: advance while playing, speak each cue as the clock passes it.
  // If the voice is still talking when the next cue comes, wait for it (up to 1.5 s) so lines are never cut off.
  useEffect(() => {
    if (s.status !== 'playing' && !(s.status === 'ended' && s.countdown !== null)) return
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      let dt = Math.min(0.25, (now - last) / 1000)
      last = now
      const cur = sRef.current
      if (cur.status === 'playing') {
        const next = epRef.current.cues.find((c) => c.t > cur.t)
        if (next && speaking.current && cur.t + dt >= next.t && hold.current < 1.5) {
          hold.current += dt
          dt = Math.max(0, next.t - 0.001 - cur.t)
        } else if (!next || cur.t + dt >= next.t) hold.current = 0
        watchAcc.current += dt
      }
      if (dt > 0) dispatch({ type: 'tick', dt })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [s.status, s.countdown !== null]) // eslint-disable-line react-hooks/exhaustive-deps

  // Speak the cues the clock has just passed.
  useEffect(() => {
    if (s.status !== 'playing') return
    const passed = cuesBetween(ep.cues, spokenTo.current, s.t)
    spokenTo.current = s.t
    const c = passed[passed.length - 1]
    if (c) void pronunciation.speak(c.text, { slow: false })
  }, [s.t, s.status, ep.cues])

  // Pause / end: stop talking.
  useEffect(() => { if (s.status !== 'playing') pronunciation.stop() }, [s.status])
  useEffect(() => () => pronunciation.stop(), [])

  // Watching time, for the parent's limit (saved every 5 s of playing).
  const addWatch = useRef(addWatchSeconds)
  useLayoutEffect(() => { addWatch.current = addWatchSeconds })
  useEffect(() => {
    const id = setInterval(() => {
      if (watchAcc.current >= 5) { const n = Math.floor(watchAcc.current); watchAcc.current -= n; addWatch.current(n) }
    }, 1000)
    return () => { clearInterval(id); if (watchAcc.current >= 1) { addWatch.current(Math.floor(watchAcc.current)); watchAcc.current = 0 } }
  }, [])
  useEffect(() => { if (over && s.status !== 'limit') dispatch({ type: 'limit' }) }, [over, s.status])

  // Finished: mark it watched (+3 stars the first time).
  useEffect(() => {
    if (s.status !== 'ended') return
    sfx.celebrate()
    setStars(finishEpisode(ep.id))
  }, [s.status === 'ended', ep.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback((next: Episode, start: boolean) => {
    pronunciation.stop()
    setEp(next)
    setStars(null)
    spokenTo.current = -1
    hold.current = 0
    window.history.replaceState(window.history.state, '', `#/watch/${next.id}`)
    dispatch({ type: 'load', duration: next.duration, hasNext: !!nextEpisode(next.id), autostart: start })
  }, [])

  // Autoplay: when the countdown runs out, the next episode starts (same player, so full screen stays on).
  useEffect(() => {
    if (!shouldAdvance(s)) return
    const n = nextEpisode(ep.id)
    if (n) load(n, true)
  }, [s, ep.id, load])

  // Pause when the app goes to the background.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState !== 'visible') dispatch({ type: 'pause' }) }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  const play = () => { if (s.status === 'limit') return; resync(s.status === 'ended' ? 0 : s.t); if (s.status === 'ended') spokenTo.current = -1; dispatch({ type: 'play' }) }
  const toggle = () => { if (s.status === 'playing') dispatch({ type: 'pause' }); else play() }
  const seek = (t: number) => { resync(t); dispatch({ type: 'seek', t }) }
  const replay = () => { pronunciation.stop(); spokenTo.current = -1; setStars(null); dispatch({ type: 'replay' }) }

  // Full screen: the real Fullscreen API when the browser has it, otherwise (iPhone) a fixed full-window player.
  const native = typeof document !== 'undefined' && !!document.fullscreenEnabled
  const toggleFs = async () => {
    if (native && wrapRef.current) {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else { await wrapRef.current.requestFullscreen(); await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape').catch(() => {}) }
      } catch { setFs((v) => !v) }
    } else setFs((v) => !v)
  }
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  // Keyboard: space/K play-pause, arrows ±5 s, C captions, F full screen.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  const onKey = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === ' ' || e.key === 'k') { if (tag === 'BUTTON' && e.key === ' ') return; e.preventDefault(); toggle() }
    else if (e.key === 'ArrowRight') seek(s.t + 5)
    else if (e.key === 'ArrowLeft') seek(s.t - 5)
    else if (e.key === 'c') updateSettings({ watchCaptions: !captions })
    else if (e.key === 'f') void toggleFs()
    else if (e.key === 'Escape' && fs && !native) setFs(false)
  }
  useLayoutEffect(() => { keys.current = onKey })
  useEffect(() => {
    const h = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const f = frameAt(ep, s.t)
  const cat = categoryById(ep.categoryId)
  const color = cat?.color ?? '#8C5CE6'
  const current = f.beat.wordId ? wordById(f.beat.wordId) : undefined
  const next = nextEpisode(ep.id)
  const watchedBefore = !!progress.episodes?.[ep.id]
  const wordBeats = ep.beats.filter((b) => b.kind === 'word')

  return (
    <div className="space-y-4">
      {stars && s.status === 'ended' && <Confetti />}
      <div className="flex items-center justify-between gap-3">
        <BackLink to="/watch" label="Watch" />
        {watchedBefore && <span className="rounded-full bg-[#4CC26B] px-3 py-1 text-sm font-bold text-white">Watched ✓</span>}
      </div>

      <div ref={wrapRef} className={fs ? 'fixed inset-0 z-[80] flex flex-col justify-center gap-2 bg-[#0E0820] p-[max(0.5rem,env(safe-area-inset-top))_max(0.5rem,env(safe-area-inset-right))_max(0.5rem,env(safe-area-inset-bottom))_max(0.5rem,env(safe-area-inset-left))]' : 'mx-auto max-w-4xl'}>
        <div className={`relative mx-auto aspect-video w-full overflow-hidden bg-[#BDE7FF] ${fs ? 'rounded-xl' : 'rounded-[24px] ring-1 ring-white shadow-[0_14px_34px_-14px_rgba(80,60,140,0.45)]'}`}
          style={fs ? { width: 'min(100%, calc((100dvh - 120px) * 16 / 9))' } : undefined}>
          <Stage ep={ep} t={s.status === 'ready' ? 2.2 : s.t} captions={captions && s.status !== 'ended' && s.status !== 'limit'} still={reduce}>
            {/* before play the picture is a poster: the title card at 2.2 s. Tap anywhere on the picture to play / pause */}
            <button type="button" className="absolute inset-0 focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-sky-400"
              aria-label={s.status === 'playing' ? 'Pause' : 'Play'} onClick={toggle} />
            {(s.status === 'ready' || s.status === 'paused') && (
              <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-[16cqw] min-h-14 min-w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow-[0_1cqw_3cqw_rgba(43,31,74,0.35)]" style={{ color }} aria-hidden><Icon name="play" size="45%" /></span>
            )}
            {s.status === 'ended' && <EndCard ep={ep} next={next} countdown={s.countdown} stars={stars} onReplay={replay} onNext={() => next && load(next, true)} onCancel={() => dispatch({ type: 'cancelNext' })} />}
            {s.status === 'limit' && <LimitCard />}
          </Stage>
        </div>

        <Controls
          t={s.t} duration={ep.duration} playing={s.status === 'playing'} disabled={s.status === 'limit'} color={color} fs={fs} captions={captions} autoplay={autoplay}
          marks={wordBeats.map((b) => b.start / ep.duration)} dark={fs}
          onToggle={toggle} onReplay={replay} onSeek={seek} onFs={() => void toggleFs()}
          onCaptions={() => updateSettings({ watchCaptions: !captions })} onAutoplay={() => updateSettings({ watchAutoplay: !autoplay })}
        />
      </div>

      <Card className="mx-auto max-w-4xl p-4 sm:p-5">
        <p className="font-display text-sm font-bold uppercase tracking-wide" style={{ color }}>Episode {ep.number} · {cat?.name}</p>
        <h1 className="font-display text-2xl font-bold text-[#2B1F4A] sm:text-3xl">{ep.title}</h1>
        <p className="text-sm text-[#6B5F86]">With {ep.heroName} · {formatTime(ep.duration)}{Number.isFinite(left) ? ` · ${Math.ceil(left / 60)} min of watching left today` : ''}</p>
        {current && (
          <Link to={`/word/${current.id}`} className="press mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-display font-semibold text-white" style={{ background: color }}>
            <span aria-hidden>📖</span> Open the “{current.word}” word card
          </Link>
        )}
        <h2 className="mt-4 font-display text-lg font-bold text-[#2B1F4A]">Words in this episode</h2>
        <p className="text-sm text-[#6B5F86]">Tap a word to jump to it. Tap 📖 to open its word card.</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {ep.words.map((w) => {
            const item = wordById(w.id)
            const b = ep.beats.find((x) => x.wordId === w.id)
            if (!item || !b) return null
            const on = f.beat.wordId === w.id
            return (
              <li key={w.id} className={`flex items-center overflow-hidden rounded-full ring-2 ${on ? 'text-white' : 'bg-[#F6F2FF] text-[#3B2F55] ring-transparent'}`} style={on ? { background: color, boxShadow: `0 0 0 2px ${color}` } : undefined}>
                <button type="button" onClick={() => { seek(b.start); if (s.status !== 'playing') play() }} className="flex min-h-11 items-center gap-1.5 pl-3 pr-2 font-display font-semibold focus-visible:outline-4 focus-visible:outline-sky-400" aria-label={`Jump to ${item.word}`}>
                  <span className="emoji-3d text-xl leading-none" aria-hidden>{episodePic(w)}</span>{item.word}
                </button>
                <Link to={`/word/${item.id}`} aria-label={`${item.word} word card`} className={`grid min-h-11 min-w-11 place-items-center border-l pr-1 ${on ? 'border-white/30' : 'border-[#E3DCF0]'} focus-visible:outline-4 focus-visible:outline-sky-400`}>📖</Link>
              </li>
            )
          })}
        </ul>
      </Card>
    </div>
  )
}

function EndCard({ ep, next, countdown, stars, onReplay, onNext, onCancel }: { ep: Episode; next?: Episode; countdown: number | null; stars: boolean | null; onReplay: () => void; onNext: () => void; onCancel: () => void }) {
  const pill = 'min-h-11 rounded-full px-3 font-display font-bold focus-visible:outline-4 focus-visible:outline-sky-400 sm:px-4'
  return (
    <div className="absolute inset-0 grid place-items-center bg-[#140C28]/65 p-[2cqw] text-center text-white">
      <div className="space-y-[1.2cqw]">
        <p className="font-display font-bold leading-tight" style={{ fontSize: 'max(18px, 5cqw)' }}>{stars ? '⭐ +3 stars!' : 'Great watching! 🎉'}</p>
        {next
          ? <p className="font-display font-semibold text-white/85" style={{ fontSize: 'max(13px, 2.6cqw)' }}>Up next: {next.title}</p>
          : <p className="font-display" style={{ fontSize: 'max(13px, 2.6cqw)' }}>You reached the last episode! <Link to="/watch" className="underline">All episodes</Link></p>}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={onReplay} className={`${pill} bg-white text-[#2B1F4A]`}>↺ Again</button>
          {next && <button type="button" onClick={onNext} aria-label={`Play next: ${next.title}`} className={`${pill} bg-[#4CC26B] text-white`}>Next ▶{countdown !== null ? ` ${Math.ceil(countdown)}` : ''}</button>}
          {next && countdown !== null && <button type="button" onClick={onCancel} className={`${pill} bg-white/20 font-semibold text-white`}>Stay</button>}
        </div>
        <span className="sr-only">{ep.title} has finished.</span>
      </div>
    </div>
  )
}

function LimitCard() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-gradient-to-b from-[#2B1F4A]/90 to-[#4B3A8A]/90 p-[3cqw] text-center text-white" role="status" onClick={(e) => e.stopPropagation()}>
      <div>
        <p className="leading-none" style={{ fontSize: 'max(36px, 10cqw)' }} aria-hidden>🌙</p>
        <p className="mt-[1cqw] font-display font-bold" style={{ fontSize: 'max(18px, 4.6cqw)' }}>That’s all the watching for today!</p>
        <p style={{ fontSize: 'max(13px, 2.6cqw)' }}>A grown-up set a daily watching time. Try a <Link to="/stories" className="underline">story</Link> or a <Link to="/games" className="underline">game</Link>.</p>
      </div>
    </div>
  )
}

interface ControlsProps {
  t: number; duration: number; playing: boolean; disabled: boolean; color: string; fs: boolean; captions: boolean; autoplay: boolean; marks: number[]; dark: boolean
  onToggle: () => void; onReplay: () => void; onSeek: (t: number) => void; onFs: () => void; onCaptions: () => void; onAutoplay: () => void
}

/** Video-style controls: scrub bar with word marks, play/pause, replay, captions, autoplay, full screen. */
function Controls(p: ControlsProps) {
  const pct = (p.t / p.duration) * 100
  const btn = `grid size-11 shrink-0 place-items-center rounded-full font-display font-bold transition-colors focus-visible:outline-4 focus-visible:outline-sky-400 disabled:opacity-40 ${p.dark ? 'bg-white/10 text-white' : 'bg-white text-[#3B2F55] ring-1 ring-[#ECE6F5] shadow-[0_3px_0_#E3DCF0]'}`
  const toggleBtn = (on: boolean) => `flex h-11 shrink-0 items-center gap-1 rounded-full px-3 font-display text-sm font-bold focus-visible:outline-4 focus-visible:outline-sky-400 ${on ? 'text-white' : p.dark ? 'bg-white/10 text-white/70' : 'bg-white text-[#6B5F86] ring-1 ring-[#ECE6F5] shadow-[0_3px_0_#E3DCF0]'}`
  return (
    <div className={`mx-auto mt-3 w-full max-w-4xl space-y-2 ${p.dark ? 'text-white' : ''}`}>
      <div className="flex items-center gap-2">
        <span className={`w-10 shrink-0 text-right font-display text-sm font-semibold tabular-nums ${p.dark ? 'text-white/80' : 'text-[#6B5F86]'}`}>{formatTime(p.t)}</span>
        <div className="relative h-11 flex-1">
          <div className={`pointer-events-none absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full ${p.dark ? 'bg-white/20' : 'bg-[#2B1F4A]/10'}`}>
            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: p.color }} />
            {p.marks.map((m, i) => <span key={i} className="absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90" style={{ left: `${m * 100}%` }} />)}
          </div>
          <span className="pointer-events-none absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow" style={{ left: `${pct}%`, background: p.color }} />
          <input type="range" min={0} max={p.duration} step={0.1} value={p.t} disabled={p.disabled}
            onChange={(e) => p.onSeek(Number(e.target.value))}
            aria-label="Seek" aria-valuetext={`${formatTime(p.t)} of ${formatTime(p.duration)}`}
            className="ww-scrub absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </div>
        <span className={`w-10 shrink-0 font-display text-sm font-semibold tabular-nums ${p.dark ? 'text-white/80' : 'text-[#6B5F86]'}`}>{formatTime(p.duration)}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button type="button" onClick={p.onToggle} disabled={p.disabled} aria-label={p.playing ? 'Pause' : 'Play'}
            className="grid size-14 shrink-0 place-items-center rounded-full text-2xl text-white shadow-[0_4px_0_rgba(0,0,0,0.2)] focus-visible:outline-4 focus-visible:outline-sky-400 disabled:opacity-40" style={{ background: p.color }}>
            <Icon name={p.playing ? 'pause' : 'play'} />
          </button>
          <button type="button" onClick={p.onReplay} disabled={p.disabled} aria-label="Replay from the start" className={btn}><Icon name="replay" /></button>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={p.onCaptions} aria-pressed={p.captions} aria-label="Captions" className={toggleBtn(p.captions)} style={p.captions ? { background: p.color } : undefined}>CC</button>
          <button type="button" onClick={p.onAutoplay} aria-pressed={p.autoplay} aria-label="Autoplay next episode" className={toggleBtn(p.autoplay)} style={p.autoplay ? { background: p.color } : undefined}>Auto ▶▶</button>
          <button type="button" onClick={p.onFs} aria-pressed={p.fs} aria-label={p.fs ? 'Exit full screen' : 'Full screen'} className={btn}><Icon name={p.fs ? 'shrink' : 'expand'} /></button>
        </div>
      </div>
    </div>
  )
}

const ICONS = {
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" />,
  pause: <g fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.5" /><rect x="13.5" y="5" width="4.5" height="14" rx="1.5" /></g>,
  replay: <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4 4v4.5h4.5" /></g>,
  expand: <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></g>,
  shrink: <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></g>,
}

function Icon({ name, size = '24' }: { name: keyof typeof ICONS; size?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>{ICONS[name]}</svg>
}
