// Скин Winamp: плеер, эквалайзер («купить снова») и плейлист (сам список)
import { useEffect, useRef, useState } from 'preact/hooks'
import { useStore } from '../app'
import { dueRatio, interval, key, rub, total } from '../logic'
import type { ItemMemory, ShopItem } from '../logic'
import type { ListSection } from '../store'
import { backupActions } from '../ui/backup'
import { useRowGestures } from '../ui/drag'
import { ItemDialog } from './item-dialog'
import { Kitty } from './kitty'
import { at, Glyph, haptic, HSlider, LCDDigits, Led, Marquee, RepeatGlyph, Scaled, SkinButton, TitleBar, Visualizer } from './parts'
import type { GlyphKind } from './parts'
import { SkinBrowser } from './skin-browser'

export function WinampSkin() {
  const store = useStore(), { state, ui } = store
  return (
    <main class="winamp">
      <Scaled height={840}><MainWindow /></Scaled>
      {state.showEqualizer && <Scaled height={430}><EqualizerWindow /></Scaled>}
      {state.showPlaylist && <PlaylistWindow />}
      {ui.isAdding || ui.editingID ? <ItemDialog key={ui.editingID ?? 'new'} /> : ui.isChoosingSkin && <SkinBrowser />}
    </main>
  )
}

function MainWindow() {
  const store = useStore(), { state, ui } = store
  const [balance, setBalance] = useState(0.5)
  const playing = store.leftCount > 0, selected = store.selectedItem
  const transport: [GlyphKind, string, () => void][] = [
    ['prev', 'Предыдущий товар', () => store.moveSelection(-1)],
    ['play', 'Куплено', () => {
      if (selected) store.notify(`▶ Куплено: ${selected.name}`)
      store.setBought(selected?.id, true)
      store.moveSelection(1)
    }],
    ['pause', 'Снять отметку «куплено»', () => {
      if (selected) store.notify(`❚❚ Снята отметка: ${selected.name}`)
      store.setBought(selected?.id, false)
    }],
    ['stop', 'Закончить покупки', () => store.finishShopping()],
    ['next', 'Следующий товар', () => store.moveSelection(1)],
    ['eject', 'Добавить из карточек', () => store.show({ isEditingMemory: true })],
  ]
  const progress = store.totalCount ? store.boughtCount / store.totalCount : 0
  return (
    <section class="window-body fill">
      <div style={at(0, 0, 1200, 58)}><TitleBar title="WINAMP" height={58} icon buttons={['help', 'minimize', 'shade', 'close']} /></div>

      <div class="lcd" style={at(45, 92, 412, 192)} data-anchor="lcd">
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

      <div class="lcd marquee-box" style={at(470, 96, 695, 72)}><Marquee text={store.marqueeText} maxChars={24} size={44} /></div>

      <div class="lcd lcd-number" style={at(470, 182, 96, 62)}>{Math.min(store.leftCount, 999)}</div>
      <b class="skin-label" style={at(578, 182, 90, 62)}>шт.</b>
      <div class="lcd lcd-number" style={at(680, 182, 80, 62)}>{Math.min(store.dueSuggestions.length, 999)}</div>
      <b class="skin-label" style={at(770, 182, 150, 62)}>снова</b>
      <button type="button" class="press skin-label mode" style={at(925, 182, 240, 62)} aria-pressed={state.autoSuggest}
        aria-label="Подсказки «Купить снова»" onClick={() => { haptic(); store.toggle('autoSuggest') }}>
        <b class={state.autoSuggest ? '' : 'lit'}>ручн</b><b class={state.autoSuggest ? 'lit glow' : ''}>авто</b>
      </button>

      <HSlider value={((selected?.qty ?? 1) - 1) / 9} thumb={90} track={['#F57B45', '#E24A1E', '#A8300F']}
        style={at(470, 266, 470, 64)} anchor="qty" label="Количество выбранного товара" valueText={`${selected?.qty ?? 1} шт`}
        onChange={v => store.setQty(selected?.id, 1 + Math.round(v * 9))}
        onStep={s => store.setQty(selected?.id, (selected?.qty ?? 1) + s)} />
      <HSlider value={balance} track={['#5BE05B', '#2EA82E', '#167016']} style={at(955, 266, 200, 64)} label="Баланс (просто игрушка)"
        onChange={setBalance} onEnd={() => setBalance(0.5)} />

      <div class="seek" style={at(45, 350, 1110, 46)}>
        <i class="bevel gold" style={{ left: `calc((100% - 122px) * ${progress})` }} />
      </div>

      {transport.map(([kind, label, run], i) => (
        <SkinButton key={kind} edge={4} label={label} anchor={kind} style={at(36 + i * 188, 410, 180, 130)} onClick={run}>
          <Glyph kind={kind} class="skin-glyph" />
        </SkinButton>
      ))}

      <SkinButton style={at(36, 556, 250, 124)} anchor="shuffle" label="Купленное — в конец списка" onClick={() => {
        store.toggle('sortBought')
        store.notify(state.sortBought ? 'SHUFFLE: купленное — в конец списка' : 'SHUFFLE выкл: порядок как добавляли')
      }}><Led on={state.sortBought} /><b class="skin-text" style={{ fontSize: '42px' }}>SHUFFLE</b></SkinButton>
      <SkinButton style={at(296, 556, 190, 124)} anchor="again" label="Добавить всё, что пора купить снова" onClick={() => store.addDue()}>
        <Led on={store.dueSuggestions.length > 0} /><RepeatGlyph /></SkinButton>
      <SkinButton style={at(496, 556, 190, 124)} anchor="eq" label="Эквалайзер «Купить снова»" onClick={() => store.toggle('showEqualizer')}>
        <Led on={state.showEqualizer} /><b class="skin-text" style={{ fontSize: '46px' }}>EQ</b></SkinButton>
      <SkinButton style={at(696, 556, 190, 124)} anchor="pl" label="Показать список" onClick={() => store.toggle('showPlaylist')}>
        <Led on={state.showPlaylist} /><b class="skin-text" style={{ fontSize: '46px' }}>PL</b></SkinButton>

      <div class="lcd marquee-box" style={at(36, 700, 850, 104)}>
        <Marquee text="НАЖМИ НА KITTY — ОНА ПОДСКАЖЕТ, ЧТО ДЕЛАЕТ КАЖДАЯ КНОПКА ***" maxChars={26} size={38} />
      </div>
      <Kitty />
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
  const store = useStore(), { state, ui } = store
  const items = store.displayItems, due = state.autoSuggest ? store.dueSuggestions : []
  const scroller = useRef<HTMLDivElement>(null)
  const index = Math.max(items.findIndex(i => i.id === ui.selectedID), 0)

  // выбранный товар всегда виден
  useEffect(() => {
    const box = scroller.current, row = box?.querySelector<HTMLElement>('.row.selected')
    if (!box || !row) return
    const top = row.offsetTop, bottom = top + row.offsetHeight
    if (top < box.scrollTop) box.scrollTo({ top: Math.max(top - 30, 0), behavior: 'smooth' })
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTo({ top: bottom - box.clientHeight, behavior: 'smooth' })
  }, [ui.selectedID, state.sortBought, state.groupByDish, state.groupByCategory])

  return (
    <section class="window-body playlist">
      <div class="playlist-title"><Scaled height={42}><TitleBar title="WINAMP PLAYLIST" height={42} buttons={['shade', 'close']} onClose={() => store.toggle('showPlaylist')} /></Scaled></div>
      <div class="playlist-frame">
        <div class="playlist-scroll" ref={scroller}>
          {items.map((item, i) => {
            const section = store.sectionHeader(items, i)
            return [section && <SectionHeader key={`h-${section.id}-${i}`} section={section} />, <Row key={item.id} item={item} number={i + 1} />]
          })}
          {items.length === 0 && <p class="row bought">Список пуст — нажмите ADD</p>}
          {due.length > 0 && <p class="due-title">—— КУПИТЬ СНОВА ——</p>}
          {due.map(m => (
            <button type="button" key={m.name} class="press row due" onClick={() => { haptic(); store.add(m.name) }}>
              <span class="row-name">+ {m.name}</span><small>раз в {Math.round(interval(m) ?? 0)} дн</small>
            </button>
          ))}
        </div>
        <div class="playlist-bar" aria-hidden="true"><i class="bevel gold" style={{ top: `calc(4px + (100% - 22px) * ${items.length > 1 ? index / (items.length - 1) : 0})` }} /></div>
      </div>
      <div class="bottom-bar">
        <div class="status">
          <span>{store.boughtCount}/{store.totalCount} КУПЛЕНО</span>
          <button type="button" class={store.verdict.kind === 'over' ? 'over' : ''} onClick={() => store.show({ isEditingBudget: true })}>
            {store.hasPrices ? `КОРЗИНА ${Math.round(store.cartTotal)}/${total(store.listTotal)}` : `ОСТАЛОСЬ ${store.leftCount}`}{store.budgetTag}
          </button>
        </div>
        <div class="bar-buttons">
          <SkinButton edge={1.5} anchor="add" label="Добавить из карточек" onClick={() => store.show({ isEditingMemory: true })}>ADD</SkinButton>
          <SkinButton edge={1.5} anchor="rem" label="Убрать выбранный товар" onClick={() => store.remove(ui.selectedID)}>REM</SkinButton>
          <SkinButton edge={1.5} anchor="edit" label="Изменить выбранный товар" onClick={() => store.edit(ui.selectedID)}>EDIT</SkinButton>
          <SkinButton edge={1.5} anchor="misc" label="Меню" onClick={() => store.openMainMenu(backupActions(store))}>MISC</SkinButton>
          <SkinButton edge={1.5} anchor="help" label="Справка" onClick={() => store.show({ showHelp: true })}>?</SkinButton>
        </div>
      </div>
    </section>
  )
}

function Row({ item, number }: { item: ShopItem; number: number }) {
  const store = useStore(), selected = item.id === store.ui.selectedID, cost = store.cost(item)
  const gestures = useRowGestures(item.name, 'list', {
    tap: () => { if (!selected) store.tapItem(item.id) },
    tapAgain: () => { if (selected) store.edit(item.id) },
    doubleTap: () => { store.show({ selectedID: item.id }); store.toggleBought(item.id) },
    hold: () => store.openItemMenu(item.id),
  })
  return (
    <div {...gestures} class={`row ${selected ? 'selected' : ''} ${item.bought ? 'bought' : ''}`} role="button" tabIndex={0}
      aria-label={`${item.name}, ${store.qtyText(item)}${item.bought ? ', куплено' : ''}`} data-drop={key(item.name)} data-scope="list"
      onKeyDown={e => {
        if (e.key === 'Enter') store.edit(item.id)
        if (e.key === ' ') { e.preventDefault(); store.show({ selectedID: item.id }); store.toggleBought(item.id) }
      }}>
      <span class="row-name">{number}. {item.name}</span>
      <small>{item.bought ? `✓${cost === undefined ? '' : ` ${rub(cost)}`}` : store.qtyText(item)}</small>
    </div>
  )
}

function SectionHeader({ section }: { section: ListSection }) {
  const store = useStore(), id = section.dishID
  const content = <><span class="emoji">{section.emoji}</span><b>{section.title.toUpperCase()}</b><i /></>
  if (!id) return <h2 class="section">{content}</h2>
  const note = store.state.dishes.find(d => d.id === id)?.note
  return (
    <button type="button" class="section" data-drop={`dish:${id}`} data-scope="list"
      onClick={() => { haptic(); store.show({ isViewingDishes: true, openDishID: id }) }}>{content}<b>{note ? '📖 ›' : '›'}</b></button>
  )
}
