import { secondLanguageOf, type SecondLanguage } from '../services/progress'
import { sfx } from '../services/sfx'
import { useProgress } from '../state/ProgressProvider'

const OPTIONS: [SecondLanguage, string, string][] = [
  ['off', 'English only', 'Off'],
  ['ta', 'Tamil', 'தமிழ்'],
  ['es', 'Spanish', 'Español'],
]

/** Second-language switch: English only, Tamil or Spanish names under every English word. */
export function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const { state, updateSettings } = useProgress()
  const lang = secondLanguageOf(state.settings)
  const set = (v: SecondLanguage) => { sfx.tap(); updateSettings({ secondLanguage: v, tamil: v === 'ta' }) }
  return (
    <div role="radiogroup" aria-label="Second language" className={`inline-flex flex-wrap gap-1 rounded-full bg-[#F6F2FF] p-1 ${compact ? 'text-sm' : ''}`}>
      {OPTIONS.map(([v, label, short]) => (
        <button key={v} type="button" role="radio" aria-checked={lang === v} aria-label={label} onClick={() => set(v)}
          className={`rounded-full font-display font-semibold focus-visible:outline-4 focus-visible:outline-sky-400 ${compact ? 'min-h-10 px-3' : 'min-h-12 px-4'} ${lang === v ? 'bg-[#8C5CE6] text-white shadow' : 'text-[#3B2F55]'}`}>
          {short}
        </button>
      ))}
    </div>
  )
}
