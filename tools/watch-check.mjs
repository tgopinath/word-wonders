// Watch episode checks, run by tools/check.mjs (npm test): episode data against the word data, and the player state machine.
export async function checkWatch(load, ok) {
  const { EPISODES, buildTimeline, lettersOf, episodeById, nextEpisode } = await load('/src/data/episodes.ts')
  const { VOCABULARY, wordById } = await load('/src/data/vocabulary.ts')
  const { CATEGORIES } = await load('/src/data/categories.ts')
  const P = await load('/src/watch/player.ts')

  // ---- data: one episode per category, 8–12 real words from that category, 60–120 s each
  ok(EPISODES.length >= 25, `at least 25 episodes (got ${EPISODES.length})`)
  for (const c of CATEGORIES) ok(EPISODES.filter((e) => e.categoryId === c.id).length === 1, `category ${c.id} has exactly one episode`)
  ok(new Set(EPISODES.map((e) => e.id)).size === EPISODES.length, 'episode ids are unique')
  // People are never pictured: no person, hand or human body-part emoji in heroes or pictures.
  const PERSON = [[0x1f466, 0x1f478], [0x1f47c, 0x1f47c], [0x1f481, 0x1f487], [0x1f574, 0x1f575], [0x1f57a, 0x1f57a], [0x1f3c2, 0x1f3c4], [0x1f3c7, 0x1f3c7], [0x1f3ca, 0x1f3cc], [0x1f6a3, 0x1f6a3], [0x1f6b4, 0x1f6b6],
    [0x1f9cd, 0x1f9df], [0x1f926, 0x1f926], [0x1f930, 0x1f93e], [0x1f645, 0x1f647], [0x1f64b, 0x1f64f], [0x1f440, 0x1f450], [0x270a, 0x270d],
    [0x1f590, 0x1f596], [0x1f918, 0x1f91f], [0x1f932, 0x1f932], [0x1f9b5, 0x1f9b6], [0x1f4aa, 0x1f4aa], [0x1f5e3, 0x1f5e3], [0x1f464, 0x1f465], [0x1fac3, 0x1fac5], [0x1faf0, 0x1faf8]]
  const isPerson = (s) => [...s].some((ch) => { const cp = ch.codePointAt(0); return PERSON.some(([a, b]) => cp >= a && cp <= b) })
  let total = 0
  for (const e of EPISODES) {
    total += e.duration
    ok(e.words.length >= 8 && e.words.length <= 12, `${e.id}: 8–12 words (got ${e.words.length})`)
    ok(new Set(e.words.map((w) => w.id)).size === e.words.length, `${e.id}: no word twice`)
    ok(e.duration >= 60 && e.duration <= 120, `${e.id}: 60–120 seconds (got ${e.duration})`)
    ok(!isPerson(e.hero), `${e.id}: the hero ${e.hero} is an animal, not a person`)
    for (const w of e.words) {
      const item = wordById(w.id)
      ok(!!item, `${e.id}: word ${w.id} exists in the word data`)
      if (!item) continue
      ok(item.categoryId === e.categoryId, `${e.id}: ${w.id} is a ${e.categoryId} word`)
      ok(w.line.toLowerCase().includes(item.word.toLowerCase()), `${e.id}: the story line says “${item.word}”: ${w.line}`)
      const pic = w.pic ?? item.emoji ?? ''
      ok(pic.startsWith('bear:') || !isPerson(pic), `${e.id}: ${w.id} picture ${pic} shows no people`)
      // spelling cues match the word's letters, in order
      const b = e.beats.find((x) => x.wordId === w.id)
      const letters = lettersOf(item.word)
      const cues = e.cues.filter((c) => c.beat === e.beats.indexOf(b) && c.kind === 'letter').map((c) => c.text)
      ok(letters.length < 2 || cues.join('') === letters.join('').toUpperCase(), `${e.id}: ${item.word} is spelled ${cues.join('-')}`)
    }
    // timeline: beats are back to back from 0 to the end; cues are in time order inside the episode
    ok(e.beats[0].start === 0 && e.beats.every((b, i) => i === 0 || Math.abs(b.start - e.beats[i - 1].end) < 1e-9) && e.beats.at(-1).end === e.duration, `${e.id}: beats cover the whole episode`)
    ok(e.cues.every((c, i) => i === 0 || c.t > e.cues[i - 1].t) && e.cues.every((c) => c.t >= 0 && c.t < e.duration), `${e.id}: cues in order inside the episode`)
    ok(e.beats.filter((b) => b.kind === 'word').every((b) => b.start < b.spellAt && b.spellAt < b.end), `${e.id}: every word is narrated, then spelled`)
  }
  ok(VOCABULARY.length > 0, 'word data loaded')
  ok(episodeById('fruits')?.categoryId === 'fruits' && nextEpisode('fruits')?.id === EPISODES[1].id && !nextEpisode(EPISODES.at(-1).id), 'episode lookup and next episode')
  // buildTimeline also works for a made-up script, with a fake word list
  const tl = buildTimeline({ title: 'T', intro: 'Hi there.', outro: 'Bye.', words: [{ id: 'x', line: 'A cat.' }] }, () => ({ word: 'Cat' }))
  ok(tl.cues.filter((c) => c.kind === 'letter').map((c) => c.text).join('') === 'CAT' && tl.duration > 0, 'buildTimeline spells a word letter by letter')
  console.log(`Watch: ${EPISODES.length} episodes, ${Math.round(total)} s (${(total / 60).toFixed(1)} min), ${EPISODES.reduce((n, e) => n + e.words.length, 0)} word appearances`)

  // ---- player state machine
  const R = P.playerReducer
  const run = (s, ...evs) => evs.reduce(R, s)
  let s = P.initialPlayer(100, true, true)
  ok(s.status === 'ready' && s.t === 0, 'player starts ready at 0')
  s = run(s, { type: 'tick', dt: 1 })
  ok(s.t === 0, 'the clock does not move before play')
  s = run(s, { type: 'play' }, { type: 'tick', dt: 2 }, { type: 'tick', dt: 0.5 })
  ok(s.status === 'playing' && s.t === 2.5, 'play then ticks advance the clock')
  s = run(s, { type: 'toggle' }, { type: 'tick', dt: 3 })
  ok(s.status === 'paused' && s.t === 2.5, 'toggle pauses; paused clock stays still')
  s = run(s, { type: 'toggle' })
  ok(s.status === 'playing', 'toggle plays again')
  s = run(s, { type: 'seek', t: 50 })
  ok(s.status === 'playing' && s.t === 50, 'seek while playing keeps playing at the new time')
  s = run(s, { type: 'seek', t: -5 })
  ok(s.t === 0, 'seek is clamped at 0')
  s = run(s, { type: 'seek', t: 500 })
  ok(s.t < 100 && s.status === 'playing', 'seek past the end stays just before the end')
  s = run(s, { type: 'tick', dt: 1 })
  ok(s.status === 'ended' && s.t === 100 && s.countdown === P.AUTOPLAY_DELAY, 'reaching the end: ended, autoplay countdown starts')
  ok(!P.shouldAdvance(s), 'no advance before the countdown runs out')
  s = run(s, { type: 'tick', dt: P.AUTOPLAY_DELAY - 1 })
  ok(Math.abs(s.countdown - 1) < 1e-9 && !P.shouldAdvance(s), 'countdown ticks down')
  s = run(s, { type: 'tick', dt: 2 })
  ok(s.countdown === 0 && P.shouldAdvance(s), 'countdown done: advance to the next episode')
  s = run(P.initialPlayer(100, true, true), { type: 'play' }, { type: 'tick', dt: 200 }, { type: 'cancelNext' })
  ok(s.status === 'ended' && s.countdown === null && !P.shouldAdvance(s), 'cancel stops autoplay')
  s = run(s, { type: 'play' })
  ok(s.status === 'playing' && s.t === 0, 'play after the end starts again from 0')
  s = run(P.initialPlayer(100, true, false), { type: 'play' }, { type: 'tick', dt: 200 })
  ok(s.status === 'ended' && s.countdown === null, 'autoplay off: no countdown')
  s = run(P.initialPlayer(100, false, true), { type: 'play' }, { type: 'tick', dt: 200 })
  ok(s.status === 'ended' && s.countdown === null, 'last episode: no countdown')
  s = run(P.initialPlayer(100, true, true), { type: 'play' }, { type: 'tick', dt: 200 }, { type: 'autoplay', on: false })
  ok(s.countdown === null, 'turning autoplay off cancels the countdown')
  s = run(P.initialPlayer(100, true), { type: 'play' }, { type: 'tick', dt: 40 }, { type: 'replay' })
  ok(s.status === 'playing' && s.t === 0, 'replay restarts from 0 and plays')
  s = run(P.initialPlayer(100, true), { type: 'play' }, { type: 'tick', dt: 200 }, { type: 'seek', t: 30 })
  ok(s.status === 'paused' && s.t === 30 && s.countdown === null, 'seeking from the end screen pauses there')
  s = run(P.initialPlayer(100, true), { type: 'play' }, { type: 'limit' }, { type: 'play' }, { type: 'tick', dt: 5 }, { type: 'seek', t: 20 }, { type: 'replay' })
  ok(s.status === 'limit' && s.t === 0, 'time limit: play, seek and replay do nothing')
  s = run(s, { type: 'load', duration: 80, hasNext: false })
  ok(s.status === 'ready' && s.duration === 80 && s.autoplay === true, 'load resets for a new episode and keeps the autoplay choice')
  s = run(s, { type: 'load', duration: 90, hasNext: true, autostart: true })
  ok(s.status === 'playing' && s.t === 0, 'load with autostart plays the next episode at once')
  s = run(P.initialPlayer(100, true), { type: 'pause' })
  ok(s.status === 'ready', 'pause does nothing before play')
  s = run(P.initialPlayer(100, true), { type: 'play' }, { type: 'tick', dt: -3 }, { type: 'tick', dt: 0 })
  ok(s.t === 0, 'zero or negative ticks are ignored')

  // ---- frames and cues
  const ep = EPISODES[0]
  ok(P.frameAt(ep, 0).phase === 'intro' && P.frameAt(ep, ep.duration).phase === 'outro', 'frames: intro at 0, outro at the end')
  const wb = ep.beats[1]
  const f1 = P.frameAt(ep, wb.start + 0.1)
  ok(f1.phase === 'story' && f1.lettersShown === 0 && f1.beat.wordId === ep.words[0].id, 'frame: story part of the first word')
  const f2 = P.frameAt(ep, wb.letterAt[1] + 0.01)
  ok(f2.phase === 'spell' && f2.lettersShown === 2 && !f2.spelled, 'frame: two letters shown after the second letter is said')
  const f3 = P.frameAt(ep, wb.end - 0.01)
  ok(f3.spelled && f3.lettersShown === wb.letterAt.length, 'frame: word fully spelled by the end of its beat')
  const passed = P.cuesBetween(ep.cues, -1, wb.start + 0.25)
  ok(passed.length === 3 && passed[0].kind === 'title' && passed[2].kind === 'line', 'cuesBetween: title, intro, first story line')
  ok(P.cuesBetween(ep.cues, 5, 5).length === 0, 'cuesBetween: nothing when the clock has not moved')
  ok(P.cueAt(ep.cues, wb.spellAt + 0.01)?.kind === 'word', 'cueAt: the word cue right after spelling starts')
  ok(P.formatTime(0) === '0:00' && P.formatTime(65.9) === '1:05' && P.formatTime(120) === '2:00', 'formatTime')
}
