#!/usr/bin/env python3
"""Скин Winamp из картинок Midjourney: стеллажи музыкального магазина и розовый проигрыватель (корпус и крышка отдельно).
Запуск: python3 tools/make_winamp_store.py ../Midjourney_Winamp public/winamp   (координаты — под исходники 752×1584)"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

src, out = Path(sys.argv[1]), Path(sys.argv[2])
shop, deck = [Image.open(src / n).convert('RGB') for n in ('магазин_1.png', 'магазин_2.png')]
assert shop.size == deck.size == (752, 1584)
font = ImageFont.truetype(str(Path(__file__).parent.parent / 'public/fonts/Monocraft-Bold.ttf'), 18)

def save(im, name, **how):
    im.save(out / f'{name}.webp', method=6, **how)
    print(name, im.size, (out / f'{name}.webp').stat().st_size)

# --- стеллажи: окно посередине закрывало четыре ряда, они набраны из видимых, диски в ряду сдвинуты
TOP, BOTTOM, L, R, PITCH = 162, 1050, 136, 616, 98.4
wall = shop.crop((0, TOP, 752, BOTTOM))
line = lambda n: round(165 + PITCH * n) - TOP                # верх n-й полки с подписью
clean = [wall.crop((L, line(n), R, line(n) + 98)) for n in (0, 1, 2, 7)]
for n, (i, shift) in zip((3, 4, 5, 6, 8), ((3, 2), (0, 3), (2, 1), (1, 2), (0, 1))):
    row, dx = clean[i], round(97.7 * shift)
    body = row.crop((0, 24, 480, 98))
    row = row.copy()
    row.paste(body.crop((dx, 0, 480, 74)), (0, 24))
    row.paste(body.crop((0, 0, dx, 74)), (480 - dx, 24))
    wall.paste(row, (L, line(n)))
d = ImageDraw.Draw(wall)
for n, text in enumerate(('ОВОЩИ', 'МОЛОЧКА', 'ХЛЕБ', 'НАПИТКИ', 'СЛАДКОЕ', 'МЯСО', 'БАКАЛЕЯ', 'РЫБА', 'ДЛЯ ДОМА')):
    y = line(n)
    d.rectangle((L + 2, y - 5, R - 6, y - 1), fill=(24, 20, 42))   # край окна, попавший в кадр
    d.rectangle((L + 14, y + 1, R - 20, y + 19), fill=(62, 72, 122))   # вместо выдуманных букв — отделы
    d.text((376, y + 10), text, font=font, fill=(214, 220, 244), anchor='mm')
save(wall, 'store', quality=80)

# --- проигрыватель: корпус по контуру, экран пустой — цифры и спектр рисует приложение
box = (84, 940, 672, 1422)
poly = lambda pts: [((x + 60 - box[0]) * 4, (y + 930 - box[1]) * 4) for x, y in pts]
def cut(pts):
    mask = Image.new('L', ((box[2] - box[0]) * 4, (box[3] - box[1]) * 4), 0)
    ImageDraw.Draw(mask).polygon(poly(pts), fill=255)
    im = deck.crop(box).convert('RGBA')
    im.putalpha(mask.resize(im.size, Image.LANCZOS))
    return im
body = cut([(106, 206), (430, 206), (432, 172), (478, 170), (482, 206), (530, 206), (603, 318), (603, 466), (596, 474), (38, 474), (31, 466), (31, 312)])
ImageDraw.Draw(body).rectangle((82 + 60 - box[0], 346 + 930 - box[1], 515 + 60 - box[0], 409 + 930 - box[1]), fill=(8, 6, 14, 255))
lid = cut([(86, 24), (546, 24), (546, 58), (520, 206), (112, 206), (86, 58)])
cutY = 190
save(body.crop((0, cutY, *body.size)), 'deck', quality=88)
save(lid.crop((0, 0, body.width, 230)), 'lid', quality=80)
