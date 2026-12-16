import type {
  DayMealSchedule,
  DayOfWeekKey,
  DietPreference,
  FoodEncyclopediaItem,
  MealSlotId,
  PlannedMealSlot,
  WeeklyMealPlanState,
} from '../types/nutriscan.ts';
import {
  computeActivityHydrationTarget,
  getFitnessActivityById,
  type FitnessActivityId,
} from './fitnessNutritionEngine.ts';
import {
  MEAL_SLOT_DEFINITIONS,
  ORDERED_DAY_KEYS,
} from './mealPlannerEngine.ts';

export type HolisticHabitId =
  | 'vegetables_eaten'
  | 'meditation_10m'
  | 'nature_sunlight'
  | 'stress_free_smile';

export interface HolisticHabitDefinition {
  id: HolisticHabitId;
  label: string;
  shortLabel: string;
}

export const HOLISTIC_HABIT_ITEMS: HolisticHabitDefinition[] = [
  {
    id: 'vegetables_eaten',
    label: 'Vegetables Eaten',
    shortLabel: 'Vegetables',
  },
  {
    id: 'meditation_10m',
    label: 'Meditation (10m)',
    shortLabel: 'Meditation',
  },
  {
    id: 'nature_sunlight',
    label: 'Nature / Sunlight',
    shortLabel: 'Sunlight',
  },
  {
    id: 'stress_free_smile',
    label: 'Stress-Free Smile',
    shortLabel: 'Smile',
  },
];

export interface HolisticWellnessProgress {
  completedCount: number;
  totalCount: number;
  percent: number;
  statusLabel: string;
}

export function toggleHolisticHabit(
  completedIds: HolisticHabitId[],
  habitId: HolisticHabitId,
): HolisticHabitId[] {
  const valid = new Set(HOLISTIC_HABIT_ITEMS.map((h) => h.id));
  const clean = Array.from(new Set(completedIds.filter((id) => valid.has(id))));
  if (clean.includes(habitId)) {
    return clean.filter((id) => id !== habitId);
  }
  return [...clean, habitId];
}

export function computeHolisticWellnessProgress(
  completedIds: HolisticHabitId[],
): HolisticWellnessProgress {
  const valid = new Set(HOLISTIC_HABIT_ITEMS.map((h) => h.id));
  const uniqueCompleted = Array.from(new Set(completedIds.filter((id) => valid.has(id))));
  const totalCount = HOLISTIC_HABIT_ITEMS.length;
  const completedCount = uniqueCompleted.length;
  const percent = Math.round((completedCount / totalCount) * 100);

  let statusLabel = 'Calm daily routine';
  if (completedCount === 1) statusLabel = 'Gentle start';
  else if (completedCount === 2) statusLabel = 'Halfway steady';
  else if (completedCount === 3) statusLabel = 'Almost complete';
  else if (completedCount >= totalCount) statusLabel = 'Balanced day';

  return { completedCount, totalCount, percent, statusLabel };
}

/* ============================================================================
 * FOOD ENCYCLOPEDIA WORKOUT TIMING FILTER ("Pre-Workout / Yoga" & "Post-Workout Recovery")
 * ============================================================================ */

export type WorkoutTimingFilter = 'All' | 'pre_workout_yoga' | 'post_workout_recovery';

export interface WorkoutFilterOption {
  id: WorkoutTimingFilter;
  label: string;
}

export const WORKOUT_FILTER_OPTIONS: WorkoutFilterOption[] = [
  { id: 'pre_workout_yoga', label: 'Pre-Workout / Yoga' },
  { id: 'post_workout_recovery', label: 'Post-Workout Recovery' },
];

const PRE_WORKOUT_YOGA_CORE_IDS = new Set<string>([
  'fruit_banana',
  'fruit_apple',
  'fruit_papaya',
  'fruit_guava',
  'fruit_orange',
  'fruit_pomegranate',
  'fruit_watermelon',
  'fruit_dates',
  'fruit_coconut',
  'dry_almonds',
  'dry_raisins',
  'dry_dates_dry',
  'dry_figs',
  'dry_makhana',
  'grain_oats',
  'veg_shakarkand',
  'state_mp_indori_poha',
  'state_guj_dhokla',
  'state_south_idli_sambar',
  'fit_roasted_chana',
  'fit_coconut_water',
  'fit_nimbu_pani',
]);

const POST_WORKOUT_RECOVERY_CORE_IDS = new Set<string>([
  'dal_moong',
  'dal_masoor',
  'dal_toor',
  'dal_chana',
  'dal_kala_chana',
  'dal_kabuli_chana',
  'dal_rajma',
  'dal_lobia',
  'dal_soybeans',
  'dairy_curd',
  'dairy_greek_yogurt',
  'dairy_buttermilk',
  'dairy_malai_paneer',
  'dairy_toned_milk',
  'dairy_cow_milk',
  'dairy_skimmed_milk',
  'grain_phulka_roti',
  'grain_multigrain_roti',
  'grain_jowar_roti',
  'grain_bajra_roti',
  'grain_ragi_roti',
  'grain_brown_rice',
  'grain_quinoa',
  'state_guj_khichdi',
  'state_south_idli_sambar',
  'state_mah_misal_pav',
  'state_mah_thalipeeth',
  'state_bihar_litti_chokha',
  'veg_palak',
  'veg_lauki',
  'veg_broccoli',
  'veg_chukandar',
  'dry_pumpkin_seeds',
  'dry_chia',
  'fit_boiled_eggs',
  'fit_sattu',
  'fit_coconut_water',
]);

/**
 * Matches an encyclopedia food item against "Pre-Workout / Yoga" or "Post-Workout Recovery",
 * using curated ICMR-NIN whole-food IDs, the user's active fitness profile foods, and macro heuristics
 * while excluding heavily processed sugary/fried packaged snacks.
 */
export function doesFoodMatchWorkoutTiming(
  item: FoodEncyclopediaItem,
  timing: WorkoutTimingFilter,
  activeActivityId?: FitnessActivityId,
): boolean {
  if (timing === 'All') return true;

  // Exclude high-sugar or deep-fried packaged junk from workout timing recommendations
  if (
    item.category === 'Packaged & Grocery' &&
    (item.addedSugar >= 8 || item.totalFat >= 18 || item.sodium >= 450)
  ) {
    return false;
  }

  const profile = activeActivityId ? getFitnessActivityById(activeActivityId) : null;

  if (timing === 'pre_workout_yoga') {
    if (PRE_WORKOUT_YOGA_CORE_IDS.has(item.id)) return true;
    if (profile && profile.preActivityOptions.some((opt) => opt.foodId === item.id)) {
      return true;
    }
    // Whole-food heuristic: light natural fruit, soaked dry fruit, or clean complex-carb low-fat fuel
    const isLightFruit =
      item.category === 'Fruits (Phal)' && item.addedSugar === 0 && item.totalFat <= 5;
    const isLightCarbFuel =
      (item.category === 'Grains & Roti' || item.category === 'State Foods') &&
      item.carbs >= 18 &&
      item.totalFat <= 7 &&
      item.addedSugar <= 3;
    return isLightFruit || isLightCarbFuel;
  }

  // post_workout_recovery
  if (POST_WORKOUT_RECOVERY_CORE_IDS.has(item.id)) return true;
  if (
    profile &&
    (profile.postActivityMeals.some((m) => m.foodId === item.id) ||
      profile.hydrationDrinks.some((d) => d.foodId === item.id))
  ) {
    return true;
  }
  // Whole-food recovery heuristic: protein-rich dals/dairy/seeds or hydrating low-fat recovery foods
  const isNaturalProteinRecovery =
    (item.category === 'Dal & Pulses' ||
      item.category === 'Dairy' ||
      item.category === 'Dry Fruits & Seeds') &&
    item.protein >= 8 &&
    item.addedSugar <= 4 &&
    item.saturatedFat <= 10;
  return isNaturalProteinRecovery;
}

/* ============================================================================
 * 7-DAY MEAL PLANNER ACTIVITY TAILORING (Yoga / Gym / Running / Balanced)
 * ============================================================================ */

type ActivityMealTier = 'yoga_sattvic' | 'gym_strength' | 'endurance_cardio' | 'balanced_everyday';

export function resolveActivityMealTier(activityId: FitnessActivityId): ActivityMealTier {
  switch (activityId) {
    case 'yoga':
      return 'yoga_sattvic';
    case 'gym':
    case 'strength_training':
      return 'gym_strength';
    case 'running':
    case 'cycling':
    case 'sports':
    case 'swimming':
      return 'endurance_cardio';
    case 'walking':
    case 'no_regular_exercise':
    case 'general_fitness':
    default:
      return 'balanced_everyday';
  }
}

type MealTemplate = Omit<PlannedMealSlot, 'slotId' | 'slotLabel' | 'time24' | 'alarmEnabled'>;

const YOGA_SATTVIC_TEMPLATES: Record<MealSlotId, MealTemplate[]> = {
  early_morning: [
    { dishName: 'Warm Water + 4 Soaked Peeled Almonds + 1 Small Banana (Pre-Yoga)', portionNote: '45 mins before yoga mat', calories: 132, protein: 2.8, carbs: 24.5, fats: 3.4, fiber: 3.2 },
    { dishName: 'Warm Lemon Water + Fresh Apple Slices (Pre-Yoga)', portionNote: '45–60 mins before practice', calories: 88, protein: 0.6, carbs: 21.8, fats: 0.4, fiber: 3.6 },
    { dishName: 'Warm Jeera Water + 5 Soaked Almonds + 2 Dates', portionNote: 'Light sattvic pre-yoga fuel', calories: 112, protein: 2.4, carbs: 18.0, fats: 4.2, fiber: 2.6 },
  ],
  breakfast: [
    { dishName: 'Moong Dal Vegetable Khichdi + Light Curd', portionNote: '1 warm bowl + 1/2 katori dahi', calories: 335, protein: 13.8, carbs: 54.0, fats: 6.4, fiber: 7.4 },
    { dishName: '2 Moong Dal Chilla + Fresh Coriander Chutney', portionNote: '2 light chillas (post-yoga)', calories: 295, protein: 14.8, carbs: 36.0, fats: 8.0, fiber: 6.2 },
    { dishName: 'Steamed Idli (3) + Warm Drumstick Sambar', portionNote: '3 soft idlis + 1 katori sambar', calories: 318, protein: 11.2, carbs: 56.0, fats: 4.8, fiber: 6.0 },
    { dishName: 'Vegetable Dalia Porridge + Soaked Raisins', portionNote: '1 warm bowl (220g)', calories: 285, protein: 9.6, carbs: 49.0, fats: 4.6, fiber: 7.2 },
  ],
  mid_morning: [
    { dishName: 'Fresh Tender Coconut Water + Papaya Bowl', portionNote: '1 coconut + 1 katori papaya', calories: 116, protein: 2.0, carbs: 26.5, fats: 0.6, fiber: 4.4 },
    { dishName: 'Fresh Guava + Unsweetened Nimbu Pani', portionNote: '1 medium guava + 1 glass', calories: 94, protein: 2.6, carbs: 20.4, fats: 0.9, fiber: 6.8 },
    { dishName: 'Light Jeera Chaas + Roasted Makhana', portionNote: '1 glass chaas + 1 cup makhana', calories: 132, protein: 5.0, carbs: 19.5, fats: 3.2, fiber: 2.4 },
  ],
  lunch: [
    { dishName: '2 Phulka Roti + Yellow Moong Dal + Lauki Sabzi + Curd + Salad', portionNote: 'Balanced sattvic thali', calories: 470, protein: 18.4, carbs: 72.0, fats: 9.8, fiber: 13.4 },
    { dishName: '2 Jowar Roti + Palak Dal + Beetroot-Carrot Salad + Chaas', portionNote: 'High-fiber seasonal thali', calories: 465, protein: 17.6, carbs: 71.5, fats: 9.2, fiber: 14.2 },
    { dishName: '2 Phulka Roti + Masoor Dal + Bhindi Sabzi + Fresh Curd', portionNote: 'Home-cooked light lunch', calories: 485, protein: 19.2, carbs: 73.0, fats: 10.4, fiber: 13.8 },
    { dishName: 'Brown Rice + Toor Dal + Drumstick Vegetable Curry + Cucumber Salad', portionNote: '1 bowl rice + 1 katori dal + salad', calories: 490, protein: 16.8, carbs: 81.0, fats: 9.0, fiber: 12.6 },
  ],
  evening_snack: [
    { dishName: 'Sprouted Moong Salad with Lemon & Coriander', portionNote: '1 katori (100g)', calories: 128, protein: 8.6, carbs: 20.5, fats: 1.0, fiber: 6.4 },
    { dishName: 'Roasted Makhana + Warm Tulsi-Ginger Infusion', portionNote: '1 bowl makhana + herbal cup', calories: 118, protein: 3.6, carbs: 21.0, fats: 2.2, fiber: 2.6 },
    { dishName: 'Fresh Apple + 5 Soaked Almonds', portionNote: 'Light evening satiety', calories: 130, protein: 2.6, carbs: 21.5, fats: 4.5, fiber: 4.6 },
  ],
  dinner: [
    { dishName: 'Warm Moong Dal Khichdi + Steamed Bottle Gourd + Salad', portionNote: 'Early light dinner (1.5 katori)', calories: 365, protein: 14.2, carbs: 60.0, fats: 6.2, fiber: 9.8 },
    { dishName: '2 Soft Phulka + Torai-Moong Sabzi + Warm Vegetable Soup', portionNote: 'Easy-digest evening plate', calories: 355, protein: 13.4, carbs: 58.0, fats: 6.4, fiber: 10.6 },
    { dishName: '2 Phulka + Mixed Veg Dal + Cucumber-Carrot Salad', portionNote: 'Light high-fiber dinner', calories: 380, protein: 15.0, carbs: 61.0, fats: 7.0, fiber: 11.2 },
  ],
};

const GYM_STRENGTH_TEMPLATES: Record<MealSlotId, MealTemplate[]> = {
  early_morning: [
    { dishName: '1–2 Bananas + 30g Roasted Chana (Pre-Workout Fuel)', portionNote: '45–60 mins before gym', calories: 235, protein: 8.2, carbs: 46.5, fats: 2.1, fiber: 7.4 },
    { dishName: 'Rolled Oats with Toned Milk & 5 Almonds (Pre-Workout)', portionNote: '60–90 mins before gym', calories: 285, protein: 11.8, carbs: 42.0, fats: 7.6, fiber: 5.4 },
    { dishName: 'Indori Poha with Roasted Peanuts (Pre-Workout Carbs)', portionNote: '60 mins before training', calories: 270, protein: 7.8, carbs: 44.0, fats: 7.2, fiber: 4.2 },
  ],
  breakfast: [
    { dishName: 'Tawa Paneer (100g) + 2 Besan-Moong Chilla + Mint Chutney', portionNote: 'High whole-food protein recovery', calories: 455, protein: 29.4, carbs: 36.0, fats: 21.0, fiber: 6.2 },
    { dishName: 'Soya Chunks Vegetable Pulao + Thick Homemade Curd', portionNote: '50g dry soya cooked + 1 bowl dahi', calories: 440, protein: 30.8, carbs: 54.0, fats: 9.8, fiber: 8.6 },
    { dishName: '2 Stuffed Paneer-Palak Roti + Hung Curd (Chakka)', portionNote: 'Complex carbs + natural dairy protein', calories: 465, protein: 25.6, carbs: 48.0, fats: 17.5, fiber: 7.2 },
    { dishName: 'Sprouted Kala Chana & Paneer Bowl + 2 Phulka', portionNote: 'Balanced gym recovery breakfast', calories: 430, protein: 24.8, carbs: 52.0, fats: 12.6, fiber: 9.4 },
  ],
  mid_morning: [
    { dishName: 'Chana Sattu + Lemon Cool Drink (Natural Recovery)', portionNote: '30g sattu + kala namak + lemon', calories: 135, protein: 7.2, carbs: 21.0, fats: 1.8, fiber: 4.6 },
    { dishName: 'Roasted Chana (40g) + Spiced Buttermilk (Chaas)', portionNote: 'Whole-food protein & hydration', calories: 195, protein: 12.0, carbs: 27.5, fats: 3.8, fiber: 6.8 },
    { dishName: 'Hung Curd (100g) + 1 Tbsp Pumpkin Seeds + Guava', portionNote: 'Protein + magnesium + fiber', calories: 210, protein: 12.6, carbs: 19.0, fats: 9.2, fiber: 6.0 },
  ],
  lunch: [
    { dishName: '2 Multigrain Roti + Soya-Palak Curry + Thick Toor Dal + Curd', portionNote: 'Whole-food muscle recovery thali', calories: 565, protein: 32.5, carbs: 69.0, fats: 15.2, fiber: 13.6 },
    { dishName: 'Rajma + Brown Rice + Grilled Paneer Cubes (75g) + Salad', portionNote: 'Complete grain + legume + dairy plate', calories: 585, protein: 29.0, carbs: 76.0, fats: 16.4, fiber: 12.8 },
    { dishName: '2 Whole Wheat Roti + Kala Chana Curry + Curd + Carrot-Beetroot Salad', portionNote: 'Iron, complex carbs & natural protein', calories: 535, protein: 24.4, carbs: 74.0, fats: 13.8, fiber: 14.5 },
    { dishName: '2 Jowar Roti + Palak Paneer (100g) + Moong Dal + Chaas', portionNote: 'High-protein balanced Indian lunch', calories: 570, protein: 30.2, carbs: 60.0, fats: 21.8, fiber: 12.2 },
  ],
  evening_snack: [
    { dishName: 'Boiled Sweet Potato (150g) + Roasted Chana (30g) + Nimbu Pani', portionNote: 'Evening pre/post energy & protein', calories: 240, protein: 9.2, carbs: 47.5, fats: 1.9, fiber: 9.4 },
    { dishName: 'Sprouts & Peanuts Chaat + Fresh Tender Coconut Water', portionNote: 'Potassium + plant protein snack', calories: 225, protein: 11.4, carbs: 32.0, fats: 5.8, fiber: 7.2 },
    { dishName: 'Toned Milk (250ml) + 6 Almonds + 1 Tbsp Pumpkin Seeds', portionNote: 'Natural whole-food recovery snack', calories: 235, protein: 12.8, carbs: 16.5, fats: 13.2, fiber: 2.8 },
  ],
  dinner: [
    { dishName: 'Tawa Paneer (100g) + 2 Phulka Roti + Broccoli-Palak Sabzi', portionNote: 'Overnight whole-food muscle repair', calories: 475, protein: 26.8, carbs: 44.0, fats: 20.5, fiber: 9.2 },
    { dishName: 'Soya Chunks Bhurji + 2 Phulka + Moong Dal + Cucumber Salad', portionNote: 'High plant-protein light dinner', calories: 460, protein: 31.2, carbs: 56.0, fats: 10.4, fiber: 11.6 },
    { dishName: '2 Whole Wheat Roti + Thick Chana Dal + Curd + Green Sabzi', portionNote: 'Steady complex carbs & natural protein', calories: 455, protein: 21.8, carbs: 64.0, fats: 11.2, fiber: 12.4 },
  ],
};

const ENDURANCE_CARDIO_TEMPLATES: Record<MealSlotId, MealTemplate[]> = {
  early_morning: [
    { dishName: '1–2 Ripe Bananas + Pinch of Soaked Raisins (Pre-Run / Ride)', portionNote: '45 mins before cardio', calories: 175, protein: 2.1, carbs: 42.5, fats: 0.6, fiber: 4.2 },
    { dishName: 'Boiled Sweet Potato (120g) + Warm Water', portionNote: '60 mins before stamina session', calories: 148, protein: 2.2, carbs: 34.5, fats: 0.3, fiber: 4.0 },
    { dishName: 'Small Bowl Rolled Oats + 3 Soft Dates', portionNote: '60–75 mins before long session', calories: 220, protein: 6.2, carbs: 43.0, fats: 3.2, fiber: 5.2 },
  ],
  breakfast: [
    { dishName: '3 Steamed Idlis + Drumstick Sambar + Fresh Coconut Water', portionNote: 'Glycogen + electrolyte recovery', calories: 385, protein: 12.8, carbs: 72.0, fats: 5.4, fiber: 7.0 },
    { dishName: 'Indori Vegetable Poha + Roasted Peanuts + Curd', portionNote: 'Light iron-rich stamina breakfast', calories: 375, protein: 11.6, carbs: 58.0, fats: 10.6, fiber: 5.2 },
    { dishName: 'Multigrain Thalipeeth (2) + Homemade Curd + Banana', portionNote: 'Slow-release endurance carbs + protein', calories: 420, protein: 14.4, carbs: 67.0, fats: 10.2, fiber: 8.6 },
  ],
  mid_morning: [
    { dishName: 'Fresh Nimbu Pani (Rock Salt) + Orange / Pomegranate Bowl', portionNote: 'Electrolytes + Vitamin C', calories: 115, protein: 2.2, carbs: 26.8, fats: 0.6, fiber: 5.0 },
    { dishName: 'Chana Sattu Cooling Sharbat (Salted with Lemon)', portionNote: '30g sattu natural endurance drink', calories: 135, protein: 7.2, carbs: 21.0, fats: 1.8, fiber: 4.6 },
    { dishName: 'Fresh Tender Coconut Water + 6 Almonds', portionNote: 'Potassium replenishment', calories: 118, protein: 2.8, carbs: 14.5, fats: 5.6, fiber: 2.6 },
  ],
  lunch: [
    { dishName: 'Rajma + Brown Rice + Beetroot-Carrot Salad + Chaas', portionNote: 'Complex carbs + plant protein + nitric oxide', calories: 545, protein: 20.4, carbs: 89.0, fats: 10.4, fiber: 13.8 },
    { dishName: '2–3 Phulka Roti + Thick Toor Dal + Palak Sabzi + Curd', portionNote: 'Iron & glycogen replenishment thali', calories: 530, protein: 20.8, carbs: 82.0, fats: 11.8, fiber: 13.4 },
    { dishName: 'Chole + 2 Jowar Roti + Pomegranate-Cucumber Salad + Curd', portionNote: 'Anti-inflammatory endurance lunch', calories: 540, protein: 19.6, carbs: 84.0, fats: 12.2, fiber: 14.0 },
  ],
  evening_snack: [
    { dishName: 'Roasted Chana (35g) + Fresh Seasonal Fruit', portionNote: 'Clean carbs + natural protein', calories: 198, protein: 8.6, carbs: 37.0, fats: 2.2, fiber: 7.8 },
    { dishName: 'Sprouted Moong Chaat + Nimbu Pani', portionNote: 'Light electrolyte & fiber snack', calories: 148, protein: 9.0, carbs: 24.5, fats: 1.2, fiber: 6.4 },
    { dishName: 'Whole Wheat Roti Roll with Banana & Cinnamon', portionNote: 'Pre-evening ride/sport snack', calories: 215, protein: 4.8, carbs: 45.0, fats: 2.0, fiber: 5.2 },
  ],
  dinner: [
    { dishName: 'Warm Moong Dal Khichdi + Paneer Cubes (60g) + Green Sabzi', portionNote: 'Full-body overnight recovery bowl', calories: 455, protein: 22.0, carbs: 58.0, fats: 13.8, fiber: 9.4 },
    { dishName: '2 Whole Wheat Roti + Masoor Dal + Gajar-Matar Sabzi + Curd', portionNote: 'Warm recovery meal', calories: 445, protein: 18.4, carbs: 68.0, fats: 10.2, fiber: 11.8 },
    { dishName: '2 Phulka + Soya-Vegetable Curry + Fresh Salad', portionNote: 'Lean recovery dinner', calories: 440, protein: 24.6, carbs: 58.0, fats: 10.6, fiber: 11.2 },
  ],
};

function adaptTemplateForDiet(
  template: MealTemplate,
  dietPreference: DietPreference,
  tier: ActivityMealTier,
  slotId: MealSlotId,
): MealTemplate {
  let dishName = template.dishName;
  let portionNote = template.portionNote;
  let calories = template.calories;
  let protein = template.protein;

  if (dietPreference === 'vegan') {
    dishName = dishName
      .replace(/Tawa Paneer \(100g\)/gi, 'Tawa Tofu / Soya Chunks (100g)')
      .replace(/Grilled Paneer Cubes \(75g\)/gi, 'Grilled Tofu Cubes (75g)')
      .replace(/Paneer Cubes \(60g\)/gi, 'Roasted Soya / Tofu (60g)')
      .replace(/Palak Paneer \(100g\)/gi, 'Palak Tofu / Chana (100g)')
      .replace(/Stuffed Paneer-Palak Roti/gi, 'Stuffed Sattu-Palak Roti')
      .replace(/Paneer/gi, 'Tofu / Soya')
      .replace(/Toned Milk \(250ml\)/gi, 'Unsweetened Soy Beverage (250ml)')
      .replace(/with Toned Milk/gi, 'with Water & Chia')
      .replace(/Hung Curd \(Chakka\)|Hung Curd \(100g\)|Thick Homemade Curd|Homemade Curd|Light Curd|Fresh Curd|Plain Curd|Curd/gi, 'Roasted Chana-Mint Chutney')
      .replace(/Spiced Buttermilk \(Chaas\)|Light Jeera Chaas|Chaas/gi, 'Fresh Nimbu Pani');
  } else if (dietPreference === 'jain') {
    dishName = dishName
      .replace(/Beetroot-Carrot Salad/gi, 'Cucumber-Tomato-Coriander Salad')
      .replace(/Carrot-Beetroot Salad/gi, 'Cucumber-Cabbage Salad')
      .replace(/Cucumber-Carrot Salad/gi, 'Cucumber-Tomato Salad')
      .replace(/Gajar-Matar Sabzi/gi, 'Lauki-Matar Sabzi')
      .replace(/Boiled Sweet Potato \([^)]+\)/gi, 'Steamed Raw Banana & Moong Chaat');
  } else if (
    (dietPreference === 'eggetarian' || dietPreference === 'non_vegetarian') &&
    tier === 'gym_strength' &&
    slotId === 'breakfast'
  ) {
    dishName = '3 Boiled Eggs + 2 Multigrain Roti + Fresh Salad';
    portionNote = 'Whole-food egg recovery breakfast';
    calories = 445;
    protein = 26.8;
  }

  return {
    ...template,
    dishName,
    portionNote,
    calories,
    protein,
  };
}

/**
 * Generates a full 7-day (Sun–Sat) whole-food Indian meal plan tailored to the user's
 * active FitnessActivityId & DietPreference while preserving existing alarm clock times
 * and alarm ON/OFF switches.
 */
export function buildActivityTailoredWeeklyPlan(
  activityId: FitnessActivityId,
  dietPreference: DietPreference,
  existingPlan: WeeklyMealPlanState,
): { plan: WeeklyMealPlanState; summary: string } {
  const profile = getFitnessActivityById(activityId);
  const tier = resolveActivityMealTier(activityId);

  const templateSet =
    tier === 'yoga_sattvic'
      ? YOGA_SATTVIC_TEMPLATES
      : tier === 'gym_strength'
        ? GYM_STRENGTH_TEMPLATES
        : ENDURANCE_CARDIO_TEMPLATES;

  const nextDays = {} as Record<DayOfWeekKey, DayMealSchedule>;

  ORDERED_DAY_KEYS.forEach((dayKey, dayIndex) => {
    const existingSlots = existingPlan.days?.[dayKey]?.slots ?? [];
    const slots: PlannedMealSlot[] = MEAL_SLOT_DEFINITIONS.map((def) => {
      const prevSlot = existingSlots.find((s) => s.slotId === def.slotId);
      const pool = templateSet[def.slotId];
      const raw = pool[dayIndex % pool.length];
      const adapted = adaptTemplateForDiet(raw, dietPreference, tier, def.slotId);

      return {
        slotId: def.slotId,
        slotLabel: def.slotLabel,
        time24: prevSlot?.time24 ?? def.defaultTime24,
        alarmEnabled: prevSlot ? prevSlot.alarmEnabled : def.slotId === 'breakfast' || def.slotId === 'lunch' || def.slotId === 'dinner',
        ...adapted,
      };
    });

    nextDays[dayKey] = { dayKey, slots };
  });

  const summary =
    tier === 'yoga_sattvic'
      ? `Tailored 7-day ${profile.name} menu applied: light sattvic pre-yoga fuel, warm moong dal/khichdi recovery & high-fiber Indian meals (existing alarm times preserved).`
      : tier === 'gym_strength'
        ? `Tailored 7-day ${profile.name} menu applied: natural whole-food protein (paneer, soya, dal, chana, curd${dietPreference === 'eggetarian' || dietPreference === 'non_vegetarian' ? ', eggs' : ''}) + complex carbs, zero supplements (existing alarm times preserved).`
        : `Tailored 7-day ${profile.name} menu applied: complex carbs, natural electrolytes & balanced Indian home-cooked recovery meals (existing alarm times preserved).`;

  return {
    plan: {
      days: nextDays,
      dateOverrides: {},
      updatedAt: new Date().toISOString(),
    },
    summary,
  };
}

/**
 * Builds a concise hydration reminder line for the Meal Planner & AI Coach based on the active profile.
 */
export function buildActivityHydrationReminder(
  activityId: FitnessActivityId,
  weightKg: number,
): string {
  const profile = getFitnessActivityById(activityId);
  const water = computeActivityHydrationTarget(weightKg, profile);
  const topDrink = profile.hydrationDrinks[0]?.name ?? 'Nimbu Pani';
  const secondDrink = profile.hydrationDrinks[1]?.name ?? 'Tender Coconut Water';
  return `${water.totalLiters} L/day (~${water.glassesCount} glasses) · Natural electrolytes: ${topDrink} or ${secondDrink}`;
}

/**
 * Generates an activity-specific quick prompt chip for the AI Health & Food Coach.
 */
export function buildActivityCoachStarterChip(
  activityId: FitnessActivityId,
  weightKg: number,
): { id: string; label: string; emoji: string; prompt: string } {
  const profile = getFitnessActivityById(activityId);
  const water = computeActivityHydrationTarget(weightKg, profile);

  if (activityId === 'yoga') {
    return {
      id: 'active_mode_yoga',
      label: 'Yoga Sattvic Meal & Water',
      emoji: '🧘',
      prompt: `I am on Active Mode: Yoga (water goal ~${water.totalLiters}L/day). Suggest a light sattvic pre-yoga snack, balanced high-fiber post-yoga Indian home meal, and natural electrolyte hydration—using only whole foods, no supplements.`,
    };
  }
  if (activityId === 'gym' || activityId === 'strength_training') {
    return {
      id: `active_mode_${activityId}`,
      label: `${profile.shortName} Whole-Food Plan`,
      emoji: '💪',
      prompt: `I am on Active Mode: ${profile.name} (water goal ~${water.totalLiters}L/day). Build a pre- and post-workout Indian home-cooked protein & complex carb routine (paneer, soya, dal, chana, curd) with natural hydration—strictly without protein powders or supplements.`,
    };
  }
  return {
    id: `active_mode_${activityId}`,
    label: `${profile.shortName} Diet & Hydration`,
    emoji: '🌿',
    prompt: `I am on Active Mode: ${profile.name} (water goal ~${water.totalLiters}L/day). Recommend pre- and post-activity home-cooked Indian meals, fiber & natural protein sources, and natural electrolyte drinks without any unnecessary supplements.`,
  };
}
