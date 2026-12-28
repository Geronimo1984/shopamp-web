import type { SkinID } from '../data'

/** name — как скин назван в справке, bar — цвет строки браузера */
export const SKINS: { id: SkinID; title: string; subtitle: string; name: string; bar: string }[] = [
  { id: 'winamp', title: 'Winamp', subtitle: 'классический плеер 2000-х', name: 'Winamp', bar: '#0D0F2C' },
  { id: 'aero', title: 'Frutiger Aero', subtitle: 'небо, пузыри и Windows XP', name: 'Frutiger Aero', bar: '#00309C' },
  { id: 'mac', title: 'Macintosh', subtitle: '1-битная классика 90-х', name: 'Macintosh', bar: '#E6E1CA' },
  { id: 'sims', title: 'Симс', subtitle: 'сайт The Sims 2 и пламбоб', name: 'Симс', bar: '#003062' },
  { id: 'pixel', title: 'Pixel Moon', subtitle: 'пастельный пиксель и лунная магия', name: 'Pixel Moon', bar: '#FBEDF6' },
]
export const skinById = (id: string) => SKINS.find(s => s.id === id) ?? SKINS[0]!
