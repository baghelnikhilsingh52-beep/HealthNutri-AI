import type {
  DailyIntake,
  LoggedMeal,
  MealDishItem,
  MealMicronutrients,
  NutritionTargets,
} from '../types/nutriscan';

export interface WeekDayCell {
  dateKey: string;
  dayShort: string;
  dayNumPadded: string;
  isToday: boolean;
  isFuture: boolean;
}

export interface MicronutrientMetric {
  id: 'fiber' | 'calcium' | 'iron' | 'potassium' | 'sodium';
  label: string;
  unit: 'g' | 'mg';
  current: number;
  target: number;
  percent: number;
  isUpperLimit?: boolean;
  status: 'Low' | 'On track' | 'Goal met' | 'High';
  accentColor: string;
}

export interface IndianMealPreset {
  id: string;
  name: string;
  dishNames: string[];
  mealType: LoggedMeal['mealType'];
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  micronutrients: MealMicronutrients;
  healthScore: number;
  healthLabel: string;
  thumbnailUrl?: string;
  thumbnailVariant: 'thali' | 'poha' | 'paneer' | 'salad';
  items: MealDishItem[];
  bodyBenefits: string[];
  smartTip: string;
}

export const WATER_GOAL_GLASSES = 8;
export const WATER_ML_PER_GLASS = 250;
export const ADDED_SUGAR_LIMIT_G = 25;

export const DAILY_MICRONUTRIENT_TARGETS = {
  calciumMg: 1000,
  ironMg: 18,
  potassiumMg: 3500,
  sodiumMg: 2300,
} as const;

export const INDIAN_MEAL_PRESETS: IndianMealPreset[] = [
  {
    id: 'home_thali',
    name: 'Home-Style Indian Thali',
    dishNames: ['2 Phulka Rotis', 'Yellow Dal Tadka', 'Aloo Gobhi', 'Fresh Curd'],
    mealType: 'Lunch',
    calories: 540,
    protein: 18,
    carbs: 76,
    fats: 14,
    micronutrients: {
      fiber: 11,
      calciumMg: 240,
      ironMg: 4.8,
      potassiumMg: 890,
      sodiumMg: 620,
      addedSugarG: 2,
    },
    healthScore: 8.8,
    healthLabel: 'Well-Balanced Plate',
    thumbnailUrl: '/src/assets/images/indian_thali_hero_1797136124504.jpg',
    thumbnailVariant: 'thali',
    items: [
      { name: 'Whole Wheat Phulka (2 pcs)', portion: '70g', calories: 190, protein: 6 },
      { name: 'Moong & Toor Dal Tadka', portion: '1 katori', calories: 165, protein: 8 },
      { name: 'Seasonal Mixed Veg Sabzi', portion: '1 katori', calories: 110, protein: 2 },
      { name: 'Homemade Curd & Kachumber', portion: '1 small bowl', calories: 75, protein: 2 },
    ],
    bodyBenefits: [
      'Complex carbs from whole wheat + dal give steady afternoon energy without crashes.',
      'Probiotic dahi supports gut flora and boosts calcium absorption.',
      'High plant fiber helps keep cholesterol and blood sugar balanced.',
    ],
    smartTip: 'Add 50g grilled paneer or roasted chana on the side to push protein above 26g.',
  },
  {
    id: 'indori_poha',
    name: 'Poha with Peanuts & Sprouts',
    dishNames: ['Kanda Poha', 'Roasted Peanuts', 'Moong Sprouts', 'Lemon & Coriander'],
    mealType: 'Breakfast',
    calories: 320,
    protein: 11,
    carbs: 48,
    fats: 9,
    micronutrients: {
      fiber: 6,
      calciumMg: 78,
      ironMg: 4.2,
      potassiumMg: 410,
      sodiumMg: 440,
      addedSugarG: 3,
    },
    healthScore: 8.4,
    healthLabel: 'Smart Morning Fuel',
    thumbnailUrl: '/src/assets/images/indian_superfoods_wellness_1797136117682.jpg',
    thumbnailVariant: 'poha',
    items: [
      { name: 'Steamed Flattened Rice Poha', portion: '1 medium bowl', calories: 210, protein: 4 },
      { name: 'Roasted Peanuts', portion: '15g', calories: 85, protein: 4 },
      { name: 'Steamed Moong Sprouts & Lemon', portion: '35g', calories: 25, protein: 3 },
    ],
    bodyBenefits: [
      'Vitamin C from fresh lemon significantly improves iron absorption from flattened rice.',
      'Light on digestion while providing clean morning energy.',
    ],
    smartTip: 'Skip sev topping or keep it under 1 tbsp to keep sodium and oil light.',
  },
  {
    id: 'paneer_bhurji_roti',
    name: 'Paneer Bhurji & Multigrain Rotis',
    dishNames: ['Low-Fat Paneer Bhurji', '2 Multigrain Rotis', 'Cucumber Raita'],
    mealType: 'Dinner',
    calories: 460,
    protein: 26,
    carbs: 42,
    fats: 19,
    micronutrients: {
      fiber: 8,
      calciumMg: 390,
      ironMg: 3.1,
      potassiumMg: 640,
      sodiumMg: 530,
      addedSugarG: 2,
    },
    healthScore: 9.2,
    healthLabel: 'High-Protein Choice',
    thumbnailUrl: '/src/assets/images/indian_thali_hero_1797136124504.jpg',
    thumbnailVariant: 'paneer',
    items: [
      { name: 'Spiced Low-Fat Paneer Bhurji', portion: '120g', calories: 235, protein: 19 },
      { name: 'Multigrain Rotis (Jowar + Wheat)', portion: '2 pcs', calories: 185, protein: 6 },
      { name: 'Mint Cucumber Raita', portion: '1 small katori', calories: 40, protein: 1 },
    ],
    bodyBenefits: [
      'Slow-digesting casein protein in paneer supports overnight muscle recovery.',
      'Rich in bone-strengthening calcium (39% of daily RDA in one meal).',
    ],
    smartTip: 'Pair with a quick 10-minute walk post dinner to optimize glycemic response.',
  },
  {
    id: 'masala_chai_biscuit',
    name: 'Masala Chai & Roasted Makhana',
    dishNames: ['Low-Sugar Adrak Chai', 'Ghee-Roasted Makhana'],
    mealType: 'Snack',
    calories: 185,
    protein: 6,
    carbs: 26,
    fats: 6,
    micronutrients: {
      fiber: 3,
      calciumMg: 145,
      ironMg: 1.4,
      potassiumMg: 295,
      sodiumMg: 190,
      addedSugarG: 6,
    },
    healthScore: 7.9,
    healthLabel: 'Mindful Evening Snack',
    thumbnailUrl: '/src/assets/images/indian_superfoods_wellness_1797136117682.jpg',
    thumbnailVariant: 'salad',
    items: [
      { name: 'Adrak Elaichi Masala Chai', portion: '1 cup (150ml)', calories: 85, protein: 3 },
      { name: 'Roasted Fox Nuts (Makhana)', portion: '30g bowl', calories: 100, protein: 3 },
    ],
    bodyBenefits: [
      'Fox nuts offer low-GI crunch with magnesium and potassium instead of refined fried namkeen.',
      'Ginger and cardamom aid afternoon digestion.',
    ],
    smartTip: 'Cut tea sugar from 1.5 tsp to 0.5 tsp to save ~4g added sugar per cup.',
  },
];

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Builds the 7-day Tue -> Mon calendar week containing `anchorDate`,
 * matching the reference layout (`Tue 08` .. `Sun 13` .. `Mon 14`).
 */
export function buildTueToMonWeek(anchorDate: Date = new Date()): WeekDayCell[] {
  const todayMidnight = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate(),
  );
  const todayKey = formatLocalDateKey(todayMidnight);

  // JS getDay(): Sun=0, Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6
  // Offset from Tuesday (2): (day - 2 + 7) % 7
  const offsetFromTuesday = (todayMidnight.getDay() - 2 + 7) % 7;
  const tuesdayStart = new Date(
    todayMidnight.getFullYear(),
    todayMidnight.getMonth(),
    todayMidnight.getDate() - offsetFromTuesday,
  );

  const dayNames = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon'];
  const cells: WeekDayCell[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(
      tuesdayStart.getFullYear(),
      tuesdayStart.getMonth(),
      tuesdayStart.getDate() + i,
    );
    const key = formatLocalDateKey(d);
    cells.push({
      dateKey: key,
      dayShort: dayNames[i],
      dayNumPadded: String(d.getDate()).padStart(2, '0'),
      isToday: key === todayKey,
      isFuture: d.getTime() > todayMidnight.getTime(),
    });
  }

  return cells;
}

export function computeMicronutrientProgress(
  intake: Pick<DailyIntake, 'fiber' | 'calciumMg' | 'ironMg' | 'potassiumMg' | 'sodiumMg'>,
  targets: Pick<NutritionTargets, 'fiberGrams'>,
): MicronutrientMetric[] {
  const fiberTarget = Math.max(15, targets.fiberGrams || 30);

  const makeRow = (
    id: MicronutrientMetric['id'],
    label: string,
    unit: 'g' | 'mg',
    current: number,
    target: number,
    accentColor: string,
    isUpperLimit = false,
  ): MicronutrientMetric => {
    const roundedCurrent =
      unit === 'g' || id === 'iron' ? Math.round(current * 10) / 10 : Math.round(current);
    const percent = Math.round((roundedCurrent / Math.max(1, target)) * 100);
    let status: MicronutrientMetric['status'] = 'On track';
    if (isUpperLimit) {
      status = percent > 100 ? 'High' : 'On track';
    } else if (percent >= 100) {
      status = 'Goal met';
    } else if (percent < 35) {
      status = 'Low';
    }

    return {
      id,
      label,
      unit,
      current: roundedCurrent,
      target,
      percent: Math.min(100, Math.max(0, percent)),
      isUpperLimit,
      status,
      accentColor,
    };
  };

  return [
    makeRow('fiber', 'Fiber', 'g', intake.fiber ?? 0, fiberTarget, '#10B981'),
    makeRow(
      'calcium',
      'Calcium',
      'mg',
      intake.calciumMg ?? 0,
      DAILY_MICRONUTRIENT_TARGETS.calciumMg,
      '#3B82F6',
    ),
    makeRow(
      'iron',
      'Iron',
      'mg',
      intake.ironMg ?? 0,
      DAILY_MICRONUTRIENT_TARGETS.ironMg,
      '#E11D48',
    ),
    makeRow(
      'potassium',
      'Potassium',
      'mg',
      intake.potassiumMg ?? 0,
      DAILY_MICRONUTRIENT_TARGETS.potassiumMg,
      '#D97706',
    ),
    makeRow(
      'sodium',
      'Sodium',
      'mg',
      intake.sodiumMg ?? 0,
      DAILY_MICRONUTRIENT_TARGETS.sodiumMg,
      '#18181B',
      true,
    ),
  ];
}

export function computeHydrationProgress(
  waterGlasses: number,
  goalGlasses: number = WATER_GOAL_GLASSES,
): {
  glasses: number;
  goalGlasses: number;
  mlConsumed: number;
  mlGoal: number;
  ratio: number;
  statusText: string;
} {
  const safeGlasses = Math.max(0, Math.round(waterGlasses));
  const safeGoal = Math.max(1, goalGlasses);
  const ratio = Math.min(1, safeGlasses / safeGoal);
  const mlConsumed = safeGlasses * WATER_ML_PER_GLASS;
  const mlGoal = safeGoal * WATER_ML_PER_GLASS;

  let statusText = 'Start hydrating';
  if (safeGlasses >= safeGoal) statusText = 'Daily goal met';
  else if (safeGlasses >= Math.ceil(safeGoal * 0.5)) statusText = 'Well hydrated';
  else if (safeGlasses > 0) statusText = 'Keep sipping';

  return {
    glasses: safeGlasses,
    goalGlasses: safeGoal,
    mlConsumed,
    mlGoal,
    ratio,
    statusText,
  };
}

export function computeSugarStatus(
  addedSugarG: number,
  limitG: number = ADDED_SUGAR_LIMIT_G,
): {
  grams: number;
  limitG: number;
  remainingG: number;
  ratio: number;
  status: 'Low & clean' | 'Watch intake' | 'Limit reached';
} {
  const grams = Math.max(0, Math.round(addedSugarG));
  const safeLimit = Math.max(1, limitG);
  const ratio = Math.min(1, grams / safeLimit);
  const remainingG = Math.max(0, safeLimit - grams);

  let status: 'Low & clean' | 'Watch intake' | 'Limit reached' = 'Low & clean';
  if (grams > safeLimit) status = 'Limit reached';
  else if (grams >= Math.round(safeLimit * 0.72)) status = 'Watch intake';

  return {
    grams,
    limitG: safeLimit,
    remainingG,
    ratio,
    status,
  };
}

/**
 * Counts consecutive days with at least one logged meal up to `anchorDate`.
 * Returns 0 if no meal is logged today or yesterday.
 */
export function computeStreakCount(
  loggedDateKeys: ReadonlySet<string>,
  anchorDate: Date = new Date(),
): number {
  const today = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate(),
  );
  const todayKey = formatLocalDateKey(today);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const yesterdayKey = formatLocalDateKey(yesterday);

  let cursor: Date | null = null;
  if (loggedDateKeys.has(todayKey)) {
    cursor = today;
  } else if (loggedDateKeys.has(yesterdayKey)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (cursor && loggedDateKeys.has(formatLocalDateKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  return streak;
}
