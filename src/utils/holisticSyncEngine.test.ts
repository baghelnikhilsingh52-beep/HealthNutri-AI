import test from 'node:test';
import assert from 'node:assert/strict';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData';
import { buildAiCoachSystemInstruction } from './aiCoachHelpers';
import { filterEncyclopediaFoods } from './foodEncyclopediaEngine';
import {
  buildActivityCoachStarterChip,
  buildActivityHydrationReminder,
  buildActivityTailoredWeeklyPlan,
  computeHolisticWellnessProgress,
  HOLISTIC_HABIT_ITEMS,
  toggleHolisticHabit,
} from './holisticSyncEngine';
import { createDefaultWeeklyMealPlan } from './mealPlannerEngine';

test('daily holistic check-ins toggle idempotently and compute calm progress ring metrics', () => {
  assert.equal(HOLISTIC_HABIT_ITEMS.length, 4);
  assert.deepEqual(
    HOLISTIC_HABIT_ITEMS.map((h) => h.label),
    ['Vegetables Eaten', 'Meditation (10m)', 'Nature / Sunlight', 'Stress-Free Smile'],
  );

  let state = toggleHolisticHabit([], 'vegetables_eaten');
  state = toggleHolisticHabit(state, 'meditation_10m');
  assert.deepEqual(computeHolisticWellnessProgress(state), {
    completedCount: 2,
    totalCount: 4,
    percent: 50,
    statusLabel: 'Halfway steady',
  });

  // Toggling again unchecks cleanly
  state = toggleHolisticHabit(state, 'meditation_10m');
  assert.equal(computeHolisticWellnessProgress(state).completedCount, 1);
  assert.equal(computeHolisticWellnessProgress(state).percent, 25);

  // Full 4/4 completion
  state = ['vegetables_eaten', 'meditation_10m', 'nature_sunlight', 'stress_free_smile'];
  assert.equal(computeHolisticWellnessProgress(state).percent, 100);
  assert.equal(computeHolisticWellnessProgress(state).statusLabel, 'Balanced day');
});

test('Food Encyclopedia Pre-Workout / Yoga and Post-Workout Recovery filters return whole foods and exclude junk', () => {
  const preFoods = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
    query: '',
    letter: 'All',
    category: 'All 8 Categories',
    region: 'All',
    workoutTiming: 'pre_workout_yoga',
    activeActivityId: 'yoga',
  });
  assert.ok(preFoods.length >= 10, 'Expected >= 10 Pre-Workout / Yoga whole foods');
  assert.ok(preFoods.some((f) => f.id === 'fruit_banana'));
  assert.ok(preFoods.some((f) => f.id === 'dry_almonds'));
  assert.ok(preFoods.some((f) => f.id === 'grain_oats'));
  assert.equal(preFoods.some((f) => f.id === 'pkg_instant_noodles'), false);
  assert.equal(preFoods.some((f) => f.id === 'pkg_namkeen_bhujia'), false);

  const postFoods = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
    query: '',
    letter: 'All',
    category: 'All 8 Categories',
    region: 'All',
    workoutTiming: 'post_workout_recovery',
    activeActivityId: 'gym',
  });
  assert.ok(postFoods.length >= 15, 'Expected >= 15 Post-Workout Recovery whole foods');
  assert.ok(postFoods.some((f) => f.id === 'dal_moong'));
  assert.ok(postFoods.some((f) => f.id === 'dairy_malai_paneer'));
  assert.ok(postFoods.some((f) => f.id === 'dal_soybeans'));
  assert.equal(postFoods.some((f) => f.id === 'pkg_sugar'), false);
});

test('7-Day Meal Planner tailors menus for Yoga vs Gym, respects Vegan/Egg diets, and preserves alarms', () => {
  const basePlan = createDefaultWeeklyMealPlan('vegetarian');
  // Customize Monday breakfast time & alarm toggle to ensure tailoring preserves them
  basePlan.days.mon.slots = basePlan.days.mon.slots.map((s) =>
    s.slotId === 'breakfast' ? { ...s, time24: '09:15', alarmEnabled: false } : s,
  );

  const yogaRes = buildActivityTailoredWeeklyPlan('yoga', 'vegetarian', basePlan);
  const gymRes = buildActivityTailoredWeeklyPlan('gym', 'vegetarian', basePlan);

  // Preserves custom alarm time & switch
  const monYogaBreakfast = yogaRes.plan.days.mon.slots.find((s) => s.slotId === 'breakfast')!;
  assert.equal(monYogaBreakfast.time24, '09:15');
  assert.equal(monYogaBreakfast.alarmEnabled, false);

  // Gym protein > Yoga protein on Monday
  const yogaMonProtein = yogaRes.plan.days.mon.slots.reduce((a, s) => a + s.protein, 0);
  const gymMonProtein = gymRes.plan.days.mon.slots.reduce((a, s) => a + s.protein, 0);
  assert.ok(
    gymMonProtein > yogaMonProtein + 25,
    `Expected Gym daily protein (${gymMonProtein}g) to significantly exceed Yoga (${yogaMonProtein}g)`,
  );

  // Vegan gym menu contains zero paneer/curd/milk/eggs
  const veganGym = buildActivityTailoredWeeklyPlan('gym', 'vegan', basePlan);
  const allVeganDishes = Object.values(veganGym.plan.days)
    .flatMap((d) => d.slots.map((s) => s.dishName.toLowerCase()))
    .join(' ');
  assert.equal(/paneer|curd|milk|chaas|egg|whey|protein powder/.test(allVeganDishes), false);

  // Eggetarian gym menu includes whole boiled eggs without supplements
  const eggGym = buildActivityTailoredWeeklyPlan('gym', 'eggetarian', basePlan);
  const allEggDishes = Object.values(eggGym.plan.days)
    .flatMap((d) => d.slots.map((s) => s.dishName.toLowerCase()))
    .join(' ');
  assert.ok(allEggDishes.includes('boiled eggs'));
  assert.equal(/whey|fat burner|protein powder/.test(allEggDishes), false);
});

test('AI Coach instruction & starter chips sync active fitness profile, hydration, no-supplements, and doctor safety', () => {
  const hydration = buildActivityHydrationReminder('gym', 70);
  assert.ok(hydration.includes('L/day') && hydration.includes('glasses'));

  const chip = buildActivityCoachStarterChip('yoga', 65);
  assert.ok(chip.label.includes('Yoga'));
  assert.ok(chip.prompt.toLowerCase().includes('no supplements'));

  const sysPrompt = buildAiCoachSystemInstruction({
    dietPreference: 'vegetarian',
    age: 30,
    weightKg: 70,
    activeActivityName: 'Gym',
    activeActivityFocus: 'Whole-food protein sources & complex carbs',
    hydrationReminder: hydration,
  });

  assert.ok(sysPrompt.includes('Active Fitness & Exercise Mode: Gym'));
  assert.ok(sysPrompt.includes('NO UNNECESSARY SUPPLEMENTS'));
  assert.ok(sysPrompt.toLowerCase().includes('qualified doctor'));
});
