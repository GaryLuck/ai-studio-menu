import {useMemo, useState} from 'react';
import {CalendarPlus, Heart, Pencil, Plus, Search, Trash2} from 'lucide-react';
import type {MealType, Recipe} from '../types/mealPlanner';
import {MEAL_TYPE_LABELS} from '../utils/mealPlanner';
import {RecipeImage} from './RecipeImage';

interface RecipeLibraryViewProps {
  recipes: Recipe[];
  onToggleFavorite: (recipeId: string) => void;
  onOpenDetail: (recipe: Recipe) => void;
  onScheduleRecipe: (recipe: Recipe) => void;
  onEditRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (recipeId: string) => void;
  onNewRecipe: () => void;
}

type FilterOption = 'all' | 'favorites' | MealType;
type SortOption = 'recent' | 'time' | 'title';

export function RecipeLibraryView({
  recipes,
  onToggleFavorite,
  onOpenDetail,
  onScheduleRecipe,
  onEditRecipe,
  onDeleteRecipe,
  onNewRecipe,
}: RecipeLibraryViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterOption>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const favoritesCount = useMemo(
    () => recipes.filter((r) => r.isFavorite).length,
    [recipes],
  );

  const visibleRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = recipes.filter((r) => {
      if (filter === 'favorites' && !r.isFavorite) return false;
      if (filter !== 'all' && filter !== 'favorites' && r.mealType !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'time') {
        return a.prepMinutes + a.cookMinutes - (b.prepMinutes + b.cookMinutes);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [recipes, search, filter, sortBy]);

  const filterTabs: Array<{id: FilterOption; label: string}> = [
    {id: 'all', label: `All (${recipes.length})`},
    {id: 'favorites', label: `Favorites (${favoritesCount})`},
    {id: 'breakfast', label: 'Breakfast'},
    {id: 'lunch', label: 'Lunch'},
    {id: 'dinner', label: 'Dinner'},
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#18181B]">
            Recipe Collection
          </h1>
          <p className="text-sm text-[#57534E] mt-1 tabular-nums">
            {recipes.length} recipes · {favoritesCount} favorited
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#E7E5E4]">
        <div className="flex items-center gap-1 p-1 bg-[#F5F5F4] rounded-lg overflow-x-auto no-scrollbar">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#18181B] shadow-xs'
                    : 'text-[#57534E] hover:text-[#18181B]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or ingredient"
              aria-label="Search recipe collection"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E7E5E4] rounded-lg text-[#18181B] placeholder:text-[#78716C] focus:outline-none focus:border-[#1F513B] focus:ring-2 focus:ring-[#1F513B]/15"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort recipes"
            className="px-3 py-2 text-sm bg-white border border-[#E7E5E4] rounded-lg text-[#18181B] focus:outline-none focus:border-[#1F513B]"
          >
            <option value="recent">Newest first</option>
            <option value="time">Shortest time</option>
            <option value="title">A – Z</option>
          </select>
        </div>
      </div>

      {/* Recipe Grid */}
      {visibleRecipes.length === 0 ? (
        <div className="py-16 px-4 text-center bg-white border border-[#E7E5E4] rounded-xl space-y-3">
          <h2 className="text-lg font-semibold text-[#18181B]">No recipes match your filters</h2>
          <p className="text-sm text-[#57534E] max-w-md mx-auto">
            Try clearing the search query or add a new favorite recipe to start scaling and scheduling it.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilter('all');
              }}
              className="px-4 py-2 text-sm font-medium text-[#18181B] bg-[#F5F5F4] hover:bg-[#E7E5E4] rounded-lg transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={onNewRecipe}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1F513B] hover:bg-[#163B2B] rounded-lg transition-colors cursor-pointer"
            >
              Add Recipe
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleRecipes.map((recipe) => {
            const totalMinutes = recipe.prepMinutes + recipe.cookMinutes;
            const isConfirmingDelete = confirmDeleteId === recipe.id;

            return (
              <article
                key={recipe.id}
                className="group bg-white border border-[#E7E5E4] rounded-xl overflow-hidden flex flex-col transition-colors hover:border-[#D6D3D1]"
              >
                <button
                  type="button"
                  onClick={() => onOpenDetail(recipe)}
                  className="block w-full aspect-[4/3] overflow-hidden bg-[#F5F5F4] cursor-pointer text-left"
                >
                  <RecipeImage
                    src={recipe.imageUrl}
                    alt={recipe.title}
                    className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#78716C] tabular-nums">
                        <span>{MEAL_TYPE_LABELS[recipe.mealType]}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{totalMinutes} min</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{recipe.baseServings} servings</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenDetail(recipe)}
                        className="mt-1 text-left font-display text-lg font-semibold text-[#18181B] hover:text-[#1F513B] leading-snug transition-colors cursor-pointer"
                      >
                        {recipe.title}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(recipe.id)}
                      aria-label={
                        recipe.isFavorite
                          ? `Remove ${recipe.title} from favorites`
                          : `Add ${recipe.title} to favorites`
                      }
                      className="p-2 -mr-2 -mt-1 text-[#78716C] hover:text-[#B91C1C] rounded-lg transition-colors shrink-0 cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          recipe.isFavorite ? 'fill-[#B91C1C] text-[#B91C1C]' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {recipe.description && (
                    <p className="mt-2 text-sm text-[#57534E] line-clamp-2 leading-relaxed">
                      {recipe.description}
                    </p>
                  )}

                  <p className="mt-3 text-xs text-[#78716C] tabular-nums">
                    {recipe.ingredients.length} ingredients · {recipe.instructions.length} steps
                  </p>

                  <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-[#F5F5F4] mt-4">
                    <button
                      type="button"
                      onClick={() => onScheduleRecipe(recipe)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1F513B] bg-[#ECF3EF] hover:bg-[#DCE9E1] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      Add to Week
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditRecipe(recipe)}
                        aria-label={`Edit ${recipe.title}`}
                        className="p-2 text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F5F4] rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1 pl-2 pr-1 py-1 bg-[#FEF2F2] rounded-lg">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRecipe(recipe.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-xs font-semibold text-[#991B1B] hover:underline px-1 cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs text-[#57534E] px-1 cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(recipe.id)}
                          aria-label={`Delete ${recipe.title}`}
                          className="p-2 text-[#57534E] hover:text-[#991B1B] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
