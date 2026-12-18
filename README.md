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
- 26 categories, 326 words (25 × 12 + 26 letters), including **Science Words** (planet, magnet, microscope, germ, volcano…), 3 levels, lessons of 6 words.
- 24 animation types; custom SVG art for Apple (bites) and Banana (peels); emoji art with per-word animations and effects for every other word.
- **Count and Add (maths):** count the pictures, add two groups, take some away and find which group has more, using the word pictures of any category; numbers grow with age (to 5, 10 or 20) and every answer shows its number word.
- **8 word games**, all built from the word data: Find the Object (lessons + spaced-repetition revision), Listen and Identify, Spell the Word (letter tiles; decoy letters for older children), Picture Quiz, Memory Match (picture ↔ word), Odd One Out (never pairs related categories), Word Sorting (tap or drag into baskets), Shadow Matching. Each one can be played on any category or a random mix: 179 game × word-set combinations, with fresh rounds every time.
- **31 read-aloud storybooks** (406 pages): 6 hand-written stories that mix categories, plus a "word walk" book per category in which an original character (Mia the Mouse, Bo the Bear…) meets every word. “Read to me” reads each page and turns it; vocabulary words are coloured and open the word page; swipe to turn pages.
- **33 sing-along songs**: 9 rhymes plus a word song per category. Every lyric is original. Melodies are public-domain traditional tunes (Twinkle Twinkle, Frère Jacques, London Bridge, Mary Had a Little Lamb, Row Row Row Your Boat) or original, played with Web Audio; the voice is speech synthesis. Modes: sing along, music only, say the words. The picture stage dances to the beat.
- **Tamil names (தமிழ்)**: turn on in Parents → Learning preferences. 240 of 314 words show a Tamil name (`src/data/tamil.ts`); words without one certain, commonly used Tamil name (e.g. Flamingo, Ladybug, Octopus, letters A–Z) stay English only. A 🔊 button speaks it when the device has a Tamil voice.
- **Offline play**: a service worker precaches every built file (`sw-template.js`, filled in at build time by the plugin in `vite.config.ts`), so after one online visit the whole app, games, stories and songs work with no network. Installable as a web app (`public/manifest.webmanifest`).
- Audio service: speech synthesis today, recorded clips later (`audioSrc`), slow mode, replay, waveform.
- Progress in localStorage: stars, streaks, favorites, recent words, Leitner boxes, quiz accuracy, time per day, per-game results, stories read, songs sung, 14 badges.
- Baniantree account (games.baniantreee.com SDK): badges become trophies, stars are the score, progress is saved to the cloud when played inside the games site.
- Explore with search by word, category and first letter; Favorites; My Learning; Parent area (math gate, multiple child profiles, preferences, daily limit, stats, tricky words, reset).

## Not built yet

Recorded native-speaker audio, recorded video, Tamil sentences, more languages, avatar accessories and unlockable backgrounds, code splitting, Three.js/Lottie assets.

## Checks

```bash
npm test                     # data + game-logic checks (Tamil keys, stories, songs, every game on every word set)
npm run build && npx vite preview --port 4317 &
node tools/smoke.mjs         # headless Chrome: plays every game, a story, a song, Tamil mode, then reloads offline
```

## Structure

```
src/
  types.ts                 VocabItem, Category, Lesson
  data/                    categories, compact word rows → vocabulary, lessons, badges, games, stories, songs, tamil, repository
  services/                audio (pronunciation, Tamil voice), sfx + music (Web Audio), progress (model, storage, spaced repetition), baniantree (account SDK)
  state/ProgressProvider   React context: all progress actions + badge awards
  animations/              animation configs per AnimType (idle + action)
  art/                     custom animated SVG assets
  components/              AnimatedObject, cards, buttons, nav, celebration
  games/                   game logic (pure: findLogic, wordGames) + game screens (kit, ChoiceGame, Spell, Memory, Sort)
  screens/                 Home, Explore, CategoryGallery, WordDetail, Games, Stories, Songs, MyLearning, Favorites, Parent
```

To add a word, append a row to `src/data/words.ts`. To add recorded audio, set `audioSrc` on the item; the service plays it first and falls back to speech.
