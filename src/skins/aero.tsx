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
  const tile = (title: string, icon: ComponentChildren, run: () => void, anchor: string, badge = 0) => (
    <button type="button" class="press xp-panel action-tile" data-anchor={anchor} onClick={() => { haptic(); run() }}>{icon}<b>{title}</b>{badge > 0 && <em>{badge}</em>}</button>
  )
  const { verdict } = store
  return <>
    <header class="xp-band top"><XPFlag size={24} /><b>ShopAmp</b>
      <XPSquare icon="help" blue size={38} label="Справка" anchor="help" onClick={() => store.show({ showHelp: true })} />
      <XPSquare icon="menu" blue size={38} label="Меню" anchor="menu" onClick={menu} /></header>
    <div class="aero-page page-scroll">
      <div class="welcome"><div><h1>welcome</h1><p>Выберите товар, чтобы начать</p></div><Buddy /></div>
      <section class="wmp" data-anchor="player"><div class="wmp-body">
        <div class="wmp-title"><XPFlag size={14} /><span>Windows Media Player</span><b aria-hidden="true">▾ _ □ ✕</b></div>
        <div class="wmp-main">
          <div class="wmp-dial">
            <button type="button" class="press" aria-label="Предыдущий товар" onClick={() => { haptic(); store.moveSelection(-1) }}><Icon name="prev" size={13} /></button>
            <button type="button" class="press orb" aria-label="Начать покупки" onClick={start}><Icon name="play" size={20} /></button>
            <button type="button" class="press" aria-label="Следующий товар" onClick={() => { haptic(); store.moveSelection(1) }}><Icon name="next" size={13} /></button>
          </div>
          <button type="button" class="wmp-screen" aria-label={`Сводка: куплено ${store.boughtCount} из ${store.totalCount}. Задать бюджет`} onClick={() => { haptic(); store.show({ isEditingBudget: true }) }}>
            <output>{[store.boughtCount, store.totalCount].map(n => String(Math.min(n, 99)).padStart(2, '0')).join(':')}</output>
            <span class="wmp-info">
              <b>{store.selectedItem?.name ?? 'Список пуст'}</b>
              <span>{store.hasPrices ? `${total(store.cartTotal)} из ~${total(store.listTotal)}` : `осталось ${store.leftCount}`}</span>
              {verdict.kind !== 'none' && <span class={verdict.kind}>{verdict.kind === 'over' ? 'перебор' : 'запас'} ~{total(verdict.by)}</span>}
            </span>
          </button>
        </div>
        <i class="wmp-progress"><i style={{ width: `max(${progress * 100}%, 6px)` }} /></i>
      </div></section>
      <div class="actions-row">
        {tile('Добавить', <span class="buddy-plus"><MSNBuddy width={26} height={28} /><i><Icon name="plus" size={9} weight={6} /></i></span>, cards, 'add')}
        {tile('Купить снова', <span class="disc"><Icon name="note" size={17} /></span>, () => store.addDue(), 'again', store.dueSuggestions.length)}
        {tile('Карточки', <img src="./food/food_shopping_bags.webp" width={28} height={28} alt="" />, cards, 'cards')}
      </div>
      <section class="xp-panel list-panel" data-anchor="list">
        <header><h2>Мой список</h2><small>нажмите ещё раз — карточка товара</small></header>
        <div class="search-row">
          <input value={search} placeholder="Найти товар" aria-label="Найти товар в списке" data-anchor="search" enterKeyHint="search" autocomplete="off" onInput={e => setSearch(e.currentTarget.value)} />
          <span data-anchor="editbar"><XPSquare icon="pencil" label="Изменить выбранный товар" onClick={() => store.edit(ui.selectedID)} /></span>
        </div>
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
        <MSNBuddy width={50} height={60} animated lean={direction === 'Left' ? -10 : direction === 'Right' ? 10 : 0} /></button>
      <AttentionBadge style={{ right: '-12px', top: '-12px' }} />
    </div>
  )
}
