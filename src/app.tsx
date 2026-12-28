import { createContext } from 'preact'
import { useContext, useEffect, useReducer } from 'preact/hooks'
import type { ShopStore } from './store'
import { WinampSkin } from './winamp/skin'
import { Assistant } from './ui/assistant'
import { BudgetWindow, PricePromptBar } from './ui/budget'
import { CardsWindow, IconPicker } from './ui/cards'
import { DishEditor, DishesWindow } from './ui/dishes'
import { DragGhost } from './ui/drag'
import { HelpWindow, MenuWindow } from './ui/windows'

export const StoreContext = createContext<ShopStore>(null as never)
export const useStore = () => useContext(StoreContext)

export function App({ store }: { store: ShopStore }) {
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  useEffect(() => store.subscribe(() => redraw(undefined as never)), [store])
  const { ui } = store
  return (
    <StoreContext.Provider value={store}>
      <div class="app">
        <WinampSkin />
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
          {ui.toast && <div class="toast" role="status">{ui.toast.toUpperCase()}</div>}
          {ui.pricePrompt && <PricePromptBar key={ui.pricePrompt.id} prompt={ui.pricePrompt} />}
        </div>
      </div>
    </StoreContext.Provider>
  )
}
