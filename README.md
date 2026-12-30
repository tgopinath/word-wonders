# Word Wonders — English Vocabulary Builder

An animated vocabulary app for children aged 3–10. React + TypeScript + Vite + Tailwind CSS v4 + Framer Motion.

Live: https://word-wonders.vercel.app (Vercel, deploys on push to `main`).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## What works today

- **First learning journey, end to end:** Home → Fruits → Apple → tap the animated apple → pronunciation → word, meaning, example sentence, picture story → Listen & repeat → Quick check → Find the Object game → Results → stars, lesson bonus, badges.
- 26 categories, **500 words** (12 to 41 per category + 26 letters), including **Science Words** (planet, magnet, microscope, compass, electricity…), 3 levels, 80 lessons of 6 words (a leftover of 4–5 words is its own lesson; 1–3 join the last one). The 174 newer words live in `src/data/moreWords.ts`, appended after each category's first 12 so the first lessons keep their words; every one uses an emoji that already has a realistic image in `public/bt-emoji/` (checked by `npm test`). Some abstract words share a picture with a thing (Cry and Sad 😢, Cook and Pan 🍳); games never show two options with the same picture.
- 24 animation types; custom SVG art for Apple (bites) and Banana (peels); emoji art with per-word animations and effects for every other word.
- **Count and Add (maths):** count the pictures, add two groups, take some away and find which group has more, using the word pictures of any category; numbers grow with age (to 5, 10 or 20) and every answer shows its number word.
- **8 word games**, all built from the word data: Find the Object (lessons + spaced-repetition revision), Listen and Identify, Spell the Word (letter tiles; decoy letters for older children), Picture Quiz, Memory Match (picture ↔ word), Odd One Out (never pairs related categories), Word Sorting (tap or drag into baskets), Shadow Matching. Each one can be played on a **word set**: a random mix, any category, a **big group** of related categories (Living things, All the food, Home and school, Outdoors and weather, Doing and feeling words, Shapes colours and numbers, People and the body), one lesson of a category ("Fruits · Part 2"), a whole level (Starter / Explorer / Champion words) or, for the English listening, picture, shadow, spelling and memory games, the words that start with one letter. Fresh rounds every time.
- **Ways to play** (12 more activities on the same engines, picked with the *Ways to play* buttons at the top of a game's word picker; the game cards and photos are unchanged): *Read and Find* (read the word, tap its picture), *First Letter* (which letter does the picture's name start with?), *Shadow Names* (name the shadow), *Odd Word Out* (odd one out with written words), *Missing Letter* (one letter of the word is hidden), *Big Memory* (8 pairs), *Just Count*, *Adding*, *Taking Away*, *Which Has More?*, and in Spanish *Lee* (read a Spanish word) and *Sombras* (name the shadow in Spanish).
- **2,708 distinct activities** (at least 2,500): 2,535 game × word-set pairs over 23 games and ways to play, 81 Find the Object lessons (+ revision), 32 storybooks, 34 songs and 26 Watch episodes. `npm run activities` counts them from the live data (`src/games/activities.ts`) and prints a per-game breakdown; it fails if the total is below 2,500. `node tools/every-activity.mjs` opens every one of them in headless Chrome.
- **31 read-aloud storybooks** (406 pages): 6 hand-written stories that mix categories, plus a "word walk" book per category in which an original character (Mia the Mouse, Bo the Bear…) meets every word. “Read to me” reads each page and turns it; vocabulary words are coloured and open the word page; swipe to turn pages.
- **33 sing-along songs**: 9 rhymes plus a word song per category. Every lyric is original. Melodies are public-domain traditional tunes (Twinkle Twinkle, Frère Jacques, London Bridge, Mary Had a Little Lamb, Row Row Row Your Boat) or original, played with Web Audio; the voice is speech synthesis. Modes: sing along, music only, say the words. The picture stage dances to the beat.
- **Watch: 26 cartoon episodes** (`src/data/episodes.ts`, `src/watch/`, `src/screens/Watch.tsx`; Games → Read, sing and watch, or `#/watch`), one per category, 69–115 s each (about 44 minutes in all). An animal hero (Mia the Mouse, Pip the Penguin, Bo the Bear… never people) meets 9–10 of the category's words in a tiny story: each word is narrated in a story line with its picture moving in, then shown big and spelled letter by letter as the voice says each letter, then said again. Drawn in the app (SVG scenes: meadow, market, jungle, lake, under the sea, rooms, town, stadium, lab; weather and night moods) with the word art (bt-emoji pictures, the custom apple and banana, an SVG bear for Body Parts), so there are no video files and it works offline. Narration is the app's speech-synthesis voice; the clock waits for the voice so lines are never cut off. The player has play/pause, a scrub bar with word marks, replay, captions on/off, autoplay of the next episode (6 s countdown, stays in full screen), full screen (Fullscreen API, or a full-window player on iPhone), keyboard keys (space, ←/→, C, F), and pauses in the background. Each word chip jumps to that word or opens its word card. Watched episodes are marked (+3 stars the first time). Parents → *Daily watching limit* (off, 5–60 minutes), autoplay and captions switches. With reduced motion, scenes are still and only the words and pictures change. The player is a pure state machine (`src/watch/player.ts`), tested in `tools/watch-check.mjs`.
- **Second language: Tamil or Spanish.** Parents → Learning preferences → *Second language* (Off / தமிழ் / Español); once on, the same switch also sits under the word on every word page. Saved as `settings.secondLanguage` (older saves with only `settings.tamil` still read as Tamil).
  - **Tamil names (தமிழ்)**: 240 of 500 words show a Tamil name (`src/data/tamil.ts`); words without one certain, commonly used Tamil name (e.g. Flamingo, Ladybug, Octopus, letters A–Z) stay English only. A 🔊 button speaks it when the device has a Tamil voice.
  - **Spanish names (Español)**: all 500 words (`src/data/spanish.ts`), Castilian Spanish (la patata, el coche, el zumo), nouns with their article (el / la / los / las) so gender is learnt with the word, colours and feelings in the masculine form, actions as infinitives, letters A–Z by their Spanish names (a, be, ce… uve doble, equis, ye, zeta). 🔊 speaks it with a Spanish speech-synthesis voice (es-ES first, then es-MX / es-US / any es) when the device has one.
- **Spanish practice games** (Games → Spanish practice · Español), reusing the existing engines with the Spanish names: *Escucha* (hear and read a Spanish word, tap its picture), *Dibujos* (pick the Spanish name for a picture), *Parejas* (memory: match each picture with its Spanish name), *Lee* (read a Spanish word, tap its picture) and *Sombras* (name a shadow in Spanish). Playable on the mix, every category, big group, lesson and level (106–112 word sets each). Without a Spanish voice the word is shown in writing and the 🔊 buttons are hidden.
- **Offline play**: a service worker precaches every built file (`sw-template.js`, filled in at build time by the plugin in `vite.config.ts`), so after one online visit the whole app, games, stories and songs work with no network. Installable as a web app (`public/manifest.webmanifest`).
- Audio service: speech synthesis today, recorded clips later (`audioSrc`), slow mode, replay, waveform.
- Progress in localStorage: stars, streaks, favorites, recent words, Leitner boxes, quiz accuracy, time per day, per-game results, stories read, songs sung, 14 badges.
- Baniantree account (games.baniantreee.com SDK): badges become trophies, stars are the score, progress is saved to the cloud when played inside the games site.
- Explore with search by word, category and first letter; Favorites; My Learning; Parent area (math gate, multiple child profiles, preferences, daily limit, stats, tricky words, reset).

## Not built yet

Recorded native-speaker audio, filmed video (the Watch cartoons are drawn in the app), Tamil and Spanish sentences, Hindi, avatar accessories and unlockable backgrounds, code splitting, Three.js/Lottie assets.

## Checks

```bash
npm test                     # data + game-logic checks (500+ words, pictures in bt-emoji, Tamil + Spanish names, lessons, stories, songs, Watch episodes + player state machine, every game on every word set, activities ≥ 2,500)
npm run activities           # count the distinct activities, per game and word-set kind
npm run build && npx vite preview --port 4317 &
node tools/smoke.mjs         # headless Chrome: plays every game (incl. Spanish, lesson and letter sets, and the new ways to play), a story, a song, a Watch episode, Tamil and Spanish mode, then reloads offline
node tools/every-activity.mjs # headless Chrome: opens all 2,708 activities on a 360px phone (every 8th also on a 768px tablet), starts each game, fails on errors or sideways overflow
```

## Structure

```
src/
  types.ts                 VocabItem, Category, Lesson
  data/                    categories, compact word rows → vocabulary, lessons, badges, games, stories, songs, tamil, spanish, repository
  services/                audio (pronunciation, Tamil and Spanish voices), sfx + music (Web Audio), progress (model, storage, spaced repetition), baniantree (account SDK)
  state/ProgressProvider   React context: all progress actions + badge awards
  animations/              animation configs per AnimType (idle + action)
  art/                     custom animated SVG assets
  components/              AnimatedObject, cards, buttons, nav, celebration
  games/                   game logic (pure: findLogic, wordGames with word sets, activities count) + game screens (kit, ChoiceGame, Spell, Memory, Sort)
  watch/                   Watch episodes: player state machine, Stage (draws a frame at time t), Scenery (SVG backgrounds), BearArt
  screens/                 Home, Explore, CategoryGallery, WordDetail, Games, Stories, Songs, Watch, MyLearning, Favorites, Parent
```

To add a word, append a row to `src/data/moreWords.ts` (with its Spanish name in `src/data/spanish.ts`; pick an emoji that has a `.ttf` in `public/bt-emoji/`). To add recorded audio, set `audioSrc` on the item; the service plays it first and falls back to speech.
