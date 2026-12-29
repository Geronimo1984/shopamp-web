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
// Файлы сохраняются по одному: если закрыть страницу посреди загрузки, в следующий раз докачается остальное
async function save(cache, file) {
  if (await cache.match(file, { ignoreVary: true })) return
  for (let attempt = 1; ; attempt++) {
    try {
      const answer = await fetch(new Request(file, { cache: 'no-cache' }))
      if (!answer.ok) throw new Error(file + ': ' + answer.status)
      return await cache.put(file, answer)
    } catch (e) { if (attempt === 3) throw e }
  }
}
async function saveAll() {
  const cache = await caches.open(CACHE)
  const queue = [...FILES].sort((a, b) => a.startsWith('food/') - b.startsWith('food/'))
  const worker = async () => { while (queue.length) await save(cache, queue.shift()) }
  await Promise.all(Array.from({ length: 6 }, worker))
}
self.addEventListener('install', e => e.waitUntil(saveAll()))
self.addEventListener('message', e => { if (e.data === 'activate') self.skipWaiting() })
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('shopamp-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(e.request.mode === 'navigate' ? page(e.request) : saved(e.request).then(hit => hit || fetch(e.request)))
})
const saved = request => caches.open(CACHE).then(c => c.match(request, { ignoreSearch: true, ignoreVary: true }))
// Сама страница — сначала из сети, чтобы по ссылке сразу открывалась новая версия; нет ответа за 2 секунды — сохранённая
async function page(request) {
  const fresh = fetch(request, { cache: 'no-cache' })
  const late = new Promise((_, reject) => setTimeout(reject, 2000))
  const answer = await Promise.race([fresh, late]).catch(() => undefined)
  return answer?.ok ? answer : await saved(request) ?? fresh
}
`)
    },
  }
}

/** Картинки оформления каждого скина: их загружает src/ui/ready.ts до открытия скина */
const SKIN_FILES = Object.fromEntries(['mac', 'pixel', 'sims', 'winamp'].map(skin =>
  [skin, readdirSync(join(import.meta.dirname, 'public', skin)).filter(f => f.endsWith('.webp')).map(f => `${skin}/${f}`)]))

export default defineConfig({ base: './', plugins: [preact(), offline()], define: { __SKIN_FILES__: JSON.stringify(SKIN_FILES) } })
