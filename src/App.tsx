import {useEffect, useMemo, useState} from 'react';
import {AssignMealModal} from './components/AssignMealModal';
import {GroceryListView} from './components/GroceryListView';
import {RecipeDetailModal} from './components/RecipeDetailModal';
import {RecipeFormModal} from './components/RecipeFormModal';
import {RecipeLibraryView} from './components/RecipeLibraryView';
import {TopBar} from './components/TopBar';
import {WeeklyCalendarView} from './components/WeeklyCalendarView';
import type {
  ActiveTab,
  GroceryCategory,
  GroceryEntry,
  MealType,
  PlannerState,
  Recipe,
} from './types/mealPlanner';
import {
  addDaysIso,
  compileGroceryList,
  formatWeekLabel,
  getMondayIso,
  getWeekDates,
} from './utils/mealPlanner';
import {loadPlannerState, savePlannerState} from './utils/storage';

export default function App() {
  const [state, setState] = useState<PlannerState>(() => loadPlannerState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('planner');
  const [weekStartIso, setWeekStartIso] = useState<string>(() => getMondayIso());
  const [groceryScope, setGroceryScope] = useState<'week' | 'all'>('week');

  // Modals
  const [recipeFormOpen, setRecipeFormOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [detailState, setDetailState] = useState<{
    recipeId: string;
    initialServings?: number;
    plannedMealId?: string;
  } | null>(null);
  const [assignModalState, setAssignModalState] = useState<{
    open: boolean;
    recipeId?: string;
    date?: string;
    mealType?: MealType;
  }>({open: false});

  useEffect(() => {
    savePlannerState(state);
  }, [state]);

  useEffect(() => {
    window.scrollTo({top: 0, behavior: 'auto'});
  }, [activeTab]);

  const weekDates = useMemo(() => getWeekDates(weekStartIso), [weekStartIso]);
  const weekLabel = useMemo(() => formatWeekLabel(weekStartIso), [weekStartIso]);
  const weekIsoSet = useMemo(() => new Set(weekDates.map((d) => d.iso)), [weekDates]);

  const scopedPlannedMeals = useMemo(() => {
    if (groceryScope === 'all') return state.plannedMeals;
    return state.plannedMeals.filter((m) => weekIsoSet.has(m.date));
  }, [state.plannedMeals, groceryScope, weekIsoSet]);

  const weekGroceryEntries = useMemo(() => {
    const mealsForWeek = state.plannedMeals.filter((m) => weekIsoSet.has(m.date));
    return compileGroceryList(
      state.recipes,
      mealsForWeek,
      state.customGroceryItems,
      state.checkedGroceryKeys,
    );
  }, [state.recipes, state.plannedMeals, state.customGroceryItems, state.checkedGroceryKeys, weekIsoSet]);

  const groceryEntries = useMemo(() => {
    if (groceryScope === 'week') return weekGroceryEntries;
    return compileGroceryList(
      state.recipes,
      scopedPlannedMeals,
      state.customGroceryItems,
      state.checkedGroceryKeys,
    );
  }, [
    groceryScope,
    weekGroceryEntries,
    state.recipes,
    scopedPlannedMeals,
    state.customGroceryItems,
    state.checkedGroceryKeys,
  ]);

  const remainingGroceryCount = useMemo(
    () => weekGroceryEntries.filter((e) => !e.checked).length,
    [weekGroceryEntries],
  );

  const detailRecipe = useMemo(
    () =>
      detailState
        ? state.recipes.find((r) => r.id === detailState.recipeId) ?? null
        : null,
    [detailState, state.recipes],
  );

  // Handlers
  const handleSaveRecipe = (recipe: Recipe) => {
    setState((prev) => {
      const exists = prev.recipes.some((r) => r.id === recipe.id);
      return {
        ...prev,
        recipes: exists
          ? prev.recipes.map((r) => (r.id === recipe.id ? recipe : r))
          : [recipe, ...prev.recipes],
      };
    });
  };

  const handleDeleteRecipe = (recipeId: string) => {
    setState((prev) => ({
      ...prev,
      recipes: prev.recipes.filter((r) => r.id !== recipeId),
      plannedMeals: prev.plannedMeals.filter((m) => m.recipeId !== recipeId),
    }));
    if (detailState?.recipeId === recipeId) {
      setDetailState(null);
    }
  };

  const handleToggleFavorite = (recipeId: string) => {
    setState((prev) => ({
      ...prev,
      recipes: prev.recipes.map((r) =>
        r.id === recipeId ? {...r, isFavorite: !r.isFavorite} : r,
      ),
    }));
  };

  const handleAddMeal = (
    date: string,
    mealType: MealType,
    recipeId: string,
    servings: number,
  ) => {
    const newId = `pm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setState((prev) => ({
      ...prev,
      plannedMeals: [
        ...prev.plannedMeals,
        {id: newId, date, mealType, recipeId, servings: Math.max(1, servings)},
      ],
    }));
  };

  const handleMoveMeal = (
    plannedMealId: string,
    targetDate: string,
    targetMealType: MealType,
  ) => {
    setState((prev) => ({
      ...prev,
      plannedMeals: prev.plannedMeals.map((m) =>
        m.id === plannedMealId
          ? {...m, date: targetDate, mealType: targetMealType}
          : m,
      ),
    }));
  };

  const handleUpdateMealServings = (plannedMealId: string, servings: number) => {
    const clamped = Math.max(1, Math.min(48, Math.round(servings)));
    setState((prev) => ({
      ...prev,
      plannedMeals: prev.plannedMeals.map((m) =>
        m.id === plannedMealId ? {...m, servings: clamped} : m,
      ),
    }));
  };

  const handleRemoveMeal = (plannedMealId: string) => {
    setState((prev) => ({
      ...prev,
      plannedMeals: prev.plannedMeals.filter((m) => m.id !== plannedMealId),
    }));
  };

  const handleClearWeek = () => {
    setState((prev) => ({
      ...prev,
      plannedMeals: prev.plannedMeals.filter((m) => !weekIsoSet.has(m.date)),
    }));
  };

  const handleToggleGroceryEntry = (entry: GroceryEntry) => {
    if (entry.isCustom && entry.customId) {
      setState((prev) => ({
        ...prev,
        customGroceryItems: prev.customGroceryItems.map((item) =>
          item.id === entry.customId ? {...item, checked: !item.checked} : item,
        ),
      }));
    } else {
      setState((prev) => {
        const exists = prev.checkedGroceryKeys.includes(entry.key);
        return {
          ...prev,
          checkedGroceryKeys: exists
            ? prev.checkedGroceryKeys.filter((k) => k !== entry.key)
            : [...prev.checkedGroceryKeys, entry.key],
        };
      });
    }
  };

  const handleAddCustomGroceryItem = (item: {
    name: string;
    amount: number;
    unit: string;
    category: GroceryCategory;
  }) => {
    const newItem = {
      id: `cg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...item,
      checked: false,
    };
    setState((prev) => ({
      ...prev,
      customGroceryItems: [...prev.customGroceryItems, newItem],
    }));
  };

  const handleDeleteCustomGroceryItem = (customId: string) => {
    setState((prev) => ({
      ...prev,
      customGroceryItems: prev.customGroceryItems.filter((i) => i.id !== customId),
    }));
  };

  const handleClearChecked = () => {
    setState((prev) => ({
      ...prev,
      checkedGroceryKeys: [],
      customGroceryItems: prev.customGroceryItems.filter((i) => !i.checked),
    }));
  };

  const openNewRecipe = () => {
    setEditingRecipe(null);
    setRecipeFormOpen(true);
  };

  const openEditRecipe = (recipe: Recipe) => {
    setDetailState(null);
    setEditingRecipe(recipe);
    setRecipeFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#18181B] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewRecipe={openNewRecipe}
        groceryRemainingCount={remainingGroceryCount}
      />

      <main className="flex-1">
        {activeTab === 'planner' && (
          <WeeklyCalendarView
            recipes={state.recipes}
            plannedMeals={state.plannedMeals}
            weekStartIso={weekStartIso}
            groceryItemCount={weekGroceryEntries.length}
            onChangeWeek={(delta) => setWeekStartIso((prev) => addDaysIso(prev, delta))}
            onJumpToThisWeek={() => setWeekStartIso(getMondayIso())}
            onAddMeal={handleAddMeal}
            onMoveMeal={handleMoveMeal}
            onUpdateServings={handleUpdateMealServings}
            onRemoveMeal={handleRemoveMeal}
            onClearWeek={handleClearWeek}
            onToggleFavorite={handleToggleFavorite}
            onOpenRecipeDetail={(recipe, initialServings, plannedMealId) =>
              setDetailState({recipeId: recipe.id, initialServings, plannedMealId})
            }
            onOpenAssignModal={(opts) => setAssignModalState({open: true, ...opts})}
            onGoToGrocery={() => setActiveTab('grocery')}
            onNewRecipe={openNewRecipe}
          />
        )}

        {activeTab === 'recipes' && (
          <RecipeLibraryView
            recipes={state.recipes}
            onToggleFavorite={handleToggleFavorite}
            onOpenDetail={(recipe) => setDetailState({recipeId: recipe.id})}
            onScheduleRecipe={(recipe) =>
              setAssignModalState({open: true, recipeId: recipe.id})
            }
            onEditRecipe={openEditRecipe}
            onDeleteRecipe={handleDeleteRecipe}
            onNewRecipe={openNewRecipe}
          />
        )}

        {activeTab === 'grocery' && (
          <GroceryListView
            entries={groceryEntries}
            weekLabel={weekLabel}
            scope={groceryScope}
            onChangeScope={setGroceryScope}
            onToggleEntry={handleToggleGroceryEntry}
            onAddCustomItem={handleAddCustomGroceryItem}
            onDeleteCustomItem={handleDeleteCustomGroceryItem}
            onClearCheckedCustomAndReset={handleClearChecked}
            onGoToPlanner={() => setActiveTab('planner')}
          />
        )}
      </main>

      <RecipeFormModal
        open={recipeFormOpen}
        editingRecipe={editingRecipe}
        onClose={() => {
          setRecipeFormOpen(false);
          setEditingRecipe(null);
        }}
        onSave={handleSaveRecipe}
      />

      <RecipeDetailModal
        recipe={detailRecipe}
        initialServings={detailState?.initialServings}
        plannedMealId={detailState?.plannedMealId}
        onClose={() => setDetailState(null)}
        onToggleFavorite={handleToggleFavorite}
        onUpdatePlannedServings={handleUpdateMealServings}
        onScheduleRecipe={(recipe) =>
          setAssignModalState({open: true, recipeId: recipe.id})
        }
        onEditRecipe={openEditRecipe}
        onDeleteRecipe={handleDeleteRecipe}
      />

      <AssignMealModal
        open={assignModalState.open}
        recipes={state.recipes}
        weekDates={weekDates}
        initialRecipeId={assignModalState.recipeId}
        initialDate={assignModalState.date}
        initialMealType={assignModalState.mealType}
        onClose={() => setAssignModalState({open: false})}
        onAssign={({recipeId, date, mealType, servings}) =>
          handleAddMeal(date, mealType, recipeId, servings)
        }
      />
    </div>
  );
}
