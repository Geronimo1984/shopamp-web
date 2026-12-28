import { FoodIcon } from './windows'

const COLORS = [['#FFE27A', '#F5A623'], ['#A8E6FF', '#3D9BE9'], ['#C9F59B', '#5CB82E'], ['#FFC3D8', '#E5598A'], ['#E2D1FF', '#8C67D9'], ['#FFD3A8', '#E5733B']]

/** Картинка товара, как картинка пользователя в Windows XP */
export function ProductTile({ name, size, dimmed }: { name: string; size: number; dimmed?: boolean }) {
  const sum = Array.from(name.toLowerCase()).reduce((n, c) => n + c.codePointAt(0)!, 0)
  return (
    <span class={`product-tile ${dimmed ? 'dimmed' : ''}`} style={{ width: `${size}px`, height: `${size}px`, borderRadius: `${size * 0.14}px`,
      borderWidth: `${Math.max(size * 0.05, 1)}px`, backgroundImage: `linear-gradient(135deg, ${COLORS[sum % COLORS.length]!.join()})` }}><FoodIcon name={name} size={Math.round(size * 0.74)} /></span>
  )
}
