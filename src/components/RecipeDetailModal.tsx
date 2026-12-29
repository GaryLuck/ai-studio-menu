import {useEffect, useState} from 'react';
import {CalendarPlus, Heart, Minus, Pencil, Plus, Trash2, X} from 'lucide-react';
import type {Recipe} from '../types/mealPlanner';
import {
  MEAL_TYPE_LABELS,
  formatAmountWithUnit,
  scaleAmount,
} from '../utils/mealPlanner';
import {RecipeImage} from './RecipeImage';

interface RecipeDetailModalProps {
  recipe: Recipe | null;
  initialServings?: number;
  plannedMealId?: string;
  onClose: () => void;
  onToggleFavorite: (recipeId: string) => void;
  onUpdatePlannedServings: (plannedMealId: string, servings: number) => void;
  onScheduleRecipe: (recipe: Recipe) => void;
  onEditRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (recipeId: string) => void;
}

export function RecipeDetailModal({
  recipe,
  initialServings,
  plannedMealId,
  onClose,
  onToggleFavorite,
  onUpdatePlannedServings,
  onScheduleRecipe,
  onEditRecipe,
  onDeleteRecipe,
}: RecipeDetailModalProps) {
  const [servings, setServings] = useState(recipe?.baseServings ?? 4);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (recipe) {
      setServings(initialServings ?? recipe.baseServings);
      setConfirmDelete(false);
    }
  }, [recipe, initialServings]);

  if (!recipe) return null;

  const multiplier = servings / Math.max(1, recipe.baseServings);
  const isScaled = Math.abs(servings - recipe.baseServings) > 0.001;

  const handleSetServings = (next: number) => {
    const clamped = Math.max(1, Math.min(48, Math.round(next)));
    setServings(clamped);
    if (plannedMealId) {
      onUpdatePlannedServings(plannedMealId, clamped);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-white border border-[#E7E5E4] rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 sm:h-64 shrink-0 bg-[#F5F5F4]">
          <RecipeImage
            src={recipe.imageUrl}
            alt={recipe.title}
            className="w-full h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recipe details"
            className="absolute top-4 right-4 p-2 bg-white/95 hover:bg-white text-[#18181B] rounded-full shadow-sm transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-0 inset-x-0 p-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-white/85 tabular-nums">
                {MEAL_TYPE_LABELS[recipe.mealType]} · Prep {recipe.prepMinutes} min · Cook {recipe.cookMinutes} min
              </p>
              <h2
                id="recipe-detail-title"
                className="text-2xl sm:text-3xl font-semibold text-white tracking-tight mt-1"
              >
                {recipe.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onToggleFavorite(recipe.id)}
              aria-label={
                recipe.isFavorite ? 'Remove from favorites' : 'Add to favorites'
              }
              className="p-2.5 bg-white/95 hover:bg-white rounded-full shadow-sm transition-colors shrink-0 cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 ${
                  recipe.isFavorite ? 'fill-[#B91C1C] text-[#B91C1C]' : 'text-[#18181B]'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto thin-scroll p-6 space-y-6">
          {recipe.description && (
            <p className="text-sm text-[#57534E] leading-relaxed">{recipe.description}</p>
          )}

          {/* Dynamic Serving Scaler */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-4 px-5 bg-[#FAFAF9] border border-[#E7E5E4] rounded-xl">
            <div>
              <p className="text-sm font-semibold text-[#18181B]">Scale Ingredients</p>
              <p className="text-xs text-[#78716C] tabular-nums mt-0.5">
                Base yield: {recipe.baseServings} servings
                {isScaled && ` · Scaled ${multiplier.toFixed(multiplier % 1 === 0 ? 0 : 2)}×`}
                {plannedMealId && ' · Synced with calendar'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#F5F5F4] rounded-lg">
                {[0.5, 1, 2, 3].map((factor) => {
                  const target = Math.max(1, Math.round(recipe.baseServings * factor));
                  const isActive = servings === target;
                  return (
                    <button
                      key={factor}
                      type="button"
                      onClick={() => handleSetServings(target)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md tabular-nums transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white text-[#18181B] shadow-xs'
                          : 'text-[#57534E] hover:text-[#18181B]'
                      }`}
                    >
                      {factor}×
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex items-center border border-[#D6D3D1] bg-white rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleSetServings(servings - 1)}
                  aria-label="Decrease recipe servings"
                  className="px-3 py-2 text-[#18181B] hover:bg-[#F5F5F4] transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span
                  data-testid="detail-servings-value"
                  className="min-w-[68px] text-center text-sm font-semibold tabular-nums text-[#18181B]"
                >
                  {servings} srv
                </span>
                <button
                  type="button"
                  onClick={() => handleSetServings(servings + 1)}
                  aria-label="Increase recipe servings"
                  className="px-3 py-2 text-[#18181B] hover:bg-[#F5F5F4] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <h3 className="text-base font-semibold text-[#18181B]">Ingredients</h3>
              <ul className="divide-y divide-[#F5F5F4]">
                {recipe.ingredients.map((ing) => {
                  const scaled = scaleAmount(ing.amount, recipe.baseServings, servings);
                  const display = formatAmountWithUnit(scaled, ing.unit);
                  return (
                    <li
                      key={ing.id}
                      className="py-2.5 flex items-baseline justify-between gap-3 text-sm"
                    >
                      <span className="text-[#18181B]">{ing.name}</span>
                      <span
                        className={`font-mono text-xs tabular-nums whitespace-nowrap shrink-0 ${
                          isScaled ? 'text-[#1F513B] font-medium' : 'text-[#57534E]'
                        }`}
                      >
                        {display}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="md:col-span-7 space-y-3">
              <h3 className="text-base font-semibold text-[#18181B]">Instructions</h3>
              <ol className="space-y-4">
                {recipe.instructions.map((step, idx) => (
                  <li key={idx} className="flex gap-3 text-sm text-[#3F3F46] leading-relaxed">
                    <span className="font-mono text-xs font-medium text-[#78716C] tabular-nums pt-0.5 shrink-0 w-5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#FAFAF9] border-t border-[#E7E5E4] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEditRecipe(recipe)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#18181B] bg-white hover:bg-[#F5F5F4] border border-[#D6D3D1] rounded-lg transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Recipe
            </button>

            {confirmDelete ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
                <span className="text-xs text-[#991B1B]">Delete recipe?</span>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteRecipe(recipe.id);
                    onClose();
                  }}
                  className="text-xs font-semibold text-[#991B1B] hover:underline cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-[#57534E] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#991B1B] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onScheduleRecipe(recipe);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1F513B] hover:bg-[#163B2B] rounded-lg transition-colors cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            Add to Week
          </button>
        </div>
      </div>
    </div>
  );
}
