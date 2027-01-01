import { motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { sfx } from '../services/sfx'

const ITEMS = [
  { to: '/', label: 'Home', icon: '🏠' },
  { to: '/explore', label: 'Explore', icon: '🧭' },
  { to: '/games', label: 'Games', icon: '🎮' },
  { to: '/learning', label: 'My Learning', icon: '📈' },
  { to: '/favorites', label: 'Favorites', icon: '💖' },
  { to: '/parent', label: 'Parents', icon: '🔒' },
]

/** Floating bottom navigation, big touch targets. */
export function NavBar() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 pointer-events-none">
      <ul className="pointer-events-auto mx-auto flex max-w-3xl justify-between gap-1 rounded-[28px] bg-white/95 p-1.5 ring-1 ring-[#ECE6F5] shadow-[0_1px_0_rgba(255,255,255,1)_inset,0_10px_40px_rgba(60,40,120,0.2)]">
        {ITEMS.map((it) => (
          <li key={it.to} className="min-w-0 flex-1">
            <NavLink to={it.to} end={it.to === '/'} onClick={() => sfx.tap()}
              className={({ isActive }) => `relative flex min-h-14 flex-col items-center justify-center rounded-[22px] px-0.5 py-1 font-display text-[11px] font-semibold sm:text-sm focus-visible:outline-4 focus-visible:outline-sky-400 ${isActive ? 'text-[#5B3CC4]' : 'text-[#6B5F86]'}`}>
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-[22px] bg-gradient-to-b from-[#F3EDFF] to-[#E6DBFF] shadow-[inset_0_1px_0_#fff,0_2px_6px_-2px_rgba(91,60,196,0.35)]" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />}
                  <motion.span className="emoji-3d relative text-2xl leading-none [filter:drop-shadow(0_3px_2px_rgba(60,30,90,0.18))]" aria-hidden
                    animate={isActive ? { y: -2, scale: 1.12 } : { y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>{it.icon}</motion.span>
                  <span className="relative mt-0.5 max-w-full truncate">{it.label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
