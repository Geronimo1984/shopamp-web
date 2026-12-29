// Скин «Симс»: страница thesims2.ea.com (2010) на оригинальной графике сайта (SimsSkinView.swift)
import type { ComponentChildren, CSSProperties } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { SIMS_DISHES } from '../art'
import { rub, total } from '../logic'
import type { ShopItem } from '../logic'
import { AttentionBadge, useTipDirection } from '../ui/assistant'
import { useItemRow } from '../ui/item-row'
import { Icon, Plumbob } from '../ui/icons'
import type { IconName } from '../ui/icons'
import { SectionHeader } from '../ui/section'
import { FoodIcon } from '../ui/windows'
import { haptic, useFrames } from '../winamp/parts'
import { SimsShopping } from './sims-shopping'

const Img = ({ name, w, h }: { name: string; w: number; h: number }) => <img src={`./sims/${name}.webp`} width={w} height={h} alt="" draggable={false} />
const Tap = ({ class: cls = '', label, onClick, children }: { class?: string; label?: string; onClick: () => void; children: ComponentChildren }) =>
  <button type="button" class={`press ${cls}`} aria-label={label} onClick={() => { haptic(); onClick() }}>{children}</button>

export const SimsSkin = () => useStore().ui.isShopping ? <SimsShopping /> : <SimsPage />

function SimsPage() {
  const store = useStore(), { state } = store
  const cards = () => store.show({ isEditingMemory: true }), help = () => store.show({ showHelp: true }), skins = () => store.show({ isChoosingSkin: true })
  const budget = () => store.show({ isEditingBudget: true })
  const memory = Object.values(state.memory), due = state.autoSuggest ? store.dueSuggestions : []
  const recent = memory.filter(m => m.purchases.length).sort((a, b) => Math.max(...b.purchases) - Math.max(...a.purchases)).slice(0, 4)
  const favourite = memory.filter(m => m.purchases.length).sort((a, b) => b.purchases.length - a.purchases.length).slice(0, 3)
  const items = store.displayItems
  const mood = store.totalCount ? store.boughtCount / store.totalCount : 1

  /** Ширины плиток — в пикселях оригинала: подряд изогнутая полоса сверху непрерывна */
  const tiles: [number, number, string, string, () => void][] = [
    [3, 73, 'Порядок', 'order', () => store.toggle('sortBought')], [4, 83, 'Добавить', 'add', cards], [5, 74, 'Снова', 'again', () => store.addDue()],
    [6, 84, 'Карточки', 'memory', cards], [7, 83, 'Скины', 'skins', skins], [8, 62, 'Справка', 'help', help],
  ]
  return (
    <main class="sims">
      <div class="sims-page page-scroll full-page">
        <nav class="sims-nav">{tiles.map(([n, width, title, anchor, run], i) => (
          <button type="button" key={n} data-anchor={anchor} style={{ flex: `${width} 0 0`, '--delay': `${i * 0.32}s` } as CSSProperties} onClick={() => { haptic(); run() }}>
            <span class="tile-picture"><img src={`./sims/nav${n}.webp`} alt="" /><i class="tile-glow" /><img class="tile-icon" src={`./sims/nav${n}_icon.webp`} alt="" /><Icon name="sparkle" size={12} /></span>
            <b>{title}</b></button>))}</nav>

        <section class="sims-banner">
          <SimsLogo />
          <div class="banner-text"><h1>ПОРА ЗА<br />ПОКУПКАМИ!</h1>
            <b><Plumbob mood={mood} width={13} height={21} />{!store.totalCount ? 'Список пуст' : store.leftCount ? `Осталось ${store.leftCount} из ${store.totalCount}` : 'Всё куплено!'}</b></div>
          <span class="shelf-basket" aria-hidden="true"><img src="./sims/store_cart.webp" alt="" />
            <span class="shelf-goods">{items.filter(i => i.bought).slice(-3).map(i => <FoodIcon key={i.id} name={i.name} size={32} />)}</span>
            <img src="./sims/store_cart_front.webp" alt="" /></span>
          <button type="button" class="press go-store" data-anchor="store" onClick={() => { haptic(); store.show({ isShopping: true, tip: undefined }) }}><Icon name="cart" size={18} />Начать покупки</button>
          <FlyingPlumbob />
        </section>

        <section class="sims-join">
          <header class="pod-title"><Img name="icon_people" w={30} h={31} /><h2>Список покупок</h2>
            <Tap class="stamp" onClick={budget}>{store.hasPrices ? `Корзина: ${total(store.cartTotal)}!` : `В корзине: ${store.boughtCount}!`}</Tap></header>
          {store.verdictText && <Tap class={`sims-budget ${store.verdict.kind}`} onClick={budget}>Бюджет {total(state.tripBudget ?? 0)}: {store.verdictText}</Tap>}
          {!items.length && <p>* Пока пусто — нажмите «Добавить» в меню</p>}
          {items.map((it, i) => {
            const section = store.sectionHeader(items, i)
            return [section && <SectionHeader key={`h-${section.id}-${i}`} section={section} />, <Row key={it.id} item={it} first={!i} />]
          })}
          <footer><Tap class="sims-add" onClick={cards}>+ Добавить</Tap><Tap class="yellow" onClick={() => store.finishShopping()}>Закончить покупки</Tap></footer>
        </section>

        <button type="button" class="press dish-poster" data-anchor="dishes" onClick={() => { haptic(); if (due.length) store.addDue(); else cards() }}>
          <span class="pod-title"><Img name="trophy" w={22} h={24} /><b>Купить снова</b><span class="yellow">{due.length ? `добавить ${due.length} ›` : 'настроить ›'}</span></span>
          <DishShow />
          <span class="center">{due.length ? `Заканчиваются: ${due.map(m => m.name).join(', ')}. Нажмите — добавим в список.` : 'Ничего не заканчивается. Нажмите, чтобы задать, как часто покупаете товары.'}</span>
        </button>

        <section class="sims-news">
          <div>
            <header class="pod-title"><Img name="icon_typewriter" w={30} h={29} /><h2>Новости</h2></header>
            <b>{new Date().toLocaleDateString('ru', { weekday: 'long', day: 'numeric', month: 'long' })}</b>
            <p>Всего покупок: {memory.reduce((n, m) => n + m.purchases.length, 0)}<br />Регулярных товаров: {store.regulars.length}</p>
            {favourite.length > 0 && <Tap class="news-favourite" label={`Добавить любимое: ${favourite.map(m => m.name).join(', ')}`} onClick={() => favourite.forEach(m => store.add(m.name))}>
              <span>{favourite.map(m => <FoodIcon key={m.name} name={m.name} size={32} />)}</span>+ Любимое в список</Tap>}
          </div>
          <div class="news-side">
            <b>Недавно куплено:</b>
            {!recent.length && <p>пока ничего</p>}
            {recent.map(m => <Tap key={m.name} class="yellow" label={`Добавить: ${m.name}`} onClick={() => store.add(m.name)}><span>::</span>{m.name}</Tap>)}
          </div>
        </section>
        <footer class="sims-footer">
          <div>{['scs', 'mysims', 'animals', 'thesims3', 'ea', 'esrb'].map(n => <img key={n} src={`./sims/footer_${n}.webp`} alt="" loading="lazy" />)}</div>
          <p>Этот сайт требует ShopAmp 1.0<br />©2026 ShopAmp. Все покупки защищены.</p>
        </footer>
      </div>
    </main>
  )
}

function Row({ item, first }: { item: ShopItem; first: boolean }) {
  const store = useStore(), { selected, cost, drop, main } = useItemRow(item)
  const round = (icon: IconName, cls: string, label: string, run: () => void) => <Tap class={`round ${cls}`} label={label} onClick={run}><i><Icon name={icon} size={17} weight={4} /></i></Tap>
  return (
    <div class={`sims-row ${selected ? 'selected' : ''} ${item.bought ? 'bought' : ''}`} {...drop} data-anchor={first ? 'list' : undefined}>
      <div {...main} class="sims-row-main"><span>*</span><FoodIcon name={item.name} size={30} /><span class="row-name">{item.name}</span>
        <small>{item.bought ? '✓' : `${item.qty} шт`}{!item.bought && cost !== undefined && <span>{rub(cost)}</span>}</small></div>
      {round('pencil', 'edit', `Изменить: ${item.name}`, () => store.edit(item.id))}
      {round(item.bought ? 'undo' : 'check', item.bought ? 'back' : 'buy', item.bought ? `Вернуть: ${item.name}` : `Куплено: ${item.name}`, () => store.toggleBought(item.id))}
    </div>
  )
}

/** Шайба The Sims 2: вокруг пламбоба пульсирует сияние и кружит искорка, по глянцу бежит блик */
const SimsLogo = () => (
  <div class="sims-logo"><img src="./sims/logo_puck.webp" width={104} height={104} alt="The Sims 2" /><i class="logo-glow" /><span class="logo-orbit"><Icon name="sparkle" size={7} /></span><i class="logo-sweep" /></div>
)

/** Витрина блюд: тарелки едут по кругу, над центральной поднимается пар */
function DishShow() {
  const store = useStore(), box = useRef<HTMLSpanElement>(null)
  const count = SIMS_DISHES.length
  useFrames(1000 / 40, !store.windowOpen, t => {
    const el = box.current
    if (!el) return
    const step = t / 2.2, index = Math.floor(step), part = Math.min((step - index) / 0.35, 1)
    const move = part * part * (3 - 2 * part), ready = move >= 1, center = index % count
    const plates = el.querySelectorAll<HTMLElement>('.plate')
    plates.forEach((plate, i) => {
      const k = ((i - center + count + 3) % count) - 3, pos = k - move + 1, far = Math.abs(pos)
      const seen = k >= -2 && k <= 2 && far < 2.3
      plate.style.display = seen ? '' : 'none'
      if (!seen) return
      plate.style.transform = `translate(${pos * 92}px, ${far * 6 + (far < 0.3 ? Math.sin(t * 3) * 2 : 0)}px) scale(${1 - Math.min(far, 2) * 0.29})`
      plate.style.opacity = String(1 - Math.min(far / 2.3, 1))
      plate.style.zIndex = String(5 - Math.round(far * 2))
    })
    const name = el.querySelector<HTMLElement>('.dish-name')!, steam = el.querySelector<SVGElement>('.steam')!
    name.style.opacity = steam.style.opacity = ready ? '1' : '0'
    if (ready && name.textContent !== SIMS_DISHES[center]) name.textContent = SIMS_DISHES[center]!
    steam.querySelectorAll('path').forEach((path, j) => {
      let d = ''
      for (let y = 46; y >= 0; y -= 4) {
        const k = (46 - y) / 46
        d += `${d ? 'L' : 'M'}${(15 + j * 15 + Math.sin(t * 3 + j * 2 + k * 6) * 5 * k).toFixed(1)} ${y}`
      }
      path.setAttribute('d', d)
    })
  })
  return useMemo(() => (
    <span class="dish-show" ref={box} aria-hidden="true">
      {SIMS_DISHES.map((_, i) => <img key={i} class="plate" src={`./sims/food_${i}.webp`} width={104} height={104} alt="" style={{ display: 'none' }} />)}
      <svg class="steam" viewBox="0 0 60 46" width={60} height={46}><linearGradient id="steam" gradientUnits="userSpaceOnUse" x1="0" y1="46" x2="0" y2="0"><stop stop-color="#fff" stop-opacity=".75" /><stop offset="1" stop-color="#fff" stop-opacity="0" /></linearGradient>
        {[0, 1, 2].map(i => <path key={i} fill="none" stroke="url(#steam)" stroke-width="3" stroke-linecap="round" />)}</svg>
      {[[30, 20], [70, 25], [62, 75], [36, 70]].map(([x, y], i) => <i key={i} class="twinkle" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 0.43}s` }}><Icon name="sparkle" size={12} /></i>)}
      <span class="dish-name" />
    </span>
  ), [])
}

/** Помощник скина: летающий пламбоб в углу экрана, наклоняется к кнопке, о которой говорит */
function FlyingPlumbob() {
  const store = useStore(), direction = useTipDirection()
  const [angry, setAngry] = useState(false), taps = useRef<number[]>([])
  useEffect(() => {
    if (!angry) return
    const id = setTimeout(() => setAngry(false), 4000)
    return () => clearTimeout(id)
  }, [angry])
  /** Три быстрых нажатия — пасхалка */
  const tap = () => {
    haptic()
    const now = Date.now()
    taps.current = [...taps.current.filter(t => now - t < 1200), now]
    if (taps.current.length < 3) return store.showNextTip()
    taps.current = []
    store.show({ tip: undefined })
    setAngry(true)
    store.notify('Настроение geronimo: −50 «Оскорбление чувств верующих»')
  }
  return (
    <div class="flying" data-anchor="plumbob">
      <button type="button" class={angry ? 'angry' : ''} aria-label="Пламбоб — подсказать, что делают кнопки" onClick={tap}>
        <span style={{ transform: `rotate(${direction === 'Left' ? -18 : direction === 'Right' ? 18 : 0}deg)` }}><Plumbob mood={angry ? 0 : 1} width={30} height={50} /></span><i /></button>
      <AttentionBadge style={{ right: '-12px', top: '-22px' }} />
    </div>
  )
}
