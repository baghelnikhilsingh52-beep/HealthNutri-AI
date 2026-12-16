import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASELINE_KITCHEN_RECIPES,
  DEFAULT_PANTRY_SELECTION_IDS,
  HEALTHY_KITCHEN_SWAPS_CATALOG,
  PANTRY_GROUPS,
  PANTRY_INGREDIENTS,
  applyKitchenRecipeToWeeklyPlan,
  findLocalKitchenSwap,
  getVisiblePantryIngredients,
  matchPantryRecipes,
  normalizeKitchenRecipesResponse,
  normalizeKitchenSubstituteResponse,
  parseExtraHomeItems,
  resolveIngredientToBuyListEntry,
} from './kitchenAssistantEngine';
import { createDefaultWeeklyMealPlan } from './mealPlannerEngine';

test('getVisiblePantryIngredients hides Eggs for vegetarian/vegan and includes Eggs for eggetarian/non-veg', () => {
  const vegItems = getVisiblePantryIngredients('vegetarian');
  const veganItems = getVisiblePantryIngredients('vegan');
  const eggItems = getVisiblePantryIngredients('eggetarian');
  const nonVegItems = getVisiblePantryIngredients('non_vegetarian');

  assert.equal(vegItems.some((i) => i.id === 'eggs'), false);
  assert.equal(veganItems.some((i) => i.id === 'eggs'), false);
  assert.equal(eggItems.some((i) => i.id === 'eggs'), true);
  assert.equal(nonVegItems.some((i) => i.id === 'eggs'), true);
  assert.ok(PANTRY_INGREDIENTS.length >= 30);
  assert.equal(PANTRY_GROUPS.length, 9);
});

test('parseExtraHomeItems splits comma/slash Hinglish entries cleanly', () => {
  const parsed = parseExtraHomeItems('methi, bacha hua chawal / dahi; nimbu');
  assert.deepEqual(parsed, ['methi', 'bacha hua chawal', 'dahi', 'nimbu']);
});

test('matchPantryRecipes returns 4 authentic Indian recipes highlighting used vs missing ingredients', () => {
  const recipes = matchPantryRecipes({
    selectedPantryIds: DEFAULT_PANTRY_SELECTION_IDS,
    extraItemsText: 'methi, nimbu',
    mealFilter: 'all',
    dietPreference: 'vegetarian',
    limit: 4,
  });

  assert.equal(recipes.length, 4);
  assert.equal(
    recipes.every((r) => r.dietTag === 'veg'),
    true,
    'Vegetarian diet should never return egg/non-veg dishes',
  );
  assert.equal(recipes[0].usedIngredients.length >= 3, true);
  assert.equal(recipes[0].steps.length >= 3, true);
  assert.equal(recipes[0].bodySystems.length >= 1, true);
  assert.ok(recipes[0].bestTimeToEat.length > 0);
});

test('matchPantryRecipes includes Egg Bhurji for eggetarian selecting eggs and high_protein filter', () => {
  const recipes = matchPantryRecipes({
    selectedPantryIds: ['eggs', 'palak_greens', 'tamatar_pyaz', 'atta'],
    extraItemsText: '',
    mealFilter: 'high_protein',
    dietPreference: 'eggetarian',
    limit: 4,
  });

  assert.equal(recipes.length, 4);
  assert.equal(
    recipes.some((r) => r.id === 'egg_palak_bhurji_roti'),
    true,
    'Egg Bhurji should be prioritized when eggs are selected',
  );
});

test('normalizeKitchenRecipesResponse sanitizes Gemini recipe JSON cleanly', () => {
  const normalized = normalizeKitchenRecipesResponse(
    [
      {
        titleEnglish: 'Palak Paneer Paratha + Dahi',
        titleHindi: 'पालक पनीर पराठा + दही',
        prepCookTime: '20 mins',
        cookingStyle: 'tawa roasted',
        suggestedSlotId: 'breakfast',
        usedIngredients: ['Atta', 'Palak', 'Paneer', 'Curd'],
        missingIngredients: ['Roasted Jeera'],
        steps: ['Knead dough with palak.', 'Stuff spiced paneer and roast on tawa.'],
        calories: 410,
        protein: 21,
        carbs: 48,
        fat: 14,
        fiber: 8.5,
        sugar: 4,
        bodySystems: ['Muscle', 'Bones', 'InvalidSystem'],
        bestTimeToEat: 'Breakfast (8–10 AM)',
        nutritionNote: 'Rich in iron, calcium and complete protein.',
      },
    ],
    'breakfast',
  );

  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].cookingStyle, 'Tawa Roasted');
  assert.deepEqual(normalized[0].bodySystems, ['Muscle', 'Bones']);
  assert.equal(normalized[0].isLiveAi, true);
});

test('resolveIngredientToBuyListEntry matches Encyclopedia foods and safely synthesizes unlisted groceries', () => {
  const known = resolveIngredientToBuyListEntry('Fresh Paneer (80g grated)');
  assert.ok(known.food.foodName.toLowerCase().includes('paneer'));

  const unlisted = resolveIngredientToBuyListEntry('Kala Namak Special Blend');
  assert.equal(unlisted.food.foodName, 'Kala Namak Special Blend');
  assert.ok(unlisted.food.id.startsWith('kitchen_buy_'));
});

test('applyKitchenRecipeToWeeklyPlan updates exact day and slot while preserving alarms and other slots', () => {
  const starterPlan = createDefaultWeeklyMealPlan('vegetarian');
  const [recipe] = matchPantryRecipes({
    selectedPantryIds: DEFAULT_PANTRY_SELECTION_IDS,
    extraItemsText: '',
    mealFilter: 'lunch',
    dietPreference: 'vegetarian',
    limit: 1,
  });

  const beforeBreakfast = starterPlan.days.wed.slots.find((s) => s.slotId === 'breakfast')?.dishName;
  const updated = applyKitchenRecipeToWeeklyPlan(starterPlan, recipe, 'wed', 'lunch');
  const wedLunch = updated.days.wed.slots.find((s) => s.slotId === 'lunch');
  const afterBreakfast = updated.days.wed.slots.find((s) => s.slotId === 'breakfast')?.dishName;

  assert.equal(wedLunch?.dishName, recipe.titleEnglish);
  assert.equal(wedLunch?.calories, Math.round(recipe.calories));
  assert.equal(wedLunch?.protein, Math.round(recipe.protein));
  assert.equal(afterBreakfast, beforeBreakfast);
});

test('Healthy Kitchen Swaps catalog covers all requested ingredients and normalizes Gemini swaps', () => {
  assert.equal(HEALTHY_KITCHEN_SWAPS_CATALOG.length >= 6, true);
  assert.ok(findLocalKitchenSwap('maida'));
  assert.ok(findLocalKitchenSwap('white sugar'));
  assert.ok(findLocalKitchenSwap('mayo'));
  assert.ok(findLocalKitchenSwap('white rice'));
  assert.ok(findLocalKitchenSwap('namkeen'));

  const aiSwap = normalizeKitchenSubstituteResponse(
    {
      originalIngredient: 'Instant Noodles',
      originalHindi: 'इंस्टेंट नूडल्स',
      originalSummary: 'Refined maida + high sodium tastemaker',
      alternatives: [
        {
          name: 'Whole Wheat Veg Vermicelli (Sevaiyan)',
          hindiName: 'गेहूँ वेज सेवइयां',
          whyBetter: 'Whole grain fiber with fresh veggies and 60% less sodium.',
          macroDiffBadges: ['+5g Fiber', '-450mg Sodium'],
          usageTip: 'Dry-roast whole wheat sevaiyan and cook with carrots, peas & jeera.',
          buyQuery: 'Daliya',
          caloriesDeltaLabel: '-95 kcal / bowl',
          fiberDeltaLabel: '+5g Fiber',
        },
      ],
    },
    'Instant Noodles',
  );

  assert.ok(aiSwap);
  assert.equal(aiSwap?.alternatives.length, 1);
  assert.equal(aiSwap?.isLiveAi, true);
});

test('30+ Indian recipes catalog returns 4-6 recipes with photoUrl and YouTube recipe URL for Dry Veg & Masale', () => {
  assert.ok(
    BASELINE_KITCHEN_RECIPES.length >= 30,
    `Expected >=30 recipes, got ${BASELINE_KITCHEN_RECIPES.length}`,
  );

  const matched = matchPantryRecipes({
    selectedPantryIds: ['dry_mangodi_badi', 'kasuri_methi', 'aloo', 'masale_tadka', 'atta'],
    extraItemsText: 'lal mirch, jeera',
    mealFilter: 'all',
    dietPreference: 'vegetarian',
  });

  assert.ok(matched.length >= 4 && matched.length <= 6);
  for (const r of matched) {
    assert.ok(r.photoUrl.startsWith('https://'));
    assert.ok(r.youtubeUrl.startsWith('https://www.youtube.com/results?search_query='));
    assert.ok(r.steps.length >= 3);
  }
});
