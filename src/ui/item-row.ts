import { useStore } from '../app'
import { key } from '../logic'
import type { ShopItem } from '../logic'
import { useRowGestures } from './drag'

/** Строка товара: касание выбирает, повторное открывает карточку, двойное отмечает, удержание — перенос или меню */
export function useItemRow(item: ShopItem) {
  const store = useStore(), selected = item.id === store.ui.selectedID
  const gestures = useRowGestures(item.name, 'list', {
    tap: () => { if (!selected) store.tapItem(item.id) },
    tapAgain: () => { if (selected) store.edit(item.id) },
    doubleTap: () => { store.show({ selectedID: item.id }); store.toggleBought(item.id) },
    hold: () => store.openItemMenu(item.id),
  })
  return {
    selected, cost: store.cost(item),
    drop: { 'data-drop': key(item.name), 'data-scope': 'list' },
    main: {
      ...gestures, role: 'button' as const, tabIndex: 0, 'aria-label': `${item.name}, ${store.qtyText(item)}${item.bought ? ', куплено' : ''}`,
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key === 'Enter') store.edit(item.id)
        if (e.key === ' ') { e.preventDefault(); store.toggleBought(item.id) }
      },
    },
  }
}
