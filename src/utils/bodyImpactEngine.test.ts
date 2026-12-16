import assert from 'node:assert/strict';
import test from 'node:test';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData.ts';
import {
  BODY_GOAL_FILTER_OPTIONS,
  buildFoodDetailBodyImpact,
  doesFoodMatchBodyGoal,
  evaluateScannedMealBodyImpact,
  getFoodBodyGoals,
  SCANNER_MEDICAL_SAFETY_NOTE,
} from './bodyImpactEngine.ts';
import { computeAdjustedNutrition, filterEncyclopediaFoods } from './foodEncyclopediaEngine.ts';
import { analyzeScannedMeal, type ScannedFoodItem } from './icmrNutritionEngine.ts';

const HIGH_SODIUM_FRIED_ITEM: ScannedFoodItem = {
  id: 'test_samosa_1',
  category: 'Snack',
  name: 'Aloo Samosa',
  unitLabel: 'piece',
  baseGrams: 120,
  quantity: 2,
  portionSize: 'large',
  cookingStyle: 'deep_fried',
  baselineCookingStyle: 'deep_fried',
  baseNutrients: {
    calories: 260,
    protein: 4.5,
    carbs: 31,
    fats: 13.5,
    fiber: 1.0,
    sugar: 1.5,
    calciumMg: 22,
    ironMg: 1.1,
    potassiumMg: 190,
    sodiumMg: 460,
  },
};

const BALANCED_THALI_ITEMS: ScannedFoodItem[] = [
  {
    id: 'test_dal',
    category: 'Dal',
    name: 'Moong Dal',
    unitLabel: 'katori',
    baseGrams: 150,
    quantity: 1,
    portionSize: 'medium',
    cookingStyle: 'low_oil',
    baselineCookingStyle: 'low_oil',
    baseNutrients: {
      calories: 148,
      protein: 14,
      carbs: 21,
      fats: 2.5,
      fiber: 6.5,
      sugar: 1.5,
      calciumMg: 45,
      ironMg: 2.8,
      potassiumMg: 420,
      sodiumMg: 210,
    },
  },
  {
    id: 'test_curd',
    category: 'Dairy',
    name: 'Plain Curd (Dahi)',
    unitLabel: 'katori',
    baseGrams: 120,
    quantity: 1,
    portionSize: 'medium',
    cookingStyle: 'low_oil',
    baselineCookingStyle: 'low_oil',
    baseNutrients: {
      calories: 74,
      protein: 4.5,
      carbs: 5.5,
      fats: 3.2,
      fiber: 0,
      sugar: 4.5,
      calciumMg: 150,
      ironMg: 0.1,
      potassiumMg: 185,
      sodiumMg: 55,
    },
  },
];

test('evaluateScannedMealBodyImpact returns 2-4 body system pills and safety note for balanced meals', () => {
  const analysis = analyzeScannedMeal(BALANCED_THALI_ITEMS, 'improve_nutrition');
  const impact = evaluateScannedMealBodyImpact(analysis);

  assert.ok(
    impact.supportedSystems.length >= 2 && impact.supportedSystems.length <= 4,
    `Expected 2-4 supported systems, got ${impact.supportedSystems.length}`,
  );
  assert.equal(impact.harmAlerts.length, 0, 'Balanced low-oil meal should have zero harm alerts');
  assert.equal(impact.safetyNote, SCANNER_MEDICAL_SAFETY_NOTE);
  assert.ok(
    impact.supportedSystems.some((s) => s.goalTag === 'Muscle' || s.goalTag === 'Digestion'),
    'Balanced dal + curd meal should support Muscle or Digestion',
  );
});

test('evaluateScannedMealBodyImpact automatically flags High Sodium, Fried Oil, and Low Fiber', () => {
  const analysis = analyzeScannedMeal([HIGH_SODIUM_FRIED_ITEM], 'maintain_wellness');
  const impact = evaluateScannedMealBodyImpact(analysis);

  assert.ok(impact.harmAlerts.length >= 1, 'Expected at least 1 harm alert for deep-fried high-sodium snack');
  assert.ok(
    impact.harmAlerts.some(
      (a) => a.headline.toLowerCase().includes('sodium') && a.headline.toLowerCase().includes('fried'),
    ),
    'Expected combined High Sodium & Fried Oil alert',
  );
  assert.ok(
    impact.harmAlerts.some((a) => a.flag === 'Low Fiber'),
    'Expected Low Fiber alert when calories >= 220 and fiber < 3g',
  );
});

test('evaluateScannedMealBodyImpact strips unsafe cure/detox claims from AI hints', () => {
  const analysis = analyzeScannedMeal(BALANCED_THALI_ITEMS);
  const impact = evaluateScannedMealBodyImpact(analysis, {
    bodySystemsSupported: [
      { system: 'Liver Detox Cure', reason: 'Cures fatty liver overnight' },
      { system: 'Skin & Immunity', reason: 'Antioxidants support normal skin barrier.' },
    ],
  });

  assert.equal(
    impact.supportedSystems.some((s) => /cure|detox/i.test(`${s.system} ${s.reason}`)),
    false,
    'Must strip cure/detox claims from AI hints',
  );
  assert.ok(
    impact.supportedSystems.some((s) => s.system === 'Skin & Immunity'),
    'Safe educational AI hint should be preserved',
  );
});

test('getFoodBodyGoals and BODY_GOAL_FILTER_OPTIONS cover all 8 body goals across the Encyclopedia', () => {
  assert.deepEqual(BODY_GOAL_FILTER_OPTIONS, [
    'All',
    'Skin',
    'Hair',
    'Liver',
    'Heart',
    'Bones',
    'Digestion',
    'Brain',
    'Muscle',
  ]);

  for (const goal of BODY_GOAL_FILTER_OPTIONS) {
    if (goal === 'All') continue;
    const matched = FOOD_ENCYCLOPEDIA_ITEMS.filter((item) => doesFoodMatchBodyGoal(item, goal));
    assert.ok(matched.length >= 5, `Expected at least 5 encyclopedia foods for ${goal}, got ${matched.length}`);
  }

  // Every food has at least 1 Body Goal badge
  for (const item of FOOD_ENCYCLOPEDIA_ITEMS) {
    const goals = getFoodBodyGoals(item);
    assert.ok(goals.length >= 1, `${item.foodName} should have at least 1 Body Goal badge`);
  }
});

test('buildFoodDetailBodyImpact dynamically flags Fried preparation vs Raw preparation', () => {
  const amla = FOOD_ENCYCLOPEDIA_ITEMS.find((f) => f.id === 'fruit_amla');
  assert.ok(amla, 'Expected fruit_amla in catalog');

  const rawAdj = computeAdjustedNutrition(amla, '100g', 'Raw');
  const rawProfile = buildFoodDetailBodyImpact(amla, rawAdj, 'Raw');
  assert.ok(rawProfile.supportedGoals.includes('Skin'));
  assert.equal(rawProfile.watchOutAlert, null);

  const friedAdj = computeAdjustedNutrition(amla, '100g', 'Fried');
  const friedProfile = buildFoodDetailBodyImpact(amla, friedAdj, 'Fried');
  assert.ok(friedProfile.watchOutAlert !== null, 'Switching to Fried must show a watch-out alert');
  assert.ok(
    friedProfile.whatCouldHarmOrConsider.some((c) => /deep-fried/i.test(c)),
    'Considerations must explain raw vs fried impact',
  );
});

test('filterEncyclopediaFoods filters cleanly by bodyGoal', () => {
  const boneFoods = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
    query: '',
    letter: 'All',
    category: 'All 8 Categories',
    region: 'All',
    bodyGoal: 'Bones',
  });
  assert.ok(boneFoods.length >= 5);
  assert.ok(boneFoods.some((f) => f.id === 'grain_ragi_roti' || f.id === 'dry_sesame'));
});
