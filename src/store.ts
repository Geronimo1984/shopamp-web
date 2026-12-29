import type { IconName } from './ui/icons'
import { BASE_CARDS, CATEGORIES, TIPS, USER_LIST } from './data'
import type { SkinID } from './data'
import { skinById } from './skins/list'
import * as L from './logic'
import type { Category, Dish, ItemMemory, SavedState, ShopItem } from './logic'

export interface MenuAction { title: string; icon?: IconName; emoji?: string; /** открывает подменю */ more?: boolean; checked?: boolean; destructive?: boolean; run: () => void }
export interface SkinMenu { title: string; actions: MenuAction[] }
export interface ListSection { id: string; emoji: string; title: string; dishID?: string }
export type Verdict = { kind: 'none' } | { kind: 'fits' | 'over'; by: number }
type Flag = 'autoSuggest' | 'autoAdd' | 'sortBought' | 'groupByCategory' | 'askPriceAtCheckout' | 'showEqualizer' | 'showPlaylist'

const STORAGE = 'shopamp.state'
const NO_DISH: ListSection = { id: 'dish:none', emoji: '🛒', title: 'Без блюда' }
const byName = (a: string, b: string) => a.localeCompare(b, 'ru')

/** То, что видно на экране, но не сохраняется */
const initialUI = {
  selectedID: undefined as string | undefined,
  showRemaining: false,
  isAdding: false,
  isChoosingSkin: false,
  editingID: undefined as string | undefined,
  toast: undefined as string | undefined,
  menu: undefined as SkinMenu | undefined,
  showHelp: false,
  tip: undefined as number | undefined,
  marqueeEasterUntil: 0,
  iconPickerName: undefined as string | undefined,
  isEditingMemory: false,
  isViewingDishes: false,
  editingDish: undefined as Dish | undefined,
  openDishID: undefined as string | undefined,
  isEditingBudget: false,
  /** Aero: режим покупок (экран входа Windows XP) */
  isShopping: false,
  msnPopup: false,
  pricePrompt: undefined as { id: string; name: string; qty: number } | undefined,
}

export class ShopStore {
  state: SavedState
  ui = { ...initialUI }
  assistantTalking = 0
  private nextTip = 0
  private toastTimer: ReturnType<typeof setTimeout> | undefined
  private listeners = new Set<() => void>()

  constructor(private storage?: Storage) {
    this.state = this.read()
    this.ui.selectedID = this.state.items[0]?.id
    this.seedCatalogOnce()
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  private emit() { this.listeners.forEach(fn => fn()) }

  /** Изменить то, что видно на экране */
  show(patch: Partial<typeof initialUI>) {
    Object.assign(this.ui, patch)
    this.emit()
  }

  /** Изменить сохраняемые данные */
  private change(edit: (s: SavedState) => void) {
    edit(this.state)
    this.save()
    this.emit()
  }

  // MARK: Хранение

  private read(): SavedState {
    const raw = this.storage?.getItem(STORAGE)
    if (!raw) return L.decodeState(undefined)
    try {
      return L.decodeState(JSON.parse(raw))
    } catch {
      // повреждённые данные не затираем: откладываем рядом
      this.storage?.setItem(`${STORAGE}.broken`, raw)
      return L.decodeState(undefined)
    }
  }

  private save() {
    try {
      this.storage?.setItem(STORAGE, this.exportJSON())
    } catch {
      this.notify('Не удалось сохранить: в браузере нет места или запрещено хранение')
    }
  }

  exportJSON() { return JSON.stringify(this.state) }

  importJSON(text: string) {
    const next = L.decodeState(JSON.parse(text))
    this.change(() => { this.state = next })
    this.show({ selectedID: next.items[0]?.id })
    this.seedCatalogOnce()
  }

  /** Список поменяли в другой вкладке */
  reload() {
    this.state = this.read()
    if (!this.selectedItem) this.ui.selectedID = this.state.items[0]?.id
    this.emit()
  }

  private seedCatalogOnce() {
    if (this.state.catalogSeeded) return
    const names = [...BASE_CARDS, ...USER_LIST]
    const seeded = new Set(names.map(L.key))
    this.change(s => {
      for (const name of [...names, ...s.items.map(i => i.name)]) s.memory[L.key(name)] ??= L.newMemory(name)
      s.items = s.items.filter(i => !seeded.has(L.key(i.name)))
      s.catalogSeeded = s.addedUserList = true
    })
    this.addDue(true)
    this.ui.selectedID = this.state.items[0]?.id
  }

  // MARK: Чтение

  memory(name: string): ItemMemory | undefined { return this.state.memory[L.key(name)] }
  icon(name: string) { return this.state.iconOverrides[L.key(name)] ?? L.guessIcon(name) }
  /** Значок выбран вручную, а не совпадает с угаданным */
  hasOwnIcon(name: string) { const own = this.state.iconOverrides[L.key(name)]; return own !== undefined && own !== L.guessIcon(name) }
  category(name: string): Category { return L.categoryById(this.memory(name)?.category) ?? L.guessCategory(name) }

  get cards() { return Object.values(this.state.memory).sort((a, b) => byName(a.name, b.name)) }
  get isGrouped() { return this.state.groupByDish || this.state.groupByCategory }
  get boughtCount() { return this.state.items.filter(i => i.bought).length }
  get totalCount() { return this.state.items.length }
  get leftCount() { return this.totalCount - this.boughtCount }
  get selectedItem() { return this.item(this.ui.selectedID) }
  item(id?: string) { return this.state.items.find(i => i.id === id) }

  /** По блюдам или отделам, внутри — купленное в конец (если включено), иначе как добавляли */
  get displayItems(): ShopItem[] {
    const { items, sortBought } = this.state
    const rows = items.map((item, index) => ({ item, index, order: this.isGrouped ? this.sectionOrder(item.name) : [0, 0] }))
    rows.sort((a, b) => a.order[0]! - b.order[0]!
      || (sortBought ? Number(a.item.bought) - Number(b.item.bought) : 0)
      || a.order[1]! - b.order[1]!
      || a.index - b.index)
    return rows.map(r => r.item)
  }

  dishWith(name: string) { return this.state.dishes.find(d => hasIngredient(d, name)) }

  section(name: string): ListSection {
    if (this.state.groupByDish) {
      const d = this.dishWith(name)
      return d ? { id: `dish:${d.id}`, emoji: d.emoji, title: d.name, dishID: d.id } : NO_DISH
    }
    const c = this.category(name)
    return { id: `cat:${c.id}`, emoji: c.emoji, title: c.title }
  }

  private sectionOrder(name: string): [number, number] {
    const cat = CATEGORIES.indexOf(this.category(name))
    if (!this.state.groupByDish) return [cat, 0]
    const i = this.state.dishes.findIndex(d => hasIngredient(d, name))
    if (i >= 0) return [i, this.state.dishes[i]!.ingredients.findIndex(x => L.key(x) === L.key(name))]
    return [this.state.dishes.length, this.state.groupByCategory ? cat : 0]
  }

  sectionHeader(items: ShopItem[], index: number): ListSection | undefined {
    if (!this.isGrouped) return undefined
    const current = this.section(items[index]!.name)
    return index > 0 && this.section(items[index - 1]!.name).id === current.id ? undefined : current
  }

  get dueSuggestions(): ItemMemory[] {
    const inList = new Set(this.state.items.filter(i => !i.bought).map(i => L.key(i.name)))
    return Object.values(this.state.memory)
      .filter(m => m.remind && !inList.has(L.key(m.name)) && (L.dueRatio(m) ?? 0) >= 0.9)
      .sort((a, b) => (L.dueRatio(b) ?? 0) - (L.dueRatio(a) ?? 0))
  }

  /** Регулярные покупки для эквалайзера, самые «созревшие» первыми */
  get regulars(): ItemMemory[] {
    return Object.values(this.state.memory)
      .filter(m => m.remind && L.interval(m) !== undefined)
      .sort((a, b) => (L.dueRatio(b) ?? 0) - (L.dueRatio(a) ?? 0))
      .slice(0, 10)
  }

  suggestions(text: string): string[] {
    const q = L.key(text)
    if (!q) return this.dueSuggestions.slice(0, 4).map(m => m.name)
    return this.cards.map(m => m.name).filter(n => L.key(n).startsWith(q) && L.key(n) !== q).slice(0, 4)
  }

  get marqueeText() {
    if (Date.now() < this.ui.marqueeEasterUntil) return 'НАКОДИЛ GERONIMO *** ЭТОТ ПЛЕЕР ДЕЛАЕТ ТОЛЬКО СПИСКИ, МУЗЫКИ НЕ БУДЕТ'
    const item = this.selectedItem
    let text = this.totalCount ? 'ShopAmp - выберите товар' : 'ShopAmp - список покупок пуст'
    if (item) text = `${this.displayItems.indexOf(item) + 1}. ${item.name} (${item.qty} шт)${item.bought ? ' [куплено]' : ''}`
    const due = this.dueSuggestions
    if (this.state.autoSuggest && due.length) text += ' *** купить снова: ' + due.map(m => m.name).join(', ')
    return text.toUpperCase()
  }

  // MARK: Список

  add(raw: string, qty = 1) {
    const name = raw.trim()
    if (!name) return
    this.change(s => {
      const existing = s.items.find(i => !i.bought && L.key(i.name) === L.key(name))
      if (existing) existing.qty = Math.min(existing.qty + qty, 99)
      const item = existing ?? { id: L.uuid(), name, qty: Math.min(qty, 99), bought: false }
      if (!existing) s.items.push(item)
      this.ui.selectedID = item.id
      s.memory[L.key(name)] ??= L.newMemory(name)
    })
  }

  addDue(silent = false): number {
    const names = this.dueSuggestions.map(m => m.name)
    names.forEach(n => this.add(n))
    if (silent) return names.length
    const next = this.regulars[0], days = next && L.daysLeft(next)
    if (names.length) this.notify('Добавлено из «Купить снова»: ' + names.join(', '))
    else if (next && days !== undefined) this.notify(`Пока ничего не заканчивается. Ближайшее: ${next.name} через ${Math.max(days, 1)} дн`)
    else this.notify('«Купить снова» пока пуст. Задайте товарам, как часто вы их покупаете: меню → «Карточки товаров…»')
    return names.length
  }

  isInList(name: string) { return this.state.items.some(i => !i.bought && L.key(i.name) === L.key(name)) }

  toggleInList(name: string) {
    const item = this.state.items.find(i => !i.bought && L.key(i.name) === L.key(name))
    if (item) this.remove(item.id)
    else this.add(name)
  }

  tapItem(id: string) { this.show(this.ui.selectedID === id ? { editingID: id } : { selectedID: id }) }

  edit(id?: string) {
    if (this.item(id)) this.show({ selectedID: id, editingID: id })
    else this.notify('Сначала выберите товар в списке')
  }

  update(id: string, raw: string, qty: number) {
    const name = raw.trim(), item = this.item(id)
    if (!name || !item) return
    this.change(s => {
      const old = L.key(item.name), k = L.key(name)
      if (s.iconOverrides[old]) s.iconOverrides[k] ??= s.iconOverrides[old]
      item.name = name
      item.qty = L.clamp(qty, 1, 99)
      s.memory[k] ??= { ...L.newMemory(name), category: s.memory[old]?.category }
    })
  }

  toggleBought(id?: string) {
    const item = this.item(id)
    if (item) this.setBought(item.id, !item.bought)
  }

  setBought(id: string | undefined, value: boolean) {
    const item = this.item(id)
    if (!item || item.bought === value) return
    this.change(s => {
      const m = (s.memory[L.key(item.name)] ??= L.newMemory(item.name))
      const recorded = item.recordedPurchase
      item.recordedPurchase = undefined
      if (value) {
        const t = L.now()
        if (!m.purchases.some(p => L.sameDay(p, t))) {
          m.purchases.push(t)
          item.recordedPurchase = t
        }
      } else if (recorded !== undefined) {
        m.purchases = m.purchases.filter(p => p !== recorded)
      }
      item.bought = value
    })
    if (value && this.state.askPriceAtCheckout) this.show({ pricePrompt: { id: L.uuid(), name: item.name, qty: item.qty } })
    else if (!value && this.ui.pricePrompt?.name === item.name) this.show({ pricePrompt: undefined })
  }

  setQty(id: string | undefined, qty: number) {
    const item = this.item(id), value = L.clamp(qty, 1, 99)
    if (item && item.qty !== value) this.change(() => { item.qty = value })
  }

  remove(id?: string) {
    const position = this.displayItems.findIndex(i => i.id === id)
    if (position < 0) return
    this.change(s => {
      s.items = s.items.filter(i => i.id !== id)
      const rest = this.displayItems
      this.ui.selectedID = rest[Math.min(position, rest.length - 1)]?.id
    })
  }

  finishShopping() {
    const n = this.boughtCount
    this.notify(n === 0 ? 'Покупки закончены. Пока ничего не отмечено купленным'
      : `Покупки закончены: в корзине ${n} из ${this.totalCount}. Купленное осталось в списке зачёркнутым`)
  }

  startNewTrip() {
    this.clearAll()
    const n = this.addDue(true)
    this.show({ selectedID: this.state.items[0]?.id })
    this.notify(n ? `Новый поход: в списке ${n} — то, что пора купить по срокам. Остальное — из карточек`
      : 'Новый поход: по срокам пока ничего. Наберите список из карточек')
  }

  clearAll() {
    this.change(s => { s.items = [] })
    this.show({ selectedID: undefined, pricePrompt: undefined })
  }

  moveSelection(step: number) {
    const items = this.displayItems
    if (!items.length) return
    const i = items.findIndex(x => x.id === this.ui.selectedID)
    this.show({ selectedID: items[i < 0 ? 0 : (i + step + items.length) % items.length]!.id })
  }

  toggle(flag: Flag) { this.change(s => { s[flag] = !s[flag] }) }

  becameActive() {
    if (this.state.autoAdd || !this.state.items.length) this.addDue(true)
    else this.emit()
  }

  // MARK: Карточки

  addCard(raw: string): boolean {
    const name = raw.trim()
    if (!name || this.memory(name)) return false
    this.change(s => { s.memory[L.key(name)] = L.newMemory(name) })
    return true
  }

  deleteCard(name: string) {
    this.change(s => {
      delete s.memory[L.key(name)]
      delete s.iconOverrides[L.key(name)]
    })
  }

  private editMemory(raw: string, edit: (m: ItemMemory) => void) {
    const name = raw.trim()
    if (name) this.change(s => edit((s.memory[L.key(name)] ??= L.newMemory(name))))
  }

  setInterval(name: string, days?: number) {
    this.editMemory(name, m => { m.customInterval = days === undefined ? undefined : L.clamp(days, 1, 365) })
  }
  toggleRemind(name: string) { this.editMemory(name, m => { m.remind = !m.remind }) }
  setCategory(name: string, id: string) { this.editMemory(name, m => { m.category = id }) }
  setPrice(name: string, value?: number) {
    this.editMemory(name, m => { m.price = value && value > 0 ? Math.round(value * 100) / 100 : undefined })
  }
  markPurchasedToday(name: string) {
    const t = L.now()
    this.editMemory(name, m => { if (!m.purchases.some(p => L.sameDay(p, t))) m.purchases.push(t) })
  }
  /** Подтверждённая на кассе цена: одна запись в день */
  confirmPrice(name: string, value: number) {
    const t = L.now(), price = Math.round(value * 100) / 100
    this.editMemory(name, m => {
      m.price = price
      m.priceHistory = [...m.priceHistory.filter(p => !L.sameDay(p.date, t)), { date: t, price }]
    })
  }
  setIcon(name: string, asset?: string) {
    this.change(s => {
      if (asset) s.iconOverrides[L.key(name)] = asset
      else delete s.iconOverrides[L.key(name)]
    })
  }

  // MARK: Деньги

  price(name: string) { return this.memory(name)?.price }
  cost(item: ShopItem) {
    const p = this.price(item.name)
    return p === undefined ? undefined : p * item.qty
  }
  private sum(items: ShopItem[]) { return items.reduce((a, i) => a + (this.cost(i) ?? 0), 0) }
  get cartTotal() { return this.sum(this.state.items.filter(i => i.bought)) }
  get listTotal() { return this.sum(this.state.items) }
  get unpricedCount() { return this.state.items.filter(i => this.price(i.name) === undefined).length }
  get hasPrices() { return this.unpricedCount < this.totalCount }
  qtyText(item: ShopItem) {
    const c = this.cost(item)
    return `${item.qty} шт` + (c === undefined ? '' : ` · ${L.rub(c)}`)
  }

  get verdict(): Verdict {
    const budget = this.state.tripBudget
    if (!budget || budget <= 0) return { kind: 'none' }
    const left = budget - this.listTotal
    return left >= 0 ? { kind: 'fits', by: left } : { kind: 'over', by: -left }
  }
  get verdictText() {
    const v = this.verdict
    if (v.kind === 'none') return undefined
    const n = this.state.items.filter(i => !i.bought && this.price(i.name) === undefined).length
    return (v.kind === 'fits' ? '✓ Уложитесь, запас ~' : '▲ Перебор ~') + L.total(v.by) + (n ? ` (без цены: ${n})` : '')
  }
  get budgetTag() {
    const v = this.verdict
    if (v.kind === 'none') return ''
    return v.kind === 'fits' ? ` ✓ ${L.total(this.state.tripBudget!)}` : ` ▲ +${L.total(v.by)}`
  }
  setBudget(value?: number) { this.change(s => { s.tripBudget = value && value > 0 ? Math.round(value) : undefined }) }

  /** Что отложить: сначала товары не из блюд, дорогие первыми, пока не хватит */
  get budgetCuts(): ShopItem[] {
    const v = this.verdict
    if (v.kind !== 'over') return []
    const candidates = this.state.items.filter(i => !i.bought && this.cost(i) !== undefined)
      .sort((a, b) => Number(!!this.dishWith(a.name)) - Number(!!this.dishWith(b.name)) || this.cost(b)! - this.cost(a)!)
    const cuts: ShopItem[] = []
    for (let i = 0, saved = 0; i < candidates.length && saved < v.by; i++) {
      cuts.push(candidates[i]!)
      saved += this.cost(candidates[i]!)!
    }
    return cuts
  }

  // MARK: Блюда

  ingredientStatus(name: string): 'bought' | 'inList' | 'missing' {
    if (this.isInList(name)) return 'inList'
    return this.state.items.some(i => L.key(i.name) === L.key(name)) ? 'bought' : 'missing'
  }
  missing(d: Dish) { return d.ingredients.filter(n => this.ingredientStatus(n) === 'missing') }
  dishCost(d: Dish) {
    const prices = d.ingredients.map(n => this.price(n)).filter(p => p !== undefined)
    return prices.length ? prices.reduce((a, b) => a + b, 0) : undefined
  }
  private dish(id: string) { return this.state.dishes.find(d => d.id === id) }

  newDish(ingredients: string[] = []) {
    this.show({ editingDish: { id: L.uuid(), name: '', emoji: '🍲', ingredients, note: '' } })
  }
  saveDish(draft: Dish) {
    const d = { ...draft, name: draft.name.trim(), note: draft.note.trim() }
    this.change(s => {
      for (const n of d.ingredients) s.memory[L.key(n)] ??= L.newMemory(n)
      const i = s.dishes.findIndex(x => x.id === d.id)
      if (i >= 0) s.dishes[i] = d
      else s.dishes.push(d)
    })
    this.show({ openDishID: d.id, editingDish: undefined, isViewingDishes: true })
    this.notify(`Блюдо «${d.name}» сохранено`)
  }
  deleteDish(d: Dish) {
    this.show({ menu: { title: `Удалить блюдо «${d.name}»?`, actions: [
      { title: 'Удалить блюдо (карточки товаров останутся)', icon: 'trash', destructive: true, run: () => {
        this.change(s => { s.dishes = s.dishes.filter(x => x.id !== d.id) })
        this.notify(`Блюдо «${d.name}» удалено`)
      } },
      { title: 'Отмена', icon: 'x', run: () => {} },
    ] } })
  }
  addDishToList(d: Dish) {
    const missing = this.missing(d)
    missing.forEach(n => this.add(n))
    this.notify(missing.length ? `В список добавлено для «${d.name}»: ${missing.join(', ')}` : `Для «${d.name}» всё уже в списке или в корзине`)
  }
  putDishInCart(d: Dish) {
    const names = d.ingredients.filter(n => this.ingredientStatus(n) !== 'bought')
    for (const n of names) {
      if (!this.isInList(n)) this.add(n)
      this.setBought(this.state.items.find(i => !i.bought && L.key(i.name) === L.key(n))?.id, true)
    }
    // сразу несколько товаров — цену по одному не спрашиваем
    this.show({ pricePrompt: undefined })
    this.notify(names.length ? `В корзину для «${d.name}»: ${names.join(', ')}` : `Для «${d.name}» всё уже в корзине`)
  }
  addIngredient(name: string, id: string) {
    const d = this.dish(id)
    if (!d) return
    if (hasIngredient(d, name)) return this.notify(`«${name}» уже есть в «${d.name}»`)
    this.change(s => {
      d.ingredients.push(name)
      s.memory[L.key(name)] ??= L.newMemory(name)
    })
    this.notify(`«${name}» добавлен в «${d.name}»`)
  }
  toggleGroupByDish() {
    this.change(s => { s.groupByDish = !s.groupByDish })
    const { groupByDish, dishes, groupByCategory } = this.state
    if (groupByDish && !dishes.length) this.notify('Блюд пока нет — создайте их в «Блюда и рецепты». Сейчас весь список в разделе «Без блюда»')
    else this.notify(groupByDish ? 'Список по блюдам' : groupByCategory ? 'Список по отделам' : 'Список без разделов')
  }

  /** Товар перетащили на другой товар: предложить рецепт, где они есть, или новое блюдо */
  combine(dragged: string, targetKey: string) {
    const target = this.state.items.find(i => L.key(i.name) === targetKey)?.name ?? this.state.memory[targetKey]?.name
    if (!target || L.key(dragged) === targetKey) return
    const both = this.state.dishes.filter(d => hasIngredient(d, dragged) && hasIngredient(d, target))
    const one = this.state.dishes.filter(d => hasIngredient(d, dragged) !== hasIngredient(d, target))
    const actions: MenuAction[] = [
      ...both.map(d => ({ title: `Открыть «${d.name}»`, emoji: d.emoji, run: () => this.show({ openDishID: d.id, isViewingDishes: true }) })),
      ...one.map(d => {
        const add = hasIngredient(d, dragged) ? target : dragged
        return { title: `Добавить «${add}» в «${d.name}»`, emoji: d.emoji, run: () => this.addIngredient(add, d.id) }
      }),
    ].slice(0, 6)
    actions.push({ title: 'Новое блюдо из этих продуктов', emoji: '➕', run: () => this.newDish([target, dragged]) })
    actions.push({ title: 'Отмена', icon: 'x', run: () => {} })
    this.show({ menu: { title: `${target} + ${dragged}`, actions } })
  }

  // MARK: Меню, сообщения, помощник

  notify(text: string) {
    clearTimeout(this.toastTimer)
    this.show({ toast: text })
    this.toastTimer = setTimeout(() => this.show({ toast: undefined }), 3200)
  }

  runMenu(action: MenuAction) {
    this.show({ menu: undefined })
    action.run()
  }

  /** extra — пункты, которые есть только у этого скина или в веб-версии; попадают в «Ещё» */
  openMainMenu(extra: MenuAction[] = []) {
    const back: MenuAction = { title: 'Назад', icon: 'left', run: () => this.openMainMenu(extra) }
    this.show({ menu: { title: 'Меню', actions: [
      { title: 'Новый поход', icon: 'cart', run: () => this.startNewTrip() },
      { title: 'Добавить, что пора купить', icon: 'reload', run: () => this.addDue() },
      { title: 'Карточки товаров…', icon: 'stack', run: () => this.show({ isEditingMemory: true }) },
      { title: 'Блюда и рецепты…', icon: 'fork', run: () => this.show({ isViewingDishes: true, openDishID: undefined }) },
      { title: 'Бюджет похода…', icon: 'wallet', run: () => this.show({ isEditingBudget: true }) },
      { title: 'Вид списка', icon: 'grid', more: true, run: () => this.openViewMenu(back) },
      { title: 'Ещё', icon: 'dots', more: true, run: () => this.show({ menu: { title: 'Ещё', actions: [back, ...extra,
        { title: 'Сменить скин…', icon: 'palette', run: () => this.show({ isChoosingSkin: true }) },
        { title: 'Справка', icon: 'help', run: () => this.show({ showHelp: true }) },
      ] } }) },
      { title: 'Очистить список', icon: 'trash', destructive: true, run: () => this.clearAll() },
    ] } })
  }

  /** Меню остаётся открытым: видно, как меняется отметка, и можно сразу выбрать другое */
  private openViewMenu(back: MenuAction) {
    const { groupByDish, groupByCategory, sortBought } = this.state
    const then = (act: () => void) => () => { act(); this.openViewMenu(back) }
    const group = (dish: boolean, category: boolean) => then(() => {
      if (dish !== groupByDish) this.toggleGroupByDish()
      if (!dish) this.change(s => { s.groupByCategory = category })
    })
    this.show({ menu: { title: 'Вид списка', actions: [
      back,
      { title: 'По отделам', icon: 'grid', checked: !groupByDish && groupByCategory, run: group(false, true) },
      { title: 'По блюдам', icon: 'fork', checked: groupByDish, run: group(true, false) },
      { title: 'Одним списком', icon: 'menu', checked: !groupByDish && !groupByCategory, run: group(false, false) },
      { title: 'Купленное — в конце', icon: 'sort', checked: sortBought, run: then(() => this.toggle('sortBought')) },
    ] } })
  }

  openItemMenu(id: string) {
    const item = this.item(id)
    if (!item) return
    this.show({ selectedID: id, menu: { title: item.name, actions: [
      { title: 'Изменить…', icon: 'pencil', run: () => this.edit(id) },
      { title: item.bought ? 'Не куплено' : 'Куплено', icon: item.bought ? 'undo' : 'check', run: () => this.toggleBought(id) },
      { title: '+1 шт', icon: 'plus', run: () => this.setQty(id, item.qty + 1) },
      { title: '−1 шт', icon: 'minus', run: () => this.setQty(id, item.qty - 1) },
      { title: 'Убрать из списка (карточка останется)', icon: 'trash', destructive: true, run: () => this.remove(id) },
    ] } })
  }

  chooseCategory(name: string) {
    const current = this.category(name)
    this.show({ menu: { title: `Отдел: ${name}`, actions: CATEGORIES.map(c => (
      { title: c.title, emoji: c.emoji, checked: c === current, run: () => this.setCategory(name, c.id) })) } })
  }

  get skin(): SkinID { return skinById(this.state.skin).id }

  setSkin(id: SkinID) {
    this.nextTip = 0
    this.change(s => { s.skin = id })
    this.show({ isChoosingSkin: false, tip: undefined, isShopping: false, msnPopup: false })
  }

  /** Персонаж скина рассказывает про следующую кнопку */
  showNextTip() {
    const tips = TIPS[this.skin], tip = this.nextTip++ % tips.length
    this.assistantTalking = Date.now()
    this.show({ tip })
    const target = tips[tip]!.target
    if (target) document.querySelector(`.page-scroll [data-anchor="${target}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  get windowOpen() {
    const u = this.ui
    return !!(u.isAdding || u.editingID || u.isChoosingSkin || u.showHelp || u.isEditingMemory || u.menu
      || u.isViewingDishes || u.editingDish || u.isEditingBudget || u.iconPickerName)
  }
}

export const hasIngredient = (d: Dish, name: string) => d.ingredients.some(n => L.key(n) === L.key(name))
