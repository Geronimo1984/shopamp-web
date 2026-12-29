import { useEffect, useRef } from 'preact/hooks'
import { useStore } from '../app'
import { CLIPPY, CLIPPY_COLS } from '../art'
import { AttentionBadge, useTipDirection } from '../ui/assistant'
import { haptic, useFrames } from '../winamp/parts'

/** Скрепыш: кадры с оригинального листа; happy — счётчик покупок, на каждую он радуется */
export function Clippy({ happy }: { happy?: number }) {
  const store = useStore(), canvas = useRef<HTMLCanvasElement>(null)
  const play = useRef({ name: 'Greeting', start: Date.now(), frame: -1 }), sheet = useRef<HTMLImageElement>(undefined)
  const direction = useTipDirection(), { tip } = store.ui, said = useRef(false)
  const start = (name: string) => { play.current = { name, start: Date.now(), frame: -1 } }
  useEffect(() => {
    const img = new Image()
    img.onload = () => { sheet.current = img; play.current.frame = -1 }
    img.src = './mac/clippy.webp'
  }, [])
  useEffect(() => {
    if (tip !== undefined) { said.current = true; return start(direction ? `Gesture${direction}` : 'Explain') }
    if (said.current) start('IdleEyeBrowRaise')
    // то стучит по экрану, то машет — привлекает внимание
    const idle = ['GetAttention', 'Wave', 'IdleEyeBrowRaise', 'IdleSideToSide', 'IdleHeadScratch']
    const id = setInterval(() => start(idle[Math.floor(Math.random() * idle.length)]!), 7000)
    return () => clearInterval(id)
  }, [tip, direction])
  useEffect(() => { if (happy) start('Wave') }, [happy])
  useFrames(1000 / 30, !store.windowOpen, () => {
    const c = canvas.current?.getContext('2d'), p = play.current, frames = CLIPPY[p.name]!
    if (!c || !sheet.current) return
    let t = Date.now() - p.start, frame = frames[frames.length - 1]![1]
    for (const [ms, f] of frames) { if (t < ms) { frame = f; break } t -= ms }
    if (frame === p.frame) return
    p.frame = frame
    c.clearRect(0, 0, 124, 93)
    c.drawImage(sheet.current, (frame % CLIPPY_COLS) * 124, Math.floor(frame / CLIPPY_COLS) * 93, 124, 93, 0, 0, 124, 93)
  })
  return (
    <div class="clippy" data-anchor="clippy">
      <button type="button" aria-label="Скрепыш — подсказать, что делают кнопки" onClick={() => { haptic(); store.showNextTip() }}><canvas ref={canvas} width={124} height={93} /></button>
      {happy === undefined && <AttentionBadge style={{ left: '-16px', top: '0' }} />}
    </div>
  )
}
