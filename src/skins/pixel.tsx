// Скин «Pixel Moon»: пастельный пиксельный инвентарь и лунная магия (PixelSkinView.swift)
import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { interval, rub, total } from '../logic'
import type { ItemMemory, ShopItem } from '../logic'
import { AttentionBadge } from '../ui/assistant'
import { backupActions } from '../ui/backup'
import { useItemRow } from '../ui/item-row'
import { Icon } from '../ui/icons'
import type { IconName } from '../ui/icons'
import { SectionHeader } from '../ui/section'
import { FoodIcon } from '../ui/windows'
import { haptic } from '../winamp/parts'
import { CraneMachine, KirbyRider, LunaCat, MoonRoom, RingPlanet, SparkleBurst } from './pixel-art'

type Tab = 'all' | 'buy' | 'cart' | 'due'
const TABS: [Tab, string][] = [['all', 'ВСЁ'], ['buy', 'КУПИТЬ'], ['cart', 'КОРЗИНА'], ['due', 'СНОВА']]

/** Кнопка с пиксельной рамкой и сплошной тенью */
const PxButton = ({ look = 'white', anchor, label, onClick, children }: { look?: 'white' | 'pink' | 'sky'; anchor?: string; label?: string; onClick: () => void; children: ComponentChildren }) =>
  <button type="button" class={`px px-button ${look}`} data-anchor={anchor} aria-label={label} onClick={() => { haptic(); onClick() }}>{children}</button>

export function PixelSkin() {
  const store = useStore()
  const [burst, setBurst] = useState<{ id: number; text: string; big: boolean }>()
  const [disc, setDisc] = useState(0)
  const fire = (text: string, big = false) => setBurst({ id: Date.now(), text, big })
  useEffect(() => {
    if (!burst) return
    const id = setTimeout(() => setBurst(undefined), burst.big ? 2300 : 1100)
    return () => clearTimeout(id)
  }, [burst])
  useEffect(() => {
    if (!disc) return
    const id = setTimeout(() => setDisc(0), 3000)
    return () => clearTimeout(id)
  }, [disc])
  const bought = useRef(store.boughtCount)
  useEffect(() => {
    const more = store.boughtCount > bought.current
    bought.current = store.boughtCount
    if (!more) return
    if (store.leftCount) fire('+1 В РЮКЗАК!')
    else fire('ЛУННАЯ ПРИЗМА,\nДАЙ МНЕ СИЛУ!\n✦ ВСЁ КУПЛЕНО ✦', true)
    setDisc(Date.now())
  }, [store.boughtCount])

  const cards = () => store.show({ isEditingMemory: true })
  const tool = (icon: IconName, title: string, anchor: string, run: () => void) => <PxButton anchor={anchor} onClick={run}><Icon name={icon} size={13} weight={5} />{title}</PxButton>
  const crane = () => { const n = store.addDue(); if (n) fire(`+${n} КУПИТЬ СНОВА`) }
  const lively = store.leftCount > 0
  return (
    <main class="pixel">
      <div class="pixel-page page-scroll full-page">
        <section class="px-window">
          <header><i /><i /><i /><b>SHOPAMP'S LIL' BAG</b></header>
          <div class="moon-scene">
            <MoonRoom />
            <div class="px night-panel" data-anchor="planet"><RingPlanet fast={lively} onTap={() => { haptic(); fire('ЛУННАЯ ПРИЗМА,\nДАЙ МНЕ СИЛУ!', true) }} /><KirbyRider lively={lively} /></div>
            <div class="luna" data-anchor="luna"><button type="button" aria-label="Луна — подсказать, что делают кнопки" onClick={() => { haptic(); store.showNextTip() }}><LunaCat /></button>
              <AttentionBadge style={{ right: '-6px', top: '-22px' }} /></div>
            <div class="crane-box" data-anchor="crane"><div class="px crane-frame"><CraneMachine onTap={crane} /></div><b>КУПИТЬ СНОВА: {store.dueSuggestions.length}</b></div>
          </div>
        </section>
        <nav class="px-tools">
          {tool('plus', 'ДОБАВИТЬ', 'add', cards)}{tool('pencil', 'ИЗМЕНИТЬ', 'edit', () => store.edit(store.ui.selectedID))}{tool('grid', 'КАРТОЧКИ', 'again', cards)}
          {tool('palette', 'СКИН', 'skin', () => store.show({ isChoosingSkin: true }))}{tool('help', 'СПРАВКА', 'help', () => store.show({ showHelp: true }))}{tool('menu', 'МЕНЮ', 'menu', () => store.openMainMenu(backupActions(store)))}
        </nav>
        <Inventory fire={fire} />
        <Details />
        <TipBubble onAdd={cards} />
        <LevelBar />
      </div>
      {burst && <SparkleBurst key={`burst-${burst.id}`} text={burst.text} big={burst.big} />}
      {disc > 0 && <i key={`disc-${disc}`} class="done-disc" />}
    </main>
  )
}

function Inventory({ fire }: { fire: (text: string) => void }) {
  const store = useStore(), [tab, setTab] = useState<Tab>('all')
  const items = tab === 'due' ? [] : store.displayItems.filter(i => tab === 'all' || i.bought === (tab === 'cart'))
  const due = tab === 'due' ? store.dueSuggestions : [], count = items.length + due.length
  const groups: { header: ReturnType<typeof store.sectionHeader>; items: ShopItem[] }[] = []
  items.forEach((item, i) => {
    const header = store.sectionHeader(items, i)
    if (header || !groups.length) groups.push({ header, items: [] })
    groups[groups.length - 1]!.items.push(item)
  })
  const grouped = store.isGrouped && items.length > 0
  let line = `В КОРЗИНЕ ${store.boughtCount}/${store.totalCount}`
  if (store.hasPrices) line += ` · ${Math.round(store.cartTotal)}/${total(store.listTotal)}`
  return (
    <section class="px inventory">
      <header><b>ITEM INVENTORY</b><span>{String(store.totalCount).padStart(2, '0')}/99</span></header>
      <div class="px-tabs" role="tablist" data-anchor="tabs">{TABS.map(([id, title]) =>
        <button type="button" key={id} role="tab" aria-selected={id === tab} class="press" onClick={() => { haptic(); setTab(id) }}>{title}</button>)}</div>
      <div class="slots-box" data-anchor="inventory">
        {grouped ? groups.map((g, i) => <div key={`${g.header?.id}-${i}`}>{g.header && <SectionHeader section={g.header} count={g.items.length} />}<div class="slots">{g.items.map(item => <Slot key={item.id} item={item} />)}</div></div>)
          : <div class="slots">
            {items.map(item => <Slot key={item.id} item={item} />)}
            {due.map(m => <button type="button" key={m.name} class="press slot due" aria-label={`Добавить: ${m.name}`} onClick={() => { haptic(); store.add(m.name); fire(`+ ${m.name.toUpperCase()}`) }}><FoodIcon name={m.name} size={40} /><b class="slot-plus">+</b></button>)}
            {Array.from({ length: Math.max(10 - count, (5 - count % 5) % 5) }, (_, i) => <i key={i} class="slot empty" />)}
          </div>}
      </div>
      {tab === 'due' && <div class="due-setup"><PxButton onClick={() => store.show({ isEditingMemory: true })}>НАСТРОИТЬ «КУПИТЬ СНОВА»</PxButton></div>}
      <button type="button" class={`cart-line ${store.verdict.kind}`} onClick={() => store.show({ isEditingBudget: true })}><i /><span>{line}{store.budgetTag}</span></button>
    </section>
  )
}

function Slot({ item }: { item: ShopItem }) {
  const { selected, drop, main } = useItemRow(item)
  return (
    <div {...main} class={`slot ${selected ? 'selected' : ''} ${item.bought ? 'bought' : ''}`} {...drop}>
      <FoodIcon name={item.name} size={40} />{item.bought ? <b class="slot-check">✓</b> : item.qty > 1 && <b class="slot-qty">{item.qty}</b>}
    </div>
  )
}

function flavor(item?: ShopItem, memory?: ItemMemory): string {
  if (!item) return 'Нажмите на ячейку, чтобы посмотреть предмет.'
  const every = memory && interval(memory)
  return [`x${item.qty}`, every ? `покупаешь раз в ${Math.round(every)} дн` : 'новый предмет', item.bought && 'уже в рюкзаке'].filter(Boolean).join(' · ')
}

/** Описание предмета, как «Ramen — Recovers 1000 HP» */
function Details() {
  const store = useStore(), item = store.selectedItem, cost = item && store.cost(item)
  const step = (by: number, title: string, label: string) => <button type="button" class="press mini" aria-label={label} onClick={() => { haptic(); if (item) store.setQty(item.id, item.qty + by) }}>{title}</button>
  return (
    <section class={`px details ${item ? '' : 'none'}`}>
      <div><span class="item-picture"><FoodIcon name={item?.name ?? ''} size={46} /></span><div class="mini-row">{step(-1, '−', 'Меньше')}{step(1, '+', 'Больше')}</div></div>
      <div class="item-text">
        <b>• {item?.name ?? 'Выберите предмет'}</b>
        <p>{flavor(item, item && store.memory(item.name))}</p>
        <span>{item && (cost !== undefined ? `Стоит ~${rub(cost)} · +${item.qty * 100} HP` : `Восстанавливает ${item.qty * 100} HP`)}</span>
        <div class="item-buttons">
          <PxButton look="pink" anchor="backpack" onClick={() => store.toggleBought(item?.id)}>{item?.bought ? 'ВЕРНУТЬ' : 'В РЮКЗАК'}</PxButton>
          <PxButton label="Изменить" onClick={() => store.edit(item?.id)}><Icon name="pencil" size={14} /></PxButton>
          <PxButton look="sky" label="Удалить" onClick={() => store.remove(item?.id)}><Icon name="trash" size={14} /></PxButton>
        </div>
      </div>
    </section>
  )
}

function TipBubble({ onAdd }: { onAdd: () => void }) {
  const store = useStore(), first = store.dueSuggestions[0], done = `Куплено ${store.boughtCount} из ${store.totalCount}.`
  return (
    <section class="px tip-bubble"><i class="tip-tail" />
      <b>{!store.totalCount ? 'Рюкзак пуст. Нажми ☰ или «Добавить», чтобы наполнить его.' : !store.leftCount ? 'Ты купил(а) всё! Мы советуем сделать перерыв ✦'
        : first ? `${done} Не забудь: ${first.name}!` : `${done} Ещё ${store.leftCount} — и готово!`}</b>
      <button type="button" class="px px-button white pink-text" onClick={() => { haptic(); onAdd() }}>ADD</button>
    </section>
  )
}

function LevelBar() {
  const store = useStore(), count = Object.values(store.state.memory).reduce((n, m) => n + m.purchases.length, 0), exp = count % 5 / 5
  const bar = (title: string, value: number) => <div class="stat"><span>{title}</span><i class="px-bar"><i style={{ width: `${Math.min(Math.max(value, 0), 1) * 100}%` }} /></i></div>
  return (
    <section class="px level-bar" data-anchor="level">
      <div class="level">LV.<b>{Math.floor(count / 5) + 1}</b></div>
      <div class="stats">
        {bar(`HP[${store.boughtCount}/${store.totalCount}]`, store.totalCount ? store.boughtCount / store.totalCount : 0)}
        {bar(`MP[${store.dueSuggestions.length}]`, store.regulars.length ? store.dueSuggestions.length / store.regulars.length : 0)}
        {bar(`EXP.${count}[${Math.round(exp * 100)}%]`, exp)}
      </div>
    </section>
  )
}
