#!/usr/bin/env python3
"""Главная Pixel Moon: комната Midjourney с прозрачными стёклами (за ними летят планета и Кирби)
и автомат, вырезанный из картинки Kirby Crane Fever.
Запуск: python3 tools/make_pixel_room.py реф_5_комната.png public/pixel   (координаты — под исходник 1424×848)"""
import sys
from PIL import Image, ImageDraw

out = sys.argv[2]
room = Image.open(sys.argv[1]).convert('RGBA')
assert room.size == (1424, 848)
px = room.load()
for x in range(335, 1092):
    for y in range(50, 478):
        r, g, b, _ = px[x, y]
        if r < 38 and g < 42 and b < 78:
            px[x, y] = (0, 0, 0, 0)
# звёзды большого стекла рисует приложение; подвески и цветок остаются
for box in ((524, 56, 980, 468), (524, 215, 1082, 398)):
    room.paste((0, 0, 0, 0), box)
# пол и коврик продолжаем вниз под кнопку: край коврика идёт наискосок, поэтому строки берём выше и сдвигаем
tall = Image.new('RGBA', (1424, 1009))
tall.paste(room, (0, 0))
tp = tall.load()
for y in range(848, 1009):
    for x in range(1424):
        tp[x, y] = tp[x - 108, y - 100] if x >= 900 else tp[740 + x % 240, 700 + (y - 848) % 140]
room = tall.crop((175, 28, 1424, 1009))
room.save(f'{out}/home.webp', quality=84, method=6)

crane = Image.open(f'{out}/crane.webp').convert('RGBA')
mask = Image.new('L', crane.size)
ImageDraw.Draw(mask).polygon([(33, 58), (46, 57), (52, 45), (59, 44), (67, 56), (81, 54), (83, 62), (104, 69), (104, 165), (97, 166), (88, 170), (88, 174),
                              (78, 174), (77, 170), (53, 169), (52, 166), (41, 166), (40, 168), (31, 167), (30, 146), (24, 143), (24, 135), (29, 134), (29, 69), (39, 68)], fill=255)
cp, mp, (w, h) = crane.load(), mask.load(), crane.size
# тёмное небо, которое попало внутрь контура, снимаем от его края
todo, seen = [(x, y) for x in range(w) for y in range(h) if not mp[x, y]], set()
while todo:
    x, y = todo.pop()
    for p in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
        if 0 <= p[0] < w and 0 <= p[1] < h and p not in seen and mp[p] and cp[p][0] < 62 and cp[p][1] < 62 and cp[p][2] < 135:
            seen.add(p)
            todo.append(p)
for x in range(w):
    for y in range(h):
        r, g, b, _ = cp[x, y]
        star = 164 < y < 183 and 26 < x < 113 and r > 150 and g > 120 and r > b + 25   # звёздочки у ножек
        if ((x, y) in seen or not mp[x, y]) and not star:
            cp[x, y] = (0, 0, 0, 0)
crane.save(f'{out}/crane_cut.webp', lossless=True, method=6)
