// Картинки для скина Macintosh: два цвета, серое — точками (алгоритм Аткинсона, как в самом Mac), по краю — чёрный контур
import { useLayoutEffect, useRef } from 'preact/hooks'
import { useStore } from '../app'

const INK = [46, 48, 54], PAPER = [239, 235, 215]

/** color — светлые точки берут приглушённый цвет картинки */
export function oneBit(g: CanvasRenderingContext2D, w: number, h: number, color = false) {
  const image = g.getImageData(0, 0, w, h), px = image.data, gray = new Float32Array(w * h), shades: number[] = []
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3]! > 110
  for (let i = 0; i < gray.length; i++) {
    gray[i] = px[i * 4]! * 0.3 + px[i * 4 + 1]! * 0.59 + px[i * 4 + 2]! * 0.11
    if (px[i * 4 + 3]! > 110) shades.push(gray[i]!)
  }
  if (!shades.length) return
  // растягиваем контраст: самое тёмное станет чёрным, самое светлое — бумагой
  shades.sort((a, b) => a - b)
  const low = shades[Math.floor(shades.length * 0.05)]!, range = Math.max(shades[Math.floor(shades.length * 0.95)]! - low, 40)
  for (let i = 0; i < gray.length; i++) gray[i] = (gray[i]! - low) / range * 235 + 45
  const mask = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y)) mask[y * w + x] = 1
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x
    if (!mask[i]) { px[i * 4 + 3] = 0; continue }
    const light = gray[i]! > 127, error = (gray[i]! - (light ? 255 : 0)) / 8
    for (const [dx, dy] of [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]] as const) if (inside(x + dx, y + dy)) gray[(y + dy) * w + x + dx]! += error
    const edge = !(inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1))
    const source = i * 4, dark = !light || edge
    for (let c = 0; c < 3; c++) px[source + c] = dark ? INK[c]! : color ? Math.round((px[source + c]! * 0.45 + PAPER[c]! * 0.55) / 12) * 12 : PAPER[c]!
    px[i * 4 + 3] = 255
  }
  g.putImageData(image, 0, 0)
}

/** Значок отдела: на Mac — чёрно-белый, в остальных скинах — обычный эмодзи */
export function Emoji({ children: emoji }: { children: string }) {
  const mac = useStore().skin === 'mac', canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const g = canvas.current?.getContext('2d', { willReadFrequently: true })
    if (!g) return
    g.clearRect(0, 0, 22, 22)
    g.font = '18px sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(emoji, 11, 12)
    oneBit(g, 22, 22)
  }, [mac, emoji])
  return mac ? <canvas class="emoji-bit" ref={canvas} width={22} height={22} aria-hidden="true" /> : <span class="emoji">{emoji}</span>
}
