#!/usr/bin/env python3
"""Тележка магазина Sims из картинки Midjourney: вырезает фон и сохраняет два слоя —
тележку целиком и переднюю стенку корзины (товары падают между ними).
Запуск: python3 tools/cut_store_cart.py картинка.webp public/sims   (координаты — под исходник 1344×896)"""
import sys
from PIL import Image, ImageDraw, ImageFilter

im = Image.open(sys.argv[1]).convert('RGB')
W, H = im.size
assert (W, H) == (1344, 896), im.size
px = list(im.getdata())
lum = lambda c: .3 * c[0] + .59 * c[1] + .11 * c[2]

# фон — розово-оранжевый: красного заметно больше зелёного, светлый, не жёлтый
hard = bytearray(1 if r - g > 18 and b > 115 and lum((r, g, b)) > 125 else 0 for r, g, b in px)
bg, seen = bytearray(W * H), bytearray(W * H)
for start in range(W * H):
    if not hard[start] or seen[start]:
        continue
    seen[start], part, i = 1, [start], 0
    while i < len(part):
        p = part[i]; i += 1
        x = p % W
        for q in (p - 1 if x else -1, p + 1 if x < W - 1 else -1, p - W, p + W):
            if 0 <= q < W * H and hard[q] and not seen[q]:
                seen[q] = 1
                part.append(q)
    if len(part) > 150:              # мелкие пятна — розовые отблески на металле
        for p in part:
            bg[p] = 255
bg = Image.frombytes('L', (W, H), bytes(bg))

# каким фон был бы под краями предмета
k = 8
small, sure = im.resize((W // k, H // k), Image.BOX), bg.filter(ImageFilter.MinFilter(9)).resize((W // k, H // k), Image.BOX).point(lambda v: 255 if v > 250 else 0)
back = small
for _ in range(400):
    back = Image.composite(small, back.filter(ImageFilter.GaussianBlur(3)), sure)
back = list(back.resize((W, H), Image.BICUBIC).getdata())

near, inside = bg.filter(ImageFilter.MaxFilter(7)).tobytes(), bg.filter(ImageFilter.MinFilter(3)).tobytes()
out = []
for i, c in enumerate(px):
    if inside[i]:
        out.append((0, 0, 0, 0))
    elif not near[i]:
        out.append((*c, 255))
    else:                            # край: доля предмета и его цвет без примеси фона
        b = back[i]
        a = max(1 - (c[0] - c[1]) / max(b[0] - b[1], 20), (lum(b) - lum(c)) / max(lum(b) - 75, 40))
        a = min(max((a - .2) / .7, 0), 1)
        out.append((*(min(max(round((c[j] - (1 - a) * b[j]) / a), 0), 255) for j in range(3)), round(a * 255)) if a > .05 else (0, 0, 0, 0))
cart = Image.new('RGBA', (W, H))
cart.putdata(out)

front = Image.new('L', (W, H), 0)
ImageDraw.Draw(front).polygon([(420, 312), (440, 324), (474, 331), (1070, 331), (1098, 324), (1116, 312), (1116, 392), (1076, 396), (1030, 660), (495, 660), (460, 396), (420, 384)], fill=255)
wall = Image.composite(cart, Image.new('RGBA', (W, H)), front.filter(ImageFilter.GaussianBlur(1)))
box = (178, 16, 1118, 882)
for name, layer in (('store_cart', cart), ('store_cart_front', wall)):
    layer = layer.crop(box).resize((470, 433), Image.LANCZOS)
    layer.save(f'{sys.argv[2]}/{name}.webp', quality=88, method=6)
