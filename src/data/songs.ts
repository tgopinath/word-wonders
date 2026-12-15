import { CATEGORIES } from './categories'
import { wordsInCategory } from './vocabulary'

/**
 * Sing-along songs. All lyrics are original. Melodies are either traditional
 * tunes that are in the public domain (credited in `tune`) or simple original
 * melodies. Notes use the format in services/music.ts.
 */
export interface SongLine { text: string; notes: string; scene: string[] }
export interface Song { id: string; title: string; emoji: string; color: string; bg: string; tune: string; bpm: number; lines: SongLine[] }

// Public-domain traditional tunes, transposed to C.
const TWINKLE = [
  'C4 C4 G4 G4 A4 A4 G4:2', 'F4 F4 E4 E4 D4 D4 C4:2', 'G4 G4 F4 F4 E4 E4 D4:2', 'G4 G4 F4 F4 E4 E4 D4:2',
  'C4 C4 G4 G4 A4 A4 G4:2', 'F4 F4 E4 E4 D4 D4 C4:2',
]
const FRERE = [
  'C4 D4 E4 C4 C4 D4 E4 C4', 'E4 F4 G4:2 E4 F4 G4:2',
  'G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4', 'C4 G3 C4:2 C4 G3 C4:2',
]
const LONDON = ['G4:1.5 A4:0.5 G4 F4 E4 F4 G4:2', 'D4 E4 F4:2 E4 F4 G4:2', 'G4:1.5 A4:0.5 G4 F4 E4 F4 G4:2', 'D4:2 G4:2 E4 C4:2']
const MARY = ['E4:1.5 D4:0.5 C4 D4 E4 E4 E4:2', 'D4 D4 D4:2 E4 G4 G4:2', 'E4:1.5 D4:0.5 C4 D4 E4 E4 E4 E4', 'D4 D4 E4 D4 C4:4']
const ROW = ['C4:1.5 C4:1.5 C4 D4:0.5 E4:1.5', 'E4 D4:0.5 E4 F4:0.5 G4:3',
  'C5:0.5 C5:0.5 C5:0.5 G4:0.5 G4:0.5 G4:0.5 E4:0.5 E4:0.5 E4:0.5 C4:0.5 C4:0.5 C4:0.5', 'G4 F4:0.5 E4 D4:0.5 C4:3']
// Original melodies.
const HOP = ['C4 E4 G4 E4 A4 G4 E4:2', 'D4 E4 G4 E4 D4 C4 D4:2', 'C4 E4 G4 A4 C5 A4 G4:2', 'A4 G4 E4 D4 E4 D4 C4:2']
const LULLABY = ['E4:2 G4 E4:2 G4', 'A4 G4 E4 D4:3', 'D4:2 E4 D4:2 C4', 'D4 E4 G4 E4:3', 'E4:2 G4 A4:2 G4', 'E4 D4 D4 C4:3']
const CHANT = ['C4 C4 E4 G4 G4:2', 'E4 E4 G4:2 A4 G4:2', 'D4 D4 F4:2 A4 G4:2', 'E4 E4 G4:2 A4 C5:2', 'C5 A4 G4:2 E4 D4:2', 'C4 E4 D4 C4:3']

const lines = (texts: string[], tune: string[], scenes: string[][]): SongLine[] =>
  texts.map((text, i) => ({ text, notes: tune[i % tune.length], scene: scenes[i % scenes.length] }))

const WRITTEN: Song[] = [
  {
    id: 'abc-song', title: 'The Letter Song', emoji: '🔤', color: '#C2410C', bg: '#FFE8DA', tune: 'Tune: Twinkle, Twinkle (traditional alphabet song)', bpm: 96,
    lines: lines(['A, B, C, D, E, F, G,', 'H, I, J, K, L, M, N, O, P,', 'Q, R, S, T, U and V,', 'W, X, Y and Z.', 'Every letter, A to Z,', 'come and sing them all with me!'],
      TWINKLE, [['🅰️', '🐝'], ['📖', '✨'], ['🎵', '🔤'], ['🦓', '⭐'], ['🔤', '😄'], ['🎤', '🎉']]),
  },
  {
    id: 'fruit-twinkle', title: 'Apple Red and Banana Bright', emoji: '🍎', color: '#F0524F', bg: '#FFE4E1', tune: 'Tune: Twinkle, Twinkle (traditional)', bpm: 100,
    lines: lines(['Apple red and banana bright,', 'mango sweet, a yummy bite,', 'grapes in bunches, lemon sour,', 'I could eat fruit every hour!', 'Apple red and banana bright,', 'fruits make me feel just right.'],
      TWINKLE, [['🍎', '🍌'], ['🥭', '😋'], ['🍇', '🍋'], ['🧒', '⏰'], ['🍎', '🍌'], ['😄', '👍']]),
  },
  {
    id: 'animal-moves', title: 'See the Lion Give a Roar', emoji: '🦁', color: '#E8A317', bg: '#FFF3CC', tune: 'Tune: London Bridge (traditional)', bpm: 112,
    lines: lines([
      'See the lion give a roar,', 'give a roar, give a roar,', 'see the lion give a roar,', 'Roar! says lion.',
      'See the rabbit hop, hop, hop,', 'hop, hop, hop, hop, hop, hop,', 'see the rabbit hop, hop, hop,', 'Hop! says rabbit.',
      'See the monkey swing and sway,', 'swing and sway, swing and sway,', 'see the monkey swing and sway,', 'Whee! says monkey.',
      'See the elephant splash and spray,', 'splash and spray, splash and spray,', 'see the elephant splash and spray,', 'Splash! says elephant.',
    ], LONDON, [['🦁'], ['🦁', '📣'], ['🦁'], ['🦁', '💥'], ['🐇'], ['🐇', '🥕'], ['🐇'], ['🐇', '✨'], ['🐒'], ['🐒', '🌳'], ['🐒'], ['🐒', '🍌'], ['🐘'], ['🐘', '💦'], ['🐘'], ['🐘', '🌊']]),
  },
  {
    id: 'colour-song', title: 'Red and Yellow', emoji: '🌈', color: '#D9468F', bg: '#FFE2F1', tune: 'Tune: Frère Jacques (traditional)', bpm: 116,
    lines: lines(['Red and yellow, red and yellow,', 'green and blue, green and blue,', 'I can see a rainbow, I can see a rainbow,', 'pink and purple too, pink and purple too.'],
      FRERE, [['🔴', '🟡'], ['🟢', '🔵'], ['🌈', '👀'], ['🩷', '🟣']]),
  },
  {
    id: 'body-song', title: 'I Have Two Eyes', emoji: '👀', color: '#E25C8A', bg: '#FFE3EE', tune: 'Tune: Mary Had a Little Lamb (traditional)', bpm: 112,
    lines: lines(['I have two eyes to see,', 'eyes to see, eyes to see,', 'I have two eyes to see,', 'and a nose to smell!', 'I have two ears to hear,', 'ears to hear, ears to hear,', 'I have two hands to clap,', 'and two feet to stamp!'],
      MARY, [['👀'], ['👀', '✨'], ['👀'], ['👃', '🌸'], ['👂'], ['👂', '🎶'], ['👏'], ['🦶', '💥']]),
  },
  {
    id: 'ride-song', title: 'Ride, Ride, Ride the Bus', emoji: '🚌', color: '#E0473B', bg: '#FFE1DE', tune: 'Tune: Row, Row, Row Your Boat (traditional)', bpm: 120,
    lines: lines(['Ride, ride, ride the bus,', 'all around the town,', 'car and train and bicycle,', 'up the hill and down!', 'Fly, fly, fly the plane,', 'high up in the sky,', 'rocket, helicopter too,', 'wave and say goodbye!'],
      ROW, [['🚌'], ['🏙️', '🚌'], ['🚗', '🚆', '🚲'], ['⛰️', '🚌'], ['✈️'], ['☁️', '✈️'], ['🚀', '🚁'], ['👋', '😄']]),
  },
  {
    id: 'counting-stars', title: 'One Little Star', emoji: '⭐', color: '#4E62D8', bg: '#E2E6FF', tune: 'Original melody', bpm: 108,
    lines: lines(['One little star, two little stars,', 'three little stars so bright,', 'four little stars, five little stars,', 'shining in the night!', 'Six and seven, eight and nine,', 'ten little stars in a line,', 'count them all and say goodnight,', 'ten little stars so bright!'],
      HOP, [['⭐', '⭐'], ['⭐', '⭐', '⭐'], ['⭐', '⭐', '⭐', '⭐', '⭐'], ['🌙', '✨'], ['6️⃣', '7️⃣', '8️⃣', '9️⃣'], ['🔟', '⭐'], ['👋', '🌙'], ['🌟', '😴']]),
  },
  {
    id: 'weather-song', title: 'What Is the Weather?', emoji: '⛅', color: '#1C9BD6', bg: '#DBF1FC', tune: 'Original melody', bpm: 112,
    lines: lines(['Sunny, sunny, sun is out,', 'rainy, rainy, splash about,', 'windy, windy, hold your hat,', 'snowy, snowy, fancy that!', 'Look up at the sky today,', 'what’s the weather, can you say?'],
      CHANT, [['☀️', '😎'], ['🌧️', '💦'], ['💨', '👒'], ['❄️', '⛄'], ['👀', '🌤️'], ['🤔', '💬']]),
  },
  {
    id: 'goodnight-song', title: 'The Moon Is Up', emoji: '🌙', color: '#5F5BD8', bg: '#E5E4FF', tune: 'Original melody', bpm: 84,
    lines: lines(['The moon is up, the stars are bright,', 'the owl says hoo, good night, good night,', 'my teddy bear is in my bed,', 'a pillow soft beneath my head,', 'close your eyes and sleep so tight,', 'good night, good night, good night.'],
      LULLABY, [['🌙', '⭐'], ['🦉', '🌲'], ['🧸', '🛏️'], ['🛌', '☁️'], ['😴', '💤'], ['🌙', '💤']]),
  },
]

/** One "word song" per category: a chant that sings all its words, three at a time. */
function categorySong(catId: string): Song {
  const c = CATEGORIES.find((x) => x.id === catId)!
  const ws = wordsInCategory(catId)
  const name = c.name.toLowerCase()
  const groups: string[][] = []
  for (let i = 0; i < ws.length; i += 3) groups.push(ws.slice(i, i + 3).map((w) => w.word))
  const pics: string[][] = []
  for (let i = 0; i < ws.length; i += 3) pics.push(ws.slice(i, i + 3).map((w) => w.emoji ?? w.glyph ?? ''))
  const texts = [`Let’s sing about ${name}!`, ...groups.map((g) => g.join(', ') + '!'), `Now I know my ${name}!`]
  const scenes = [[c.emoji, '🎵'], ...pics, [c.emoji, '⭐', '😄']]
  return { id: `words-${catId}`, title: `The ${c.name} Song`, emoji: c.emoji, color: c.color, bg: c.bg, tune: 'Original melody', bpm: 104, lines: texts.map((text, i) => ({ text, notes: CHANT[i % CHANT.length], scene: scenes[i] })) }
}

export const SONGS: Song[] = [...WRITTEN, ...CATEGORIES.filter((c) => c.id !== 'alphabets').map((c) => categorySong(c.id))]
export const songById = (id: string) => SONGS.find((s) => s.id === id)
