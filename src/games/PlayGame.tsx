import { useParams } from 'react-router-dom'
import { BackLink, Card } from '../components/ui'
import { setsFor, WORD_GAMES } from './wordGames'
import { ChoiceGame } from './ChoiceGame'
import { LetterGame } from './LetterGame'
import { MemoryGame } from './MemoryGame'
import { SortGame } from './SortGame'
import { MissingLetterGame, SpellGame } from './SpellGame'
import { CountGame } from './CountGame'


/** /play/:game/:set — a word game on one category, or "mix". */
export function PlayGame() {
  const { game = '', set = '' } = useParams()
  const g = WORD_GAMES.find((x) => x === game)
  const ok = g && setsFor(g).some((s) => s.id === set)
  if (!g || !ok) {
    return <Card className="space-y-4 p-10 text-center"><p className="text-6xl" aria-hidden>🧐</p><p className="font-display text-2xl font-bold">That game could not be found.</p><BackLink to="/games" label="Games" /></Card>
  }
  const key = `${g}/${set}`
  if (g === 'spell') return <SpellGame key={key} set={set} />
  if (g === 'spell-missing') return <MissingLetterGame key={key} set={set} />
  if (g === 'first-letter') return <LetterGame key={key} set={set} />
  if (g === 'memory' || g === 'es-memory' || g === 'memory-big') return <MemoryGame key={key} game={g} set={set} />
  if (g === 'sort') return <SortGame key={key} set={set} />
  if (g === 'count' || g === 'count-only' || g === 'count-add' || g === 'count-take' || g === 'count-more') return <CountGame key={key} game={g} set={set} />
  return <ChoiceGame key={key} game={g} set={set} />
}
