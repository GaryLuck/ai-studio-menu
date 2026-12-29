import {useEffect, useState} from 'react';
import {Minus, Plus, X} from 'lucide-react';
import type {MealType, Recipe} from '../types/mealPlanner';
import {MEAL_TYPES, MEAL_TYPE_LABELS} from '../utils/mealPlanner';

interface AssignMealModalProps {
  open: boolean;
  recipes: Recipe[];
  weekDates: Array<{iso: string; weekdayFull: string; monthShort: string; dayNumber: number}>;
  initialRecipeId?: string;
  initialDate?: string;
  initialMealType?: MealType;
  onClose: () => void;
  onAssign: (payload: {
    recipeId: string;
    date: string;
    mealType: MealType;
    servings: number;
  }) => void;
}

export function AssignMealModal({
  open,
  recipes,
  weekDates,
  initialRecipeId,
  initialDate,
  initialMealType,
  onClose,
  onAssign,
}: AssignMealModalProps) {
  const [recipeId, setRecipeId] = useState(initialRecipeId || recipes[0]?.id || '');
  const [date, setDate] = useState(initialDate || weekDates[0]?.iso || '');
  const [mealType, setMealType] = useState<MealType>(initialMealType || 'dinner');
  const [servings, setServings] = useState(4);

  useEffect(() => {
    if (!open) return;
    const nextRecipeId = initialRecipeId || recipes[0]?.id || '';
    const nextRecipe = recipes.find((r) => r.id === nextRecipeId);
    setRecipeId(nextRecipeId);
    setDate(initialDate || weekDates[0]?.iso || '');
    setMealType(initialMealType || nextRecipe?.mealType || 'dinner');
    setServings(nextRecipe?.baseServings || 4);
  }, [open, initialRecipeId, initialDate, initialMealType, recipes, weekDates]);

  if (!open) return null;

  const handleRecipeChange = (nextId: string) => {
    setRecipeId(nextId);
    const found = recipes.find((r) => r.id === nextId);
    if (found) {
      setServings(found.baseServings);
      if (!initialMealType) {
        setMealType(found.mealType);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipeId || !date) return;
    onAssign({recipeId, date, mealType, servings: Math.max(1, servings)});
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-meal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#E7E5E4] rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E7E5E4]">
          <h2 id="assign-meal-title" className="text-lg font-semibold text-[#18181B]">
            Add meal to calendar
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add meal dialog"
            className="p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F5F4] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label htmlFor="assign-recipe" className="block text-xs font-medium text-[#57534E] mb-1.5">
              Recipe
            </label>
            <select
              id="assign-recipe"
              value={recipeId}
              onChange={(e) => handleRecipeChange(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B] focus:ring-2 focus:ring-[#1F513B]/15"
            >
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.baseServings} srv)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="assign-day" className="block text-xs font-medium text-[#57534E] mb-1.5">
                Day
              </label>
              <select
                id="assign-day"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B] focus:ring-2 focus:ring-[#1F513B]/15"
              >
                {weekDates.map((d) => (
                  <option key={d.iso} value={d.iso}>
                    {d.weekdayFull}, {d.monthShort} {d.dayNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="assign-slot" className="block text-xs font-medium text-[#57534E] mb-1.5">
                Meal
              </label>
              <select
                id="assign-slot"
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B] focus:ring-2 focus:ring-[#1F513B]/15"
              >
                {MEAL_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {MEAL_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#57534E] mb-1.5">
              Servings for this meal
            </span>
            <div className="inline-flex items-center border border-[#D6D3D1] rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setServings((s) => Math.max(1, s - 1))}
                aria-label="Decrease servings"
                className="px-3 py-2 text-[#18181B] hover:bg-[#F5F5F4] transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-16 text-center text-sm font-medium tabular-nums text-[#18181B]">
                {servings} srv
              </span>
              <button
                type="button"
                onClick={() => setServings((s) => Math.min(24, s + 1))}
                aria-label="Increase servings"
                className="px-3 py-2 text-[#18181B] hover:bg-[#F5F5F4] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#F5F5F4]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F5F4] rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!recipeId}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1F513B] hover:bg-[#163B2B] disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
            >
              Add to Week
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
