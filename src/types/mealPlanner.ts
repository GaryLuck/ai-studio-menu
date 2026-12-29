export type MealType = 'breakfast' | 'lunch' | 'dinner';

export type GroceryCategory =
  | 'Produce'
  | 'Proteins & Seafood'
  | 'Dairy & Eggs'
  | 'Pantry & Grains'
  | 'Herbs & Spices'
  | 'Bakery & Deli'
  | 'Other';

export interface Ingredient {
  id: string;
  amount: number;
  unit: string;
  name: string;
  category: GroceryCategory;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  mealType: MealType;
  baseServings: number;
  prepMinutes: number;
  cookMinutes: number;
  imageUrl?: string;
  isFavorite: boolean;
  ingredients: Ingredient[];
  instructions: string[];
  createdAt: string;
}

export interface PlannedMeal {
  id: string;
  /** ISO date string YYYY-MM-DD */
  date: string;
  mealType: MealType;
  recipeId: string;
  servings: number;
}

export interface CustomGroceryItem {
  id: string;
  name: string;
  amount: number;
  unit: string;
  category: GroceryCategory;
  checked: boolean;
}

export interface GrocerySource {
  recipeTitle: string;
  servings: number;
  count: number;
  amountDisplay: string;
}

export interface GroceryEntry {
  key: string;
  name: string;
  amount: number;
  unit: string;
  amountDisplay: string;
  category: GroceryCategory;
  checked: boolean;
  isCustom: boolean;
  customId?: string;
  sources: GrocerySource[];
}

export type ActiveTab = 'planner' | 'recipes' | 'grocery';

export interface PlannerState {
  recipes: Recipe[];
  plannedMeals: PlannedMeal[];
  customGroceryItems: CustomGroceryItem[];
  checkedGroceryKeys: string[];
}
