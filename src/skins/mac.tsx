// Скин Macintosh: 1-битный монитор, рабочий стол, Control Panel и Finder-список (MacSkinView.swift)
import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { CLIPPY, CLIPPY_COLS, MAC_ICONS } from '../art'
import { interval, rub, total } from '../logic'
import type { ShopItem } from '../logic'
import { AttentionBadge, useTipDirection } from '../ui/assistant'
import { backupActions } from '../ui/backup'
import { useItemRow } from '../ui/item-row'
import { Bitmap, Icon } from '../ui/icons'
import { SectionHeader } from '../ui/section'
import { Button } from '../ui/windows'
import { haptic, useFrames } from '../winamp/parts'

const INK = '#2E3036', PAPER = '#EFEBD7'
const Pic = ({ name, w, h, dark }: { name: keyof typeof MAC_ICONS; w: number; h: number; dark?: boolean }) =>
  <Bitmap rows={MAC_ICONS[name]} palette={dark ? { '#': PAPER, o: INK } : { '#': INK, o: PAPER }} width={w} height={h} />

const Window = ({ title, class: cls = '', anchor, children }: { title: string; class?: string; anchor?: string; children: ComponentChildren }) => (
  <section class={`mac-window ${cls}`} data-anchor={anchor}>
    <header class="win-title"><b>{title}</b><i class="win-stripes" /></header>
    {children}
  </section>
)

export function MacSkin() {
  const store = useStore()
  const [legend, setLegend] = useState(false)
  const before = useRef(store.leftCount)
  useEffect(() => {
    const finished = store.leftCount === 0 && before.current > 0 && store.totalCount > 0
    before.current = store.leftCount
    if (!finished) return
    setLegend(true)
    const id = setTimeout(() => setLegend(false), 4000)
    return () => clearTimeout(id)
  }, [store.leftCount])

  const icon = (name: keyof typeof MAC_ICONS, title: string, anchor: string, run: () => void) => (
    <button type="button" class="press desktop-icon" data-anchor={anchor} onClick={() => { haptic(); run() }}><Pic name={name} w={36} h={28} dark /><span>{title}</span></button>
  )
  return (
    <main class="mac">
      <div class="mac-monitor"><div class="mac-screen">
        <nav class="desktop-icons">
          {icon('mail', 'Добавить', 'add', () => store.show({ isEditingMemory: true }))}
          {icon('card', `Снова (${store.dueSuggestions.length})`, 'again', () => store.addDue())}
          {icon('folder', 'Карточки', 'cards', () => store.show({ isEditingMemory: true }))}
          {icon('help', 'Справка', 'help', () => store.show({ showHelp: true }))}
          {icon('gear', 'Меню', 'menu', () => store.openMainMenu(backupActions(store)))}
        </nav>
        <ControlPanel />
        <Finder />
        <div class="mac-status">
          <span class="mac-face"><Pic name="smile" w={16} h={14} dark /> {store.boughtCount}/{store.totalCount}</span>
          <button type="button" onClick={() => store.show({ isEditingBudget: true })}><Pic name="cart" w={16} h={12} />
            {store.hasPrices ? `${Math.round(store.cartTotal)}/${total(store.listTotal)}` : store.leftCount}
            {store.budgetTag && <small class={store.verdict.kind === 'over' ? 'over' : ''}>{store.budgetTag}</small>}</button>
        </div>
        {legend && <button type="button" class="legend" onClick={() => setLegend(false)}><b>Легенда магазина</b><span>Вы купили всё. Достигнут уровень GODMODE.</span></button>}
      </div></div>
      <div class="mac-bezel">
        <button type="button" class="press mac-power" data-anchor="power" aria-label="Сменить скин" onClick={() => { haptic(); store.show({ isChoosingSkin: true }) }}><i /></button>
        <span>◂ скин</span><i class="mac-grille" />
        <Clippy />
      </div>
    </main>
  )
}

function ControlPanel() {
  const store = useStore(), { state } = store
  const radio = (title: string, on: boolean, flag: 'autoSuggest' | 'sortBought') => (
    <button type="button" role="radio" aria-checked={on} class="press mac-radio" onClick={() => { haptic(); if (!on) store.toggle(flag) }}><i class={on ? 'on' : ''} />{title}</button>
  )
  return (
    <Window title="Control Panel" class="control-panel" anchor="controlPanel">
      <div class="cp-grid">
        <div class="cp-box"><b>Подсказки</b>{radio('Вкл', state.autoSuggest, 'autoSuggest')}{radio('Выкл', !state.autoSuggest, 'autoSuggest')}</div>
        <div class="cp-box"><b>Купленное</b>{radio('На месте', !state.sortBought, 'sortBought')}{radio('В конец', state.sortBought, 'sortBought')}</div>
        <div class="cp-box cp-progress"><b>В корзине</b>
          <i class="mac-progress"><i style={{ width: `${store.totalCount ? (store.boughtCount / store.totalCount) * 100 : 0}%` }} /></i>
          <b>{store.boughtCount}/{store.totalCount}</b></div>
        <div class="cp-box cp-qty" data-anchor="qty"><QtySlider /></div>
      </div>
    </Window>
  )
}

/** «Speaker Volume» — количество выбранного товара */
function QtySlider() {
  const store = useStore(), id = store.ui.selectedID, qty = store.selectedItem?.qty ?? 1
  const drag = (e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    store.setQty(id, 1 + Math.round((1 - Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1)) * 9))
  }
  return <>
    <div class="qty-area">
      <span class="qty-scale" aria-hidden="true">{[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(n => <i key={n}>{n % 3 === 1 ? n : '·'}</i>)}</span>
      <div class="qty-track" role="slider" tabIndex={0} aria-label="Количество выбранного товара" aria-orientation="vertical" aria-valuemin={1} aria-valuemax={10} aria-valuenow={Math.min(qty, 10)}
        onPointerDown={e => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag(e) }}
        onPointerMove={e => { if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) drag(e) }}
        onKeyDown={e => { const by = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (by) { e.preventDefault(); store.setQty(id, qty + by) } }}>
        <i style={{ top: `calc((100% - 12px) * ${1 - Math.min(qty - 1, 9) / 9})` }} />
      </div>
    </div>
    <b>Кол-во</b>
  </>
}

function Finder() {
  const store = useStore(), { state, ui } = store
  const [open, setOpen] = useState({ buy: true, cart: true, due: false })
  const all = store.displayItems, buy = all.filter(i => !i.bought), cart = all.filter(i => i.bought)
  const due = state.autoSuggest ? store.dueSuggestions : []
  const index = Math.max(all.findIndex(i => i.id === ui.selectedID), 0)
  const folder = (id: keyof typeof open, title: string, count: number) => (
    <button type="button" class="press mac-row mac-folder" aria-expanded={open[id]} data-anchor={id === 'buy' ? 'folders' : undefined}
      onClick={() => { haptic(); setOpen({ ...open, [id]: !open[id] }) }}>
      <svg class={`disclosure ${open[id] ? 'open' : ''}`} viewBox="-1 -1 12 12" width={12} height={12} aria-hidden="true"><path d="M0 0L10 5L0 10Z" fill="none" stroke={INK} stroke-width="1.500" /></svg>
      <Pic name="folder" w={22} h={16} /><b>{title} ({count})</b></button>
  )
  return (
    <Window title="Список покупок" class="finder">
      <div class="finder-info"><span>{store.totalCount} предм.</span><span>{store.boughtCount} в корзине</span><span>{store.leftCount} осталось</span></div>
      <div class="finder-head"><u>Название</u><span>Кол-во</span></div>
      <div class="finder-body">
        <div class="finder-scroll page-scroll">
          {folder('buy', 'Купить', buy.length)}
          {open.buy && buy.map((item, i) => {
            const section = store.sectionHeader(buy, i)
            return [section && <SectionHeader key={`h-${section.id}-${i}`} section={section} />, <Row key={item.id} item={item} first={item === all[0]} />]
          })}
          {folder('cart', 'В корзине', cart.length)}
          {open.cart && cart.map(item => <Row key={item.id} item={item} first={item === all[0]} />)}
          {folder('due', 'Купить снова', due.length)}
          {open.due && <>
            {due.map(m => <button type="button" key={m.name} class="press mac-row mac-item" onClick={() => { haptic(); store.add(m.name) }}>
              <b class="mac-plus">+</b><Pic name="bag" w={16} h={15} /><span class="row-name">{m.name}</span><small>раз в {Math.round(interval(m) ?? 0)} дн</small></button>)}
            <button type="button" class="press mac-row mac-item" onClick={() => { haptic(); store.show({ isEditingMemory: true }) }}><Pic name="gear" w={16} h={16} /><u>Настроить «Купить снова»…</u></button>
          </>}
        </div>
        <div class="mac-scrollbar">
          <button type="button" class="press" aria-label="Предыдущий товар" onClick={() => { haptic(); store.moveSelection(-1) }}><Icon name="up" size={10} /></button>
          <i><i style={{ top: `calc((100% - 18px) * ${all.length > 1 ? index / (all.length - 1) : 0})` }} /></i>
          <button type="button" class="press" aria-label="Следующий товар" onClick={() => { haptic(); store.moveSelection(1) }}><Icon name="down" size={10} /></button>
        </div>
      </div>
      <div class="finder-buttons">
        <Button primary onClick={() => store.show({ isEditingMemory: true })}>Добавить</Button>
        <Button anchor="edit" onClick={() => store.edit(ui.selectedID)}>Изменить</Button>
        <Button anchor="done" onClick={() => store.finishShopping()}>Готово</Button>
      </div>
    </Window>
  )
}

function Row({ item, first }: { item: ShopItem; first: boolean }) {
  const store = useStore(), { selected, cost, drop, main } = useItemRow(item)
  return (
    <div class={`mac-row mac-item ${selected ? 'selected' : ''} ${item.bought ? 'bought' : ''}`} {...drop} data-anchor={first ? 'list' : undefined}>
      <button type="button" role="checkbox" aria-checked={item.bought} aria-label={`${item.name} — куплено`} class="press mac-check-area" data-anchor={first ? 'checkbox' : undefined}
        onClick={() => { haptic(); store.toggleBought(item.id) }}><i class={`mac-check big ${item.bought ? 'on' : ''}`} /></button>
      <div {...main} class="mac-item-main">
        <Pic name="bag" w={16} h={15} dark={selected} /><span class="row-name">{item.name}</span>
        <small><span>{item.qty} шт</span>{cost !== undefined && <span>{rub(cost)}</span>}</small>
      </div>
    </div>
  )
}

/** Скрепыш: кадры с оригинального листа */
function Clippy() {
  const store = useStore(), canvas = useRef<HTMLCanvasElement>(null)
  const play = useRef({ name: 'Greeting', start: Date.now(), frame: -1 }), sheet = useRef<HTMLImageElement>(undefined)
  const direction = useTipDirection(), { tip } = store.ui, said = useRef(false)
  const start = (name: string) => { play.current = { name, start: Date.now(), frame: -1 } }
  useEffect(() => {
    const img = new Image()
    img.onload = () => { sheet.current = img; play.current.frame = -1 }
    img.src = './mac/clippy.webp'
  }, [])
  useEffect(() => {
    if (tip !== undefined) { said.current = true; return start(direction ? `Gesture${direction}` : 'Explain') }
    if (said.current) start('IdleEyeBrowRaise')
    // то стучит по экрану, то машет — привлекает внимание
    const idle = ['GetAttention', 'Wave', 'IdleEyeBrowRaise', 'IdleSideToSide', 'IdleHeadScratch']
    const id = setInterval(() => start(idle[Math.floor(Math.random() * idle.length)]!), 7000)
    return () => clearInterval(id)
  }, [tip, direction])
  useFrames(1000 / 30, !store.windowOpen, () => {
    const c = canvas.current?.getContext('2d'), p = play.current, frames = CLIPPY[p.name]!
    if (!c || !sheet.current) return
    let t = Date.now() - p.start, frame = frames[frames.length - 1]![1]
    for (const [ms, f] of frames) { if (t < ms) { frame = f; break } t -= ms }
    if (frame === p.frame) return
    p.frame = frame
    c.clearRect(0, 0, 124, 93)
    c.drawImage(sheet.current, (frame % CLIPPY_COLS) * 124, Math.floor(frame / CLIPPY_COLS) * 93, 124, 93, 0, 0, 124, 93)
  })
  return (
    <div class="clippy" data-anchor="clippy">
      <button type="button" aria-label="Скрепыш — подсказать, что делают кнопки" onClick={() => { haptic(); store.showNextTip() }}><canvas ref={canvas} width={124} height={93} /></button>
      <AttentionBadge style={{ right: '-10px', top: '-20px' }} />
    </div>
  )
}
