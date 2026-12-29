// Полка — режим покупок карточками, общий для скинов: вбок — листаем товары, смахнули вниз — товар в тележке.
// Нажали на тележку — на полке то, что в ней; смахнули вверх — товар вернулся в список.
// Скин задаёт только рисунок тележки и оформление (классы shelf-…)
import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { clamp, rub, total } from '../logic'
import type { ShopItem } from '../logic'
import { haptic } from '../winamp/parts'
import { Icon } from './icons'
import { Emoji } from './onebit'
import { FoodIcon } from './windows'

/** Сколько тянуть карточку, чтобы она упала; скорость броска, px/мс */
const PULL = 80, FLICK = 0.5

interface Touch { id: number; x: number; y: number; mode: '' | 'spin' | 'pull'; lastX: number; lastY: number; lastT: number; vx: number; vy: number }
interface Flight { key: number; item: ShopItem; back: boolean; pull: number }

/** back — тележка целиком, front — её передняя стенка: товары падают между ними; step — шаг между карточками */
export function Shelf({ back, front, words = { to: 'В тележку', at: 'в тележке' }, step = 178 }: { back: ComponentChildren; front: ComponentChildren; step?: number; words?: { to: string; at: string } }) {
  const store = useStore(), all = store.displayItems
  const left = all.filter(i => !i.bought), taken = all.filter(i => i.bought)
  const [opened, setOpened] = useState(false)
  const inCart = opened && taken.length > 0, items = inCart ? taken : left
  const [wanted, setWanted] = useState(() => Math.max(left.findIndex(i => i.id === store.ui.selectedID), 0))
  const index = clamp(wanted, 0, Math.max(items.length - 1, 0)), current = items[index]
  const [drag, setDrag] = useState<{ x: number; y: number }>()
  const [flights, setFlights] = useState<Flight[]>([])
  const touch = useRef<Touch | undefined>(undefined), moved = useRef(false), onButton = useRef(false), lastTaken = useRef<string | undefined>(undefined)
  const cartBox = useRef<HTMLButtonElement>(null), stage = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null)

  const go = (to: number, list = items) => {
    const next = clamp(to, 0, Math.max(list.length - 1, 0))
    setWanted(next)
    if (list[next]) store.show({ selectedID: list[next].id })
  }
  /** Текущий товар — в тележку или обратно; на его место встаёт соседний */
  const move = () => {
    if (!current) return
    haptic()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      setFlights(list => [...list, { key: performance.now(), item: current, back: inCart, pull: drag?.y ?? 0 }])
    if (!inCart) lastTaken.current = current.id
    store.setBought(current.id, !inCart)
    if (inCart && items.length === 1) {
      setOpened(false)
      go(store.displayItems.filter(i => !i.bought).findIndex(i => i.id === current.id), store.displayItems.filter(i => !i.bought))
    } else go(index, items.filter(i => i.id !== current.id))
  }
  const toggleCart = () => {
    haptic()
    if (!taken.length) return store.notify(`Пока пусто: смахните карточку вниз — и товар ${words.at}`)
    const next = inCart ? left : taken, wantedID = inCart ? store.ui.selectedID : lastTaken.current
    setOpened(!inCart)
    go(Math.max(next.findIndex(i => i.id === wantedID), 0), next)
  }
  const landed = (flight: Flight) => {
    setFlights(list => list.filter(f => f.key !== flight.key))
    if (!flight.back) cartBox.current?.animate([{ transform: 'none' }, { transform: 'translateY(7px) scale(1.05, .93)' }, { transform: 'translateY(-5px)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' })
  }

  /** Бросить жест: карточка возвращается на полку */
  const drop = () => { touch.current = undefined; moved.current = false; setDrag(undefined) }
  const down = (e: PointerEvent) => {
    moved.current = false
    onButton.current = !!(e.target as Element).closest('.shelf-move') // карточка может ещё ехать, и кнопка уйдёт из-под пальца
    if (!items.length || !e.isPrimary || e.button) return
    touch.current = { id: e.pointerId, x: e.clientX, y: e.clientY, mode: '', lastX: e.clientX, lastY: e.clientY, lastT: e.timeStamp, vx: 0, vy: 0 }
  }
  const pull = (e: PointerEvent) => {
    const t = touch.current
    if (!t || t.id !== e.pointerId) return
    if (e.type === 'pointermove' && e.pointerType === 'mouse' && !e.buttons) return drop() // кнопку отпустили за пределами окна
    const dx = e.clientX - t.x, dy = e.clientY - t.y, dt = e.timeStamp - t.lastT
    if (!t.mode && Math.max(Math.abs(dx), Math.abs(dy)) > 8) {
      t.mode = Math.abs(dx) >= Math.abs(dy) ? 'spin' : 'pull'
      moved.current = true
      if (e.type === 'pointermove') stage.current?.setPointerCapture(e.pointerId)
    }
    if (!t.mode) return
    if (dt > 0) {
      t.vx = t.vx * 0.4 + (e.clientX - t.lastX) / dt * 0.6
      t.vy = t.vy * 0.4 + (e.clientY - t.lastY) / dt * 0.6
      t.lastX = e.clientX
      t.lastY = e.clientY
      t.lastT = e.timeStamp
    }
    if (t.mode === 'spin') {
      const edge = (dx > 0 && index === 0) || (dx < 0 && index === items.length - 1)
      setDrag({ x: edge ? dx * 0.3 : dx, y: 0 })
    } else {
      // дальше порога карточка тянется туже, чтобы не уехала за тележку целиком
      const pulled = Math.abs(dy) > PULL ? Math.sign(dy) * (PULL + (Math.abs(dy) - PULL) * 0.35) : dy
      setDrag({ x: 0, y: (dy > 0) === inCart ? dy * 0.15 : pulled })
    }
  }
  const up = (e: PointerEvent) => {
    const t = touch.current
    if (!t || t.id !== e.pointerId) return
    if (!t.mode && e.type === 'pointerup') pull(e) // рывок быстрее, чем пришло движение
    touch.current = undefined
    setDrag(undefined)
    setTimeout(() => { moved.current = false }) // клик после свайпа уже пропущен
    if (!t.mode || e.type === 'pointercancel') return
    // палец остановился перед отпусканием — это уже не бросок
    const flick = e.timeStamp - t.lastT < 80, dx = e.clientX - t.x, dy = (e.clientY - t.y) * (inCart ? -1 : 1), vy = t.vy * (inCart ? -1 : 1)
    if (t.mode === 'pull') {
      if (dy > PULL || (flick && dy > 24 && vy > FLICK)) move()
      return
    }
    const far = Math.round(dx / step), one = flick && Math.abs(t.vx) > 0.3 ? Math.sign(dx) : 0
    if (far || one) { haptic(); go(index - (far || one)) }
  }
  // движение и отпускание ловим во всём окне: палец или мышь легко уходят за край полки
  const gesture = useRef({ pull, up, drop })
  gesture.current = { pull, up, drop }
  useEffect(() => {
    const move = (e: PointerEvent) => gesture.current.pull(e), end = (e: PointerEvent) => gesture.current.up(e), lost = () => gesture.current.drop()
    addEventListener('pointermove', move)
    addEventListener('pointerup', end)
    addEventListener('pointercancel', end)
    addEventListener('blur', lost)
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', end)
      removeEventListener('pointercancel', end)
      removeEventListener('blur', lost)
    }
  }, [])
  const keys = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget || !current) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') go(index + (e.key === 'ArrowRight' ? 1 : -1))
    else if (e.key === (inCart ? 'ArrowUp' : 'ArrowDown')) move()
    else if (e.key === 'Enter') store.edit(current.id)
    else return
    e.preventDefault()
  }

  // лента сверху едет за текущим товаром
  useLayoutEffect(() => {
    const box = strip.current, icon = box?.querySelector<HTMLElement>('[aria-current=true]')
    if (box && icon) box.scrollTo({ left: icon.offsetLeft - (box.clientWidth - icon.offsetWidth) / 2, behavior: 'smooth' })
  }, [current?.id])

  const section = current && store.isGrouped ? store.section(current.name) : undefined
  const ready = drag && Math.abs(drag.y) > PULL && (drag.y < 0) === inCart
  return (
    <div class={`shelf ${inCart ? 'in-cart' : ''}`}>
      <div class="shelf-strip" ref={strip}>
        {[...left, ...taken].map(item => (
          <button type="button" key={item.id} class={item.bought ? 'bought' : ''} aria-current={item.id === current?.id} aria-label={`${item.name}${item.bought ? `, ${words.at}` : ''}`}
            onClick={() => { haptic(); setOpened(item.bought); const list = item.bought ? taken : left; go(list.indexOf(item), list) }}>
            <FoodIcon name={item.name} size={30} />{item.bought && <i><Icon name="check" size={9} weight={4} /></i>}</button>))}
      </div>
      <p class="shelf-title">{inCart ? `Уже ${words.at}` : section ? <><Emoji>{section.emoji}</Emoji> {section.title}</> : left.length ? 'На полке' : ''}</p>
      <div ref={stage} class={`shelf-stage ${drag ? 'dragging' : ''}`} role="group" tabIndex={0} aria-label={inCart ? `Товары ${words.at}: вверх — вернуть в список` : `Товары на полке: вниз — ${words.to.toLowerCase()}`}
        onPointerDown={down} onKeyDown={keys}>
        {!items.length && <div class="shelf-empty">{all.length ? <><b>Всё {words.at}!</b>Можно на кассу</> : <><b>Список пуст</b>Вернитесь в меню и добавьте товары</>}</div>}
        {items.map((item, i) => {
          const d = i - index + (drag?.x ?? 0) / step, far = Math.abs(d), center = i === index
          return Math.abs(i - index) < 4 && (
            <div key={item.id} class={`shelf-card ${center ? 'current' : ''}`} aria-hidden={!center}
              style={{ transform: `translate(${d * step}px, ${center ? drag?.y ?? 0 : 0}px) scale(${1 - Math.min(far, 2) * 0.2})`, filter: `brightness(${1 - Math.min(far, 2) * 0.1})`, zIndex: 9 - Math.abs(i - index) }}
              onClick={() => { if (moved.current) return; if (center && onButton.current) return move(); haptic(); if (center) store.edit(item.id); else go(i) }}>
              <Card item={item} />
              {center && <button type="button" class="press shelf-move" onClick={e => { e.stopPropagation(); if (!moved.current) move() }}>
                <Icon name={inCart ? 'undo' : 'cart'} size={15} />{inCart ? 'Вернуть' : words.to}</button>}
            </div>)
        })}
      </div>
      <button type="button" ref={cartBox} class={`shelf-cart ${ready && !inCart ? 'ready' : ''}`} aria-pressed={inCart} onClick={toggleCart}
        aria-label={inCart ? 'Назад к полке' : `${words.at}: ${taken.length} из ${all.length}. Посмотреть товары`}>
        <span class="shelf-basket">
          {back}
          <span class="shelf-goods">{taken.filter(i => !flights.some(f => f.item.id === i.id)).slice(-3).map(i => <FoodIcon key={i.id} name={i.name} size={32} />)}</span>
          {flights.map(f => <FlyingCard key={f.key} flight={f} stage={stage} onLand={() => landed(f)} />)}
          {front}
        </span>
        <span class="shelf-sum"><b>{store.hasPrices ? total(store.cartTotal) : `${taken.length} из ${all.length}`}</b>
          <small>{inCart ? '‹ назад к полке' : store.verdictText || (store.hasPrices ? `${taken.length} из ${all.length} ${words.at}` : words.at)}</small></span>
      </button>
    </div>
  )
}

function Card({ item }: { item: ShopItem }) {
  const store = useStore(), cost = store.cost(item)
  return <><FoodIcon name={item.name} size={104} /><b class={`shelf-name ${item.name.length > 24 ? 'long' : ''}`}>{item.name}</b><span class="shelf-info">{item.qty} шт{cost !== undefined && ` · ${rub(cost)}`}</span></>
}

/** Отпущенная карточка: падает в тележку или улетает обратно в список */
function FlyingCard({ flight, stage, onLand }: { flight: Flight; stage: { current: HTMLElement | null }; onLand: () => void }) {
  const card = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = card.current!, to = el.getBoundingClientRect(), from = stage.current!.getBoundingClientRect()
    // карточка лежит в корзине, начинаем с того места, где её отпустили
    const x = from.left + from.width / 2 - (to.left + to.width / 2), y = from.top + from.height / 2 - (to.top + to.height / 2)
    const animation = el.animate(flight.back
      ? [{ transform: `translate(${x}px, ${y + flight.pull}px)` }, { transform: `translate(${x}px, ${y - from.height / 2}px) scale(.3)`, opacity: 0 }]
      : [{ transform: `translate(${x}px, ${y + flight.pull}px)` }, { transform: `translate(0, ${-to.height * 0.27}px) rotate(5deg) scale(.24)`, offset: 0.75 }, { transform: 'rotate(9deg) scale(.2)' }],
      { duration: 340, easing: flight.back ? 'ease-out' : 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' })
    animation.onfinish = onLand
    return () => { animation.onfinish = null; animation.cancel() }
  }, [])
  return <span class="shelf-card flying-card" ref={card} aria-hidden="true"><Card item={flight.item} /></span>
}
