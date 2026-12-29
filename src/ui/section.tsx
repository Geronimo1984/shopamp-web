import { useStore } from '../app'
import type { ListSection } from '../store'
import { haptic } from '../winamp/parts'
import { Emoji } from './onebit'

/** Заголовок отдела или блюда в списке. На блюдо можно бросить товар */
export function SectionHeader({ section, count }: { section: ListSection; count?: number }) {
  const store = useStore(), id = section.dishID
  const content = <><Emoji>{section.emoji}</Emoji><b>{store.skin === 'winamp' ? section.title.toUpperCase() : section.title}</b>{count !== undefined && <small>{count}</small>}<i /></>
  if (!id) return <h2 class="section">{content}</h2>
  const note = store.state.dishes.find(d => d.id === id)?.note
  return (
    <button type="button" class="section" data-drop={`dish:${id}`} data-scope="list"
      onClick={() => { haptic(); store.show({ isViewingDishes: true, openDishID: id }) }}>{content}<b>{note ? '📖 ›' : '›'}</b></button>
  )
}
