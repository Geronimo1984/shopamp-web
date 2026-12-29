import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { contents: "export * from './src/store'; export * as L from './src/logic'; export { demoStore } from './src/demo'; export { ownFood, hasFood, iconChoice } from './src/ui/food'", resolveDir: process.cwd() },
  bundle: true, write: false, format: 'esm',
})
const { ShopStore, L, demoStore, ownFood, hasFood, iconChoice } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

const fakeStorage = (initial = {}) => {
  const m = new Map(Object.entries(initial))
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), m }
}
const fresh = () => { const s = new ShopStore(); s.state.askPriceAtCheckout = false; return s }
const byName = (s, n) => s.state.items.find(i => i.name === n)

test('первый запуск: карточки есть, список пуст', () => {
  const s = fresh()
  assert.equal(s.cards.length, 45)
  assert.equal(s.totalCount, 0)
})

test('повторное добавление увеличивает количество, регистр и пробелы не важны', () => {
  const s = fresh()
  s.add('Молоко'); s.add(' молоко ', 2)
  assert.equal(s.totalCount, 1)
  assert.equal(byName(s, 'Молоко').qty, 3)
})

test('покупка пишется в историю, отмена её снимает', () => {
  const s = fresh()
  s.add('Молоко')
  const { id } = byName(s, 'Молоко')
  s.setBought(id, true)
  assert.equal(s.memory('Молоко').purchases.length, 1)
  s.setBought(id, false)
  assert.equal(s.memory('Молоко').purchases.length, 0)
})

test('отмена не трогает покупку того же дня, записанную раньше', () => {
  const s = fresh()
  s.markPurchasedToday('Молоко')
  s.add('Молоко')
  const { id } = byName(s, 'Молоко')
  s.setBought(id, true); s.setBought(id, false)
  assert.equal(s.memory('Молоко').purchases.length, 1)
})

test('сроки: средний интервал, «пора» с 0.9, ручной интервал важнее', () => {
  const t = L.now(), m = L.newMemory('Молоко', [t - 12 * L.DAY, t - 8 * L.DAY, t - 4 * L.DAY])
  assert.equal(L.interval(m), 4)
  assert.ok(Math.abs(L.dueRatio(m, t) - 1) < 1e-9)
  assert.equal(L.daysLeft(m, t), 0)
  m.customInterval = 10
  assert.equal(L.daysLeft(m, t), 6)
})

test('«купить снова» предлагает созревшее и не дублирует список', () => {
  const s = fresh(), t = L.now()
  s.memory('Молоко').purchases = [t - 8 * L.DAY, t - 4 * L.DAY]
  assert.deepEqual(s.dueSuggestions.map(m => m.name), ['Молоко'])
  s.addDue()
  assert.equal(s.dueSuggestions.length, 0)
  assert.equal(s.totalCount, 1)
})

test('отделы и иконки: точные сочетания раньше общих', () => {
  for (const [name, cat] of [['Кокосовое молоко', 'grocery'], ['Зубная паста', 'hygiene'], ['Тилапия, рыбное филе', 'fish'], ['Молоко', 'dairy'], ['Гвозди', 'other']]) {
    assert.equal(L.guessCategory(name).id, cat, name)
  }
  assert.equal(L.guessIcon('Кокосовое молоко'), 'food_coconut')
  assert.equal(L.guessIcon('Гвозди'), 'food_shopping_cart')
})

test('порядок списка: отделы, внутри купленное в конец', () => {
  const s = fresh()
  ;['Хлеб', 'Молоко', 'Сыр', 'Бананы'].forEach(n => s.add(n))
  assert.deepEqual(s.displayItems.map(i => i.name), ['Бананы', 'Хлеб', 'Молоко', 'Сыр'])
  s.setBought(byName(s, 'Молоко').id, true)
  s.toggle('sortBought')
  assert.deepEqual(s.displayItems.map(i => i.name), ['Бананы', 'Хлеб', 'Сыр', 'Молоко'])
})

test('цены, бюджет и что отложить', () => {
  const s = fresh()
  s.add('Кофе'); s.add('Хлеб', 2)
  s.setPrice('Кофе', 690); s.setPrice('Хлеб', 55.5)
  s.setBudget(500)
  assert.equal(s.listTotal, 801)
  assert.deepEqual(s.verdict, { kind: 'over', by: 301 })
  assert.deepEqual(s.budgetCuts.map(i => i.name), ['Кофе'])
  assert.equal(L.rub(1234.5), '1\u00A0234,5\u00A0₽')
  assert.equal(L.parsePrice('89,90'), 89.9)
  assert.equal(L.parsePrice('абв'), undefined)
  assert.equal(L.parsePrice('0'), undefined)
})

test('блюда: недостающее, корзина, порядок по блюдам, совмещение', () => {
  const s = fresh()
  s.saveDish({ id: 'D', name: ' Салат ', emoji: '🥗', ingredients: ['Огурцы', 'Фета'], note: '' })
  s.add('Фета'); s.add('Хлеб')
  const d = s.state.dishes[0]
  assert.deepEqual(s.missing(d), ['Огурцы'])
  s.toggleGroupByDish(); s.addDishToList(d)
  assert.deepEqual(s.displayItems.map(i => i.name), ['Огурцы', 'Фета', 'Хлеб'])
  s.combine('Хлеб', 'фета')
  assert.equal(s.ui.menu.actions[0].title, 'Добавить «Хлеб» в «Салат»')
  s.runMenu(s.ui.menu.actions[0])
  assert.ok(d.ingredients.includes('Хлеб'))
  s.putDishInCart(d)
  assert.equal(s.boughtCount, 3)
})

test('сохранение переживает перезапуск, повреждённые данные откладываются', () => {
  const storage = fakeStorage()
  const a = new ShopStore(storage)
  a.add('Гвозди', 3)
  assert.equal(byName(new ShopStore(storage), 'Гвозди').qty, 3)
  const broken = fakeStorage({ 'shopamp.state': '{битый' })
  assert.equal(new ShopStore(broken).cards.length, 45)
  assert.equal(broken.m.get('shopamp.state.broken'), '{битый')
})

test('копия: чтение файла iPhone, чужой файл ничего не портит', () => {
  const s = fresh()
  s.importJSON(JSON.stringify({
    catalogSeeded: true, skin: 'mac',
    items: [{ id: 'A', name: 'Чай', qty: 2, bought: false }],
    memory: { 'чай': { name: 'Чай', purchases: [787000000.5], remind: true, priceHistory: [] } },
  }))
  assert.equal(L.toDate(787000000.5).getUTCFullYear(), 2025)
  assert.deepEqual([s.totalCount, s.cards.length, s.selectedItem.name], [1, 1, 'Чай'])
  for (const bad of ['[]', '{"a":1}', 'мусор', 'null']) assert.throws(() => s.importJSON(bad), undefined, bad)
  assert.equal(s.totalCount, 1)
})

test('удаление выбирает соседа, последний товар снимает выбор', () => {
  const s = fresh()
  s.add('Молоко'); s.add('Сыр')
  s.remove(byName(s, 'Сыр').id)
  assert.equal(s.selectedItem.name, 'Молоко')
  s.remove(s.ui.selectedID)
  assert.equal(s.ui.selectedID, undefined)
})

test('переименование переносит отдел и иконку', () => {
  const s = fresh()
  s.add('Штука'); s.setCategory('Штука', 'household'); s.setIcon('Штука', 'food_soap')
  s.update(byName(s, 'Штука').id, 'Новая штука', 200)
  assert.equal(s.category('Новая штука').id, 'household')
  assert.equal(s.icon('Новая штука'), 'food_soap')
  assert.equal(byName(s, 'Новая штука').qty, 99)
})

test('демо собирается', () => assert.ok(demoStore().totalCount > 3))

test('Свои значки: точные по названию, общие не портятся', () => {
  const cases = { 'Горчица': 'own_mustard', 'Кола': 'own_cola', 'Шоколад': undefined, 'Курица': 'own_chicken', 'Куриное филе': 'own_chicken_breast', 'Курица бедро': 'food_poultry_leg',
    'Хлеб': undefined, 'Хлеб бородинский': 'own_rye_bread', 'Сливки 33%': 'own_cream', 'Кокосовое молоко': 'own_coconut_milk', 'Молоко': undefined, 'Сок апельсиновый': 'food_cup_with_straw',
    'Тыквенные семечки': 'own_pumpkin_seeds', 'Селёдка': 'own_herring', 'Тилапия, рыбное филе': 'own_fish_fillet', 'Помидоры черри': 'own_cherry_tomatoes', 'Сыр': undefined, 'Творог 5%': 'own_cottage_cheese' }
  for (const [name, icon] of Object.entries(cases)) assert.equal(ownFood(name), icon, name)
  assert.equal(L.guessIcon('Шоколад'), 'food_chocolate_bar')
  assert.equal(L.guessIcon('Селёдка'), 'food_fish')
})

test('Свои значки: у каждого есть картинка во всех трёх скинах', () => {
  const names = readFileSync('src/ui/food.ts', 'utf8').match(/'(own|food)_\w+'/g).map(n => n.slice(1, -1))
  const only = { own_flour: 'winamp', own_chamomile: 'winamp', own_soda_can: 'sims' }   // нарисованы для одного скина
  for (const n of names) for (const skin of only[n] ? [only[n]] : ['winamp', 'sims', 'pixel']) assert.ok(existsSync(`public/${skin}/food/${n}.webp`), `${skin}: ${n}`)
})

test('Свои значки: полный набор во всех трёх скинах', () => {
  const common = readdirSync('public/food').filter(f => f.endsWith('.webp'))
  for (const skin of ['winamp', 'sims', 'pixel']) for (const f of common) assert.ok(existsSync(`public/${skin}/food/${f}`), `${skin}: ${f}`)
})

test('Выбор иконки: точные значки есть, одинаковых картинок нет, все файлы на месте', () => {
  const common = readdirSync('public/food').filter(f => f.startsWith('food_')).map(f => f.slice(0, -5))
  assert.deepEqual(iconChoice('mac', common), common)
  for (const skin of ['winamp', 'sims', 'pixel']) {
    const shown = iconChoice(skin, common), pictures = shown.map(a => readFileSync(`public/${skin}/food/${a}.webp`).toString('base64'))
    assert.ok(shown.includes('own_mustard') && shown.includes('own_herring'))
    assert.equal(new Set(pictures).size, shown.length, skin)
  }
})

test('Предметы одного скина: подставляются по названию только там, где нарисованы', () => {
  assert.equal(ownFood('Мука пшеничная', 'winamp'), 'own_flour')
  assert.equal(ownFood('Сахар', 'winamp'), 'own_flour')
  assert.equal(ownFood('Печенье без сахара', 'winamp'), undefined)
  assert.equal(ownFood('Мука', 'sims'), undefined)
  assert.equal(ownFood('Лимонад', 'sims'), 'own_soda_can')
  assert.ok(hasFood('own_flour', 'winamp') && !hasFood('own_flour', 'pixel') && !hasFood('own_mustard', 'mac') && hasFood('food_egg', 'mac'))
})
