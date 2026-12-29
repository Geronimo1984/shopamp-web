// Режим покупок Macintosh: окна товаров на фоне полок, внизу папка. Полки и папка — Midjourney (tools/make_mac_store.py)
import { useStore } from '../app'
import { total } from '../logic'
import { Icon } from '../ui/icons'
import { Shelf } from '../ui/shelf'
import { haptic } from '../winamp/parts'
import { Clippy } from './clippy'

export function MacShopping() {
  const store = useStore(), { verdict } = store, leave = () => { haptic(); store.show({ isShopping: false }) }
  return (
    <main class="mac-store">
      <header>
        <span class="mac-pill"><img src="./mac/cart.webp" width={30} height={26} alt="" /><b>{store.boughtCount} из {store.totalCount}</b></span>
        {store.hasPrices && <span class="mac-pill"><span><b>{total(store.cartTotal)}</b>
          {verdict.kind !== 'none' && <small>{verdict.kind === 'over' ? 'перебор' : 'запас'} ~{total(verdict.by)}</small>}</span></span>}
      </header>
      <Shelf step={312} back={<img src="./mac/folder.webp" alt="" draggable={false} />}
        front={<><img src="./mac/folder_front.webp" alt="" draggable={false} /><b class="folder-label">Куплено</b></>} words={{ to: 'В папку', at: 'в папке' }} />
      <Clippy happy={store.boughtCount} />
      <footer>
        <button type="button" class="press btn" aria-label="В меню" onClick={leave}><Icon name="left" size={20} weight={5} /></button>
        <button type="button" class="press btn primary" onClick={() => { store.finishShopping(); leave() }}>Закончить</button>
        <button type="button" class="press btn" aria-label="Добавить товары" onClick={() => { haptic(); store.show({ isEditingMemory: true }) }}><Icon name="plus" size={20} weight={5} /></button>
      </footer>
    </main>
  )
}
