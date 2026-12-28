# ShopAmp Web

Веб-версия списка покупок [ShopAmp](https://github.com/Geronimo1984/shopamp): те же карточки, сроки, отделы, цены, бюджет и блюда. Ставится на экран телефона и работает без интернета. Сервера нет, данные лежат в браузере.

**Открыть: https://geronimo1984.github.io/shopamp-web/**

Пять скинов, как на iPhone: Winamp, Frutiger Aero, Macintosh, Симс, Pixel Moon.

```bash
npm install
npm run dev       # разработка, http://localhost:5310
npm test          # проверка логики
npm run build     # сборка в dist/, её можно выложить на любой хостинг с https
npm run preview   # посмотреть сборку, http://localhost:5311
npm run deploy    # тесты, сборка и выкладка на GitHub Pages
```

`?demo` в адресе открывает пример списка, в память он не пишется. `?demo&skin=pixel` — сразу в нужном скине (`winamp`, `aero`, `mac`, `sims`, `pixel`).

- `src/logic.ts`, `src/store.ts` — данные и логика, общие для всех скинов. Формат сохранения совпадает с `shopamp.json` на iPhone.
- `src/winamp/` — скин Winamp; `src/skins/` — остальные скины; `src/ui/` — окна, жесты, помощник.
- `src/data.ts` и картинки создаёт `python3 tools/import_from_ios.py` из iOS-проекта (нужен Pillow).

Иконки товаров — Microsoft Fluent Emoji (MIT).
