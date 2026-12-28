import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { TIPS_WINAMP } from '../data'

interface Box { x: number; y: number; w: number; h: number }
interface Layout { target?: Box; balloon: { x: number; y: number; tail: number; up: boolean } }

/** Подсказки Kitty: затемнение, рамка вокруг кнопки и облачко, которое её не закрывает (Assistant.swift) */
export function Assistant() {
  const store = useStore(), { ui } = store
  const balloon = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<Layout>()
  const tip = ui.tip === undefined || store.windowOpen ? undefined : TIPS_WINAMP[ui.tip]

  useLayoutEffect(() => {
    if (!tip) return
    const place = () => {
      const app = document.querySelector('.app')!.getBoundingClientRect()
      const box = (id: string | null): Box | undefined => {
        const r = id ? document.querySelector(`[data-anchor="${id}"]`)?.getBoundingClientRect() : undefined
        return r && { x: r.left - app.left, y: r.top - app.top, w: r.width, h: r.height }
      }
      const kitty = box('kitty'), target = box(tip.target), size = balloon.current?.getBoundingClientRect()
      if (!kitty || !size) return
      const { width: w, height: h } = size
      const clampX = (x: number) => Math.max(16, Math.min(x, app.width - w - 16))
      let x = clampX(kitty.x + kitty.w / 2 - w * 0.7), point = kitty.x + kitty.w / 2
      let up = kitty.y + kitty.h / 2 < app.height * 0.45 || kitty.y < h + 40
      let y = up ? kitty.y + kitty.h + 14 : kitty.y - h - 22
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
    return () => removeEventListener('resize', place)
  }, [tip, store.state.showEqualizer, store.state.showPlaylist])

  if (!tip) return null
  const t = layout?.target, b = layout?.balloon
  return (
    <div class="assistant">
      {t && <i class="spotlight" style={{ left: `${t.x - 6}px`, top: `${t.y - 6}px`, width: `${t.w + 12}px`, height: `${t.h + 12}px` }} />}
      <div ref={balloon} class={`balloon ${b?.up ? 'up' : ''}`} role="status"
        style={b ? { left: `${b.x}px`, top: `${b.y}px`, '--tail': `${b.tail}px` } as never : { visibility: 'hidden' }}>
        <b><img src="./kitty.webp" width={22} height={22} alt="" /> KITTY</b>
        <p>{tip.text}</p>
        <div class="balloon-buttons">
          <button type="button" class="press" onClick={() => store.showNextTip(TIPS_WINAMP.length)}>Дальше</button>
          <button type="button" class="press" onClick={() => store.show({ tip: undefined })}>Закрыть</button>
        </div>
      </div>
    </div>
  )
}
