// Режим покупок — экран приветствия Windows XP (AeroShoppingView.swift).
// Барабан крутится свайпом вверх-вниз; свайп товара вправо — в корзину, влево — обратно
import { useEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { clamp, rub, total } from '../logic'
import type { ShopItem } from '../logic'
import { Icon, XPFlag } from '../ui/icons'
import { ProductTile } from '../ui/product-tile'
import { haptic } from '../winamp/parts'

const ROW = 80, SWIPE = 30
/** К краям строки «сжимаются», как на цилиндре */
const offset = (d: number) => Math.sin(clamp(d * 0.38, -1.45, 1.45)) / 0.38 * ROW
/** За краями списка барабан тянется с сопротивлением */
const rubber = (x: number, max: number) => x < 0 ? -(Math.pow(-x, 0.7)) * 0.5 : x > max ? max + Math.pow(x - max, 0.7) * 0.5 : x

/** На барабане некупленные всегда впереди, купленные — в конце */
const drumOrder = (items: ShopItem[]) => [...items.filter(i => !i.bought), ...items.filter(i => i.bought)]

export function AeroShopping() {
  const store = useStore(), items = drumOrder(store.displayItems), { selectedID } = store.ui
  const done = store.totalCount > 0 && store.leftCount === 0
  const current = items.find(i => i.id === selectedID) ?? items[0]
  const section = !done && store.isGrouped && current ? store.section(current.name) : undefined
  return <>
    <header class="xp-band top" />
    <div class="shopping">
      <aside class="welcome-column">
        <XPFlag size={34} /><h1>{done ? 'готово!' : 'welcome'}</h1>
        <p>{done ? <>Всё в корзине.<br />Можно на кассу</> : <>Крутите<br />барабан.<br />Вправо —<br />в корзину,<br />влево — назад</>}</p>
        {section && <div key={section.id} class="now-section"><small>{section.dishID ? 'блюдо' : 'отдел'}</small><span class="emoji">{section.emoji}</span><b>{section.title}</b></div>}
        <small>{store.boughtCount} из {store.totalCount} в корзине</small>
        {store.hasPrices && <><strong>{total(store.cartTotal)}</strong><small>из ~{total(store.listTotal)}</small></>}
      </aside>
      <i class="xp-line vertical" />
      <Drum items={items} />
    </div>
    <footer class="xp-band bottom">
      <button type="button" class="press finish" onClick={() => { haptic(); store.finishShopping(); store.show({ isShopping: false }) }}><i><Icon name="power" size={16} /></i>Закончить покупки</button>
      <button type="button" class="press aside" onClick={() => { haptic(); store.show({ isShopping: false }) }}>Чтобы добавить товар,<br />вернитесь <u>в меню</u></button>
    </footer>
  </>
}

function Drum({ items }: { items: ShopItem[] }) {
  const store = useStore(), box = useRef<HTMLDivElement>(null)
  const indexOf = (id?: string) => items.findIndex(i => i.id === id)
  const [wheel, setWheel] = useState(() => {
    // открываем на выбранном товаре, а если он уже куплен — на первом некупленном
    const index = Math.max(indexOf(store.ui.selectedID), 0)
    return items[index]?.bought ? 0 : index
  })
  const [swipe, setSwipe] = useState<{ id: string; x: number }>()
  const [grabbed, setGrabbed] = useState(false), [hint, setHint] = useState(false)
  const position = useRef(wheel), frame = useRef(0)
  const touch = useRef<{ id: number; x: number; y: number; wheel: number; mode: '' | 'spin' | 'swipe'; item?: ShopItem; lastY: number; lastT: number; speed: number } | undefined>(undefined)

  const move = (to: number) => { position.current = to; setWheel(to) }
  /** Пружина до товара */
  const spin = (to: number) => {
    cancelAnimationFrame(frame.current)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return move(to)
    let speed = 0, last = performance.now()
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.032)
      last = t
      speed += ((to - position.current) * 150 - speed * 20) * dt
      const next = position.current + speed * dt
      if (Math.abs(to - next) < 0.003 && Math.abs(speed) < 0.02) return move(to)
      move(next)
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }
  useEffect(() => {
    const item = items[position.current]
    if (item && item.id !== store.ui.selectedID) store.show({ selectedID: item.id })
    return () => cancelAnimationFrame(frame.current)
  }, [])
  useEffect(() => {
    if (!hint) return
    const id = setTimeout(() => setHint(false), 3000)
    return () => clearTimeout(id)
  }, [hint])
  // порядок списка изменился (вернули товар, удалили) — барабан снова на выбранном товаре
  const ids = items.map(i => i.id).join()
  useEffect(() => {
    if (touch.current || !items.length) return
    const found = indexOf(store.ui.selectedID), target = found >= 0 ? found : clamp(Math.round(position.current), 0, items.length - 1)
    if (found < 0) store.show({ selectedID: items[target]!.id })
    if (target !== position.current) spin(target)
  }, [ids])

  const mark = (item: ShopItem, bought: boolean) => {
    if (item.bought === bought) return
    haptic()
    const index = indexOf(item.id)
    store.setBought(item.id, bought)
    if (!bought || store.ui.selectedID !== item.id || !store.leftCount) return
    // купленный упал в конец — на его место встаёт следующий, барабан остаётся где был
    const next = Math.min(index, store.leftCount - 1)
    select(next, drumOrder(store.displayItems)[next]!.id)
  }
  const select = (index: number, id = items[index]!.id) => { store.show({ selectedID: id }); spin(index) }
  /** Товар под пальцем */
  const itemAt = (clientY: number) => {
    const r = box.current!.getBoundingClientRect(), y = clientY - r.top - r.height / 2
    return items.map((item, i) => ({ item, d: i - position.current })).filter(x => Math.abs(x.d) < 4.5)
      .sort((a, b) => Math.abs(offset(a.d) - y) - Math.abs(offset(b.d) - y))[0]?.item
  }

  const down = (e: PointerEvent) => {
    if (!items.length || !e.isPrimary || e.button || (e.target as HTMLElement).closest('button')) return
    cancelAnimationFrame(frame.current)
    box.current!.setPointerCapture(e.pointerId)
    touch.current = { id: e.pointerId, x: e.clientX, y: e.clientY, wheel: position.current, mode: '', item: itemAt(e.clientY), lastY: e.clientY, lastT: e.timeStamp, speed: 0 }
  }
  const drag = (e: PointerEvent) => {
    const t = touch.current
    if (!t || t.id !== e.pointerId) return
    const dx = e.clientX - t.x, dy = e.clientY - t.y
    // направление решает: по вертикали — крутим барабан, вбок — отмечаем товар
    if (!t.mode && Math.max(Math.abs(dx), Math.abs(dy)) > 8) {
      t.mode = Math.abs(dy) >= Math.abs(dx) ? 'spin' : 'swipe'
      if (t.mode === 'spin') setGrabbed(true)
    }
    if (t.mode === 'spin') {
      const dt = e.timeStamp - t.lastT
      if (dt > 0) t.speed = t.speed * 0.4 + (e.clientY - t.lastY) / dt * 0.6
      t.lastY = e.clientY
      t.lastT = e.timeStamp
      const before = Math.round(position.current)
      move(rubber(t.wheel - dy / ROW, items.length - 1))
      const now = Math.round(position.current)
      if (now !== before && items[now]) { haptic(); store.show({ selectedID: items[now].id }) }
    } else if (t.mode === 'swipe' && t.item) setSwipe({ id: t.item.id, x: clamp(dx * 0.5, -60, 60) })
  }
  const up = (e: PointerEvent) => {
    const t = touch.current
    if (!t || t.id !== e.pointerId) return
    touch.current = undefined
    setGrabbed(false)
    setSwipe(undefined)
    const cancelled = e.type === 'pointercancel', dx = e.clientX - t.x
    if (t.mode === 'spin' || cancelled) {
      // инерция броска и защёлкивание на ближайшем товаре
      const fling = e.timeStamp - t.lastT > 80 ? 0 : t.speed * 250 / ROW
      return select(clamp(Math.round(position.current - fling * 0.6), 0, items.length - 1))
    }
    if (t.mode === 'swipe') {
      if (t.item && Math.abs(dx) > SWIPE) mark(t.item, dx > 0)
      return
    }
    if (!t.item) return
    if (t.item.id === store.ui.selectedID) { store.edit(t.item.id); spin(indexOf(t.item.id)) } else { haptic(); select(indexOf(t.item.id)) }
  }
  const keys = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget || !items.length) return
    const index = Math.max(indexOf(store.ui.selectedID), 0), item = items[index]!
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') select(clamp(index + (e.key === 'ArrowDown' ? 1 : -1), 0, items.length - 1))
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') mark(item, e.key === 'ArrowRight')
    else if (e.key === 'Enter') store.edit(item.id)
    else return
    e.preventDefault()
  }
  return (
    <div class="drum" ref={box} role="group" aria-label="Список покупок: стрелки вверх и вниз — товар, вправо — в корзину" tabIndex={0}
      onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onKeyDown={keys}>
      {items.length ? <i class="drum-window" /> : <p class="drum-empty">Список пуст.<br />Вернитесь в меню и добавьте товары</p>}
      {items.map((item, index) => {
        const d = index - wheel, far = Math.abs(d)
        return far < 4.5 && (
          <div key={item.id} class="drum-row" style={{ transform: `perspective(600px) translateY(${offset(d)}px) rotateX(${-d * 22}deg) scale(${1 - Math.min(far, 3) * 0.06})`, opacity: 1 - Math.min(far / 3.6, 1) * 0.85, zIndex: 9 - Math.round(far * 2) }}>
            <DrumRow item={item} x={swipe?.id === item.id ? swipe.x : 0} onBuy={() => mark(item, true)} onHint={() => setHint(true)} /></div>)
      })}
      <i class="drum-shade" />
      {grabbed && <span class="drum-ticks">{[1, 2, 3, 4, 5, 6, 7].map(n => <i key={n} />)}</span>}
      {hint && <div class="xp-hint" role="status"><i class="info">i</i><span><b>Как отмечать покупки</b>Крутите барабан вверх-вниз. Смахните товар вправо — он в корзине, влево — вернётся в список. Зелёная стрелка — тоже в корзину.</span></div>}
    </div>
  )
}

function DrumRow({ item, x, onBuy, onHint }: { item: ShopItem; x: number; onBuy: () => void; onHint: () => void }) {
  const store = useStore(), selected = item.id === store.ui.selectedID, cost = store.cost(item), { verdict } = store
  return (
    <div class={`drum-item ${item.bought ? 'bought' : ''} ${x ? 'swiping' : ''}`} style={{ transform: `translateX(${x}px)` }}>
      <ProductTile name={item.name} size={46} dimmed={item.bought} />
      <div>
        <div class="drum-name"><span class="row-name">{item.name}</span>
          {selected && verdict.kind === 'over' && <button type="button" class="over-tag" onClick={() => store.show({ isEditingBudget: true })}>перебор ~{total(verdict.by)}</button>}</div>
        {selected && !item.bought ? <div class="drum-buttons"><span>{store.qtyText(item)}</span>
          <button type="button" class="press xp-square" aria-label="В корзину" onClick={onBuy}><Icon name="right" size={16} weight={4.2} /></button>
          <button type="button" class="press xp-square blue" aria-label="Как отмечать покупки" onClick={() => { haptic(); onHint() }}><Icon name="help" size={16} weight={4.2} /></button></div>
          : <small>{item.bought ? `в корзине ✓${cost === undefined ? '' : ` · ${rub(cost)}`}` : `${store.qtyText(item)} · смахните вправо`}</small>}
      </div>
    </div>
  )
}
