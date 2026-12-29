import { useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { MAC_ICONS, PX_ART } from '../art'
import type { SkinID } from '../data'
import { SKINS } from '../skins/list'
import { PX_PALETTE } from '../skins/pixel-palette'
import { Bolt, haptic } from '../winamp/parts'
import { Bitmap, Plumbob } from './icons'
import { prepareSkin } from './ready'
import { Button, Dialog } from './windows'

/** Мини-значок скина */
function SkinBadge({ skin }: { skin: SkinID }) {
  return (
    <span class={`skin-badge badge-${skin}`}>
      {skin === 'winamp' && <Bolt />}
      {skin === 'mac' && <Bitmap rows={MAC_ICONS.smile} palette={{ '#': '#2E3036', o: '#EFEBD7' }} width={18} height={15} />}
      {skin === 'sims' && <img src="./sims/logo_puck.webp" width={32} height={32} alt="" />}
      {skin === 'pixel' && <Bitmap rows={PX_ART.moon} palette={PX_PALETTE} width={20} height={20} />}
    </span>
  )
}

const TITLES: Record<SkinID, string> = { winamp: 'SKIN BROWSER', aero: 'Выбор скина', mac: 'Менеджер скинов', sims: 'Выберите скин', pixel: 'SKIN' }

export function SkinBrowser() {
  const store = useStore(), { skin } = store, close = () => store.show({ isChoosingSkin: false })
  const [opening, setOpening] = useState<SkinID>(), latest = useRef<SkinID | undefined>(undefined)
  const open = (id: SkinID) => {
    haptic()
    latest.current = id
    setOpening(id)
    // пока грузится, могли нажать другой скин или закрыть окно
    void prepareSkin(store, id).catch(() => {}).then(() => { if (latest.current === id && store.ui.isChoosingSkin) store.setSkin(id) })
  }
  return (
    <Dialog title={TITLES[skin]} onClose={close} plain class="skin-browser">
      {skin === 'winamp' && <b class="caption">ВЫБЕРИТЕ СКИН</b>}
      {skin === 'aero' && <span class="caption">Выберите оформление:</span>}
      {skin === 'mac' && <div class="line"><span>Набор:</span><b class="mac-popup">Мои скины  ▾</b></div>}
      <div class="black-list skin-list">
        {skin === 'mac' && <div class="skin-head"><span>Вкл</span><span>Название</span><span>Версия</span></div>}
        {SKINS.map(({ id, title, subtitle }, i) => {
          const current = id === skin
          return (
            <button type="button" key={id} class={`press skin-row ${current ? 'current' : ''}`} aria-pressed={current} aria-busy={opening === id} onClick={() => open(id)}>
              {skin === 'mac' && <span class={`mac-check ${current ? 'on' : ''}`} />}
              <SkinBadge skin={id} />
              <span><span>{skin === 'winamp' && `${i + 1}. `}{title}</span><small>{subtitle}</small></span>
              <span class="skin-mark">{skin === 'mac' ? '1.0' : skin === 'pixel' ? (current ? '✓' : '+')
                : skin === 'sims' ? current && <Plumbob width={12} height={20} /> : skin === 'winamp' && current && '✓'}</span>
            </button>
          )
        })}
      </div>
      {skin === 'pixel' && <div class="skin-count"><span>СКИНОВ</span><b>{SKINS.length}</b></div>}
      {skin === 'mac' && <div class="line spread"><small>▷ Показать сведения</small><Button primary onClick={close}>Продолжить</Button></div>}
      {(skin === 'winamp' || skin === 'aero') && <div class="dialog-buttons"><Button primary onClick={close}>{skin === 'aero' ? 'Закрыть' : 'CLOSE'}</Button></div>}
    </Dialog>
  )
}
