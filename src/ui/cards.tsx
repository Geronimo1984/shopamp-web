import { useEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { ICON_CATALOG } from '../data'
import { FOOD_SKINS, iconChoice, ownFood } from './food'
import { daysLeft, guessIcon, interval, key, lastPurchase, parsePrice, priceText, priceTrend, rub, toDate } from '../logic'
import type { ItemMemory } from '../logic'
import { useRowGestures } from './drag'
import { CategoryChip, PriceField } from './fields'
import { Chip, Dialog, FoodIcon } from './windows'

/** Карточки товаров: каталог, откуда товары попадают в список */
export function CardsWindow() {
  const store = useStore()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<string>()
  const [dueOnly, setDueOnly] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const query = search.trim().toLowerCase(), all = store.cards
  const isDue = (m: ItemMemory) => daysLeft(m) === 0
  const cards = all.filter(m => (!query || m.name.toLowerCase().includes(query)) && (!dueOnly || isDue(m)))
  const canCreate = !!query && !store.memory(search)
  const close = () => store.show({ isEditingMemory: false })

  const create = () => {
    const name = search.trim()
    if (!canCreate) {
      setSearch('')
      input.current?.focus()
      return store.notify('Введите название новой карточки в поле поиска')
    }
    store.addCard(name)
    store.toggleInList(name)
    store.notify(`Карточка «${name}» создана и добавлена в список`)
    setSearch('')
    input.current?.blur()
  }
  return (
    <Dialog title="Карточки товаров" onClose={close} class="tall">
      <p class="hint no-keyboard">Отметьте ☑, что взять в этот поход. Нажмите на карточку — цена, сроки, иконка, удаление. Нет нужного товара — «+ Новая карточка».</p>
      <form onSubmit={e => { e.preventDefault(); if (canCreate) create(); else input.current?.blur() }}>
        <input ref={input} class="field wide" value={search} placeholder="Найти или новая карточка" aria-label="Найти или новая карточка"
          autocomplete="off" enterKeyHint="done" onInput={e => setSearch(e.currentTarget.value)} />
      </form>
      <div class="flow">
        <Chip filled onClick={create}>+ Новая карточка{canCreate && ` «${search.trim()}»`}</Chip>
        <Chip onClick={() => store.show({ isViewingDishes: true, openDishID: undefined })}>🍲 Блюда ({store.state.dishes.length})</Chip>
        <Chip filled={!dueOnly} onClick={() => setDueOnly(false)}>Все ({all.length})</Chip>
        <Chip filled={dueOnly} onClick={() => setDueOnly(true)}>Пора купить ({all.filter(isDue).length})</Chip>
      </div>
      <div class="scroll cards">
        {cards.map(m => <Card key={key(m.name)} memory={m} open={open === m.name} onToggle={() => setOpen(open === m.name ? undefined : m.name)} />)}
        {cards.length === 0 && <p class="hint">{query ? 'Не найдено — нажмите «+ Новая карточка»' : dueOnly ? 'Пока ничего не заканчивается' : 'Карточек нет'}</p>}
      </div>
      <div class="flow foot">
        <Chip onClick={() => store.startNewTrip()}>Новый поход</Chip>
        <Chip onClick={() => { store.clearAll(); store.notify('Список покупок очищен. Карточки на месте') }}>Очистить список</Chip>
        <Chip filled onClick={close}>Готово</Chip>
      </div>
    </Dialog>
  )
}

function Card({ memory: m, open, onToggle }: { memory: ItemMemory; open: boolean; onToggle: () => void }) {
  const store = useStore(), inList = store.isInList(m.name), every = interval(m), days = daysLeft(m), last = lastPurchase(m)
  const [draft, setDraft] = useState(priceText(m.price))
  const trend = priceTrend(m)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { if (open) box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [open])
  const gestures = useRowGestures(m.name, 'cards', { tap: onToggle })

  const due = !m.remind ? 'без напоминаний' : days !== undefined ? (days === 0 ? 'пора купить!' : `через ${days} дн`)
    : every !== undefined ? `раз в ${Math.round(every)} дн` : 'срок не задан'
  const short = `${due} · ${store.category(m.name).emoji}${m.price === undefined ? '' : ` · ~${rub(m.price)}`}`
  const full = [
    last === undefined ? 'ещё не покупали' : `последняя покупка: ${toDate(last).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}`,
    !m.remind ? 'не напоминать' : days !== undefined ? (days === 0 ? 'пора купить!' : `купить через ${days} дн`)
      : every === undefined ? 'интервал не задан' : 'отсчёт после первой покупки',
  ].join(' · ')
  const step = (by: number) => store.setInterval(m.name, Math.round(every ?? 7) + by)

  return (
    <div ref={box} class={`card ${inList ? 'in-list' : ''}`} data-drop={key(m.name)} data-scope="cards">
      <div class="card-head">
        <button type="button" class="press check" role="checkbox" aria-checked={inList} aria-label={`${m.name} — в список`}
          onClick={() => store.toggleInList(m.name)}>{inList ? '✓' : ''}</button>
        <div {...gestures} class="card-main" role="button" tabIndex={0} aria-expanded={open} onKeyDown={e => { if (e.key === 'Enter') onToggle() }}>
          <FoodIcon name={m.name} size={28} />
          <span class="card-name"><b>{m.name}</b><small>{short}</small></span>
          <span class="chevron">{open ? '▴' : '▾'}</span>
        </div>
      </div>
      {open && <div class="card-body">
        <small>{full}</small>
        <div class="line">раз в <Chip label="На день меньше" onClick={() => step(-1)}>−</Chip>
          <b class="days">{every === undefined ? '— дн' : `${Math.round(every)} дн`}</b>
          <Chip label="На день больше" onClick={() => step(1)}>+</Chip>
          <Chip filled={m.customInterval === undefined} onClick={() => store.setInterval(m.name)}>авто</Chip></div>
        <CategoryChip name={m.name} />
        {trend && <small><b>Цены: {trend}</b></small>}
        <PriceField value={draft} onInput={v => { setDraft(v); store.setPrice(m.name, parsePrice(v)) }} />
        <div class="flow">
          <Chip filled={m.remind} onClick={() => store.toggleRemind(m.name)}>{m.remind ? '🔔 напоминать' : '🔕 не напоминать'}</Chip>
          <Chip onClick={() => store.show({ iconPickerName: m.name })}>Иконка</Chip>
          <Chip onClick={() => { store.deleteCard(m.name); store.notify(`Карточка «${m.name}» удалена`) }}>Удалить</Chip>
          {every !== undefined && last === undefined && <Chip onClick={() => store.markPurchasedToday(m.name)}>Купил сегодня — начать отсчёт</Chip>}
        </div>
      </div>}
    </div>
  )
}

export function IconPicker({ name }: { name: string }) {
  const store = useStore(), current = store.state.iconOverrides[key(name)]
  const close = () => store.show({ iconPickerName: undefined })
  const pick = (asset?: string) => { store.setIcon(name, asset); close() }
  return (
    <Dialog title={`Иконка · ${name}`} onClose={close}>
      <p class="hint">Выберите картинку для товара. «Авто» — подбор по названию.</p>
      <div class="scroll icon-grid">
        <button type="button" class={`press tile ${current ? '' : 'on'}`} onClick={() => pick()}><FoodIcon name={name} asset={(FOOD_SKINS.includes(store.skin) && ownFood(name, store.skin)) || guessIcon(name)} size={40} /><small>Авто</small></button>
        {iconChoice(store.skin, ICON_CATALOG).map(a => <button type="button" key={a} class={`press tile ${current === a ? 'on' : ''}`} aria-label={a.slice(5).replace(/_/g, ' ')}
          onClick={() => pick(a)}><FoodIcon name={name} asset={a} size={40} /></button>)}
      </div>
    </Dialog>
  )
}
