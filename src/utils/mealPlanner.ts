import type {
  CustomGroceryItem,
  GroceryCategory,
  GroceryEntry,
  GrocerySource,
  MealType,
  PlannedMeal,
  Recipe,
} from '../types/mealPlanner';

export const GROCERY_CATEGORIES: GroceryCategory[] = [
  'Produce',
  'Proteins & Seafood',
  'Dairy & Eggs',
  'Pantry & Grains',
  'Herbs & Spices',
  'Bakery & Deli',
  'Other',
];

export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner'];

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
};

export const COMMON_UNITS = [
  '',
  'cup',
  'tbsp',
  'tsp',
  'oz',
  'lb',
  'g',
  'kg',
  'ml',
  'l',
  'clove',
  'can',
  'slice',
  'sprig',
  'bunch',
  'pinch',
  'piece',
];

interface UnitConversion {
  canonical: string;
  family: 'us_vol' | 'metric_mass' | 'metric_vol' | 'imperial_mass';
  toBase: number;
}

const UNIT_ALIASES: Record<string, string> = {
  tbsp: 'tbsp',
  tbs: 'tbsp',
  tablespoon: 'tbsp',
  tablespoons: 'tbsp',
  tsp: 'tsp',
  teaspoon: 'tsp',
  teaspoons: 'tsp',
  cup: 'cup',
  cups: 'cup',
  c: 'cup',
  oz: 'oz',
  ounce: 'oz',
  ounces: 'oz',
  lb: 'lb',
  lbs: 'lb',
  pound: 'lb',
  pounds: 'lb',
  g: 'g',
  gram: 'g',
  grams: 'g',
  kg: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  ml: 'ml',
  milliliter: 'ml',
  milliliters: 'ml',
  l: 'l',
  liter: 'l',
  liters: 'l',
  clove: 'clove',
  cloves: 'clove',
  can: 'can',
  cans: 'can',
  slice: 'slice',
  slices: 'slice',
  sprig: 'sprig',
  sprigs: 'sprig',
  bunch: 'bunch',
  bunches: 'bunch',
  pinch: 'pinch',
  pinches: 'pinch',
  piece: 'piece',
  pieces: 'piece',
  pc: 'piece',
  pcs: 'piece',
  whole: '',
  unit: '',
  units: '',
  item: '',
};

const CONVERTIBLE_UNITS: Record<string, UnitConversion> = {
  tsp: {canonical: 'tsp', family: 'us_vol', toBase: 1},
  tbsp: {canonical: 'tbsp', family: 'us_vol', toBase: 3},
  cup: {canonical: 'cup', family: 'us_vol', toBase: 48},
  g: {canonical: 'g', family: 'metric_mass', toBase: 1},
  kg: {canonical: 'kg', family: 'metric_mass', toBase: 1000},
  ml: {canonical: 'ml', family: 'metric_vol', toBase: 1},
  l: {canonical: 'l', family: 'metric_vol', toBase: 1000},
  oz: {canonical: 'oz', family: 'imperial_mass', toBase: 1},
  lb: {canonical: 'lb', family: 'imperial_mass', toBase: 16},
};

export function normalizeUnit(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\.$/, '');
  if (!cleaned) return '';
  return UNIT_ALIASES[cleaned] ?? cleaned;
}

export function normalizeIngredientName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,;]+$/, '');
}

export function scaleAmount(
  amount: number,
  baseServings: number,
  targetServings: number,
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const safeBase = baseServings > 0 ? baseServings : 1;
  const safeTarget = targetServings > 0 ? targetServings : 1;
  const scaled = (amount * safeTarget) / safeBase;
  return Math.round(scaled * 1000) / 1000;
}

const FRACTION_CANDIDATES: Array<[number, string]> = [
  [1 / 8, '1/8'],
  [1 / 4, '1/4'],
  [1 / 3, '1/3'],
  [3 / 8, '3/8'],
  [1 / 2, '1/2'],
  [5 / 8, '5/8'],
  [2 / 3, '2/3'],
  [3 / 4, '3/4'],
  [7 / 8, '7/8'],
];

export function formatQuantity(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  const rounded = Math.round(value * 1000) / 1000;
  const whole = Math.floor(rounded);
  const remainder = rounded - whole;

  if (remainder < 0.03) {
    return whole === 0 ? '0' : String(whole);
  }
  if (remainder > 0.97) {
    return String(whole + 1);
  }

  let bestLabel: string | null = null;
  let bestDiff = 0.045;
  for (const [frac, label] of FRACTION_CANDIDATES) {
    const diff = Math.abs(remainder - frac);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestLabel = label;
    }
  }

  if (bestLabel) {
    return whole > 0 ? `${whole} ${bestLabel}` : bestLabel;
  }

  const fixed = Number(rounded.toFixed(1));
  return Number.isInteger(fixed) ? String(fixed) : fixed.toFixed(1);
}

export function formatUnitLabel(amount: number, unit: string): string {
  if (!unit) return '';
  const pluralMap: Record<string, string> = {
    cup: 'cups',
    clove: 'cloves',
    can: 'cans',
    slice: 'slices',
    sprig: 'sprigs',
    bunch: 'bunches',
    pinch: 'pinches',
    piece: 'pieces',
  };
  if (amount > 1.05 && pluralMap[unit]) {
    return pluralMap[unit];
  }
  return unit;
}

export function formatAmountWithUnit(amount: number, unit: string): string {
  if (amount <= 0) return unit || 'To taste';
  const qty = formatQuantity(amount);
  const u = formatUnitLabel(amount, unit);
  return u ? `${qty} ${u}` : qty;
}

function chooseBestDisplayUnit(
  family: UnitConversion['family'],
  baseTotal: number,
): {amount: number; unit: string} {
  if (family === 'us_vol') {
    if (baseTotal >= 24) return {amount: baseTotal / 48, unit: 'cup'};
    if (baseTotal >= 3) return {amount: baseTotal / 3, unit: 'tbsp'};
    return {amount: baseTotal, unit: 'tsp'};
  }
  if (family === 'metric_mass') {
    if (baseTotal >= 1000) return {amount: baseTotal / 1000, unit: 'kg'};
    return {amount: baseTotal, unit: 'g'};
  }
  if (family === 'metric_vol') {
    if (baseTotal >= 1000) return {amount: baseTotal / 1000, unit: 'l'};
    return {amount: baseTotal, unit: 'ml'};
  }
  if (baseTotal >= 16) return {amount: baseTotal / 16, unit: 'lb'};
  return {amount: baseTotal, unit: 'oz'};
}

function capitalizeDisplayName(name: string): string {
  if (!name) return '';
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function compileGroceryList(
  recipes: Recipe[],
  plannedMeals: PlannedMeal[],
  customItems: CustomGroceryItem[],
  checkedKeys: string[],
): GroceryEntry[] {
  const checkedSet = new Set(checkedKeys);
  const recipeMap = new Map(recipes.map((r) => [r.id, r]));

  interface Bucket {
    key: string;
    name: string;
    category: GroceryCategory;
    family: UnitConversion['family'] | null;
    unit: string;
    totalBaseAmount: number;
    sourcesByRecipe: Map<string, {recipeTitle: string; servings: number; count: number; amount: number; unit: string}>;
  }

  const buckets = new Map<string, Bucket>();

  for (const meal of plannedMeals) {
    const recipe = recipeMap.get(meal.recipeId);
    if (!recipe) continue;

    for (const ing of recipe.ingredients) {
      const normalizedName = normalizeIngredientName(ing.name);
      if (!normalizedName) continue;

      const normUnit = normalizeUnit(ing.unit);
      const conversion = CONVERTIBLE_UNITS[normUnit] ?? null;
      const scaledAmt = scaleAmount(ing.amount, recipe.baseServings, meal.servings);

      const bucketKey = conversion
        ? `${normalizedName}__family:${conversion.family}`
        : `${normalizedName}__unit:${normUnit}`;

      let bucket = buckets.get(bucketKey);
      if (!bucket) {
        bucket = {
          key: bucketKey,
          name: capitalizeDisplayName(ing.name.trim()),
          category: ing.category || 'Other',
          family: conversion ? conversion.family : null,
          unit: conversion ? '' : normUnit,
          totalBaseAmount: 0,
          sourcesByRecipe: new Map(),
        };
        buckets.set(bucketKey, bucket);
      }

      bucket.totalBaseAmount += conversion ? scaledAmt * conversion.toBase : scaledAmt;

      const sourceKey = `${recipe.id}__${normUnit}`;
      const existingSource = bucket.sourcesByRecipe.get(sourceKey);
      if (existingSource) {
        existingSource.servings += meal.servings;
        existingSource.count += 1;
        existingSource.amount += scaledAmt;
      } else {
        bucket.sourcesByRecipe.set(sourceKey, {
          recipeTitle: recipe.title,
          servings: meal.servings,
          count: 1,
          amount: scaledAmt,
          unit: normUnit,
        });
      }
    }
  }

  const compiled: GroceryEntry[] = [];

  for (const bucket of buckets.values()) {
    const resolved = bucket.family
      ? chooseBestDisplayUnit(bucket.family, bucket.totalBaseAmount)
      : {amount: Math.round(bucket.totalBaseAmount * 1000) / 1000, unit: bucket.unit};

    const sources: GrocerySource[] = Array.from(bucket.sourcesByRecipe.values()).map((s) => ({
      recipeTitle: s.recipeTitle,
      servings: s.servings,
      count: s.count,
      amountDisplay: formatAmountWithUnit(s.amount, s.unit),
    }));

    compiled.push({
      key: bucket.key,
      name: bucket.name,
      amount: Math.round(resolved.amount * 1000) / 1000,
      unit: resolved.unit,
      amountDisplay: formatAmountWithUnit(resolved.amount, resolved.unit),
      category: bucket.category,
      checked: checkedSet.has(bucket.key),
      isCustom: false,
      sources,
    });
  }

  for (const custom of customItems) {
    const normUnit = normalizeUnit(custom.unit);
    compiled.push({
      key: `custom:${custom.id}`,
      name: capitalizeDisplayName(custom.name.trim()),
      amount: custom.amount,
      unit: normUnit,
      amountDisplay: formatAmountWithUnit(custom.amount, normUnit),
      category: custom.category,
      checked: custom.checked,
      isCustom: true,
      customId: custom.id,
      sources: [],
    });
  }

  const categoryOrder = new Map(GROCERY_CATEGORIES.map((c, idx) => [c, idx]));

  compiled.sort((a, b) => {
    const catDiff = (categoryOrder.get(a.category) ?? 99) - (categoryOrder.get(b.category) ?? 99);
    if (catDiff !== 0) return catDiff;
    return a.name.localeCompare(b.name);
  });

  return compiled;
}

export function groupGroceryByCategory(
  entries: GroceryEntry[],
): Array<{category: GroceryCategory; items: GroceryEntry[]}> {
  const map = new Map<GroceryCategory, GroceryEntry[]>();
  for (const entry of entries) {
    const list = map.get(entry.category) ?? [];
    list.push(entry);
    map.set(entry.category, list);
  }
  return GROCERY_CATEGORIES.filter((cat) => (map.get(cat)?.length ?? 0) > 0).map((cat) => ({
    category: cat,
    items: map.get(cat)!,
  }));
}

export function formatGroceryListText(entries: GroceryEntry[], weekLabel: string): string {
  const groups = groupGroceryByCategory(entries);
  if (groups.length === 0) {
    return `Mise Grocery List (${weekLabel})\n\nNo items yet.`;
  }
  const lines: string[] = [`Mise Grocery List — ${weekLabel}`, ''];
  for (const group of groups) {
    lines.push(group.category);
    for (const item of group.items) {
      const box = item.checked ? '[x]' : '[ ]';
      const qty = item.amount > 0 ? `${item.amountDisplay} ` : '';
      lines.push(`${box} ${qty}${item.name}`);
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getMondayIso(reference: Date = new Date()): string {
  const d = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toIsoDate(d);
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function getWeekDates(weekStartIso: string): Array<{
  iso: string;
  weekdayShort: string;
  weekdayFull: string;
  dayNumber: number;
  monthShort: string;
}> {
  const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fullDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return Array.from({length: 7}, (_, i) => {
    const iso = addDaysIso(weekStartIso, i);
    const d = parseIsoDate(iso);
    return {
      iso,
      weekdayShort: shortDays[d.getDay()],
      weekdayFull: fullDays[d.getDay()],
      dayNumber: d.getDate(),
      monthShort: shortMonths[d.getMonth()],
    };
  });
}

export function formatWeekLabel(weekStartIso: string): string {
  const dates = getWeekDates(weekStartIso);
  const first = dates[0];
  const last = dates[6];
  if (first.monthShort === last.monthShort) {
    return `${first.monthShort} ${first.dayNumber} – ${last.dayNumber}`;
  }
  return `${first.monthShort} ${first.dayNumber} – ${last.monthShort} ${last.dayNumber}`;
}

export interface RecipeDraftValidation {
  title?: string;
  baseServings?: string;
  ingredients?: string;
  instructions?: string;
}

export function validateRecipeDraft(input: {
  title: string;
  baseServings: number;
  ingredients: Array<{name: string; amount: number}>;
  instructions: string[];
}): RecipeDraftValidation {
  const errors: RecipeDraftValidation = {};
  if (!input.title.trim()) {
    errors.title = 'Enter a recipe title.';
  }
  if (!Number.isFinite(input.baseServings) || input.baseServings < 1 || input.baseServings > 48) {
    errors.baseServings = 'Servings must be between 1 and 48.';
  }
  const validIngredients = input.ingredients.filter((i) => i.name.trim().length > 0 && i.amount > 0);
  if (validIngredients.length === 0) {
    errors.ingredients = 'Add at least one ingredient with an amount greater than 0.';
  }
  const validSteps = input.instructions.filter((s) => s.trim().length > 0);
  if (validSteps.length === 0) {
    errors.instructions = 'Add at least one preparation step.';
  }
  return errors;
}
