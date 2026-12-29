import {Plus} from 'lucide-react';
import type {ActiveTab} from '../types/mealPlanner';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onNewRecipe: () => void;
  groceryRemainingCount: number;
}

const NAV_ITEMS: Array<{id: ActiveTab; label: string; mobileLabel: string}> = [
  {id: 'planner', label: 'Weekly Plan', mobileLabel: 'Plan'},
  {id: 'recipes', label: 'Recipes', mobileLabel: 'Recipes'},
  {id: 'grocery', label: 'Grocery List', mobileLabel: 'Groceries'},
];

export function TopBar({
  activeTab,
  onSelectTab,
  onNewRecipe,
  groceryRemainingCount,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E7E5E4]">
      <div className="max-w-[1440px] mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-8">
        <button
          type="button"
          onClick={() => onSelectTab('planner')}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1F513B] rounded-sm"
        >
          Mise
        </button>

        <nav
          aria-label="Primary"
          className="flex items-center gap-3.5 sm:gap-7 h-full"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const showCount = item.id === 'grocery' && groceryRemainingCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-full flex items-center text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1F513B] ${
                  isActive
                    ? 'text-[#18181B]'
                    : 'text-[#57534E] hover:text-[#18181B]'
                }`}
              >
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.mobileLabel}</span>
                {showCount && (
                  <span className="hidden sm:inline ml-1.5 text-xs text-[#78716C] tabular-nums">
                    ({groceryRemainingCount})
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1F513B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onNewRecipe}
          className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-[#1F513B] hover:bg-[#163B2B] active:bg-[#123124] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1F513B] focus-visible:ring-offset-2"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="hidden sm:inline">New Recipe</span>
          <span className="sm:hidden">New</span>
        </button>
      </div>
    </header>
  );
}
