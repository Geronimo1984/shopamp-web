import { createContext } from 'preact'
import { useContext, useEffect, useLayoutEffect, useReducer } from 'preact/hooks'
import type { ShopStore } from './store'
import { AeroSkin } from './skins/aero'
import { skinById } from './skins/list'
import { MacSkin } from './skins/mac'
import { PixelSkin } from './skins/pixel'
import { SimsSkin } from './skins/sims'
import { WinampSkin } from './winamp/skin'
import { Assistant } from './ui/assistant'
import { BudgetWindow, PricePromptBar } from './ui/budget'
import { CardsWindow, IconPicker } from './ui/cards'
import { DishEditor, DishesWindow } from './ui/dishes'
import { DragGhost } from './ui/drag'
import { ItemDialog } from './ui/item-dialog'
import { SkinBrowser } from './ui/skin-browser'
import { HelpWindow, MenuWindow, Toast } from './ui/windows'

const VIEWS = { winamp: WinampSkin, aero: AeroSkin, mac: MacSkin, sims: SimsSkin, pixel: PixelSkin }

export const StoreContext = createContext<ShopStore>(null as never)
export const useStore = () => useContext(StoreContext)

export function App({ store }: { store: ShopStore }) {
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  useEffect(() => store.subscribe(() => redraw(undefined as never)), [store])
  const { ui, skin } = store, Skin = VIEWS[skin]
  useLayoutEffect(() => {
    document.documentElement.dataset.skin = skin
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', skinById(skin).bar)
  }, [skin])
  return (
    <StoreContext.Provider value={store}>
      <div class="app">
        <Skin key={skin} />
        {ui.isAdding || ui.editingID ? <ItemDialog key={ui.editingID ?? 'new'} /> : ui.isChoosingSkin && <SkinBrowser />}
        <Assistant />
        {/* порядок = слои: окна, открытые из других окон, лежат выше */}
        {ui.showHelp && <HelpWindow />}
        {ui.isEditingMemory && <CardsWindow />}
        {ui.isViewingDishes && <DishesWindow />}
        {ui.editingDish && <DishEditor key={ui.editingDish.id} dish={ui.editingDish} />}
        {ui.isEditingBudget && <BudgetWindow />}
        {ui.iconPickerName && <IconPicker name={ui.iconPickerName} />}
        {ui.menu && <MenuWindow menu={ui.menu} />}
        <DragGhost />
        <div class="bottom-stack">
          {ui.toast && <Toast text={ui.toast} />}
          {ui.pricePrompt && <PricePromptBar key={ui.pricePrompt.id} prompt={ui.pricePrompt} />}
        </div>
      </div>
    </StoreContext.Provider>
  )
}
