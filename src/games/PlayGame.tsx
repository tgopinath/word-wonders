import { useParams } from 'react-router-dom'
import { BackLink, Card } from '../components/ui'
import { categoriesFor, type WordGameId } from './wordGames'
import { ChoiceGame } from './ChoiceGame'
import { MemoryGame } from './MemoryGame'
import { SortGame } from './SortGame'
import { SpellGame } from './SpellGame'
import { CountGame } from './CountGame'

const IDS: WordGameId[] = ['listen', 'picture', 'shadow', 'odd', 'spell', 'memory', 'sort', 'count']

/** /play/:game/:set — a word game on one category, or "mix". */
export function PlayGame() {
  const { game = '', set = '' } = useParams()
  const g = IDS.find((x) => x === game)
  const ok = g && (set === 'mix' || categoriesFor(g).some((c) => c.id === set))
  if (!g || !ok) {
    return <Card className="space-y-4 p-10 text-center"><p className="text-6xl" aria-hidden>🧐</p><p className="font-display text-2xl font-bold">That game could not be found.</p><BackLink to="/games" label="Games" /></Card>
  }
  const key = `${g}/${set}`
  if (g === 'spell') return <SpellGame key={key} set={set} />
  if (g === 'memory') return <MemoryGame key={key} set={set} />
  if (g === 'sort') return <SortGame key={key} set={set} />
  if (g === 'count') return <CountGame key={key} set={set} />
  return <ChoiceGame key={key} variant={g} set={set} />
}
