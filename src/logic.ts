// Чистая логика ShopAmp, перенесённая из iOS (Store.swift, SmartCart.swift, Dishes.swift).
// Формат сохранения тот же, что у shopamp.json на iPhone: даты — секунды от 01.01.2001.
import { CATEGORIES, CATEGORY_RULES, ICON_TABLE } from './data'

export interface ShopItem { id: string; name: string; qty: number; bought: boolean; recordedPurchase?: number }
export interface PricePoint { date: number; price: number }
export interface ItemMemory {
  name: string
  purchases: number[]
  customInterval?: number
  remind: boolean
  price?: number
  category?: string
  priceHistory: PricePoint[]
}
export interface Dish { id: string; name: string; emoji: string; ingredients: string[]; note: string }
export interface SavedState {
  items: ShopItem[]
  memory: Record<string, ItemMemory>
  autoSuggest: boolean
  autoAdd: boolean
  sortBought: boolean
  groupByCategory: boolean
  groupByDish: boolean
  dishes: Dish[]
  tripBudget?: number
  askPriceAtCheckout: boolean
  showEqualizer: boolean
  showPlaylist: boolean
  skin: string
  seenHelp: boolean
  addedUserList: boolean
  catalogSeeded: boolean
  iconOverrides: Record<string, string>
}

const APPLE_EPOCH = 978_307_200
export const DAY = 86_400
export const now = () => Date.now() / 1000 - APPLE_EPOCH
export const toDate = (t: number) => new Date((t + APPLE_EPOCH) * 1000)
export const sameDay = (a: number, b: number) => toDate(a).toDateString() === toDate(b).toDateString()
export const key = (name: string) => name.trim().toLowerCase()
export const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

export function uuid(): string {
  // randomUUID есть только на https и localhost, а getRandomValues — везде
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6]! & 0x0f) | 0x40
  b[8] = (b[8]! & 0x3f) | 0x80
  const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase()
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-')
}

export const newMemory = (name: string, purchases: number[] = []): ItemMemory =>
  ({ name, purchases, remind: true, priceHistory: [] })

// MARK: Загрузка: чего нет в старом файле — по умолчанию, чужой мусор отбрасывается

type Raw = Record<string, unknown>
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const str = (v: unknown) => (typeof v === 'string' ? v : undefined)
const list = (v: unknown) => (Array.isArray(v) ? v : [])

export function decodeState(value: unknown): SavedState {
  if (value !== undefined && !isObj(value)) throw new Error('не похоже на копию ShopAmp')
  const r: Raw = value ?? {}
  if (value !== undefined && !Array.isArray(r.items) && !isObj(r.memory)) throw new Error('не похоже на копию ShopAmp')
  const flag = (k: string, d: boolean) => (typeof r[k] === 'boolean' ? (r[k] as boolean) : d)

  const memory: Record<string, ItemMemory> = {}
  for (const m of Object.values(isObj(r.memory) ? r.memory : {})) {
    if (!isObj(m) || !str(m.name)?.trim()) continue
    memory[key(str(m.name)!)] = {
      name: str(m.name)!,
      purchases: list(m.purchases).filter(p => num(p) !== undefined),
      customInterval: num(m.customInterval),
      remind: m.remind !== false,
      price: num(m.price),
      category: str(m.category),
      priceHistory: list(m.priceHistory).filter(p => isObj(p) && num(p.date) !== undefined && num(p.price) !== undefined),
    }
  }
  const icons: Record<string, string> = {}
  for (const [k, v] of Object.entries(isObj(r.iconOverrides) ? r.iconOverrides : {})) {
    if (/^food_\w+$/.test(str(v) ?? '')) icons[k] = v as string
  }
  return {
    items: list(r.items).filter(i => isObj(i) && str(i.name)?.trim()).map(i => ({
      id: str(i.id) ?? uuid(), name: i.name, qty: clamp(Math.round(num(i.qty) ?? 1), 1, 99),
      bought: i.bought === true, recordedPurchase: num(i.recordedPurchase),
    })),
    memory,
    autoSuggest: flag('autoSuggest', true),
    autoAdd: flag('autoAdd', false),
    sortBought: flag('sortBought', false),
    groupByCategory: flag('groupByCategory', true),
    groupByDish: flag('groupByDish', false),
    dishes: list(r.dishes).filter(d => isObj(d) && str(d.name)).map(d => ({
      id: str(d.id) ?? uuid(), name: d.name, emoji: str(d.emoji) ?? '🍲',
      ingredients: list(d.ingredients).filter(x => str(x)), note: str(d.note) ?? '',
    })),
    tripBudget: num(r.tripBudget),
    askPriceAtCheckout: flag('askPriceAtCheckout', true),
    showEqualizer: flag('showEqualizer', false),
    showPlaylist: flag('showPlaylist', true),
    skin: str(r.skin) ?? 'winamp',
    seenHelp: flag('seenHelp', false),
    addedUserList: flag('addedUserList', false),
    catalogSeeded: flag('catalogSeeded', false),
    iconOverrides: icons,
  }
}

// MARK: Сроки

export const lastPurchase = (m: ItemMemory) => (m.purchases.length ? Math.max(...m.purchases) : undefined)

export function interval(m: ItemMemory): number | undefined {
  if (m.customInterval !== undefined) return m.customInterval
  if (m.purchases.length < 2) return undefined
  const days = (Math.max(...m.purchases) - Math.min(...m.purchases)) / DAY
  return Math.max(days / (m.purchases.length - 1), 1)
}

/** 1.0 — пора покупать, меньше — ещё рано */
export function dueRatio(m: ItemMemory, at = now()): number | undefined {
  const i = interval(m), last = lastPurchase(m)
  return i === undefined || last === undefined ? undefined : (at - last) / DAY / i
}

/** Через сколько дней пора (0 — уже пора) */
export function daysLeft(m: ItemMemory, at = now()): number | undefined {
  const i = interval(m), ratio = dueRatio(m, at)
  return i === undefined || ratio === undefined ? undefined : Math.max(Math.ceil(i * (1 - ratio)), 0)
}

// MARK: Отделы и иконки

export type Category = (typeof CATEGORIES)[number]
const OTHER = CATEGORIES[CATEGORIES.length - 1]!
export const categoryById = (id?: string) => CATEGORIES.find(c => c.id === id)

export function guessCategory(name: string): Category {
  const n = ` ${name.toLowerCase()} `
  const rule = CATEGORY_RULES.find(([, keys]) => keys.some(k => n.includes(k)))
  return categoryById(rule?.[0]) ?? OTHER
}

export function guessIcon(name: string): string {
  const n = name.toLowerCase(), plain = n.replace(/ё/g, 'е')
  if (/^(селедк|сельд)/.test(plain)) return 'food_fish'          // в словаре с айфона селёдки нет
  return ICON_TABLE.find(e => e.keys.some(k => n.includes(k) || plain.includes(k)))?.fluent ?? 'food_shopping_cart'
}

// MARK: Деньги

const money = (v: number, digits: number) =>
  new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(v).replace(/\s/g, '\u00A0') + '\u00A0₽'
export const rub = (v: number) => money(v, 2)
export const total = (v: number) => money(v, 0)

export function parsePrice(text: string): number | undefined {
  const t = text.replace(/,/g, '.').replace(/[^\d.]/g, '')
  const v = t === '' ? NaN : Number(t)
  return Number.isFinite(v) && v > 0 ? v : undefined
}
export const priceText = (v?: number) =>
  v === undefined ? '' : Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')

export function priceTrend(m?: ItemMemory): string | undefined {
  const h = [...(m?.priceHistory ?? [])].sort((a, b) => a.date - b.date)
  if (h.length < 2) return undefined
  const first = h[0]!, last = h[h.length - 1]!
  const chain = h.slice(-4).map(p => priceText(p.price)).join(' → ') + ' ₽'
  const change = ((last.price - first.price) / first.price) * 100
  const a = toDate(first.date), b = toDate(last.date)
  let months = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth()
  if (b.getDate() < a.getDate()) months--
  const sign = change > 0 ? '+' : change < 0 ? '−' : ''
  return `${chain} · ${sign}${Math.round(Math.abs(change))}% ${months >= 1 ? `за ${months} мес.` : 'за месяц'}`
}
