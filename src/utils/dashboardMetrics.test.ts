import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTueToMonWeek,
  computeHydrationProgress,
  computeMicronutrientProgress,
  computeStreakCount,
  computeSugarStatus,
} from './dashboardMetrics';

test('buildTueToMonWeek builds exact Tue..Mon 7-day strip with padded dates and future flags', () => {
  // Sunday, Dec 13, 2026 -> Tue 08 .. Sun 13 (today) .. Mon 14 (future)
  const sunDec13 = new Date(2026, 11, 13, 10, 30, 0);
  const week = buildTueToMonWeek(sunDec13);

  assert.equal(week.length, 7);
  assert.deepEqual(
    week.map((w) => `${w.dayShort} ${w.dayNumPadded}`),
    ['Tue 08', 'Wed 09', 'Thu 10', 'Fri 11', 'Sat 12', 'Sun 13', 'Mon 14'],
  );
  assert.equal(week[5].isToday, true);
  assert.equal(week[5].isFuture, false);
  assert.equal(week[6].isFuture, true);
  assert.equal(week[0].isFuture, false);
});

test('computeMicronutrientProgress computes Fiber, Calcium, Iron, Potassium, Sodium accurately', () => {
  const rows = computeMicronutrientProgress(
    {
      fiber: 30,
      calciumMg: 500,
      ironMg: 4.5,
      potassiumMg: 1750,
      sodiumMg: 2600,
    },
    { fiberGrams: 30 },
  );

  assert.equal(rows.length, 5);
  assert.equal(rows[0].status, 'Goal met');
  assert.equal(rows[0].percent, 100);
  assert.equal(rows[1].percent, 50);
  assert.equal(rows[1].status, 'On track');
  assert.equal(rows[2].status, 'Low');
  assert.equal(rows[4].status, 'High');
});

test('computeHydrationProgress and computeSugarStatus enforce healthy thresholds', () => {
  const hyd0 = computeHydrationProgress(0);
  assert.equal(hyd0.mlConsumed, 0);
  assert.equal(hyd0.statusText, 'Start hydrating');

  const hyd8 = computeHydrationProgress(8);
  assert.equal(hyd8.mlConsumed, 2000);
  assert.equal(hyd8.ratio, 1);
  assert.equal(hyd8.statusText, 'Daily goal met');

  const sugarLow = computeSugarStatus(6);
  assert.equal(sugarLow.status, 'Low & clean');
  assert.equal(sugarLow.remainingG, 19);

  const sugarHigh = computeSugarStatus(28);
  assert.equal(sugarHigh.status, 'Limit reached');
  assert.equal(sugarHigh.remainingG, 0);
});

test('computeStreakCount returns 0 when unlogged and counts consecutive logged days', () => {
  const sunDec13 = new Date(2026, 11, 13);
  assert.equal(computeStreakCount(new Set(), sunDec13), 0);
  assert.equal(computeStreakCount(new Set(['2026-12-10']), sunDec13), 0);
  assert.equal(
    computeStreakCount(new Set(['2026-12-11', '2026-12-12', '2026-12-13']), sunDec13),
    3,
  );
  // Still counts active streak if logged yesterday even before logging today
  assert.equal(
    computeStreakCount(new Set(['2026-12-11', '2026-12-12']), sunDec13),
    2,
  );
});
