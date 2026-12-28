import { useStore } from '../app'
import { Dialog } from '../ui/windows'
import { SkinButton } from './parts'

const SKINS = [
  ['winamp', 'Winamp', 'классический плеер 2000-х', '⚡'],
  ['aero', 'Frutiger Aero', 'небо, пузыри и Windows XP', '🫧'],
  ['mac', 'Macintosh', '1-битная классика 90-х', '🙂'],
  ['sims', 'Симс', 'сайт The Sims 2 и пламбоб', '💚'],
  ['pixel', 'Pixel Moon', 'пастельный пиксель и лунная магия', '🌙'],
] as const

export function SkinBrowser() {
  const store = useStore(), close = () => store.show({ isChoosingSkin: false })
  return (
    <Dialog title="SKIN BROWSER" onClose={close} plain>
      <b class="caption">ВЫБЕРИТЕ СКИН</b>
      <div class="black-list">
        {SKINS.map(([id, title, subtitle, icon], i) => (
          <button type="button" key={id} class={`press skin-row ${id === 'winamp' ? 'current' : 'soon'}`}
            onClick={() => (id === 'winamp' ? close() : store.notify(`${title} в веб-версии пока нет — скоро`))}>
            <span class="skin-badge">{icon}</span>
            <span><span>{i + 1}. {title}</span><small>{subtitle}</small></span>
            <span>{id === 'winamp' ? '✓' : <small>скоро</small>}</span>
          </button>
        ))}
      </div>
      <div class="dialog-buttons"><SkinButton edge={1.5} onClick={close}>CLOSE</SkinButton></div>
    </Dialog>
  )
}
