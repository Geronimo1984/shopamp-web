// Режим покупок «Pixel Moon»: карточки падают в рюкзак, Луна подпрыгивает. Комната, Луна, рюкзак и кнопки — Midjourney (tools/make_pixel_store.py)
import { useEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { total } from '../logic'
import { Icon } from '../ui/icons'
import { Shelf } from '../ui/shelf'
import { haptic } from '../winamp/parts'
import { LunaCat } from './pixel-art'

export function PixelShopping() {
  const store = useStore(), leave = () => { haptic(); store.show({ isShopping: false }) }
  const [hop, setHop] = useState(0), bought = useRef(store.boughtCount)
  useEffect(() => {
    if (store.boughtCount > bought.current) setHop(n => n + 1)
    bought.current = store.boughtCount
  }, [store.boughtCount])
  const { verdict } = store
  return (
    <div class="pixel-store">
      <header>
        <span class="hud"><img src="./pixel/heart.webp" width={30} alt="" /><b>{store.boughtCount}/{store.totalCount}</b></span>
        {store.hasPrices && <span class="hud"><img src="./pixel/moon_coin.webp" width={21} alt="" /><span><b>{total(store.cartTotal)}</b>
          {verdict.kind !== 'none' && <small class={verdict.kind}>{verdict.kind === 'over' ? 'перебор' : 'запас'} ~{total(verdict.by)}</small>}</span></span>}
      </header>
      <Shelf step={290} back={<img src="./pixel/bag.webp" alt="" draggable={false} />} front={<img src="./pixel/bag_front.webp" alt="" draggable={false} />} words={{ to: 'В рюкзак', at: 'в рюкзаке' }} />
      <span class="store-luna"><LunaCat hop={hop} /></span>
      <footer>
        <button type="button" class="px-key blue" aria-label="В меню" onClick={leave}><Icon name="left" size={24} weight={5} /></button>
        <button type="button" class="px-key" onClick={() => { store.finishShopping(); leave() }}>ЗАКОНЧИТЬ</button>
        <button type="button" class="px-key blue" aria-label="Добавить товары" onClick={() => { haptic(); store.show({ isEditingMemory: true }) }}><Icon name="plus" size={24} weight={5} /></button>
      </footer>
    </div>
  )
}
