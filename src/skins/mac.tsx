// Скин Macintosh: рабочий стол в два цвета, окно со списком, Скрепыш на его шапке. Вид — по картинкам Midjourney (tools/make_mac_store.py)
import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { useStore } from '../app'
import { MAC_ICONS } from '../art'
import { interval, rub, total } from '../logic'
import type { ShopItem } from '../logic'
import { backupActions } from '../ui/backup'
import { useItemRow } from '../ui/item-row'
import { Bitmap, Icon } from '../ui/icons'
import { SectionHeader } from '../ui/section'
import { Button, Dialog, FoodIcon } from '../ui/windows'
import { haptic } from '../winamp/parts'
import { Clippy } from './clippy'
import { MacShopping } from './mac-shopping'

const INK = '#2E3036', PAPER = '#EFEBD7'
const ICONS = {
  ...MAC_ICONS,
  add: ['###########...', '#ooooooooo##..', '#ooooooooo###.', '#oooo##ooo####', '#oooo##oooooo#', '#oo######oooo#', '#oo######oooo#', '#oooo##oooooo#', '#oooo##oooooo#', '#oooooooooooo#', '#oooooooooooo#', '##############'],
  mac: ['.############.', '#oooooooooooo#', '#o##########o#', '#o#oooooooo#o#', '#o#o#oooo#o#o#', '#o#oooooooo#o#', '#o#oo####oo#o#', '#o##########o#', '#oooooooooooo#', '#oo#oooo####o#', '#oooooooooooo#', '##############', '.#oooooooooo#.', '.############.'],
}
const Pic = ({ name, w, h }: { name: keyof typeof ICONS; w: number; h: number }) => <Bitmap rows={ICONS[name]} palette={{ '#': INK, o: PAPER }} width={w} height={h} />

export const MacSkin = () => useStore().ui.isShopping ? <MacShopping /> : <Desktop />

function Desktop() {
  const store = useStore(), [settings, setSettings] = useState(false)
  const today = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
  const icon = (name: keyof typeof ICONS, title: string, anchor: string, run: () => void) => (
    <button type="button" class="press desktop-icon" data-anchor={anchor} onClick={() => { haptic(); run() }}>
      <Pic name={name} w={ICONS[name][0]!.length * 2} h={ICONS[name].length * 2} /><span>{title}</span></button>
  )
  return (
    <main class="mac">
      <div class="mac-bar"><Pic name="smile" w={20} h={16} /><b>ShopAmp</b><span>{today}</span></div>
      <Finder />
      <Clippy />
      <nav class="desktop-icons">
        {icon('add', 'Добавить', 'add', () => store.show({ isEditingMemory: true }))}
        {icon('folder', 'Блюда', 'dishes', () => store.show({ isViewingDishes: true, openDishID: undefined }))}
        {icon('mac', 'Скин', 'skins', () => store.show({ isChoosingSkin: true }))}
        {icon('help', 'Справка', 'help', () => store.show({ showHelp: true }))}
        {icon('gear', 'Меню', 'menu', () => store.openMainMenu([{ title: 'Control Panel…', icon: 'gear', run: () => setSettings(true) }, ...backupActions(store)]))}
      </nav>
      {settings && <ControlPanel onClose={() => setSettings(false)} />}
    </main>
  )
}

function ControlPanel({ onClose }: { onClose: () => void }) {
  const store = useStore(), { state } = store
  const group = (title: string, note: string, flag: 'autoSuggest' | 'sortBought' | 'groupByCategory', off: string, on: string): ComponentChildren => (
    <div class="cp-box" role="radiogroup" aria-label={title}><b>{title}</b><p>{note}</p><div>
      {[false, true].map(value => (
        <button type="button" key={off + value} role="radio" aria-checked={state[flag] === value} class="press mac-radio"
          onClick={() => { haptic(); if (state[flag] !== value) store.toggle(flag) }}><i class={state[flag] === value ? 'on' : ''} />{value ? on : off}</button>))}
    </div></div>
  )
  return (
    <Dialog title="Control Panel" plain onClose={onClose}>
      {group('Подсказки', 'Папка «Купить снова» с тем, что заканчивается', 'autoSuggest', 'Выкл', 'Вкл')}
      {group('Купленное', 'Где стоят купленные товары', 'sortBought', 'На месте', 'В конце')}
      {group('Отделы', 'Делить список по отделам магазина', 'groupByCategory', 'Выкл', 'Вкл')}
    </Dialog>
  )
}

function Finder() {
  const store = useStore(), { state } = store
  const [open, setOpen] = useState({ cart: true, due: false })
  const all = store.displayItems, buy = all.filter(i => !i.bought), cart = all.filter(i => i.bought)
  const due = state.autoSuggest ? store.dueSuggestions : []
  const folder = (id: keyof typeof open, title: string, count: number) => (
    <button type="button" class="press mac-row mac-folder" aria-expanded={open[id]} data-anchor={id === 'cart' ? 'folders' : 'again'}
      onClick={() => { haptic(); setOpen({ ...open, [id]: !open[id] }) }}>
      <svg class={`disclosure ${open[id] ? 'open' : ''}`} viewBox="-1 -1 12 12" width={12} height={12} aria-hidden="true"><path d="M0 0L10 5L0 10Z" fill={INK} /></svg>
      <Pic name="folder" w={24} h={16} /><b>{title}</b><small>{count}</small></button>
  )
  const done = all.length > 0 && !buy.length
  return (
    <section class="mac-window finder">
      <header class="mac-title"><b>Список покупок</b></header>
      <button type="button" class="mac-summary" onClick={() => { haptic(); store.show({ isEditingBudget: true }) }} aria-label={`Куплено ${store.boughtCount} из ${store.totalCount}. Бюджет`}>
        <img src="./mac/cart.webp" width={42} height={36} alt="" />
        <span><i class="mac-progress"><i style={{ width: `${store.totalCount ? (store.boughtCount / store.totalCount) * 100 : 0}%` }} /></i>
          <span class="mac-money"><b>{store.boughtCount} из {store.totalCount}</b>
            {store.hasPrices && <span>{total(store.cartTotal)} из {total(store.listTotal)}</span>}</span></span>
        {store.budgetTag && <small class={store.verdict.kind === 'over' ? 'over' : ''}>{store.budgetTag}</small>}
      </button>
      <div class="finder-scroll page-scroll">
        {!all.length && <p class="mac-empty"><b>Список пуст</b>Нажмите «Добавить» и отметьте, что купить</p>}
        {done && <p class="mac-empty"><b>Легенда магазина</b>Вы купили всё. Достигнут уровень GODMODE.</p>}
        {buy.map((item, i) => {
          const section = store.sectionHeader(buy, i)
          return [section && <SectionHeader key={`h-${section.id}-${i}`} section={section} />, <Row key={item.id} item={item} first={item === all[0]} />]
        })}
        {cart.length > 0 && folder('cart', 'В корзине', cart.length)}
        {open.cart && cart.map(item => <Row key={item.id} item={item} first={item === all[0]} />)}
        {due.length > 0 && folder('due', 'Купить снова', due.length)}
        {open.due && due.length > 0 && <>
          {due.map(m => <button type="button" key={m.name} class="press mac-row mac-item" onClick={() => { haptic(); store.add(m.name) }}>
            <b class="mac-plus">+</b><FoodIcon name={m.name} size={34} /><span class="row-name">{m.name}</span><small>раз в {Math.round(interval(m) ?? 0)} дн</small></button>)}
          <button type="button" class="press mac-row mac-item" onClick={() => { haptic(); store.addDue() }}><b class="mac-plus">+</b><u>Добавить всё</u></button>
        </>}
      </div>
      <div class="finder-buttons">
        {done ? <Button primary onClick={() => store.finishShopping()}>Закончить поход</Button>
          : <Button primary anchor="store" onClick={() => store.show({ isShopping: true, tip: undefined })}>Начать покупки</Button>}
      </div>
    </section>
  )
}

function Row({ item, first }: { item: ShopItem; first: boolean }) {
  const store = useStore(), { selected, cost, drop, main } = useItemRow(item)
  const step = (by: number, label: string) => (
    <button type="button" class="press" aria-label={label} disabled={item.qty + by < 1} onClick={() => { haptic(); store.setQty(item.id, item.qty + by) }}><Icon name={by > 0 ? 'plus' : 'minus'} size={12} weight={5} /></button>
  )
  return (
    <div class={`mac-row mac-item ${selected ? 'selected' : ''} ${item.bought ? 'bought' : ''}`} {...drop} data-anchor={first ? 'list' : undefined}>
      <button type="button" role="checkbox" aria-checked={item.bought} aria-label={`${item.name} — куплено`} class="press mac-check-area" data-anchor={first ? 'checkbox' : undefined}
        onClick={() => { haptic(); store.toggleBought(item.id) }}><i class={`mac-check ${item.bought ? 'on' : ''}`} /></button>
      <div {...main} class="mac-item-main">
        <FoodIcon name={item.name} size={34} /><span class="row-name">{item.name}</span>
        <small>{!selected && <b>{item.qty} шт</b>}{cost !== undefined && <span>{rub(cost)}</span>}</small>
      </div>
      {selected && <span class="mac-step" data-anchor="qty">{step(-1, 'Меньше')}<b>{item.qty}</b>{step(1, 'Больше')}</span>}
    </div>
  )
}
