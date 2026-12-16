import test from 'node:test';
import assert from 'node:assert/strict';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData';
import {
  ANTI_SUPPLEMENT_POLICY,
  buildMergedFitnessBuyCatalog,
  computeActivityHydrationTarget,
  EVERYDAY_NATURAL_HEALTH_PILLARS,
  filterItemsForDiet,
  FITNESS_ACTIVITY_PROFILES,
  FITNESS_DISCLAIMER_TEXT,
  getFitnessActivityById,
  resolveDefaultActivityFromOnboarding,
  resolveFitnessBuyFood,
} from './fitnessNutritionEngine';

test('includes all 10 requested activity profiles with complete 4-card nutrition guidance', () => {
  assert.equal(FITNESS_ACTIVITY_PROFILES.length, 10);

  const expectedNames = [
    'No Regular Exercise',
    'Yoga',
    'Walking',
    'Running',
    'Gym',
    'Strength Training',
    'Sports',
    'Cycling',
    'Swimming',
    'General Fitness',
  ];
  assert.deepEqual(
    FITNESS_ACTIVITY_PROFILES.map((p) => p.name),
    expectedNames,
  );

  for (const profile of FITNESS_ACTIVITY_PROFILES) {
    assert.ok(profile.preActivityOptions.length >= 3, `${profile.name} needs >=3 pre-activity options`);
    assert.ok(profile.postActivityMeals.length >= 3, `${profile.name} needs >=3 post-activity meals`);
    assert.equal(profile.macroRoles.length, 3, `${profile.name} needs Carbs, Protein, Fiber roles`);
    assert.deepEqual(
      profile.macroRoles.map((r) => r.nutrient),
      ['Carbohydrates', 'Natural Protein', 'Dietary Fiber'],
    );
    assert.ok(profile.hydrationDrinks.length >= 3, `${profile.name} needs >=3 natural drinks`);
  }
});

test('Yoga and Gym Nutrition Assistants include rich whole-food Indian guidance', () => {
  const yoga = getFitnessActivityById('yoga');
  assert.equal(yoga.assistantTitle, 'Yoga Nutrition Assistant');
  const yogaPreText = yoga.preActivityOptions.map((o) => o.label.toLowerCase()).join(' ');
  assert.ok(yogaPreText.includes('banana') && yogaPreText.includes('apple') && yogaPreText.includes('almonds'));
  const yogaPostText = yoga.postActivityMeals.map((o) => o.label.toLowerCase()).join(' ');
  assert.ok(yogaPostText.includes('moong dal') && yogaPostText.includes('phulka') && yogaPostText.includes('curd'));

  const gym = getFitnessActivityById('gym');
  assert.equal(gym.assistantTitle, 'Gym Nutrition Assistant');
  const gymPreText = gym.preActivityOptions.map((o) => o.label.toLowerCase()).join(' ');
  assert.ok(
    gymPreText.includes('banana') &&
      gymPreText.includes('oats') &&
      gymPreText.includes('poha') &&
      gymPreText.includes('chana'),
  );
  const gymPostText = gym.postActivityMeals.map((o) => o.label.toLowerCase()).join(' ');
  assert.ok(
    gymPostText.includes('paneer') &&
      gymPostText.includes('soya') &&
      gymPostText.includes('dal') &&
      gymPostText.includes('eggs'),
  );
});

test('enforces strict natural whole-food anti-supplement rule across all recommended foods', () => {
  assert.ok(ANTI_SUPPLEMENT_POLICY.summary.toLowerCase().includes('protein powders'));
  assert.ok(ANTI_SUPPLEMENT_POLICY.summary.toLowerCase().includes('fat burners'));

  const bannedSupplementTerms = ['whey isolate', 'mass gainer', 'fat burner', 'bcaa', 'pre-workout powder', 'creatine'];
  for (const profile of FITNESS_ACTIVITY_PROFILES) {
    const foodLabels = [
      ...profile.preActivityOptions.map((x) => x.label),
      ...profile.postActivityMeals.map((x) => x.label),
      ...profile.hydrationDrinks.map((x) => x.name),
    ]
      .join(' ')
      .toLowerCase();

    for (const term of bannedSupplementTerms) {
      assert.equal(foodLabels.includes(term), false, `Profile ${profile.name} must not recommend ${term}`);
    }
  }
});

test('every + Buy foodId across all 10 profiles resolves to real nutrition data for Smart Buy List', () => {
  const mergedCatalog = buildMergedFitnessBuyCatalog(FOOD_ENCYCLOPEDIA_ITEMS);

  for (const profile of FITNESS_ACTIVITY_PROFILES) {
    const allIds = [
      ...profile.preActivityOptions.map((i) => i.foodId),
      ...profile.postActivityMeals.map((i) => i.foodId),
      ...profile.hydrationDrinks.map((i) => i.foodId),
    ];

    for (const foodId of allIds) {
      const resolved = resolveFitnessBuyFood(foodId, mergedCatalog);
      assert.ok(resolved, `Expected foodId "${foodId}" in ${profile.name} to resolve`);
      assert.ok(resolved.calories > 0, `Expected "${foodId}" to have positive calories`);
    }
  }
});

test('diet filtering respects Vegetarian, Vegan, Jain, and Eggetarian preferences', () => {
  const gym = getFitnessActivityById('gym');

  const vegPost = filterItemsForDiet(gym.postActivityMeals, 'vegetarian');
  assert.equal(vegPost.some((m) => m.dietTag === 'egg'), false);
  assert.ok(vegPost.some((m) => m.dietTag === 'dairy'));

  const veganPost = filterItemsForDiet(gym.postActivityMeals, 'vegan');
  assert.equal(veganPost.some((m) => m.dietTag === 'egg'), false);
  assert.equal(veganPost.some((m) => m.dietTag === 'dairy'), false);
  assert.ok(veganPost.length >= 2);

  const eggPost = filterItemsForDiet(gym.postActivityMeals, 'eggetarian');
  assert.equal(eggPost.some((m) => m.dietTag === 'egg'), true);
});

test('hydration target, onboarding resolver, 5 wellness pillars, and non-medical disclaimer are accurate', () => {
  const yoga = getFitnessActivityById('yoga');
  const running = getFitnessActivityById('running');

  const yogaWater = computeActivityHydrationTarget(65, yoga);
  const runningWater = computeActivityHydrationTarget(65, running);
  assert.ok(runningWater.totalLiters > yogaWater.totalLiters);
  assert.ok(yogaWater.totalLiters >= 2.0 && runningWater.totalLiters <= 4.2);

  assert.equal(
    resolveDefaultActivityFromOnboarding({ exercises: ['yoga'], activityLevel: 'lightly_active' }),
    'yoga',
  );
  assert.equal(
    resolveDefaultActivityFromOnboarding({ exercises: ['gym'], activityLevel: 'very_active' }),
    'gym',
  );
  assert.equal(
    resolveDefaultActivityFromOnboarding({ exercises: [], activityLevel: 'sedentary' }),
    'no_regular_exercise',
  );

  assert.equal(EVERYDAY_NATURAL_HEALTH_PILLARS.length, 5);
  assert.ok(FITNESS_DISCLAIMER_TEXT.includes('no medicines or supplements prescribed'));
});
