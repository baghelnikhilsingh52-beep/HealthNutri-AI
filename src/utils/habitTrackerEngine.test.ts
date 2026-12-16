import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLocalHabitPatternAnalysis,
  buildMergedHabitBuyCatalog,
  computeHabitDailyMetrics,
  computeSevenDayHabitSummary,
  createEmptyDailyHabitLog,
  DAILY_SUGAR_BENCHMARK_GRAMS,
  normalizeAiHabitSwapsResponse,
  resolveHabitSwapBuyFood,
  stepHabitCounter,
  toggleTeaSugarMode,
} from './habitTrackerEngine';

test('all 9 daily habit counters step cleanly within bounds and tea sugar toggle updates', () => {
  let log = createEmptyDailyHabitLog('2026-12-14');
  assert.equal(log.teaWithSugar, true);

  log = stepHabitCounter(log, 'teaCups', 2);
  log = stepHabitCounter(log, 'addedSugarTsp', 6);
  log = stepHabitCounter(log, 'coffeeCups', 1);
  log = stepHabitCounter(log, 'biscuitsCount', 4);
  log = stepHabitCounter(log, 'namkeenKatori', 2);
  log = stepHabitCounter(log, 'packagedJunkPackets', 1);
  log = stepHabitCounter(log, 'waterGlasses', 4);
  log = stepHabitCounter(log, 'fruitsServings', 1);
  log = stepHabitCounter(log, 'vegetablesKatori', 2);

  assert.equal(log.teaCups, 2);
  assert.equal(log.addedSugarTsp, 6);
  assert.equal(log.biscuitsCount, 4);
  assert.equal(log.waterGlasses, 4);

  // Decrementing below 0 clamps cleanly at 0
  log = stepHabitCounter(log, 'coffeeCups', -5);
  assert.equal(log.coffeeCups, 0);

  // Tea sugar toggle switches cleanly
  log = toggleTeaSugarMode(log, false);
  assert.equal(log.teaWithSugar, false);
});

test('computeHabitDailyMetrics calculates added sugar grams, biscuit maida/palm oil, namkeen sodium, and 250ml hydration', () => {
  let log = createEmptyDailyHabitLog('2026-12-14');
  log = stepHabitCounter(log, 'teaCups', 2); // 2 sugary chai = 10g estimated
  log = stepHabitCounter(log, 'addedSugarTsp', 6); // 6 tsp = 30g direct (> 25g benchmark)
  log = stepHabitCounter(log, 'biscuitsCount', 4); // 4 biscuits -> 26g maida, 7.2g palm oil
  log = stepHabitCounter(log, 'namkeenKatori', 1); // 1 katori -> 260mg sodium
  log = stepHabitCounter(log, 'waterGlasses', 5); // 5 * 250 = 1250 ml

  const metrics = computeHabitDailyMetrics(log, 10);
  assert.equal(metrics.directAddedSugarGrams, 30);
  assert.ok(metrics.directAddedSugarGrams > DAILY_SUGAR_BENCHMARK_GRAMS);
  assert.equal(metrics.sugarStatus, 'high');
  assert.equal(metrics.biscuitsMaidaGrams, 26);
  assert.equal(metrics.biscuitsPalmOilGrams, 7.2);
  assert.equal(metrics.namkeenSodiumMg, 260);
  assert.equal(metrics.waterMl, 1250);
  assert.equal(metrics.waterGoalMl, 2500);
  assert.equal(metrics.waterPercent, 50);
});

test('7-day summary & Smart Indian Habit Swaps detect sugary chai+biscuits, namkeen, and low water/veg with Buy List items', () => {
  let today = createEmptyDailyHabitLog('2026-12-14');
  today = stepHabitCounter(today, 'teaCups', 2);
  today = stepHabitCounter(today, 'biscuitsCount', 4);
  today = stepHabitCounter(today, 'namkeenKatori', 1);
  today = stepHabitCounter(today, 'waterGlasses', 3);
  today = stepHabitCounter(today, 'vegetablesKatori', 1);

  let yesterday = createEmptyDailyHabitLog('2026-12-13');
  yesterday = stepHabitCounter(yesterday, 'teaCups', 3);
  yesterday = stepHabitCounter(yesterday, 'biscuitsCount', 4);
  yesterday = stepHabitCounter(yesterday, 'waterGlasses', 5);

  const summary = computeSevenDayHabitSummary([today, yesterday]);
  assert.equal(summary.daysTracked, 2);
  assert.equal(summary.avgTeaCups, 2.5);
  assert.equal(summary.avgBiscuits, 4);
  assert.equal(summary.sugaryChaiDays, 2);

  const analysis = buildLocalHabitPatternAnalysis(today, [today, yesterday], {
    waterGoalGlasses: 8,
    dietPreference: 'vegetarian',
  });
  assert.ok(analysis.swaps.length >= 3);
  assert.ok(analysis.swaps.some((s) => s.swapTitle.includes('Roasted Makhana')));
  assert.ok(analysis.swaps.some((s) => s.swapTitle.includes('Roasted Peanuts')));
  assert.ok(analysis.swaps.some((s) => s.swapTitle.includes('Cucumber-Carrot Salad')));

  // Every suggested swap must map cleanly to a FoodEncyclopediaItem for Smart Buy List
  const catalog = buildMergedHabitBuyCatalog();
  for (const swap of analysis.swaps) {
    assert.ok(swap.buyOptions.length >= 1);
    for (const opt of swap.buyOptions) {
      const food = resolveHabitSwapBuyFood(opt, catalog);
      assert.ok(food.id.length > 0 && food.foodName.length > 0);
    }
  }
});

test('normalizeAiHabitSwapsResponse sanitizes AI JSON and guarantees valid Buy List options', () => {
  const emptyLog = createEmptyDailyHabitLog('2026-12-14');
  const fallback = buildLocalHabitPatternAnalysis(emptyLog, []);
  const normalized = normalizeAiHabitSwapsResponse(
    {
      patternHeadline: 'Evening sugary chai & biscuits spike refined carbs',
      patternInsights: ['Cutting 2 biscuits daily saves ~96 kcal and refined palm oil.'],
      swaps: [
        {
          triggerLabel: '2 Sugary Chai + 4 Biscuits',
          swapTitle: '1 Ginger Chai (half sugar) + Roasted Makhana',
          reason: 'Keeps crunch with zero maida and better satiety.',
          nutritionBenefit: 'High protein & fiber',
          severity: 'attention',
          buyItems: [{ label: 'Roasted Makhana', unitNote: '250g pack' }],
        },
      ],
    },
    fallback,
    [{ title: 'ICMR-NIN Dietary Guidelines', uri: 'https://www.nin.res.in/' }],
    true,
  );

  assert.equal(normalized.isAiGenerated, true);
  assert.equal(normalized.grounded, true);
  assert.equal(normalized.swaps.length, 1);
  assert.equal(normalized.swaps[0].buyOptions[0].foodId, 'dry_makhana');
  assert.equal(normalized.sources.length, 1);
});
