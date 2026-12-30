export interface GameInfo {
  id: string
  name: string
  emoji: string
  bg: string
  /** 'way' = another way to play a game card's engine; listed under its card (`parent`), not as a card of its own. */
  kind: 'mode' | 'mini' | 'spanish' | 'read' | 'way'
  parent?: string
  description: string
  ready: boolean
  path?: string
}

/** Learning modes, word games, and the read-and-sing library. Every entry here is playable. */
export const GAMES: GameInfo[] = [
  { id: 'explore', name: 'Explore and Learn', emoji: '🔍', bg: '#DDF1FD', kind: 'mode', description: 'Tap objects, hear words, watch them move.', ready: true, path: '/explore' },
  { id: 'find', name: 'Find the Object', emoji: '🎯', bg: '#FFE4E1', kind: 'mode', description: 'Hear a word and tap the matching object.', ready: true, path: '/games?play=find' },
  { id: 'listen', name: 'Listen and Identify', emoji: '👂', bg: '#EEE6FF', kind: 'mode', description: 'Listen carefully and pick what you hear.', ready: true, path: '/games?play=listen' },
  { id: 'spell', name: 'Spell the Word', emoji: '🔤', bg: '#FFF3CC', kind: 'mode', description: 'Put the letters in the right order.', ready: true, path: '/games?play=spell' },
  { id: 'picture', name: 'Picture Quiz', emoji: '🖼️', bg: '#FFE2F1', kind: 'mode', description: 'Choose the right name for the picture.', ready: true, path: '/games?play=picture' },
  { id: 'memory', name: 'Memory Match', emoji: '🃏', bg: '#DFEAFF', kind: 'mini', description: 'Flip cards and match pictures to words.', ready: true, path: '/games?play=memory' },
  { id: 'odd', name: 'Odd One Out', emoji: '🤔', bg: '#FFEBD6', kind: 'mini', description: 'Find the one that does not belong.', ready: true, path: '/games?play=odd' },
  { id: 'sort', name: 'Word Sorting', emoji: '🗂️', bg: '#DFF6E3', kind: 'mini', description: 'Sort things into the right baskets.', ready: true, path: '/games?play=sort' },
  { id: 'shadow', name: 'Shadow Matching', emoji: '👤', bg: '#F5E9DC', kind: 'mini', description: 'Which object makes this shadow?', ready: true, path: '/games?play=shadow' },
  { id: 'count', name: 'Count and Add', emoji: '🧮', bg: '#E2E6FF', kind: 'mini', description: 'Count the pictures, add, take away, find which has more.', ready: true, path: '/games?play=count' },
  { id: 'es-listen', name: 'Escucha · Listen in Spanish', emoji: '🇪🇸', bg: '#FFF1D6', kind: 'spanish', description: 'Hear a Spanish word and tap its picture.', ready: true, path: '/games?play=es-listen' },
  { id: 'es-picture', name: 'Dibujos · Spanish Picture Quiz', emoji: '🖼️', bg: '#FFE6DA', kind: 'spanish', description: 'Pick the Spanish name for the picture.', ready: true, path: '/games?play=es-picture' },
  { id: 'es-memory', name: 'Parejas · Spanish Memory', emoji: '🃏', bg: '#FDE2E2', kind: 'spanish', description: 'Match each picture with its Spanish name.', ready: true, path: '/games?play=es-memory' },
  // Ways to play: same engines, different activity (picked under the parent card)
  { id: 'read', name: 'Read and Find', emoji: '📖', bg: '#EEE6FF', kind: 'way', parent: 'listen', description: 'Read the word and tap its picture.', ready: true, path: '/games?play=read' },
  { id: 'first-letter', name: 'First Letter', emoji: '✏️', bg: '#FFE2F1', kind: 'way', parent: 'picture', description: 'Which letter does the name start with?', ready: true, path: '/games?play=first-letter' },
  { id: 'shadow-name', name: 'Shadow Names', emoji: '👤', bg: '#F5E9DC', kind: 'way', parent: 'shadow', description: 'Name the thing that makes the shadow.', ready: true, path: '/games?play=shadow-name' },
  { id: 'odd-words', name: 'Odd Word Out', emoji: '💬', bg: '#FFEBD6', kind: 'way', parent: 'odd', description: 'Read four words. Which one does not belong?', ready: true, path: '/games?play=odd-words' },
  { id: 'spell-missing', name: 'Missing Letter', emoji: '❓', bg: '#FFF3CC', kind: 'way', parent: 'spell', description: 'Find the letter that is missing.', ready: true, path: '/games?play=spell-missing' },
  { id: 'memory-big', name: 'Big Memory', emoji: '🃏', bg: '#DFEAFF', kind: 'way', parent: 'memory', description: 'Eight pairs of cards to match.', ready: true, path: '/games?play=memory-big' },
  { id: 'count-only', name: 'Just Count', emoji: '🔢', bg: '#E2E6FF', kind: 'way', parent: 'count', description: 'Count the pictures.', ready: true, path: '/games?play=count-only' },
  { id: 'count-add', name: 'Adding', emoji: '🧮', bg: '#E2E6FF', kind: 'way', parent: 'count', description: 'Add two groups together.', ready: true, path: '/games?play=count-add' },
  { id: 'count-take', name: 'Taking Away', emoji: '🧮', bg: '#E2E6FF', kind: 'way', parent: 'count', description: 'Take some away. How many are left?', ready: true, path: '/games?play=count-take' },
  { id: 'count-more', name: 'Which Has More?', emoji: '👀', bg: '#E2E6FF', kind: 'way', parent: 'count', description: 'Look at two groups. Which has more?', ready: true, path: '/games?play=count-more' },
  { id: 'es-read', name: 'Lee · Read in Spanish', emoji: '📖', bg: '#FFF1D6', kind: 'way', parent: 'es-listen', description: 'Read a Spanish word and tap its picture.', ready: true, path: '/games?play=es-read' },
  { id: 'es-shadow', name: 'Sombras · Spanish Shadows', emoji: '👤', bg: '#FFE6DA', kind: 'way', parent: 'es-picture', description: 'Name the shadow in Spanish.', ready: true, path: '/games?play=es-shadow' },
  { id: 'stories', name: 'Storybooks', emoji: '📚', bg: '#FFF0D4', kind: 'read', description: 'Read-aloud picture stories.', ready: true, path: '/stories' },
  { id: 'watch', name: 'Watch Cartoons', emoji: '📺', bg: '#E2E6FF', kind: 'read', description: 'Short cartoon episodes that say and spell the words.', ready: true, path: '/watch' },
  { id: 'songs', name: 'Sing-along Songs', emoji: '🎵', bg: '#DBF1FC', kind: 'read', description: 'Rhymes with music and moving pictures.', ready: true, path: '/songs' },
]
