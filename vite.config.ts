import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'

/** Writes dist/sw.js with every built file precached, so the whole app works offline after one visit. */
function offlineServiceWorker(): Plugin {
  let outDir = 'dist'
  return {
    name: 'offline-service-worker',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir },
    closeBundle() {
      const files: string[] = []
      const walk = (dir: string) => {
        for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
          const p = path.join(dir, f.name)
          if (f.isDirectory()) walk(p)
          else if (f.name !== 'sw.js' && !f.name.endsWith('.map')) files.push(path.relative(outDir, p).split(path.sep).join('/'))
        }
      }
      walk(outDir)
      files.sort()
      const hash = createHash('sha256')
      for (const f of files) hash.update(f).update(fs.readFileSync(path.join(outDir, f)))
      const list = ['./', ...files.map((f) => `./${f}`)]
      const src = fs.readFileSync(path.resolve(import.meta.dirname, 'sw-template.js'), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__PRECACHE__', JSON.stringify(list, null, 2))
      fs.writeFileSync(path.join(outDir, 'sw.js'), src)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineServiceWorker()],
})
