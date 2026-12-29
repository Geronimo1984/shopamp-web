// Значки и пиксельные рисунки, общие для скинов
import type { CSSProperties } from 'preact'
import { useMemo } from 'preact/hooks'

const LINES = {
  plus: 'M12 4V20M4 12H20', minus: 'M4 12H20', x: 'M5 5L19 19M19 5L5 19', check: 'M4 13L10 19L20 5',
  left: 'M20 12H5M11 5L4 12L11 19', right: 'M4 12H19M13 5L20 12L13 19', undo: 'M9 4L4 9L9 14M4 9H14A5.500 5.500 0 0 1 14 20H10',
  menu: 'M3 6H21M3 12H21M3 18H21', power: 'M12 3V12M6.500 6.500A8 8 0 1 0 17.500 6.500', sort: 'M7 20V4M3 8L7 4L11 8M17 4V20M13 16L17 20L21 16',
  reload: 'M20 12A8 8 0 1 1 17 6M17 1V6H12', help: 'M8 8.500A4 4 0 1 1 12 13V15M12 19.500V20.500', cart: 'M2 4H5L8 15H18L21 7H6M9 20H9.500M17 20H17.500',
  wallet: 'M3 8H21V20H3ZM3 8L16 3.500V8M16.500 14H17',
  save: 'M12 3V15M7 10L12 15L17 10M4 20H20', load: 'M12 15V3M7 8L12 3L17 8M4 20H20',
  stack: 'M4 9H20V21H4ZM6 5.500H18M8 2H16', fork: 'M7 3V21M4 3V8A3 3 0 0 0 10 8V3M17 21V3C14 5 14 11 17 13',
}
const FILLS = {
  dots: 'M2 9.500H7V14.500H2ZM9.500 9.500H14.500V14.500H9.500ZM17 9.500H22V14.500H17Z',
  play: 'M5 3L21 12L5 21Z', prev: 'M3 4H6V20H3ZM21 4L8 12L21 20Z', next: 'M21 4H18V20H21ZM3 4L16 12L3 20Z',
  up: 'M12 6L20 18H4Z', down: 'M12 18L20 6H4Z',
  pencil: 'M3 21L4.500 15.500L15.500 4.500L19.500 8.500L8.500 19.500ZM17 3L18.500 1.500Q19.500 1 20.500 2L22 3.500Q23 4.500 22.500 5.500L21 7Z',
  trash: 'M9 2H15V4H21V7H3V4H9ZM5 8.500H19L18 22H6Z', grid: 'M3 3H10.500V10.500H3ZM13.500 3H21V10.500H13.500ZM3 13.500H10.500V21H3ZM13.500 13.500H21V21H13.500Z',
  palette: 'M12 2A10 10 0 0 0 12 22C14 22 14.500 20.500 13.500 19C12.500 17 14 16 16 16H18.500Q22 16 22 12A10 10 0 0 0 12 2ZM6 9.500A1.700 1.700 0 1 1 9.400 9.500A1.700 1.700 0 1 1 6 9.500ZM11 6.500A1.700 1.700 0 1 1 14.400 6.500A1.700 1.700 0 1 1 11 6.500ZM15.500 10A1.700 1.700 0 1 1 18.900 10A1.700 1.700 0 1 1 15.500 10Z',
  gear: 'M10 1.500H14L14.700 4.700L17 5.700L19.800 4L22 7L20 9.500V14.500L22 17L19.800 20L17 18.300L14.700 19.300L14 22.500H10L9.300 19.300L7 18.300L4.200 20L2 17L4 14.500V9.500L2 7L4.200 4L7 5.700L9.300 4.700ZM8.500 12A3.500 3.500 0 1 0 15.500 12A3.500 3.500 0 1 0 8.500 12Z',
  speaker: 'M2 9H7L12 4V20L7 15H2ZM14 8.500Q17.500 12 14 15.500V13.500Q15.500 12 14 10.500ZM16 5.500Q22 12 16 18.500V16.500Q19.500 12 16 7.500Z',
  sparkle: 'M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0Z', note: 'M8 3L21 1V17A3.500 3 0 1 1 18 14V6L11 7V20A3.500 3 0 1 1 8 17Z',
}
export type IconName = keyof typeof LINES | keyof typeof FILLS
export function Icon({ name, size = 16, weight = 3.4 }: { name: IconName; size?: number; weight?: number }) {
  const line = LINES[name as keyof typeof LINES]
  return (
    <svg class="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      {line ? <path d={line} fill="none" stroke="currentColor" stroke-width={weight} stroke-linecap="round" stroke-linejoin="round" />
        : <path d={FILLS[name as keyof typeof FILLS]} fill="currentColor" fill-rule="evenodd" />}
    </svg>
  )
}

/** Рисунок из строк: символ — цвет палитры, остальное прозрачно */
export function Bitmap({ rows, palette, width, height, style, class: cls = '' }:
  { rows: string[]; palette: Record<string, string>; width: number; height: number; style?: CSSProperties; class?: string }) {
  const w = Math.max(...rows.map(r => r.length))
  const paths = useMemo(() => {
    const out: Record<string, string> = {}
    rows.forEach((row, y) => {
      for (const run of row.matchAll(/(.)\1*/g)) out[run[1]!] = `${out[run[1]!] ?? ''}M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`
    })
    return out
  }, [rows])
  return (
    <svg class={`bitmap ${cls}`} viewBox={`0 0 ${w} ${rows.length}`} width={width} height={height} style={style} shape-rendering="crispEdges" aria-hidden="true">
      {Object.entries(paths).map(([c, d]) => palette[c] && <path key={c} d={d} fill={palette[c]} />)}
    </svg>
  )
}

/** Ромб-кристалл из The Sims. mood 0…1: красный → жёлтый → зелёный */
export function Plumbob({ mood = 1, width, height, still }: { mood?: number; width: number; height: number; still?: boolean }) {
  const color = mood < 0.34 ? '#E8402A' : mood < 0.75 ? '#F2C53A' : '#3FD23C'
  return (
    <span class={`plumbob ${still ? 'still' : ''}`} style={{ width: `${width}px`, height: `${height}px`, '--glow': color } as CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 26 42" preserveAspectRatio="none">
        <path d="M13 0L26 17.600L13 42L0 17.600Z" fill={color} />
        <path d="M13 0L0 17.600H16Z" fill="#fff" opacity=".45" /><path d="M13 0L16 17.600H26Z" fill="#fff" opacity=".05" />
        <path d="M13 42L0 17.600H16Z" opacity=".1" /><path d="M13 42L16 17.600H26Z" opacity=".35" />
        <path d="M13 0L26 17.600L13 42L0 17.600Z" fill="none" stroke="#000" stroke-opacity=".35" vector-effect="non-scaling-stroke" />
      </svg>
    </span>
  )
}

/** Флажок «окон» Windows XP */
export const XPFlag = ({ size }: { size: number }) => (
  <svg class="xp-flag" viewBox="0 0 24 22" width={size} height={size * 0.917} aria-hidden="true">
    <g transform="rotate(-6 12 11) skewY(-4)">
      <rect x="1.500" y="1.500" width="9.800" height="9" rx="1.500" fill="#F25022" /><rect x="12.700" y="1.500" width="9.800" height="9" rx="1.500" fill="#7FBA00" />
      <rect x="1.500" y="12" width="9.800" height="9" rx="1.500" fill="#00A4EF" /><rect x="12.700" y="12" width="9.800" height="9" rx="1.500" fill="#FFB900" />
    </g>
  </svg>
)
