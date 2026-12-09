// Copy the site's static assets from the repo root into web/public so Vite
// serves and builds them. The root stays the single source of truth for data/.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..')
const pub = resolve(here, '..', 'public')

const entries = [
  'data',
  'themes',
  'icons',
  'favicon.png',
  'darkmode-icon.png',
  'lightmode-icon.png',
  'welcome.html',
  'policies.html',
  'js/auth.js',
  'manifest.json',
  'robots.txt',
  'sitemap.xml',
]

mkdirSync(pub, { recursive: true })
for (const name of entries) {
  const from = join(root, name)
  if (!existsSync(from)) continue
  const to = join(pub, name)
  rmSync(to, { recursive: true, force: true })
  mkdirSync(dirname(to), { recursive: true })
  cpSync(from, to, { recursive: true })
}
console.log('sync-static: copied', entries.filter((n) => existsSync(join(root, n))).join(', '))
