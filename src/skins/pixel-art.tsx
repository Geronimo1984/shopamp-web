// Анимации пиксельного скина: сцена, Кирби на звезде, автомат с клешнёй, планета с кольцом, Луна (PixelArcade.swift)
import type { CSSProperties } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { ARCADE, LUNA_SPINE, PLANET_STARS, PX_ART } from '../art'
import { haptic, useFrames } from '../winamp/parts'
import { craneStarPalette, kirbyPalette, planetPalette, PX, PX_PALETTE, warpStarPalette } from './pixel-palette'

type Ctx = CanvasRenderingContext2D
type Palette = Record<string, string>
/** Кадр пиксельного трекера — 80 мс */
const trackerFrame = (t: number) => Math.floor(t / 0.08)

// рисунок из строк один раз переносится на свой холст, дальше копируется целиком
const cache = new Map<string[], Map<Palette, HTMLCanvasElement>>()
function sprite(rows: string[], palette: Palette): HTMLCanvasElement {
  const byPalette = cache.get(rows) ?? new Map<Palette, HTMLCanvasElement>()
  cache.set(rows, byPalette)
  let c = byPalette.get(palette)
  if (!c) {
    c = document.createElement('canvas')
    c.width = Math.max(...rows.map(r => r.length))
    c.height = rows.length
    const g = c.getContext('2d')!
    rows.forEach((row, y) => Array.from(row).forEach((ch, x) => { if (palette[ch]) { g.fillStyle = palette[ch]; g.fillRect(x, y, 1, 1) } }))
    byPalette.set(palette, c)
  }
  return c
}
const drawSprite = (c: Ctx, rows: string[], palette: Palette, x: number, y: number, cell: number) => {
  const s = sprite(rows, palette)
  c.drawImage(s, x, y, s.width * cell, s.height * cell)
}
const pictures = new Map<string, HTMLImageElement>()
function picture(name: string) {
  let img = pictures.get(name)
  if (!img) { img = new Image(); img.src = `./pixel/${name}.webp`; pictures.set(name, img) }
  return img
}
const drawPicture = (c: Ctx, name: string, x: number, y: number) => { const img = picture(name); if (img.complete && img.naturalWidth) c.drawImage(img, x, y) }
const plus = (c: Ctx, x: number, y: number, s: number) => { c.fillRect(x - s / 2, y - s * 1.5, s, s * 3); c.fillRect(x - s * 1.5, y - s / 2, s * 3, s) }

/** Холст по размеру элемента (или фиксированный size), перерисовывается каждые step мс */
function useCanvas(step: number, draw: (c: Ctx, w: number, h: number, t: number) => void, size?: [number, number]) {
  const store = useStore(), ref = useRef<HTMLCanvasElement>(null), area = useRef({ w: 0, h: 0 })
  useEffect(() => {
    if (size || !ref.current) return
    const watch = new ResizeObserver(() => { area.current = { w: ref.current?.clientWidth ?? 0, h: ref.current?.clientHeight ?? 0 } })
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [])
  useFrames(step, !store.windowOpen, t => {
    const el = ref.current, c = el?.getContext('2d')
    if (!el || !c) return
    const w = size?.[0] ?? (area.current.w || el.clientWidth), h = size?.[1] ?? (area.current.h || el.clientHeight), k = 2
    if (!w || !h) return
    if (el.width !== Math.round(w * k) || el.height !== Math.round(h * k)) { el.width = Math.round(w * k); el.height = Math.round(h * k) }
    c.setTransform(k, 0, 0, k, 0, 0)
    c.clearRect(0, 0, w, h)
    c.imageSmoothingEnabled = false
    draw(c, w, h, t)
  })
  return ref
}

/** Стена, окно с луной, занавески, пол, сердечки */
export function MoonRoom() {
  const wall = useRef<{ key: string; canvas: HTMLCanvasElement }>(undefined)
  const stars = useMemo(() => Array.from({ length: 16 }, () => [Math.random(), Math.random() * 0.75] as const), [])
  const ref = useCanvas(50, (c, w, h, t) => {
    const key = `${w}x${h}`, floor = h - 22
    if (wall.current?.key !== key) {
      const canvas = document.createElement('canvas')
      canvas.width = w * 2
      canvas.height = h * 2
      const g = canvas.getContext('2d')!
      g.scale(2, 2)
      g.fillStyle = PX.lavender
      g.fillRect(0, 0, w, h)
      g.strokeStyle = PX.mortar
      g.lineWidth = 2
      for (let y = 0, row = 0; y < h; y += 18, row++) for (let x = row % 2 ? -20 : 0; x < w; x += 40) g.strokeRect(x, y, 40, 18)
      wall.current = { key, canvas }
    }
    c.drawImage(wall.current.canvas, 0, 0, w, h)
    c.fillStyle = '#fff'
    stars.forEach(([x, y], i) => { c.globalAlpha = 0.3 + (Math.sin(t * 2.5 + i * 1.7) + 1) * 0.35; plus(c, x * w, y * h, i % 3 ? 2 : 3) })
    c.globalAlpha = 1
    // окно с ночным небом
    const x = w * 0.435, y = h * 0.1, ww = w * 0.17, wh = h * 0.5
    c.save()
    c.beginPath()
    c.rect(x, y, ww, wh)
    c.clip()
    c.fillStyle = PX.navy
    c.fillRect(x, y, ww, wh)
    drawSprite(c, PX_ART.moon, PX_PALETTE, x + ww / 2 - 3, y + wh / 2 - 21 + Math.sin(t * 1.5) * 4, 30 / PX_ART.moon[0]!.length)
    const cycle = (t % 6) / 1.2
    if (cycle < 1) {
      c.save()
      c.translate(x + ww / 2 - w * 0.15 + cycle * w * 0.3, y + wh / 2 - 20 + cycle * 30)
      c.rotate(25 * Math.PI / 180)
      for (let i = 0; i < 4; i++) { c.fillStyle = `rgb(255 255 255 / ${(i + 1) / 4})`; c.fillRect(i * 4 - 10, -1, 4, 2) }
      c.fillStyle = PX.gold
      c.fillRect(6, -2, 4, 4)
      c.restore()
    }
    c.fillStyle = PX.lavender
    c.fillRect(x + ww / 2 - 2, y, 4, wh)
    c.fillRect(x, y + wh / 2 - 2, ww, 4)
    c.restore()
    c.strokeStyle = PX.pink
    c.lineWidth = 5
    c.strokeRect(x, y, ww, wh)
    for (const cx of [x - 8, w * 0.605 - 2]) {
      c.fillStyle = PX.sky
      c.fillRect(cx, h * 0.08, 10, h * 0.54)
      c.fillStyle = '#fff'
      for (let dy = 2, row = 0; dy < h * 0.54 - 2; dy += 4, row++) c.fillRect(cx + (row % 2 ? 6 : 2), h * 0.08 + dy, 2, 2)
      c.strokeStyle = PX.ink
      c.lineWidth = 2
      c.strokeRect(cx, h * 0.08, 10, h * 0.54)
    }
    c.fillStyle = PX.pink
    c.fillRect(w * 0.405, h * 0.6, w * 0.23, 7)
    c.fillStyle = PX.pinkLight
    c.fillRect(0, floor, w, h - floor)
    for (let i = 0; i < 4; i++) {
      const p = ((t + i * 1.7) % (5 + i)) / (5 + i)
      c.globalAlpha = p < 0.85 ? 1 : (1 - p) / 0.15
      drawSprite(c, PX_ART.heart, PX_PALETTE, w * (0.12 + i * 0.24) + Math.sin(t * 2 + i) * 6, floor * (1 - p) - 10, 14 / PX_ART.heart[0]!.length)
    }
    c.globalAlpha = 1
  })
  return <canvas ref={ref} class="moon-room" aria-hidden="true" />
}

/** Всплывающие звёздочки */
function StarBurst({ count, palettes, style }: { count: number; palettes: Palette[]; style?: CSSProperties }) {
  const start = useMemo(() => Date.now() / 1000, [])
  const stars = useMemo(() => Array.from({ length: count }, (_, i) => ({
    born: Math.floor(i / 2), dx: (Math.random() - 0.5) * 52, dy: (Math.random() - 0.5) * 12, vx: (Math.random() - 0.5) * 3.6, vy: -2.2 - Math.random() * 2,
    life: 18 + Math.random() * 10, scale: [1, 1.5, 1.5, 2][Math.floor(Math.random() * 4)]!, phase: Math.random() * Math.PI * 2, palette: palettes[Math.floor(Math.random() * palettes.length)]!,
  })), [])
  const ref = useCanvas(33, (c, w, h, now) => {
    const elapsed = (now - start) / 0.08
    for (const s of stars) {
      const t = elapsed - s.born
      if (t < 0 || t >= s.life) continue
      c.globalAlpha = t > s.life - 6 ? (s.life - t) / 6 : 1
      drawSprite(c, ARCADE.pickStar, s.palette, w / 2 + s.dx + s.vx * t + Math.sin(t * 0.5 + s.phase) * 3 - 8 * s.scale, h / 2 + s.dy + s.vy * t - 5 * s.scale, s.scale)
    }
    c.globalAlpha = 1
  })
  return <canvas ref={ref} class="star-burst" style={style} aria-hidden="true" />
}
/** Номер вспышки: новая при каждом нажатии, сама гаснет */
function useBurst(ms: number): [number, () => void] {
  const [burst, setBurst] = useState(0)
  useEffect(() => {
    if (!burst) return
    const id = setTimeout(() => setBurst(0), ms)
    return () => clearTimeout(id)
  }, [burst])
  return [burst, () => setBurst(Date.now())]
}

const TRAIL = ['#ddd702', '#ddd702', '#4b9c15', '#4b9c15', '#026fc5', '#026fc5', '#6a3175', '#6a3175']
/** Кирби на звезде: радуга волной, встречные искры, по нажатию подпрыгивает */
export function KirbyRider({ lively }: { lively: boolean }) {
  const hop = useRef(0), [burst, fire] = useBurst(3000)
  const ref = useCanvas(40, (c, w, h, t) => {
    const f = trackerFrame(t), since = (t - hop.current) / 0.08, hopping = since < 18, fast = lively || hopping, s = 2
    const kw = ARCADE.kirby[0]!.length * s, kh = ARCADE.kirby.length * s
    const bob = Math.sin(f * (fast ? 0.45 : 0.15)) * (fast ? 3 : 2), jump = hopping ? -Math.sin(since / 18 * Math.PI) * 22 : 0
    const left = w - kw - 8, base = h - kh - 6
    for (let x = 0; x < left + 4; x += 4) {
      const wave = Math.round(Math.sin(x / 14 + f * (fast ? 3 : 1) * 0.35) * 4 / s) * s
      const lift = Math.round(jump * Math.pow(Math.min(1, x / Math.max(left, 1)), 1.6) / s) * s
      TRAIL.forEach((color, i) => { c.fillStyle = color; c.fillRect(x, base + bob + (21 + i) * s + wave + lift, Math.min(4, left + 4 - x), s) })
    }
    c.fillStyle = 'rgb(255 255 255 / .8)'
    for (let i = 0; i < 5; i++) plus(c, w - ((f * (fast ? 4 : 2) + i * 37) % Math.floor(w + 20)), (i * 53) % Math.max(Math.floor(h - 10), 1) + 5, 2)
    drawSprite(c, hopping || f % 40 < 2 ? ARCADE.kirbyBlink : ARCADE.kirby, kirbyPalette, left, base + bob + jump, s)
  })
  return (
    <button type="button" class="kirby" aria-label="Кирби на звезде" onClick={() => { haptic(); hop.current = Date.now() / 1000; fire() }}>
      <canvas ref={ref} />{burst > 0 && <StarBurst key={burst} count={10} palettes={[warpStarPalette, warpStarPalette, craneStarPalette]} />}
    </button>
  )
}

const CLAW = { x: 61, y: 75 }
const CRANE_STARS = [[32, 172], [45, 170], [57, 175], [74, 180], [95, 172], [109, 171], [16, 186], [113, 40]] as const
/** Автомат Kirby Crane Fever: клешня опускается, хватает и поднимается */
export function CraneMachine({ onTap }: { onTap: () => void }) {
  const [burst, fire] = useBurst(3000)
  const ref = useCanvas(40, (c, _w, _h, t) => {
    const f = trackerFrame(t), k = f % 90
    const [drop, grip] = k < 20 ? [0, 0] : k < 40 ? [(k - 20) * 0.7, 0] : k < 52 ? [14, Math.min(2, (k - 40) / 3)] : k < 72 ? [14 - (k - 52) * 0.7, 2] : [0, k < 80 ? 2 : 1]
    const sway = k < 20 ? Math.round(Math.sin(f * 0.15)) : 0, x = CLAW.x + sway, y = CLAW.y + Math.round(drop)
    drawPicture(c, 'crane', 0, 0)
    if (drop >= 1) { c.fillStyle = '#9A96B8'; c.fillRect(CLAW.x + 8, CLAW.y, 2, Math.round(drop) + 1) }
    // пасхалка: примерно в одной попытке из двадцати клешня вытаскивает табличку
    if ((Math.floor(f / 90) * 7919 + 13) % 20 === 0 && k >= 46 && k < 80) {
      c.save()
      c.translate(x + 9, y + 28)
      c.rotate(k < 72 ? Math.sin(k * 0.6) * 0.105 : 0)
      c.fillStyle = '#fff'
      c.fillRect(-23, -5, 46, 10)
      c.strokeStyle = PX.ink
      c.lineWidth = 1
      c.strokeRect(-23, -5, 46, 10)
      c.fillStyle = PX.navy
      c.font = '5px "Press Start 2P"'
      c.textAlign = 'center'
      c.fillText('geronimo', 0, 3)
      c.restore()
    }
    drawPicture(c, 'claw_head', x, y)
    drawPicture(c, 'claw_left', x + grip, y + 13)
    drawPicture(c, 'claw_right', x + 9 - grip, y + 13)
    CRANE_STARS.forEach(([sx, sy], i) => { if ((Math.floor(f / 3) + i * 5) % 24 < 3) drawSprite(c, PX_ART.sparkle, PX_PALETTE, sx - 5, sy - 2, 2) })
  }, [130, 215])
  return (
    <button type="button" class="crane" aria-label="Автомат с клешнёй — достать всё, что пора купить снова" onClick={() => { haptic(); fire(); onTap() }}>
      <canvas ref={ref} />{burst > 0 && <StarBurst key={burst} count={12} palettes={[craneStarPalette, craneStarPalette, warpStarPalette]} style={{ bottom: 'auto', height: '180px' }} />}
    </button>
  )
}

/** Планета: светлые и тёмные полосы бегут по кольцу, вокруг мерцают звёзды */
export function RingPlanet({ fast, onTap }: { fast: boolean; onTap: () => void }) {
  // угол каждой клетки кольца считается один раз
  const ring = useMemo(() => ARCADE.planet.flatMap((row, y) => Array.from(row).flatMap((ch, x) => {
    if (ch !== 'r' && ch !== 'd') return []
    const dx = x - 15.5, dy = y - 13
    return [{ x, y, ch, angle: Math.atan2((dx * 0.61 + dy * 0.79) / 4, (dx * 0.79 + dy * -0.61) / 19.6) }]
  })), [])
  const ref = useCanvas(40, (c, w, h, t) => {
    const f = trackerFrame(t), phase = (fast ? f : Math.floor(f / 2)) % 16 / 16 * 2 * Math.PI
    const cell = Math.min(w / 50, h / 45), ox = (w - cell * 50) / 2, oy = (h - cell * 45) / 2
    const dot = (x: number, y: number) => c.fillRect(ox + x * cell, oy + y * cell, cell + 0.2, cell + 0.2)
    drawSprite(c, ARCADE.planet, planetPalette, ox + 9 * cell, oy + 6 * cell, cell)
    for (const { x, y, ch, angle } of ring) {
      const band = Math.sin(3 * angle - phase)
      if (Math.abs(band) <= 0.55) continue
      c.fillStyle = band > 0 ? (ch === 'd' ? planetPalette.r! : '#d4627c') : ch === 'r' ? planetPalette.d! : '#74232e'
      dot(x + 9, y + 6)
    }
    c.fillStyle = planetPalette.w!
    PLANET_STARS.forEach((star, i) => {
      const p = (Math.floor(f / 3) + i * 7) % 20
      if (p < 16) (p >= 13 && star.length > 4 ? [star[star.length >> 1]!] : star).forEach(([x, y]) => dot(x, y))
    })
  })
  return <button type="button" class="planet" aria-label="Планета — лунная призма" onClick={onTap}><canvas ref={ref} /></button>
}

/** Луна из «Сейлор Мун»: хвост покачивается, моргает, полумесяц блестит */
export function LunaCat() {
  const store = useStore()
  const ref = useCanvas(50, (c, _w, _h, t) => {
    drawTail(c, t)
    const breathe = 92 * (1 + Math.sin(t * 2.2) * 0.008), body = picture('luna_body'), cycle = t % 4.3
    if (body.complete && body.naturalWidth) c.drawImage(body, 0, 92 - breathe, 91, breathe)
    if (cycle < 0.14 || (Math.floor(t / 4.3) % 3 === 0 && cycle > 0.3 && cycle < 0.42)) drawPicture(c, 'luna_lids', 0, 0)
    c.fillStyle = `rgb(255 255 255 / ${(Math.sin(t * 2.4) + 1) / 2})`
    c.fillRect(55, 13, 1, 5)
    c.fillRect(53, 15, 5, 1)
  }, [91, 92])
  return <canvas key="luna" ref={ref} class={store.assistantTalking ? 'luna-hop' : ''} style={{ animationName: store.assistantTalking % 2 ? 'luna-hop' : 'luna-hop-2' }} />
}

/** Хвост: каждый сустав поворачивает остаток, волна бежит к кончику; раз в 7 секунд — резкий взмах */
function drawTail(c: Ctx, t: number) {
  const n = LUNA_SPINE.length, cycle = t % 7, flick = cycle < 0.9 ? Math.sin(cycle / 0.9 * Math.PI) : 0
  const points: [number, number][] = [LUNA_SPINE[0]!]
  for (let i = 1, angle = 0; i < n; i++) {
    const f = i / (n - 1), [px, py] = LUNA_SPINE[i - 1]!, [x, y] = LUNA_SPINE[i]!, last = points[i - 1]!
    angle += (Math.sin(t * 1.9 - f * 3.2) * 0.055 + flick * 0.05) * f
    const ca = Math.cos(angle), sa = Math.sin(angle)
    points.push([last[0] + (x - px) * ca - (y - py) * sa, last[1] + (x - px) * sa + (y - py) * ca])
  }
  const cells = new Set<number>()
  for (let i = 0; i < n - 1; i++) {
    const [ax, ay] = points[i]!, [bx, by] = points[i + 1]!, steps = Math.max(Math.floor(Math.hypot(bx - ax, by - ay) * 1.5), 1)
    for (let k = 0; k <= steps; k++) {
      const f = k / steps, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, r = 2.5 - (i + f) / (n - 1) * 0.8
      for (let cx = Math.round(x - r); cx < Math.round(x + r); cx++) for (let cy = Math.round(y - r); cy < Math.round(y + r); cy++) {
        if ((cx + 0.5 - x) ** 2 + (cy + 0.5 - y) ** 2 <= r * r + 0.4) cells.add(cy * 128 + cx)
      }
    }
  }
  c.fillStyle = '#212163'
  for (const cell of cells) c.fillRect(cell % 128, Math.floor(cell / 128), 1, 1)
}

const BURST = [PX.pink, PX.gold, PX.sky, PX.lavender, '#fff']
/** Вспышка искр («Лунная призма») */
export function SparkleBurst({ text, big }: { text: string; big: boolean }) {
  const start = useMemo(() => Date.now() / 1000, [])
  const ref = useCanvas(33, (c, w, h, now) => {
    const p = (now - start) / (big ? 2.2 : 1), count = big ? 36 : 14, s = big ? 8 : 5
    if (p >= 1) return
    c.globalAlpha = 1 - p
    for (let i = 0; i < count; i++) {
      const angle = i / count * 2 * Math.PI + p * (big ? 2 : 1), r = p * (big ? 220 : 90) * (i % 2 ? 0.7 : 1)
      c.fillStyle = BURST[i % 5]!
      plus(c, w / 2 + Math.cos(angle) * r, h / 2 + Math.sin(angle) * r, s)
    }
    c.globalAlpha = 1
  })
  return <div class={`sparkle-burst ${big ? 'big' : ''}`} role="status"><canvas ref={ref} /><b>{text}</b></div>
}
