import { useStore } from '../app'
import { parsePrice, rub } from '../logic'
import { Chip, FoodIcon } from './windows'

export function PriceField({ value, onInput, qty = 1 }: { value: string; onInput: (v: string) => void; qty?: number }) {
  const price = parsePrice(value)
  return (
    <label class="line">Цена ~
      <input class="field price" value={value} placeholder="0" inputMode="decimal" autocomplete="off" onInput={e => onInput(e.currentTarget.value)} />
      <small>₽ за шт</small>{price !== undefined && qty > 1 && <b class="accent">= {rub(price * qty)}</b>}
    </label>
  )
}

const needName = 'Сначала введите название товара'

export function CategoryChip({ name }: { name: string }) {
  const store = useStore(), c = store.category(name)
  return <div class="line">Отдел <Chip onClick={() => (name.trim() ? store.chooseCategory(name.trim()) : store.notify(needName))}>{c.emoji} {c.title}  ▾</Chip></div>
}

export function IconButton({ name }: { name: string }) {
  const store = useStore()
  return (
    <button type="button" class="press icon-button" onClick={() => (name.trim() ? store.show({ iconPickerName: name.trim() }) : store.notify(needName))}>
      <FoodIcon name={name} size={30} /><b>Иконка: выбрать…</b><span>›</span>
    </button>
  )
}
