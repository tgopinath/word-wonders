import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useEffect } from 'react'
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { BadgeToast } from './components/Celebration'
import { NavBar } from './components/NavBar'
import { FindObjectGame } from './games/FindObject'
import { PlayGame } from './games/PlayGame'
import { pronunciation } from './services/audio'
import { stopMusic } from './services/music'
import { CategoryGallery } from './screens/CategoryGallery'
import { Explore } from './screens/Explore'
import { Favorites } from './screens/Favorites'
import { Games } from './screens/Games'
import { Home } from './screens/Home'
import { MyLearning } from './screens/MyLearning'
import { Parent } from './screens/Parent'
import { SongPlayer, Songs } from './screens/Songs'
import { StoryReader, Stories } from './screens/Stories'
import { Watch, WatchEpisode } from './screens/Watch'
import { WordDetail } from './screens/WordDetail'
import { ProgressProvider, useProgress } from './state/ProgressProvider'

function Shell() {
  const loc = useLocation()
  const { state, secondsToday } = useProgress()
  const limit = state.settings.dailyLimitMin
  const overLimit = limit > 0 && secondsToday >= limit * 60 && !loc.pathname.startsWith('/parent')

  // Stop speech and scroll to top on navigation (no auto-play on transitions).
  useEffect(() => { pronunciation.stop(); stopMusic(); window.scrollTo(0, 0) }, [loc.pathname])

  return (
    <div className="min-h-dvh pb-[calc(8rem+env(safe-area-inset-bottom))]">
      <div className="app-backdrop" aria-hidden />
      <main className="mx-auto max-w-6xl pt-[max(1.25rem,env(safe-area-inset-top))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-6 sm:pr-6 sm:pt-8">
        <AnimatePresence mode="wait">
          <motion.div key={loc.pathname} initial={{ opacity: 0, y: 14, scale: 0.99 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
            <Routes location={loc}>
              <Route path="/" element={<Home />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/category/:catId" element={<CategoryGallery />} />
              <Route path="/word/:wordId" element={<WordDetail />} />
              <Route path="/play/find/:lessonId" element={<FindObjectGame />} />
              <Route path="/play/:game/:set" element={<PlayGame />} />
              <Route path="/stories" element={<Stories />} />
              <Route path="/stories/:storyId" element={<StoryReader />} />
              <Route path="/songs" element={<Songs />} />
              <Route path="/songs/:songId" element={<SongPlayer />} />
              <Route path="/watch" element={<Watch />} />
              <Route path="/watch/:episodeId" element={<WatchEpisode />} />
              <Route path="/games" element={<Games />} />
              <Route path="/learning" element={<MyLearning />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/parent" element={<Parent />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
      <NavBar />
      <BadgeToast />
      {overLimit && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-gradient-to-b from-[#2B1F4A] to-[#4B3A8A] p-6 text-center text-white" role="dialog" aria-modal="true" aria-label="Break time">
          <div>
            <p className="text-8xl" aria-hidden>🌙</p>
            <h1 className="mt-4 font-display text-4xl font-bold text-white">Time for a break!</h1>
            <p className="mt-2 text-xl text-white/80">You learned so much today. See you tomorrow!</p>
            <Link to="/parent" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-white/15 px-5 font-display font-semibold text-white">Grown-ups</Link>
          </div>
        </div>
      )}
    </div>
  )
}

function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="text-7xl" aria-hidden>🗺️</p>
      <h1 className="mt-4 font-display text-3xl font-bold text-[#2B1F4A]">Oops, we got lost!</h1>
      <Link to="/" className="mt-4 inline-block font-display font-semibold text-[#5B3CC4] underline">Go home</Link>
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ProgressProvider>
        <HashRouter>
          <Shell />
        </HashRouter>
      </ProgressProvider>
    </MotionConfig>
  )
}
