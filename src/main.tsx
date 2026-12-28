import { render } from 'preact'
import { App } from './app'
import { demoStore } from './demo'
import { ShopStore } from './store'
import './style.css'

function localStore(): Storage | undefined {
  try { return window.localStorage } catch { return undefined }
}

const demo = new URLSearchParams(location.search).has('demo')
const store = demo ? demoStore() : new ShopStore(localStore())
render(<App store={store} />, document.getElementById('app')!)

if (!demo) {
  store.becameActive()
  document.addEventListener('visibilitychange', () => { if (!document.hidden) store.becameActive() })
  addEventListener('storage', e => { if (e.key === 'shopamp.state') store.reload() })
  // просим браузер не стирать список при нехватке места
  void navigator.storage?.persist?.()
}

// видимая часть экрана без клавиатуры — по ней встают окна
const viewport = window.visualViewport
function fitViewport() {
  const style = document.documentElement.style
  const height = viewport?.height ?? innerHeight
  style.setProperty('--k', String(Math.min(document.documentElement.clientWidth, 480) / 1200))
  style.setProperty('--vv-height', `${height}px`)
  style.setProperty('--vv-top', `${viewport?.offsetTop ?? 0}px`)
  style.setProperty('--keyboard', `${Math.max(innerHeight - height - (viewport?.offsetTop ?? 0), 0)}px`)
}
viewport?.addEventListener('resize', fitViewport)
viewport?.addEventListener('scroll', fitViewport)
addEventListener('resize', fitViewport)
fitViewport()

// без этого Safari на iPhone не показывает нажатие (:active)
document.addEventListener('touchstart', () => {}, { passive: true })

/** Новая версия включается, только когда страница уже загружена целиком: иначе старые файлы
    исчезнут посреди загрузки и экран останется пустым. Видна она со следующего открытия */
async function keepOffline() {
  const registration = await navigator.serviceWorker.register('./sw.js')
  const activate = () => registration.waiting?.postMessage('activate')
  const watch = () => registration.installing?.addEventListener('statechange', activate)
  activate()
  watch()
  registration.addEventListener('updatefound', watch)
}
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => void keepOffline().catch(e => console.warn('Без интернета работать не будет:', e)))
}
