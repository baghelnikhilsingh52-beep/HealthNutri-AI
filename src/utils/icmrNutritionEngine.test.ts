import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeScannedMeal,
  computeSingleItemNutrition,
  createSampleIndianThaliItems,
} from './icmrNutritionEngine';

test('ICMR-NIN exact benchmark values match for Roti, Roti+Ghee, Moong Dal, Aloo Sabzi, Curd, Salad', () => {
  const thali = createSampleIndianThaliItems();

  // 1 Medium Whole Wheat Roti (35g, without ghee): 104 kcal | 3.4g P | 19.7g C | 0.6g F | 3.0g Fiber
  const singleRoti = computeSingleItemNutrition({ ...thali[0], quantity: 1, cookingStyle: 'low_oil' });
  assert.equal(singleRoti.calories, 104);
  assert.equal(singleRoti.protein, 3.4);
  assert.equal(singleRoti.carbs, 19.7);
  assert.equal(singleRoti.fats, 0.6);
  assert.equal(singleRoti.fiber, 3.0);

  // + 1 tsp Ghee on Roti (+5g): +45 kcal | +5.0g Fat
  const rotiWithGhee = computeSingleItemNutrition({ ...thali[0], quantity: 1, cookingStyle: 'with_ghee' });
  assert.equal(rotiWithGhee.calories, 149);
  assert.equal(rotiWithGhee.fats, 5.6);

  // Aloo Sabzi (150g katori, medium oil): 165 kcal | 2.8g P | 24.5g C | 6.4g F | 3.1g Fiber
  const sabzi = computeSingleItemNutrition(thali[1]);
  assert.equal(sabzi.calories, 165);
  assert.equal(sabzi.protein, 2.8);
  assert.equal(sabzi.carbs, 24.5);
  assert.equal(sabzi.fats, 6.4);
  assert.equal(sabzi.fiber, 3.1);

  // Moong Dal (150g katori, medium tadka): 148 kcal | 8.6g P | 21.0g C | 3.2g F | 4.5g Fiber
  const dal = computeSingleItemNutrition(thali[2]);
  assert.equal(dal.calories, 148);
  assert.equal(dal.protein, 8.6);
  assert.equal(dal.carbs, 21.0);
  assert.equal(dal.fats, 3.2);
  assert.equal(dal.fiber, 4.5);

  // Plain Curd (100g katori): 62 kcal | 3.5g P | 4.7g C | 3.1g F | 120mg Calcium
  const curd = computeSingleItemNutrition(thali[3]);
  assert.equal(curd.calories, 62);
  assert.equal(curd.protein, 3.5);
  assert.equal(curd.carbs, 4.7);
  assert.equal(curd.fats, 3.1);
  assert.equal(curd.calciumMg, 120);

  // Cucumber + Tomato Salad (100g plate): 22 kcal | 1.0g P | 4.2g C | 0.2g F | 1.5g Fiber
  const salad = computeSingleItemNutrition(thali[4]);
  assert.equal(salad.calories, 22);
  assert.equal(salad.protein, 1.0);
  assert.equal(salad.carbs, 4.2);
  assert.equal(salad.fats, 0.2);
  assert.equal(salad.fiber, 1.5);
});

test('Sample Indian Thali analysis recalculates deterministically when portions or cooking style change', () => {
  const thali = createSampleIndianThaliItems();
  const baseAnalysis = analyzeScannedMeal(thali, 'improve_nutrition');

  // 3*104 + 165 + 148 + 62 + 22 = 709 kcal
  assert.equal(baseAnalysis.totalCalories, 709);
  assert.ok(baseAnalysis.healthScore >= 8.0 && baseAnalysis.healthScore <= 9.6);
  assert.ok(baseAnalysis.bodyBenefits.length >= 4);
  assert.ok(baseAnalysis.strengths.length >= 1);
  assert.ok(baseAnalysis.gaps.length >= 1);
  assert.match(baseAnalysis.wellnessNote, /good.*bad/i);

  // Adding ghee to all 3 rotis adds exactly 3 * 45 = +135 kcal and +15g fat
  const withGheeThali = thali.map((item, idx) =>
    idx === 0 ? { ...item, cookingStyle: 'with_ghee' as const } : item,
  );
  const gheeAnalysis = analyzeScannedMeal(withGheeThali, 'improve_nutrition');
  assert.equal(gheeAnalysis.totalCalories, 709 + 135);
  assert.equal(Math.round((gheeAnalysis.totalFats - baseAnalysis.totalFats) * 10) / 10, 15.0);

  // Changing dal from medium to large (1.35x) increases protein & fiber cleanly
  const largeDalThali = thali.map((item, idx) =>
    idx === 2 ? { ...item, portionSize: 'large' as const } : item,
  );
  const largeDalAnalysis = analyzeScannedMeal(largeDalThali);
  assert.ok(largeDalAnalysis.totalProtein > baseAnalysis.totalProtein);
  assert.ok(largeDalAnalysis.micronutrients.fiber > baseAnalysis.micronutrients.fiber);
});

test('customGrams overrides preset multipliers for exact per-item gram precision scaling', () => {
  const thali = createSampleIndianThaliItems();
  const curd = thali[3]; // 100g base, 62 kcal, 3.5g P, 120mg Ca
  const doubled = computeSingleItemNutrition({ ...curd, customGrams: 200 });
  assert.equal(doubled.effectiveGrams, 200);
  assert.equal(doubled.calories, 124);
  assert.equal(doubled.protein, 7.0);
  assert.equal(doubled.calciumMg, 240);
});
