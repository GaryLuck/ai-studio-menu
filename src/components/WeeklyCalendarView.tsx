import {useMemo, useRef, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Heart,
  Minus,
  Plus,
  Search,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react';
import type {MealType, PlannedMeal, Recipe} from '../types/mealPlanner';
import {
  MEAL_TYPES,
  MEAL_TYPE_LABELS,
  formatWeekLabel,
  getWeekDates,
  toIsoDate,
} from '../utils/mealPlanner';
import {RecipeImage} from './RecipeImage';

interface DragPayload {
  kind: 'recipe' | 'planned';
  recipeId: string;
  plannedMealId?: string;
  defaultServings: number;
}

interface WeeklyCalendarViewProps {
  recipes: Recipe[];
  plannedMeals: PlannedMeal[];
  weekStartIso: string;
  groceryItemCount: number;
  onChangeWeek: (deltaDays: number) => void;
  onJumpToThisWeek: () => void;
  onAddMeal: (date: string, mealType: MealType, recipeId: string, servings: number) => void;
  onMoveMeal: (plannedMealId: string, targetDate: string, targetMealType: MealType) => void;
  onUpdateServings: (plannedMealId: string, servings: number) => void;
  onRemoveMeal: (plannedMealId: string) => void;
  onClearWeek: () => void;
  onToggleFavorite: (recipeId: string) => void;
  onOpenRecipeDetail: (recipe: Recipe, initialServings?: number, plannedMealId?: string) => void;
  onOpenAssignModal: (opts: {
    recipeId?: string;
    date?: string;
    mealType?: MealType;
  }) => void;
  onGoToGrocery: () => void;
  onNewRecipe: () => void;
}

export function WeeklyCalendarView({
  recipes,
  plannedMeals,
  weekStartIso,
  groceryItemCount,
  onChangeWeek,
  onJumpToThisWeek,
  onAddMeal,
  onMoveMeal,
  onUpdateServings,
  onRemoveMeal,
  onClearWeek,
  onToggleFavorite,
  onOpenRecipeDetail,
  onOpenAssignModal,
  onGoToGrocery,
  onNewRecipe,
}: WeeklyCalendarViewProps) {
  const [search, setSearch] = useState('');
  const [mealFilter, setMealFilter] = useState<'all' | 'favorites' | MealType>('all');
  const [dragOverSlot, setDragOverSlot] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const activeDragRef = useRef<DragPayload | null>(null);

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const weekDates = useMemo(() => getWeekDates(weekStartIso), [weekStartIso]);
  const weekLabel = useMemo(() => formatWeekLabel(weekStartIso), [weekStartIso]);
  const recipeMap = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);

  const weekIsoSet = useMemo(() => new Set(weekDates.map((d) => d.iso)), [weekDates]);
  const mealsThisWeek = useMemo(
    () => plannedMeals.filter((m) => weekIsoSet.has(m.date)),
    [plannedMeals, weekIsoSet],
  );
  const totalServingsThisWeek = useMemo(
    () => mealsThisWeek.reduce((sum, m) => sum + m.servings, 0),
    [mealsThisWeek],
  );

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      if (mealFilter === 'favorites' && !r.isFavorite) return false;
      if (
        mealFilter !== 'all' &&
        mealFilter !== 'favorites' &&
        r.mealType !== mealFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [recipes, search, mealFilter]);

  const handleDragStartRecipe = (e: React.DragEvent, recipe: Recipe) => {
    const payload: DragPayload = {
      kind: 'recipe',
      recipeId: recipe.id,
      defaultServings: recipe.baseServings,
    };
    activeDragRef.current = payload;
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.setData('text/plain', recipe.title);
  };

  const handleDragStartPlanned = (e: React.DragEvent, meal: PlannedMeal) => {
    const payload: DragPayload = {
      kind: 'planned',
      recipeId: meal.recipeId,
      plannedMealId: meal.id,
      defaultServings: meal.servings,
    };
    activeDragRef.current = payload;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.setData('text/plain', meal.id);
  };

  const handleDragEnd = () => {
    activeDragRef.current = null;
    setDragOverSlot(null);
  };

  const handleDropOnSlot = (e: React.DragEvent, date: string, mealType: MealType) => {
    e.preventDefault();
    setDragOverSlot(null);

    let payload = activeDragRef.current;
    if (!payload) {
      try {
        const raw = e.dataTransfer.getData('application/json');
        if (raw) payload = JSON.parse(raw) as DragPayload;
      } catch {
        payload = null;
      }
    }
    activeDragRef.current = null;

    if (!payload) return;
    if (payload.kind === 'planned' && payload.plannedMealId) {
      onMoveMeal(payload.plannedMealId, date, mealType);
    } else if (payload.recipeId) {
      onAddMeal(date, mealType, payload.recipeId, payload.defaultServings || 2);
    }
  };

  const filterOptions: Array<{id: 'all' | 'favorites' | MealType; label: string}> = [
    {id: 'all', label: 'All'},
    {id: 'favorites', label: 'Favs'},
    {id: 'breakfast', label: 'Bfast'},
    {id: 'lunch', label: 'Lunch'},
    {id: 'dinner', label: 'Dinner'},
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 lg:py-6 flex flex-col lg:flex-row gap-6">
      {/* Left Draggable Recipe Library Rail */}
      <aside className="w-full lg:w-[312px] lg:shrink-0 flex flex-col bg-white border border-[#E7E5E4] rounded-xl lg:h-[calc(100vh-7rem)] lg:sticky lg:top-20 overflow-hidden">
        <div className="p-4 border-b border-[#E7E5E4] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#18181B]">Recipe Library</h2>
            <span className="text-xs text-[#78716C] tabular-nums">
              {filteredRecipes.length} saved
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search recipes or ingredients"
              aria-label="Search recipes or ingredients"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAFAF9] border border-[#E7E5E4] rounded-lg text-[#18181B] placeholder:text-[#78716C] focus:outline-none focus:bg-white focus:border-[#1F513B] focus:ring-2 focus:ring-[#1F513B]/15"
            />
          </div>

          <div className="flex items-center gap-0.5 p-1 bg-[#F5F5F4] rounded-lg">
            {filterOptions.map((opt) => {
              const active = mealFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMealFilter(opt.id)}
                  className={`flex-1 py-1.5 px-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#18181B] shadow-xs'
                      : 'text-[#57534E] hover:text-[#18181B]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-3 space-y-2 overflow-y-auto thin-scroll max-h-[290px] lg:max-h-none flex-1">
          {filteredRecipes.length === 0 ? (
            <div className="py-8 px-4 text-center space-y-3">
              <p className="text-sm text-[#57534E]">No matching recipes found.</p>
              <button
                type="button"
                onClick={onNewRecipe}
                className="text-xs font-medium text-[#1F513B] hover:underline cursor-pointer"
              >
                Create a new recipe
              </button>
            </div>
          ) : (
            filteredRecipes.map((recipe) => (
              <div
                key={recipe.id}
                draggable
                onDragStart={(e) => handleDragStartRecipe(e, recipe)}
                onDragEnd={handleDragEnd}
                data-testid={`library-recipe-${recipe.id}`}
                className="group flex items-center gap-2.5 p-2 bg-[#FAFAF9] hover:bg-white border border-[#E7E5E4] hover:border-[#A8A29E] rounded-lg transition-all cursor-grab active:cursor-grabbing"
              >
                <GripVertical
                  className="w-3.5 h-3.5 text-[#A8A29E] shrink-0 hidden lg:block"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => onOpenRecipeDetail(recipe)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <RecipeImage
                    src={recipe.imageUrl}
                    alt={recipe.title}
                    className="w-11 h-11 rounded-md shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#18181B] line-clamp-2 leading-tight">
                      {recipe.title}
                    </p>
                    <p className="text-[11px] text-[#78716C] tabular-nums mt-1 truncate">
                      {recipe.prepMinutes + recipe.cookMinutes} min · {recipe.baseServings} srv
                    </p>
                  </div>
                </button>
                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(recipe.id)}
                    aria-label={
                      recipe.isFavorite
                        ? `Remove ${recipe.title} from favorites`
                        : `Favorite ${recipe.title}`
                    }
                    className="p-1 text-[#78716C] hover:text-[#B91C1C] rounded-md transition-colors cursor-pointer"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        recipe.isFavorite ? 'fill-[#B91C1C] text-[#B91C1C]' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAssignModal({recipeId: recipe.id})}
                    aria-label={`Schedule ${recipe.title}`}
                    className="p-1 text-[#1F513B] hover:bg-[#ECF3EF] rounded-md transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden lg:block px-4 py-2.5 bg-[#FAFAF9] border-t border-[#E7E5E4] text-xs text-[#78716C]">
          Drag any recipe onto the calendar, or click + to assign.
        </div>
      </aside>

      {/* Main 7-Day Calendar Workspace */}
      <section className="flex-1 min-w-0 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#18181B]">
                {weekLabel}
              </h1>
              <div className="inline-flex items-center border border-[#E7E5E4] bg-white rounded-lg overflow-hidden ml-1">
                <button
                  type="button"
                  onClick={() => onChangeWeek(-7)}
                  aria-label="Previous week"
                  className="p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F5F4] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onJumpToThisWeek}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F5F4] border-x border-[#E7E5E4] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => onChangeWeek(7)}
                  aria-label="Next week"
                  className="p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F5F4] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-[#57534E] mt-1 tabular-nums">
              <span className="whitespace-nowrap">{mealsThisWeek.length} meals planned</span>
              <span className="text-[#D6D3D1]" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{totalServingsThisWeek} total servings</span>
              <span className="text-[#D6D3D1]" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{groceryItemCount} grocery items</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {mealsThisWeek.length > 0 && (
              confirmClear ? (
                <div className="inline-flex items-center gap-1.5 bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1.5 rounded-lg">
                  <span className="text-xs font-medium text-[#991B1B] whitespace-nowrap">
                    Clear week?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearWeek();
                      setConfirmClear(false);
                    }}
                    className="text-xs font-semibold text-[#991B1B] hover:underline px-1 cursor-pointer whitespace-nowrap"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-xs text-[#57534E] hover:text-[#18181B] px-1 cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#991B1B] hover:bg-[#FEF2F2] border border-[#E7E5E4] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Week
                </button>
              )
            )}

            <button
              type="button"
              onClick={onGoToGrocery}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#18181B] bg-white hover:bg-[#F5F5F4] border border-[#D6D3D1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBasket className="w-3.5 h-3.5 text-[#1F513B]" />
              View Grocery List
            </button>
          </div>
        </div>

        {/* Desktop 7-Day Grid / Mobile Responsive Stack */}
        <div className="bg-white border border-[#E7E5E4] rounded-xl overflow-hidden">
          <div className="overflow-x-auto thin-scroll">
            <div className="min-w-[920px] grid grid-cols-7 divide-x divide-[#E7E5E4]">
              {weekDates.map((day) => {
                const isToday = day.iso === todayIso;
                return (
                  <div
                    key={day.iso}
                    className={`px-3 py-3 border-b border-[#E7E5E4] ${
                      isToday ? 'bg-[#ECF3EF]/60' : 'bg-[#FAFAF9]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span
                        className={`text-xs font-semibold ${
                          isToday ? 'text-[#1F513B]' : 'text-[#57534E]'
                        }`}
                      >
                        {day.weekdayShort}
                      </span>
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          isToday ? 'text-[#1F513B]' : 'text-[#18181B]'
                        }`}
                      >
                        {day.monthShort} {day.dayNumber}
                      </span>
                    </div>
                  </div>
                );
              })}

              {MEAL_TYPES.map((mealType) =>
                weekDates.map((day) => {
                  const slotKey = `${day.iso}__${mealType}`;
                  const slotMeals = mealsThisWeek.filter(
                    (m) => m.date === day.iso && m.mealType === mealType,
                  );
                  const isOver = dragOverSlot === slotKey;

                  return (
                    <div
                      key={slotKey}
                      data-testid={`slot-${day.iso}-${mealType}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect =
                          activeDragRef.current?.kind === 'planned' ? 'move' : 'copy';
                        if (dragOverSlot !== slotKey) setDragOverSlot(slotKey);
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                          setDragOverSlot((prev) => (prev === slotKey ? null : prev));
                        }
                      }}
                      onDrop={(e) => handleDropOnSlot(e, day.iso, mealType)}
                      className={`min-h-[146px] p-2 border-b border-[#E7E5E4] last:border-b-0 flex flex-col gap-2 transition-colors ${
                        isOver ? 'bg-[#ECF3EF] ring-1 ring-inset ring-[#1F513B]/40' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 px-0.5">
                        <span className="text-[11px] font-medium text-[#78716C]">
                          {MEAL_TYPE_LABELS[mealType]}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAssignModal({date: day.iso, mealType})
                          }
                          aria-label={`Add ${MEAL_TYPE_LABELS[mealType]} on ${day.weekdayFull}`}
                          className="p-0.5 text-[#A8A29E] hover:text-[#1F513B] rounded transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {slotMeals.map((meal) => {
                        const recipe = recipeMap.get(meal.recipeId);
                        if (!recipe) return null;
                        return (
                          <div
                            key={meal.id}
                            draggable
                            onDragStart={(e) => handleDragStartPlanned(e, meal)}
                            onDragEnd={handleDragEnd}
                            data-testid={`planned-meal-${meal.id}`}
                            className="group bg-[#FAFAF9] hover:bg-white border border-[#E7E5E4] hover:border-[#A8A29E] rounded-lg p-2 flex flex-col gap-2 transition-all cursor-grab active:cursor-grabbing"
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenRecipeDetail(recipe, meal.servings, meal.id)
                                }
                                className="text-left text-[11.5px] font-semibold text-[#18181B] hover:text-[#1F513B] leading-[1.3] line-clamp-3 cursor-pointer"
                              >
                                {recipe.title}
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveMeal(meal.id)}
                                aria-label={`Remove ${recipe.title} from ${day.weekdayFull} ${MEAL_TYPE_LABELS[mealType]}`}
                                className="p-0.5 -mr-0.5 -mt-0.5 text-[#A8A29E] hover:text-[#991B1B] opacity-70 group-hover:opacity-100 rounded transition-opacity shrink-0 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-1 pt-0.5 border-t border-[#E7E5E4]/80">
                              <div className="inline-flex items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateServings(meal.id, Math.max(1, meal.servings - 1))
                                  }
                                  aria-label={`Decrease servings for ${recipe.title} on ${day.weekdayFull}`}
                                  className="w-5 h-5 flex items-center justify-center rounded text-[#57534E] hover:text-[#18181B] hover:bg-[#E7E5E4]/70 transition-colors cursor-pointer"
                                >
                                  <Minus className="w-2.5 h-2.5" />
                                </button>
                                <span className="min-w-[34px] text-center text-[11px] font-medium text-[#18181B] tabular-nums">
                                  {meal.servings} srv
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateServings(meal.id, Math.min(24, meal.servings + 1))
                                  }
                                  aria-label={`Increase servings for ${recipe.title} on ${day.weekdayFull}`}
                                  className="w-5 h-5 flex items-center justify-center rounded text-[#57534E] hover:text-[#18181B] hover:bg-[#E7E5E4]/70 transition-colors cursor-pointer"
                                >
                                  <Plus className="w-2.5 h-2.5" />
                                </button>
                              </div>

                              <span className="text-[10px] text-[#78716C] tabular-nums">
                                {recipe.prepMinutes + recipe.cookMinutes}m
                              </span>
                            </div>
                          </div>
                        );
                      })}

                      {slotMeals.length === 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAssignModal({date: day.iso, mealType})
                          }
                          className={`flex-1 min-h-[76px] border border-dashed rounded-lg flex items-center justify-center text-[11px] transition-colors cursor-pointer ${
                            isOver
                              ? 'border-[#1F513B] text-[#1F513B] font-medium bg-white/70'
                              : 'border-[#E7E5E4] text-[#A8A29E] hover:border-[#A8A29E] hover:text-[#57534E] hover:bg-[#FAFAF9]'
                          }`}
                        >
                          {isOver ? 'Drop here' : '+ Add'}
                        </button>
                      )}
                    </div>
                  );
                }),
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
