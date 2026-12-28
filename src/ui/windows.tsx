import type { ComponentChildren, CSSProperties } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { useStore } from '../app'
import { HELP, HELP_COMMON } from '../data'
import { skinById } from '../skins/list'
import type { MenuAction, SkinMenu } from '../store'
import { haptic, SkinButton, TitleBar } from '../winamp/parts'
import { Icon, Plumbob, XPFlag } from './icons'
import type { IconName } from './icons'

interface DialogProps { title: string; onClose: () => void; plain?: boolean; class?: string; children: ComponentChildren }

/** Окно поверх скина. plain — содержимое прямо на корпусе, иначе на поле (в Winamp — чёрном) */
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
        <DialogTitle title={title} onClose={onClose} />
        <div class={plain ? 'dialog-plain' : 'dialog-black'}>{children}</div>
      </div>
    </div>
  )
}

function DialogTitle({ title, onClose }: { title: string; onClose: () => void }) {
  const { skin } = useStore()
  if (skin === 'winamp') return <div class="dialog-title"><TitleBar title={title.toUpperCase()} height={26} onClose={onClose} /></div>
  return (
    <header class="win-title">
      {skin === 'aero' && <XPFlag size={16} />}
      {skin === 'sims' && <Plumbob width={16} height={26} />}
      <b>{skin === 'pixel' ? title.toUpperCase() : title}</b><i class="win-stripes" />
      <button type="button" class="press win-close" aria-label="Закрыть" onClick={() => { haptic(); onClose() }}><Icon name="x" size={12} weight={5} /></button>
    </header>
  )
}

export function Chip({ filled, dashed, onClick, label, children }:
  { filled?: boolean; dashed?: boolean; onClick: () => void; label?: string; children: ComponentChildren }) {
  return <button type="button" class={`press chip ${filled ? 'filled' : ''} ${dashed ? 'dashed' : ''}`} aria-label={label}
    onClick={() => { haptic(); onClick() }}>{children}</button>
}

/** Обычная кнопка окна в стиле скина */
export function Button({ primary, class: cls = '', onClick, children, label, anchor, style }:
  { primary?: boolean; class?: string; onClick: () => void; children: ComponentChildren; label?: string; anchor?: string; style?: CSSProperties }) {
  if (useStore().skin === 'winamp') return <SkinButton edge={1.5} class={cls} label={label} onClick={onClick}>{children}</SkinButton>
  return <button type="button" class={`press btn ${primary ? 'primary' : ''} ${cls}`} style={style} aria-label={label} data-anchor={anchor}
    onClick={() => { haptic(); onClick() }}><span>{children}</span></button>
}

/** Картинки для пиксельного скина: уменьшены до 24 точек, растягиваются без сглаживания */
const pixelated = new Map<string, string>()
function pixelate(img: HTMLImageElement, url: string) {
  if (img.src.startsWith('data:')) return
  const c = document.createElement('canvas')
  c.width = c.height = 24
  const g = c.getContext('2d')!
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, 0, 0, 24, 24)
  pixelated.set(url, c.toDataURL())
  img.src = pixelated.get(url)!
}

export const FoodIcon = ({ name, asset, size }: { name: string; asset?: string; size: number }) => {
  const store = useStore(), pixel = store.skin === 'pixel', url = `./food/${asset ?? store.icon(name)}.webp`
  return <img class="food" src={(pixel && pixelated.get(url)) || url} width={size} height={size} alt="" draggable={false} loading="lazy"
    onLoad={pixel ? e => pixelate(e.currentTarget, url) : undefined} />
}

// MARK: Меню

const MENU_ICONS: [string, IconName][] = [
  ['блюд', 'fork'], ['отдел', 'grid'], ['подобрать', 'stack'], ['новый поход', 'cart'], ['изменить', 'pencil'], ['добавить', 'reload'],
  ['настроить', 'gear'], ['закончить', 'power'], ['купленное', 'sort'], ['сортир', 'sort'], ['скин', 'palette'], ['справка', 'help'],
  ['очистить', 'trash'], ['удалить', 'trash'], ['куплено', 'check'], ['+1', 'plus'], ['−1', 'minus'], ['отмена', 'x'],
]
const menuIcon = (title: string) => MENU_ICONS.find(([word]) => title.toLowerCase().includes(word))?.[1]

export function MenuWindow({ menu }: { menu: SkinMenu }) {
  const store = useStore(), { skin } = store, hasEmoji = menu.actions.some(a => a.emoji)
  const close = () => store.show({ menu: undefined }), long = menu.actions.some(a => a.title.length > 24)
  const run = (a: MenuAction) => { haptic(); store.runMenu(a) }
  if (skin === 'sims' && menu.actions.length <= 8 && !long) return <SimsPie menu={menu} run={run} close={close} />
  return (
    <Dialog title={menu.title} onClose={close} class={`menu ${long ? '' : 'short'}`}>
      {menu.actions.map(a => {
        const icon = skin === 'aero' && !a.emoji ? menuIcon(a.title) : undefined
        return (
          <button type="button" key={a.title} class={`press menu-row ${a.destructive ? 'destructive' : ''} ${a.checked ? 'checked' : ''}`} onClick={() => run(a)}>
            {(hasEmoji || skin === 'aero') && <span class="menu-emoji">{icon ? <Icon name={icon} size={17} weight={2.6} /> : a.emoji}</span>}
            <span>{a.title}{skin === 'mac' && a.destructive && '  ⚠'}</span>{a.checked && skin !== 'sims' && <b>✓</b>}
          </button>
        )
      })}
    </Dialog>
  )
}

/** Круговое меню вокруг пламбоба */
function SimsPie({ menu, run, close }: { menu: SkinMenu; run: (a: MenuAction) => void; close: () => void }) {
  const { actions } = menu
  return (
    <div class="overlay pie-overlay" onClick={close}>
      <div class="pie" role="menu" aria-label={menu.title}>
        <div class="pie-center"><Plumbob width={26} height={42} /><b>{menu.title}</b></div>
        {actions.map((a, i) => {
          const angle = -Math.PI / 2 + (i / actions.length) * 2 * Math.PI
          return (
            <button type="button" key={a.title} role="menuitem" class={`press menu-row ${a.destructive ? 'destructive' : ''}`}
              style={{ left: `calc(50% + ${Math.cos(angle) * 118}px)`, top: `calc(50% + ${Math.sin(angle) * 112}px)` }}
              onClick={e => { e.stopPropagation(); run(a) }}>{a.emoji && `${a.emoji} `}{a.title}{a.checked && ' ✓'}</button>
          )
        })}
      </div>
    </div>
  )
}

export function Toast({ text }: { text: string }) {
  const store = useStore(), { skin } = store
  return (
    <div class="toast" role="status" onClick={() => store.show({ toast: undefined })}>
      {skin === 'aero' && <i class="info">i</i>}{skin === 'sims' && <Plumbob width={12} height={20} />}
      <span>{skin === 'winamp' ? text.toUpperCase() : text}</span>
    </div>
  )
}

const WEB_HELP = [
  'Веб-версия: список хранится только в этом браузере и сам на другие устройства не переносится. Меню → «Сохранить копию в файл…» — резервная копия, «Загрузить копию из файла…» — вернуть её здесь или на другом устройстве.',
  'Поставить как приложение: на iPhone в Safari — «Поделиться» → «На экран «Домой»»; в Chrome — меню → «Установить». После этого работает без интернета.',
]

export function HelpWindow() {
  const store = useStore()
  return (
    <Dialog title={`Справка · ${skinById(store.skin).name}`} onClose={() => store.show({ showHelp: false })}>
      <dl class="help">{HELP[store.skin].map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}</dl>
      <h3>Общее</h3>
      <ul class="help-common">{[...WEB_HELP, ...HELP_COMMON].map(t => <li key={t}>{t}</li>)}</ul>
    </Dialog>
  )
}
