import { PALETTES } from '../art'

export const PX = {
  ink: '#433A9E', navy: '#262463', pink: '#EC6AA8', pinkSoft: '#F3A6CB', pinkLight: '#FFD6EB', blush: '#FBEDF6',
  lavender: '#9EA3F2', wall: '#CDBFF6', mortar: '#E4DAFF', sky: '#BFD6FF', gold: '#FFD978',
}
export const PX_PALETTE: Record<string, string> = {
  K: PX.ink, N: PX.navy, P: PX.pink, L: PX.pinkLight, Y: PX.gold, W: '#fff', B: PX.sky, V: PX.lavender, R: '#E8323C',
}
export const { kirbyPalette, planetPalette, craneStarPalette, warpStarPalette } = PALETTES as Record<string, Record<string, string>> as
  Record<'kirbyPalette' | 'planetPalette' | 'craneStarPalette' | 'warpStarPalette', Record<string, string>>
