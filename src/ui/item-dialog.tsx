import { useState } from 'preact/hooks'
import { useStore } from '../app'
import type { SkinID } from '../data'
import { clamp, parsePrice, priceText } from '../logic'
import { CategoryChip, IconButton, PriceField } from './fields'
import { Icon } from './icons'
import { ProductTile } from './product-tile'
import { Button, Dialog, FoodIcon } from './windows'
import { haptic } from '../winamp/parts'

/** Слова на кнопках у каждого скина свои */
const WORDS: Record<SkinID, { add: string; edit: string; name: string; hint: string; qty: string; bought: string; back: string; remove: string; ok: string; cancel: string }> = {
  winamp: { add: 'ADD ITEM', edit: 'EDIT ITEM', name: 'НАЗВАНИЕ', hint: 'например, молоко', qty: 'КОЛ-ВО', bought: 'КУПЛЕНО', back: 'НЕ КУПЛЕНО', remove: 'УДАЛИТЬ', ok: 'OK', cancel: 'CANCEL' },
  aero: { add: 'Добавить товар', edit: 'Изменить товар', name: 'Название:', hint: 'например, молоко', qty: 'Количество:', bought: 'Куплено', back: 'Не куплено', remove: 'Удалить', ok: 'OK', cancel: 'Отмена' },
  mac: { add: 'Новый товар', edit: 'Изменить товар', name: 'Название:', hint: 'молоко', qty: 'Кол-во', bought: 'Куплено', back: 'Не куплено', remove: 'Удалить', ok: 'OK', cancel: 'Отмена' },
  sims: { add: 'Добавить товар', edit: 'Изменить товар', name: '', hint: 'Название товара', qty: 'Количество:', bought: ':: Куплено', back: ':: Не куплено', remove: ':: Удалить', ok: '✓', cancel: '✕' },
  pixel: { add: 'Новый предмет', edit: 'Предмет', name: '', hint: 'название', qty: 'КОЛ-ВО', bought: 'В РЮКЗАК ✓', back: 'ВЕРНУТЬ', remove: 'УДАЛИТЬ', ok: 'СОХРАНИТЬ', cancel: 'ОТМЕНА' },
}

/** Окно товара: новый или правка */
export function ItemDialog() {
  const store = useStore(), { skin } = store, item = store.item(store.ui.editingID), t = WORDS[skin]
  const [name, setName] = useState(item?.name ?? '')
  const [qty, setQty] = useState(item?.qty ?? 1)
  const [price, setPrice] = useState(item ? priceText(store.price(item.name)) : '')

  const close = () => store.show({ isAdding: false, editingID: undefined })
  const save = () => {
    if (!name.trim()) return store.notify('Введите название товара')
    if (item) store.update(item.id, name, qty)
    else store.add(name, qty)
    const value = parsePrice(price)
    if (value !== undefined || item) store.setPrice(name, value)
    close()
  }
  const step = (by: number) => setQty(clamp(qty + by, 1, 99))
  const matches = store.suggestions(name)
  const input = <input class="lcd-input" value={name} placeholder={t.hint} aria-label="Название товара" autoFocus={!item} enterKeyHint="done" autocomplete="off"
    onInput={e => setName(e.currentTarget.value)} />
  return (
    <Dialog title={item ? t.edit : t.add} onClose={close} plain class="item-dialog">
      <form class="stack" onSubmit={e => { e.preventDefault(); save() }}>
        {skin === 'aero' && <div class="xp-intro"><ProductTile name={name || '?'} size={44} /><span>Введите название товара. Картинка подберётся сама.</span></div>}
        {t.name ? <label class="stack tight"><b class="caption">{t.name}</b>{input}</label>
          : <div class="name-row"><span class="name-picture"><FoodIcon name={name || '?'} size={skin === 'sims' ? 42 : 36} /></span>{input}</div>}
        <IconButton name={name} />
        {matches.length > 0 && <div class="black-list matches">{matches.map(m =>
          <button type="button" key={m} class="press match" onClick={() => setName(m)}>
            {skin === 'aero' ? <ProductTile name={m} size={22} /> : skin !== 'winamp' && <FoodIcon name={m} size={20} />}<span>{m}</span></button>)}</div>}
        <div class="line qty-line"><b class="caption">{t.qty}</b>
          {skin === 'mac' ? <>
            <output class="lcd-input qty">{qty} шт</output>
            <span class="mac-stepper">{([['up', 1, 'Больше'], ['down', -1, 'Меньше']] as const).map(([icon, by, label]) =>
              <button type="button" key={icon} class="press" aria-label={label} onClick={() => { haptic(); step(by) }}><Icon name={icon} size={9} /></button>)}</span>
          </> : <>
            <Button class="step" label="Меньше" onClick={() => step(-1)}>−</Button>
            <output class="lcd-input qty">{skin === 'pixel' && 'x'}{qty}</output>
            <Button class="step" label="Больше" onClick={() => step(1)}>+</Button>
          </>}</div>
        <PriceField value={price} onInput={setPrice} qty={qty} />
        <CategoryChip name={name} />
        {item && <div class="two">
          <Button class="toggle" onClick={() => { store.toggleBought(item.id); close() }}>{item.bought ? t.back : t.bought}</Button>
          <Button class="remove" onClick={() => { store.remove(item.id); close() }}>{t.remove}</Button></div>}
        <div class={`dialog-buttons ${skin === 'mac' || skin === 'pixel' ? 'reverse' : ''}`}>
          <Button primary label="Сохранить" onClick={save}>{t.ok}</Button>
          <Button class="cancel" label="Отмена" onClick={close}>{t.cancel}</Button>
        </div>
        <input type="submit" hidden />
      </form>
    </Dialog>
  )
}
