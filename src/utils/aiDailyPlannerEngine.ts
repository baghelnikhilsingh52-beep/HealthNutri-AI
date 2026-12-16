import type {
  DayMealSchedule,
  DayOfWeekKey,
  DietPreference,
  IndianCityOption,
  MealSlotId,
  PlannedMealSlot,
  WeeklyMealPlanState,
} from '../types/nutriscan';
import type { CityGroceryPriceOverride } from './affordableProteinEngine';
import type { UserFoodRiskProfile } from './foodRiskAnalyzerEngine';
import {
  MEAL_SLOT_DEFINITIONS,
  ORDERED_DAY_KEYS,
  formatTime12h,
  normalizeTime24,
} from './mealPlannerEngine';

export type PlannerAgeGroupId =
  | 'teen_student'
  | 'young_adult'
  | 'adult'
  | 'senior_55_plus';

export type RoutinePresetId =
  | 'early_6am'
  | 'standard_7am'
  | 'relaxed_830am'
  | 'shift_worker'
  | 'custom';

export type SpecializedPlannerModeId =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'grocery'
  | 'yoga'
  | 'gym'
  | 'vegetarian'
  | 'non_vegetarian'
  | 'family'
  | 'healthy_ageing';

export interface PlannerAgeGroupOption {
  id: PlannerAgeGroupId;
  label: string;
  shortLabel: string;
  ageRange: string;
  nutritionFocus: string;
}

export const PLANNER_AGE_GROUPS: PlannerAgeGroupOption[] = [
  {
    id: 'teen_student',
    label: 'Teen / Student (13–19)',
    shortLabel: 'Teen (13–19)',
    ageRange: '13–19 yrs',
    nutritionFocus: 'Growth protein, iron, calcium & steady study focus',
  },
  {
    id: 'young_adult',
    label: 'Young Adult (20–35)',
    shortLabel: '20–35 yrs',
    ageRange: '20–35 yrs',
    nutritionFocus: 'Active energy, lean protein & busy workday balance',
  },
  {
    id: 'adult',
    label: 'Adult (36–55)',
    shortLabel: '36–55 yrs',
    ageRange: '36–55 yrs',
    nutritionFocus: 'Metabolic fiber, heart-friendly fats & portion balance',
  },
  {
    id: 'senior_55_plus',
    label: 'Senior / Healthy Ageing (55+)',
    shortLabel: 'Senior (55+)',
    ageRange: '55+ yrs',
    nutritionFocus: 'Easy digestion, bone calcium, muscle retention & low sodium',
  },
];

export interface RoutinePresetOption {
  id: Exclude<RoutinePresetId, 'custom'>;
  label: string;
  wakeTime24: string;
  sleepTime24: string;
  description: string;
}

export const ROUTINE_PRESETS: RoutinePresetOption[] = [
  {
    id: 'early_6am',
    label: '6:00 AM Early Riser',
    wakeTime24: '06:00',
    sleepTime24: '22:00',
    description: 'Early sunrise hydration, yoga/walk window & early light dinner',
  },
  {
    id: 'standard_7am',
    label: '7:00 AM Standard',
    wakeTime24: '07:00',
    sleepTime24: '22:45',
    description: 'Classic Indian home & office/college meal spacing',
  },
  {
    id: 'relaxed_830am',
    label: '8:30 AM Late Start',
    wakeTime24: '08:30',
    sleepTime24: '23:30',
    description: 'Later breakfast & steady afternoon-evening spacing',
  },
  {
    id: 'shift_worker',
    label: 'Shift Worker',
    wakeTime24: '14:00',
    sleepTime24: '06:00',
    description: 'Night/rotational shift meal timing anchored to afternoon wake-up',
  },
];

export interface PlannerRoutineProfile {
  ageGroup: PlannerAgeGroupId;
  routinePreset: RoutinePresetId;
  wakeTime24: string;
  sleepTime24: string;
  nightWindDownNote: string;
  updatedAt: string;
}

export interface FlexibleDailyTimings {
  wakeUp24: string;
  morningHydration24: string;
  breakfast24: string;
  midMorning24: string;
  lunch24: string;
  eveningSnack24: string;
  dinner24: string;
  nightWindDown24: string;
  sleep24: string;
  slotTimes: Record<MealSlotId, string>;
}

export interface SpecializedPlannerModeMeta {
  id: SpecializedPlannerModeId;
  label: string;
  shortLabel: string;
  tagline: string;
  highlightPills: string[];
  recommendedNote: string;
  appliesWeeklyMenu: boolean;
}

export const SPECIALIZED_PLANNER_MODES: SpecializedPlannerModeMeta[] = [
  {
    id: 'daily',
    label: 'Daily Meal Planner',
    shortLabel: 'Daily',
    tagline: 'Today’s flexible wake-up to night wind-down routine & meal alarms',
    highlightPills: ['8-Step Flow', 'Flexible Timings', 'Voice Alarms'],
    recommendedNote: 'Sample routine timings — adjust any slot to match your personal schedule.',
    appliesWeeklyMenu: false,
  },
  {
    id: 'weekly',
    label: 'Weekly Meal Planner',
    shortLabel: 'Weekly',
    tagline: 'Complete Sunday–Saturday 7-day Indian home food plan & calendar sync',
    highlightPills: ['Sun–Sat Variety', 'ICMR-NIN Macros', 'PDF & .ics Export'],
    recommendedNote: 'Plan all 7 days with distinct home-cooked dal, roti, sabzi & hydration rhythm.',
    appliesWeeklyMenu: true,
  },
  {
    id: 'monthly',
    label: 'Monthly Food Planner',
    shortLabel: 'Monthly',
    tagline: '4-week rotating Indian home-food blueprint with seasonal variety',
    highlightPills: ['4 Rotating Weeks', 'Zero Monotony', '1-Tap Apply Week'],
    recommendedNote: 'Rotate grains, dals & seasonal sabzis every week for broader micronutrients.',
    appliesWeeklyMenu: false,
  },
  {
    id: 'grocery',
    label: 'Grocery Planner',
    shortLabel: 'Grocery',
    tagline: 'Weekly & monthly ingredient list synced with Smart Buy List & city ₹ rates',
    highlightPills: ['City ₹ Rates', '1-Tap Smart Buy List', 'Weekly / Monthly'],
    recommendedNote: 'Quantities & local rates automatically adapt to your selected Indian city.',
    appliesWeeklyMenu: false,
  },
  {
    id: 'yoga',
    label: 'Yoga Nutrition Planner',
    shortLabel: 'Yoga',
    tagline: 'Light pre-yoga digestion, sattvic post-yoga meals, hydration & fiber',
    highlightPills: ['Sattvic Whole Foods', 'Light Digestion', 'Mindful Hydration'],
    recommendedNote: 'Keep a 90–120 min gap after a full meal before yoga asanas; eat warm & light.',
    appliesWeeklyMenu: true,
  },
  {
    id: 'gym',
    label: 'Gym Nutrition Planner',
    shortLabel: 'Gym',
    tagline: 'Pre/post workout carbs + whole-food Indian protein without unnecessary supplements',
    highlightPills: ['Whole-Food Protein', 'Pre/Post Fuel', 'No Supplements Needed'],
    recommendedNote: 'Prioritize dal, soya, paneer/tofu, chana, sprouts, curd or eggs/chicken per diet.',
    appliesWeeklyMenu: true,
  },
  {
    id: 'vegetarian',
    label: 'Vegetarian Meal Planner',
    shortLabel: 'Vegetarian',
    tagline: '100% pure veg high-protein & iron-balanced Indian home meals',
    highlightPills: ['100% Pure Veg', 'Dal + Grain Synergy', 'Iron + Vitamin C'],
    recommendedNote: 'Pairs pulses with millets/wheat and Vitamin C (lemon/amla) for better iron absorption.',
    appliesWeeklyMenu: true,
  },
  {
    id: 'non_vegetarian',
    label: 'Non-Vegetarian Meal Planner',
    shortLabel: 'Non-Veg',
    tagline: 'Balanced eggs, lean poultry/fish paired with fiber-rich vegetables & rotis',
    highlightPills: ['Eggs & Lean Meat', 'High Fiber Pairing', 'Low-Oil Home Style'],
    recommendedNote: 'Balances lean animal protein with generous sabzi, dal, salad & whole-grain rotis.',
    appliesWeeklyMenu: true,
  },
  {
    id: 'family',
    label: 'Family Meal Planner',
    shortLabel: 'Family',
    tagline: 'Shared home-cooked thali ideas that work for kids, working adults & elders together',
    highlightPills: ['One Kitchen Pot', 'Kids · Adults · Elders', 'Balanced Thali'],
    recommendedNote: 'Cook one wholesome Indian base meal and tailor spice, texture & portions per age.',
    appliesWeeklyMenu: true,
  },
  {
    id: 'healthy_ageing',
    label: 'Healthy Ageing Meal Education',
    shortLabel: 'Healthy Ageing 55+',
    tagline: 'Easy-to-digest, bone/calcium, muscle-preserving, low-sodium & hydration guide for 55+',
    highlightPills: ['Bone & Calcium', 'Muscle Preservation', 'Low Sodium & Gentle'],
    recommendedNote: 'Educational whole-food nutrition guide for 55+ adults — consult a doctor for medical care.',
    appliesWeeklyMenu: true,
  },
];

export const ROUTINE_TIMING_DISCLAIMER =
  'Sample routine timings — adjust any slot to match your personal schedule.';

export function inferDefaultAgeGroup(age?: number): PlannerAgeGroupId {
  if (typeof age !== 'number' || !Number.isFinite(age)) return 'young_adult';
  if (age <= 19) return 'teen_student';
  if (age <= 35) return 'young_adult';
  if (age <= 55) return 'adult';
  return 'senior_55_plus';
}

export function createDefaultPlannerRoutineProfile(age?: number): PlannerRoutineProfile {
  return {
    ageGroup: inferDefaultAgeGroup(age),
    routinePreset: 'standard_7am',
    wakeTime24: '07:00',
    sleepTime24: '22:45',
    nightWindDownNote:
      'Warm fennel (saunf) or haldi water, 10-min gentle walk after dinner & screen-free rest',
    updatedAt: new Date().toISOString(),
  };
}

function toMinutes(time24: string): number {
  const [h, m] = normalizeTime24(time24, '07:00').split(':').map((n) => parseInt(n, 10));
  return h * 60 + m;
}

function fromMinutesWrapped(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Calculates realistic, flexible daily time slots anchored to the user's Wake-Up & Sleep times.
 * Handles both daytime schedules and overnight shift-worker schedules cleanly.
 */
export function calculateFlexibleDailyTimings(
  wakeTime24: string,
  sleepTime24: string,
): FlexibleDailyTimings {
  const wakeMin = toMinutes(wakeTime24);
  const sleepMinRaw = toMinutes(sleepTime24);

  // Compute awake duration across midnight if needed (clamp between 12h and 18h for safe spacing)
  let awakeMinutes = sleepMinRaw - wakeMin;
  if (awakeMinutes <= 0) awakeMinutes += 1440;
  const clampedAwake = Math.max(720, Math.min(1080, awakeMinutes));

  const morningHydration24 = fromMinutesWrapped(wakeMin + 15);
  const breakfast24 = fromMinutesWrapped(wakeMin + 90);
  const midMorning24 = fromMinutesWrapped(wakeMin + Math.round(clampedAwake * 0.27));
  const lunch24 = fromMinutesWrapped(wakeMin + Math.round(clampedAwake * 0.42));
  const eveningSnack24 = fromMinutesWrapped(wakeMin + Math.round(clampedAwake * 0.67));
  // Keep dinner ~2h 15m before sleep for comfortable digestion
  const dinnerOffset = Math.min(
    Math.round(clampedAwake * 0.84),
    Math.max(Math.round(clampedAwake * 0.78), clampedAwake - 135),
  );
  const dinner24 = fromMinutesWrapped(wakeMin + dinnerOffset);
  const nightWindDown24 = fromMinutesWrapped(wakeMin + Math.max(dinnerOffset + 60, clampedAwake - 45));

  return {
    wakeUp24: normalizeTime24(wakeTime24, '07:00'),
    morningHydration24,
    breakfast24,
    midMorning24,
    lunch24,
    eveningSnack24,
    dinner24,
    nightWindDown24,
    sleep24: normalizeTime24(sleepTime24, '22:45'),
    slotTimes: {
      early_morning: morningHydration24,
      breakfast: breakfast24,
      mid_morning: midMorning24,
      lunch: lunch24,
      evening_snack: eveningSnack24,
      dinner: dinner24,
    },
  };
}

export function applyRoutineTimingsToWeeklyPlan(
  plan: WeeklyMealPlanState,
  routine: Pick<PlannerRoutineProfile, 'wakeTime24' | 'sleepTime24'>,
): WeeklyMealPlanState {
  const timings = calculateFlexibleDailyTimings(routine.wakeTime24, routine.sleepTime24);
  const nextDays = { ...plan.days };

  for (const dayKey of ORDERED_DAY_KEYS) {
    const existing = plan.days[dayKey]?.slots ?? [];
    nextDays[dayKey] = {
      dayKey,
      slots: existing.map((slot) => ({
        ...slot,
        time24: timings.slotTimes[slot.slotId] ?? slot.time24,
      })),
    };
  }

  return {
    ...plan,
    days: nextDays,
    updatedAt: new Date().toISOString(),
  };
}

type MealTemplate = Omit<PlannedMealSlot, 'slotId' | 'slotLabel' | 'time24' | 'alarmEnabled'>;

function sanitizeTemplateForProfile(
  tpl: MealTemplate,
  dietPreference: DietPreference,
  riskProfile?: UserFoodRiskProfile,
): MealTemplate {
  let dish = tpl.dishName;
  let portion = tpl.portionNote;

  const allergies = new Set(riskProfile?.allergies ?? []);
  const cautions = new Set(riskProfile?.dietaryCautions ?? []);
  const customLower = (riskProfile?.customAllergies ?? []).map((c) => c.toLowerCase());

  if (dietPreference === 'vegan' || allergies.has('dairy_lactose')) {
    dish = dish
      .replace(/Paneer/gi, 'Tofu')
      .replace(/Plain Curd|Fresh Curd|Curd|Dahi|Raita|Chaas \(Buttermilk\)|Chaas/gi, 'Lemon Mint Water')
      .replace(/Warm Milk|Haldi Milk|Milk/gi, 'Warm Oat/Soy Milk');
    portion = portion.replace(/dahi|curd|paneer|milk/gi, 'plant swap');
  }

  if (allergies.has('tree_nuts')) {
    dish = dish
      .replace(/5 Soaked Almonds|4 Walnuts|Almonds|Walnuts|Cashews|Dry Fruits/gi, 'Roasted Pumpkin & Sunflower Seeds');
    portion = portion.replace(/almonds|walnuts|halves/gi, 'seeds');
  }

  if (allergies.has('peanuts')) {
    dish = dish.replace(/Roasted Peanuts|Peanuts|Peanut Chutney/gi, 'Roasted Chana & Curry Leaves');
  }

  if (allergies.has('gluten_wheat')) {
    dish = dish
      .replace(/Whole Wheat Roti|Tawa Roti|Phulka Roti|Multigrain Roti|Roti/gi, 'Jowar / Bajra Roti')
      .replace(/Dalia|Multigrain Toast|Wheat/gi, 'Millet / Rice');
  }

  if (allergies.has('soy')) {
    dish = dish.replace(/Soya Chunks|Soya|Tofu/gi, 'Kala Chana / Moong Dal');
  }

  if (allergies.has('sesame')) {
    dish = dish.replace(/Sesame|Til/gi, 'Flax Seeds');
  }

  if (allergies.has('eggs_seafood') && /egg|omelette|fish|rohu|salmon/i.test(dish)) {
    dish = 'Moong Dal Chilla + Roasted Chana & Herb Salad';
  }

  if (dietPreference === 'jain' || cautions.has('jain_no_roots')) {
    dish = dish
      .replace(/Onion-Tomato|Pyaz-Tamatar/gi, 'Cucumber-Tomato')
      .replace(/Aloo|Potato/gi, 'Raw Banana (Kacha Kela)')
      .replace(/Beetroot|Carrot|Gajar/gi, 'Lauki & Cucumber')
      .replace(/Ginger|Garlic/gi, 'Elaichi & Jeera');
  }

  if (cautions.has('oxalate_caution')) {
    dish = dish
      .replace(/Palak Paneer/gi, 'Lauki Paneer (Low-Oxalate)')
      .replace(/Palak|Spinach|Beetroot/gi, 'Lauki / Cucumber');
  }

  if (cautions.has('high_sodium')) {
    dish = dish.replace(/Papad|Pickle|Achar/gi, 'Fresh Cucumber-Lemon Salad');
  }

  for (const custom of customLower) {
    if (custom.length >= 3 && dish.toLowerCase().includes(custom)) {
      dish = dish.replace(new RegExp(custom, 'gi'), 'Seasonal Home Sabzi');
    }
  }

  return {
    ...tpl,
    dishName: dish.replace(/\s+/g, ' ').trim(),
    portionNote: portion.replace(/\s+/g, ' ').trim(),
  };
}

const MODE_POOLS: Record<
  'yoga' | 'gym' | 'vegetarian' | 'non_vegetarian' | 'family' | 'healthy_ageing',
  Record<MealSlotId, MealTemplate[]>
> = {
  yoga: {
    early_morning: [
      { dishName: 'Warm Jeera-Tulsi Water + 4 Soaked Almonds', portionNote: '1 glass + 4 soaked', calories: 52, protein: 1.8, carbs: 2.2, fats: 4.0, fiber: 1.2 },
      { dishName: 'Warm Lemon-Amla Water + 1 tsp Soaked Chia', portionNote: '1 glass warm water', calories: 48, protein: 1.5, carbs: 4.2, fats: 2.5, fiber: 3.0 },
    ],
    breakfast: [
      { dishName: 'Warm Moong Dal Khichdi (Light Sattvic) + Cucumber', portionNote: '1 bowl + cucumber slices', calories: 310, protein: 12.6, carbs: 50.0, fats: 6.2, fiber: 6.8 },
      { dishName: 'Vegetable Dalia Upma + Fresh Mint Chutney', portionNote: '1.5 katori warm dalia', calories: 295, protein: 10.4, carbs: 49.0, fats: 6.0, fiber: 6.5 },
      { dishName: '2 Steamed Idlis + Light Vegetable Sambar', portionNote: '2 idlis + 1 katori sambar', calories: 285, protein: 9.8, carbs: 51.0, fats: 4.6, fiber: 5.2 },
    ],
    mid_morning: [
      { dishName: 'Fresh Papaya + Pomegranate Bowl', portionNote: '1 medium bowl (150g)', calories: 95, protein: 1.5, carbs: 22.0, fats: 0.4, fiber: 4.2 },
      { dishName: 'Fresh Coconut Water + 1 Guava', portionNote: '200ml + 1 medium guava', calories: 112, protein: 2.6, carbs: 24.0, fats: 0.8, fiber: 5.4 },
    ],
    lunch: [
      { dishName: '2 Phulka Roti + Yellow Moong Dal + Lauki Sabzi + Chaas', portionNote: '2 rotis + 1 katori dal + sabzi', calories: 455, protein: 17.5, carbs: 70.0, fats: 10.5, fiber: 12.2 },
      { dishName: '2 Jowar Roti + Turai Sabzi + Toor Dal + Kachumber Salad', portionNote: '2 rotis + dal + seasonal gourd', calories: 470, protein: 16.8, carbs: 73.0, fats: 10.8, fiber: 13.4 },
      { dishName: 'Steamed Hand-Pounded Rice + Kadhi + Stir-Fried Bhindi', portionNote: '1 bowl rice + 1 katori kadhi', calories: 480, protein: 15.2, carbs: 76.0, fats: 11.4, fiber: 9.8 },
    ],
    evening_snack: [
      { dishName: 'Roasted Makhana + Ginger-Tulsi Herbal Tea', portionNote: '1 cup makhana + 1 cup tea', calories: 130, protein: 4.2, carbs: 21.0, fats: 3.0, fiber: 2.8 },
      { dishName: 'Warm Sprouted Moong Soup with Black Pepper', portionNote: '1 bowl (200ml)', calories: 125, protein: 8.6, carbs: 19.0, fats: 1.4, fiber: 5.2 },
    ],
    dinner: [
      { dishName: '1.5 Katori Lauki-Moong Dal Khichdi + Roasted Jeera Curd', portionNote: 'Light early dinner', calories: 355, protein: 14.5, carbs: 56.0, fats: 7.4, fiber: 8.5 },
      { dishName: '2 Soft Phulka + Tinda / Parwal Sabzi + Light Masoor Dal', portionNote: '2 rotis + low-oil sabzi', calories: 375, protein: 15.2, carbs: 60.0, fats: 7.8, fiber: 10.2 },
    ],
  },
  gym: {
    early_morning: [
      { dishName: 'Pre-Workout Banana + 5 Soaked Almonds + Warm Water', portionNote: '1 banana + 5 almonds', calories: 145, protein: 3.4, carbs: 26.5, fats: 4.2, fiber: 3.4 },
      { dishName: 'Roasted Chana Sattu Drink (Lemon + Pinch Salt)', portionNote: '30g sattu in 250ml water', calories: 132, protein: 7.5, carbs: 21.0, fats: 2.0, fiber: 4.2 },
    ],
    breakfast: [
      { dishName: '3 Moong Dal Chilla Stuffed with Grated Paneer + Mint Chutney', portionNote: '3 chillas + 60g paneer', calories: 435, protein: 26.5, carbs: 42.0, fats: 16.5, fiber: 7.4 },
      { dishName: 'High-Protein Soya-Vegetable Poha + Roasted Peanuts + Curd', portionNote: '1 large bowl + 1/2 katori curd', calories: 420, protein: 24.0, carbs: 52.0, fats: 12.2, fiber: 6.8 },
      { dishName: 'Oats Besan Savoury Pancakes + Sprouts Chaat', portionNote: '2 pancakes + 1 katori sprouts', calories: 395, protein: 21.5, carbs: 48.0, fats: 11.4, fiber: 8.2 },
    ],
    mid_morning: [
      { dishName: 'Roasted Kala Chana + Buttermilk (Chaas)', portionNote: '45g roasted chana + 250ml chaas', calories: 210, protein: 12.4, carbs: 28.0, fats: 4.8, fiber: 6.5 },
      { dishName: 'Apple + Mixed Sprouts Lemon Bowl', portionNote: '1 apple + 100g sprouts', calories: 198, protein: 9.8, carbs: 36.0, fats: 1.5, fiber: 7.8 },
    ],
    lunch: [
      { dishName: '2 Whole Wheat Roti + Soya Chunks Matar Curry + Thick Dal + Curd', portionNote: '2 rotis + 50g dry soya + dal', calories: 585, protein: 34.5, carbs: 74.0, fats: 14.2, fiber: 14.6 },
      { dishName: 'Rajma Chawal + 80g Tawa Paneer + Kachumber Salad', portionNote: '1 bowl rajma-chawal + paneer', calories: 610, protein: 29.8, carbs: 82.0, fats: 16.8, fiber: 12.2 },
      { dishName: '2 Bajra Roti + Chana Dal + Palak Paneer (Low Oil) + Salad', portionNote: '2 rotis + dal + palak paneer', calories: 575, protein: 28.6, carbs: 66.0, fats: 19.5, fiber: 13.4 },
    ],
    evening_snack: [
      { dishName: 'Tawa Roasted Paneer Cubes (75g) + Cucumber-Tomato Chaat', portionNote: '75g paneer + lemon salad', calories: 235, protein: 16.2, carbs: 10.5, fats: 14.4, fiber: 2.6 },
      { dishName: 'Boiled Kabuli Chana Chaat + Ginger Tea (No Sugar)', portionNote: '1 bowl chana + 1 cup tea', calories: 220, protein: 11.8, carbs: 34.0, fats: 3.8, fiber: 7.5 },
    ],
    dinner: [
      { dishName: '2 Phulka Roti + Soya Bhurji + Mixed Dal + Green Salad', portionNote: '2 rotis + high-protein bhurji', calories: 480, protein: 30.2, carbs: 58.0, fats: 12.0, fiber: 11.8 },
      { dishName: '100g Grilled Paneer Tikka + 2 Jowar Roti + Mint Raita', portionNote: '100g paneer + 2 rotis', calories: 510, protein: 27.8, carbs: 46.0, fats: 22.4, fiber: 8.6 },
    ],
  },
  vegetarian: {
    early_morning: [
      { dishName: 'Warm Jeera-Amla Water + 5 Soaked Almonds', portionNote: '1 glass + 5 soaked almonds', calories: 60, protein: 2.1, carbs: 3.0, fats: 4.5, fiber: 1.5 },
      { dishName: 'Methi Water + 4 Walnuts', portionNote: '1 glass + 4 walnut halves', calories: 66, protein: 1.9, carbs: 2.8, fats: 5.6, fiber: 1.4 },
    ],
    breakfast: [
      { dishName: '2 Besan-Palak Chilla + Fresh Curd + Lemon Squeeze', portionNote: '2 chillas + 1/2 katori curd', calories: 330, protein: 15.8, carbs: 36.0, fats: 11.6, fiber: 6.4 },
      { dishName: 'Ragi Vegetable Idli + Drumstick Sambar', portionNote: '3 ragi idlis + 1 katori sambar', calories: 318, protein: 11.4, carbs: 54.0, fats: 5.2, fiber: 7.2 },
      { dishName: 'Moong Sprouts Poha + Lemon + Coriander', portionNote: '1.5 katori iron-rich poha', calories: 305, protein: 12.2, carbs: 48.0, fats: 6.8, fiber: 5.8 },
    ],
    mid_morning: [
      { dishName: 'Guava (Amrud) + Roasted Pumpkin Seeds', portionNote: '1 guava + 1 tbsp seeds', calories: 138, protein: 5.8, carbs: 19.0, fats: 5.0, fiber: 6.2 },
      { dishName: 'Seasonal Fruit Bowl + Chaas with Roasted Jeera', portionNote: '150g fruit + 200ml chaas', calories: 132, protein: 4.2, carbs: 24.0, fats: 2.0, fiber: 4.4 },
    ],
    lunch: [
      { dishName: '2 Multigrain Roti + Kala Chana Curry + Bhindi + Lemon Salad', portionNote: 'Iron + Vitamin C pairing', calories: 515, protein: 21.4, carbs: 74.0, fats: 13.0, fiber: 15.2 },
      { dishName: '2 Whole Wheat Roti + Palak Dal + Curd + Beetroot-Carrot Salad', portionNote: '2 rotis + 1.5 katori palak dal', calories: 495, protein: 19.8, carbs: 72.0, fats: 11.8, fiber: 14.0 },
      { dishName: 'Chole + Hand-Pounded Brown Rice + Kachumber + Mint Curd', portionNote: '1 katori chole + 1 bowl rice', calories: 530, protein: 18.6, carbs: 84.0, fats: 11.2, fiber: 13.6 },
    ],
    evening_snack: [
      { dishName: 'Roasted Chana + Amla Murabba (Low Sugar) / Herbal Chai', portionNote: '35g chana + 1 cup chai', calories: 165, protein: 8.4, carbs: 24.0, fats: 3.4, fiber: 5.2 },
      { dishName: 'Moong Sprouts Bhel with Pomegranate & Lemon', portionNote: '1 katori fresh sprouts chaat', calories: 148, protein: 9.2, carbs: 24.0, fats: 1.6, fiber: 6.0 },
    ],
    dinner: [
      { dishName: '2 Jowar Roti + Masoor Dal Tadka + Methi-Matar Sabzi', portionNote: '2 rotis + iron-rich dal', calories: 425, protein: 18.4, carbs: 64.0, fats: 9.4, fiber: 12.8 },
      { dishName: 'Moong Dal + Paneer Vegetable Khichdi + Cucumber Raita', portionNote: '1.5 katori + 1/2 katori raita', calories: 435, protein: 20.6, carbs: 56.0, fats: 13.2, fiber: 8.8 },
    ],
  },
  non_vegetarian: {
    early_morning: [
      { dishName: 'Warm Lemon Water + 5 Soaked Almonds', portionNote: '1 glass + 5 soaked almonds', calories: 58, protein: 2.0, carbs: 2.5, fats: 4.5, fiber: 1.4 },
      { dishName: 'Warm Jeera Water + 4 Walnuts', portionNote: '1 glass + 4 walnut halves', calories: 64, protein: 1.8, carbs: 2.2, fats: 5.5, fiber: 1.2 },
    ],
    breakfast: [
      { dishName: '2 Egg Vegetable Omelette + 2 Phulka Roti / Multigrain Toast', portionNote: '2 whole eggs + veggies + 2 roti', calories: 365, protein: 19.6, carbs: 38.0, fats: 14.2, fiber: 5.6 },
      { dishName: 'Egg Bhurji (2 Eggs + 1 White) + Vegetable Poha', portionNote: '1 bowl bhurji + 1 katori poha', calories: 390, protein: 22.4, carbs: 39.0, fats: 15.0, fiber: 4.4 },
      { dishName: '2 Boiled Eggs + Moong Dal Chilla + Mint Chutney', portionNote: '2 eggs + 1 chilla', calories: 345, protein: 21.8, carbs: 26.0, fats: 14.8, fiber: 4.8 },
    ],
    mid_morning: [
      { dishName: 'Fresh Guava + Buttermilk (Chaas)', portionNote: '1 medium guava + 200ml chaas', calories: 118, protein: 4.5, carbs: 20.0, fats: 2.2, fiber: 5.4 },
      { dishName: 'Papaya + Apple Bowl with Roasted Seeds', portionNote: '150g fruit + 1 tsp seeds', calories: 125, protein: 3.0, carbs: 24.0, fats: 2.4, fiber: 4.6 },
    ],
    lunch: [
      { dishName: 'Home-Style Chicken Curry (Low Oil, 140g) + 2 Whole Wheat Roti + Salad', portionNote: 'Lean chicken + 2 rotis + salad', calories: 530, protein: 35.4, carbs: 48.0, fats: 18.2, fiber: 8.2 },
      { dishName: 'Tawa Grilled Rohu Fish (140g) + 1 Bowl Rice + Yellow Dal + Bhindi', portionNote: 'Omega-3 fish + dal + sabzi', calories: 545, protein: 33.8, carbs: 62.0, fats: 16.5, fiber: 8.6 },
      { dishName: '2 Egg Curry (Low Oil) + 2 Jowar Roti + Lauki Sabzi + Salad', portionNote: '2 eggs + 2 rotis + fiber sabzi', calories: 495, protein: 23.4, carbs: 54.0, fats: 19.0, fiber: 10.4 },
    ],
    evening_snack: [
      { dishName: '2 Boiled Egg Whites + Roasted Chana + Ginger Tea', portionNote: '2 whites + 25g chana + chai', calories: 175, protein: 14.5, carbs: 19.0, fats: 2.8, fiber: 4.0 },
      { dishName: 'Sprouts Chaat with Cucumber, Tomato & Lemon', portionNote: '1 katori high-fiber snack', calories: 138, protein: 8.8, carbs: 22.0, fats: 1.4, fiber: 5.8 },
    ],
    dinner: [
      { dishName: 'Tandoori / Tawa Chicken Breast (130g) + 2 Phulka + Stir-Fried Greens', portionNote: 'Lean dinner + fiber greens', calories: 455, protein: 34.2, carbs: 42.0, fats: 13.8, fiber: 7.6 },
      { dishName: 'Steamed Fish Curry (130g) + 2 Soft Roti + Cucumber-Carrot Salad', portionNote: 'Light omega-3 dinner', calories: 440, protein: 30.8, carbs: 44.0, fats: 13.2, fiber: 7.4 },
    ],
  },
  family: {
    early_morning: [
      { dishName: 'Warm Water + Soaked Almonds (Adults) / Fruit Milkshake (Kids)', portionNote: 'Easy shared morning start', calories: 68, protein: 2.4, carbs: 4.5, fats: 4.2, fiber: 1.4 },
      { dishName: 'Warm Jeera-Tulsi Water + Seasonal Fruit Slices', portionNote: 'Gentle hydration for all ages', calories: 58, protein: 1.2, carbs: 13.0, fats: 0.4, fiber: 2.4 },
    ],
    breakfast: [
      { dishName: 'Family Vegetable Poha + Roasted Peanuts + Curd (Less Chilli)', portionNote: 'One-pot family breakfast', calories: 315, protein: 9.8, carbs: 48.0, fats: 9.0, fiber: 4.8 },
      { dishName: 'Soft Moong Dal Chilla + Mint Chutney + Curd', portionNote: 'Easy for kids & elders', calories: 300, protein: 14.8, carbs: 36.0, fats: 8.8, fiber: 5.6 },
      { dishName: 'Idli Sambar + Coconut Chutney (Mild Tadka)', portionNote: 'Steamed, gentle & filling', calories: 310, protein: 10.6, carbs: 54.0, fats: 5.4, fiber: 5.2 },
    ],
    mid_morning: [
      { dishName: 'Mixed Seasonal Fruit Platter (Papaya, Apple, Banana)', portionNote: 'Shared family fruit bowl', calories: 105, protein: 1.4, carbs: 25.0, fats: 0.5, fiber: 4.0 },
      { dishName: 'Roasted Makhana + Jeera Chaas', portionNote: 'Light crunchy snack', calories: 135, protein: 4.8, carbs: 20.5, fats: 3.2, fiber: 2.4 },
    ],
    lunch: [
      { dishName: 'Shared Indian Thali: 2 Phulka + Yellow Dal Tadka + Aloo-Gobi/Bhindi + Curd + Salad', portionNote: '1 kitchen pot for all ages', calories: 505, protein: 18.4, carbs: 74.0, fats: 13.2, fiber: 12.6 },
      { dishName: 'Family Rajma Chawal + Kachumber Salad + Plain Curd', portionNote: 'Kids love it; elders eat soft mash', calories: 520, protein: 18.0, carbs: 84.0, fats: 10.4, fiber: 11.4 },
      { dishName: '2 Roti + Besan Kadhi + Mix Veg Sabzi + Rice (Small Scoop)', portionNote: 'Comforting balanced thali', calories: 490, protein: 16.5, carbs: 74.0, fats: 12.2, fiber: 10.8 },
    ],
    evening_snack: [
      { dishName: 'Roasted Chana + Murmura Vegetable Bhel (Mild Spice)', portionNote: 'Shared 5 PM chai-time snack', calories: 160, protein: 7.4, carbs: 27.0, fats: 2.8, fiber: 4.8 },
      { dishName: 'Steamed Sweet Corn & Sprouts Chaat with Lemon', portionNote: 'Kids & elders friendly', calories: 150, protein: 7.6, carbs: 26.0, fats: 2.0, fiber: 5.2 },
    ],
    dinner: [
      { dishName: 'One-Pot Moong Dal Vegetable Khichdi + Curd + Mild Tadka', portionNote: 'Light, easy digestion for all', calories: 385, protein: 15.2, carbs: 61.0, fats: 8.0, fiber: 8.6 },
      { dishName: '2 Soft Phulka + Lauki-Chana Sabzi + Masoor Dal + Salad', portionNote: 'Balanced low-oil family dinner', calories: 405, protein: 16.4, carbs: 63.0, fats: 8.6, fiber: 10.8 },
    ],
  },
  healthy_ageing: {
    early_morning: [
      { dishName: 'Warm Plain Water + 4 Peeled Soaked Almonds (Soft)', portionNote: 'Gentle hydration & Vitamin E', calories: 48, protein: 1.6, carbs: 1.8, fats: 3.6, fiber: 1.0 },
      { dishName: 'Warm Saunf (Fennel) Water + 2 Soaked Walnuts', portionNote: 'Digestion-friendly morning start', calories: 46, protein: 1.2, carbs: 2.0, fats: 3.8, fiber: 0.9 },
    ],
    breakfast: [
      { dishName: 'Soft Ragi Vegetable Porridge / Ragi Dosa + Curd (Calcium-Rich)', portionNote: 'Bone-friendly ragi + easy chew', calories: 285, protein: 10.8, carbs: 46.0, fats: 5.6, fiber: 6.4 },
      { dishName: 'Soft Moong Dal Vegetable Dalia + Mint Chutney (Low Salt)', portionNote: 'High-fiber & gentle on gut', calories: 275, protein: 11.4, carbs: 45.0, fats: 5.0, fiber: 6.8 },
      { dishName: '2 Soft Steamed Idlis + Thin Toor Dal Sambar (Low Oil)', portionNote: 'Easy-to-digest protein + carbs', calories: 270, protein: 10.2, carbs: 48.0, fats: 4.0, fiber: 4.8 },
    ],
    mid_morning: [
      { dishName: 'Soft Ripe Papaya Bowl + Warm Jeera Chaas (No Extra Salt)', portionNote: 'Gut enzymes + calcium hydration', calories: 108, protein: 3.6, carbs: 21.0, fats: 1.6, fiber: 3.6 },
      { dishName: 'Stewed Apple with Cinnamon + 1 tbsp Roasted Flax/Sesame', portionNote: 'Soft texture + bone minerals', calories: 120, protein: 2.8, carbs: 20.0, fats: 3.6, fiber: 4.2 },
    ],
    lunch: [
      { dishName: '2 Soft Phulka (1/2 Ragi + Wheat) + Thick Moong Dal + Lauki + Curd', portionNote: 'Muscle protein + bone calcium', calories: 445, protein: 18.2, carbs: 66.0, fats: 10.4, fiber: 11.4 },
      { dishName: 'Soft Khichdi (Moong + Rice + Grated Carrot/Lauki) + Curd (Low Salt)', portionNote: 'Comforting & nutrient-dense', calories: 430, protein: 16.5, carbs: 68.0, fats: 9.2, fiber: 9.2 },
      { dishName: '2 Soft Roti + Palak-Paneer (Low Oil, Low Salt) + Masoor Dal', portionNote: 'Calcium, iron & lean protein', calories: 465, protein: 20.8, carbs: 56.0, fats: 15.2, fiber: 10.4 },
    ],
    evening_snack: [
      { dishName: 'Warm Clear Moong Dal & Vegetable Soup (Low Sodium) + Makhana', portionNote: 'Hydrating + muscle support', calories: 138, protein: 7.4, carbs: 21.0, fats: 2.4, fiber: 4.0 },
      { dishName: 'Ginger-Cardamom Light Tea (No Sugar) + Soft Besan Chilla (1 Small)', portionNote: 'Steady evening protein', calories: 152, protein: 6.8, carbs: 19.0, fats: 4.8, fiber: 3.4 },
    ],
    dinner: [
      { dishName: 'Early Light Dinner: Warm Moong-Oats Khichdi + Steamed Turai/Lauki', portionNote: 'Finish ~2 hrs before sleep', calories: 335, protein: 13.8, carbs: 54.0, fats: 6.4, fiber: 8.0 },
      { dishName: '1–2 Soft Phulka + Well-Cooked Toor Dal + Bottle Gourd Sabzi', portionNote: 'Easy night digestion & low salt', calories: 345, protein: 14.0, carbs: 56.0, fats: 6.8, fiber: 9.2 },
    ],
  },
};

/**
 * Generates a full 7-day Indian whole-food WeeklyMealPlanState tailored to the chosen specialized mode,
 * flexible wake-up/sleep timings, diet preference, age group, and personal allergy/caution profile.
 */
export function buildSpecializedWeeklyPlan(params: {
  modeId: SpecializedPlannerModeId;
  routine: Pick<PlannerRoutineProfile, 'ageGroup' | 'wakeTime24' | 'sleepTime24'>;
  dietPreference: DietPreference;
  riskProfile?: UserFoodRiskProfile;
  existingPlan: WeeklyMealPlanState;
}): { plan: WeeklyMealPlanState; summary: string } {
  const { modeId, routine, dietPreference, riskProfile, existingPlan } = params;
  const timings = calculateFlexibleDailyTimings(routine.wakeTime24, routine.sleepTime24);

  const effectivePoolKey: keyof typeof MODE_POOLS =
    modeId === 'yoga'
      ? 'yoga'
      : modeId === 'gym'
        ? 'gym'
        : modeId === 'vegetarian'
          ? 'vegetarian'
          : modeId === 'non_vegetarian'
            ? 'non_vegetarian'
            : modeId === 'family'
              ? 'family'
              : modeId === 'healthy_ageing' || routine.ageGroup === 'senior_55_plus'
                ? 'healthy_ageing'
                : dietPreference === 'non_vegetarian'
                  ? 'non_vegetarian'
                  : 'vegetarian';

  const pool = MODE_POOLS[effectivePoolKey];
  const effectiveDiet: DietPreference =
    modeId === 'vegetarian'
      ? 'vegetarian'
      : modeId === 'non_vegetarian'
        ? 'non_vegetarian'
        : dietPreference;

  // Age-group modest calorie/portion calibration multiplier
  const ageMultiplier =
    routine.ageGroup === 'teen_student'
      ? 1.06
      : routine.ageGroup === 'senior_55_plus'
        ? 0.9
        : 1.0;

  const nextDays = {} as Record<DayOfWeekKey, DayMealSchedule>;
  ORDERED_DAY_KEYS.forEach((dayKey, dayIdx) => {
    const existingById = new Map(
      (existingPlan.days[dayKey]?.slots ?? []).map((s) => [s.slotId, s]),
    );
    const slots: PlannedMealSlot[] = MEAL_SLOT_DEFINITIONS.map((def) => {
      const choices = pool[def.slotId];
      const base = choices[dayIdx % choices.length];
      const safe = sanitizeTemplateForProfile(base, effectiveDiet, riskProfile);
      const prev = existingById.get(def.slotId);
      return {
        slotId: def.slotId,
        slotLabel: def.slotLabel,
        time24: timings.slotTimes[def.slotId] ?? def.defaultTime24,
        dishName: safe.dishName,
        portionNote: safe.portionNote,
        calories: Math.round(safe.calories * ageMultiplier),
        protein: Math.round(safe.protein * ageMultiplier * 10) / 10,
        carbs: Math.round(safe.carbs * ageMultiplier * 10) / 10,
        fats: Math.round(safe.fats * ageMultiplier * 10) / 10,
        fiber: Math.round(safe.fiber * 10) / 10,
        alarmEnabled:
          prev?.alarmEnabled ??
          (def.slotId === 'breakfast' || def.slotId === 'lunch' || def.slotId === 'dinner'),
      };
    });
    nextDays[dayKey] = { dayKey, slots };
  });

  const modeMeta = SPECIALIZED_PLANNER_MODES.find((m) => m.id === modeId);
  const ageMeta = PLANNER_AGE_GROUPS.find((a) => a.id === routine.ageGroup);

  return {
    plan: {
      ...existingPlan,
      days: nextDays,
      updatedAt: new Date().toISOString(),
    },
    summary: `Applied ${modeMeta?.label ?? 'Personalized'} plan (${ageMeta?.shortLabel ?? 'Balanced'}, wake-up ${formatTime12h(routine.wakeTime24)}) across Sun–Sat with your allergy & diet guards.`,
  };
}

/**
 * Returns 4 distinct allergy-safe, diet-respecting Indian meal swap alternatives for 1-tap Swap Meal.
 */
export function getSwapMealAlternatives(params: {
  slotId: MealSlotId;
  currentDish: string;
  modeId: SpecializedPlannerModeId;
  dietPreference: DietPreference;
  riskProfile?: UserFoodRiskProfile;
}): MealTemplate[] {
  const { slotId, currentDish, modeId, dietPreference, riskProfile } = params;
  const preferredOrder: Array<keyof typeof MODE_POOLS> = [
    modeId === 'yoga'
      ? 'yoga'
      : modeId === 'gym'
        ? 'gym'
        : modeId === 'non_vegetarian'
          ? 'non_vegetarian'
          : modeId === 'family'
            ? 'family'
            : modeId === 'healthy_ageing'
              ? 'healthy_ageing'
              : 'vegetarian',
    'vegetarian',
    'yoga',
    'family',
    'gym',
    'healthy_ageing',
  ];

  if (dietPreference === 'non_vegetarian' && !preferredOrder.includes('non_vegetarian')) {
    preferredOrder.splice(1, 0, 'non_vegetarian');
  }

  const seen = new Set<string>([currentDish.trim().toLowerCase()]);
  const results: MealTemplate[] = [];

  for (const key of preferredOrder) {
    if (key === 'non_vegetarian' && dietPreference !== 'non_vegetarian' && modeId !== 'non_vegetarian') {
      continue;
    }
    for (const tpl of MODE_POOLS[key][slotId]) {
      const safe = sanitizeTemplateForProfile(tpl, dietPreference, riskProfile);
      const norm = safe.dishName.toLowerCase();
      if (seen.has(norm)) continue;
      seen.add(norm);
      results.push(safe);
      if (results.length >= 5) return results;
    }
  }

  return results;
}

export interface MonthlyWeekBlueprint {
  weekNumber: 1 | 2 | 3 | 4;
  themeTitle: string;
  grainFocus: string;
  dalProteinFocus: string;
  seasonalHighlight: string;
  sampleBreakfast: string;
  sampleLunch: string;
  sampleDinner: string;
  applyModeId: SpecializedPlannerModeId;
}

export function buildMonthlyFourWeekBlueprint(
  dietPreference: DietPreference,
  ageGroup: PlannerAgeGroupId,
  riskProfile?: UserFoodRiskProfile,
): MonthlyWeekBlueprint[] {
  const sanitize = (name: string) =>
    sanitizeTemplateForProfile(
      { dishName: name, portionNote: '', calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 },
      dietPreference,
      riskProfile,
    ).dishName;

  const isNonVeg = dietPreference === 'non_vegetarian';

  return [
    {
      weekNumber: 1,
      themeTitle: 'Week 1 · Foundation Dal-Roti & Gut Reset',
      grainFocus: 'Whole Wheat Phulka + Hand-Pounded Rice + Poha',
      dalProteinFocus: isNonVeg
        ? 'Yellow Moong Dal + Boiled Eggs + Curd'
        : 'Yellow Moong Dal + Roasted Chana + Paneer/Curd',
      seasonalHighlight: 'Lauki, Bhindi, Cucumber & Papaya for smooth digestion',
      sampleBreakfast: sanitize('Vegetable Poha + Roasted Peanuts / Sprouts'),
      sampleLunch: sanitize('2 Phulka Roti + Yellow Moong Dal + Bhindi Sabzi + Curd'),
      sampleDinner: sanitize('One-Pot Lauki-Moong Dal Khichdi + Roasted Jeera Curd'),
      applyModeId: ageGroup === 'senior_55_plus' ? 'healthy_ageing' : 'vegetarian',
    },
    {
      weekNumber: 2,
      themeTitle: 'Week 2 · Millet Rotation & High-Fiber Energy',
      grainFocus: 'Jowar Roti + Bajra / Ragi Idli + Vegetable Dalia',
      dalProteinFocus: isNonVeg
        ? 'Toor Dal + Tawa Fish / Chicken + Sprouts'
        : 'Kala Chana + Besan Chilla + Soya Matar',
      seasonalHighlight: 'Drumstick Sambar, Palak/Greens, Guava & Amla Vitamin C',
      sampleBreakfast: sanitize('Ragi Vegetable Idli + Drumstick Sambar'),
      sampleLunch: sanitize('2 Jowar Roti + Kala Chana Curry + Mix Veg + Lemon Salad'),
      sampleDinner: sanitize('2 Soft Roti + Masoor Dal + Methi-Matar Sabzi'),
      applyModeId: 'yoga',
    },
    {
      weekNumber: 3,
      themeTitle: 'Week 3 · Whole-Food Protein & Strength Focus',
      grainFocus: 'Multigrain Roti + Oats Khichdi + Brown Rice',
      dalProteinFocus: isNonVeg
        ? 'Egg Bhurji + Low-Oil Chicken Curry + Rajma'
        : 'Soya Bhurji + Rajma + Chana Dal + Paneer/Tofu',
      seasonalHighlight: 'Sprouted Moong Chaat, Pumpkin Seeds & Beetroot-Carrot Salad',
      sampleBreakfast: sanitize(
        isNonVeg ? '2 Egg Vegetable Omelette + 2 Phulka Roti' : '2 Moong Dal Chilla Stuffed with Paneer',
      ),
      sampleLunch: sanitize(
        isNonVeg
          ? 'Home-Style Chicken Curry (Low Oil) + 2 Roti + Salad'
          : '2 Whole Wheat Roti + Soya Chunks Matar + Thick Dal + Curd',
      ),
      sampleDinner: sanitize('Grilled Paneer/Tofu Tikka + 2 Jowar Roti + Mint Raita'),
      applyModeId: isNonVeg ? 'non_vegetarian' : 'gym',
    },
    {
      weekNumber: 4,
      themeTitle: 'Week 4 · Regional Indian Thali & Family Comfort',
      grainFocus: 'Phulka + Besan Kadhi-Chawal + Soft Millet Dalia',
      dalProteinFocus: 'Chole + Mixed Dal Tadka + Curd / Chaas + Sprouts',
      seasonalHighlight: 'Seasonal Fruits, Roasted Makhana & Warm Fennel Digestion Tea',
      sampleBreakfast: sanitize('Vegetable Dalia Upma + Fresh Curd'),
      sampleLunch: sanitize('2 Roti + Besan Kadhi + Seasonal Sabzi + Kachumber Salad'),
      sampleDinner: sanitize('Moong Dal Khichdi + Stir-Fried Beans + Cucumber Salad'),
      applyModeId: 'family',
    },
  ];
}

export interface FamilyThaliBlueprint {
  id: string;
  mealSlot: 'Breakfast' | 'Lunch' | 'Evening Snack' | 'Dinner';
  sharedBaseDish: string;
  hindiSubtitle: string;
  kidsAdaptation: string;
  adultsAdaptation: string;
  eldersAdaptation: string;
  sharedNutritionNote: string;
}

export function buildFamilySharedThaliGuide(
  dietPreference: DietPreference,
  riskProfile?: UserFoodRiskProfile,
): FamilyThaliBlueprint[] {
  const s = (t: string) =>
    sanitizeTemplateForProfile(
      { dishName: t, portionNote: '', calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 },
      dietPreference,
      riskProfile,
    ).dishName;

  return [
    {
      id: 'fam_breakfast',
      mealSlot: 'Breakfast',
      sharedBaseDish: s('Moong Dal Chilla + Mint-Coriander Chutney + Curd'),
      hindiSubtitle: 'मूंग दाल चीला + धनिया चटनी + दही',
      kidsAdaptation: 'Add grated paneer/cheese roll-up & mild seasoning for school tiffin.',
      adultsAdaptation: '2–3 crisp chillas with sprouted moong filling for 16–20g protein.',
      eldersAdaptation: 'Cook soft on low flame with grated lauki & serve warm for easy chewing.',
      sharedNutritionNote: 'Single soaked-dal batter feeds all 3 generations in 15 minutes.',
    },
    {
      id: 'fam_lunch',
      mealSlot: 'Lunch',
      sharedBaseDish: s('Phulka Roti + Yellow Dal Tadka + Seasonal Sabzi + Kachumber + Curd'),
      hindiSubtitle: 'फुल्का रोटी + दाल तड़का + मौसमी सब्ज़ी + सलाद + दही',
      kidsAdaptation: '1–2 ghee-brushed rotis + thick dal scoop + diced cucumber sticks.',
      adultsAdaptation: '2–3 rotis (wheat/jowar) + 1.5 katori dal + full salad bowl.',
      eldersAdaptation: 'Softer phulka dipped in warm low-salt dal + grated radish/cucumber.',
      sharedNutritionNote: 'Keep tadka mild in the main pot; adults can add green chilli on plate.',
    },
    {
      id: 'fam_snack',
      mealSlot: 'Evening Snack',
      sharedBaseDish: s('Roasted Makhana + Sprouted Moong Chaat + Fruit Platter'),
      hindiSubtitle: 'भुना मखाना + अंकुरित मूंग चाट + मौसमी फल',
      kidsAdaptation: 'Lightly roasted crunchy makhana + sweet seasonal fruit slices.',
      adultsAdaptation: 'Protein-rich sprouts chaat with lemon & roasted chana with less-sugar chai.',
      eldersAdaptation: 'Lightly steamed soft sprouts + warm ginger/cardamom tea or clear soup.',
      sharedNutritionNote: 'Zero maida biscuits or deep-fried namkeen — clean 5 PM family energy.',
    },
    {
      id: 'fam_dinner',
      mealSlot: 'Dinner',
      sharedBaseDish: s('One-Pot Moong Dal Vegetable Khichdi + Curd / Chaas'),
      hindiSubtitle: 'मूंग दाल सब्ज़ी खिचड़ी + दही / छाछ',
      kidsAdaptation: 'Serve with 1 tsp desi ghee & soft boiled veggies for growth calories.',
      adultsAdaptation: 'Add extra dal + sautéed paneer/soya or side salad for steady satiety.',
      eldersAdaptation: 'Slightly softer water consistency, low salt & finished 2 hours before sleep.',
      sharedNutritionNote: 'Lightest one-pot Indian dinner supporting calm sleep for the whole family.',
    },
  ];
}

export interface HealthyAgeingPillar {
  id: string;
  title: string;
  whyItMatters: string;
  indianWholeFoods: string[];
  dailyHabitTip: string;
}

export interface HealthyAgeingEducationGuide {
  headline: string;
  subheadline: string;
  pillars: HealthyAgeingPillar[];
  sampleGentleDay: Array<{ timeLabel: string; slotTitle: string; meal: string }>;
  educationalNote: string;
}

export function buildHealthyAgeingEducationGuide(
  dietPreference: DietPreference,
  riskProfile?: UserFoodRiskProfile,
): HealthyAgeingEducationGuide {
  const s = (t: string) =>
    sanitizeTemplateForProfile(
      { dishName: t, portionNote: '', calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 },
      dietPreference,
      riskProfile,
    ).dishName;

  return {
    headline: 'Healthy Ageing Meal Education (55+)',
    subheadline:
      'Gentle Indian whole-food nutrition focused on bone strength, muscle maintenance, easy digestion, low sodium, and steady hydration.',
    pillars: [
      {
        id: 'bone_calcium',
        title: 'Bone & Joint Strength (Calcium + Vitamin D)',
        whyItMatters: 'Supports bone density and mobility after age 55.',
        indianWholeFoods: [
          s('Ragi (Nachni) Roti / Porridge'),
          s('Fresh Curd / Chaas or Calcium-Set Tofu'),
          s('Roasted Sesame (Til) & Drumstick Leaves'),
        ],
        dailyHabitTip: 'Combine 15 mins of morning sunlight with calcium-rich ragi or curd.',
      },
      {
        id: 'muscle_preserve',
        title: 'Muscle Preservation (Easy-to-Digest Protein)',
        whyItMatters: 'Spread gentle protein across all 3 meals to maintain daily strength.',
        indianWholeFoods: [
          s('Yellow Moong Dal & Masoor Dal'),
          s('Soft Paneer / Tofu / Roasted Sattu'),
          dietPreference === 'non_vegetarian'
            ? 'Soft Boiled Eggs / Steamed Fish'
            : s('Well-Cooked Sprouts & Besan Chilla'),
        ],
        dailyHabitTip: 'Include 1 katori thick dal or soft protein in breakfast, lunch & dinner.',
      },
      {
        id: 'low_sodium_heart',
        title: 'Low-Sodium & Heart-Friendly Spicing',
        whyItMatters: 'Excess salt from pickles, papad & packaged snacks raises fluid load.',
        indianWholeFoods: [
          'Lemon, Roasted Jeera, Dhaniya & Mint for natural flavour',
          'Home-cooked low-oil Lauki, Turai, Parwal & Bhindi',
          'Whole oats, barley & jowar for soluble fiber',
        ],
        dailyHabitTip: 'Swap salty papad/achar for fresh cucumber-lemon salad and roasted jeera.',
      },
      {
        id: 'digestion_hydration',
        title: 'Gentle Digestion & Steady Hydration',
        whyItMatters: 'Thirst signals weaken with age; warm fluids keep digestion smooth.',
        indianWholeFoods: [
          'Warm plain water, saunf water & light clear moong soup',
          'Ripe papaya, stewed apple & soft khichdi',
          s('Diluted Jeera Chaas (No Extra Salt) at lunch'),
        ],
        dailyHabitTip: 'Sip 7–8 glasses spread before 7 PM and finish dinner 2 hours before sleep.',
      },
    ],
    sampleGentleDay: [
      {
        timeLabel: '6:30 AM',
        slotTitle: 'Morning Hydration',
        meal: s('Warm plain or saunf water + 4 peeled soaked almonds'),
      },
      {
        timeLabel: '8:00 AM',
        slotTitle: 'Calcium-Rich Breakfast',
        meal: s('Soft Ragi Dalia / 2 Steamed Idlis + light sambar'),
      },
      {
        timeLabel: '11:00 AM',
        slotTitle: 'Mid-Morning Fruit',
        meal: s('Soft ripe papaya bowl + warm jeera chaas (no extra salt)'),
      },
      {
        timeLabel: '1:15 PM',
        slotTitle: 'Balanced Lunch',
        meal: s('2 soft phulkas + thick moong dal + lauki sabzi + curd'),
      },
      {
        timeLabel: '4:45 PM',
        slotTitle: 'Light Evening Sip',
        meal: s('Warm clear moong soup + 1 cup roasted makhana'),
      },
      {
        timeLabel: '7:30 PM',
        slotTitle: 'Early Gentle Dinner',
        meal: s('Warm Moong-Oats Khichdi + steamed turai (low salt)'),
      },
    ],
    educationalNote:
      'Educational nutrition guide based on ICMR-NIN dietary guidelines for older adults — not medical treatment. Please consult your doctor or clinical dietitian for diabetes, kidney, BP, or medication-specific diets.',
  };
}

export interface PlannerGroceryItem {
  id: string;
  category:
    | 'Grains & Atta'
    | 'Dal & Pulses'
    | 'Dairy & Protein'
    | 'Fresh Vegetables'
    | 'Seasonal Fruits'
    | 'Dry Fruits & Healthy Oils';
  name: string;
  buyQuery: string;
  quantityLabel: string;
  estimatedInr: number;
  unitRateNote: string;
}

export interface PlannerGrocerySummary {
  timeframe: 'weekly' | 'monthly';
  cityLabel: string;
  totalEstimatedInr: number;
  items: PlannerGroceryItem[];
}

export function buildPlannerGrocerySummary(params: {
  timeframe: 'weekly' | 'monthly';
  dietPreference: DietPreference;
  city: IndianCityOption;
  communityPrices: Record<string, CityGroceryPriceOverride>;
  riskProfile?: UserFoodRiskProfile;
}): PlannerGrocerySummary {
  const { timeframe, dietPreference, city, communityPrices, riskProfile } = params;
  const mult = timeframe === 'monthly' ? 4 : 1;
  const allergies = new Set(riskProfile?.allergies ?? []);
  const noDairy = dietPreference === 'vegan' || allergies.has('dairy_lactose');
  const noNuts = allergies.has('tree_nuts');
  const noWheat = allergies.has('gluten_wheat');
  const noSoy = allergies.has('soy');

  const isMetroCity =
    /mumbai|delhi|bengaluru|bangalore|hyderabad|chennai|kolkata|pune|gurugram|noida/i.test(
      city.city || city.label,
    );
  const tierFactor = isMetroCity ? 1.07 : 1.0;

  const rate = (
    itemId: string,
    defaultPerKgOrL: number,
  ): number => {
    const direct = communityPrices[itemId];
    if (direct && typeof direct.pricePer100Inr === 'number' && direct.pricePer100Inr > 0) {
      return Math.round(direct.pricePer100Inr * 10);
    }
    return Math.round(defaultPerKgOrL * tierFactor);
  };

  const rawItems: Array<{
    id: string;
    category: PlannerGroceryItem['category'];
    name: string;
    buyQuery: string;
    weeklyQty: number;
    unit: string;
    unitPrice: number;
    rateLabel: string;
  }> = [
    {
      id: 'grain_atta',
      category: 'Grains & Atta',
      name: noWheat ? 'Jowar & Bajra Millet Atta' : 'Whole Wheat Chakki Atta',
      buyQuery: noWheat ? 'Jowar Roti' : 'Whole Wheat Roti',
      weeklyQty: 1.5,
      unit: 'kg',
      unitPrice: noWheat ? 62 : rate('wheat_atta', 42),
      rateLabel: noWheat ? '₹62/kg' : `₹${rate('wheat_atta', 42)}/kg`,
    },
    {
      id: 'grain_poha_oats',
      category: 'Grains & Atta',
      name: 'Poha, Dalia & Rolled Oats',
      buyQuery: 'Oats',
      weeklyQty: 0.75,
      unit: 'kg',
      unitPrice: 78,
      rateLabel: '₹78/kg',
    },
    {
      id: 'dal_moong',
      category: 'Dal & Pulses',
      name: 'Yellow Moong Dal & Toor Dal',
      buyQuery: 'Moong Dal',
      weeklyQty: 0.75,
      unit: 'kg',
      unitPrice: rate('moong_dal', 130),
      rateLabel: `₹${rate('moong_dal', 130)}/kg`,
    },
    {
      id: 'dal_chana',
      category: 'Dal & Pulses',
      name: 'Roasted Chana & Kala Chana',
      buyQuery: 'Roasted Chana',
      weeklyQty: 0.5,
      unit: 'kg',
      unitPrice: rate('roasted_chana', 120),
      rateLabel: `₹${rate('roasted_chana', 120)}/kg`,
    },
    ...(!noDairy
      ? [
          {
            id: 'protein_milk_curd',
            category: 'Dairy & Protein' as const,
            name: 'Toned Milk & Fresh Curd (Dahi)',
            buyQuery: 'Curd',
            weeklyQty: 3.5,
            unit: 'L',
            unitPrice: rate('toned_milk', 56),
            rateLabel: `₹${rate('toned_milk', 56)}/L`,
          },
          {
            id: 'protein_paneer',
            category: 'Dairy & Protein' as const,
            name: 'Fresh Malai / Low-Fat Paneer',
            buyQuery: 'Paneer',
            weeklyQty: 0.4,
            unit: 'kg',
            unitPrice: rate('paneer_local', 380),
            rateLabel: `₹${rate('paneer_local', 380)}/kg`,
          },
        ]
      : [
          {
            id: 'protein_plant',
            category: 'Dairy & Protein' as const,
            name: noSoy ? 'Whole Moong Sprouts & Besan' : 'Firm Tofu & Unsweetened Soy Milk',
            buyQuery: noSoy ? 'Moong Sprouts' : 'Tofu',
            weeklyQty: 0.5,
            unit: 'kg',
            unitPrice: 160,
            rateLabel: '₹160/kg',
          },
        ]),
    ...(dietPreference === 'non_vegetarian' && !allergies.has('eggs_seafood')
      ? [
          {
            id: 'protein_eggs_chicken',
            category: 'Dairy & Protein' as const,
            name: 'Farm Eggs (12 pcs) & Lean Chicken Breast',
            buyQuery: 'Boiled Eggs',
            weeklyQty: 0.5,
            unit: 'kg',
            unitPrice: rate('chicken_breast', 280),
            rateLabel: `₹${rate('chicken_breast', 280)}/kg`,
          },
        ]
      : !noSoy
        ? [
            {
              id: 'protein_soya',
              category: 'Dairy & Protein' as const,
              name: 'Soya Chunks (High-Protein)',
              buyQuery: 'Soya Chunks',
              weeklyQty: 0.25,
              unit: 'kg',
              unitPrice: rate('soya_chunks', 160),
              rateLabel: `₹${rate('soya_chunks', 160)}/kg`,
            },
          ]
        : []),
    {
      id: 'veg_gourd_greens',
      category: 'Fresh Vegetables',
      name: 'Lauki, Bhindi, Palak & Seasonal Sabzi',
      buyQuery: 'Lauki',
      weeklyQty: 2.5,
      unit: 'kg',
      unitPrice: 48,
      rateLabel: '₹48/kg avg',
    },
    {
      id: 'veg_salad',
      category: 'Fresh Vegetables',
      name: 'Cucumber, Tomato, Coriander & Lemon',
      buyQuery: 'Cucumber',
      weeklyQty: 1.5,
      unit: 'kg',
      unitPrice: 44,
      rateLabel: '₹44/kg avg',
    },
    {
      id: 'fruits_seasonal',
      category: 'Seasonal Fruits',
      name: 'Papaya, Apple, Banana, Guava & Amla',
      buyQuery: 'Papaya',
      weeklyQty: 2.0,
      unit: 'kg',
      unitPrice: 85,
      rateLabel: '₹85/kg avg',
    },
    {
      id: 'dryfruits_oils',
      category: 'Dry Fruits & Healthy Oils',
      name: noNuts
        ? 'Pumpkin & Flax Seeds + Cold-Pressed Mustard Oil'
        : 'Almonds, Walnuts, Makhana & Mustard/Groundnut Oil',
      buyQuery: noNuts ? 'Pumpkin Seeds' : 'Almonds',
      weeklyQty: 0.25,
      unit: 'kg',
      unitPrice: noNuts ? 360 : 520,
      rateLabel: noNuts ? '₹360/kg avg' : '₹520/kg avg',
    },
  ];

  const items: PlannerGroceryItem[] = rawItems.map((row) => {
    const qty = Math.round(row.weeklyQty * mult * 10) / 10;
    const est = Math.max(25, Math.round(qty * row.unitPrice));
    return {
      id: row.id,
      category: row.category,
      name: row.name,
      buyQuery: row.buyQuery,
      quantityLabel: `${qty} ${row.unit}`,
      estimatedInr: est,
      unitRateNote: row.rateLabel,
    };
  });

  const totalEstimatedInr = items.reduce((sum, i) => sum + i.estimatedInr, 0);

  return {
    timeframe,
    cityLabel: city.label,
    totalEstimatedInr,
    items,
  };
}

// ============================================================================
// PART 2: SMART FAMILY PLATE METHOD, HEALTHY AGEING EDUCATION,
// 1-TAP PLAN INGREDIENT SYNC & REGISTERED DIETITIAN SUPPORT
// ============================================================================

export interface FamilyPlateAgeAdjustment {
  id: 'teens' | 'adults' | 'seniors';
  groupLabel: string;
  ageHint: string;
  rotiRicePortion: string;
  dalProteinPortion: string;
  sabziSaladPortion: string;
  plateTip: string;
}

export interface SmartFamilyPlateGuide {
  title: string;
  baseMealFormula: string;
  subtitle: string;
  adjustments: FamilyPlateAgeAdjustment[];
}

export const SMART_FAMILY_PLATE_METHOD: SmartFamilyPlateGuide = {
  title: 'Smart Family Plate Method (1 Base Pot, 3 Generations)',
  baseMealFormula: 'Dal + Seasonal Sabzi + Roti / Rice + Salad / Curd',
  subtitle:
    'Cook one mild, wholesome Indian home meal and simply adjust plate ratios at serving time — zero need to cook 3 separate meals.',
  adjustments: [
    {
      id: 'teens',
      groupLabel: 'Growing Teens & Students',
      ageHint: '13–19 yrs',
      rotiRicePortion: '2–3 whole-wheat/millet rotis or 1.5 katori rice + 1 tsp desi ghee',
      dalProteinPortion: '1.5 katori thick dal + paneer/curd/sprouts (or boiled egg if non-veg)',
      sabziSaladPortion: '1 katori seasonal sabzi + crunchy cucumber/carrot sticks',
      plateTip: 'Higher growth calories, iron & calcium for school, sports & study focus.',
    },
    {
      id: 'adults',
      groupLabel: 'Active Working Adults',
      ageHint: '20–55 yrs',
      rotiRicePortion: '2 phulkas (or 1 wheat + 1 jowar/bajra roti) or measured 1 katori rice',
      dalProteinPortion: '1.5 katori thick dal / chana / rajma / soya + 1 bowl fresh curd or chaas',
      sabziSaladPortion: '1.5 katori seasonal sabzi + generous kachumber salad with lemon',
      plateTip: 'Fill half the plate with sabzi + salad + dal first for steady afternoon energy.',
    },
    {
      id: 'seniors',
      groupLabel: 'Seniors / Elders',
      ageHint: '55+ yrs',
      rotiRicePortion: '1–2 very soft phulkas dipped in warm dal or soft khichdi / dalia',
      dalProteinPortion: '1–1.5 katori smooth yellow moong/masoor dal + soft paneer/curd/sattu',
      sabziSaladPortion: '1 katori well-cooked low-oil gourd/leafy sabzi + grated cucumber (low salt)',
      plateTip: 'Keep tadka gentle, avoid extra salt/achar, and serve dinner 2 hours before sleep.',
    },
  ],
};

export interface HealthyAgeingEducationCard {
  id: string;
  title: string;
  badge: string;
  summary: string;
  examples: string[];
}

export const HEALTHY_AGEING_QUICK_CARDS: HealthyAgeingEducationCard[] = [
  {
    id: 'soft_digestible',
    title: 'Soft & Easy-to-Digest Home Foods',
    badge: 'Gentle Gut',
    summary:
      'Choose warm, freshly cooked meals that require minimal digestive strain while keeping natural fiber intact.',
    examples: ['Moong Dal Khichdi', 'Steamed Lauki / Turai / Carrots', 'Fresh Curd & Diluted Chaas', 'Peeled Soaked Almonds & Seeds'],
  },
  {
    id: 'muscle_protein',
    title: 'Protein to Prevent Age-Related Muscle Loss',
    badge: 'Strength 55+',
    summary:
      'Distribute gentle whole-food protein evenly across breakfast, lunch, and dinner to preserve leg strength and balance.',
    examples: ['Thick Moong / Masoor Dal', 'Soft Low-Fat Paneer / Tofu', 'Roasted Chana Sattu', 'Steamed Sprouts / Soft Eggs'],
  },
  {
    id: 'calcium_vitd',
    title: 'Calcium & Vitamin D for Bone Density',
    badge: 'Bone Health',
    summary:
      'Pair everyday Indian calcium sources with 15 minutes of morning sunlight to support strong bones and joints.',
    examples: ['Ragi (Nachni) Roti / Dalia', 'Fresh Curd / Homemade Paneer', 'Roasted Sesame (Til)', 'Drumstick (Moringa) Leaves'],
  },
  {
    id: 'gentle_hydration',
    title: 'Gentle All-Day Hydration Reminders',
    badge: 'Hydration',
    summary:
      'Thirst cues soften after 55 — sip warm fluids steadily through morning and afternoon instead of large gulps at night.',
    examples: ['Warm Plain / Saunf Water', 'Clear Moong Dal Soup', 'Unsalted Jeera Chaas', 'Coconut Water / Nimbu Pani'],
  },
  {
    id: 'low_salt_sugar',
    title: 'Lower Salt & Added Sugar Balance',
    badge: 'Heart & BP Smart',
    summary:
      'Boost flavour naturally with Indian kitchen spices and citrus rather than pickles, papad, namkeen, or sugary chai.',
    examples: ['Fresh Lemon & Coriander', 'Roasted Jeera & Ginger', 'Stewed Apple / Ripe Papaya', 'Unsweetened Roasted Makhana'],
  },
];

interface IngredientMappingRule {
  id: string;
  keywords: RegExp;
  category: PlannerGroceryItem['category'];
  name: string;
  buyQuery: string;
  weeklyQty: number;
  unit: string;
  unitPrice: number;
  allergen?: 'dairy_lactose' | 'tree_nuts' | 'peanuts' | 'gluten_wheat' | 'soy' | 'eggs_seafood';
}

const PLAN_INGREDIENT_RULES: IngredientMappingRule[] = [
  {
    id: 'ing_wheat_atta',
    keywords: /\b(roti|phulka|chapati|paratha|dalia|wheat|multigrain)\b/i,
    category: 'Grains & Atta',
    name: 'Whole Wheat Chakki Atta / Dalia',
    buyQuery: 'Whole Wheat Roti',
    weeklyQty: 1.5,
    unit: 'kg',
    unitPrice: 44,
    allergen: 'gluten_wheat',
  },
  {
    id: 'ing_millet_atta',
    keywords: /\b(jowar|bajra|ragi|nachni|millet|besan|chilla)\b/i,
    category: 'Grains & Atta',
    name: 'Jowar, Ragi & Besan Flour',
    buyQuery: 'Ragi',
    weeklyQty: 0.75,
    unit: 'kg',
    unitPrice: 74,
  },
  {
    id: 'ing_poha_oats_rice',
    keywords: /\b(poha|oats|rice|idli|khichdi|upma|brown rice)\b/i,
    category: 'Grains & Atta',
    name: 'Poha, Rolled Oats & Hand-Pounded Rice',
    buyQuery: 'Oats',
    weeklyQty: 1.0,
    unit: 'kg',
    unitPrice: 78,
  },
  {
    id: 'ing_moong_toor_dal',
    keywords: /\b(moong|toor|masoor|dal|khichdi|sambar|sprout)\b/i,
    category: 'Dal & Pulses',
    name: 'Yellow Moong Dal, Masoor & Toor Dal',
    buyQuery: 'Moong Dal',
    weeklyQty: 0.75,
    unit: 'kg',
    unitPrice: 132,
  },
  {
    id: 'ing_chana_rajma',
    keywords: /\b(chana|rajma|chole|sattu|sprouts)\b/i,
    category: 'Dal & Pulses',
    name: 'Kala Chana, Roasted Chana & Rajma',
    buyQuery: 'Roasted Chana',
    weeklyQty: 0.5,
    unit: 'kg',
    unitPrice: 126,
  },
  {
    id: 'ing_curd_milk',
    keywords: /\b(curd|dahi|chaas|buttermilk|raita|milk|haldi)\b/i,
    category: 'Dairy & Protein',
    name: 'Toned Milk & Fresh Curd (Dahi / Chaas)',
    buyQuery: 'Curd',
    weeklyQty: 3.0,
    unit: 'L',
    unitPrice: 58,
    allergen: 'dairy_lactose',
  },
  {
    id: 'ing_paneer',
    keywords: /\b(paneer)\b/i,
    category: 'Dairy & Protein',
    name: 'Fresh Low-Fat / Malai Paneer',
    buyQuery: 'Paneer',
    weeklyQty: 0.4,
    unit: 'kg',
    unitPrice: 380,
    allergen: 'dairy_lactose',
  },
  {
    id: 'ing_soya_tofu',
    keywords: /\b(soya|tofu)\b/i,
    category: 'Dairy & Protein',
    name: 'Soya Chunks / Firm Tofu',
    buyQuery: 'Soya Chunks',
    weeklyQty: 0.3,
    unit: 'kg',
    unitPrice: 170,
    allergen: 'soy',
  },
  {
    id: 'ing_eggs_chicken',
    keywords: /\b(egg|omelette|chicken|fish)\b/i,
    category: 'Dairy & Protein',
    name: 'Farm Eggs & Lean Chicken / Fish',
    buyQuery: 'Boiled Eggs',
    weeklyQty: 0.5,
    unit: 'kg',
    unitPrice: 270,
    allergen: 'eggs_seafood',
  },
  {
    id: 'ing_gourd_greens',
    keywords: /\b(lauki|turai|bhindi|palak|methi|sabzi|beans|drumstick|broccoli|veg)\b/i,
    category: 'Fresh Vegetables',
    name: 'Lauki, Bhindi, Palak, Beans & Seasonal Sabzi',
    buyQuery: 'Lauki',
    weeklyQty: 2.2,
    unit: 'kg',
    unitPrice: 48,
  },
  {
    id: 'ing_salad_herbs',
    keywords: /\b(cucumber|salad|kachumber|lemon|coriander|mint|tomato|carrot|beetroot)\b/i,
    category: 'Fresh Vegetables',
    name: 'Cucumber, Tomato, Carrot, Lemon & Coriander',
    buyQuery: 'Cucumber',
    weeklyQty: 1.5,
    unit: 'kg',
    unitPrice: 45,
  },
  {
    id: 'ing_fruits',
    keywords: /\b(papaya|apple|banana|guava|amla|fruit|pomegranate|coconut)\b/i,
    category: 'Seasonal Fruits',
    name: 'Papaya, Apple, Banana, Guava & Amla',
    buyQuery: 'Papaya',
    weeklyQty: 2.0,
    unit: 'kg',
    unitPrice: 85,
  },
  {
    id: 'ing_nuts_seeds',
    keywords: /\b(almond|walnut|makhana|peanut|seed|flax|pumpkin|sesame|til)\b/i,
    category: 'Dry Fruits & Healthy Oils',
    name: 'Almonds, Walnuts, Makhana & Pumpkin Seeds',
    buyQuery: 'Almonds',
    weeklyQty: 0.25,
    unit: 'kg',
    unitPrice: 480,
    allergen: 'tree_nuts',
  },
];

export function extractPlanIngredientsForBuyList(params: {
  plan: WeeklyMealPlanState;
  selectedDateKey: string;
  modeId: SpecializedPlannerModeId;
  dietPreference: DietPreference;
  riskProfile?: UserFoodRiskProfile;
  monthWeeks?: MonthlyWeekBlueprint[];
  familyCards?: FamilyThaliBlueprint[];
}): PlannerGroceryItem[] {
  const { plan, selectedDateKey, modeId, dietPreference, riskProfile, monthWeeks, familyCards } =
    params;
  const allergies = new Set(riskProfile?.allergies ?? []);

  // Gather dish text corpus depending on the active planner scope
  const dishTexts: string[] = [];
  if (modeId === 'daily') {
    const dayKey =
      (['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][
        new Date(`${selectedDateKey}T12:00:00`).getDay()
      ] as DayOfWeekKey) || 'mon';
    const slots = plan.dateOverrides?.[selectedDateKey] ?? plan.days[dayKey]?.slots ?? [];
    for (const s of slots) dishTexts.push(`${s.dishName} ${s.portionNote}`);
  } else if (modeId === 'monthly' && monthWeeks && monthWeeks.length > 0) {
    for (const w of monthWeeks) {
      dishTexts.push(
        w.grainFocus,
        w.dalProteinFocus,
        w.seasonalHighlight,
        w.sampleBreakfast,
        w.sampleLunch,
        w.sampleDinner,
      );
    }
  } else if (modeId === 'family' && familyCards && familyCards.length > 0) {
    for (const c of familyCards) {
      dishTexts.push(c.sharedBaseDish, c.kidsAdaptation, c.adultsAdaptation, c.eldersAdaptation);
    }
  } else {
    for (const dayKey of ORDERED_DAY_KEYS) {
      for (const s of plan.days[dayKey]?.slots ?? []) {
        dishTexts.push(`${s.dishName} ${s.portionNote}`);
      }
    }
  }

  const corpus = dishTexts.join(' | ');
  const mult = modeId === 'daily' ? 0.35 : modeId === 'monthly' ? 4 : 1;
  const extracted: PlannerGroceryItem[] = [];

  for (const rule of PLAN_INGREDIENT_RULES) {
    if (!rule.keywords.test(corpus)) continue;
    if (rule.allergen && allergies.has(rule.allergen)) continue;
    if (rule.allergen === 'dairy_lactose' && dietPreference === 'vegan') continue;
    if (rule.allergen === 'eggs_seafood' && dietPreference !== 'non_vegetarian') continue;

    const qty = Math.max(0.2, Math.round(rule.weeklyQty * mult * 10) / 10);
    const est = Math.max(20, Math.round(qty * rule.unitPrice));
    extracted.push({
      id: `${modeId}_${rule.id}`,
      category: rule.category,
      name: rule.name,
      buyQuery: rule.buyQuery,
      quantityLabel: `${qty} ${rule.unit}`,
      estimatedInr: est,
      unitRateNote: `₹${rule.unitPrice}/${rule.unit}`,
    });
  }

  // Always ensure at least core dal, sabzi & fruit staples if a user typed custom dish names
  if (extracted.length < 3) {
    const fallbackBasics = PLAN_INGREDIENT_RULES.filter((r) =>
      ['ing_moong_toor_dal', 'ing_gourd_greens', 'ing_salad_herbs', 'ing_fruits'].includes(r.id),
    );
    for (const rule of fallbackBasics) {
      if (extracted.some((e) => e.buyQuery === rule.buyQuery)) continue;
      const qty = Math.max(0.25, Math.round(rule.weeklyQty * mult * 10) / 10);
      extracted.push({
        id: `${modeId}_${rule.id}`,
        category: rule.category,
        name: rule.name,
        buyQuery: rule.buyQuery,
        quantityLabel: `${qty} ${rule.unit}`,
        estimatedInr: Math.max(25, Math.round(qty * rule.unitPrice)),
        unitRateNote: `₹${rule.unitPrice}/${rule.unit}`,
      });
    }
  }

  return extracted;
}

const CLINICAL_CONDITION_REGEX =
  /\b(pregnan\w*|gestational|lactat\w*|diabet\w*|sugar\s*level|insulin|hba1c|bp|blood\s*pressure|hypertension|thyroid|hypothyroid|hyperthyroid|pcos|pcod|kidney|renal|ckd|liver|fatty\s*liver|cardiac|heart\s*disease|anemia|deficienc\w*|celiac|anaphylax\w*)\b/i;

export interface ClinicalDietitianHighlightStatus {
  highlighted: boolean;
  reasons: string[];
}

export function shouldHighlightClinicalDietitianCard(params: {
  activeMode: SpecializedPlannerModeId;
  ageGroup: PlannerAgeGroupId;
  riskProfile?: UserFoodRiskProfile;
  contextNotes?: string;
}): ClinicalDietitianHighlightStatus {
  const { activeMode, ageGroup, riskProfile, contextNotes } = params;
  const reasons: string[] = [];

  if (activeMode === 'healthy_ageing' || ageGroup === 'senior_55_plus') {
    reasons.push('Healthy Ageing (55+) profile active');
  }

  const totalAllergies =
    (riskProfile?.allergies.length ?? 0) + (riskProfile?.customAllergies.length ?? 0);
  if (totalAllergies > 0) {
    reasons.push(
      `${totalAllergies} saved food ${totalAllergies === 1 ? 'allergy' : 'allergies'} in Allergy Guard`,
    );
  }

  if ((riskProfile?.dietaryCautions.length ?? 0) > 0) {
    reasons.push('Active dietary cautions (salt/sugar/oxalate watch)');
  }

  if (contextNotes && CLINICAL_CONDITION_REGEX.test(contextNotes)) {
    reasons.push('Clinical health keyword detected (pregnancy, diabetes, BP, or thyroid)');
  }

  return {
    highlighted: reasons.length > 0,
    reasons,
  };
}

export function buildRegisteredDietitianSearchUrl(cityLabel?: string): string {
  const cleanCity = (cityLabel || 'India').trim().replace(/\s+/g, ' ').slice(0, 60);
  const query = `verified Registered Dietitian clinical nutritionist doctor near ${cleanCity}`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

