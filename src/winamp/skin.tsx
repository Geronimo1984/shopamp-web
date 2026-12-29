// Скин Winamp: узкий плеер сверху, эквалайзер («купить снова») по требованию и плейлист — сам список. Вид — по картинкам Midjourney
import { useState } from 'preact/hooks'
import { useStore } from '../app'
import { dueRatio, interval, rub, total } from '../logic'
import type { ItemMemory, ShopItem } from '../logic'
import { backupActions } from '../ui/backup'
import { useItemRow } from '../ui/item-row'
import { Icon } from '../ui/icons'
import type { IconName } from '../ui/icons'
import { SectionHeader } from '../ui/section'
import { FoodIcon } from '../ui/windows'
import { Kitty } from './kitty'
import { at, Glyph, haptic, LCDDigits, Led, Marquee, Scaled, SkinButton, TitleBar, Visualizer } from './parts'
import { WinampShopping } from './shopping'

export const WinampSkin = () => useStore().ui.isShopping ? <WinampShopping /> : <Player />

function Player() {
  const store = useStore(), { state } = store
  return (
    <main class="winamp">
      <Scaled height={372}><MainWindow /></Scaled>
      {state.showEqualizer && <Scaled height={430}><EqualizerWindow /></Scaled>}
      <PlaylistWindow />
    </main>
  )
}

function MainWindow() {
  const store = useStore(), { ui, verdict } = store, playing = store.leftCount > 0
  const progress = store.totalCount ? store.boughtCount / store.totalCount : 0
  return (
    <section class="window-body fill">
      <div style={at(0, 0, 1200, 58)}><TitleBar title="WINAMP" height={58} icon buttons={['help', 'minimize', 'shade', 'close']} /></div>

      <div class="lcd" style={at(45, 78, 412, 192)} data-anchor="lcd">
        <div class="clutter" style={at(8, 14, 26, 168)}>{[...'OAIDV'].map(c => <b key={c} class={c === 'D' ? 'lit' : ''}>{c}</b>)}</div>
        <i style={{ ...at(49, 28, 14, 14), background: playing ? '#22EE22' : '#135F17' }} />
        <i style={{ ...at(49, 48, 14, 10), background: playing ? '#5A1410' : '#D8301E' }} />
        <Glyph kind={store.totalCount === 0 ? 'stop' : playing ? 'play' : 'pause'} class="lcd-glyph" style={at(76, 24, 32, 42)} />
        <button type="button" class="press" style={at(132, 16, 268, 66)} onClick={() => { haptic(); store.show({ showRemaining: !ui.showRemaining }) }}
          aria-label={`Куплено ${store.boughtCount} из ${store.totalCount}, осталось ${store.leftCount}`}>
          <LCDDigits minus={ui.showRemaining} left={ui.showRemaining ? store.leftCount : store.boughtCount} right={store.totalCount} />
        </button>
        <Visualizer playing={playing} />
      </div>

      <div class="lcd marquee-box" style={at(475, 78, 410, 88)}><Marquee text={store.marqueeText} maxChars={14} size={45} /></div>
      <button type="button" class="press lcd wa-money" style={at(475, 182, 410, 170)} data-anchor="money" aria-label="Бюджет похода"
        onClick={() => { haptic(); store.show({ isEditingBudget: true }) }}>
        <b>{store.hasPrices ? total(store.cartTotal) : 'БЮДЖЕТ'}</b>
        <span>{store.hasPrices ? `из ${total(store.listTotal)}` : 'задать сумму'}</span>
        {store.budgetTag && <span class={verdict.kind === 'over' ? 'over' : ''}>{store.budgetTag}</span>}
      </button>
      <div class="seek" style={at(45, 296, 412, 52)} aria-hidden="true">
        <i class="bevel gold" style={{ left: `calc((100% - 122px) * ${progress})` }} />
      </div>
      <Kitty style={at(904, 84, 260, 264)} />
    </section>
  )
}

// MARK: Эквалайзер: ползунок = регулярный товар, чем выше — тем скорее закончится

const level = (m?: ItemMemory) => Math.min(Math.max(((m && dueRatio(m)) ?? 0) / 1.2, 0), 1)

function EqualizerWindow() {
  const store = useStore(), { state } = store
  const regulars = store.regulars
  const points = Array.from({ length: 10 }, (_, i) => `${10 + (i * 372) / 9},${70 - level(regulars[i]) * 64}`).join(' ')
  return (
    <section class="window-body fill">
      <div style={at(0, 0, 1200, 42)}><TitleBar title="WINAMP EQUALIZER" height={42} buttons={['shade', 'close']} onClose={() => store.toggle('showEqualizer')} /></div>
      <SkinButton style={at(30, 56, 150, 84)} label="Подсказки «Купить снова»" onClick={() => store.toggle('autoSuggest')}>
        <Led small on={state.autoSuggest} /><b class="skin-text" style={{ fontSize: '36px' }}>ON</b></SkinButton>
      <SkinButton style={at(190, 56, 190, 84)} label="Добавлять в список автоматически" onClick={() => store.toggle('autoAdd')}>
        <Led small on={state.autoAdd} /><b class="skin-text" style={{ fontSize: '36px' }}>AUTO</b></SkinButton>
      <div class="lcd eq-graph" style={at(395, 56, 400, 84)}>
        {regulars.length === 0 ? <b>КУПИТЕ ТОВАР 2 РАЗА</b> : (
          <svg viewBox="0 0 392 76" aria-hidden="true">
            <defs><linearGradient id="eq" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="76">
              <stop offset="0" stop-color="#EF3B1E" /><stop offset=".5" stop-color="#F0C42A" /><stop offset="1" stop-color="#22EE22" /></linearGradient></defs>
            <path d="M0 38H392" stroke="#2A3158" stroke-width="2" stroke-dasharray="3 5" />
            <polyline points={points} fill="none" stroke="url(#eq)" stroke-width="3" />
          </svg>
        )}
      </div>
      <SkinButton style={at(810, 56, 360, 84)} anchor="presets" label="Настроить сроки в карточках" onClick={() => store.show({ isEditingMemory: true })}>
        <b class="skin-text" style={{ fontSize: '36px' }}>PRESETS</b></SkinButton>

      <div style={at(44, 158, 56, 196)}><EQSlider value={0.5 / 1.2} active={false} /></div>
      <b class="eq-label" style={{ ...at(10, 362, 124, 40), fontSize: '26px' }}>PREAMP</b>
      <div class="eq-scale" style={at(118, 154, 90, 204)}><b>ПОРА</b><b>НОРМ</b><b>РАНО</b></div>
      {Array.from({ length: 10 }, (_, i) => {
        const m = regulars[i], x = 228 + i * 94
        return (
          <div key={i}>
            {m ? <button type="button" class="press" style={at(x, 158, 56, 196)} aria-label={`Добавить ${m.name}`} title={m.name}
              onClick={() => { haptic(); store.add(m.name) }}><EQSlider value={level(m)} active /></button>
              : <div style={at(x, 158, 56, 196)}><EQSlider value={0} active={false} /></div>}
            <b class="eq-label" style={at(x - 22, 362, 100, 40)}>{m ? m.name.toUpperCase().slice(0, 4) : '--'}</b>
          </div>
        )
      })}
    </section>
  )
}

function EQSlider({ value, active }: { value: number; active: boolean }) {
  const y = 170 * (1 - value)
  return (
    <span class={`eq-slider ${active ? 'active' : ''}`}>
      <i class="eq-track" />
      {active && <i class="eq-fill" style={{ top: `${y + 13}px` }} />}
      <i class="bevel eq-thumb" style={{ top: `${y}px` }} />
    </span>
  )
}

// MARK: Плейлист

function PlaylistWindow() {
  const store = useStore(), { state } = store
  const [open, setOpen] = useState({ cart: true, due: false })
  const all = store.displayItems, buy = all.filter(i => !i.bought), cart = all.filter(i => i.bought)
  const due = state.autoSuggest ? store.dueSuggestions : [], done = all.length > 0 && !buy.length
  const folder = (id: keyof typeof open, title: string, count: number) => (
    <button type="button" class="press wa-folder" aria-expanded={open[id]} onClick={() => { haptic(); setOpen({ ...open, [id]: !open[id] }) }}>
      <span aria-hidden="true">{open[id] ? '▼' : '►'}</span><b>{title}</b><small>{count}</small></button>
  )
  const tool = (icon: IconName, title: string, anchor: string, run: () => void) => (
    <SkinButton edge={1.5} class="wa-tool" anchor={anchor} onClick={run}><Icon name={icon} size={17} weight={3} />{title}</SkinButton>
  )
  return (
    <section class="window-body playlist">
      <div class="playlist-title"><Scaled height={48}><TitleBar title="СПИСОК ПОКУПОК" height={48} buttons={[]} /></Scaled></div>
      <div class="playlist-frame">
        <div class="playlist-scroll page-scroll">
          {!all.length && <p class="wa-empty"><b>СПИСОК ПУСТ</b>Нажмите «Добавить» и отметьте, что купить</p>}
          {done && <p class="wa-empty"><b>ВСЁ КУПЛЕНО</b>Плейлист доиграл до конца</p>}
          {buy.map((item, i) => {
            const section = store.sectionHeader(buy, i)
            return [section && <SectionHeader key={`h-${section.id}-${i}`} section={section} />, <Row key={item.id} item={item} first={item === all[0]} />]
          })}
          {cart.length > 0 && folder('cart', 'КУПЛЕНО', cart.length)}
          {open.cart && cart.map(item => <Row key={item.id} item={item} first={item === all[0]} />)}
          {due.length > 0 && <div class="wa-due" data-anchor="again">{folder('due', 'КУПИТЬ СНОВА', due.length)}
            <SkinButton edge={1.5} label="Эквалайзер «Купить снова»" onClick={() => store.toggle('showEqualizer')}><Led on={state.showEqualizer} />EQ</SkinButton></div>}
          {open.due && due.length > 0 && <>
            {due.map(m => <button type="button" key={m.name} class="press wa-row wa-again" onClick={() => { haptic(); store.add(m.name) }}>
              <b>+</b><FoodIcon name={m.name} size={32} /><span class="row-name">{m.name}</span><small>раз в {Math.round(interval(m) ?? 0)} дн</small></button>)}
            <button type="button" class="press wa-row wa-again" onClick={() => { haptic(); store.addDue() }}><b>+</b><u>Добавить всё</u></button>
          </>}
        </div>
      </div>
      <div class="bottom-bar">
        {done ? <SkinButton edge={2} class="wa-start" onClick={() => store.finishShopping()}>Закончить поход</SkinButton>
          : <SkinButton edge={2} class="wa-start" anchor="store" onClick={() => store.show({ isShopping: true, tip: undefined })}><Icon name="play" size={16} />Начать покупки</SkinButton>}
        <nav class="bar-buttons">
          {tool('plus', 'Добавить', 'add', () => store.show({ isEditingMemory: true }))}
          {tool('fork', 'Блюда', 'dishes', () => store.show({ isViewingDishes: true, openDishID: undefined }))}
          {tool('palette', 'Скин', 'skins', () => store.show({ isChoosingSkin: true }))}
          {tool('help', 'Справка', 'help', () => store.show({ showHelp: true }))}
          {tool('menu', 'Меню', 'menu', () => store.openMainMenu([
            { title: state.showEqualizer ? 'Скрыть эквалайзер' : 'Эквалайзер «Купить снова»', icon: 'speaker', run: () => store.toggle('showEqualizer') }, ...backupActions(store)]))}
        </nav>
      </div>
    </section>
  )
}

function Row({ item, first }: { item: ShopItem; first: boolean }) {
  const store = useStore(), { selected, cost, drop, main } = useItemRow(item)
  const step = (by: number, label: string) => (
    <button type="button" class="bevel" aria-label={label} disabled={item.qty + by < 1} onClick={() => { haptic(); store.setQty(item.id, item.qty + by) }}><Icon name={by > 0 ? 'plus' : 'minus'} size={13} weight={5} /></button>
  )
  return (
    <div class={`wa-row ${selected ? 'selected' : ''} ${item.bought ? 'bought' : ''}`} {...drop}>
      <button type="button" role="checkbox" aria-checked={item.bought} aria-label={`${item.name} — куплено`} class="press wa-check" data-anchor={first ? 'checkbox' : undefined}
        onClick={() => { haptic(); store.toggleBought(item.id) }}><i /></button>
      <div {...main} class="wa-main">
        <FoodIcon name={item.name} size={32} /><span class="row-name">{item.name}</span>
        <small>{!selected && <b>{item.qty} шт</b>}{cost !== undefined && <span>{rub(cost)}</span>}</small>
      </div>
      {selected && <span class="wa-step" data-anchor="qty">{step(-1, 'Меньше')}<b>{item.qty}</b>{step(1, 'Больше')}</span>}
    </div>
  )
}
