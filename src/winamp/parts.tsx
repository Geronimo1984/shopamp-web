// Детали скина Winamp: рамки, кнопки, табло, ползунки (WinampComponents.swift)
import type { ComponentChildren, CSSProperties } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'

export const haptic = () => void navigator.vibrate?.(8)

/** Место в координатах скина 1200 px */
export const at = (x: number, y: number, w: number, h: number): CSSProperties =>
  ({ position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` })

/** Рисует окно в сетке скина и уменьшает под ширину экрана */
export function Scaled({ height, children }: { height: number; children: ComponentChildren }) {
  return (
    <div class="scaled" style={{ height: `calc(var(--k) * ${height}px)` }}>
      <div class="scaled-inner" style={{ height: `${height}px` }}>{children}</div>
    </div>
  )
}

interface ButtonProps {
  onClick: () => void
  label?: string
  style?: CSSProperties
  anchor?: string
  edge?: number
  class?: string
  children: ComponentChildren
}
export function SkinButton({ onClick, label, style, anchor, edge = 3, class: cls = '', children }: ButtonProps) {
  return (
    <button type="button" class={`bevel skin-button ${cls}`} aria-label={label} data-anchor={anchor}
      style={{ '--e': `${edge}px`, ...style } as CSSProperties}
      onClick={() => { haptic(); onClick() }}>
      <span class="skin-button-label">{children}</span>
    </button>
  )
}

/** Лампочка на кнопке-переключателе */
export const Led = ({ on, small }: { on: boolean; small?: boolean }) =>
  <i class={`led ${on ? 'on' : ''} ${small ? 'small' : ''}`} />

const GLYPHS = {
  play: 'M0 0L60 28L0 56Z',
  prev: 'M0 0H12V56H0ZM60 0L18 28L60 56Z',
  next: 'M0 0L42 28L0 56ZM48 0H60V56H48Z',
  pause: 'M0 0H21.6V56H0ZM38.4 0H60V56H38.4Z',
  stop: 'M5 3H55V53H5Z',
  eject: 'M0 33.6L30 0L60 33.6ZM0 42.6H60V56H0Z',
}
export type GlyphKind = keyof typeof GLYPHS
export const Glyph = ({ kind, class: cls, style }: { kind: GlyphKind; class?: string; style?: CSSProperties }) => (
  <svg viewBox="0 0 60 56" class={cls} style={style} preserveAspectRatio="none" aria-hidden="true"><path d={GLYPHS[kind]} /></svg>
)
export const RepeatGlyph = () => (
  <svg viewBox="0 0 24 24" width="62" height="62" aria-hidden="true" fill="none" stroke="#252E5E" stroke-width="3" stroke-linejoin="round">
    <path d="M4 12V10a3.5 3.5 0 0 1 3.500-3.500H17M20 12v2a3.500 3.500 0 0 1-3.500 3.500H7" />
    <path d="M15.500 2.500L20.500 6.500L15.500 10.500ZM8.500 13.500L3.500 17.500L8.500 21.500Z" fill="#252E5E" stroke-width="1" />
  </svg>
)
export const BOLT = 'M62 0L12 56H44L26 100L88 40H56L80 0Z'
export const Bolt = ({ class: cls }: { class?: string }) => <svg viewBox="0 0 100 100" class={cls} preserveAspectRatio="none" aria-hidden="true"><path d={BOLT} /></svg>

interface TitleProps {
  title: string
  height: number
  icon?: boolean
  buttons?: ('help' | 'minimize' | 'shade' | 'close')[]
  onClose?: () => void
}
/** Заголовок окна. Свернуть и «шторка» — украшение, как в приложении */
export function TitleBar({ title, height, icon, buttons = ['close'], onClose }: TitleProps) {
  const store = useStore()
  const press = useRef<ReturnType<typeof setTimeout>>(undefined)
  const longAt = useRef(0)
  const holdIcon = () => {
    press.current = setTimeout(() => {
      longAt.current = Date.now()
      store.show({ marqueeEasterUntil: Date.now() + 14_000 })
      setTimeout(() => store.show({}), 14_100)
    }, 800)
  }
  const release = () => clearTimeout(press.current)
  return (
    <div class="titlebar" style={{ fontSize: `${height}px` }}>
      {icon && (
        <button type="button" class="press title-icon" aria-label="Сменить скин"
          onPointerDown={holdIcon} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}
          onClick={() => { if (Date.now() - longAt.current > 1000) store.show({ isChoosingSkin: true }) }}><Bolt /></button>
      )}
      <i class="stripes" />
      <b class="title-text">{title}</b>
      <i class="stripes" />
      <span class="title-buttons">
        {buttons.map(kind => kind === 'close' && onClose
          ? <button type="button" key={kind} class="press title-button close" aria-label="Закрыть" onClick={onClose}><TitleGlyph kind={kind} /></button>
          : kind === 'help'
            ? <button type="button" key={kind} class="press title-button" aria-label="Справка" onClick={() => { haptic(); store.show({ showHelp: true }) }}><TitleGlyph kind={kind} /></button>
            : <span key={kind} class="title-button" aria-hidden="true"><TitleGlyph kind={kind} /></span>)}
      </span>
    </div>
  )
}
const TitleGlyph = ({ kind }: { kind: string }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#4E4A30">
    {kind === 'close' && <path d="M28 28L72 72M72 28L28 72" stroke-width="14" />}
    {kind === 'shade' && <rect x="25" y="32" width="50" height="36" rx="8" stroke-width="12" />}
    {kind === 'minimize' && <path d="M25 68H75" stroke-width="14" />}
    {kind === 'help' && <text x="50" y="76" text-anchor="middle" font-size="72" font-weight="900" fill="#4E4A30" stroke="none">?</text>}
  </svg>
)

// MARK: Цифры табло

const SEGMENTS: Record<string, string> = {
  0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g',
}
function digitPath(char: string, x: number, w: number, h: number): string {
  const t = w * 0.17, gap = t * 0.3, mid = h / 2
  const rect = (rx: number, ry: number, rw: number, rh: number) => `M${rx} ${ry}h${rw}v${rh}h${-rw}Z`
  const horizontal = (y: number) => rect(x + t / 2 + gap, y, w - t - 2 * gap, t)
  const vertical = (vx: number, y0: number, y1: number) => rect(vx, y0 + gap, t, y1 - y0 - 2 * gap)
  const paths: Record<string, string> = {
    a: horizontal(0), g: horizontal(mid - t / 2), d: horizontal(h - t),
    f: vertical(x, t / 2, mid), b: vertical(x + w - t, t / 2, mid),
    e: vertical(x, mid, h - t / 2), c: vertical(x + w - t, mid, h - t / 2),
  }
  return [...(SEGMENTS[char] ?? '')].map(s => paths[s]).join('')
}
export function LCDDigits({ minus, left, right }: { minus: boolean; left: number; right: number }) {
  const w = 42, h = 62, gap = 10.5, dot = 7.56
  const [l, r] = [left, right].map(n => String(Math.min(n, 99)).padStart(2, '0')) as [string, string]
  let x = 25.2 + gap
  let d = minus ? digitPath('-', 0, 25.2, h) : ''
  for (const c of l) { d += digitPath(c, x, w, h); x += w + gap }
  d += `M${x} 15.400h${dot}v${dot}h${-dot}ZM${x} 39h${dot}v${dot}h${-dot}Z`
  x += dot + gap
  for (const c of r) { d += digitPath(c, x, w, h); x += w + gap }
  return <svg viewBox={`-7 -2 268 66`} class="digits" aria-hidden="true"><path d={d} /></svg>
}

// MARK: Анимации

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
/** Кадр анимации не чаще чем раз в `step` мс; под окнами и в фоне стоит */
export function useFrames(step: number, active: boolean, draw: (seconds: number) => void) {
  const latest = useRef(draw)
  latest.current = draw
  useEffect(() => {
    latest.current(Date.now() / 1000)
    if (!active || calm.matches) return
    let last = 0, id = requestAnimationFrame(function tick(t) {
      if (t - last >= step) { last = t; latest.current(Date.now() / 1000) }
      id = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(id)
  }, [active, step])
}

/** Бегущая строка: символы сдвигаются по кругу */
export function Marquee({ text, maxChars, size }: { text: string; maxChars: number; size: number }) {
  const [tick, setTick] = useState(0)
  const chars = Array.from(text), long = chars.length > maxChars
  useEffect(() => {
    if (!long) return
    const id = setInterval(() => { if (!document.hidden) setTick(t => t + 1) }, 280)
    return () => clearInterval(id)
  }, [long, text])
  const loop = [...chars, ...'  ***  ']
  const visible = long ? Array.from({ length: maxChars }, (_, i) => loop[(tick + i) % loop.length]).join('') : text
  return <span class="marquee" style={{ fontSize: `${size}px` }}><span aria-hidden="true">{visible}</span><span class="sr-only">{text}</span></span>
}

/** Спектр под цифрами */
export function Visualizer({ playing }: { playing: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const W = 358, H = 84, dot = 3
  useFrames(90, playing && !useStore().windowOpen, t => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    c.clearRect(0, 0, W, H)
    c.fillStyle = '#2A3158'
    for (let x = 0; x < W; x += dot * 2.5) c.fillRect(x, H - dot, dot, dot)
    for (let y = 0; y < H; y += dot * 2.5) c.fillRect(0, y, dot, dot)
    if (!playing) return
    const g = c.createLinearGradient(0, 0, 0, H)
    ;['#EF3B1E', '#F0C42A', '#56E02A', '#1FA51F'].forEach((color, i) => g.addColorStop(i / 3, color))
    c.fillStyle = g
    const barW = (W - 10) / 19
    for (let i = 0; i < 19; i++) {
      const v = (Math.sin(t * 3.1 + i * 0.9) + Math.sin(t * 5.7 + i * 1.9) + Math.sin(t * 1.3 + i * 0.4) + 3) / 6
      const h = v * (H - dot * 2)
      c.fillRect(8 + i * barW, H - dot * 2 - h, barW - 4, h)
    }
  })
  return <canvas ref={ref} key={String(playing)} width={W} height={H} style={at(42, 96, W, H)} aria-hidden="true" />
}

interface SliderProps {
  value: number
  track: [string, string, string]
  thumb?: number
  style: CSSProperties
  anchor?: string
  label: string
  valueText?: string
  onChange: (v: number) => void
  onStep?: (step: number) => void
  onEnd?: () => void
}
export function HSlider({ value, track, thumb = 58, style, anchor, label, valueText, onChange, onStep, onEnd }: SliderProps) {
  const drag = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement, r = el.getBoundingClientRect()
    const half = (thumb / 2) * (r.width / el.offsetWidth)
    onChange(Math.min(Math.max((e.clientX - r.left - half) / (r.width - half * 2), 0), 1))
  }
  return (
    <div class="slider" style={style} data-anchor={anchor} role="slider" tabIndex={0} aria-label={label}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-valuetext={valueText}
      onPointerDown={e => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag(e) }}
      onPointerMove={e => { if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) drag(e) }}
      onPointerUp={onEnd} onPointerCancel={onEnd}
      onKeyDown={e => {
        const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
        if (step && onStep) { e.preventDefault(); onStep(step) }
      }}>
      <i class="slider-track" style={{ background: `linear-gradient(${track.join()})` }} />
      <i class="bevel slider-thumb" style={{ width: `${thumb}px`, left: `calc((100% - ${thumb}px) * ${Math.min(Math.max(value, 0), 1)})` }}><b /><b /><b /></i>
    </div>
  )
}
