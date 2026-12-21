// Counts the distinct activities in the app: node tools/activities.mjs (npm run activities).
// One activity = a word game on one word set, a Find the Object lesson, a storybook or a song.
// Fails (exit 1) when the total is not above 1,000.
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { countActivities } = await server.ssrLoadModule('/src/games/activities.ts')
  const a = countActivities()
  console.log('Word games (game × word set):')
  for (const g of a.byGame) {
    const kinds = Object.entries(g.kinds).map(([k, n]) => `${n} ${k}`).join(', ')
    console.log(`  ${g.name.padEnd(36)} ${String(g.sets).padStart(4)}  (${kinds})`)
  }
  console.log(`  ${'subtotal'.padEnd(36)} ${String(a.wordGames).padStart(4)}`)
  console.log(`Find the Object lessons + revision     ${String(a.findLessons).padStart(4)}`)
  console.log(`Storybooks                             ${String(a.stories).padStart(4)}`)
  console.log(`Sing-along songs                       ${String(a.songs).padStart(4)}`)
  console.log(`TOTAL distinct activities              ${String(a.total).padStart(4)}`)
  if (a.total <= 1000) { console.error(`FAIL: ${a.total} activities, need more than 1,000`); process.exitCode = 1 }
} finally {
  await server.close()
}
