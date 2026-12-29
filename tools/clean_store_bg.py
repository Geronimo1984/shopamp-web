#!/usr/bin/env python3
"""Фон магазина Sims из картинки Midjourney: убирает нарисованный интерфейс, надпись и цветные пятна сжатия,
достраивает стену вверх. Запуск: python3 tools/clean_store_bg.py картинка.webp public/sims/store_bg.webp
Координаты подобраны под исходник 816×1456."""
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

TOP, BOTTOM = 420, 1230          # сколько стены добавить сверху; ниже BOTTOM пол не нужен
im = Image.open(sys.argv[1]).convert('RGB')
assert im.size == (816, 1456), im.size
W, H = im.size

# надпись справа внизу — отражаем соседнюю полоску пола
im.paste(ImageOps.mirror(im.crop((752, 1119, 784, H))), (784, 1119))

# пол: цвет сглаживаем (пропадают розовые и жёлтые полосы), рисунок плитки в яркости остаётся
y, cb, cr = im.convert('YCbCr').split()
soft = Image.merge('YCbCr', (y, *(c.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(28)) for c in (cb, cr)))).convert('RGB')
floor = Image.new('L', im.size, 0)
ImageDraw.Draw(floor).polygon([(92, 800), (742, 800), (742, 1010), (778, 1020), (786, 1119), (W, 1119), (W, H), (0, H), (0, 1108), (40, 1104), (92, 912)], fill=255)
im.paste(soft, mask=floor.filter(ImageFilter.GaussianBlur(1)))

# холодильник: жёлто-зелёный бок — пятно сжатия, делаем его сине-серым
box = (742, 384, 790, 860)
side = im.crop(box)
hsv = side.convert('HSV')
yellow = hsv.getchannel('H').point(lambda v: 255 if 18 < v < 80 else 0)
yellow = ImageChops.multiply(yellow, hsv.getchannel('S').point(lambda v: 255 if v > 60 else 0)).filter(ImageFilter.MaxFilter(3))
side.paste(ImageOps.colorize(ImageOps.grayscale(side), '#15152c', '#c9cde4', '#5a5d86'), mask=yellow)
im.paste(side, box[:2])

# стена заново: ровный свет + настоящая фактура обоев из чистого места
patch = ImageOps.grayscale(im.crop((120, 200, 400, 480)))
grain = ImageChops.subtract(patch, patch.filter(ImageFilter.GaussianBlur(10)), 1, 128).point(lambda v: max(118, min(138, v)))
tile = Image.new('L', (560, 560))
for i, part in enumerate((grain, ImageOps.mirror(grain), ImageOps.flip(grain), ImageOps.flip(ImageOps.mirror(grain)))):
    tile.paste(part, (i % 2 * 280, i // 2 * 280))
wall_h = TOP + 741
texture = Image.new('L', (W, wall_h))
for x in range(0, W, 560):
    for yy in range(0, wall_h, 560):
        texture.paste(tile, (x, yy))
light = ImageOps.colorize(Image.linear_gradient('L').resize((W, wall_h)), '#c3c8e6', '#a4a9cc')
wall = ImageChops.add(light, Image.merge('RGB', (texture,) * 3), 1, -128)

out = Image.new('RGB', (W, TOP + BOTTOM))
out.paste(im.crop((0, 0, W, BOTTOM)), (0, TOP))
mask = Image.new('L', (W, wall_h), 255)
draw = ImageDraw.Draw(mask)
draw.polygon([(0, TOP + 374), (69, TOP + 374), (84, wall_h), (0, wall_h)], fill=0)      # стеллаж
draw.polygon([(W, TOP + 383), (761, TOP + 383), (756, TOP + 530), (741, TOP + 545), (741, TOP + 690), (748, TOP + 700), (748, wall_h), (W, wall_h)], fill=0)  # холодильник
out.paste(wall, (0, 0), mask.filter(ImageFilter.GaussianBlur(.8)))
# верх стеллажа был под вкладкой — закрываем доской
draw = ImageDraw.Draw(out)
draw.polygon([(0, TOP + 370), (68, TOP + 370), (70, TOP + 390), (0, TOP + 390)], fill='#a8917a')
draw.line([(0, TOP + 371), (68, TOP + 371)], fill='#cdb89f', width=3)
out.save(sys.argv[2], quality=84, method=6)
print(out.size)
