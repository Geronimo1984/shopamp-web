import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { useStore } from '../app'
import { HELP_COMMON, HELP_WINAMP } from '../data'
import type { SkinMenu } from '../store'
import { haptic, TitleBar } from '../winamp/parts'

interface DialogProps { title: string; onClose: () => void; plain?: boolean; class?: string; children: ComponentChildren }

/** Окно поверх скина. plain — содержимое прямо на корпусе, иначе на чёрном поле */
export function Dialog({ title, onClose, plain, class: cls = '', children }: DialogProps) {
  const box = useRef<HTMLDivElement>(null), latest = useRef(onClose)
  latest.current = onClose
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    if (!box.current?.contains(before)) box.current?.focus({ preventScroll: true })
    // Esc закрывает только верхнее окно
    const esc = (e: KeyboardEvent) => {
      const all = document.querySelectorAll('.dialog')
      if (e.key === 'Escape' && all[all.length - 1] === box.current) latest.current()
    }
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('keydown', esc)
      if (before?.isConnected) before.focus({ preventScroll: true })
    }
  }, [])
  return (
    <div class="overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div class={`dialog window-body ${cls}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        <div class="dialog-title"><TitleBar title={title.toUpperCase()} height={26} onClose={onClose} /></div>
        <div class={plain ? 'dialog-plain' : 'dialog-black'}>{children}</div>
      </div>
    </div>
  )
}

export function Chip({ filled, dashed, onClick, label, children }:
  { filled?: boolean; dashed?: boolean; onClick: () => void; label?: string; children: ComponentChildren }) {
  return <button type="button" class={`chip ${filled ? 'filled' : ''} ${dashed ? 'dashed' : ''}`} aria-label={label}
    onClick={() => { haptic(); onClick() }}>{children}</button>
}

export const FoodIcon = ({ name, asset, size }: { name: string; asset?: string; size: number }) => {
  const store = useStore()
  return <img class="food" src={`./food/${asset ?? store.icon(name)}.webp`} width={size} height={size} alt="" draggable={false} loading="lazy" />
}

export function MenuWindow({ menu }: { menu: SkinMenu }) {
  const store = useStore(), hasEmoji = menu.actions.some(a => a.emoji)
  return (
    <Dialog title={menu.title} onClose={() => store.show({ menu: undefined })} class="menu">
      {menu.actions.map(a => (
        <button type="button" key={a.title} class={`press menu-row ${a.destructive ? 'destructive' : ''} ${a.checked ? 'checked' : ''}`}
          onClick={() => { haptic(); store.runMenu(a) }}>
          {hasEmoji && <span class="menu-emoji">{a.emoji}</span>}<span>{a.title}</span>{a.checked && <b>✓</b>}
        </button>
      ))}
    </Dialog>
  )
}

const WEB_HELP = [
  'Веб-версия: список хранится только в этом браузере и сам на другие устройства не переносится. Меню → «Сохранить копию в файл…» — резервная копия, «Загрузить копию из файла…» — вернуть её здесь или на другом устройстве.',
  'Поставить как приложение: на iPhone в Safari — «Поделиться» → «На экран «Домой»»; в Chrome — меню → «Установить». После этого работает без интернета.',
]

export function HelpWindow() {
  const store = useStore()
  return (
    <Dialog title="Справка · Winamp" onClose={() => store.show({ showHelp: false })}>
      <dl class="help">{HELP_WINAMP.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}</dl>
      <h3>Общее</h3>
      <ul class="help-common">{[...WEB_HELP, ...HELP_COMMON].map(t => <li key={t}>{t}</li>)}</ul>
    </Dialog>
  )
}
