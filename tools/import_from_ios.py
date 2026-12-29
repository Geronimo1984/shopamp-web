"""Переносит данные и картинки из iOS-проекта ShopAmp: python3 tools/import_from_ios.py"""
import json, re
from pathlib import Path
from PIL import Image

web = Path(__file__).resolve().parent.parent
ios = web.parent / "shopamp" / "ShopAmp"
STR = r'"((?:[^"\\]|\\.)*)"'
read = lambda name: (ios / "Shared" / name).read_text("utf-8")
strings = lambda text: [json.loads(f'"{s}"') for s in re.findall(STR, text)]

def between(text, start, end):
    i = text.index(start)
    return text[i:text.index(end, i)]

cats_src = read("Categories.swift")
order = re.search(r"case (produce.*)", cats_src).group(1).split(", ")
titles = dict(re.findall(r'case \.(\w+): return "([^"]+)"', between(cats_src, "var title", "var emoji")))
emojis = dict(re.findall(r'case \.(\w+): return "([^"]+)"', between(cats_src, "var emoji", "var label")))
rules = [[c, strings(k)] for c, k in re.findall(r"\(\.(\w+), \[(.*?)\]\)", between(cats_src, "private static let rules", "static func guess"))]

icons = [{"keys": strings(k), "fluent": "food_" + re.sub(r"[ -]", "_", f.lower())}
         for k, f in re.findall(r'Entry\(keys: \[(.*?)\], emoji: "[^"]*", fluent: "([^"]+)"\)', read("ProductIcon.swift"))]
catalog = re.findall(r'"(food_\w+)"', read("ProductIconCatalog.swift"))

panels = read("SkinPanels.swift")
common = strings(between(panels, "static let common", "static func entries"))
SKINS = ["winamp", "aero", "mac", "sims", "pixel"]

def by_skin(text):
    """Куски функции «switch skin» по скинам"""
    parts = re.split(r"\n\s+case \.(\w+):\n", text)
    return dict(zip(parts[1::2], parts[2::2]))

pair = r"\(" + STR + r",\s*" + STR + r"\)"
helps = by_skin(panels[panels.index("static func entries"):])
help_all = {k: [strings(f'"{a}" "{b}"') for a, b in re.findall(pair, helps[k])] for k in SKINS}
tips_src = read("Assistant.swift")
tips_all = by_skin(between(tips_src, "static func tips(", "// MARK: - Слой"))
tips = {k: [{"target": t or None, "text": json.loads(f'"{x}"')} for t, x in re.findall(r'target: (?:nil|"(\w+)"),\s*text: ' + STR, tips_all[k])] for k in SKINS}
tips["pixel"].insert(2, {"target": "store", "text": "«Начать покупки» — пойдём в магазин! Смахни карточку вниз, и она упадёт в рюкзак ✦"})
# в веб-версии у «Симс» вместо «ADD NOW» — вход в магазин
for tip in tips["sims"]:
    if tip["target"] == "addNow":
        tip.update(target="store", text="«Начать покупки» — зайти в магазин: смахните карточку вниз, и товар упадёт в тележку.")
# в веб-версии Aero стрелки остались только в плеере, а сводка переехала на его экран
for tip in tips["aero"]:
    if tip["target"] == "editbar":
        tip["text"] = "Зелёный карандаш — изменить выбранный товар."
    elif tip["target"] == "player":
        tip["text"] = "▶ в плеере — старт покупок, стрелки — выбор товара. На экране — куплено : всего и деньги, нажми на него, чтобы задать бюджет."

# в веб-версии Mac настройки и ползунок ушли с рабочего стола, вместо «Готово» — вход в магазин
MAC_TIPS = {
    "folders": "Треугольник сворачивает папку: «В корзине», «Купить снова».",
    "qty": "− и + меняют количество выбранного товара.",
    "done": ("store", "«Начать покупки» — зайти в магазин: смахните карточку вниз, и товар упадёт в папку."),
    "cards": ("dishes", "Папка «Блюда» — рецепты: можно сразу добавить в список всё, что для них нужно."),
    "power": ("skins", "Маленький Mac меняет скин."),
    "menu": "«Меню» — все действия и настройки: Control Panel, новый поход, очистить список.",
}
tips["mac"] = [t for t in tips["mac"] if t["target"] not in ("controlPanel", "edit")]
for tip in tips["mac"]:
    new = MAC_TIPS.get(tip["target"])
    if isinstance(new, tuple):
        tip["target"], tip["text"] = new
    elif new:
        tip["text"] = new

# меню веб-версии короче: вид списка — в подменю
for old, new in (("меню → «Не группировать по отделам»", "меню → «Вид списка» → «Одним списком»"),
                 ("Меню → «Список по блюдам»", "Меню → «Вид списка» → «По блюдам»"),
                 ("меню → «Настроить «Купить снова»…»", "меню → «Карточки товаров…»")):
    assert any(old in line for line in common), old
    common = [line.replace(old, new) for line in common]

# «шоколад» содержит «кола» — раньше получал стакан с трубочкой
cola = next(i for i, e in enumerate(icons) if any(k in "шоколад" for k in e["keys"]))
if icons[cola]["fluent"] != "food_chocolate_bar":
    icons.insert(cola, {"keys": ["шоколад"], "fluent": "food_chocolate_bar"})

# в веб-версии Winamp плеер стал узким табло, а кнопки подписаны словами
tips["winamp"] = [tips["winamp"][0]] + [{"target": t, "text": x} for t, x in (
    ("store", "«Начать покупки» — зайти в музыкальный магазин: смахни диск вниз, и товар окажется в плеере."),
    ("checkbox", "Лампочка у товара — куплено. Нажми, и загорится зелёным."),
    ("qty", "− и + меняют количество выбранного товара. Нажми на товар ещё раз — откроется его карточка."),
    ("lcd", "Цифры — куплено : всего. Нажми на них — покажу, сколько осталось."),
    ("money", "Сколько стоит корзина и весь список. Нажми, чтобы задать бюджет."),
    ("add", "«Добавить» — выбрать товары из карточек."),
    ("dishes", "«Блюда» — рецепты: можно сразу добавить в список всё, что для них нужно."),
    ("again", "«Купить снова» — то, что пора взять опять. EQ показывает сроки: чем выше ползунок, тем скорее товар закончится."),
    ("skins", "«Скин» — сменить оформление."),
    ("menu", "«Меню» — новый поход, эквалайзер, очистить список и всё остальное."),
)]

store = read("Store.swift")
base = strings(between(store, "static let baseCards", "]\n"))
user = strings(between(store, "static let userList", "]\n"))
dish_emojis = strings(between(read("Dishes.swift"), "static let emojis", "]\n"))

data = dict(CATEGORIES=[{"id": c, "title": titles[c], "emoji": emojis[c]} for c in order], CATEGORY_RULES=rules,
            ICON_TABLE=icons, ICON_CATALOG=catalog, HELP_COMMON=common, HELP=help_all, TIPS=tips,
            BASE_CARDS=base, USER_LIST=user, DISH_EMOJIS=dish_emojis)
types = dict(CATEGORIES="{ id: string; title: string; emoji: string }[]", CATEGORY_RULES="[string, string[]][]",
             ICON_TABLE="{ keys: string[]; fluent: string }[]", HELP="Record<SkinID, [string, string][]>",
             TIPS="Record<SkinID, { target: string | null; text: string }[]>")
out = "// Создано tools/import_from_ios.py из iOS-проекта. Руками не править.\n\nexport type SkinID = 'winamp' | 'aero' | 'mac' | 'sims' | 'pixel'\n"
for name, value in data.items():
    out += f"\nexport const {name}: {types.get(name, 'string[]')} = {json.dumps(value, ensure_ascii=False, indent=1)};\n"
(web / "src" / "data.ts").write_text(out, "utf-8")

# --- пиксельные рисунки, набранные в коде строками
def rows(path):
    text = (ios / "Skins" / path).read_text("utf-8")
    return {n: re.findall(r'"([^"]*)"', body) for n, body in re.findall(r'static let (\w+) = \[\s*((?:"[^"]*",?\s*)+)\]', text)}
arcade = (ios / "Skins/Pixel/PixelArcade.swift").read_text("utf-8")
palettes = {n: dict(re.findall(r'"(\w)": hexColor\("(#\w+)"\)', body)) for n, body in re.findall(r"static let (\w+Palette): \[Character: Color\] = \[(.*?)\]", arcade, re.S)}
stars = [[[int(x), int(y)] for x, y in re.findall(r"\((\d+),(\d+)\)", g)] for g in re.findall(r"\[((?:\(\d+,\d+\),?)+)\]", between(arcade, "static let planetStars", "/// Звёздочка"))]
spine = [[float(x), float(y)] for x, y in re.findall(r"CGPoint\(x: ([\d.]+), y: ([\d.]+)\)", between(arcade, "private static let spine", "private static let color"))]
kirby_art = rows("Pixel/PixelArcade.swift")
kirby_art["kirbyBlink"] = kirby_art["kirby"][:6] + re.findall(r'"([.a-z]+)"', between(arcade, "static let kirbyBlink", "+ Array(kirby[9")) + kirby_art["kirby"][9:]
dish_names = strings(between((ios / "Skins/Sims/SimsComponents.swift").read_text("utf-8"), "static let names", "]\n"))
assets = ios / "Assets.xcassets"

# --- Скрепыш: на лист попадают только нужные кадры
CLIPPY = "Greeting Explain GestureUp GestureDown GestureLeft GestureRight GetAttention Wave IdleEyeBrowRaise IdleSideToSide IdleHeadScratch".split()
anims, used = {}, []
for name in CLIPPY:
    last, frames = (0, 0), []
    for ms, xy, *_ in json.loads((ios / "Resources/clippy_anims.json").read_text())["animations"][name]:
        last = tuple(xy) if xy else last
        if last not in used:
            used.append(last)
        frames.append([ms, used.index(last)])
    anims[name] = frames
sheet = Image.open(assets / "Mac/clippy_map.imageset/clippy_map.png").convert("RGBA")
COLS = 12
packed = Image.new("RGBA", (124 * COLS, 93 * -(-len(used) // COLS)))
for i, (x, y) in enumerate(used):
    packed.paste(sheet.crop((x, y, x + 124, y + 93)), (i % COLS * 124, i // COLS * 93))

art = dict(MAC_ICONS=rows("Mac/MacComponents.swift"), PX_ART=rows("Pixel/PixelComponents.swift"), ARCADE=kirby_art,
           PALETTES=palettes, PLANET_STARS=stars, LUNA_SPINE=spine, SIMS_DISHES=dish_names, CLIPPY_COLS=COLS, CLIPPY=anims)
art_types = dict(PLANET_STARS="[number, number][][]", LUNA_SPINE="[number, number][]", CLIPPY="Record<string, [number, number][]>")
out = "// Создано tools/import_from_ios.py из iOS-проекта. Руками не править.\n"
for name, value in art.items():
    out += f"\nexport const {name}{': ' + art_types[name] if name in art_types else ''} = {json.dumps(value, ensure_ascii=False, indent=1 if name in ('MAC_ICONS', 'PX_ART', 'ARCADE') else None)};\n"
(web / "src" / "art.ts").write_text(out, "utf-8")

public = web / "public"
for folder in ("sims", "pixel", "fonts", "mac"):
    (public / folder).mkdir(exist_ok=True)
packed.save(public / "mac" / "clippy.webp", quality=88)
for png in assets.glob("Sims/*/*.png"):
    img = Image.open(png).convert("RGBA")
    if png.stem.startswith("sims_food"):
        img.thumbnail((208, 208), Image.LANCZOS)
    img.save(public / "sims" / (png.stem.removeprefix("sims_") + ".webp"), quality=88)
done = [Image.open(assets / f"Pixel/pixel_done_{i}.imageset/pixel_done_{i}.png").convert("RGBA") for i in range(30)]
strip = Image.new("RGBA", (111 * 30, 125))
for i, img in enumerate(done):
    strip.paste(img, (i * 111, 0))
strip.save(public / "pixel" / "done.webp", lossless=True)
for png in assets.glob("Pixel/*/*.png"):
    if not png.stem.startswith("pixel_done"):
        Image.open(png).convert("RGBA").save(public / "pixel" / (png.stem.removeprefix("pixel_") + ".webp"), lossless=True)
for font in (ios / "Fonts").iterdir():
    if font.suffix in (".ttf", ".txt"):
        (public / "fonts" / font.name).write_bytes(font.read_bytes())

for png in assets.glob("Food/*/*.png"):
    Image.open(png).convert("RGBA").resize((120, 120), Image.LANCZOS).save(web / "public" / "food" / (png.stem + ".webp"), quality=86)
Image.open(assets / "Winamp/winamp_kitty.imageset/winamp_kitty.png").save(web / "public" / "kitty.webp", quality=92)
icon = Image.open(assets / "AppIcon.appiconset/icon-1024.png").convert("RGB")
for size in (180, 192, 512):
    icon.resize((size, size), Image.LANCZOS).save(web / "public" / f"icon-{size}.png")

missing = {i["fluent"] for i in icons} | set(catalog) | {"food_shopping_cart"}
missing -= {p.stem for p in (web / "public" / "food").glob("*.webp")}
print({k: len(v) for k, v in data.items()}, "нет картинок:", missing)
