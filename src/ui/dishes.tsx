import { useEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { DISH_EMOJIS } from '../data'
import { key, total } from '../logic'
import type { Dish } from '../logic'
import { hasIngredient } from '../store'
import { Chip, Dialog, FoodIcon } from './windows'

export function DishesWindow() {
  const store = useStore(), { dishes, groupByDish, items } = store.state
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => { scroller.current?.querySelector('.dish.open')?.scrollIntoView({ block: 'nearest' }) }, [])
  const close = () => store.show({ isViewingDishes: false })
  const fromList = () => {
    const names = items.filter(i => !i.bought).map(i => i.name)
    if (!names.length) store.notify('В списке нет некупленных товаров — выберите продукты из карточек')
    store.newDish(names)
  }
  return (
    <Dialog title="Блюда и рецепты" onClose={close}>
      <p class="hint">Соберите блюдо из карточек или из списка покупок, добавьте заметку или рецепт. ✓ — в корзине, • — в списке, + — не хватает.</p>
      <div class="flow">
        <Chip filled onClick={() => store.newDish()}>+ Новое блюдо</Chip>
        <Chip onClick={fromList}>+ Из списка покупок</Chip>
        <Chip filled={groupByDish} onClick={() => store.toggleGroupByDish()}>{groupByDish ? '☑' : '☐'} Список по блюдам</Chip>
      </div>
      <div class="scroll cards" ref={scroller}>
        {dishes.map(d => <DishRow key={d.id} dish={d} />)}
        {dishes.length === 0 && <p class="hint">Блюд пока нет. Нажмите «+ Новое блюдо» — например, «Салат с фетой»: огурцы, помидоры, фета, маслины.</p>}
      </div>
      <div class="flow foot"><Chip filled onClick={close}>Готово</Chip></div>
    </Dialog>
  )
}

const MARK = { bought: '✓', inList: '•', missing: '+' }

function DishRow({ dish }: { dish: Dish }) {
  const store = useStore(), open = store.ui.openDishID === dish.id
  const missing = store.missing(dish).length
  const bought = dish.ingredients.filter(n => store.ingredientStatus(n) === 'bought').length
  const notInCart = dish.ingredients.length - bought, cost = store.dishCost(dish)
  const summary = [`${dish.ingredients.length} прод.`, bought && `в корзине ${bought}`,
    missing ? `не хватает ${missing}` : 'всё есть в списке', cost !== undefined && `~${total(cost)}`].filter(Boolean).join(' · ')
  const tap = (name: string) => {
    const status = store.ingredientStatus(name)
    if (status === 'bought') store.notify(`«${name}» уже в корзине`)
    else store.toggleInList(name)
  }
  return (
    <div class={`card dish ${open ? 'open in-list' : ''}`}>
      <button type="button" class="card-main" aria-expanded={open} onClick={() => store.show({ openDishID: open ? undefined : dish.id })}>
        <span class="dish-emoji">{dish.emoji}</span>
        <span class="card-name"><b>{dish.name}</b><small>{summary}</small></span>
        {dish.note && <span>📖</span>}<span class="chevron">{open ? '▴' : '▾'}</span>
      </button>
      {open && <div class="card-body">
        <div class="flow">{dish.ingredients.map(n => {
          const status = store.ingredientStatus(n)
          return <Chip key={n} dashed={status === 'missing'} onClick={() => tap(n)}>
            <b>{MARK[status]}</b> <FoodIcon name={n} size={20} /> <span class={status === 'bought' ? 'struck' : ''}>{n}</span></Chip>
        })}</div>
        {dish.note && <div class="note"><b>Заметка / рецепт</b><p>{dish.note}</p></div>}
        <div class="flow">
          <Chip filled={notInCart > 0} onClick={() => store.putDishInCart(dish)}>{notInCart ? `🛒 Всё в корзину (${notInCart})` : '🛒 Всё в корзине ✓'}</Chip>
          <Chip onClick={() => store.addDishToList(dish)}>{missing ? `+ В список (${missing})` : 'Всё в списке ✓'}</Chip>
          <Chip onClick={() => store.show({ editingDish: dish })}>Изменить</Chip>
          <Chip onClick={() => store.deleteDish(dish)}>Удалить</Chip>
        </div>
      </div>}
    </div>
  )
}

export function DishEditor({ dish }: { dish: Dish }) {
  const store = useStore()
  const [draft, setDraft] = useState(dish)
  const [fromList, setFromList] = useState(true)
  const [search, setSearch] = useState('')
  const isNew = !store.state.dishes.some(d => d.id === dish.id)
  const edit = (patch: Partial<Dish>) => setDraft({ ...draft, ...patch })
  const toggle = (name: string) => edit({
    ingredients: hasIngredient(draft, name) ? draft.ingredients.filter(n => key(n) !== key(name)) : [...draft.ingredients, name],
  })
  const names = fromList ? [...new Map(store.displayItems.map(i => [key(i.name), i.name])).values()]
    : store.cards.map(c => c.name).filter(n => key(n).includes(key(search)))
  const close = () => store.show({ editingDish: undefined })
  const save = () => {
    if (!draft.name.trim()) store.notify('Введите название блюда')
    else if (!draft.ingredients.length) store.notify('Выберите хотя бы один продукт')
    else store.saveDish(draft)
  }
  return (
    <Dialog title={isNew ? 'Новое блюдо' : 'Блюдо'} onClose={close}>
      <div class="scroll stack">
        <input class="field wide" value={draft.name} placeholder="Название, например «Салат с фетой»" aria-label="Название блюда" autocomplete="off" onInput={e => edit({ name: e.currentTarget.value })} />
        <b>Картинка блюда</b>
        <div class="emoji-grid">{DISH_EMOJIS.map(e => <button type="button" key={e} class={`press tile ${e === draft.emoji ? 'on' : ''}`} onClick={() => edit({ emoji: e })}>{e}</button>)}</div>
        <b>Заметка или рецепт</b>
        <textarea class="field wide" rows={4} value={draft.note} aria-label="Заметка или рецепт" placeholder="Как готовить, на сколько порций, что взять дополнительно…" onInput={e => edit({ note: e.currentTarget.value })} />
        <b>Продукты ({draft.ingredients.length}){draft.ingredients.length > 0 && ' — нажмите, чтобы убрать'}</b>
        {draft.ingredients.length ? <div class="flow">{draft.ingredients.map(n => <Chip key={n} filled onClick={() => toggle(n)}>{n}  ✕</Chip>)}</div> : <p class="hint">Выберите продукты ниже</p>}
        <div class="flow">
          <Chip filled={fromList} onClick={() => setFromList(true)}>Из списка ({store.totalCount})</Chip>
          <Chip filled={!fromList} onClick={() => setFromList(false)}>Все карточки</Chip>
        </div>
        {!fromList && <input class="field wide" value={search} placeholder="Найти карточку" aria-label="Найти карточку" autocomplete="off" onInput={e => setSearch(e.currentTarget.value)} />}
        <div class="product-grid">{names.map(n => <button type="button" key={n} class={`press tile product ${hasIngredient(draft, n) ? 'on' : ''}`} onClick={() => toggle(n)}><FoodIcon name={n} size={34} /><small>{n}</small></button>)}</div>
        {names.length === 0 && <p class="hint">{fromList ? 'Список покупок пуст — выберите «Все карточки»' : 'Не найдено'}</p>}
      </div>
      <div class="flow foot"><Chip onClick={close}>Отмена</Chip><Chip filled onClick={save}>Сохранить</Chip></div>
    </Dialog>
  )
}
