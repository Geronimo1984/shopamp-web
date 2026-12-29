#!/usr/bin/env python3
"""Скин Macintosh из картинок Midjourney: полки магазина, папка в два слоя, тележка, полоски. Чёрные точки — с картинок, бумага под ними подкрашена.
Запуск: python3 tools/make_mac_store.py ../Midjourney_Mac public/mac   (координаты — под исходники 752×1584)"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

src, out = Path(sys.argv[1]), Path(sys.argv[2])
INK, PAPER = (46, 48, 54, 255), (239, 235, 215, 255)
shop, main = [Image.open(src / n).convert('L') for n in ('магазин_1.png', 'главная_4.png')]
assert shop.size == main.size == (752, 1584)
ink = lambda im, level=118: im.point(lambda v: 0 if v < level else 255)   # чёрное и белое

def soft(color, share):
    """Цвет, разбавленный бумагой: share — сколько от него осталось"""
    return tuple(round(c * share + p * (1 - share)) for c, p in zip(color, PAPER))

def save(im, name):
    im.save(out / f'{name}.webp', method=6, lossless=True)
    print(name, im.size, (out / f'{name}.webp').stat().st_size)

def paint(bw):
    im = Image.new('RGBA', bw.size, PAPER)
    im.paste(INK, mask=ImageOps.invert(bw))
    return im

def cut(bw, seeds):
    """Фон заливается от краёв и точек seeds до чёрного контура"""
    im, (w, h) = paint(bw), bw.size
    px, b = im.load(), bw.load()
    todo = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)] + seeds
    seen = set()
    while todo:
        x, y = todo.pop()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h) or b[x, y] == 0:
            continue
        seen.add((x, y))
        px[x, y] = (0, 0, 0, 0)
        todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    return im

# --- полки: за окном товара на картинке пусто, поэтому стена набрана из видимых кусков, соседние — зеркально
bw = ink(shop)
cells = [bw.crop((x, y, x + 78, y + 124)) for x in (0, 670) for y in (506, 631, 755)]
rows = ((4, 1, 2, 0), (2, 5, 3, 1), (1, 0, 5, 2), (0, 3, 4, 1), (5, 2, 0, 4), (3, 1, 5, 0), (4, 0, 2, 3), (2, 5, 1, 4), (1, 4, 3, 2), (0, 3, 4, 5))
wall = Image.new('L', (752, 124 * len(rows)), 255)
for r, row in enumerate(rows):
    for c, i in enumerate(row):
        x = c * 188 + 16
        wall.paste(cells[i], (x, r * 124))
        wall.paste(ImageOps.mirror(cells[i]), (x + 78, r * 124))
        d = ImageDraw.Draw(wall)
        for left in (x - 16, x + 156):                       # стойки между секциями
            d.rectangle((left, r * 124, left + 15, r * 124 + 124), fill=255)
            d.rectangle((left + (13 if left < x else 0), r * 124, left + (15 if left < x else 2), r * 124 + 124), fill=0)
counter = bw.crop((0, 974, 752, 1142))
plain = bw.crop((192, 1066, 316, 1142))
for x in (316, 344):                                         # падающие коробки закрывали прилавок
    counter.paste(plain, (x, 92))
store = Image.new('L', (752, wall.height + counter.height), 255)
store.paste(wall, (0, 0))
store.paste(counter, (0, wall.height))
WOOD, PANEL = (226, 190, 140), (214, 168, 120)
ROSE, SAGE, BUTTER, SKY, LILAC, CLAY = (236, 178, 170), (178, 208, 168), (243, 217, 144), (168, 202, 220), (204, 186, 220), (238, 186, 136)
tint = Image.new('RGB', store.size, WOOD)
d = ImageDraw.Draw(tint)
for r, row in enumerate(rows):
    for c, i in enumerate(row):
        d.rectangle((c * 188 + 16, r * 124 + 16, c * 188 + 171, r * 124 + 123), fill=(ROSE, SKY, SAGE, BUTTER, CLAY, LILAC)[(i + r + c) % 6])
top = wall.height                                            # прилавок: зелень, бутылки, виноград, помидоры, коробки
for a, b, color in ((0, 75, SAGE), (75, 135, SKY), (135, 192, LILAC), (192, 246, SAGE), (246, 368, (232, 140, 118)), (368, 458, SAGE),
                    (458, 548, BUTTER), (548, 652, ROSE), (652, 752, SAGE)):
    d.rectangle((a, top + 4, b, top + 91), fill=color)
d.rectangle((0, top + 92, 751, store.height), fill=PANEL)
tint = Image.blend(tint, Image.new('RGB', tint.size, PAPER[:3]), 0.55)
tint.paste((112, 106, 108), mask=ImageOps.invert(store))        # точки мягче, чем на карточке: полки остаются фоном
save(tint, 'store')

# --- папка: сзади корешок и то, что в ней лежит, спереди — стенка
box = (150, 1160, 604, 1518)
folder = bw.crop(box)
ImageDraw.Draw(folder).rectangle((176, 0, 454, 33), fill=255)
ImageDraw.Draw(folder).rectangle((172, 0, 252, 43), fill=255)
back = cut(folder, [])
px = back.load()                                             # середина стенки — ровными точками вместо пятен
for y in range(94, back.height):                             # заливка просочилась внутрь сквозь точки контура
    line = [x for x in range(back.width) if px[x, y][3]]
    for x in range(line[0], line[-1] + 1) if line else ():
        px[x, y] = px[x, y] if px[x, y][3] else PAPER
solid = lambda x, y: 0 <= x < back.width and 0 <= y < back.height and px[x, y][3]
inner = [(x, y) for y in range(104, 336) for x in range(back.width) if solid(x - 9, y) and solid(x + 9, y)]
for x, y in inner:
    px[x, y] = (190, 160, 116, 255) if x // 2 % 2 == 0 and y // 2 % 2 == 0 else PAPER
MANILA = (*soft((240, 206, 124), 0.55), 255)
for y in range(back.height):
    for x in range(back.width):
        inside = 54 <= y < 92 and 24 <= x < 430              # то, что лежит в папке, остаётся белым
        if px[x, y] == PAPER and not inside:
            px[x, y] = MANILA
save(back, 'folder')
front = back.copy()
front.paste((0, 0, 0, 0), (0, 0, front.width, 92))
save(front, 'folder_front')

save(cut(ink(main.crop((74, 242, 178, 330))), []), 'cart')

# --- полоски шапки: шесть цветов старого яблока между чёрными
RAINBOW = ((122, 176, 98), (240, 200, 88), (232, 152, 78), (214, 98, 88), (158, 104, 160), (92, 152, 200))
stripes = Image.new('RGB', (144, 40))
for y in range(40):
    for x in range(144):
        n = (x // 2 + y // 2) % 72
        stripes.putpixel((x, y), INK[:3] if n % 12 < 5 else soft(RAINBOW[n // 12], 0.5))
save(stripes, 'stripes')
