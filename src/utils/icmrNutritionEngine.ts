import type {
  LoggedMeal,
  MealDishItem,
  MealMicronutrients,
  NutritionGoal,
} from '../types/nutriscan.ts';

export type PortionSize = 'small' | 'medium' | 'large';
export type CookingStyle = 'low_oil' | 'medium_oil' | 'with_ghee' | 'deep_fried';
export type FoodCategory =
  | 'Roti'
  | 'Sabzi'
  | 'Dal'
  | 'Curry'
  | 'Dairy'
  | 'Salad'
  | 'Rice'
  | 'Protein'
  | 'Snack'
  | 'Beverage';

export interface ScannedFoodItem {
  id: string;
  category: FoodCategory;
  name: string;
  unitLabel: 'piece' | 'katori' | 'plate' | 'cup' | 'bowl';
  baseGrams: number;
  /** Optional explicit user-adjusted gram weight override (Cal AI precision stepper) */
  customGrams?: number;
  quantity: number;
  portionSize: PortionSize;
  cookingStyle: CookingStyle;
  /** Per 1 medium serving BEFORE cooking-style adjustment (baseline medium-home style or plain for roti/curd/salad) */
  baseNutrients: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    fiber: number;
    sugar: number;
    calciumMg: number;
    ironMg: number;
    potassiumMg: number;
    sodiumMg: number;
  };
  /** Baseline cooking style at which baseNutrients are defined */
  baselineCookingStyle: CookingStyle;
}

export interface ComputedItemNutrition {
  item: ScannedFoodItem;
  effectiveGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  sugar: number;
  calciumMg: number;
  ironMg: number;
  potassiumMg: number;
  sodiumMg: number;
}

export interface BodyBenefitEntry {
  nutrient: 'Protein' | 'Fiber' | 'Calcium' | 'Iron' | 'Potassium';
  amountLabel: string;
  headline: string;
  explanation: string;
}

export interface CompleteMealAnalysis {
  mealTitle: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFats: number;
  micronutrients: MealMicronutrients;
  healthScore: number; // 1.0 - 10.0
  healthLabel: string;
  itemsComputed: ComputedItemNutrition[];
  bodyBenefits: BodyBenefitEntry[];
  strengths: string[];
  gaps: string[];
  suitability: string[];
  wellnessNote: string;
}

export const PORTION_MULTIPLIERS: Record<PortionSize, number> = {
  small: 0.72,
  medium: 1.0,
  large: 1.35,
};

export const COOKING_STYLE_LABELS: Record<CookingStyle, string> = {
  low_oil: 'Low Oil',
  medium_oil: 'Medium Oil',
  with_ghee: 'With Ghee',
  deep_fried: 'Deep Fried',
};

/**
 * ICMR-NIN & USDA calibrated Indian dish catalog.
 * Exact benchmark numbers per 1 Medium serving:
 * - Whole Wheat Roti (35g, without ghee): 104 kcal | 3.4g P | 19.7g C | 0.6g F | 3.0g Fiber
 * - 1 tsp Ghee on Roti (+5g): +45 kcal | +5.0g Fat
 * - Moong Dal (150g katori, medium tadka): 148 kcal | 8.6g P | 21.0g C | 3.2g F | 4.5g Fiber
 * - Aloo Sabzi (150g katori, medium oil): 165 kcal | 2.8g P | 24.5g C | 6.4g F | 3.1g Fiber
 * - Plain Curd / Dahi (100g katori): 62 kcal | 3.5g P | 4.7g C | 3.1g F | 120mg Calcium
 * - Cucumber + Tomato Salad (100g plate): 22 kcal | 1.0g P | 4.2g C | 0.2g F | 1.5g Fiber
 */
export const ICMR_INDIAN_FOOD_CATALOG: Array<Omit<ScannedFoodItem, 'id' | 'quantity' | 'portionSize' | 'cookingStyle'>> = [
  {
    category: 'Roti',
    name: 'Whole Wheat Roti',
    unitLabel: 'piece',
    baseGrams: 35,
    baselineCookingStyle: 'low_oil',
    baseNutrients: {
      calories: 104,
      protein: 3.4,
      carbs: 19.7,
      fats: 0.6,
      fiber: 3.0,
      sugar: 0.5,
      calciumMg: 15,
      ironMg: 1.4,
      potassiumMg: 115,
      sodiumMg: 65,
    },
  },
  {
    category: 'Sabzi',
    name: 'Aloo Sabzi (Potato Vegetable)',
    unitLabel: 'katori',
    baseGrams: 150,
    baselineCookingStyle: 'medium_oil',
    baseNutrients: {
      calories: 165,
      protein: 2.8,
      carbs: 24.5,
      fats: 6.4,
      fiber: 3.1,
      sugar: 2.2,
      calciumMg: 22,
      ironMg: 1.1,
      potassiumMg: 420,
      sodiumMg: 280,
    },
  },
  {
    category: 'Dal',
    name: 'Moong Dal (Medium Tadka)',
    unitLabel: 'katori',
    baseGrams: 150,
    baselineCookingStyle: 'medium_oil',
    baseNutrients: {
      calories: 148,
      protein: 8.6,
      carbs: 21.0,
      fats: 3.2,
      fiber: 4.5,
      sugar: 1.5,
      calciumMg: 28,
      ironMg: 1.8,
      potassiumMg: 310,
      sodiumMg: 240,
    },
  },
  {
    category: 'Curry',
    name: 'Besan Kadhi (Plain)',
    unitLabel: 'katori',
    baseGrams: 150,
    baselineCookingStyle: 'medium_oil',
    baseNutrients: {
      calories: 145,
      protein: 5.2,
      carbs: 14.5,
      fats: 6.8,
      fiber: 2.1,
      sugar: 3.4,
      calciumMg: 112,
      ironMg: 1.3,
      potassiumMg: 245,
      sodiumMg: 310,
    },
  },
  {
    category: 'Curry',
    name: 'Besan Kadhi Pakora',
    unitLabel: 'katori',
    baseGrams: 180,
    baselineCookingStyle: 'medium_oil',
    baseNutrients: {
      calories: 215,
      protein: 7.6,
      carbs: 21.5,
      fats: 10.8,
      fiber: 3.0,
      sugar: 3.6,
      calciumMg: 122,
      ironMg: 1.9,
      potassiumMg: 290,
      sodiumMg: 380,
    },
  },
  {
    category: 'Dairy',
    name: 'Plain Curd (Dahi)',
    unitLabel: 'katori',
    baseGrams: 100,
    baselineCookingStyle: 'low_oil',
    baseNutrients: {
      calories: 62,
      protein: 3.5,
      carbs: 4.7,
      fats: 3.1,
      fiber: 0,
      sugar: 4.5,
      calciumMg: 120,
      ironMg: 0.1,
      potassiumMg: 155,
      sodiumMg: 45,
    },
  },
  {
    category: 'Salad',
    name: 'Cucumber + Tomato Salad',
    unitLabel: 'plate',
    baseGrams: 100,
    baselineCookingStyle: 'low_oil',
    baseNutrients: {
      calories: 22,
      protein: 1.0,
      carbs: 4.2,
      fats: 0.2,
      fiber: 1.5,
      sugar: 2.1,
      calciumMg: 16,
      ironMg: 0.4,
      potassiumMg: 190,
      sodiumMg: 18,
    },
  },
  {
    category: 'Rice',
    name: 'Steamed Basmati Rice',
    unitLabel: 'katori',
    baseGrams: 150,
    baselineCookingStyle: 'low_oil',
    baseNutrients: {
      calories: 195,
      protein: 4.0,
      carbs: 42.5,
      fats: 0.4,
      fiber: 0.6,
      sugar: 0.1,
      calciumMg: 12,
      ironMg: 0.5,
      potassiumMg: 55,
      sodiumMg: 10,
    },
  },
  {
    category: 'Protein',
    name: 'Paneer Bhurji (Home-Style)',
    unitLabel: 'katori',
    baseGrams: 120,
    baselineCookingStyle: 'medium_oil',
    baseNutrients: {
      calories: 235,
      protein: 16.5,
      carbs: 6.2,
      fats: 16.0,
      fiber: 1.2,
      sugar: 2.8,
      calciumMg: 310,
      ironMg: 0.8,
      potassiumMg: 185,
      sodiumMg: 260,
    },
  },
  {
    category: 'Snack',
    name: 'Kanda Poha with Peanuts',
    unitLabel: 'bowl',
    baseGrams: 150,
    baselineCookingStyle: 'medium_oil',
    baseNutrients: {
      calories: 250,
      protein: 6.2,
      carbs: 42.0,
      fats: 6.4,
      fiber: 3.2,
      sugar: 2.6,
      calciumMg: 34,
      ironMg: 3.1,
      potassiumMg: 260,
      sodiumMg: 340,
    },
  },
  {
    category: 'Protein',
    name: 'Boiled Egg',
    unitLabel: 'piece',
    baseGrams: 50,
    baselineCookingStyle: 'low_oil',
    baseNutrients: {
      calories: 78,
      protein: 6.3,
      carbs: 0.6,
      fats: 5.3,
      fiber: 0,
      sugar: 0.5,
      calciumMg: 25,
      ironMg: 0.9,
      potassiumMg: 63,
      sodiumMg: 62,
    },
  },
  {
    category: 'Protein',
    name: 'Sprouted Moong Chaat',
    unitLabel: 'katori',
    baseGrams: 100,
    baselineCookingStyle: 'low_oil',
    baseNutrients: {
      calories: 95,
      protein: 7.2,
      carbs: 14.5,
      fats: 0.6,
      fiber: 4.8,
      sugar: 1.8,
      calciumMg: 32,
      ironMg: 1.9,
      potassiumMg: 280,
      sodiumMg: 110,
    },
  },
  {
    category: 'Beverage',
    name: 'Masala Chai (Light Sugar)',
    unitLabel: 'cup',
    baseGrams: 150,
    baselineCookingStyle: 'low_oil',
    baseNutrients: {
      calories: 82,
      protein: 2.8,
      carbs: 10.5,
      fats: 3.1,
      fiber: 0,
      sugar: 6.0,
      calciumMg: 95,
      ironMg: 0.1,
      potassiumMg: 120,
      sodiumMg: 35,
    },
  },
];

export const SAMPLE_THALI_PHOTO_URL = '/src/assets/images/indian_thali_hero_1797136124504.jpg';

/**
 * Creates the deterministic "Test with Sample Indian Thali" plate:
 * 3 Whole Wheat Rotis (without ghee), 1 Katori Aloo Sabzi (medium oil),
 * 1 Katori Moong Dal (medium tadka), 1 Katori Plain Curd, 1 Plate Cucumber-Tomato Salad.
 */
export function createSampleIndianThaliItems(): ScannedFoodItem[] {
  const byName = (prefix: string) => {
    const found = ICMR_INDIAN_FOOD_CATALOG.find((c) => c.name.startsWith(prefix));
    if (!found) throw new Error(`Missing catalog item: ${prefix}`);
    return found;
  };

  return [
    {
      ...byName('Whole Wheat Roti'),
      id: 'item_roti',
      quantity: 3,
      portionSize: 'medium',
      cookingStyle: 'low_oil',
    },
    {
      ...byName('Aloo Sabzi'),
      id: 'item_sabzi',
      quantity: 1,
      portionSize: 'medium',
      cookingStyle: 'medium_oil',
    },
    {
      ...byName('Moong Dal'),
      id: 'item_dal',
      quantity: 1,
      portionSize: 'medium',
      cookingStyle: 'medium_oil',
    },
    {
      ...byName('Plain Curd'),
      id: 'item_curd',
      quantity: 1,
      portionSize: 'medium',
      cookingStyle: 'low_oil',
    },
    {
      ...byName('Cucumber + Tomato Salad'),
      id: 'item_salad',
      quantity: 1,
      portionSize: 'medium',
      cookingStyle: 'low_oil',
    },
  ];
}

/**
 * Computes exact oil/ghee calorie & fat delta per single unit when cooking style differs
 * from the item's ICMR-NIN baseline cooking style.
 * - For Roti: With Ghee adds exact +45 kcal & +5.0g Fat per medium roti (1 tsp ghee).
 * - For Dal/Sabzi/Dishes: Low Oil reduces oil fat (~3g), With Ghee adds 1 tsp ghee tadka (+45 kcal, +5g fat),
 *   Deep Fried adds ~10g oil (+90 kcal, +10g fat).
 */
export function getCookingStyleDeltaPerUnit(
  category: FoodCategory,
  baseline: CookingStyle,
  selected: CookingStyle,
): { deltaCalories: number; deltaFat: number } {
  if (baseline === selected) return { deltaCalories: 0, deltaFat: 0 };

  // Fat grams added relative to `low_oil` baseline for each style
  const fatOffsetFromLow: Record<CookingStyle, number> =
    category === 'Roti'
      ? { low_oil: 0, medium_oil: 2.0, with_ghee: 5.0, deep_fried: 10.0 }
      : category === 'Dairy' || category === 'Salad' || category === 'Beverage'
        ? { low_oil: 0, medium_oil: 2.0, with_ghee: 5.0, deep_fried: 8.0 }
        : { low_oil: 0, medium_oil: 3.0, with_ghee: 5.5, deep_fried: 10.0 };

  const deltaFat = Math.round((fatOffsetFromLow[selected] - fatOffsetFromLow[baseline]) * 10) / 10;
  const deltaCalories = Math.round(deltaFat * 9);
  return { deltaCalories, deltaFat };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function computeSingleItemNutrition(item: ScannedFoodItem): ComputedItemNutrition {
  const hasCustomGrams =
    typeof item.customGrams === 'number' &&
    Number.isFinite(item.customGrams) &&
    item.customGrams > 0;
  const clampedCustomGrams = hasCustomGrams
    ? Math.round(Math.max(5, Math.min(2500, item.customGrams as number)))
    : null;

  const portionMult = PORTION_MULTIPLIERS[item.portionSize];
  const qty = Math.max(0.5, item.quantity);
  const scale =
    clampedCustomGrams !== null
      ? clampedCustomGrams / Math.max(1, item.baseGrams)
      : portionMult * qty;

  const { deltaCalories, deltaFat } = getCookingStyleDeltaPerUnit(
    item.category,
    item.baselineCookingStyle,
    item.cookingStyle,
  );

  const b = item.baseNutrients;
  const calories = Math.max(0, Math.round(b.calories * scale + deltaCalories * scale));
  const fats = Math.max(0, round1(b.fats * scale + deltaFat * scale));

  return {
    item,
    effectiveGrams: clampedCustomGrams !== null ? clampedCustomGrams : Math.round(item.baseGrams * scale),
    calories,
    protein: round1(b.protein * scale),
    carbs: round1(b.carbs * scale),
    fats,
    fiber: round1(b.fiber * scale),
    sugar: round1(b.sugar * scale),
    calciumMg: Math.round(b.calciumMg * scale),
    ironMg: round1(b.ironMg * scale),
    potassiumMg: Math.round(b.potassiumMg * scale),
    sodiumMg: Math.round(b.sodiumMg * scale),
  };
}

export function buildMealTitle(items: ScannedFoodItem[]): string {
  if (items.length === 0) return 'Indian Meal Plate';
  const hasRoti = items.some((i) => i.category === 'Roti');
  const hasDal = items.some((i) => i.category === 'Dal');
  const hasSabzi = items.some((i) => i.category === 'Sabzi');
  if (hasRoti && (hasDal || hasSabzi) && items.length >= 3) {
    return 'Home-Style Indian Thali';
  }
  if (items.length === 1) return items[0].name;
  return `${items[0].name} & ${items[1].name}`;
}

export function analyzeScannedMeal(
  items: ScannedFoodItem[],
  userGoal?: NutritionGoal,
  preferredMealTitle?: string,
): CompleteMealAnalysis {
  const itemsComputed = items.map(computeSingleItemNutrition);

  const totalCalories = itemsComputed.reduce((s, x) => s + x.calories, 0);
  const totalProtein = round1(itemsComputed.reduce((s, x) => s + x.protein, 0));
  const totalCarbs = round1(itemsComputed.reduce((s, x) => s + x.carbs, 0));
  const totalFats = round1(itemsComputed.reduce((s, x) => s + x.fats, 0));
  const totalFiber = round1(itemsComputed.reduce((s, x) => s + x.fiber, 0));
  const totalSugar = round1(itemsComputed.reduce((s, x) => s + x.sugar, 0));
  const totalCalcium = itemsComputed.reduce((s, x) => s + x.calciumMg, 0);
  const totalIron = round1(itemsComputed.reduce((s, x) => s + x.ironMg, 0));
  const totalPotassium = itemsComputed.reduce((s, x) => s + x.potassiumMg, 0);
  const totalSodium = itemsComputed.reduce((s, x) => s + x.sodiumMg, 0);

  // Deterministic Food Health Score (1.0 - 10.0)
  let score = 6.2;
  if (totalProtein >= 20) score += 1.2;
  else if (totalProtein >= 12) score += 0.7;

  if (totalFiber >= 10) score += 1.2;
  else if (totalFiber >= 5) score += 0.7;

  if (totalCalcium >= 150) score += 0.4;
  if (totalIron >= 3.5) score += 0.4;
  if (totalPotassium >= 700) score += 0.3;

  const hasDeepFried = items.some((i) => i.cookingStyle === 'deep_fried');
  const gheeCount = items.filter((i) => i.cookingStyle === 'with_ghee').length;
  if (hasDeepFried) score -= 1.4;
  if (gheeCount >= 2) score -= 0.5;
  if (totalSodium > 1100) score -= 0.7;
  if (totalSugar > 18) score -= 0.7;
  if (totalCalories > 950) score -= 0.5;

  const healthScore = Math.max(3.5, Math.min(9.6, round1(score)));
  const healthLabel =
    healthScore >= 8.2
      ? 'Very Nutritious'
      : healthScore >= 7.0
        ? 'Balanced Plate'
        : healthScore >= 5.5
          ? 'Moderate Balance'
          : 'Calorie-Dense Plate';

  // C. Body Benefits Analyzer
  const bodyBenefits: BodyBenefitEntry[] = [];
  if (totalProtein >= 5) {
    bodyBenefits.push({
      nutrient: 'Protein',
      amountLabel: `${totalProtein}g`,
      headline: 'Supports muscle and tissue maintenance',
      explanation:
        'Provides amino acids that repair muscle fibers, preserve lean mass, and promote lasting satiety.',
    });
  }
  if (totalFiber >= 2.5) {
    bodyBenefits.push({
      nutrient: 'Fiber',
      amountLabel: `${totalFiber}g`,
      headline: 'Supports digestive health & steady energy',
      explanation:
        'Slows glucose absorption for steady energy release and nourishes beneficial gut bacteria.',
    });
  }
  if (totalCalcium >= 60) {
    bodyBenefits.push({
      nutrient: 'Calcium',
      amountLabel: `${totalCalcium}mg`,
      headline: 'Essential for strong bones and teeth',
      explanation:
        'Maintains bone mineral density and supports normal muscle contraction throughout the day.',
    });
  }
  if (totalIron >= 1.5) {
    bodyBenefits.push({
      nutrient: 'Iron',
      amountLabel: `${totalIron}mg`,
      headline: 'Helps form hemoglobin & oxygen transport',
      explanation:
        'Supports healthy red blood cell production and helps prevent midday fatigue.',
    });
  }
  if (totalPotassium >= 250) {
    bodyBenefits.push({
      nutrient: 'Potassium',
      amountLabel: `${totalPotassium}mg`,
      headline: 'Supports normal muscle & nerve function',
      explanation:
        'Helps regulate fluid balance, healthy blood pressure, and smooth nerve signaling.',
    });
  }

  // D. Balanced Nutrition Profile — Strengths & Gaps
  const strengths: string[] = [];
  if (totalFiber >= 8) strengths.push(`Rich in dietary fiber (${totalFiber}g) for gut health and satiety`);
  else if (totalFiber >= 4) strengths.push(`Steady plant fiber (${totalFiber}g) from whole ingredients`);

  if (totalProtein >= 20) strengths.push(`Strong protein content (${totalProtein}g) supporting lean tissue`);
  else if (totalProtein >= 12) strengths.push(`Solid everyday protein (${totalProtein}g) from lentils & dairy`);

  if (totalPotassium >= 700) strengths.push(`High potassium (${totalPotassium}mg) supporting electrolyte balance`);
  if (totalCalcium >= 150) strengths.push(`Good calcium source (${totalCalcium}mg) for bone strength`);
  if (totalIron >= 4) strengths.push(`Meaningful plant iron (${totalIron}mg) supporting energy levels`);
  if (totalSugar <= 12) strengths.push(`Naturally low in added sugar (${totalSugar}g total)`);
  if (strengths.length === 0) strengths.push('Provides quick accessible energy from familiar Indian staples');

  const gaps: string[] = [];
  if (totalProtein < 18) gaps.push(`Protein (${totalProtein}g) could be boosted with paneer, soya, sprouts, or eggs`);
  if (totalCalcium < 180) gaps.push(`Calcium (${totalCalcium}mg) is modest—curd, buttermilk, or sesame can help`);
  if (totalFiber < 6) gaps.push(`Dietary fiber (${totalFiber}g) is on the lighter side—add fresh salad or dal`);
  if (totalSodium > 850) gaps.push(`Sodium (${totalSodium}mg) is elevated—keep extra pickles or papad light`);
  if (hasDeepFried) gaps.push('Higher cooking oil fat from deep frying—tawa or air-roasted prep stays lighter');
  if (gaps.length === 0) gaps.push('Slightly light in Omega-3 fats & Vitamin B12 (common in vegetarian Indian plates)');

  // Meal Suitability
  const suitability: string[] = [];
  if (totalCalories >= 500 && totalFiber >= 8) {
    suitability.push('Balanced midday lunch for steady afternoon energy');
  } else if (totalCalories < 450) {
    suitability.push('Light breakfast, evening meal, or calorie-conscious dinner');
  } else {
    suitability.push('Filling main meal after an active workday or workout');
  }

  if (totalProtein >= 22) {
    suitability.push('Muscle recovery and active strength or yoga routines');
  }
  if (userGoal === 'lose_weight') {
    suitability.push('Fits weight-management goals well when oil and roti count match your daily target');
  } else if (userGoal === 'gain_muscle') {
    suitability.push('Pairs well with a high-protein side (paneer/eggs/sprouts) for muscle building');
  } else {
    suitability.push('Well-suited for everyday Indian family wellness and mindful eating');
  }

  return {
    mealTitle: preferredMealTitle?.trim() ? preferredMealTitle.trim() : buildMealTitle(items),
    totalCalories,
    totalProtein,
    totalCarbs,
    totalFats,
    micronutrients: {
      fiber: totalFiber,
      calciumMg: totalCalcium,
      ironMg: totalIron,
      potassiumMg: totalPotassium,
      sodiumMg: totalSodium,
      addedSugarG: Math.round(totalSugar),
    },
    healthScore,
    healthLabel,
    itemsComputed,
    bodyBenefits,
    strengths,
    gaps,
    suitability,
    wellnessNote:
      'No single food is inherently "good" or "bad"—portion size, cooking method, and your individual nutritional needs determine how a meal supports your body.',
  };
}

export function inferMealTypeByHour(date: Date = new Date()): LoggedMeal['mealType'] {
  const hr = date.getHours();
  if (hr < 11) return 'Breakfast';
  if (hr < 16) return 'Lunch';
  if (hr < 19) return 'Snack';
  return 'Dinner';
}

export function analysisToLoggedMeal(
  analysis: CompleteMealAnalysis,
  thumbnailUrl?: string,
  now: Date = new Date(),
): Omit<LoggedMeal, 'id'> {
  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const dishItems: MealDishItem[] = analysis.itemsComputed.map((c) => {
    const qtyPrefix = c.item.quantity === 1 ? '1' : String(c.item.quantity);
    const unitPlural =
      c.item.quantity === 1
        ? c.item.unitLabel
        : c.item.unitLabel === 'piece'
          ? 'pcs'
          : `${c.item.unitLabel}s`;
    return {
      name: c.item.name,
      portion: `${qtyPrefix} ${c.item.portionSize} ${unitPlural} (~${c.effectiveGrams}g) · ${COOKING_STYLE_LABELS[c.item.cookingStyle]}`,
      calories: c.calories,
      protein: c.protein,
    };
  });

  return {
    name: analysis.mealTitle,
    dishNames: analysis.itemsComputed.map((c) =>
      c.item.quantity > 1 ? `${c.item.quantity}x ${c.item.name}` : c.item.name,
    ),
    mealType: inferMealTypeByHour(now),
    calories: analysis.totalCalories,
    protein: Math.round(analysis.totalProtein),
    carbs: Math.round(analysis.totalCarbs),
    fats: Math.round(analysis.totalFats),
    micronutrients: analysis.micronutrients,
    healthScore: analysis.healthScore,
    healthLabel: analysis.healthLabel,
    thumbnailUrl: thumbnailUrl || undefined,
    thumbnailVariant: 'thali',
    time: timeStr,
    items: dishItems,
    bodyBenefits: analysis.bodyBenefits.map(
      (b) => `${b.nutrient} (${b.amountLabel}): ${b.headline}`,
    ),
    smartTip: analysis.gaps[0] ?? analysis.wellnessNote,
    strengths: analysis.strengths,
    gaps: analysis.gaps,
    suitability: analysis.suitability,
    wellnessNote: analysis.wellnessNote,
  };
}
