// Скины со своими значками еды: рисунки в public/<скин>/food (tools/make_winamp_food.py, tools/make_food_sets.py).
// Там есть и точные значки own_*.webp: у горчицы своя банка, а не хот-дог
// Ключ ищется с начала слова («кола» не находится в «шоколаде»), выигрывает первая строка
export const FOOD_SKINS = ['winamp', 'sims', 'pixel']
// у этих общих значков в скинах та же картинка, что у точных: в выборе хватит одной
const SAME = ['food_bacon', 'food_sponge', 'food_pill', 'food_sheaf_of_rice', 'food_teacup_without_handle']
const SAME_IN: Record<string, string[]> = { sims: ['food_chestnut', 'food_jar', 'food_bowl_with_spoon'], pixel: ['food_chestnut'] }

const OWN: [string, string][] = [
  ['food_poultry_leg', 'курица бедр|куриное бедр|куриные бедр|бедро|бёдра|голень|голени|окорочк|крылышк|крылья'],
  ['own_chicken_breast', 'куриное филе|филе кур|филе индейки|куриная груд|грудка'], ['own_chicken', 'курица|цыпл[её]нок|индейка'],
  ['own_bacon', 'бекон|грудинка'], ['own_sour_cream', 'сметан'], ['own_cottage_cheese', 'творог|зерн[её]ный творог'],
  ['own_rye_bread', 'бородинск|хлеб бородинск|ржаной|ч[её]рный хлеб'], ['own_mozzarella', 'моцарел|буррат'],
  ['own_parmesan', 'пармезан|гойя|грана'], ['own_feta', 'фета|фету |брынз'],
  ['own_brazil_nuts', 'бразильск'], ['own_walnut', 'грецк'], ['own_macadamia', 'макадами'], ['own_pumpkin_seeds', 'семечк|тыквенные сем'],
  ['own_cocoa', 'какао'], ['own_coconut_flakes', 'кокосовая струж'], ['own_coconut_oil', 'кокосовое масло'], ['own_coconut_milk', 'кокосовое молоко|кокосовые слив'],
  ['own_cola', 'кола|кока-кола|пепси'], ['food_cup_with_straw', 'сок'], ['own_cream', 'сливки'],
  ['own_herring', 'сел[её]дка|сельдь|скумбри'], ['own_fish_fillet', 'тилапи|рыбное филе|филе рыб|филе трес|треска|минтай'],
  ['own_caviar', 'икра'], ['own_mussels', 'мидии|мидий'], ['own_mustard', 'горчиц'], ['own_oyster_sauce', 'соус|устричн|соевый'],
  ['own_olives', 'маслин'], ['own_green_beans', 'стручковая|зел[её]ная фасоль'], ['own_cherry_tomatoes', 'черри'], ['own_buckwheat', 'гречк|гречнев'],
  ['own_sweetener', 'заменитель сахар|сахарозаменител|подсластител|стевия|эритрит'], ['own_cinnamon', 'кориц'], ['own_chamomile_tea', 'ромашк|травяной чай'],
  ['own_pills', 'таблетк|витамин'], ['own_paper_towels', 'бумажные полотенц|полотенц'], ['own_sponge', 'губк|тряпк'], ['own_toothpaste', 'зубная паст'],
]
// предметы, нарисованные только для одного скина; пустые слова — только в окне выбора
const EXTRA: Record<string, [string, string][]> = {
  winamp: [['own_flour', 'мука|муки|крахмал|сахарн[а-я]+ пудр|сахарный песок|сахар$'], ['own_chamomile', '']],
  sims: [['own_soda_can', 'газировк|лимонад|фанта|спрайт|энергетик']],
}
const rule = ([asset, words]: [string, string]) => [asset, new RegExp(words ? `(^|[^а-яё])(${words})` : '$^')] as const
const RULES = OWN.map(rule), EXTRA_RULES = Object.fromEntries(Object.entries(EXTRA).map(([skin, list]) => [skin, list.map(rule)]))

/** Точный значок по названию; undefined — подойдёт общий */
export const ownFood = (name: string, skin = ''): string | undefined =>
  [...RULES, ...EXTRA_RULES[skin] ?? []].find(([, words]) => words.test(name.toLowerCase()))?.[0]

/** Есть ли такой рисунок в скине: выбранный в другом скине может отсутствовать */
export const hasFood = (asset: string, skin: string) => asset.startsWith('food_') || (FOOD_SKINS.includes(skin)
  && (OWN.some(([a]) => a === asset) || !!EXTRA[skin]?.some(([a]) => a === asset)))

/** Что показать в окне выбора: в скинах со своей едой сначала точные значки, потом общие */
export const iconChoice = (skin: string, common: string[]): string[] => !FOOD_SKINS.includes(skin) ? common
  : [...new Set(OWN.map(([asset]) => asset).filter(a => a.startsWith('own_'))), ...(EXTRA[skin] ?? []).map(([asset]) => asset), ...common.filter(a => !SAME.includes(a) && !SAME_IN[skin]?.includes(a))]
