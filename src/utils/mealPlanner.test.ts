import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysIso,
  compileGroceryList,
  formatGroceryListText,
  formatQuantity,
  formatWeekLabel,
  getMondayIso,
  getWeekDates,
  scaleAmount,
  validateRecipeDraft,
} from './mealPlanner';
import type {CustomGroceryItem, PlannedMeal, Recipe} from '../types/mealPlanner';

test('formatQuantity converts decimals to crisp kitchen fractions', () => {
  assert.equal(formatQuantity(0.25), '1/4');
  assert.equal(formatQuantity(0.5), '1/2');
  assert.equal(formatQuantity(1.5), '1 1/2');
  assert.equal(formatQuantity(2.333), '2 1/3');
  assert.equal(formatQuantity(0.125), '1/8');
  assert.equal(formatQuantity(3), '3');
  assert.equal(formatQuantity(1.75), '1 3/4');
  assert.equal(formatQuantity(0.67), '2/3');
});

test('scaleAmount scales linearly with serving counts', () => {
  assert.equal(scaleAmount(1.5, 4, 8), 3);
  assert.equal(scaleAmount(2, 4, 2), 1);
  assert.equal(scaleAmount(1, 4, 6), 1.5);
  assert.equal(scaleAmount(0, 4, 8), 0);
});

test('compileGroceryList merges compatible units and scales per scheduled meal', () => {
  const recipes: Recipe[] = [
    {
      id: 'r1',
      title: 'Garlic Chicken',
      description: '',
      mealType: 'dinner',
      baseServings: 4,
      prepMinutes: 10,
      cookMinutes: 20,
      isFavorite: true,
      createdAt: '2026-12-01',
      ingredients: [
        {id: 'i1', amount: 2, unit: 'tbsp', name: 'olive oil', category: 'Pantry & Grains'},
        {id: 'i2', amount: 500, unit: 'g', name: 'chicken thighs', category: 'Proteins & Seafood'},
        {id: 'i3', amount: 3, unit: 'cloves', name: 'garlic', category: 'Produce'},
      ],
      instructions: ['Roast chicken.'],
    },
    {
      id: 'r2',
      title: 'Mediterranean Bowl',
      description: '',
      mealType: 'lunch',
      baseServings: 2,
      prepMinutes: 15,
      cookMinutes: 0,
      isFavorite: false,
      createdAt: '2026-12-01',
      ingredients: [
        {id: 'i4', amount: 3, unit: 'tsp', name: 'olive oil', category: 'Pantry & Grains'},
        {id: 'i5', amount: 1, unit: 'clove', name: 'garlic', category: 'Produce'},
        {id: 'i6', amount: 0.75, unit: 'kg', name: 'chicken thighs', category: 'Proteins & Seafood'},
      ],
      instructions: ['Assemble bowl.'],
    },
  ];

  const plannedMeals: PlannedMeal[] = [
    {id: 'p1', date: '2026-12-28', mealType: 'dinner', recipeId: 'r1', servings: 8}, // 2x: 4 tbsp oil, 1000 g chicken, 6 cloves garlic
    {id: 'p2', date: '2026-12-29', mealType: 'lunch', recipeId: 'r2', servings: 2}, // 1x: 3 tsp (=1 tbsp) oil, 0.75 kg chicken, 1 clove garlic
  ];

  const customItems: CustomGroceryItem[] = [
    {id: 'c1', name: 'sparkling water', amount: 1, unit: 'can', category: 'Other', checked: true},
  ];

  const list = compileGroceryList(recipes, plannedMeals, customItems, [
    'garlic__unit:clove',
  ]);

  const oil = list.find((e) => e.name.toLowerCase() === 'olive oil');
  assert.ok(oil);
  assert.equal(oil.amount, 5);
  assert.equal(oil.unit, 'tbsp');
  assert.equal(oil.amountDisplay, '5 tbsp');
  assert.equal(oil.sources.length, 2);

  const chicken = list.find((e) => e.name.toLowerCase() === 'chicken thighs');
  assert.ok(chicken);
  assert.equal(chicken.amount, 1.75);
  assert.equal(chicken.unit, 'kg');
  assert.equal(chicken.amountDisplay, '1 3/4 kg');

  const garlic = list.find((e) => e.name.toLowerCase() === 'garlic');
  assert.ok(garlic);
  assert.equal(garlic.amount, 7);
  assert.equal(garlic.amountDisplay, '7 cloves');
  assert.equal(garlic.checked, true);

  const water = list.find((e) => e.isCustom);
  assert.ok(water);
  assert.equal(water.checked, true);
  assert.equal(water.name, 'Sparkling water');

  const text = formatGroceryListText(list, 'Dec 28 – Jan 3');
  assert.match(text, /Produce/);
  assert.match(text, /\[x\] 7 cloves Garlic/);
  assert.match(text, /\[ \] 5 tbsp Olive oil/);
});

test('date helpers compute Monday start and 7-day cross-month labels', () => {
  // Dec 29, 2026 is a Tuesday
  const monday = getMondayIso(new Date(2026, 11, 29));
  assert.equal(monday, '2026-12-28');
  assert.equal(addDaysIso(monday, 6), '2027-01-03');
  const dates = getWeekDates(monday);
  assert.equal(dates.length, 7);
  assert.equal(dates[0].weekdayShort, 'Mon');
  assert.equal(dates[6].weekdayShort, 'Sun');
  assert.equal(formatWeekLabel(monday), 'Dec 28 – Jan 3');
});

test('validateRecipeDraft catches missing title, servings, ingredients, and steps', () => {
  const errors = validateRecipeDraft({
    title: '  ',
    baseServings: 0,
    ingredients: [{name: '', amount: 0}],
    instructions: ['   '],
  });
  assert.ok(errors.title);
  assert.ok(errors.baseServings);
  assert.ok(errors.ingredients);
  assert.ok(errors.instructions);

  const ok = validateRecipeDraft({
    title: 'Berry Oats',
    baseServings: 2,
    ingredients: [{name: 'oats', amount: 1}],
    instructions: ['Soak overnight.'],
  });
  assert.deepEqual(ok, {});
});
