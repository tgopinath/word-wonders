import type { VocabItem } from '../types'
import { CATEGORIES } from './categories'
import { wordById } from './vocabulary'

/**
 * "Watch" episodes: short animated cartoons built in the app (no video files, work offline).
 * One episode per category. An animal hero (never people) meets 8–12 words in a tiny story;
 * each word is narrated in a story line, then shown big and spelled letter by letter.
 *
 * The script below is turned into a fixed timeline (beats + speech cues) by buildTimeline(),
 * so the player can scrub, pause and replay like a real video.
 */

export type SceneKind = 'meadow' | 'garden' | 'market' | 'jungle' | 'lake' | 'underwater' | 'room' | 'kitchen' | 'classroom' | 'lab' | 'town' | 'stadium' | 'sky'
/** Changes the weather or light of the scene while a word is on screen. */
export type Mood = 'night' | 'rain' | 'snow' | 'storm' | 'cloud' | 'wind'

/** [word slug (id without the category), story line that says the word, picture override, mood] */
type ScriptLine = [slug: string, line: string, pic?: string, mood?: Mood]

interface Script {
  categoryId: string
  title: string
  hero: [name: string, emoji: string]
  scene: SceneKind
  intro: string
  outro: string
  words: ScriptLine[]
}

const r = (e: string, n: number) => Array.from({ length: n }, () => e).join('')

const SCRIPTS: Script[] = [
  { categoryId: 'fruits', title: 'Mia’s Fruit Basket', hero: ['Mia the Mouse', '🐭'], scene: 'market',
    intro: 'Mia the Mouse takes her basket to the fruit market.',
    words: [
      ['apple', 'First, Mia finds a shiny red apple.'],
      ['banana', 'A monkey gives her a long yellow banana.'],
      ['orange', 'She rolls a round orange into the basket.'],
      ['mango', 'Bump! A sweet mango falls from the tree.'],
      ['grapes', 'Mia picks a bunch of purple grapes.'],
      ['watermelon', 'Oh no! The watermelon is too big to lift.'],
      ['pineapple', 'A pineapple wears a spiky green crown.'],
      ['strawberry', 'She finds one tiny red strawberry.'],
      ['lemon', 'Mia tastes a lemon. So sour!'],
      ['blueberry', 'Last, a little blueberry rolls in.'],
    ],
    outro: 'Mia shares her fruit with all her friends. Yum! The end.' },
  { categoryId: 'vegetables', title: 'Rosie’s Veggie Patch', hero: ['Rosie the Rabbit', '🐰'], scene: 'garden',
    intro: 'Rosie the Rabbit hops into the vegetable garden.',
    words: [
      ['carrot', 'Rosie pulls up a long orange carrot.'],
      ['tomato', 'A red tomato hangs on a green vine.'],
      ['potato', 'She digs a brown potato out of the soil.'],
      ['onion', 'This onion has lots and lots of layers.'],
      ['corn', 'Tall corn waves in the wind.'],
      ['broccoli', 'The broccoli looks like a tiny tree!'],
      ['peas', 'Pop! Little green peas jump out of the pod.'],
      ['pumpkin', 'A big orange pumpkin sits in the sun.'],
      ['mushroom', 'A mushroom hides like a little umbrella.'],
      ['cucumber', 'A cool cucumber is ready to pick.'],
    ],
    outro: 'Rosie makes a big pot of vegetable soup. The end!' },
  { categoryId: 'animals', title: 'Pip at the Animal Park', hero: ['Pip the Penguin', '🐧'], scene: 'jungle',
    intro: 'Pip the Penguin waddles into the animal park.',
    words: [
      ['lion', 'A lion gives a big, loud roar.'],
      ['elephant', 'An elephant sprays water with its trunk.'],
      ['monkey', 'A monkey swings from branch to branch.'],
      ['giraffe', 'A tall giraffe munches the top leaves.'],
      ['zebra', 'A zebra has black and white stripes.'],
      ['tiger', 'A tiger creeps quietly through the grass.'],
      ['bear', 'A sleepy bear yawns by its cave.'],
      ['kangaroo', 'A kangaroo hops past with a baby in its pouch.'],
      ['panda', 'A panda munches crunchy bamboo.'],
      ['frog', 'A little frog says ribbit and jumps away.'],
    ],
    outro: 'Pip waves goodbye to all the animals. The end!' },
  { categoryId: 'birds', title: 'Tom and the Bird Lake', hero: ['Tom the Tortoise', '🐢'], scene: 'lake',
    intro: 'Tom the Tortoise walks slowly to the bird lake.',
    words: [
      ['parrot', 'A parrot says hello in a funny voice.'],
      ['owl', 'An owl blinks its big round eyes.'],
      ['peacock', 'A peacock opens its tail like a fan.'],
      ['duck', 'A duck says quack and splashes in the lake.'],
      ['eagle', 'An eagle flies high above the trees.'],
      ['swan', 'A white swan glides on the water.'],
      ['flamingo', 'A pink flamingo stands on one leg.'],
      ['chicken', 'A chicken pecks at seeds on the ground.'],
      ['sparrow', 'A small sparrow sings on a branch.'],
      ['feather', 'A soft feather floats down to Tom.'],
    ],
    outro: 'The birds sing Tom a goodnight song. The end!' },
  { categoryId: 'insects', title: 'Kiki’s Tiny Friends', hero: ['Kiki the Koala', '🐨'], scene: 'meadow',
    intro: 'Kiki the Koala tiptoes into the flower meadow.',
    words: [
      ['butterfly', 'A butterfly flutters over the flowers.'],
      ['bee', 'A busy bee buzzes from flower to flower.'],
      ['ant', 'A tiny ant carries a big crumb.'],
      ['ladybug', 'A ladybug has red wings with black spots.'],
      ['caterpillar', 'A green caterpillar munches a leaf.'],
      ['spider', 'A spider spins a sparkly web.'],
      ['grasshopper', 'A grasshopper jumps high.'],
      ['snail', 'A snail carries its house on its back.'],
      ['worm', 'A wiggly worm peeks out of the soil.'],
    ],
    outro: 'Kiki counts all her tiny friends. The end!' },
  { categoryId: 'sea', title: 'Dolly Dives Down', hero: ['Dolly the Dolphin', '🐬'], scene: 'underwater',
    intro: 'Dolly the Dolphin dives down under the waves.',
    words: [
      ['fish', 'A little fish swims in and out of the weeds.'],
      ['whale', 'A huge whale sings a deep song.'],
      ['octopus', 'An octopus waves all eight arms.'],
      ['shark', 'Swish! A shark swims past.'],
      ['crab', 'A crab walks sideways on the sand.'],
      ['turtle', 'A sea turtle paddles slowly by.'],
      ['jellyfish', 'A jellyfish wobbles like jelly.'],
      ['starfish', 'A starfish rests on a rock.'],
      ['seal', 'A seal claps its flippers.'],
      ['shell', 'Dolly finds a pretty shell to keep.'],
    ],
    outro: 'Dolly swims home with her pretty shell. The end!' },
  { categoryId: 'body', title: 'Bo Bear, Head to Foot', hero: ['Bo the Bear', '🐻'], scene: 'room',
    intro: 'Bo the Bear stands in front of the mirror.',
    words: [
      ['head', 'Bo nods his head up and down.', 'bear:head'],
      ['ear', 'Bo wiggles a round, fluffy ear.', 'bear:ear'],
      ['eye', 'Bo winks one eye. Wink!', 'bear:eye'],
      ['nose', 'Bo sniffs honey with his nose.', 'bear:nose'],
      ['mouth', 'Bo opens his mouth very wide.', 'bear:mouth'],
      ['teeth', 'Bo brushes his teeth until they shine.', 'bear:teeth'],
      ['tongue', 'Bo licks his lips with his tongue.', 'bear:tongue'],
      ['arm', 'Bo stretches one arm up high.', 'bear:arm'],
      ['leg', 'Bo lifts one leg and wobbles.', 'bear:leg'],
      ['foot', 'Bo taps his foot. Tap, tap, tap!', 'bear:foot'],
    ],
    outro: 'Bo gives a big stretch from head to foot. The end!' },
  { categoryId: 'colors', title: 'Paddy Paints a Picture', hero: ['Paddy the Panda', '🐼'], scene: 'room',
    intro: 'Paddy the Panda has a brush and lots of paint.',
    words: [
      ['red', 'Paddy dips his brush in red paint.'],
      ['blue', 'He paints a big blue sky.'],
      ['yellow', 'Then a bright yellow sun.'],
      ['green', 'Green grass grows at the bottom.'],
      ['orange', 'An orange fish swims in a pond.'],
      ['purple', 'Purple flowers pop up everywhere.'],
      ['pink', 'A pink pig rolls in the picture.'],
      ['brown', 'A brown tree stands tall.'],
      ['black', 'Paddy adds a black cat.'],
      ['white', 'Last, white clouds float in the sky.'],
    ],
    outro: 'Paddy’s picture is full of colours. The end!' },
  { categoryId: 'shapes', title: 'Hoot’s Shape Hunt', hero: ['Hoot the Owl', '🦉'], scene: 'town',
    intro: 'Hoot the Owl goes on a shape hunt in town.',
    words: [
      ['circle', 'The sun is a big round circle.'],
      ['square', 'A window is a square with four sides.'],
      ['triangle', 'The roof is a pointy triangle.'],
      ['rectangle', 'The door is a tall rectangle.'],
      ['star', 'A star twinkles in the sky.'],
      ['heart', 'Hoot draws a heart for a friend.'],
      ['oval', 'An egg is shaped like an oval.'],
      ['diamond', 'A kite flies like a diamond.'],
      ['crescent', 'Tonight the moon is a thin crescent.', undefined, 'night'],
      ['spiral', 'A snail shell has a spiral.'],
    ],
    outro: 'Hoot found shapes everywhere! The end.' },
  { categoryId: 'numbers', title: 'Daisy Counts to Ten', hero: ['Daisy the Duck', '🦆'], scene: 'lake',
    intro: 'Daisy the Duck counts everything she sees at the pond.',
    words: [
      ['one', 'One snail sits on a leaf.', '🐌'],
      ['two', 'Two frogs sit on a log.', r('🐸', 2)],
      ['three', 'Three fish blow bubbles.', r('🐟', 3)],
      ['four', 'Four ladybugs crawl in a line.', r('🐞', 4)],
      ['five', 'Five flowers grow by the water.', r('🌸', 5)],
      ['six', 'Six butterflies dance in the air.', r('🦋', 6)],
      ['seven', 'Seven stones make a path.', r('🪨', 7)],
      ['eight', 'Eight apples fall from a tree.', r('🍎', 8)],
      ['nine', 'Nine bees buzz around.', r('🐝', 9)],
      ['ten', 'Ten stars shine. Goodnight!', r('⭐', 10), 'night'],
    ],
    outro: 'Daisy counted all the way to ten! The end.' },
  { categoryId: 'alphabets', title: 'Ziggy’s Letter Train', hero: ['Ziggy the Zebra', '🦓'], scene: 'meadow',
    intro: 'Ziggy the Zebra drives the letter train. All aboard!',
    words: [
      ['a', 'A is for apple. Crunch!', '🍎'],
      ['b', 'B is for ball. Bounce!', '⚽'],
      ['c', 'C is for cat. Meow!', '🐈'],
      ['d', 'D is for dog. Woof!', '🐕'],
      ['e', 'E is for elephant. Toot!', '🐘'],
      ['f', 'F is for fish. Splash!', '🐟'],
      ['g', 'G is for grapes. Yum!', '🍇'],
      ['h', 'H is for hat. Pop it on!', '👒'],
      ['i', 'I is for ice cream. Cold!', '🍦'],
      ['j', 'J is for jug. Pour!', '🫗'],
    ],
    outro: 'Ziggy knows ten letters now! The end.' },
  { categoryId: 'vehicles', title: 'Tilly on the Busy Road', hero: ['Tilly the Tiger', '🐯'], scene: 'town',
    intro: 'Tilly the Tiger waits by the busy road.',
    words: [
      ['car', 'A little car goes beep beep.'],
      ['bus', 'A big bus stops to pick up friends.'],
      ['train', 'A long train goes choo choo.'],
      ['airplane', 'An airplane flies over the town.'],
      ['boat', 'A boat sails on the river.'],
      ['bicycle', 'Tilly rides her bicycle. Ring ring!'],
      ['helicopter', 'A helicopter whirls up into the sky.'],
      ['truck', 'A truck carries a load of sand.'],
      ['fire-engine', 'A red fire engine rushes by!'],
      ['rocket', 'Whoosh! A rocket zooms to the moon.', undefined, 'night'],
    ],
    outro: 'Tilly rides home safely. The end!' },
  { categoryId: 'household', title: 'Coco’s Cosy House', hero: ['Coco the Cat', '🐈'], scene: 'room',
    intro: 'Coco the Cat explores her cosy house.',
    words: [
      ['door', 'Coco pushes open the front door.'],
      ['sofa', 'She curls up on the soft sofa.'],
      ['chair', 'She jumps onto a wooden chair.'],
      ['window', 'She looks out of the window at the birds.'],
      ['lamp', 'Click! Coco turns on the lamp.'],
      ['clock', 'The clock goes tick tock.'],
      ['television', 'A cartoon plays on the television.'],
      ['mirror', 'Coco sees a cat in the mirror. It is her!'],
      ['bathtub', 'Bubbles fill the bathtub. Splash!'],
      ['bed', 'Coco snuggles into her bed.', undefined, 'night'],
    ],
    outro: 'Goodnight, Coco. Sweet dreams! The end.' },
  { categoryId: 'kitchen', title: 'Dot Makes Breakfast', hero: ['Dot the Dog', '🐕'], scene: 'kitchen',
    intro: 'Dot the Dog helps to make breakfast in the kitchen.',
    words: [
      ['fridge', 'Dot opens the fridge. It is cold inside!'],
      ['pan', 'Eggs sizzle in the pan.'],
      ['pot', 'Soup bubbles in a big pot.'],
      ['kettle', 'The kettle whistles. Wheee!'],
      ['bowl', 'Dot fills a bowl with cereal.'],
      ['spoon', 'She stirs it with a spoon.'],
      ['plate', 'Toast goes on a round plate.'],
      ['fork', 'Dot picks up a fork.'],
      ['cup', 'Warm milk goes in a cup.'],
      ['glass', 'Cool water fills a glass.'],
    ],
    outro: 'Breakfast is ready! Dot washes up. The end.' },
  { categoryId: 'school', title: 'Polly Goes to School', hero: ['Polly the Parrot', '🦜'], scene: 'classroom',
    intro: 'Polly the Parrot hurries to school.',
    words: [
      ['bag', 'Polly packs her school bag.'],
      ['bell', 'Ring! The school bell rings.'],
      ['book', 'She opens a big picture book.'],
      ['pencil', 'She writes her name with a pencil.'],
      ['eraser', 'Oops! The eraser rubs out a mistake.'],
      ['ruler', 'She draws a straight line with a ruler.'],
      ['crayon', 'A blue crayon colours the sky.'],
      ['scissors', 'Snip snip go the scissors.'],
      ['glue', 'A dab of glue sticks the paper down.'],
      ['notebook', 'Polly puts her notebook away. Done!'],
    ],
    outro: 'What a busy school day! The end.' },
  { categoryId: 'clothes', title: 'Gigi Gets Dressed', hero: ['Gigi the Giraffe', '🦒'], scene: 'room',
    intro: 'Gigi the Giraffe gets dressed for a party.',
    words: [
      ['socks', 'First, Gigi pulls on her socks.'],
      ['shoes', 'Then she does up her shoes.'],
      ['shirt', 'She buttons up her shirt.'],
      ['pants', 'She puts on her blue pants.'],
      ['dress', 'No, wait! A party dress instead.'],
      ['jacket', 'It is chilly, so she zips her jacket.'],
      ['scarf', 'A long scarf for a long neck!'],
      ['gloves', 'Warm gloves to keep cosy.'],
      ['hat', 'A sun hat goes on top.'],
      ['cap', 'Or maybe a red cap?'],
    ],
    outro: 'Gigi looks wonderful! Off to the party. The end.' },
  { categoryId: 'food', title: 'Leo’s Picnic', hero: ['Leo the Lion', '🦁'], scene: 'meadow',
    intro: 'Leo the Lion has a picnic in the park.',
    words: [
      ['bread', 'Leo packs some fresh bread.'],
      ['cheese', 'And a yellow slice of cheese.'],
      ['egg', 'A boiled egg rolls out of the basket.'],
      ['pizza', 'His friend brings a warm pizza.'],
      ['juice', 'They drink cold orange juice.'],
      ['honey', 'Sticky sweet honey drips on the bread.'],
      ['popcorn', 'Pop pop! Here comes the popcorn.'],
      ['cookie', 'Each friend gets a cookie.'],
      ['cake', 'Surprise! A big birthday cake.'],
      ['ice-cream', 'Last, a cold ice cream. Yum!'],
    ],
    outro: 'Leo says thank you for the yummy food. The end!' },
  { categoryId: 'nature', title: 'Freddie’s Big Walk', hero: ['Freddie the Fox', '🦊'], scene: 'meadow',
    intro: 'Freddie the Fox goes for a walk in the great outdoors.',
    words: [
      ['sun', 'The sun comes up. Good morning!'],
      ['tree', 'Freddie rests under a tall tree.'],
      ['leaf', 'A leaf floats down. Swirl!'],
      ['flower', 'He smells a pretty flower.'],
      ['grass', 'He rolls in the soft green grass.'],
      ['rock', 'He climbs on a big rock.'],
      ['river', 'He drinks from the sparkly river.'],
      ['forest', 'He trots through the deep green forest.'],
      ['mountain', 'He looks up at a tall mountain.'],
      ['moon', 'The moon comes out. Goodnight!', undefined, 'night'],
    ],
    outro: 'Freddie curls up under the stars. The end.' },
  { categoryId: 'weather', title: 'Milo’s Weather Week', hero: ['Milo the Monkey', '🐒'], scene: 'sky',
    intro: 'Milo the Monkey looks at the sky every day.',
    words: [
      ['sunny', 'Monday is sunny and warm.'],
      ['cloudy', 'Tuesday is cloudy and grey.', undefined, 'cloud'],
      ['windy', 'Wednesday is windy. Hold on, Milo!', undefined, 'wind'],
      ['rainy', 'Thursday is rainy. Drip drop!', undefined, 'rain'],
      ['umbrella', 'Milo opens his umbrella.', undefined, 'rain'],
      ['stormy', 'Friday is stormy and loud.', undefined, 'storm'],
      ['lightning', 'Flash! Lightning lights up the sky.', undefined, 'storm'],
      ['rainbow', 'After the rain comes a rainbow.'],
      ['snowy', 'Saturday is snowy and white.', undefined, 'snow'],
      ['snowman', 'Milo builds a snowman. Brr!', undefined, 'snow'],
    ],
    outro: 'What will the weather be tomorrow? The end!' },
  { categoryId: 'occupations', title: 'Clover Meets the Helpers', hero: ['Clover the Cow', '🐄'], scene: 'town',
    intro: 'Clover the Cow visits the town to see the helpers at work.',
    words: [
      ['doctor', 'A doctor listens to your heart.', '🩺'],
      ['nurse', 'A nurse helps at the hospital.', '🏥'],
      ['firefighter', 'A firefighter sprays water on a fire.', '🚒'],
      ['police-officer', 'A police officer keeps the road safe.', '🚓'],
      ['farmer', 'A farmer drives a tractor in the field.', '🚜'],
      ['chef', 'A chef cooks yummy food.', '🍳'],
      ['builder', 'A builder makes a new house.', '🚧'],
      ['pilot', 'A pilot flies the airplane.', '✈️'],
      ['artist', 'An artist paints a picture.', '🎨'],
      ['astronaut', 'An astronaut flies a rocket to space.', '🚀', 'night'],
    ],
    outro: 'Thank you, helpers! The end.' },
  { categoryId: 'sports', title: 'Kanga’s Sports Day', hero: ['Kanga the Kangaroo', '🦘'], scene: 'stadium',
    intro: 'Kanga the Kangaroo hops into the stadium for sports day.',
    words: [
      ['race', 'Ready, steady, go! The race begins.'],
      ['football', 'Kanga kicks the football into the goal.'],
      ['basketball', 'She bounces a basketball. Swish!'],
      ['tennis', 'Pock! She hits the tennis ball.'],
      ['cricket', 'She swings the cricket bat.'],
      ['badminton', 'A badminton shuttle flies over the net.'],
      ['volleyball', 'She jumps to hit the volleyball.'],
      ['golf', 'A golf ball rolls into the hole.'],
      ['medal', 'Kanga wins a shiny gold medal.'],
      ['trophy', 'Her team lifts the big trophy!'],
    ],
    outro: 'Kanga had fun trying everything. The end!' },
  { categoryId: 'emotions', title: 'Chirpy’s Day of Feelings', hero: ['Chirpy the Chick', '🐥'], scene: 'meadow',
    intro: 'Chirpy the Chick has a day full of feelings.',
    words: [
      ['happy', 'Chirpy wakes up happy. Cheep cheep!'],
      ['excited', 'It is park day! Chirpy is so excited.'],
      ['sad', 'Oh no, her ball is lost. She feels sad.', undefined, 'cloud'],
      ['angry', 'A crow takes her worm. She is angry!'],
      ['scared', 'Bang! A loud noise. She feels scared.'],
      ['calm', 'She takes a deep breath and feels calm.'],
      ['surprised', 'A friend finds her ball. She is surprised!'],
      ['proud', 'She learns to flap high. She feels proud.'],
      ['tired', 'After playing all day, she is tired.'],
      ['loved', 'A big cuddle at home. She feels loved.', undefined, 'night'],
    ],
    outro: 'Every feeling is okay. The end!' },
  { categoryId: 'actions', title: 'Frankie Can Do It!', hero: ['Frankie the Frog', '🐸'], scene: 'meadow',
    intro: 'Frankie the Frog shows us all the things he can do.',
    words: [
      ['jump', 'Frankie can jump very high.'],
      ['run', 'He can run across the grass.', '💨'],
      ['kick', 'He can kick a ball. Boing!'],
      ['sing', 'He can sing a happy song.'],
      ['paint', 'He can paint a lily pad.'],
      ['read', 'He can read a story book.'],
      ['plant', 'He can plant a seed.'],
      ['eat', 'He can eat a big lunch.'],
      ['drink', 'He can drink some water.'],
      ['sleep', 'Now he can sleep. Shh!', undefined, 'night'],
    ],
    outro: 'What can you do? The end!' },
  { categoryId: 'opposites', title: 'Ellie in Topsy Town', hero: ['Ellie the Elephant', '🐘'], scene: 'town',
    intro: 'Ellie the Elephant visits topsy town, where everything has an opposite.',
    words: [
      ['big', 'An elephant is big.'],
      ['small', 'A mouse is small.'],
      ['fast', 'A cheetah is fast.'],
      ['slow', 'A tortoise is slow.'],
      ['up', 'A balloon floats up.', '🎈'],
      ['down', 'Rain falls down.', '💧', 'rain'],
      ['hot', 'The fire is hot.'],
      ['cold', 'The ice is cold.'],
      ['day', 'In the day, the sun shines.'],
      ['night', 'At night, the stars come out.', '🌟', 'night'],
    ],
    outro: 'Big and small, day and night. Opposites are fun! The end.' },
  { categoryId: 'everyday', title: 'Pippa’s Mystery Box', hero: ['Pippa the Pig', '🐷'], scene: 'room',
    intro: 'Pippa the Pig finds a mystery in the toy room.',
    words: [
      ['key', 'Pippa finds a little gold key.'],
      ['box', 'The key opens a big box.'],
      ['gift', 'Inside is a gift with a bow!'],
      ['balloon', 'A red balloon floats out.'],
      ['ball', 'A bouncy ball bounces away.'],
      ['kite', 'A kite to fly in the wind.'],
      ['dice', 'Roll the dice. Six!'],
      ['puzzle', 'A puzzle with lots of pieces.'],
      ['bubbles', 'She blows lots of bubbles.'],
      ['teddy-bear', 'Last, a soft teddy bear to hug.'],
    ],
    outro: 'Pippa puts everything back in its place. The end!' },
  { categoryId: 'science', title: 'Otto’s Science Lab', hero: ['Otto the Octopus', '🐙'], scene: 'lab',
    intro: 'Otto the Octopus opens the science lab door.',
    words: [
      ['magnet', 'A magnet pulls the paper clips. Click!'],
      ['battery', 'A battery gives the torch power.'],
      ['bulb', 'Ping! The bulb lights up.'],
      ['microscope', 'A microscope makes tiny things look big.'],
      ['germ', 'Look, a wiggly germ! Wash your hands.'],
      ['compass', 'A compass points the way north.'],
      ['volcano', 'The model volcano fizzes over!'],
      ['telescope', 'A telescope shows the stars.', undefined, 'night'],
      ['planet', 'Saturn is a planet with rings.', undefined, 'night'],
      ['satellite', 'A satellite circles the Earth.', undefined, 'night'],
    ],
    outro: 'Otto writes it all in his lab notebook. The end!' },
]

// ---------------------------------------------------------------- timeline

export type CueKind = 'title' | 'line' | 'word' | 'letter' | 'again'
/** Something said at a moment of the episode. */
export interface Cue { t: number; text: string; kind: CueKind; beat: number }

export interface Beat {
  kind: 'intro' | 'word' | 'outro'
  start: number
  end: number
  /** word beats: when the big word + spelling starts */
  spellAt?: number
  /** word beats: when each letter is said (absolute seconds) */
  letterAt?: number[]
  text: string
  wordId?: string
  pic?: string
  mood?: Mood
}

export interface Episode {
  id: string
  number: number
  categoryId: string
  title: string
  heroName: string
  hero: string
  scene: SceneKind
  intro: string
  outro: string
  words: { id: string; line: string; pic?: string; mood?: Mood }[]
  beats: Beat[]
  cues: Cue[]
  duration: number
}

/** Rough speaking time of a sentence at the app's speech rate (seconds). */
export const speechSeconds = (text: string) => 0.6 + text.trim().split(/\s+/).length * 0.4

export const LETTER_GAP = 0.5
const round = (n: number) => Math.round(n * 100) / 100

/** The letters that are spelled out (spaces and hyphens are skipped). */
export const lettersOf = (word: string) => [...word].filter((c) => /[A-Za-z]/.test(c))

export function buildTimeline(ep: Pick<Episode, 'title' | 'intro' | 'outro' | 'words'>, words: (id: string) => VocabItem | undefined = wordById) {
  const beats: Beat[] = []
  const cues: Cue[] = []
  let t = 0
  // Intro: the title, then the first line, while the hero walks in.
  const introDur = round(2.4 + speechSeconds(ep.intro) + 0.4)
  beats.push({ kind: 'intro', start: 0, end: introDur, text: ep.intro })
  cues.push({ t: 0.3, text: ep.title, kind: 'title', beat: 0 }, { t: 2.4, text: ep.intro, kind: 'line', beat: 0 })
  t = introDur
  ep.words.forEach((w, i) => {
    const item = words(w.id)
    const word = item?.word ?? w.id
    const b = i + 1
    const story = round(Math.max(3.2, speechSeconds(w.line) + 0.4))
    const letters = lettersOf(word)
    const spelled = letters.length > 1
    const spellAt = round(t + story)
    const letterAt = spelled ? letters.map((_, k) => round(spellAt + 1 + k * LETTER_GAP)) : []
    const again = spelled ? round(spellAt + 1 + letters.length * LETTER_GAP + 0.2) : round(spellAt + 1)
    const end = round(again + 1.3)
    beats.push({ kind: 'word', start: t, end, spellAt, letterAt, text: w.line, wordId: w.id, pic: w.pic, mood: w.mood })
    cues.push({ t: round(t + 0.2), text: w.line, kind: 'line', beat: b }, { t: spellAt, text: word, kind: 'word', beat: b })
    letterAt.forEach((lt, k) => cues.push({ t: lt, text: letters[k].toUpperCase(), kind: 'letter', beat: b }))
    cues.push({ t: again, text: spelled ? `${word}!` : `${word} is for ${w.line.split(/ is for /i)[1]?.split(/[.!]/)[0] ?? word}.`, kind: 'again', beat: b })
    t = end
  })
  const outroDur = round(speechSeconds(ep.outro) + 3)
  beats.push({ kind: 'outro', start: t, end: round(t + outroDur), text: ep.outro })
  cues.push({ t: round(t + 0.4), text: ep.outro, kind: 'line', beat: beats.length - 1 })
  return { beats, cues, duration: round(t + outroDur) }
}

export const EPISODES: Episode[] = SCRIPTS.map((s, i) => {
  const base = {
    id: s.categoryId,
    number: i + 1,
    categoryId: s.categoryId,
    title: s.title,
    heroName: s.hero[0],
    hero: s.hero[1],
    scene: s.scene,
    intro: s.intro,
    outro: s.outro,
    words: s.words.map(([slug, line, pic, mood]) => ({ id: `${s.categoryId}-${slug}`, line, pic, mood })),
  }
  return { ...base, ...buildTimeline(base) }
})

const BY_ID = new Map(EPISODES.map((e) => [e.id, e]))
export const episodeById = (id: string) => BY_ID.get(id)
export const episodeForCategory = (catId: string) => EPISODES.find((e) => e.categoryId === catId)
export const nextEpisode = (id: string) => {
  const i = EPISODES.findIndex((e) => e.id === id)
  return i >= 0 && i + 1 < EPISODES.length ? EPISODES[i + 1] : undefined
}
/** Episodes follow the category order. */
export const EPISODE_ORDER_OK = EPISODES.every((e, i) => CATEGORIES[i]?.id === e.categoryId)
export const totalWatchSeconds = () => EPISODES.reduce((n, e) => n + e.duration, 0)
