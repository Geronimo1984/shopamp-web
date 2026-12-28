import { useEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { parsePrice, priceText, rub, total } from '../logic'
import { Chip, Dialog, FoodIcon } from './windows'

export function BudgetWindow() {
  const store = useStore(), { state } = store
  const [text, setText] = useState(state.tripBudget === undefined ? '' : String(state.tripBudget))
  const close = () => store.show({ isEditingBudget: false })
  const set = (v?: number) => { store.setBudget(v); setText(v === undefined ? '' : String(v)) }
  const cuts = store.budgetCuts
  return (
    <Dialog title="Бюджет похода" onClose={close}>
      <div class="stack">
        <div>
          <b class="big">{store.hasPrices ? `Список выйдет ~${total(store.listTotal)}` : 'У товаров пока нет цен'}</b>
          <small class="block">в корзине {total(store.cartTotal)}{store.unpricedCount > 0 && ` · без цены: ${store.unpricedCount}`}</small>
          {store.verdictText && <b class={store.verdict.kind === 'over' ? 'over' : 'accent'}>{store.verdictText}</b>}
        </div>
        <label class="line">Бюджет
          <input class="field budget" value={text} placeholder="не задан" inputMode="numeric" autocomplete="off"
            onInput={e => { setText(e.currentTarget.value); store.setBudget(parsePrice(e.currentTarget.value)) }} />₽</label>
        <div class="flow">
          {[1000, 2000, 3000, 5000, 7000, 10000].map(v => <Chip key={v} filled={state.tripBudget === v} onClick={() => set(v)}>{total(v)}</Chip>)}
          <Chip filled={state.tripBudget === undefined} onClick={() => set()}>Без бюджета</Chip>
        </div>
        {cuts.length > 0 && <div class="stack tight"><b>Можно отложить на следующий раз:</b>
          {cuts.map(i => <div key={i.id} class="cut"><FoodIcon name={i.name} size={24} />
            <span class="card-name"><b>{i.name}</b><small>{store.qtyText(i)}</small></span>
            <Chip onClick={() => { store.remove(i.id); store.notify(`«${i.name}» убран из списка, карточка осталась`) }}>Убрать</Chip></div>)}</div>}
        <button type="button" class="press ask" role="checkbox" aria-checked={state.askPriceAtCheckout} onClick={() => store.toggle('askPriceAtCheckout')}>
          <span class="check" aria-hidden="true">{state.askPriceAtCheckout ? '✓' : ''}</span>
          <span>Спрашивать цену, когда отмечаю купленным — так запоминаются цены и видно, как они растут</span></button>
        <div class="flow foot"><Chip filled onClick={close}>Готово</Chip></div>
      </div>
    </Dialog>
  )
}

/** «Почём?» после отметки «куплено»; сама исчезает через 8 секунд, если её не трогают */
export function PricePromptBar({ prompt }: { prompt: { name: string; qty: number } }) {
  const store = useStore(), input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(priceText(store.price(prompt.name)))
  const close = () => store.show({ pricePrompt: undefined })
  useEffect(() => {
    const id = setTimeout(() => { if (document.activeElement !== input.current) close() }, 8000)
    return () => clearTimeout(id)
  }, [])
  const confirm = () => {
    const value = parsePrice(text)
    close()
    if (value === undefined) return
    store.confirmPrice(prompt.name, value)
    store.notify(`Цена «${prompt.name}» запомнена: ${rub(value)}`)
  }
  return (
    <form class="price-prompt" onSubmit={e => { e.preventDefault(); confirm() }}>
      <FoodIcon name={prompt.name} size={30} />
      <span class="card-name"><b>{prompt.name}</b><small>{prompt.qty > 1 ? 'почём за шт?' : 'почём?'}</small></span>
      <input ref={input} class="field" value={text} placeholder="0" inputMode="decimal" autocomplete="off" aria-label="Цена за штуку" onInput={e => setText(e.currentTarget.value)} />₽
      <Chip filled label="Запомнить цену" onClick={confirm}>✓</Chip>
      <button type="button" class="prompt-close" aria-label="Не спрашивать сейчас" onClick={close}>✕</button>
    </form>
  )
}
