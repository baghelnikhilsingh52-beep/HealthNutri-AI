import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HEALTHY_AGEING_QUICK_CARDS,
  PLANNER_AGE_GROUPS,
  ROUTINE_PRESETS,
  SMART_FAMILY_PLATE_METHOD,
  SPECIALIZED_PLANNER_MODES,
  applyRoutineTimingsToWeeklyPlan,
  buildFamilySharedThaliGuide,
  buildHealthyAgeingEducationGuide,
  buildMonthlyFourWeekBlueprint,
  buildPlannerGrocerySummary,
  buildRegisteredDietitianSearchUrl,
  buildSpecializedWeeklyPlan,
  calculateFlexibleDailyTimings,
  extractPlanIngredientsForBuyList,
  getSwapMealAlternatives,
  inferDefaultAgeGroup,
  shouldHighlightClinicalDietitianCard,
} from './aiDailyPlannerEngine';
import { ALL_INDIA_CITIES } from './foodEncyclopediaEngine';
import { createDefaultWeeklyMealPlan } from './mealPlannerEngine';

test('PLANNER_AGE_GROUPS, ROUTINE_PRESETS, and all 10 SPECIALIZED_PLANNER_MODES are complete', () => {
  assert.equal(PLANNER_AGE_GROUPS.length, 4);
  assert.equal(ROUTINE_PRESETS.length, 4);
  assert.equal(SPECIALIZED_PLANNER_MODES.length, 10);

  const modeIds = SPECIALIZED_PLANNER_MODES.map((m) => m.id);
  assert.deepEqual(modeIds, [
    'daily',
    'weekly',
    'monthly',
    'grocery',
    'yoga',
    'gym',
    'vegetarian',
    'non_vegetarian',
    'family',
    'healthy_ageing',
  ]);

  assert.equal(inferDefaultAgeGroup(16), 'teen_student');
  assert.equal(inferDefaultAgeGroup(27), 'young_adult');
  assert.equal(inferDefaultAgeGroup(45), 'adult');
  assert.equal(inferDefaultAgeGroup(62), 'senior_55_plus');
});

test('calculateFlexibleDailyTimings spaces 8-step daily routine cleanly for standard and shift-worker schedules', () => {
  const early = calculateFlexibleDailyTimings('06:00', '22:00');
  assert.equal(early.wakeUp24, '06:00');
  assert.equal(early.morningHydration24, '06:15');
  assert.equal(early.breakfast24, '07:30');
  assert.ok(early.lunch24 > early.breakfast24);
  assert.ok(early.dinner24 > early.eveningSnack24);
  assert.ok(early.nightWindDown24 > early.dinner24);

  // Shift worker waking at 14:00 and sleeping at 06:00 wraps safely past midnight
  const shift = calculateFlexibleDailyTimings('14:00', '06:00');
  assert.equal(shift.wakeUp24, '14:00');
  assert.equal(shift.morningHydration24, '14:15');
  assert.equal(shift.breakfast24, '15:30');
  assert.match(shift.dinner24, /^0[2-4]:\d{2}$/);
  assert.match(shift.nightWindDown24, /^05:\d{2}$/);
});

test('applyRoutineTimingsToWeeklyPlan updates all 7 days while keeping alarm switches intact', () => {
  const starter = createDefaultWeeklyMealPlan('vegetarian');
  const updated = applyRoutineTimingsToWeeklyPlan(starter, {
    wakeTime24: '08:30',
    sleepTime24: '23:30',
  });

  const monBreakfast = updated.days.mon.slots.find((s) => s.slotId === 'breakfast');
  assert.equal(monBreakfast?.time24, '10:00');
  assert.equal(monBreakfast?.alarmEnabled, true);
});

test('buildSpecializedWeeklyPlan respects allergies (dairy, tree nuts, oxalate) and mode rules', () => {
  const starter = createDefaultWeeklyMealPlan('vegetarian');
  const riskProfile = {
    allergies: ['dairy_lactose', 'tree_nuts'] as Array<'dairy_lactose' | 'tree_nuts'>,
    customAllergies: [],
    dietaryCautions: ['oxalate_caution'] as Array<'oxalate_caution'>,
    updatedAtIso: new Date().toISOString(),
  };

  const { plan } = buildSpecializedWeeklyPlan({
    modeId: 'gym',
    routine: { ageGroup: 'young_adult', wakeTime24: '06:00', sleepTime24: '22:00' },
    dietPreference: 'vegetarian',
    riskProfile,
    existingPlan: starter,
  });

  const allDishes = Object.values(plan.days)
    .flatMap((d) => d.slots)
    .map((s) => s.dishName.toLowerCase());

  assert.ok(allDishes.every((d) => !d.includes('paneer') && !d.includes('almonds') && !d.includes('palak')));
});

test('getSwapMealAlternatives, 4-week Monthly, Family Thali, Healthy Ageing 55+, and Grocery Planner produce rich outputs', () => {
  const swaps = getSwapMealAlternatives({
    slotId: 'breakfast',
    currentDish: 'Vegetable Poha with Roasted Peanuts',
    modeId: 'yoga',
    dietPreference: 'vegetarian',
  });
  assert.ok(swaps.length >= 3);
  assert.ok(swaps.every((s) => s.dishName !== 'Vegetable Poha with Roasted Peanuts'));

  const monthly = buildMonthlyFourWeekBlueprint('vegetarian', 'adult');
  assert.equal(monthly.length, 4);
  assert.equal(monthly[0].weekNumber, 1);
  assert.equal(monthly[3].weekNumber, 4);

  const family = buildFamilySharedThaliGuide('vegetarian');
  assert.equal(family.length, 4);
  assert.ok(family.every((f) => f.kidsAdaptation && f.adultsAdaptation && f.eldersAdaptation));

  const ageing = buildHealthyAgeingEducationGuide('vegetarian');
  assert.equal(ageing.pillars.length, 4);
  assert.equal(ageing.sampleGentleDay.length, 6);
  assert.match(ageing.educationalNote, /doctor|dietitian/i);

  const bhopal = ALL_INDIA_CITIES.find((c) => c.city === 'Bhopal') ?? ALL_INDIA_CITIES[0];
  const weeklyGrocery = buildPlannerGrocerySummary({
    timeframe: 'weekly',
    dietPreference: 'vegetarian',
    city: bhopal,
    communityPrices: {},
  });
  const monthlyGrocery = buildPlannerGrocerySummary({
    timeframe: 'monthly',
    dietPreference: 'vegetarian',
    city: bhopal,
    communityPrices: {},
  });
  assert.ok(weeklyGrocery.items.length >= 8);
  assert.ok(monthlyGrocery.totalEstimatedInr > weeklyGrocery.totalEstimatedInr * 3);
});

test('SMART_FAMILY_PLATE_METHOD and HEALTHY_AGEING_QUICK_CARDS cover all required educational topics', () => {
  assert.match(SMART_FAMILY_PLATE_METHOD.baseMealFormula, /Dal/i);
  assert.match(SMART_FAMILY_PLATE_METHOD.baseMealFormula, /Sabzi/i);
  assert.match(SMART_FAMILY_PLATE_METHOD.baseMealFormula, /Roti/i);
  assert.equal(SMART_FAMILY_PLATE_METHOD.adjustments.length, 3);
  assert.deepEqual(
    SMART_FAMILY_PLATE_METHOD.adjustments.map((a) => a.id),
    ['teens', 'adults', 'seniors'],
  );

  assert.equal(HEALTHY_AGEING_QUICK_CARDS.length, 5);
  const combined = HEALTHY_AGEING_QUICK_CARDS.map((c) => `${c.title} ${c.examples.join(' ')}`).join(
    ' ',
  );
  assert.match(combined, /Khichdi/i);
  assert.match(combined, /Muscle/i);
  assert.match(combined, /Calcium/i);
  assert.match(combined, /Hydration/i);
  assert.match(combined, /Salt/i);
});

test('extractPlanIngredientsForBuyList works across Daily, Weekly, Monthly, and Family plans while respecting allergies', () => {
  const starter = createDefaultWeeklyMealPlan('vegetarian');
  const monthly = buildMonthlyFourWeekBlueprint('vegetarian', 'adult');
  const family = buildFamilySharedThaliGuide('vegetarian');

  const dailyItems = extractPlanIngredientsForBuyList({
    plan: starter,
    selectedDateKey: '2026-12-15',
    modeId: 'daily',
    dietPreference: 'vegetarian',
  });
  assert.ok(dailyItems.length >= 3);

  const weeklyNoDairy = extractPlanIngredientsForBuyList({
    plan: starter,
    selectedDateKey: '2026-12-15',
    modeId: 'weekly',
    dietPreference: 'vegetarian',
    riskProfile: {
      allergies: ['dairy_lactose', 'tree_nuts'],
      customAllergies: [],
      dietaryCautions: [],
      updatedAtIso: new Date().toISOString(),
    },
  });
  assert.ok(weeklyNoDairy.length >= 4);
  assert.ok(
    weeklyNoDairy.every(
      (i) => !/curd|paneer|milk|almond/i.test(i.name),
    ),
  );

  const monthlyItems = extractPlanIngredientsForBuyList({
    plan: starter,
    selectedDateKey: '2026-12-15',
    modeId: 'monthly',
    dietPreference: 'vegetarian',
    monthWeeks: monthly,
  });
  assert.ok(monthlyItems.length >= 6);

  const familyItems = extractPlanIngredientsForBuyList({
    plan: starter,
    selectedDateKey: '2026-12-15',
    modeId: 'family',
    dietPreference: 'vegetarian',
    familyCards: family,
  });
  assert.ok(familyItems.length >= 5);
});

test('shouldHighlightClinicalDietitianCard and buildRegisteredDietitianSearchUrl behave accurately', () => {
  const baseline = shouldHighlightClinicalDietitianCard({
    activeMode: 'daily',
    ageGroup: 'young_adult',
  });
  assert.equal(baseline.highlighted, false);
  assert.equal(baseline.reasons.length, 0);

  const ageingTrigger = shouldHighlightClinicalDietitianCard({
    activeMode: 'healthy_ageing',
    ageGroup: 'senior_55_plus',
  });
  assert.equal(ageingTrigger.highlighted, true);
  assert.ok(ageingTrigger.reasons.some((r) => /Healthy Ageing/i.test(r)));

  const clinicalKeywordTrigger = shouldHighlightClinicalDietitianCard({
    activeMode: 'daily',
    ageGroup: 'adult',
    contextNotes: 'Need diet advice for pregnancy and thyroid control',
  });
  assert.equal(clinicalKeywordTrigger.highlighted, true);
  assert.ok(clinicalKeywordTrigger.reasons.some((r) => /pregnancy|diabetes|BP|thyroid/i.test(r)));

  const allergyTrigger = shouldHighlightClinicalDietitianCard({
    activeMode: 'weekly',
    ageGroup: 'young_adult',
    riskProfile: {
      allergies: ['peanuts'],
      customAllergies: [],
      dietaryCautions: ['high_sodium'],
      updatedAtIso: new Date().toISOString(),
    },
  });
  assert.equal(allergyTrigger.highlighted, true);
  assert.ok(allergyTrigger.reasons.length >= 2);

  const bhopalUrl = buildRegisteredDietitianSearchUrl('Bhopal, MP');
  assert.ok(bhopalUrl.startsWith('https://www.google.com/search?q='));
  assert.match(decodeURIComponent(bhopalUrl), /Registered Dietitian.*Bhopal, MP/i);
});

