import {createSeedState} from '../data/seedRecipes';
import type {PlannerState} from '../types/mealPlanner';

const STORAGE_KEY = 'mise_meal_planner_v1';

export function loadPlannerState(): PlannerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedState();
    }
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    if (!Array.isArray(parsed.recipes) || !Array.isArray(parsed.plannedMeals)) {
      return createSeedState();
    }
    return {
      recipes: parsed.recipes,
      plannedMeals: parsed.plannedMeals,
      customGroceryItems: Array.isArray(parsed.customGroceryItems)
        ? parsed.customGroceryItems
        : [],
      checkedGroceryKeys: Array.isArray(parsed.checkedGroceryKeys)
        ? parsed.checkedGroceryKeys
        : [],
    };
  } catch {
    return createSeedState();
  }
}

export function savePlannerState(state: PlannerState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}
