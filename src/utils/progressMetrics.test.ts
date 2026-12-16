import assert from 'node:assert/strict';
import test from 'node:test';
import type { DailyIntake, WeightLogEntry } from '../types/nutriscan';
import {
  buildSunToSatStreakWeek,
  buildWeeklyNutritionSeries,
  calculateLiveBmi,
  computeExpenditureChanges,
  computeGoalProgressPercent,
  computeWeightChanges,
  evaluateEarnedBadges,
  filterWeightEntriesByTimeframe,
  kgToLbs,
  lbsToKg,
} from './progressMetrics';

test('kgToLbs and lbsToKg round-trip cleanly', () => {
  assert.equal(kgToLbs(70), 154.3);
  assert.equal(lbsToKg(154.3), 70);
});

test('buildSunToSatStreakWeek renders Sun..Sat and highlights logged dates', () => {
  const ref = new Date(2026, 11, 13); // Sunday Dec 13, 2026
  const dots = buildSunToSatStreakWeek(new Set(['2026-12-13', '2026-12-15']), ref);
  assert.equal(dots.length, 7);
  assert.deepEqual(
    dots.map((d) => d.label),
    ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  );
  assert.equal(dots[0].dateKey, '2026-12-13');
  assert.equal(dots[0].logged, true);
  assert.equal(dots[0].isToday, true);
  assert.equal(dots[2].logged, true);
  assert.equal(dots[1].logged, false);
});

test('computeGoalProgressPercent handles weight loss, weight gain, and clamping', () => {
  // Weight loss: 80 -> 70 (current 75 => 50%)
  assert.equal(computeGoalProgressPercent(80, 75, 70), 50);
  // Muscle gain: 60 -> 70 (current 64 => 40%)
  assert.equal(computeGoalProgressPercent(60, 64, 70), 40);
  // No change yet
  assert.equal(computeGoalProgressPercent(72, 72, 66), 0);
  // Exceeded target clamps to 100
  assert.equal(computeGoalProgressPercent(72, 65, 66), 100);
});

test('computeWeightChanges calculates 3d, 7d, 14d, 30d, 90d, and All Time deltas', () => {
  const ref = new Date(2026, 11, 13); // 2026-12-13
  const entries: WeightLogEntry[] = [
    { id: '1', dateKey: '2026-09-01', weightKg: 76.0, createdAt: '' },
    { id: '2', dateKey: '2026-12-05', weightKg: 73.2, createdAt: '' },
    { id: '3', dateKey: '2026-12-10', weightKg: 72.5, createdAt: '' },
    { id: '4', dateKey: '2026-12-13', weightKg: 71.8, createdAt: '' },
  ];

  const rows = computeWeightChanges(entries, 76.0, ref);
  assert.equal(rows.length, 6);
  const byLabel = Object.fromEntries(rows.map((r) => [r.label, r]));
  assert.equal(byLabel['3 day'].deltaKg, -0.7);
  assert.equal(byLabel['3 day'].direction, 'down');
  assert.equal(byLabel['7 day'].deltaKg, -1.4);
  assert.equal(byLabel['All Time'].deltaKg, -4.2);

  const filtered90 = filterWeightEntriesByTimeframe(entries, '90D', ref);
  assert.equal(filtered90.length, 3); // excludes 2026-09-01 (>90d ago)
});

test('evaluateEarnedBadges unlocks milestones accurately', () => {
  const empty = evaluateEarnedBadges({
    totalMealsLogged: 0,
    streakCount: 0,
    highestMealScore: 0,
    maxWaterGlasses: 0,
    weighInCount: 1,
    progressPhotoCount: 0,
  });
  assert.equal(empty.earnedCount, 0);

  const active = evaluateEarnedBadges({
    totalMealsLogged: 2,
    streakCount: 3,
    highestMealScore: 9.1,
    maxWaterGlasses: 8,
    weighInCount: 2,
    progressPhotoCount: 1,
  });
  assert.equal(active.earnedCount, 6);
});

test('buildWeeklyNutritionSeries and computeExpenditureChanges aggregate Sun-Sat accurately', () => {
  const ref = new Date(2026, 11, 16); // Wed Dec 16, 2026 (Sun is Dec 13)
  const makeDay = (
    dateKey: string,
    calories: number,
    protein: number,
    carbs: number,
    fats: number,
    burnedCalories: number,
  ): DailyIntake => ({
    dateKey,
    calories,
    protein,
    carbs,
    fats,
    fiber: 15,
    calciumMg: 300,
    ironMg: 5,
    potassiumMg: 1200,
    sodiumMg: 600,
    addedSugarG: 5,
    manualSugarG: 0,
    waterGlasses: 6,
    burnedCalories,
    scansUsed: 1,
    mealsLogged: [],
  });

  const dailyMap: Record<string, DailyIntake> = {
    '2026-12-13': makeDay('2026-12-13', 1800, 90, 220, 55, 450),
    '2026-12-15': makeDay('2026-12-15', 1400, 70, 170, 45, 350),
    '2026-12-08': makeDay('2026-12-08', 2000, 100, 240, 60, 250),
  };

  const thisWk = buildWeeklyNutritionSeries(dailyMap, 0, ref);
  assert.equal(thisWk.days.length, 7);
  assert.equal(thisWk.dailyAverageCalories, 1600);
  assert.equal(thisWk.totalConsumed, 3200);
  assert.equal(thisWk.totalBurned, 800);
  assert.equal(thisWk.netEnergy, 2400);

  const lastWk = buildWeeklyNutritionSeries(dailyMap, 1, ref);
  assert.equal(lastWk.totalConsumed, 2000);
  assert.equal(lastWk.dailyAverageCalories, 2000);

  const exp = computeExpenditureChanges(dailyMap, ref);
  const allTime = exp.find((r) => r.label === 'All Time');
  assert.ok(allTime);
  assert.equal(allTime.deltaKcal, 100); // 350 latest - 250 earliest
  assert.equal(allTime.direction, 'up');
});

test('calculateLiveBmi maps exact 2-decimal BMI and aligns marker within its status color band', () => {
  const under = calculateLiveBmi(48, 170); // 16.61
  assert.equal(under.status, 'Underweight');
  assert.ok(under.markerPercent >= 2 && under.markerPercent < 25);

  const healthy = calculateLiveBmi(56, 170); // 19.38
  assert.equal(healthy.status, 'Healthy');
  assert.ok(healthy.markerPercent >= 25 && healthy.markerPercent < 50);

  const over = calculateLiveBmi(78, 170); // 26.99
  assert.equal(over.status, 'Overweight');
  assert.ok(over.markerPercent >= 50 && over.markerPercent < 75);

  const obese = calculateLiveBmi(95, 170); // 32.87
  assert.equal(obese.status, 'Obese');
  assert.ok(obese.markerPercent >= 75 && obese.markerPercent <= 98);
});
