// Режим покупок Winamp: музыкальный магазин, товары — диски, корзина — розовый проигрыватель. Рисунки — Midjourney (tools/make_winamp_store.py)
import { useStore } from '../app'
import { total } from '../logic'
import { Icon } from '../ui/icons'
import { Shelf } from '../ui/shelf'
import { Kitty } from './kitty'
import { haptic, LCDDigits, SkinButton, Visualizer } from './parts'

export function WinampShopping() {
  const store = useStore(), { verdict } = store, leave = () => store.show({ isShopping: false })
  const display = (
    <span class="deck-display">
      <span class="deck-digits"><LCDDigits minus={false} left={store.boughtCount} right={store.totalCount} /></span>
      <span class="deck-text">{store.hasPrices && <b>{total(store.cartTotal)}</b>}</span><span class="deck-back">‹ К ПОЛКАМ</span>
      <Visualizer playing={store.leftCount > 0} style={{}} />
    </span>
  )
  return (
    <main class="winamp-store">
      <header>
        <button type="button" class="press lcd" aria-label="Бюджет похода" onClick={() => { haptic(); store.show({ isEditingBudget: true }) }}>
          <b>{store.leftCount ? `ОСТАЛОСЬ ${store.leftCount} ИЗ ${store.totalCount}` : 'ВСЁ КУПЛЕНО'}</b>
          <small class={verdict.kind === 'over' ? 'over' : ''}>{verdict.kind === 'none' ? (store.hasPrices ? `весь список ${total(store.listTotal)}` : 'задать бюджет')
            : `${verdict.kind === 'over' ? 'перебор' : 'запас'} ~${total(verdict.by)}`}</small></button>
        <span class="store-kitty"><Kitty style={{}} happy={store.boughtCount} /></span>
      </header>
      <Shelf step={312} back={<><img src="./winamp/deck.webp" alt="" draggable={false} /><i class={`disc-shine ${store.leftCount ? 'playing' : ''}`}><i /></i></>}
        front={display} words={{ to: 'В плеер', at: 'в плеере' }} />
      <footer>
        <SkinButton edge={2} label="В меню" onClick={leave}><Icon name="left" size={20} weight={4} /></SkinButton>
        <SkinButton edge={2} class="wa-start" onClick={() => { store.finishShopping(); leave() }}>Закончить</SkinButton>
        <SkinButton edge={2} label="Добавить товары" onClick={() => store.show({ isEditingMemory: true })}><Icon name="plus" size={20} weight={4} /></SkinButton>
      </footer>
    </main>
  )
}
