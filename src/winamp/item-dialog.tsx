import { useState } from 'preact/hooks'
import { useStore } from '../app'
import { clamp, parsePrice, priceText } from '../logic'
import { CategoryChip, IconButton, PriceField } from '../ui/fields'
import { Dialog } from '../ui/windows'
import { SkinButton } from './parts'

/** Окно товара: ADD ITEM / EDIT ITEM */
export function ItemDialog() {
  const store = useStore(), item = store.item(store.ui.editingID)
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
  const matches = store.suggestions(name)
  return (
    <Dialog title={item ? 'EDIT ITEM' : 'ADD ITEM'} onClose={close} plain>
      <form class="stack" onSubmit={e => { e.preventDefault(); save() }}>
        <label class="stack"><b class="caption">НАЗВАНИЕ</b>
          <input class="lcd-input" value={name} placeholder="например, молоко" autoFocus={!item} enterKeyHint="done" autocomplete="off"
            onInput={e => setName(e.currentTarget.value)} /></label>
        <IconButton name={name} />
        {matches.length > 0 && <div class="black-list">{matches.map(m =>
          <button type="button" key={m} class="press match" onClick={() => setName(m)}>{m}</button>)}</div>}
        <div class="line"><b class="caption">КОЛ-ВО</b>
          <SkinButton edge={1.5} class="step" label="Меньше" onClick={() => setQty(clamp(qty - 1, 1, 99))}>−</SkinButton>
          <output class="lcd-input qty">{qty}</output>
          <SkinButton edge={1.5} class="step" label="Больше" onClick={() => setQty(clamp(qty + 1, 1, 99))}>+</SkinButton></div>
        <PriceField value={price} onInput={setPrice} qty={qty} />
        <CategoryChip name={name} />
        {item && <div class="two">
          <SkinButton edge={1.5} onClick={() => { store.toggleBought(item.id); close() }}>{item.bought ? 'НЕ КУПЛЕНО' : 'КУПЛЕНО'}</SkinButton>
          <SkinButton edge={1.5} onClick={() => { store.remove(item.id); close() }}>УДАЛИТЬ</SkinButton></div>}
        <div class="dialog-buttons">
          <SkinButton edge={1.5} onClick={save}>OK</SkinButton>
          <SkinButton edge={1.5} onClick={close}>CANCEL</SkinButton>
        </div>
        <input type="submit" hidden />
      </form>
    </Dialog>
  )
}
