import type { VocabItem } from '../types'
import { CATEGORIES, categoryById } from './categories'
import { wordById, wordsInCategory } from './vocabulary'

/**
 * Read-aloud storybooks, all original text built from the app's own words.
 * - One "word walk" book per category: a friendly character visits a place and
 *   meets every word, using the word's hint and example sentence.
 * - A few hand-written stories that mix words from several categories.
 * Characters are original (Mia the Mouse, Bo the Bear…); no licensed characters.
 */
export interface StoryPage {
  text: string
  /** Emoji scene shown above the text */
  scene: string[]
  /** Word ids that are highlighted (and tappable) in the text */
  words: string[]
}
export interface Story {
  id: string
  title: string
  emoji: string
  color: string
  bg: string
  /** Shown on the cover */
  blurb: string
  pages: StoryPage[]
}

const HEROES = [
  { name: 'Mia the Mouse', short: 'Mia', emoji: '🐭', they: 'she', their: 'her' },
  { name: 'Bo the Bear', short: 'Bo', emoji: '🐻', they: 'he', their: 'his' },
  { name: 'Pip the Penguin', short: 'Pip', emoji: '🐧', they: 'he', their: 'his' },
  { name: 'Lulu the Ladybird', short: 'Lulu', emoji: '🐞', they: 'she', their: 'her' },
  { name: 'Kiki the Koala', short: 'Kiki', emoji: '🐨', they: 'she', their: 'her' },
  { name: 'Tom the Tortoise', short: 'Tom', emoji: '🐢', they: 'he', their: 'his' },
]

/** Where each category's walk happens, how the hero meets a word, and how the day ends. */
const SETTING: Record<string, { place: string; sceneEmoji: string; verb: 'sees' | 'meets' | 'learns'; end: string }> = {
  fruits: { place: 'the fruit market', sceneEmoji: '🧺', verb: 'sees', end: 'fills a basket with fruit and shares it with friends' },
  vegetables: { place: 'the vegetable garden', sceneEmoji: '🌱', verb: 'sees', end: 'helps to cook a big pot of vegetable soup' },
  animals: { place: 'the animal park', sceneEmoji: '🌳', verb: 'sees', end: 'waves goodbye to all the animals' },
  birds: { place: 'the bird lake', sceneEmoji: '🏞️', verb: 'sees', end: 'listens to the birds sing a goodnight song' },
  insects: { place: 'the flower meadow', sceneEmoji: '🌼', verb: 'sees', end: 'counts all the tiny friends in the grass' },
  sea: { place: 'the seaside', sceneEmoji: '🏖️', verb: 'sees', end: 'builds a sandcastle by the waves' },
  body: { place: 'the mirror', sceneEmoji: '🪞', verb: 'learns', end: 'gives a big stretch from head to toe' },
  colors: { place: 'the paint room', sceneEmoji: '🎨', verb: 'learns', end: 'paints a rainbow picture' },
  shapes: { place: 'the shape shop', sceneEmoji: '🏪', verb: 'learns', end: 'builds a tower out of shapes' },
  numbers: { place: 'the counting club', sceneEmoji: '🧮', verb: 'learns', end: 'counts all the way to ten again' },
  alphabets: { place: 'the letter library', sceneEmoji: '📖', verb: 'learns', end: 'sings the alphabet from A to Z' },
  vehicles: { place: 'the busy road', sceneEmoji: '🛣️', verb: 'sees', end: 'rides home safely' },
  household: { place: 'the cosy house', sceneEmoji: '🏠', verb: 'sees', end: 'curls up for a rest at home' },
  kitchen: { place: 'the kitchen', sceneEmoji: '🍳', verb: 'sees', end: 'helps to wash up after dinner' },
  school: { place: 'school', sceneEmoji: '🏫', verb: 'sees', end: 'packs the school bag for tomorrow' },
  clothes: { place: 'the wardrobe', sceneEmoji: '🚪', verb: 'sees', end: 'puts on a favourite outfit' },
  food: { place: 'the picnic', sceneEmoji: '🧺', verb: 'sees', end: 'says thank you for the yummy food' },
  nature: { place: 'the big outdoors', sceneEmoji: '🏞️', verb: 'sees', end: 'plants a seed to watch it grow' },
  weather: { place: 'the weather window', sceneEmoji: '🪟', verb: 'learns', end: 'checks the sky for tomorrow' },
  occupations: { place: 'the town', sceneEmoji: '🏙️', verb: 'meets', end: 'thanks all the helpers in town' },
  sports: { place: 'the sports day', sceneEmoji: '🏟️', verb: 'learns', end: 'wins a medal for trying hard' },
  emotions: { place: 'the feelings garden', sceneEmoji: '🌷', verb: 'learns', end: 'knows that every feeling is okay' },
  actions: { place: 'the playground', sceneEmoji: '🛝', verb: 'learns', end: 'has a big yawn after so much moving' },
  opposites: { place: 'the topsy-turvy town', sceneEmoji: '🎪', verb: 'learns', end: 'laughs at all the opposites' },
  everyday: { place: 'the toy room', sceneEmoji: '🧸', verb: 'sees', end: 'puts everything back in its place' },
  science: { place: 'the science lab', sceneEmoji: '🧪', verb: 'learns', end: 'writes everything in a lab notebook' },
}

/** Words that read naturally with "some" or "the" instead of "a / an". */
const SOME = new Set(['grapes', 'peas', 'teeth', 'hair', 'pants', 'shoes', 'socks', 'gloves', 'pyjamas', 'scissors', 'glasses', 'bread', 'milk', 'water', 'rice', 'juice', 'ice cream', 'soup', 'honey', 'grass', 'garlic', 'broccoli', 'corn',
  'mint', 'fingers', 'sunglasses', 'goggles', 'curry', 'spaghetti', 'fries', 'chocolate', 'sweets', 'popcorn', 'cheese', 'butter', 'noodles', 'tea', 'wheat', 'headphones', 'bubbles', 'paper', 'darts'])
const THE = new Set(['sun', 'moon', 'sky', 'sea', 'metro', 'earth'])

export function withArticle(word: string): string {
  const w = word.toLowerCase()
  if (SOME.has(w)) return `some ${w}`
  if (THE.has(w)) return `the ${w}`
  return `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`
}

function wordPage(w: VocabItem, hero: (typeof HEROES)[number], verb: 'sees' | 'meets' | 'learns'): StoryPage {
  const opener = w.categoryId === 'alphabets'
    ? `Next, ${hero.short} learns the letter ${w.word}!`
    : verb === 'learns'
      ? `Next, ${hero.short} learns a new word: ${w.word}!`
      : `Look! ${hero.short} ${verb} ${withArticle(w.word)}.`
  const hint = w.categoryId === 'alphabets' ? '' : w.hint
  return {
    text: `${opener} ${hint} ${hero.short} says, “${w.sentence}”`.replace(/\s+/g, ' ').trim(),
    scene: [hero.emoji, ...w.scene.slice(0, 3)],
    words: [w.id],
  }
}

function wordWalk(catId: string, index: number): Story {
  const cat = categoryById(catId)!
  const set = SETTING[catId]
  const hero = HEROES[index % HEROES.length]
  const words = wordsInCategory(catId)
  const pages: StoryPage[] = [
    { text: `This is ${hero.name}. Today ${hero.they} is going to ${set.place} to look for words about ${cat.name.toLowerCase()}. Will you come too?`, scene: [hero.emoji, '➡️', set.sceneEmoji], words: [] },
    ...words.map((w) => wordPage(w, hero, set.verb)),
    { text: `What a day! ${hero.short} found ${words.length} words. At the end, ${hero.short} ${set.end}. Can you remember them all?`, scene: [hero.emoji, '😊', cat.emoji, '⭐'], words: [] },
  ]
  return { id: `walk-${catId}`, title: `${hero.short} and the ${cat.name}`, emoji: cat.emoji, color: cat.color, bg: cat.bg, blurb: `${hero.name} visits ${set.place}.`, pages }
}

/** Hand-written stories that mix categories. `[[id]]` marks a vocabulary word in the text. */
const WRITTEN: { id: string; title: string; emoji: string; color: string; bg: string; blurb: string; pages: [string, string][] }[] = [
  {
    id: 'rainy-day', title: 'The Rainy Day Picnic', emoji: '☔', color: '#1C9BD6', bg: '#DBF1FC', blurb: 'Bo wants a picnic, but the sky has other plans.',
    pages: [
      ['🐻 🧺 ☀️', 'Bo the Bear packs a picnic. In goes [[food-bread]], [[food-honey]] and a big red [[fruits-apple]].'],
      ['🐻 🌳 ☀️', 'It is a [[weather-sunny]] morning. Bo walks to the park under a tall [[nature-tree]].'],
      ['☁️ ☁️ 🐻', 'Oh no! The sky turns grey. It is [[weather-cloudy]] now.'],
      ['🌧️ 🐻 😮', 'Plip, plop! It is [[weather-rainy]]. Bo opens a bright [[weather-umbrella]].'],
      ['🐻 ☔ 🐸', 'Bo sits under the umbrella and eats the bread and honey. Yum!'],
      ['🌈 🐻 😄', 'The rain stops. Look up! A [[weather-rainbow]] is in the sky. Bo feels [[emotions-happy]].'],
      ['🐻 🏠 🌙', 'Bo walks home and tells Mum all about the rainy day picnic. The end.'],
    ],
  },
  {
    id: 'sea-party', title: 'The Party Under the Sea', emoji: '🐠', color: '#1BA8A0', bg: '#D7F5F2', blurb: 'Who is coming to the party at the bottom of the sea?',
    pages: [
      ['🐠 🎉 🌊', 'Deep in the sea, a little [[sea-fish]] is having a party.'],
      ['🦀 🐚 🎉', 'A [[sea-crab]] comes walking sideways. Click, click! It brings a pretty [[sea-shell]].'],
      ['🐢 🌊 🎉', 'A slow old [[sea-turtle]] swims in and says hello to everyone.'],
      ['🐬 💦 😄', 'A [[sea-dolphin]] jumps and splashes. Everyone laughs.'],
      ['🐙 🎶 🎉', 'An [[sea-octopus]] plays music with all eight arms!'],
      ['🐋 🌊 😮', 'Then a huge [[sea-whale]] swims by. It is the biggest guest of all.'],
      ['🐠 ⭐ 🌙', 'When the party ends, the little fish says, “Thank you, friends!” and goes to sleep. The end.'],
    ],
  },
  {
    id: 'farm-morning', title: 'Good Morning, Farm!', emoji: '🐄', color: '#2F9E44', bg: '#DFF6E3', blurb: 'Kiki helps the farmer on a busy morning.',
    pages: [
      ['🌞 🐨 🧑‍🌾', 'The [[nature-sun]] comes up. Kiki the Koala helps the [[occupations-farmer]] today.'],
      ['🐔 🥚 🐨', 'First they feed the [[birds-chicken]]. Look, an [[food-egg]]!'],
      ['🐄 🥛 🐨', 'Next they visit the [[animals-cow]]. The cow gives us [[food-milk]].'],
      ['🐎 🌾 🐨', 'The [[animals-horse]] wants some breakfast too. Crunch, crunch.'],
      ['🥕 🌱 🐨', 'In the field they pull up an orange [[vegetables-carrot]].'],
      ['🐕 🐨 😄', 'The farm [[animals-dog]] runs to say hello. Woof, woof!'],
      ['🐨 😴 🌙', 'What a busy morning! Kiki is [[emotions-tired]] but proud. The end.'],
    ],
  },
  {
    id: 'space-trip', title: 'Pip Goes to Space', emoji: '🚀', color: '#5F5BD8', bg: '#E5E4FF', blurb: 'A little penguin with a very big dream.',
    pages: [
      ['🐧 💭 🌙', 'Pip the Penguin looks at the [[nature-moon]] every night. “I want to go there,” says Pip.'],
      ['🐧 🧑‍🚀 😄', 'Pip meets an [[occupations-astronaut]]. “Come with me!” she says.'],
      ['🚀 🔥 ☁️', 'They climb into a [[vehicles-rocket]]. Three, two, one… whoosh!'],
      ['🐧 ⭐ 🌌', 'Up, up, up they go! Pip sees a shining [[shapes-star]].'],
      ['🌍 🐧 😮', 'Pip looks down. The Earth is a blue and green [[shapes-sphere]].'],
      ['🐧 🌙 🏁', 'They land on the moon. Pip does a happy [[actions-jump]]. Boing!'],
      ['🐧 🛏️ 😴', 'Back home, Pip goes to [[actions-sleep]] and dreams of stars. The end.'],
    ],
  },
  {
    id: 'lost-ball', title: 'Where Is My Ball?', emoji: '⚽', color: '#E0473B', bg: '#FFE1DE', blurb: 'Tom has lost his ball. Can you help him look?',
    pages: [
      ['🐢 ❓ 🏠', 'Tom the Tortoise cannot find his [[everyday-ball]]. He looks all around the house.'],
      ['🛏️ 🐢 👀', 'Is it under the [[household-bed]]? No, only a sock.'],
      ['🛋️ 🐢 👀', 'Is it on the [[household-sofa]]? No, only a [[household-pillow]].'],
      ['📦 🐢 👀', 'Is it in the [[everyday-box]]? No, only a [[everyday-teddy-bear]].'],
      ['🚪 🐢 👀', 'Tom opens the [[household-door]] and looks in the garden.'],
      ['🐕 ⚽ 😄', 'There it is! The dog is playing with it. Tom is [[emotions-surprised]].'],
      ['🐢 🐕 ⚽', 'Tom and the dog play together all afternoon. The end.'],
    ],
  },
  {
    id: 'colour-parade', title: 'The Colour Parade', emoji: '🌈', color: '#D9468F', bg: '#FFE2F1', blurb: 'Every colour wants to be first in the parade!',
    pages: [
      ['🎺 🌈 🎉', 'Today is the Colour Parade! Everyone is lining up.'],
      ['🔴 🍓 🚒', '[[colors-red]] marches first, with a strawberry and a fire engine.'],
      ['🟡 🌞 🍌', '[[colors-yellow]] comes next, bright like the sun.'],
      ['🟢 🐸 🌳', 'Then [[colors-green]], hopping like a frog under the trees.'],
      ['🔵 🌊 🐳', '[[colors-blue]] splashes along like the sea.'],
      ['🟣 🍇 🦄', '[[colors-purple]] waves a bunch of grapes.'],
      ['🌈 😄 🎉', 'All together they make a rainbow. Hooray for colours! The end.'],
    ],
  },
]

function written(s: (typeof WRITTEN)[number]): Story {
  return {
    id: s.id, title: s.title, emoji: s.emoji, color: s.color, bg: s.bg, blurb: s.blurb,
    pages: s.pages.map(([scene, raw]) => {
      const words: string[] = []
      const text = raw.replace(/\[\[([a-z-]+)\]\]/g, (_, id: string) => {
        const w = wordById(id)
        if (!w) throw new Error(`Story word missing: ${id}`)
        words.push(id)
        return w.categoryId === 'colors' ? w.word : w.word.toLowerCase()
      })
      return { text: text.charAt(0).toUpperCase() + text.slice(1), scene: scene.split(' '), words }
    }),
  }
}

export const STORIES: Story[] = [
  ...WRITTEN.map(written),
  ...CATEGORIES.map((c, i) => wordWalk(c.id, i)),
]
export const storyById = (id: string) => STORIES.find((s) => s.id === id)
