#!/usr/bin/env python3
"""Значки еды скина Winamp: первые листы Midjourney; листы 3–5 режет make_food_sets.py.
Запуск: python3 tools/make_winamp_food.py ../Midjourney_Winamp public/winamp/food"""
import sys
from collections import deque
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter

src, out = map(Path, sys.argv[1:3])
SIZE, LINE = 132, (150, 132, 246, 255)
# лист: значок → (ряд, столбец)
SHEETS = {
    3: dict(banana=(0, 0), green_apple=(0, 1), lemon=(0, 2), tomato=(0, 3), cucumber=(0, 4), carrot=(0, 5),
            potato=(1, 0), onion=(1, 1), broccoli=(1, 2), mushroom=(1, 3), glass_of_milk=(1, 4), cheese_wedge=(1, 5),
            egg=(2, 0), butter=(2, 1), cut_of_meat=(2, 2), poultry_leg=(2, 3), fish=(2, 4), baguette_bread=(2, 5),
            cooked_rice=(3, 0), spaghetti=(3, 1), canned_food=(3, 2), droplet=(3, 5),
            beverage_box=(4, 0), hot_beverage=(4, 1), teapot=(4, 2), beer_mug=(4, 3), chocolate_bar=(4, 5),
            cookie=(5, 0), soft_ice_cream=(5, 1), shortcake=(5, 2), roll_of_paper=(5, 3), soap=(5, 4), lotion_bottle=(5, 5)),
    4: dict(red_apple=(0, 1), bread=(2, 4), salt=(3, 4)),
    2: dict(honey_pot=(4, 1)),
    1: dict(ice_cream=(5, 1), cup_with_straw=(4, 1)),
}
# продукты из её списка: таких картинок в общем наборе нет, к названиям их привязывает src/ui/food.ts
OWN = {
    6: ('bacon sour_cream cottage_cheese rye_bread oyster_sauce mozzarella parmesan feta brazil_nuts walnut cocoa coconut_flakes '
        'coconut_oil coconut_milk cola herring fish_fillet cream mustard caviar olives mussels green_beans macadamia '
        'pumpkin_seeds pills chicken_breast chicken . sweetener buckwheat sponge chamomile_tea cherry_tomatoes toothpaste cinnamon').split(),
    5: ['.'] * 27 + ['paper_towels'],
}
COLUMNS = {6: 6, 5: 5}
GRID = {6: ((62, 190, 316, 442, 570, 697), (60, 185, 310, 433, 558, 685)), 5: ((74, 230, 380, 532, 685), (54, 164, 270, 378, 487, 595, 703)), 1: ((60, 188, 316, 444, 570, 700), (74, 196, 320, 443, 565, 688)), 2: ((50, 180, 311, 441, 570, 700), (43, 150, 260, 370, 479, 586, 697)),
        3: ((57, 186, 315, 444, 572, 700), (75, 193, 313, 433, 553, 672)), 4: ((65, 191, 318, 443, 570, 695), (66, 188, 312, 435, 559, 682))}

def cut(sheet, row, col):
    """Предмет — самое большое светлое пятно у центра клетки; чёрное снаружи — фон, внутри — рисунок"""
    k = sheet.width / 760
    xs, ys = GRID[n]
    cx, cy, r = xs[col] * k, ys[row] * k, 74 * k
    im = Image.new('RGB', (round(2 * r),) * 2)
    im.paste(sheet, (round(r - cx), round(r - cy)))
    if n == 3:                                              # на третьем листе под значками цифры, а сверху шапка окна
        im.paste((0, 0, 0), (0, round(r + 44.5 * k), im.width, im.height))
        im.paste((0, 0, 0), (0, 0, im.width, max(round(r - cy + 29 * k), 0)))
    if n == 5:                                              # розовая тень
        px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                red, green, blue = px[x, y]
                if red > 170 and blue > 170 and min(red, blue) - green > 28:
                    px[x, y] = (0, 0, 0)
    light = im.convert('RGB').split()
    light = ImageChops.lighter(ImageChops.lighter(light[0], light[1]), light[2]).point(lambda v: 255 if v > 64 else 0)
    w, h = im.size
    px, seen, best = light.load(), set(), set()
    for y0 in range(h):
        for x0 in range(w):
            if px[x0, y0] and (x0, y0) not in seen:
                blob, todo = {(x0, y0)}, deque([(x0, y0)])
                while todo:
                    x, y = todo.popleft()
                    for p in [(x + i, y + j) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)]:
                        if p not in blob and 0 <= p[0] < w and 0 <= p[1] < h and px[p]:
                            blob.add(p); todo.append(p)
                seen |= blob
                mid = sum(abs(x - w / 2) + abs(y - h / 2) < 40 * k for x, y in blob)
                if mid and len(blob) > len(best):
                    best = blob
    mask = Image.new('L', im.size)
    m = mask.load()
    for p in best:
        m[p] = 255
    # фон — чёрное, до которого можно дойти от края
    outside, todo = {(0, 0)}, deque([(0, 0)])
    while todo:
        x, y = todo.popleft()
        for p in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= p[0] < w and 0 <= p[1] < h and p not in outside and not m[p]:
                outside.add(p); todo.append(p)
    alpha = Image.new('L', im.size, 255)
    a = alpha.load()
    for p in outside:
        a[p] = 0
    im.putalpha(alpha)
    return im.crop(im.getbbox())

def place(im, line=False):
    k = (122 if line else 126) / max(im.size)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    full = Image.new('RGBA', (SIZE, SIZE))
    full.paste(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2))
    if line:
        solid = full.getchannel('A').point(lambda v: 255 if v > 110 else 0)
        full.paste(LINE, mask=ImageChops.subtract(solid.filter(ImageFilter.MaxFilter(5)), solid))
    return full

ready = {}
for n, items in SHEETS.items():
    sheet = Image.open(src / f'еда_{n}.png').convert('RGB')
    for name, (row, col) in items.items():
        im = cut(sheet, row, col)
        ready[name] = place(im)
for n, names in OWN.items():
    sheet = Image.open(src / f'еда_{n}.png').convert('RGB')
    for i, name in enumerate(names):
        if name != '.':
            place(cut(sheet, *divmod(i, COLUMNS[n])), n == 5).save(out / f'own_{name}.webp', quality=88, method=6)
for name, im in ready.items():
    im.save(out / f'food_{name}.webp', quality=88, method=6)
# предметы, которых больше нигде нет: имя → (лист, ряд, столбец)
GRID[7] = ((60, 190, 315, 445, 570, 700), (56, 172, 285, 395, 495, 592, 692))
for name, (n, row, col) in dict(own_flour=(3, 3, 4), own_chamomile=(7, 6, 2)).items():
    place(cut(Image.open(src / f'еда_{n}.png').convert('RGB'), row, col)).save(out / f'{name}.webp', quality=88, method=6)
print('значков', len(ready), '+ свои')
