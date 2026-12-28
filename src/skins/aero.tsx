// Скин Frutiger Aero: меню в стиле экрана приветствия Windows XP (AeroSkinView.swift)
import type { ComponentChildren, CSSProperties } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { rub, total } from '../logic'
import type { ShopItem } from '../logic'
import { AttentionBadge, useTipDirection } from '../ui/assistant'
import { backupActions } from '../ui/backup'
import { Icon, XPFlag } from '../ui/icons'
import type { IconName } from '../ui/icons'
import { useItemRow } from '../ui/item-row'
import { ProductTile } from '../ui/product-tile'
import { SectionHeader } from '../ui/section'
import { haptic } from '../winamp/parts'
import { AeroShopping } from './aero-shopping'
import { MSNBuddy } from './buddy'

/** Квадратная кнопка экрана входа: зелёная стрелка, синий «?» */
export function XPSquare({ icon, blue, size = 42, label, anchor, onClick }: { icon: IconName; blue?: boolean; size?: number; label: string; anchor?: string; onClick: () => void }) {
  return <button type="button" class={`press xp-square ${blue ? 'blue' : ''}`} style={{ '--size': `${size}px` } as CSSProperties} aria-label={label} data-anchor={anchor}
    onClick={() => { haptic(); onClick() }}><Icon name={icon} size={Math.round(size * 0.52)} weight={4.2} /></button>
}

export function AeroSkin() {
  const store = useStore()
  return (
    <main class="aero">
      {store.ui.isShopping ? <AeroShopping /> : <Menu />}
      {store.ui.msnPopup && <button type="button" class="msn-popup" onClick={() => store.show({ msnPopup: false })}>
        <span class="msn-title"><MSNBuddy width={14} height={16} />MSN Messenger<Icon name="x" size={10} weight={4} /></span>
        <span class="msn-body"><MSNBuddy width={34} height={40} /><span><b>geronimo сейчас:</b>Не в сети (ушёл за хлебом в 2001-м)</span></span>
      </button>}
    </main>
  )
}

function Menu() {
  const store = useStore(), { state, ui } = store
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const items = store.displayItems.filter(i => !query || i.name.toLowerCase().includes(query))
  const due = state.autoSuggest ? store.dueSuggestions : []
  const progress = store.totalCount ? store.boughtCount / store.totalCount : 0
  const menu = () => store.openMainMenu(backupActions(store)), cards = () => store.show({ isEditingMemory: true })
  const start = () => {
    haptic()
    if (store.selectedItem?.bought !== false) store.show({ selectedID: (store.displayItems.find(i => !i.bought) ?? store.displayItems[0])?.id })
    store.show({ isShopping: true, tip: undefined })
  }
  const tile = (title: string, icon: ComponentChildren, run: () => void, anchor?: string) => (
    <button type="button" class="press xp-panel action-tile" data-anchor={anchor} onClick={() => { haptic(); run() }}><span class="action-icon">{icon}</span><b>{title}</b></button>
  )
  const { verdict } = store
  return <>
    <header class="xp-band top"><XPFlag size={24} /><b>ShopAmp</b>
      <XPSquare icon="help" blue size={38} label="Справка" anchor="help" onClick={() => store.show({ showHelp: true })} />
      <XPSquare icon="menu" blue size={38} label="Меню" anchor="menu" onClick={menu} /></header>
    <div class="aero-page page-scroll">
      <div class="welcome"><div><h1>welcome</h1><p>Выберите товар, чтобы начать</p></div><Buddy /></div>
      <div class="search-row">
        <input value={search} placeholder="Найти товар" aria-label="Найти товар в списке" data-anchor="search" enterKeyHint="search" autocomplete="off" onInput={e => setSearch(e.currentTarget.value)} />
        <span data-anchor="editbar">
          <XPSquare icon="pencil" label="Изменить выбранный товар" onClick={() => store.edit(ui.selectedID)} />
          <XPSquare icon="left" blue label="Предыдущий товар" onClick={() => store.moveSelection(-1)} />
          <XPSquare icon="right" blue label="Следующий товар" onClick={() => store.moveSelection(1)} /></span>
      </div>
      <div class="player-row">
        <section class="wmp" data-anchor="player"><div class="wmp-body">
          <div class="wmp-title"><XPFlag size={14} /><span>Windows Media Player</span><b>▾ _ □ ✕</b></div>
          <div class="wmp-main">
            <div class="wmp-dial">
              <button type="button" class="press" aria-label="Предыдущий товар" onClick={() => { haptic(); store.moveSelection(-1) }}><Icon name="prev" size={13} /></button>
              <button type="button" class="press orb" aria-label="Начать покупки" onClick={start}><Icon name="play" size={20} /></button>
              <button type="button" class="press" aria-label="Следующий товар" onClick={() => { haptic(); store.moveSelection(1) }}><Icon name="next" size={13} /></button>
            </div>
            <div class="wmp-screen">
              <div><b>▶ PLAYING</b><b>✱ ☰</b></div>
              <output>{[store.boughtCount, store.totalCount].map(n => String(Math.min(n, 99)).padStart(2, '0')).join(':')}</output>
              <p>{store.selectedItem ? `${store.selectedItem.name} - ${store.selectedItem.qty} шт` : 'Список - пуст'}</p>
            </div>
          </div>
          <div class="wmp-bottom"><i class="wmp-progress"><i style={{ width: `max(${progress * 100}%, 6px)` }} /></i><i class="gloss"><Icon name="speaker" size={14} /></i></div>
        </div></section>
        <button type="button" class="press xp-panel about" onClick={() => { haptic(); store.show({ isEditingBudget: true }) }}>
          <b>Сводка</b><i class="xp-line" />
          <span>в списке<b>{store.totalCount}</b></span><span>куплено<b>{store.boughtCount}</b></span><span>осталось<b>{store.leftCount}</b></span>
          {store.hasPrices && <><span>корзина<b>{total(store.cartTotal)}</b></span><span>список<b>~{total(store.listTotal)}</b></span></>}
          {verdict.kind !== 'none' && <span class={verdict.kind === 'over' ? 'over' : ''}>{verdict.kind === 'over' ? 'перебор' : 'бюджет'}<b>{verdict.kind === 'over' ? `+${total(verdict.by)}` : total(state.tripBudget!)}</b></span>}
          <span>купить снова<b>{store.dueSuggestions.length}</b></span>
          <i class="xp-progress"><i style={{ width: `${Math.round(progress * 11) / 11 * 100}%` }} /></i>
        </button>
      </div>
      <div class="actions-row">
        {tile('Добавить', <span class="buddy-plus"><MSNBuddy width={32} height={34} /><i><Icon name="plus" size={10} weight={6} /></i></span>, cards, 'add')}
        {tile('Купить снова', <span class="disc"><Icon name="note" size={20} /></span>, () => store.addDue(), 'again')}
        {tile('Карточки', <img src="./food/food_shopping_bags.webp" width={34} height={34} alt="" />, cards, 'cards')}
        {tile('Меню', <ChatBubbles />, menu)}
      </div>
      <section class="xp-panel list-panel" data-anchor="list">
        <header><h2>Мой список</h2><small>нажмите ещё раз — карточка товара</small></header>
        {!state.items.length && <p>Список пуст — нажмите «Добавить»</p>}
        {items.map((item, i) => {
          const section = store.sectionHeader(items, i)
          return [section && <SectionHeader key={`h-${section.id}-${i}`} section={section} />, <Row key={item.id} item={item} />]
        })}
      </section>
      <section class="xp-panel due-panel">
        <header><h2>Купить снова</h2><XPSquare icon="gear" blue size={40} label="Настроить «Купить снова»" anchor="memory" onClick={cards} /></header>
        {due.length ? <div class="due-strip">{due.map(m => <button type="button" key={m.name} class="press" onClick={() => { haptic(); store.add(m.name) }}>
          <ProductTile name={m.name} size={46} /><b>{m.name}</b><small>+ добавить</small></button>)}</div>
          : <p>Сейчас ничего не заканчивается. ⚙ — задать, как часто вы покупаете товары.</p>}
      </section>
    </div>
    <footer class="xp-band bottom">
      <button type="button" class="start-button" data-anchor="start" onClick={start}><span><XPFlag size={22} />начать покупки</span></button>
      <button type="button" class="press aside" onClick={() => { haptic(); store.show({ isChoosingSkin: true }) }}>Чтобы сменить оформление,<br />нажмите <u>здесь</u></button>
    </footer>
  </>
}

function Row({ item }: { item: ShopItem }) {
  const store = useStore(), { selected, cost, drop, main } = useItemRow(item)
  return (
    <div class={`xp-row ${selected ? 'selected' : ''} ${item.bought ? 'bought' : ''}`} {...drop}>
      <div {...main} class="xp-row-main"><ProductTile name={item.name} size={38} dimmed={item.bought} />
        <span><span class="row-name">{item.name}</span><small>{item.bought ? `в корзине ✓${cost === undefined ? '' : ` · ${rub(cost)}`}` : store.qtyText(item)}</small></span></div>
      {selected && <XPSquare icon={item.bought ? 'undo' : 'check'} size={40} label={item.bought ? 'Вернуть в список' : 'Куплено'} onClick={() => store.toggleBought(item.id)} />}
    </div>
  )
}

const ChatBubbles = () => (
  <svg viewBox="0 0 44 36" width={42} height={34} aria-hidden="true">
    <defs><linearGradient id="c1" x2="0" y2="1"><stop stop-color="#E6FBFF" /><stop offset="1" stop-color="#7CD3F5" /></linearGradient><linearGradient id="c2" x2="0" y2="1"><stop stop-color="#BDEBFF" /><stop offset="1" stop-color="#3BA6E8" /></linearGradient></defs>
    <path d="M13 1H18A11 9 0 0 1 18 20H13L5 24L7 18A11 9 0 0 1 13 1Z" fill="url(#c1)" stroke="#0D3E91" stroke-opacity=".3" />
    <path d="M25 12H30A11 9.500 0 0 1 36 29L38 35L30 31H25A11 9.500 0 0 1 25 12Z" fill="url(#c2)" stroke="#0D3E91" stroke-opacity=".35" />
    <path d="M21 21.500H21.100M27.500 21.500H27.600M34 21.500H34.100" stroke="#fff" stroke-width="3.500" stroke-linecap="round" />
  </svg>
)

/** Человечек MSN: касание — подсказка, удержание — уведомление из 2001-го */
function Buddy() {
  const store = useStore(), direction = useTipDirection(), timer = useRef(0), held = useRef(false)
  useEffect(() => {
    if (!store.ui.msnPopup) return
    const id = setTimeout(() => store.show({ msnPopup: false }), 5000)
    return () => clearTimeout(id)
  }, [store.ui.msnPopup])
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <div class="aero-buddy" data-anchor="buddy">
      <button type="button" aria-label="Человечек MSN — подсказать, что делают кнопки"
        onPointerDown={() => { held.current = false; timer.current = window.setTimeout(() => { held.current = true; haptic(); store.show({ msnPopup: true }) }, 550) }}
        onPointerUp={() => clearTimeout(timer.current)} onPointerCancel={() => clearTimeout(timer.current)} onPointerLeave={() => clearTimeout(timer.current)}
        onClick={() => { if (held.current) return; haptic(); store.showNextTip() }}>
        <MSNBuddy width={64} height={76} animated lean={direction === 'Left' ? -10 : direction === 'Right' ? 10 : 0} /></button>
      <AttentionBadge style={{ right: '-12px', top: '-12px' }} />
    </div>
  )
}
