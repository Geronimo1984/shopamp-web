import { render } from 'preact'
import { App } from './app'
import { demoStore } from './demo'
import { skinById } from './skins/list'
import { ShopStore } from './store'
import { prepareSkin } from './ui/ready'
import './style.css'
import './ui/shelf.css'
import './skins/mac.css'
import './skins/aero.css'
import './skins/sims.css'
import './skins/pixel.css'
import './winamp/winamp.css'

function localStore(): Storage | undefined {
  try { return window.localStorage } catch { return undefined }
}

const query = new URLSearchParams(location.search), demo = query.has('demo')
const store = demo ? demoStore() : new ShopStore(localStore())
if (demo) store.setSkin(skinById(query.get('skin') ?? 'winamp').id)
// фон сразу цвета скина, сам скин — когда загружены его картинки
document.documentElement.style.background = document.body.style.background = skinById(store.skin).bar
void prepareSkin(store, store.skin).catch(e => console.warn('Скин открыт без подготовки:', e)).then(() => {
  document.documentElement.style.background = document.body.style.background = ''
  render(<App store={store} />, document.getElementById('app')!)
})

if (!demo) {
  store.becameActive()
  document.addEventListener('visibilitychange', () => { if (!document.hidden) store.becameActive() })
  addEventListener('storage', e => { if (e.key === 'shopamp.state') store.reload() })
  // просим браузер не стирать список при нехватке места
  void navigator.storage?.persist?.()
}

// Приложение с экрана «Домой» на iPhone: окно ниже экрана на строку состояния, а всё за его границей iOS срезает.
// Старая иконка (black-translucent): окно под часами, полоса пропадает снизу. Новая: окно от часов до низа экрана
const iosApp = (navigator as { standalone?: boolean }).standalone === true
function topInset() {
  const probe = document.createElement('i')
  probe.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top,0px)'
  document.body.append(probe)
  const height = probe.offsetHeight
  probe.remove()
  return height
}

// видимая часть экрана без клавиатуры — по ней встают окна
const viewport = window.visualViewport
function fitViewport() {
  const style = document.documentElement.style
  const full = innerHeight, visible = viewport?.height ?? full, missing = screen.height - full
  const keyboard = full - visible > 80
  const under = iosApp && topInset() > 0
  document.documentElement.classList.toggle('under-clock', under)
  document.documentElement.classList.toggle('short-window', under && innerWidth === screen.width && missing > 20 && missing < 70)
  style.setProperty('--k', String(Math.min(document.documentElement.clientWidth, 480) / 1200))
  style.setProperty('--screen-height', `${full}px`)
  style.setProperty('--vv-height', `${keyboard ? visible : full}px`)
  style.setProperty('--vv-top', `${keyboard ? viewport?.offsetTop ?? 0 : 0}px`)
  style.setProperty('--keyboard', `${keyboard ? Math.max(full - visible - (viewport?.offsetTop ?? 0), 0) : 0}px`)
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
