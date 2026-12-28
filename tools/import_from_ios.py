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
help_winamp = [strings(f'"{a}" "{b}"') for a, b in re.findall(r"\(" + STR + ", " + STR + r"\)", between(panels, "case .winamp:\n            return [\n                (", "case .aero:\n            return ["))]
tips_src = between(read("Assistant.swift"), 'AssistantTip(target: nil, text: "Хай.', "// MARK: - Слой")
tips = [{"target": t or None, "text": json.loads(f'"{x}"')} for t, x in re.findall(r'target: (?:nil|"(\w+)"), text: ' + STR, tips_src)]

store = read("Store.swift")
base = strings(between(store, "static let baseCards", "]\n"))
user = strings(between(store, "static let userList", "]\n"))
dish_emojis = strings(between(read("Dishes.swift"), "static let emojis", "]\n"))

data = dict(CATEGORIES=[{"id": c, "title": titles[c], "emoji": emojis[c]} for c in order], CATEGORY_RULES=rules,
            ICON_TABLE=icons, ICON_CATALOG=catalog, HELP_COMMON=common, HELP_WINAMP=help_winamp, TIPS_WINAMP=tips,
            BASE_CARDS=base, USER_LIST=user, DISH_EMOJIS=dish_emojis)
types = dict(CATEGORIES="{ id: string; title: string; emoji: string }[]", CATEGORY_RULES="[string, string[]][]",
             ICON_TABLE="{ keys: string[]; fluent: string }[]", HELP_WINAMP="[string, string][]",
             TIPS_WINAMP="{ target: string | null; text: string }[]")
out = "// Создано tools/import_from_ios.py из iOS-проекта. Руками не править.\n"
for name, value in data.items():
    out += f"\nexport const {name}: {types.get(name, 'string[]')} = {json.dumps(value, ensure_ascii=False, indent=1)};\n"
(web / "src" / "data.ts").write_text(out, "utf-8")

assets = ios / "Assets.xcassets"
for png in assets.glob("Food/*/*.png"):
    Image.open(png).convert("RGBA").resize((120, 120), Image.LANCZOS).save(web / "public" / "food" / (png.stem + ".webp"), quality=86)
Image.open(assets / "Winamp/winamp_kitty.imageset/winamp_kitty.png").save(web / "public" / "kitty.webp", quality=92)
icon = Image.open(assets / "AppIcon.appiconset/icon-1024.png").convert("RGB")
for size in (180, 192, 512):
    icon.resize((size, size), Image.LANCZOS).save(web / "public" / f"icon-{size}.png")

missing = {i["fluent"] for i in icons} | set(catalog) | {"food_shopping_cart"}
missing -= {p.stem for p in (web / "public" / "food").glob("*.webp")}
print({k: len(v) for k, v in data.items()}, "нет картинок:", missing)
