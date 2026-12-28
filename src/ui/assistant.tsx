import type { ComponentChildren, CSSProperties } from 'preact'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { PX_ART } from '../art'
import { TIPS } from '../data'
import type { SkinID } from '../data'
import { MSNBuddy } from '../skins/buddy'
import { PX_PALETTE } from '../skins/pixel-palette'
import { haptic } from '../winamp/parts'
import { Bitmap, Plumbob } from './icons'

/** Персонаж скина: метка, от которой растёт облачко, и его имя */
const CHARACTERS: Record<SkinID, { anchor: string; name: string; icon: () => ComponentChildren }> = {
  winamp: { anchor: 'kitty', name: 'KITTY', icon: () => <img src="./kitty.webp" width={22} height={22} alt="" /> },
  aero: { anchor: 'buddy', name: 'MSN Messenger', icon: () => <MSNBuddy width={20} height={22} /> },
  mac: { anchor: 'clippy', name: 'ShopAmp', icon: () => <svg viewBox="0 0 22 20" width={22} height={20} aria-hidden="true"><path d="M11 1L21 19H1Z" fill="#FFE14A" stroke="#000" /><path d="M11 7V13M11 15V17" stroke="#000" stroke-width="2.4" /></svg> },
  sims: { anchor: 'plumbob', name: 'Подсказка', icon: () => <Plumbob width={12} height={20} still /> },
  pixel: { anchor: 'luna', name: 'Луна', icon: () => <Bitmap rows={PX_ART.moon} palette={PX_PALETTE} width={18} height={18} /> },
}

/** Мигающий «?» — сразу видно, что персонаж кликабельный */
export function AttentionBadge({ style, big }: { style: CSSProperties; big?: boolean }) {
  const store = useStore()
  if (store.ui.tip !== undefined) return null
  return <button type="button" class={`attention ${big ? 'big' : ''}`} style={style} aria-label="Что умеют кнопки"
    onClick={() => { haptic(); store.showNextTip() }}><b>?</b></button>
}

/** Куда смотреть персонажу, когда он рассказывает про кнопку */
export function useTipDirection(): 'Left' | 'Right' | 'Up' | 'Down' | undefined {
  const store = useStore(), { tip } = store.ui
  const [direction, setDirection] = useState<'Left' | 'Right' | 'Up' | 'Down'>()
  useLayoutEffect(() => {
    const target = tip === undefined ? undefined : TIPS[store.skin][tip]?.target
    const box = (id: string) => document.querySelector(`[data-anchor="${id}"]`)?.getBoundingClientRect()
    const to = target ? box(target) : undefined, from = box(CHARACTERS[store.skin].anchor)
    if (!to || !from) return setDirection(undefined)
    const dx = to.x + to.width / 2 - from.x - from.width / 2, dy = to.y + to.height / 2 - from.y - from.height / 2
    setDirection(Math.abs(dy) > Math.abs(dx) * 0.8 ? (dy < 0 ? 'Up' : 'Down') : dx < 0 ? 'Left' : 'Right')
  }, [tip])
  return direction
}

interface Box { x: number; y: number; w: number; h: number }
interface Layout { target?: Box; balloon: { x: number; y: number; tail: number; up: boolean } }

/** Подсказки персонажа: затемнение, рамка вокруг кнопки и облачко, которое её не закрывает (Assistant.swift) */
export function Assistant() {
  const store = useStore(), { ui } = store
  const character = CHARACTERS[store.skin]
  const balloon = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<Layout>()
  const tip = ui.tip === undefined || store.windowOpen ? undefined : TIPS[store.skin][ui.tip]

  useLayoutEffect(() => {
    if (!tip) return
    const place = () => {
      const app = document.querySelector('.app')!.getBoundingClientRect()
      const box = (id: string | null): Box | undefined => {
        const r = id ? document.querySelector(`[data-anchor="${id}"]`)?.getBoundingClientRect() : undefined
        return r && { x: r.left - app.left, y: r.top - app.top, w: r.width, h: r.height }
      }
      const hero = box(character.anchor), target = box(tip.target), size = balloon.current?.getBoundingClientRect()
      if (!hero || !size) return
      const { width: w, height: h } = size
      const clampX = (x: number) => Math.max(16, Math.min(x, app.width - w - 16))
      let x = clampX(hero.x + hero.w / 2 - w * 0.7), point = hero.x + hero.w / 2
      let up = hero.y + hero.h / 2 < app.height * 0.45 || hero.y < h + 40
      let y = up ? hero.y + hero.h + 14 : hero.y - h - 22
      if (target && x < target.x + target.w + 10 && x + w > target.x - 10 && y < target.y + target.h + 10 && y + h > target.y - 10) {
        const above = target.y - 20, below = app.height - target.y - target.h - 20
        up = below >= h || below > above
        y = up ? target.y + target.h + 18 : target.y - h - 18
        point = target.x + target.w / 2
        x = clampX(point - w / 2)
      }
      y = Math.max(8, Math.min(y, app.height - h - 8))
      setLayout({ target, balloon: { x, y, up, tail: Math.max(14, Math.min(point - x, w - 14)) } })
    }
    place()
    addEventListener('resize', place)
    addEventListener('scroll', place, true)
    return () => {
      removeEventListener('resize', place)
      removeEventListener('scroll', place, true)
    }
  }, [tip, store.state.showEqualizer, store.state.showPlaylist])

  if (!tip) return null
  const t = layout?.target, b = layout?.balloon
  return (
    <div class="assistant">
      {t && <i class="spotlight" style={{ left: `${t.x - 6}px`, top: `${t.y - 6}px`, width: `${t.w + 12}px`, height: `${t.h + 12}px` }} />}
      <div ref={balloon} class={`balloon ${b?.up ? 'up' : ''}`} role="status"
        style={b ? { left: `${b.x}px`, top: `${b.y}px`, '--tail': `${b.tail}px` } as never : { visibility: 'hidden' }}>
        <b>{character.icon()} {character.name}</b>
        <p>{tip.text}</p>
        <div class="balloon-buttons">
          <button type="button" class="press" onClick={() => { haptic(); store.showNextTip() }}>Дальше</button>
          <button type="button" class="press" onClick={() => store.show({ tip: undefined })}>Закрыть</button>
        </div>
      </div>
    </div>
  )
}
