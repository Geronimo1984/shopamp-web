#!/usr/bin/env python3
"""Значки еды для «Симс», Pixel и Winamp из листов Midjourney 6×6.
Запуск: python3 tools/make_food_sets.py .. public [sims|pixel|winamp] [food_…]   (рядом с проектом — папки Midjourney_Sims и Midjourney_Pixel)"""
import shutil
import sys
from collections import deque
from multiprocessing import Pool
from pathlib import Path
from PIL import Image, ImageFilter

root, public = Path(sys.argv[1]), Path(sys.argv[2])
SIZE, R = 132, 90
LIST1 = ['own_' + n for n in ('bacon sour_cream cottage_cheese rye_bread oyster_sauce mozzarella parmesan feta brazil_nuts walnut cocoa coconut_flakes '
         'coconut_oil coconut_milk cola herring fish_fillet cream mustard caviar olives mussels green_beans macadamia pumpkin_seeds pills '
         'chicken_breast chicken paper_towels sweetener buckwheat sponge chamomile_tea cherry_tomatoes toothpaste cinnamon').split()]
LIST2 = ['food_' + n for n in ('avocado banana droplet hot_beverage cut_of_meat shrimp poultry_leg glass_of_milk cucumber butter cup_with_straw cheese_wedge '
         'roll_of_paper bread garlic chocolate_bar egg red_apple lemon tomato carrot potato onion broccoli mushroom cooked_rice spaghetti beer_mug '
         'teapot cookie ice_cream shortcake honey_pot salt soap lotion_bottle').split()]
# основной лист каждого списка и отдельные значки, которые лучше вышли на соседних: имя → (лист, ряд, столбец)
LIST3 = ['food_' + n for n in ('peach pear grapes strawberry blueberries cherries watermelon melon mango pineapple kiwi_fruit tangerine '
         'coconut bell_pepper hot_pepper ear_of_corn eggplant pea_pod beans leafy_green herb ginger_root roasted_sweet_potato peanuts '
         'olive croissant bagel pretzel flatbread waffle pancakes doughnut cupcake birthday_cake pie custard').split()]
LIST4 = ['food_' + n for n in ('pizza hamburger hot_dog french_fries sandwich taco burrito stuffed_flatbread sushi rice_ball bento_box dumpling '
         'falafel curry_rice steaming_bowl pot_of_food shallow_pan_of_food cooking fondue green_salad meat_on_bone crab lobster squid '
         'oyster popcorn candy lollipop shaved_ice bubble_tea mate bottle_with_popping_cork clinking_glasses wine_glass cocktail_glass tropical_drink').split()]
HOME = ('basket shopping_cart shopping_bags broom bucket plunger toilet toothbrush razor battery light_bulb candle bubbles ice adhesive_bandage '
        'thermometer baby_bottle lipstick cat dog paw_prints mouse_trap bouquet tulip sunflower potted_plant four_leaf_clover '
        'leaf_fluttering_in_wind wood tumbler_glass ')
LIST5 = {skin: ['food_' + n for n in (HOME + more).split()] for skin, more in dict(
    winamp='avocado garlic shrimp jar bowl_with_spoon chestnut', sims='baguette_bread beverage_box canned_food green_apple beer_mug droplet',
    pixel='baguette_bread beverage_box canned_food green_apple jar bowl_with_spoon').items()}
# основной вариант каждого листа и значки, которые лучше вышли на соседних: имя → (лист, ряд, столбец)
PACKS = 'food_droplet own_olives own_mozzarella own_pumpkin_seeds own_macadamia own_brazil_nuts own_coconut_flakes own_mussels own_green_beans'.split()
SETS = {
    'sims': ({1: 2, 2: 2, 3: 2, 4: 3, 5: 2},
             dict(own_parmesan=('лист1_0', 1, 0), own_mustard=('лист1_3', 2, 5), food_fish=('лист1_3', 2, 2), food_soft_ice_cream=('лист2_0', 5, 0),
                  food_soap=('лист2_1', 5, 4), food_shrimp=('лист2_1', 0, 5), food_cup_with_straw=('лист2_1', 1, 4),
                  food_beer_mug=('лист5_1', 5, 4), food_paw_prints=('лист5_1', 3, 2), food_toilet=('лист5_1', 1, 0),
                  food_crab=('лист4_1', 3, 4), food_cherries=('лист3_1', 0, 5), food_canned_food=('лист5_1', 5, 2), food_plunger=('лист5_1', 0, 5),
                  food_shopping_cart=('лист5_1', 0, 1), food_squid=('лист4_1', 3, 5), food_lobster=('лист4_1', 3, 3), food_pancakes=('лист3_1', 5, 0), food_doughnut=('лист3_1', 5, 1),
                  **{name: ('упаковки_0', *divmod(i, 3)) for i, name in enumerate(PACKS) if name != 'own_macadamia'},
                  own_macadamia=('упаковки_1', 1, 1))),
    'pixel': ({1: 0, 2: 0, 3: 1, 4: 2, 5: 3},
              dict(own_parmesan=('лист1_3', 1, 0), own_green_beans=('лист1_3', 3, 4), own_pumpkin_seeds=('лист1_1', 4, 0),
                   food_fish=('лист1_3', 2, 3), food_soft_ice_cream=('лист2_2', 5, 0), food_custard=('лист3_0', 5, 5), food_croissant=('лист3_0', 4, 1),
                   food_fondue=('лист4_2', 3, 0), food_green_salad=('лист4_2', 3, 2), food_meat_on_bone=('лист4_2', 3, 3),
                   food_lobster=('лист4_2', 3, 4), food_crab=('краб_0', 0, 0))),
    'winamp': ({3: 0, 4: 2, 5: 2},                           # первые листы Winamp режет make_winamp_food.py
               dict(food_melon=('лист3_0', 1, 0), food_watermelon=('лист3_0', 1, 1), food_bubbles=('лист5_0', 2, 0),
                    food_tulip=('лист5_0', 3, 5), food_four_leaf_clover=('лист5_0', 4, 2), food_toothbrush=('лист5_0', 1, 1), food_avocado=('лист5_0', 5, 0))),
}
# похожее уже нарисовано под продукты из списка
SAME = dict(bacon='own_bacon', sponge='own_sponge', pill='own_pills', sheaf_of_rice='own_buckwheat', teacup_without_handle='own_chamomile_tea',
            chestnut='own_walnut', jar='own_coconut_oil', bowl_with_spoon='own_sour_cream')
LIST5_ROW = 'avocado garlic shrimp jar bowl_with_spoon chestnut'.split()
# середины рядов и столбцов в точках листа 1024×1024
def grid(sheet, skin):
    if sheet[4] in '12':
        size, xs, ys = 496, (41, 124, 207, 290, 372, 455), (41, 125, 207, 289, 370, 450)
    else:
        size, xs, ys = 448, (37, 111, 187, 262, 336, 411), (37, 111, 186, 261, 336, 411)
        ys = {'pixel5': (36, 110, 183, 256, 330, 405), 'winamp4': (36, 110, 186, 256, 331, 406)}.get(skin + sheet[4], ys)
        if skin == 'winamp' and sheet == 'лист5_2': xs, ys = (40, 116, 187, 261, 334, 407), (51, 124, 194, 266, 337, 408)
        if skin == 'winamp' and sheet == 'лист5_0': xs, ys = (41, 115, 188, 259, 332, 404), (45, 115, 188, 259, 332, 405)
    return [[round(v * 1024 / size) for v in line] for line in (xs, ys)]

HOLES = {'own_cherry_tomatoes'} | {'food_' + n for n in ('shrimp teapot pretzel basket shallow_pan_of_food shopping_cart shopping_bags beer_mug '
                                                       'lobster cherries').split()}   # фон виден и сквозь предмет
CLEAR = {'food_bubbles', 'food_ice'}                         # прозрачное: фон снимаем осторожнее
# лишнее рядом с предметом: (слева, сверху, справа, снизу) от середины клетки
KEEP = {('sims', 'own_mozzarella'): (R, R, 52, R), ('sims', 'food_steaming_bowl'): (R, 30, R, R), ('pixel', 'food_tropical_drink'): (R, R, R, 63),
        **{('winamp', 'food_' + n): (72, R, R, 66) for n in LIST5_ROW}}

def is_background(skin, im, name, sheet):
    """Winamp — чёрное, Pixel — ровный светлый; «Симс» — голубой фон любой яркости, то есть вместе с тенью"""
    if skin == 'winamp':
        return lambda p, x, y: max(p) < 62
    if skin == 'pixel' and sheet[4] != '5':                  # белые листы; у пятого фон розовый
        return lambda p, x, y: min(p) > 232
    if sheet.startswith('упаковки'):                        # розовая клетка со скруглёнными белыми углами, к низу светлее
        def check(p, x, y):
            if min(x, 2 * R - 1 - x) + min(y, 2 * R - 1 - y) < 34 and min(p) > 175:
                return True
            bg = im.getpixel((5 if x < R else 2 * R - 6, min(max(y, 30), 2 * R - 31)))
            k = sum(a * b for a, b in zip(p, bg)) / sum(c * c for c in bg)
            return 0.5 < k < 1.25 and sum(abs(a - k * b) for a, b in zip(p, bg)) < 40
        return check
    corner = [im.getpixel((x, y)) for y in (9, 2 * R - 10) for x in (9, 2 * R - 10)]   # фон неровный — считаем по углам клетки
    if skin == 'pixel':
        bg = sorted(corner, key=sum)[2]
        return lambda p, x, y: max(abs(a - b) for a, b in zip(p, bg)) < 20
    def check(p, x, y):
        u, v = x / (2 * R), y / (2 * R)
        bg = [(a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v for a, b, c, d in zip(*corner)]
        k = sum(a * b for a, b in zip(p, bg)) / sum(c * c for c in bg)
        if name in CLEAR:
            return 0.96 < k < 1.04 and sum(abs(a - k * b) for a, b in zip(p, bg)) < 12
        return (0.86 if name == 'food_blueberries' else 0.5) < k < 1.17 and sum(abs(a - k * b) for a, b in zip(p, bg)) < 36
    return check

def cut(job):
    skin, name, sheet, row, col = job
    page = Image.open(root / f'Midjourney_{skin.title()}' / f'{sheet}.png').convert('RGB')
    if sheet.startswith('лист'):
        xs, ys = grid(sheet, skin)
    elif sheet.startswith('упаковки'):                       # лист 3×3
        third = page.width / 3
        page = page.crop([round(v) for v in (col * third, row * third, (col + 1) * third, (row + 1) * third)]).resize((2 * R, 2 * R), Image.LANCZOS)
        row, col, xs, ys = 0, 0, [R], [R]
    else:                                                    # отдельная картинка с одним предметом
        page = page.resize((134, 134), Image.LANCZOS)
        big = Image.new('RGB', (2 * R, 2 * R), (255, 255, 255))
        big.paste(page, (R - 67, R - 67))
        page, xs, ys = big, [R], [R]
    im = Image.new('RGB', (2 * R, 2 * R), page.getpixel((min(xs[col] + R - 8, page.width - 6), max(ys[row] - R + 8, 4))))
    im.paste(page, (R - xs[col], R - ys[row]))
    n, px, free = 2 * R, im.load(), is_background(skin, im, name, sheet)
    border = [(i, j) for i in range(n) for j in (0, n - 1)] + [(j, i) for i in range(n) for j in (0, n - 1)]
    if skin == 'sims' and name in HOLES:
        border = [(i, j) for i in range(n) for j in range(n)]
    outside, todo = set(), deque(p for p in border if free(px[p], *p))
    outside.update(todo)
    while todo:
        x, y = todo.popleft()
        for p in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= p[0] < n and 0 <= p[1] < n and p not in outside and free(px[p], *p):
                outside.add(p)
                todo.append(p)
    # пятна, которые касаются края клетки, — соседи; мелочь — пыль
    l, t, r, b = KEEP.get((skin, name), (R,) * 4)
    left, alpha = {(x, y) for x in range(R - l, R + r) for y in range(R - t, R + b)} - outside, Image.new('L', (n, n))
    a = alpha.load()
    while left:
        start = left.pop()
        blob, todo = [start], deque([start])
        while todo:
            x, y = todo.popleft()
            for p in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1), (x + 1, y + 1), (x - 1, y - 1), (x + 1, y - 1), (x - 1, y + 1)):
                if p in left:
                    left.remove(p)
                    blob.append(p)
                    todo.append(p)
        core = sum(abs(x - R) < 66 and abs(y - R) < 66 for x, y in blob) / len(blob)
        if len(blob) > (600 if sheet.startswith('упаковки') else 60) and core > (0.4 if sheet.startswith('упаковки') else 0.6):
            for p in blob:
                a[p] = 255
    if skin == 'sims':                                       # срезать голубую кайму и смягчить край
        alpha = (alpha if name == 'food_cherries' else alpha.filter(ImageFilter.MinFilter(3))).filter(ImageFilter.GaussianBlur(0.7))
    im.putalpha(alpha)
    im = im.crop(alpha.getbbox())
    k = 126 / max(im.size)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    full = Image.new('RGBA', (SIZE, SIZE))
    full.paste(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2))
    full.save(public / skin / 'food' / f'{name}.webp', quality=86, method=6)

if __name__ == '__main__':
    skins = [a for a in sys.argv[3:] if a in SETS] or list(SETS)
    only = {a for a in sys.argv[3:] if a not in SETS}        # можно назвать отдельные значки
    cuts = []
    for skin in skins:
        pages, better = SETS[skin]
        (public / skin / 'food').mkdir(exist_ok=True)
        names = {1: LIST1, 2: LIST2, 3: LIST3, 4: LIST4, 5: LIST5[skin]}
        where = {name: (f'лист{n}_{page}', *divmod(i, 6)) for n, page in pages.items() for i, name in enumerate(names[n])}
        where.update(better)
        cuts += [(skin, name, *place) for name, place in where.items() if place and (not only or name in only)]
    with Pool(4) as pool:
        pool.map(cut, cuts)
    for skin in skins:
        folder = public / skin / 'food'
        for name, own in SAME.items():
            if 'food_' + name not in LIST5[skin]:
                shutil.copy(folder / f'{own}.webp', folder / f'food_{name}.webp')
        files = list(folder.glob('*.webp'))
        print(skin, len(files), 'значков,', sum(f.stat().st_size for f in files) // 1024, 'КБ')
