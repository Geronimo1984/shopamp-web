// Режим покупок «Симс»: магазин с полкой и тележкой. Фон и тележка — Midjourney (tools/clean_store_bg.py, tools/cut_store_cart.py)
import { useStore } from '../app'
import { Icon, Plumbob } from '../ui/icons'
import { Shelf } from '../ui/shelf'
import { haptic } from '../winamp/parts'

export function SimsShopping() {
  const store = useStore(), leave = () => { haptic(); store.show({ isShopping: false }) }
  return (
    <main class="sims sims-store">
      <header><Plumbob mood={store.totalCount ? store.boughtCount / store.totalCount : 1} width={20} height={33} /><h1>Магазин</h1>
        <span>{store.leftCount ? `осталось ${store.leftCount}` : 'готово!'}</span></header>
      <Shelf back={<img src="./sims/store_cart.webp" alt="" draggable={false} />} front={<img class="cart-front" src="./sims/store_cart_front.webp" alt="" draggable={false} />} />
      <footer>
        <button type="button" class="press store-finish" onClick={() => { store.finishShopping(); leave() }}><Icon name="power" size={15} />Закончить покупки</button>
        <button type="button" class="press yellow" onClick={leave}>‹ В меню</button>
      </footer>
    </main>
  )
}
