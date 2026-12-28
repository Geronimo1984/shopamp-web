import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import preact from '@preact/preset-vite'
import { defineConfig, type Plugin } from 'vite'

/** Собирает sw.js со списком всех файлов: приложение открывается без интернета, новая версия заменяет старую */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    closeBundle() {
      const dir = 'dist'
      const files = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter(f => f.isFile() && f.name !== 'sw.js' && f.name !== '.DS_Store')
        .map(f => join(f.parentPath, f.name).slice(dir.length + 1)).sort()
      const hash = createHash('sha256')
      files.forEach(f => hash.update(f).update(readFileSync(join(dir, f))))
      const cache = `shopamp-${hash.digest('hex').slice(0, 12)}`
      writeFileSync(join(dir, 'sw.js'), `const CACHE = '${cache}'
const FILES = ${JSON.stringify(['./', ...files])}
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))))
self.addEventListener('message', e => { if (e.data === 'activate') self.skipWaiting() })
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('shopamp-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true, ignoreVary: true })).then(hit => hit || fetch(e.request)))
})
`)
    },
  }
}

export default defineConfig({ base: './', plugins: [preact(), offline()] })
