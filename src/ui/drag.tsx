// Жесты строки: нажатие, двойное, удержание (меню) и перетаскивание товара на товар
import { useEffect, useReducer, useRef } from 'preact/hooks'
import { useStore } from '../app'
import { key } from '../logic'
import { haptic } from '../winamp/parts'
import { FoodIcon } from './windows'

const drag = { name: undefined as string | undefined, x: 0, y: 0, target: undefined as HTMLElement | undefined }
let redrawGhost = () => {}

function moveTo(x: number, y: number, scope: string) {
  drag.x = x
  drag.y = y
  const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>(`[data-drop][data-scope="${scope}"]`)
  const target = hit && hit.dataset.drop !== key(drag.name ?? '') ? hit : undefined
  if (target !== drag.target) {
    drag.target?.classList.remove('drop-target')
    target?.classList.add('drop-target')
    if (target) haptic()
    drag.target = target
  }
  redrawGhost()
}

function endDrag(): string | undefined {
  const drop = drag.target?.dataset.drop
  drag.target?.classList.remove('drop-target')
  drag.name = drag.target = undefined
  redrawGhost()
  return drop
}

interface Actions { tap: () => void; tapAgain?: () => void; doubleTap?: () => void; hold?: () => void }

export function useRowGestures(name: string, scope: string, actions: Actions) {
  const store = useStore()
  const latest = useRef(actions)
  latest.current = actions
  const g = useRef({ timer: 0, single: 0, lastTap: 0, x: 0, y: 0, id: -1, holding: false })
  const element = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // пока товар удерживают, список не прокручивается
    const stop = (e: TouchEvent) => { if (g.current.holding) e.preventDefault() }
    const el = element.current
    el?.addEventListener('touchmove', stop, { passive: false })
    return () => {
      el?.removeEventListener('touchmove', stop)
      clearTimeout(g.current.timer)
      clearTimeout(g.current.single)
      if (g.current.holding) endDrag()
    }
  }, [])

  const reset = () => {
    clearTimeout(g.current.timer)
    g.current.id = -1
    g.current.holding = false
  }
  const tap = () => {
    const a = latest.current, t = Date.now()
    if (a.doubleTap && t - g.current.lastTap < 300) {
      g.current.lastTap = 0
      clearTimeout(g.current.single)
      haptic()
      return a.doubleTap()
    }
    g.current.lastTap = t
    // повторное нажатие ждёт: вдруг это первое из двойного
    const again = a.tapAgain
    if (again) g.current.single = window.setTimeout(again, 300)
    a.tap()
  }
  return {
    ref: element,
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary) return
      const el = e.currentTarget as HTMLElement
      Object.assign(g.current, { x: e.clientX, y: e.clientY, id: e.pointerId, holding: false })
      clearTimeout(g.current.timer)
      g.current.timer = window.setTimeout(() => {
        g.current.holding = true
        el.setPointerCapture(e.pointerId)
        haptic()
      }, 420)
    },
    onPointerMove: (e: PointerEvent) => {
      if (e.pointerId !== g.current.id) return
      const far = Math.hypot(e.clientX - g.current.x, e.clientY - g.current.y) > 8
      if (!g.current.holding) { if (far) reset(); return }
      if (!drag.name && far) drag.name = name
      if (drag.name) moveTo(e.clientX, e.clientY, scope)
    },
    onPointerUp: (e: PointerEvent) => {
      if (e.pointerId !== g.current.id) return
      const held = g.current.holding, dragged = drag.name
      reset()
      if (dragged) {
        const drop = endDrag()
        if (drop?.startsWith('dish:')) store.addIngredient(dragged, drop.slice(5))
        else if (drop) store.combine(dragged, drop)
      } else if (held) latest.current.hold?.()
      else tap()
    },
    onPointerCancel: () => { if (drag.name) endDrag(); reset() },
    onContextMenu: (e: MouseEvent) => {
      e.preventDefault()
      // правая кнопка мыши — то же меню; на телефоне это событие даёт само удержание
      if (g.current.id === -1) latest.current.hold?.()
    },
  }
}

/** Картинка товара под пальцем */
export function DragGhost() {
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  useEffect(() => { redrawGhost = () => redraw(undefined as never) }, [])
  if (!drag.name) return null
  return <div class="ghost" style={{ left: `${drag.x}px`, top: `${drag.y}px` }}><FoodIcon name={drag.name} size={34} /><b>{drag.name}</b></div>
}
