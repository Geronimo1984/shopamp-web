import * as L from './logic'
import { ShopStore } from './store'

/** Демо-список для показа и скриншотов (?demo): в память браузера не пишется */
export function demoStore(): ShopStore {
  const store = new ShopStore()
  const now = L.now()
  const history: [string, number, number, number][] = [
    ['Молоко', 4, 6, 4], ['Хлеб', 2, 8, 1], ['Яйца', 7, 4, 8], ['Кофе', 14, 3, 5], ['Бананы', 5, 4, 3], ['Сыр', 6, 3, 2], ['Вода', 3, 5, 3],
  ]
  for (const [name, every, times, ago] of history) {
    store.state.memory[L.key(name)] = L.newMemory(name, Array.from({ length: times }, (_, i) => now - (ago + i * every) * L.DAY))
  }
  store.addDue(true)
  store.add('Бананы', 6)
  store.add('Куриное филе', 2)
  store.add('Сыр')
  const prices: [string, number][] = [['Бананы', 25], ['Куриное филе', 389], ['Сыр', 459], ['Молоко', 89.9], ['Хлеб', 55], ['Яйца', 129], ['Кофе', 690], ['Вода', 45], ['Гречка', 99]]
  prices.forEach(([n, p]) => store.setPrice(n, p))
  store.setBought(store.state.items.find(i => i.name === 'Сыр')?.id, true)
  store.setBudget(1500)
  store.state.memory[L.key('Бананы')]!.priceHistory = [[200, 19], [90, 22], [10, 25]].map(([d, price]) => ({ date: now - d! * L.DAY, price: price! }))
  store.state.dishes = [
    { id: L.uuid(), name: 'Салат с фетой', emoji: '🥗', ingredients: ['Огурцы', 'Помидоры черри', 'Фета', 'Маслины'], note: 'Нарезать огурцы и черри, добавить фету кубиками и маслины. Заправить оливковым маслом, щепотка орегано.' },
    { id: L.uuid(), name: 'Гречка с курицей', emoji: '🍲', ingredients: ['Гречка', 'Куриное филе', 'Сметана', 'Чеснок'], note: 'Филе обжарить с чесноком, потушить в сметане 10 минут, подать с гречкой.' },
  ]
  store.state.showEqualizer = true
  store.show({ pricePrompt: undefined, selectedID: store.state.items.find(i => i.name === 'Бананы')?.id })
  return store
}
