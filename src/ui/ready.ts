// Скин показывается сразу готовым: его картинки, шрифты и значки списка загружаются до того, как он откроется
import type { SkinID } from '../data'
import { guessIcon } from '../logic'
import type { ShopStore } from '../store'
import { FOOD_SKINS, hasFood, ownFood } from './food'
import { oneBit } from './onebit'

/** Файлы оформления по скинам, список собирает vite.config.ts */
declare const __SKIN_FILES__: Record<string, string[]>

const FONTS: Partial<Record<SkinID, string[]>> = { pixel: ['16px Monocraft', 'bold 16px Monocraft', '16px "Press Start 2P"'] }
const LATER = /done|mac\/store|winamp\/store|bag|crane_cut|luna_shop/   // магазин и финал: нужны не сразу
const WAIT = 3000                                             // при плохой связи дольше не держим

/** Адрес значка еды в скине */
export function foodUrl(store: ShopStore, skin: SkinID, name: string, asset?: string): string {
  const own = FOOD_SKINS.includes(skin), exact = own ? ownFood(name, skin) : undefined
  let chosen = asset ?? ((!store.hasOwnIcon(name) && exact) || store.icon(name))
  if (!hasFood(chosen, skin)) chosen = exact ?? guessIcon(name)
  return `./${own ? `${skin}/` : ''}food/${chosen}.webp`
}

// MARK: Точечные картинки Mac

export const pixelated = new Map<string, string>()
export const macDots = (size: number) => size > 44 ? 52 : 34
export const dotKey = (url: string, dots: number, color: boolean) => dots ? `${dots} ${color} ${url}` : url

/** Картинка из крупных точек: чёрно-белая, в магазине — подкрашенная */
export function pixelate(img: HTMLImageElement, url: string, dots: number, color: boolean): string {
  const key = dotKey(url, dots, color), ready = pixelated.get(key)
  if (ready) return ready
  const c = document.createElement('canvas')
  c.width = c.height = dots
  const g = c.getContext('2d')!
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, 0, 0, dots, dots)
  oneBit(g, dots, dots, color)
  pixelated.set(key, c.toDataURL())
  return pixelated.get(key)!
}

// MARK: Загрузка

const loaded = new Map<string, HTMLImageElement>(), loading = new Map<string, Promise<void>>()   // ссылки держат картинки в памяти
export const isLoaded = (url: string) => loaded.has(url)

/** Дождаться, но не дольше ms */
const soon = (job: Promise<unknown>, ms: number) => Promise.race([job, new Promise(done => setTimeout(done, ms))]).then(() => {})

function load(url: string): Promise<void> {
  let job = loading.get(url)
  if (!job) {
    const img = new Image()
    job = new Promise<void>((done, fail) => { img.onload = () => done(); img.onerror = () => fail() })
      .then(() => { loaded.set(url, img); return soon(img.decode(), 200) })   // decode() не отвечает, пока страница не рисуется
      .catch(() => void loading.delete(url))                                  // не вышло — попробуем в другой раз
    img.src = url
    loading.set(url, job)
  }
  return job
}

/** Загрузить всё, что видно при открытии скина; магазин догружается следом */
export async function prepareSkin(store: ShopStore, skin: SkinID): Promise<void> {
  const files = [...__SKIN_FILES__[skin] ?? [], ...skin === 'winamp' ? ['kitty.webp'] : []].map(f => `./${f}`), mac = skin === 'mac'
  const food = [...new Set([...store.state.items, ...store.dueSuggestions].map(i => foodUrl(store, skin, i.name)))]
  const dot = (dots: number, color: boolean) => Promise.all((mac ? food : []).map(url => {
    const img = loaded.get(url)
    return img && load(pixelate(img, url, dots, color))
  }))
  const first = Promise.all([...files.filter(f => !LATER.test(f)), ...food].map(load).concat((FONTS[skin] ?? []).map(f => document.fonts.load(f, 'Aя').then(() => {}, () => {}))))
    .then(() => dot(34, false))
  void first.then(() => Promise.all(files.filter(f => LATER.test(f)).map(load))).then(() => setTimeout(() => { void dot(34, true); void dot(52, true) }, 600))
  await soon(first, WAIT)
}
