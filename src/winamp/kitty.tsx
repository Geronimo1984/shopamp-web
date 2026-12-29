import type { CSSProperties } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { useStore } from '../app'
import { AttentionBadge } from '../ui/assistant'
import { at, haptic, useFrames } from './parts'

const S = 260
const EYES = [0.285, 0.635]
const TIP = { x: 0.262 * S, y: 0.688 * S }

/** Kitty — помощник скина: моргает, дышит, дымит, подпрыгивает, когда говорит (KittySmoker.swift). happy — счётчик покупок: в магазине Kitty радуется каждой */
export function Kitty({ style, happy }: { style: CSSProperties; happy?: number }) {
  const store = useStore()
  const canvas = useRef<HTMLCanvasElement>(null), image = useRef<HTMLImageElement>(null), box = useRef<HTMLSpanElement>(null)

  const jumped = useRef(0), seen = useRef(happy)
  useEffect(() => {
    if ((happy ?? 0) > (seen.current ?? 0)) jumped.current = Date.now()
    seen.current = happy
  }, [happy])

  useFrames(1000 / 24, !store.windowOpen, t => {
    const c = canvas.current?.getContext('2d')
    if (!c || !image.current || !box.current) return
    const cycle = t % 5, inhale = cycle < 1.2 ? Math.sin((cycle / 1.2) * Math.PI) : 0
    const talk = (Date.now() - Math.max(store.assistantTalking, jumped.current)) / 1000
    box.current.style.transform = talk < 0.4 ? `translateY(${-Math.sin((talk / 0.4) * Math.PI) * 18}px)` : ''
    image.current.style.transform = `scaleY(${1 + Math.sin(t * 1.6) * 0.012})`

    c.clearRect(0, 0, S, S)
    const square = (x: number, y: number, side: number) => c.fillRect(x - side / 2, y - side / 2, side, side)
    if (t % 3.7 < 0.16) {
      for (const eye of EYES) {
        const x = eye * S, y = 0.415 * S, w = 0.06 * S, h = 0.065 * S
        c.fillStyle = '#fff'
        c.fillRect(x - 1, y - 1, w + 2, h + 2)
        c.fillStyle = '#000'
        c.fillRect(x, y + h / 2, w, 4)
      }
    }
    // огонёк разгорается при затяжке
    const glow = c.createRadialGradient(TIP.x, TIP.y, 0, TIP.x, TIP.y, S * 0.06)
    glow.addColorStop(0, `rgba(255,149,0,${0.7 * (0.25 + 0.75 * inhale)})`)
    glow.addColorStop(1, 'rgba(255,149,0,0)')
    c.fillStyle = glow
    square(TIP.x, TIP.y, S * 0.12)
    c.fillStyle = `rgb(255 ${Math.round(255 * (0.25 + 0.6 * inhale))} 26)`
    square(TIP.x, TIP.y, S * 0.035)
    for (let i = 0; i < 9; i++) {
      const p = ((t * 0.9 + (i * 2.8) / 9) % 2.8) / 2.8
      c.fillStyle = `rgba(238,240,248,${(1 - p) * 0.6})`
      square(TIP.x - p * S * 0.08 + Math.sin(t * 2 + i) * S * 0.03, TIP.y - p * S * 0.55, S * (0.02 + p * 0.06))
    }
    if (cycle > 1.2 && cycle < 3.4) {
      const p = (cycle - 1.2) / 2.2
      c.fillStyle = `rgba(255,255,255,${(1 - p) * 0.55})`
      for (let k = 0; k < 6; k++) {
        const a = k * 1.1
        square(S * 0.42 - p * S * 0.25 + Math.cos(a) * S * 0.05, S * 0.6 - p * S * 0.3 + Math.sin(a) * S * 0.035, S * (0.05 + p * 0.08))
      }
    }
  })

  const portrait = <span ref={box}>
    <img ref={image} src="./kitty.webp" alt="" draggable={false} />
    <canvas ref={canvas} width={S} height={S} />
  </span>
  if (happy !== undefined) return <div class="kitty" style={style} aria-hidden="true">{portrait}</div>
  return (<>
    <button type="button" class="press kitty" style={style} data-anchor="kitty" aria-label="Kitty — подсказать, что делают кнопки"
      onClick={() => { haptic(); store.showNextTip() }}>
      {portrait}
    </button>
    <AttentionBadge style={at(1086, 252, 110, 110)} big />
  </>)
}
