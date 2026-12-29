import { toDate } from '../logic'
import type { MenuAction, ShopStore } from '../store'

async function saveCopy(store: ShopStore) {
  const day = new Date().toLocaleDateString('sv-SE')
  const file = new File([store.exportJSON()], `shopamp-${day}.json`, { type: 'application/json' })
  // на телефоне удобнее системное «Поделиться» → «Сохранить в Файлы»
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
  store.notify(`Копия сохранена: ${file.name}`)
}

function loadCopy(store: ShopStore) {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,application/json'
  input.onchange = async () => {
    const file = input.files?.[0]
    if (!file) return
    const text = await file.text()
    const when = toDate(file.lastModified / 1000 - 978_307_200).toLocaleDateString('ru-RU')
    store.show({ menu: { title: 'Заменить всё копией?', actions: [
      { title: `Заменить список и карточки копией от ${when}`, icon: 'load', destructive: true, run: () => {
        try {
          store.importJSON(text)
          store.notify(`Копия загружена: карточек ${store.cards.length}, в списке ${store.totalCount}`)
        } catch {
          store.notify('Этот файл не похож на копию ShopAmp. Ничего не изменено')
        }
      } },
      { title: 'Отмена', icon: 'x', run: () => {} },
    ] } })
  }
  input.click()
}

export const backupActions = (store: ShopStore): MenuAction[] => [
  { title: 'Сохранить копию в файл…', icon: 'save', run: () => void saveCopy(store) },
  { title: 'Загрузить копию из файла…', icon: 'load', run: () => loadCopy(store) },
]
