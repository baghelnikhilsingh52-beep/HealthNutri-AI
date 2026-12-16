import test from 'node:test';
import assert from 'node:assert/strict';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData.ts';
import {
  BODY_NUTRITION_SAFETY_BANNER,
  BODY_NUTRITION_SYSTEMS,
  filterBodySystems,
  getBodySystemByCode,
  resolveRecommendedFoodsForSystem,
} from './bodyNutritionSystem.ts';

test('BODY_NUTRITION_SYSTEMS defines all 8 body systems A through H in exact order', () => {
  assert.equal(BODY_NUTRITION_SYSTEMS.length, 8);
  assert.deepEqual(
    BODY_NUTRITION_SYSTEMS.map((s) => s.code),
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
  );
  assert.equal(getBodySystemByCode('A').title, 'Skin Nutrition');
  assert.equal(getBodySystemByCode('C').title, 'Liver Health');
  assert.equal(getBodySystemByCode('H').title, 'Muscle & Recovery Nutrition');
});

test('every recommendedFoodId across all 8 body systems resolves to a real Module 2 encyclopedia food', () => {
  for (const system of BODY_NUTRITION_SYSTEMS) {
    const resolved = resolveRecommendedFoodsForSystem(system, FOOD_ENCYCLOPEDIA_ITEMS);
    assert.equal(
      resolved.length,
      system.recommendedFoodIds.length,
      `System ${system.code} (${system.title}) has unresolved food IDs`,
    );
    assert.ok(resolved.length >= 6, `System ${system.code} should link at least 6 Indian foods`);
  }
});

test('Liver Health explicitly enforces the critical no-detox and no-cure scientific rule', () => {
  const liver = getBodySystemByCode('C');
  assert.ok(liver.specialSafetyNote);
  assert.match(liver.specialSafetyNote, /no single food, herb.*detox.*cure liver disease/i);
  assert.ok(liver.harmOrLimitList.some((line) => /alcohol/i.test(line)));
  assert.ok(liver.harmOrLimitList.some((line) => /sugar/i.test(line)));
});

test('permanent non-medical safety banner matches required wording and all systems include nutrients, limits, and Q&A chips', () => {
  assert.ok(BODY_NUTRITION_SAFETY_BANNER.includes('Educational Nutrition Guidance Only'));
  assert.ok(
    BODY_NUTRITION_SAFETY_BANNER.includes(
      'We do NOT provide medicines, prescriptions, or disease cures',
    ),
  );
  assert.ok(BODY_NUTRITION_SAFETY_BANNER.includes('consult a qualified doctor directly'));

  for (const system of BODY_NUTRITION_SYSTEMS) {
    assert.ok(system.nutrients.length >= 4, `System ${system.code} needs nutrient role cards`);
    assert.ok(system.harmOrLimitList.length >= 3, `System ${system.code} needs limit bullets`);
    assert.ok(system.quickQuestions.length >= 3, `System ${system.code} needs Q&A chips`);
  }
});

test('filterBodySystems matches by organ name, nutrient, or linked Indian food', () => {
  const vitCMatches = filterBodySystems('Vitamin C', FOOD_ENCYCLOPEDIA_ITEMS);
  assert.ok(vitCMatches.some((s) => s.code === 'A'));

  const ragiMatches = filterBodySystems('Ragi', FOOD_ENCYCLOPEDIA_ITEMS);
  assert.ok(ragiMatches.some((s) => s.code === 'E'));

  const chaasMatches = filterBodySystems('Chaas', FOOD_ENCYCLOPEDIA_ITEMS);
  assert.ok(chaasMatches.some((s) => s.code === 'F'));
});
