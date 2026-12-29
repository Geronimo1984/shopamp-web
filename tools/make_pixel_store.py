#!/usr/bin/env python3
"""Магазин Pixel Moon из картинок Midjourney: комната с полками, кошка, рюкзак в два слоя, кнопки и панельки.
Запуск: python3 tools/make_pixel_store.py папка_с_картинками public/pixel   (координаты — под исходники 752×1584)"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

src, out = Path(sys.argv[1]), Path(sys.argv[2])
room, keys, books, luna = [Image.open(src / n).convert('RGB') for n in
                           ('реф_1_полки_панельки.webp', 'реф_2_кнопки.webp', 'mj_образец.png', 'реф_4_кошка.webp')]
assert {i.size for i in (room, keys, books, luna)} == {(752, 1584)}

def save(im, name, **kw):
    im.save(out / f'{name}.webp', method=6, **(kw or {'lossless': True}))
    print(name, im.size, (out / f'{name}.webp').stat().st_size)

def cut(im, box, seeds, tol, extra=lambda c: False):
    """Вырезает предмет: фон заливается от краёв и от точек seeds, пока цвет близок к соседнему фону"""
    c = im.crop(box).convert('RGBA')
    px, (w, h) = c.load(), c.size
    refs = [im.getpixel(p) for p in seeds]
    is_bg = lambda p: extra(p) or any(max(abs(p[k] - r[k]) for k in range(3)) <= tol for r in refs)
    todo = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    todo += [(x - box[0], y - box[1]) for x, y in seeds if box[0] <= x < box[2] and box[1] <= y < box[3]]
    seen = set()
    while todo:
        x, y = todo.pop()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h) or not is_bg(px[x, y]):
            continue
        seen.add((x, y))
        todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    for p in seen:
        px[p] = (0, 0, 0, 0)
    return c

# --- комната: с картинки убраны панельки и карточка, полки достроены, на них книжки с другого образца
WALL = (241, 212, 238)
r = room.copy()
d = ImageDraw.Draw(r)
def spread(box, dest):               # кусок растянуть на область
    r.paste(room.crop(box).resize((dest[2] - dest[0], dest[3] - dest[1]), Image.NEAREST), dest[:2])
d.rectangle((0, 0, 751, 1100), fill=WALL)
spread((212, 400, 400, 401), (212, 0, 400, 1100))
spread((230, 400, 231, 401), (0, 0, 212, 1100))
# окно
spread((372, 400, 400, 401), (372, 0, 400, 1100))
d.rectangle((400, 0, 751, 178), fill=(222, 198, 236))
r.paste(room.crop((400, 178, 610, 584)), (400, 178))
r.paste(room.crop((610, 242, 752, 584)), (610, 242))
spread((600, 178, 601, 242), (610, 178, 752, 242))
spread((610, 246, 752, 247), (610, 222, 752, 242))
spread((400, 520, 752, 521), (400, 584, 752, 740))
for x, y in ((470, 640), (590, 610), (700, 660)):
    r.paste(room.crop((526, 540, 552, 576)), (x, y))
spread((740, 740, 741, 806), (430, 740, 752, 806))
spread((400, 520, 430, 521), (400, 740, 430, 806))
spread((740, 860, 741, 861), (400, 806, 752, 1100))
# полки и то, что на них стоит
for y in (440, 663, 886):
    r.paste(room.crop((0, 440, 254, 504)), (0, y))
r.paste(room.crop((0, 236, 254, 281)), (0, 236))
r.paste(room.crop((0, 282, 75, 440)), (0, 282))
r.paste(books.crop((43, 596, 166, 733)), (96, 303))
r.paste(room.crop((0, 505, 78, 655)), (0, 513))
spread((34, 584, 35, 655), (34, 592, 74, 663))   # низ коробки был под карточкой
spread((74, 570, 78, 571), (74, 592, 78, 663))
r.paste(books.crop((595, 596, 737, 733)), (92, 526))
r.paste(room.crop((90, 282, 211, 440)), (24, 728))
# плинтус
spread((600, 985, 601, 986), (0, 965, 752, 1006))
d.rectangle((0, 1006, 751, 1100), fill=(222, 197, 238))
save(r.crop((0, 130, 752, 1030)), 'room', quality=90)

# --- кошка; вторая картинка — с закрытыми глазами
shadow = lambda p: p[2] > 200 and p[0] > 100 and p[2] - p[0] < 130 and abs(p[0] - p[1]) < 32
cat = cut(luna, (492, 1156, 670, 1380), [(490, 1200), (490, 1360)], 26, shadow)
save(cat, 'luna_shop')
blink = cat.copy()
b = ImageDraw.Draw(blink)
fur, line = luna.getpixel((560, 1205)), (12, 12, 34)
for x0, x1 in ((541, 551), (574, 598)):
    b.rectangle((x0 - 492, 1220 - 1156, x1 - 492, 1250 - 1156), fill=(*fur, 255))
    b.rectangle((x0 - 492, 1240 - 1156, x1 - 492, 1242 - 1156), fill=(*line, 255))
save(blink, 'luna_blink')

# --- рюкзак: back — целиком, front — передняя стенка, товары падают между ними
bag = cut(books, (6, 1020, 341, 1389), [(200, 900), (48, 1345), (52, 1345)], 16)
save(bag, 'bag')
front = bag.copy()
front.paste((0, 0, 0, 0), (0, 0, 335, 1198 - 1020))
save(front, 'bag_front')

# --- кнопки-клавиши: углы как на картинке, середина тянется
def key(name, box, side, mid_x, mid_y):
    x0, y0, x1, y1 = box
    im = cut(keys, box, [(560, 1500)], 14)
    k, m = Image.new('RGBA', (side * 2 + 8, side * 2 + 8)), side + 8
    w, h = im.size
    xs, ys = ((0, side, 0), (mid_x - x0, 8, side), (w - side, side, m)), ((0, side, 0), (mid_y - y0, 8, side), (h - side, side, m))
    for sx, sw, dx in xs:
        for sy, sh, dy in ys:
            k.paste(im.crop((sx, sy, sx + sw, sy + sh)), (dx, dy))
    k.putpixel((side, side), k.getpixel((side + 2, side + 2)))
    save(k, name)
key('key_pink', (236, 1435, 519, 1558), 34, 290, 1485)
key('key_blue', (594, 1435, 738, 1558), 34, 692, 1485)

# --- панельки: рамка в точках, как на картинке с полками
def panel(name, edge, fill, low, shade, n=20):
    p = Image.new('RGBA', (n, n))
    g = ImageDraw.Draw(p)
    def plate(x, y, w, h, c):        # прямоугольник со ступенчатыми углами
        g.rectangle((x + 2, y, x + w - 3, y + h - 1), fill=c)
        g.rectangle((x + 1, y + 1, x + w - 2, y + h - 2), fill=c)
        g.rectangle((x, y + 2, x + w - 1, y + h - 3), fill=c)
    plate(1, 2, n - 1, n - 2, shade)
    plate(0, 0, n - 1, n - 2, edge)
    plate(1, 1, n - 3, n - 4, low)
    plate(1, 1, n - 3, n - 5, fill)
    save(p, name)
panel('panel', '#B78BD8', '#FFE1EA', '#E7B6E6', '#5A5FD0')
panel('panel_red', '#C93A68', '#E6CFEE', '#FF7FA6', '#3E49C0')

save(cut(books, (203, 55, 262, 106), [(300, 100)], 14), 'heart')
save(cut(luna, (527, 125, 569, 169), [(580, 160), (580, 150)], 16), 'moon_coin')
