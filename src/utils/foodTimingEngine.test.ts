import test from 'node:test';
import assert from 'node:assert/strict';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData.ts';
import {
  buildLocalFoodTimingAnswer,
  DAILY_FOOD_CLOCK_SLOTS,
  FOOD_GROUP_TIMING_GUIDES,
  INDIVIDUAL_DIGESTION_NOTE,
  normalizeAiFoodTimingResponse,
  resolveFoodTimingForItem,
  resolveFoodTimingForScannedMeal,
} from './foodTimingEngine.ts';

test('Daily Food Clock defines all 7 required time slots and 5 Indian food group guides', () => {
  assert.equal(DAILY_FOOD_CLOCK_SLOTS.length, 7);
  const slotIds = DAILY_FOOD_CLOCK_SLOTS.map((s) => s.id);
  assert.deepEqual(slotIds, [
    'early_morning',
    'breakfast',
    'mid_morning',
    'lunch',
    'evening_snack',
    'dinner',
    'late_night_avoid',
  ]);
  for (const slot of DAILY_FOOD_CLOCK_SLOTS) {
    assert.ok(slot.bestFoods.length >= 2);
    assert.ok(slot.avoidFoods.length >= 2);
    assert.ok(slot.scienceReason.length >= 25);
  }

  assert.equal(FOOD_GROUP_TIMING_GUIDES.length, 5);
  const groupIds = FOOD_GROUP_TIMING_GUIDES.map((g) => g.id);
  assert.deepEqual(groupIds, [
    'fruits',
    'vegetables_salads',
    'dairy',
    'tea_coffee',
    'dry_fruits_grains_snacks',
  ]);
});

test('resolveFoodTimingForItem assigns accurate Best/Avoid badges across encyclopedia items', () => {
  const curd = FOOD_ENCYCLOPEDIA_ITEMS.find((i) =>
    /curd|dahi|chaas|buttermilk/i.test(`${i.foodName} ${i.regionalName}`),
  );
  assert.ok(curd, 'curd/dahi or chaas item should exist in catalog');
  const curdBadge = resolveFoodTimingForItem(curd);
  assert.match(curdBadge.bestTime, /Lunch|Daytime/i);
  assert.match(curdBadge.avoidTime, /Late Night|Cold/i);

  const kheera = FOOD_ENCYCLOPEDIA_ITEMS.find((i) =>
    /cucumber|kheera|carrot|gajar|beetroot/i.test(`${i.foodName} ${i.regionalName}`),
  );
  assert.ok(kheera, 'raw salad vegetable should exist in catalog');
  const kheeraBadge = resolveFoodTimingForItem(kheera);
  assert.match(kheeraBadge.bestTime, /Lunch/i);
  assert.match(kheeraBadge.avoidTime, /Late Night/i);

  const palak = FOOD_ENCYCLOPEDIA_ITEMS.find((i) =>
    /palak|spinach/i.test(`${i.foodName} ${i.regionalName}`),
  );
  assert.ok(palak, 'palak should exist in catalog');
  const palakBadge = resolveFoodTimingForItem(palak);
  assert.match(palakBadge.avoidTime, /Tea|Coffee/i);

  const fruit = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.category === 'Fruits (Phal)');
  assert.ok(fruit, 'fruit item should exist in catalog');
  const fruitBadge = resolveFoodTimingForItem(fruit);
  assert.match(fruitBadge.bestTime, /Morning/i);

  // Every single pre-loaded encyclopedia food resolves a non-empty Best/Avoid pill & reason
  for (const item of FOOD_ENCYCLOPEDIA_ITEMS) {
    const badge = resolveFoodTimingForItem(item);
    assert.ok(badge.bestTime.startsWith('Best:'), `Missing Best: prefix for ${item.id}`);
    assert.ok(badge.avoidTime.startsWith('Avoid:'), `Missing Avoid: prefix for ${item.id}`);
    assert.ok(badge.reason.length >= 20, `Missing reason for ${item.id}`);
  }
});

test('resolveFoodTimingForScannedMeal handles chai, curd, palak/dal, rajma, and light khichdi', () => {
  const chaiScan = resolveFoodTimingForScannedMeal({ mealTitle: 'Masala Chai & Biscuits' });
  assert.match(chaiScan.avoidTime, /Empty Stomach/i);
  assert.match(chaiScan.reason, /iron|tannins|acidity/i);

  const rajmaScan = resolveFoodTimingForScannedMeal({
    mealTitle: 'Rajma Chawal Bowl',
    totalCalories: 580,
  });
  assert.match(rajmaScan.bestTime, /Lunch/i);
  assert.match(rajmaScan.avoidTime, /Late Night/i);

  const khichdiScan = resolveFoodTimingForScannedMeal({
    mealTitle: 'Moong Dal Khichdi',
    totalCalories: 320,
  });
  assert.match(khichdiScan.bestTime, /Early Dinner|Lunch/i);
});

test('Ask Food Timing local fallback & AI normalizer always include grounded fields and individual note', () => {
  const curdBanana = buildLocalFoodTimingAnswer('Can I eat curd or banana at night?');
  assert.match(curdBanana.bestTime, /Curd at Lunch/i);
  assert.match(curdBanana.directAnswer, /daytime|lunch/i);
  assert.equal(curdBanana.individualNote, INDIVIDUAL_DIGESTION_NOTE);

  const beetrootAmla = buildLocalFoodTimingAnswer('Best time to eat beetroot or amla?');
  assert.match(beetrootAmla.bestTime, /Amla|Beetroot/i);
  assert.ok(beetrootAmla.indianTips.length >= 2);

  const normalized = normalizeAiFoodTimingResponse(
    {
      bestTime: 'Morning / Mid-Day',
      avoidTime: 'Late Night',
      directAnswer: 'Beetroot and amla work best during daytime meals for steady energy and iron uptake.',
      scienceReason: 'Vitamin C in amla boosts plant iron absorption while dietary nitrates aid daytime stamina.',
      indianTips: ['Have raw beetroot salad before lunch.'],
    },
    'Best time to eat beetroot or amla?',
    beetrootAmla,
    [{ title: 'ICMR-NIN Guidelines', uri: 'https://www.nin.res.in/' }],
    true,
  );
  assert.equal(normalized.bestTime, 'Best: Morning / Mid-Day');
  assert.equal(normalized.avoidTime, 'Avoid: Late Night');
  assert.equal(normalized.isAiGenerated, true);
  assert.equal(normalized.grounded, true);
  assert.equal(normalized.sources.length, 1);
  assert.equal(normalized.individualNote, INDIVIDUAL_DIGESTION_NOTE);
});
