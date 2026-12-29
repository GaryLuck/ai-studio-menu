import {useEffect, useState} from 'react';
import {Plus, Trash2, X} from 'lucide-react';
import {RECIPE_IMAGE_PRESETS} from '../data/seedRecipes';
import type {GroceryCategory, Ingredient, MealType, Recipe} from '../types/mealPlanner';
import {
  COMMON_UNITS,
  GROCERY_CATEGORIES,
  MEAL_TYPES,
  MEAL_TYPE_LABELS,
  validateRecipeDraft,
} from '../utils/mealPlanner';
import type {RecipeDraftValidation} from '../utils/mealPlanner';

interface RecipeFormModalProps {
  open: boolean;
  editingRecipe?: Recipe | null;
  onClose: () => void;
  onSave: (recipe: Recipe) => void;
}

interface IngredientDraft {
  id: string;
  amount: string;
  unit: string;
  name: string;
  category: GroceryCategory;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function RecipeFormModal({
  open,
  editingRecipe,
  onClose,
  onSave,
}: RecipeFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mealType, setMealType] = useState<MealType>('dinner');
  const [baseServings, setBaseServings] = useState('4');
  const [prepMinutes, setPrepMinutes] = useState('15');
  const [cookMinutes, setCookMinutes] = useState('20');
  const [imageUrl, setImageUrl] = useState(RECIPE_IMAGE_PRESETS[0].url);
  const [isFavorite, setIsFavorite] = useState(true);
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([]);
  const [instructions, setInstructions] = useState<string[]>([]);
  const [errors, setErrors] = useState<RecipeDraftValidation>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingRecipe) {
      setTitle(editingRecipe.title);
      setDescription(editingRecipe.description);
      setMealType(editingRecipe.mealType);
      setBaseServings(String(editingRecipe.baseServings));
      setPrepMinutes(String(editingRecipe.prepMinutes));
      setCookMinutes(String(editingRecipe.cookMinutes));
      setImageUrl(editingRecipe.imageUrl || RECIPE_IMAGE_PRESETS[0].url);
      setIsFavorite(editingRecipe.isFavorite);
      setIngredients(
        editingRecipe.ingredients.map((i) => ({
          id: i.id,
          amount: String(i.amount),
          unit: i.unit,
          name: i.name,
          category: i.category,
        })),
      );
      setInstructions([...editingRecipe.instructions]);
    } else {
      setTitle('');
      setDescription('');
      setMealType('dinner');
      setBaseServings('4');
      setPrepMinutes('15');
      setCookMinutes('20');
      setImageUrl(RECIPE_IMAGE_PRESETS[0].url);
      setIsFavorite(true);
      setIngredients([
        {id: makeId('ing'), amount: '1', unit: 'cup', name: '', category: 'Produce'},
        {id: makeId('ing'), amount: '2', unit: 'tbsp', name: '', category: 'Pantry & Grains'},
      ]);
      setInstructions(['']);
    }
  }, [open, editingRecipe]);

  if (!open) return null;

  const updateIngredient = (id: string, patch: Partial<IngredientDraft>) => {
    setIngredients((prev) => prev.map((row) => (row.id === id ? {...row, ...patch} : row)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedServings = Number(baseServings);
    const parsedIngredients = ingredients.map((row) => ({
      ...row,
      numericAmount: Number(row.amount),
    }));

    const validation = validateRecipeDraft({
      title,
      baseServings: parsedServings,
      ingredients: parsedIngredients.map((i) => ({
        name: i.name,
        amount: i.numericAmount,
      })),
      instructions,
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const cleanIngredients: Ingredient[] = parsedIngredients
      .filter((i) => i.name.trim().length > 0 && i.numericAmount > 0)
      .map((i) => ({
        id: i.id,
        amount: i.numericAmount,
        unit: i.unit.trim(),
        name: i.name.trim(),
        category: i.category,
      }));

    const cleanSteps = instructions.map((s) => s.trim()).filter(Boolean);

    const recipe: Recipe = {
      id: editingRecipe ? editingRecipe.id : makeId('rec'),
      title: title.trim(),
      description: description.trim(),
      mealType,
      baseServings: Math.max(1, Math.round(parsedServings)),
      prepMinutes: Math.max(0, Math.round(Number(prepMinutes) || 0)),
      cookMinutes: Math.max(0, Math.round(Number(cookMinutes) || 0)),
      imageUrl: imageUrl.trim() || undefined,
      isFavorite,
      ingredients: cleanIngredients,
      instructions: cleanSteps,
      createdAt: editingRecipe ? editingRecipe.createdAt : new Date().toISOString().slice(0, 10),
    };

    onSave(recipe);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-form-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] bg-white border border-[#E7E5E4] rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E7E5E4] shrink-0">
          <h2 id="recipe-form-title" className="text-lg font-semibold text-[#18181B]">
            {editingRecipe ? 'Edit recipe' : 'Add new recipe'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recipe form"
            className="p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F5F4] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto thin-scroll p-6 space-y-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="recipe-title-input" className="block text-xs font-medium text-[#57534E] mb-1.5">
                Recipe title *
              </label>
              <input
                id="recipe-title-input"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((prev) => ({...prev, title: undefined}));
                }}
                placeholder="e.g., Crispy Tofu Peanut Noodles"
                className={`w-full px-3 py-2.5 text-sm bg-white border rounded-lg text-[#18181B] focus:outline-none focus:ring-2 ${
                  errors.title
                    ? 'border-[#DC2626] focus:ring-[#DC2626]/15'
                    : 'border-[#D6D3D1] focus:border-[#1F513B] focus:ring-[#1F513B]/15'
                }`}
              />
              {errors.title && (
                <p className="mt-1 text-xs text-[#B91C1C]" role="alert">
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="recipe-desc-input" className="block text-xs font-medium text-[#57534E] mb-1.5">
                Short description
              </label>
              <textarea
                id="recipe-desc-input"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief note about flavors, texture, or prep tips."
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B] focus:ring-2 focus:ring-[#1F513B]/15 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="recipe-meal-type" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Meal type
                </label>
                <select
                  id="recipe-meal-type"
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B]"
                >
                  {MEAL_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {MEAL_TYPE_LABELS[type]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="recipe-servings" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Base servings *
                </label>
                <input
                  id="recipe-servings"
                  type="number"
                  min={1}
                  max={48}
                  value={baseServings}
                  onChange={(e) => setBaseServings(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B]"
                />
                {errors.baseServings && (
                  <p className="mt-1 text-xs text-[#B91C1C]" role="alert">
                    {errors.baseServings}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="recipe-prep" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Prep (min)
                </label>
                <input
                  id="recipe-prep"
                  type="number"
                  min={0}
                  max={600}
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B]"
                />
              </div>

              <div>
                <label htmlFor="recipe-cook" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Cook (min)
                </label>
                <input
                  id="recipe-cook"
                  type="number"
                  min={0}
                  max={1440}
                  value={cookMinutes}
                  onChange={(e) => setCookMinutes(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D6D3D1] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B]"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#57534E] mb-2">
                Cover photo
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {RECIPE_IMAGE_PRESETS.map((preset) => {
                  const selected = imageUrl === preset.url;
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      aria-label={`Choose ${preset.label} cover photo`}
                      className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                        selected ? 'border-[#1F513B] ring-2 ring-[#1F513B]/20' : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[#18181B] cursor-pointer">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                className="w-4 h-4 rounded accent-[#1F513B]"
              />
              Save to favorites
            </label>
          </div>

          {/* Ingredients Editor */}
          <div className="space-y-3 pt-4 border-t border-[#E7E5E4]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#18181B]">Ingredients *</h3>
              <button
                type="button"
                onClick={() =>
                  setIngredients((prev) => [
                    ...prev,
                    {id: makeId('ing'), amount: '1', unit: 'cup', name: '', category: 'Produce'},
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1F513B] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add row
              </button>
            </div>

            {errors.ingredients && (
              <p className="text-xs text-[#B91C1C]" role="alert">
                {errors.ingredients}
              </p>
            )}

            <div className="space-y-2">
              {ingredients.map((row, idx) => (
                <div
                  key={row.id}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={row.amount}
                    onChange={(e) => updateIngredient(row.id, {amount: e.target.value})}
                    aria-label={`Ingredient ${idx + 1} amount`}
                    placeholder="Qty"
                    className="col-span-3 sm:col-span-2 px-2.5 py-2 text-sm tabular-nums bg-white border border-[#D6D3D1] rounded-lg focus:outline-none focus:border-[#1F513B]"
                  />
                  <select
                    value={row.unit}
                    onChange={(e) => updateIngredient(row.id, {unit: e.target.value})}
                    aria-label={`Ingredient ${idx + 1} unit`}
                    className="col-span-4 sm:col-span-2 px-2 py-2 text-sm bg-white border border-[#D6D3D1] rounded-lg focus:outline-none focus:border-[#1F513B]"
                  >
                    {COMMON_UNITS.map((u) => (
                      <option key={u || 'none'} value={u}>
                        {u || 'whole'}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => {
                      updateIngredient(row.id, {name: e.target.value});
                      if (errors.ingredients) setErrors((prev) => ({...prev, ingredients: undefined}));
                    }}
                    aria-label={`Ingredient ${idx + 1} name`}
                    placeholder="Ingredient name"
                    className="col-span-5 sm:col-span-4 px-2.5 py-2 text-sm bg-white border border-[#D6D3D1] rounded-lg focus:outline-none focus:border-[#1F513B]"
                  />
                  <select
                    value={row.category}
                    onChange={(e) =>
                      updateIngredient(row.id, {category: e.target.value as GroceryCategory})
                    }
                    aria-label={`Ingredient ${idx + 1} aisle category`}
                    className="col-span-10 sm:col-span-3 px-2 py-2 text-xs bg-white border border-[#D6D3D1] rounded-lg focus:outline-none focus:border-[#1F513B]"
                  >
                    {GROCERY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setIngredients((prev) =>
                        prev.length > 1 ? prev.filter((item) => item.id !== row.id) : prev,
                      )
                    }
                    aria-label={`Remove ingredient ${idx + 1}`}
                    disabled={ingredients.length <= 1}
                    className="col-span-2 sm:col-span-1 p-2 flex items-center justify-center text-[#78716C] hover:text-[#991B1B] disabled:opacity-30 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Instructions Editor */}
          <div className="space-y-3 pt-4 border-t border-[#E7E5E4]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#18181B]">Instructions *</h3>
              <button
                type="button"
                onClick={() => setInstructions((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1F513B] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add step
              </button>
            </div>

            {errors.instructions && (
              <p className="text-xs text-[#B91C1C]" role="alert">
                {errors.instructions}
              </p>
            )}

            <div className="space-y-2">
              {instructions.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="font-mono text-xs text-[#78716C] tabular-nums pt-2.5 w-5 shrink-0">
                    {idx + 1}.
                  </span>
                  <textarea
                    rows={2}
                    value={step}
                    onChange={(e) => {
                      const next = [...instructions];
                      next[idx] = e.target.value;
                      setInstructions(next);
                      if (errors.instructions) setErrors((prev) => ({...prev, instructions: undefined}));
                    }}
                    aria-label={`Preparation step ${idx + 1}`}
                    placeholder={`Describe step ${idx + 1}...`}
                    className="flex-1 px-3 py-2 text-sm bg-white border border-[#D6D3D1] rounded-lg focus:outline-none focus:border-[#1F513B] resize-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setInstructions((prev) =>
                        prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev,
                      )
                    }
                    aria-label={`Remove step ${idx + 1}`}
                    disabled={instructions.length <= 1}
                    className="p-2 text-[#78716C] hover:text-[#991B1B] disabled:opacity-30 rounded-lg cursor-pointer mt-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E7E5E4] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F5F4] rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-[#1F513B] hover:bg-[#163B2B] rounded-lg transition-colors cursor-pointer"
            >
              {editingRecipe ? 'Save Changes' : 'Save Recipe'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
