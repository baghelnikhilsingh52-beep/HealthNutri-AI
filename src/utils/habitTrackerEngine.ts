import type {
  DietPreference,
  FoodEncyclopediaItem,
} from '../types/nutriscan.ts';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData.ts';

export type HabitCounterKey =
  | 'teaCups'
  | 'addedSugarTsp'
  | 'coffeeCups'
  | 'biscuitsCount'
  | 'namkeenKatori'
  | 'packagedJunkPackets'
  | 'waterGlasses'
  | 'fruitsServings'
  | 'vegetablesKatori';

export interface DailyHabitLog {
  dateKey: string; // YYYY-MM-DD
  teaCups: number;
  teaWithSugar: boolean;
  addedSugarTsp: number;
  coffeeCups: number;
  biscuitsCount: number;
  namkeenKatori: number;
  packagedJunkPackets: number;
  waterGlasses: number;
  fruitsServings: number;
  vegetablesKatori: number;
  updatedAt: string;
}

export interface HabitCounterBounds {
  min: number;
  max: number;
  step: number;
}

export const HABIT_COUNTER_BOUNDS: Record<HabitCounterKey, HabitCounterBounds> = {
  teaCups: { min: 0, max: 15, step: 1 },
  addedSugarTsp: { min: 0, max: 25, step: 1 },
  coffeeCups: { min: 0, max: 12, step: 1 },
  biscuitsCount: { min: 0, max: 30, step: 1 },
  namkeenKatori: { min: 0, max: 15, step: 1 },
  packagedJunkPackets: { min: 0, max: 15, step: 1 },
  waterGlasses: { min: 0, max: 24, step: 1 },
  fruitsServings: { min: 0, max: 12, step: 1 },
  vegetablesKatori: { min: 0, max: 15, step: 1 },
};

export const GRAMS_PER_SUGAR_TSP = 5;
export const DAILY_SUGAR_BENCHMARK_GRAMS = 25;
export const DAILY_SUGAR_BENCHMARK_TSP = 5;
export const ML_PER_WATER_GLASS = 250;

export function createEmptyDailyHabitLog(dateKey: string): DailyHabitLog {
  return {
    dateKey,
    teaCups: 0,
    teaWithSugar: true,
    addedSugarTsp: 0,
    coffeeCups: 0,
    biscuitsCount: 0,
    namkeenKatori: 0,
    packagedJunkPackets: 0,
    waterGlasses: 0,
    fruitsServings: 0,
    vegetablesKatori: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function clampHabitCounter(key: HabitCounterKey, value: number): number {
  const bounds = HABIT_COUNTER_BOUNDS[key];
  if (!Number.isFinite(value)) return bounds.min;
  return Math.max(bounds.min, Math.min(bounds.max, Math.round(value)));
}

export function stepHabitCounter(
  log: DailyHabitLog,
  key: HabitCounterKey,
  delta: number,
): DailyHabitLog {
  const nextVal = clampHabitCounter(key, log[key] + delta);
  return {
    ...log,
    [key]: nextVal,
    updatedAt: new Date().toISOString(),
  };
}

export function toggleTeaSugarMode(log: DailyHabitLog, withSugar: boolean): DailyHabitLog {
  return {
    ...log,
    teaWithSugar: withSugar,
    updatedAt: new Date().toISOString(),
  };
}

export interface HabitDailyMetrics {
  directAddedSugarGrams: number;
  teaSugarEstimatedGrams: number;
  biscuitSugarEstimatedGrams: number;
  totalEstimatedAddedSugarGrams: number;
  sugarBenchmarkPercent: number;
  sugarStatus: 'low' | 'moderate' | 'high';
  biscuitsMaidaGrams: number;
  biscuitsPalmOilGrams: number;
  biscuitsCalories: number;
  namkeenSodiumMg: number;
  namkeenFriedOilGrams: number;
  namkeenCalories: number;
  junkSodiumMg: number;
  junkCalories: number;
  waterMl: number;
  waterGoalMl: number;
  waterGoalGlasses: number;
  waterPercent: number;
  produceTotalServings: number;
  totalLoggedInteractions: number;
}

export function computeHabitDailyMetrics(
  log: DailyHabitLog,
  waterGoalGlasses = 8,
): HabitDailyMetrics {
  const safeGoalGlasses = Math.max(4, Math.min(18, Math.round(waterGoalGlasses || 8)));
  const directAddedSugarGrams = log.addedSugarTsp * GRAMS_PER_SUGAR_TSP;
  const teaSugarEstimatedGrams = log.teaWithSugar ? log.teaCups * 5 : 0;
  const biscuitSugarEstimatedGrams = Math.round(log.biscuitsCount * 2.5 * 10) / 10;
  const totalEstimatedAddedSugarGrams =
    Math.round((directAddedSugarGrams + teaSugarEstimatedGrams + biscuitSugarEstimatedGrams) * 10) /
    10;

  const sugarBenchmarkPercent = Math.min(
    100,
    Math.round((directAddedSugarGrams / DAILY_SUGAR_BENCHMARK_GRAMS) * 100),
  );
  const sugarStatus: HabitDailyMetrics['sugarStatus'] =
    directAddedSugarGrams > DAILY_SUGAR_BENCHMARK_GRAMS ||
    totalEstimatedAddedSugarGrams > DAILY_SUGAR_BENCHMARK_GRAMS + 5
      ? 'high'
      : directAddedSugarGrams >= 15 || totalEstimatedAddedSugarGrams >= 18
        ? 'moderate'
        : 'low';

  // Typical Indian glucose/Marie/cream biscuit (~10g): ~6.5g refined maida, ~1.8g palm oil fat, ~48 kcal
  const biscuitsMaidaGrams = Math.round(log.biscuitsCount * 6.5);
  const biscuitsPalmOilGrams = Math.round(log.biscuitsCount * 1.8 * 10) / 10;
  const biscuitsCalories = Math.round(log.biscuitsCount * 48);

  // Typical Indian namkeen/farsan (1 katori ~30g): ~260mg sodium, ~10.5g fried oil fat, ~165 kcal
  const namkeenSodiumMg = Math.round(log.namkeenKatori * 260);
  const namkeenFriedOilGrams = Math.round(log.namkeenKatori * 10.5 * 10) / 10;
  const namkeenCalories = Math.round(log.namkeenKatori * 165);

  // Typical Indian packaged snack packet: ~480mg sodium, ~240 kcal
  const junkSodiumMg = Math.round(log.packagedJunkPackets * 480);
  const junkCalories = Math.round(log.packagedJunkPackets * 240);

  const waterMl = log.waterGlasses * ML_PER_WATER_GLASS;
  const waterGoalMl = safeGoalGlasses * ML_PER_WATER_GLASS;
  const waterPercent = Math.min(100, Math.round((log.waterGlasses / safeGoalGlasses) * 100));

  const produceTotalServings = log.fruitsServings + log.vegetablesKatori;
  const totalLoggedInteractions =
    log.teaCups +
    log.addedSugarTsp +
    log.coffeeCups +
    log.biscuitsCount +
    log.namkeenKatori +
    log.packagedJunkPackets +
    log.waterGlasses +
    log.fruitsServings +
    log.vegetablesKatori;

  return {
    directAddedSugarGrams,
    teaSugarEstimatedGrams,
    biscuitSugarEstimatedGrams,
    totalEstimatedAddedSugarGrams,
    sugarBenchmarkPercent,
    sugarStatus,
    biscuitsMaidaGrams,
    biscuitsPalmOilGrams,
    biscuitsCalories,
    namkeenSodiumMg,
    namkeenFriedOilGrams,
    namkeenCalories,
    junkSodiumMg,
    junkCalories,
    waterMl,
    waterGoalMl,
    waterGoalGlasses: safeGoalGlasses,
    waterPercent,
    produceTotalServings,
    totalLoggedInteractions,
  };
}

export interface SevenDayHabitSummary {
  daysTracked: number;
  avgTeaCups: number;
  avgAddedSugarGrams: number;
  avgCoffeeCups: number;
  avgBiscuits: number;
  avgNamkeenKatori: number;
  avgPackagedJunk: number;
  avgWaterGlasses: number;
  avgFruits: number;
  avgVegetables: number;
  sugaryChaiDays: number;
}

export function computeSevenDayHabitSummary(logs: DailyHabitLog[]): SevenDayHabitSummary {
  const activeLogs = logs.filter((l) => computeHabitDailyMetrics(l).totalLoggedInteractions > 0);
  const count = activeLogs.length;
  if (count === 0) {
    return {
      daysTracked: 0,
      avgTeaCups: 0,
      avgAddedSugarGrams: 0,
      avgCoffeeCups: 0,
      avgBiscuits: 0,
      avgNamkeenKatori: 0,
      avgPackagedJunk: 0,
      avgWaterGlasses: 0,
      avgFruits: 0,
      avgVegetables: 0,
      sugaryChaiDays: 0,
    };
  }

  const avg = (sum: number) => Math.round((sum / count) * 10) / 10;

  return {
    daysTracked: count,
    avgTeaCups: avg(activeLogs.reduce((a, l) => a + l.teaCups, 0)),
    avgAddedSugarGrams: avg(
      activeLogs.reduce((a, l) => a + l.addedSugarTsp * GRAMS_PER_SUGAR_TSP, 0),
    ),
    avgCoffeeCups: avg(activeLogs.reduce((a, l) => a + l.coffeeCups, 0)),
    avgBiscuits: avg(activeLogs.reduce((a, l) => a + l.biscuitsCount, 0)),
    avgNamkeenKatori: avg(activeLogs.reduce((a, l) => a + l.namkeenKatori, 0)),
    avgPackagedJunk: avg(activeLogs.reduce((a, l) => a + l.packagedJunkPackets, 0)),
    avgWaterGlasses: avg(activeLogs.reduce((a, l) => a + l.waterGlasses, 0)),
    avgFruits: avg(activeLogs.reduce((a, l) => a + l.fruitsServings, 0)),
    avgVegetables: avg(activeLogs.reduce((a, l) => a + l.vegetablesKatori, 0)),
    sugaryChaiDays: activeLogs.filter((l) => l.teaCups > 0 && l.teaWithSugar).length,
  };
}

/* ============================================================================
 * SMART INDIAN HABIT SWAPS + BUY LIST CATALOG BRIDGE
 * ============================================================================ */

export interface HabitSwapBuyOption {
  foodId: string;
  label: string;
  unitNote: string;
}

export interface HabitSwapRecommendation {
  id: string;
  triggerLabel: string; // e.g. "2 Cups Sugary Chai + 4 Biscuits"
  swapTitle: string; // e.g. "Ginger/Elaichi Chai (Half Sugar) + Roasted Makhana or Chana"
  reason: string;
  nutritionBenefit: string;
  severity: 'attention' | 'moderate' | 'positive';
  buyOptions: HabitSwapBuyOption[];
}

export interface HabitPatternAnalysisResult {
  patternHeadline: string;
  patternInsights: string[];
  swaps: HabitSwapRecommendation[];
  sources: Array<{ title: string; uri: string }>;
  isAiGenerated: boolean;
  grounded: boolean;
}

/**
 * Supplemental healthy Indian swap grocery items not already in FOOD_ENCYCLOPEDIA_ITEMS,
 * formatted as valid FoodEncyclopediaItem objects so every "+ Add to Buy List" button
 * integrates cleanly with Module 2's SmartBuyListModal & City Shop Finder.
 */
export const HABIT_SWAP_SUPPLEMENTAL_FOODS: FoodEncyclopediaItem[] = [
  {
    id: 'swap_roasted_chana',
    foodName: 'Roasted Chana (Bhuna Chana)',
    regionalName: 'भुना चना',
    category: 'Dal & Pulses',
    region: 'All India',
    isVeg: true,
    isRareRegional: false,
    brandName: null,
    photoUrl: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=640&q=80',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 40,
    pieceGrams: 30,
    pieceLabel: '1 katori (30g)',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Raw',
    calories: 369,
    protein: 19.2,
    carbs: 58.1,
    totalFat: 5.3,
    saturatedFat: 0.7,
    fiber: 16.8,
    totalSugar: 3.2,
    addedSugar: 0,
    calcium: 58,
    iron: 6.2,
    magnesium: 115,
    potassium: 790,
    sodium: 38,
    vitamins: ['B'],
    foodBenefits: ['High plant protein & fiber without maida or palm oil', 'Keeps evening tea-time hunger steady'],
    considerations: ['Choose plain unsalted or lightly spiced roasted chana'],
    allergens: ['None'],
    searchAliases: ['bhuna chana', 'roasted chana', 'roasted gram'],
    source: 'ICMR-NIN Food Composition Tables',
  },
  {
    id: 'swap_methi_khakhra',
    foodName: 'Whole Wheat Methi Khakhra',
    regionalName: 'मेथी खाखरा',
    category: 'Grains & Roti',
    region: 'Gujarat',
    isVeg: true,
    isRareRegional: false,
    brandName: null,
    photoUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=640&q=80',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 40,
    pieceGrams: 20,
    pieceLabel: '1 khakhra (20g)',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Cooked',
    calories: 405,
    protein: 11.4,
    carbs: 66.0,
    totalFat: 10.2,
    saturatedFat: 2.1,
    fiber: 9.2,
    totalSugar: 1.5,
    addedSugar: 0,
    calcium: 44,
    iron: 3.8,
    magnesium: 92,
    potassium: 340,
    sodium: 310,
    vitamins: ['B'],
    foodBenefits: ['Roasted whole-wheat crunch instead of deep-fried namkeen', 'Zero refined maida'],
    considerations: ['Check label for low-oil roasted whole-wheat varieties'],
    allergens: ['Gluten / Wheat'],
    searchAliases: ['khakhra', 'methi khakhra', 'jeera khakhra'],
    source: 'ICMR-NIN Food Composition Tables',
  },
  {
    id: 'swap_roasted_peanuts',
    foodName: 'Spiced Roasted Peanuts (Singdana)',
    regionalName: 'भुनी मूंगफली',
    category: 'Dry Fruits & Seeds',
    region: 'All India',
    isVeg: true,
    isRareRegional: false,
    brandName: null,
    photoUrl: 'https://images.unsplash.com/photo-1567892737950-30c4db37cd89?auto=format&fit=crop&w=640&q=80',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 30,
    pieceGrams: 30,
    pieceLabel: '1 handful (30g)',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Raw',
    calories: 567,
    protein: 25.8,
    carbs: 16.1,
    totalFat: 49.2,
    saturatedFat: 6.8,
    fiber: 8.5,
    totalSugar: 4.0,
    addedSugar: 0,
    calcium: 92,
    iron: 4.6,
    magnesium: 168,
    potassium: 705,
    sodium: 18,
    vitamins: ['E', 'B'],
    foodBenefits: ['Protein-rich dry-roasted crunch with heart-friendly unsaturated fats'],
    considerations: ['Stick to 1 small handful (~25–30g) to balance calories'],
    allergens: ['Peanuts'],
    searchAliases: ['peanuts', 'moongfali', 'singdana', 'roasted peanuts'],
    source: 'ICMR-NIN Food Composition Tables',
  },
  {
    id: 'swap_nimbu_ginger_pack',
    foodName: 'Fresh Lemons & Ginger (Nimbu-Adrak)',
    regionalName: 'नींबू और अदरक',
    category: 'Vegetables (Sabzi)',
    region: 'All India',
    isVeg: true,
    isRareRegional: false,
    brandName: null,
    photoUrl: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?auto=format&fit=crop&w=640&q=80',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 100,
    pieceGrams: 45,
    pieceLabel: '1 lemon + ginger',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Raw',
    calories: 38,
    protein: 1.2,
    carbs: 9.8,
    totalFat: 0.4,
    saturatedFat: 0.1,
    fiber: 2.6,
    totalSugar: 2.1,
    addedSugar: 0,
    calcium: 26,
    iron: 0.6,
    magnesium: 18,
    potassium: 210,
    sodium: 6,
    vitamins: ['C'],
    foodBenefits: ['Natural aroma for low-sugar ginger chai and refreshing nimbu pani'],
    considerations: ['Use rock salt (kala namak) sparingly in nimbu pani'],
    allergens: ['None'],
    searchAliases: ['lemon', 'nimbu', 'ginger', 'adrak', 'nimbu pani'],
    source: 'ICMR-NIN Food Composition Tables',
  },
  {
    id: 'swap_elaichi_spice',
    foodName: 'Green Cardamom (Hari Elaichi)',
    regionalName: 'हरी इलायची',
    category: 'Dry Fruits & Seeds',
    region: 'South',
    isVeg: true,
    isRareRegional: false,
    brandName: null,
    photoUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=640&q=80',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 10,
    pieceGrams: 2,
    pieceLabel: '2 pods',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Raw',
    calories: 311,
    protein: 10.8,
    carbs: 68.5,
    totalFat: 6.7,
    saturatedFat: 0.7,
    fiber: 28.0,
    totalSugar: 0,
    addedSugar: 0,
    calcium: 383,
    iron: 13.9,
    magnesium: 229,
    potassium: 1119,
    sodium: 18,
    vitamins: ['C', 'B'],
    foodBenefits: ['Adds natural sweetness & aroma to chai so you need half or zero sugar'],
    considerations: ['Crush 1–2 fresh pods directly into boiling water'],
    allergens: ['None'],
    searchAliases: ['elaichi', 'cardamom', 'chai spice'],
    source: 'ICMR-NIN Food Composition Tables',
  },
];

export function buildMergedHabitBuyCatalog(
  extraCatalog: FoodEncyclopediaItem[] = [],
): FoodEncyclopediaItem[] {
  const byId = new Map<string, FoodEncyclopediaItem>();
  for (const item of FOOD_ENCYCLOPEDIA_ITEMS) byId.set(item.id, item);
  for (const item of extraCatalog) byId.set(item.id, item);
  for (const item of HABIT_SWAP_SUPPLEMENTAL_FOODS) {
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  return Array.from(byId.values());
}

export function resolveHabitSwapBuyFood(
  option: HabitSwapBuyOption,
  catalog: FoodEncyclopediaItem[],
): FoodEncyclopediaItem {
  const exact = catalog.find((c) => c.id === option.foodId);
  if (exact) return exact;

  const q = option.label.toLowerCase();
  const fuzzy = catalog.find(
    (c) =>
      c.foodName.toLowerCase().includes(q) ||
      q.includes(c.foodName.toLowerCase().split('(')[0].trim()) ||
      (c.searchAliases ?? []).some((a) => q.includes(a.toLowerCase())),
  );
  if (fuzzy) return fuzzy;

  // Dynamic clean whole-food fallback so every AI-suggested alternative can always be added to Smart Buy List
  const slug =
    option.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 36) || 'healthy_swap';
  return {
    id: `swap_custom_${slug}`,
    foodName: option.label.slice(0, 72),
    regionalName: 'Healthy Indian Swap',
    category: 'Dry Fruits & Seeds',
    region: 'All India',
    isVeg: true,
    isRareRegional: false,
    brandName: null,
    photoUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=640&q=80',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 100,
    pieceGrams: 30,
    pieceLabel: option.unitNote || '1 pack',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Raw',
    calories: 145,
    protein: 6.5,
    carbs: 22.0,
    totalFat: 3.2,
    saturatedFat: 0.5,
    fiber: 4.5,
    totalSugar: 2.0,
    addedSugar: 0,
    calcium: 45,
    iron: 2.1,
    magnesium: 48,
    potassium: 260,
    sodium: 35,
    vitamins: ['B', 'C'],
    foodBenefits: ['Practical whole-food Indian swap for daily snack & beverage habits'],
    considerations: ['Prefer plain, minimally processed local or cooperative brands'],
    allergens: ['None'],
    searchAliases: [option.label.toLowerCase()],
    source: 'ICMR-NIN Habit Intelligence',
  };
}

/**
 * Deterministic ICMR-NIN habit pattern analyzer & Smart Indian Habit Swaps builder
 * analyzing today's log plus the past 7 days of habit history.
 */
export function buildLocalHabitPatternAnalysis(
  todayLog: DailyHabitLog,
  last7DaysLogs: DailyHabitLog[],
  options?: {
    waterGoalGlasses?: number;
    dietPreference?: DietPreference;
  },
): HabitPatternAnalysisResult {
  const waterGoal = options?.waterGoalGlasses ?? 8;
  const diet = options?.dietPreference ?? 'vegetarian';
  const metrics = computeHabitDailyMetrics(todayLog, waterGoal);
  const week = computeSevenDayHabitSummary(last7DaysLogs);

  const insights: string[] = [];
  const swaps: HabitSwapRecommendation[] = [];

  // 1. Chai + Biscuits / Sugary Chai pattern
  const hasHighChaiOrBiscuits =
    (todayLog.teaCups >= 2 && todayLog.teaWithSugar) ||
    todayLog.biscuitsCount >= 2 ||
    week.avgBiscuits >= 2 ||
    (week.avgTeaCups >= 2 && week.sugaryChaiDays >= 2);

  if (hasHighChaiOrBiscuits) {
    const chaiDesc =
      todayLog.teaCups > 0
        ? `${todayLog.teaCups} ${todayLog.teaCups === 1 ? 'Cup' : 'Cups'} ${todayLog.teaWithSugar ? 'Sugary Chai' : 'Chai'}`
        : `${week.avgTeaCups} Cups/day Chai`;
    const biscuitDesc =
      todayLog.biscuitsCount > 0
        ? `${todayLog.biscuitsCount} ${todayLog.biscuitsCount === 1 ? 'Biscuit' : 'Biscuits'}`
        : week.avgBiscuits > 0
          ? `${week.avgBiscuits} Biscuits/day`
          : '';
    const triggerLabel = biscuitDesc ? `${chaiDesc} + ${biscuitDesc}` : chaiDesc;

    insights.push(
      todayLog.biscuitsCount > 0
        ? `${todayLog.biscuitsCount} biscuits add ~${metrics.biscuitsMaidaGrams}g refined maida & ~${metrics.biscuitsPalmOilGrams}g palm oil alongside tea-time sugar.`
        : `Regular sugary chai (${todayLog.teaCups || week.avgTeaCups} cups) quietly stacks liquid sugar between meals.`,
    );

    swaps.push({
      id: 'swap_chai_biscuits',
      triggerLabel,
      swapTitle:
        'Try 1 Ginger/Elaichi Chai (half or no sugar) + 1 Katori Roasted Makhana or Roasted Chana',
      reason:
        'Crushed adrak & elaichi give warm natural sweetness so you can halve sugar, while roasted makhana or bhuna chana replace maida & palm oil with crunch and plant protein.',
      nutritionBenefit: 'High protein & fiber · Zero maida · No palm oil',
      severity: 'attention',
      buyOptions: [
        { foodId: 'dry_makhana', label: 'Roasted Makhana (Fox Nuts)', unitNote: '250g pack' },
        { foodId: 'swap_roasted_chana', label: 'Roasted Chana (Bhuna Chana)', unitNote: '500g pack' },
        { foodId: 'swap_elaichi_spice', label: 'Green Cardamom (Hari Elaichi)', unitNote: '50g pack' },
      ],
    });
  }

  // 2. Namkeen / Farsan or Packaged / Junk Food pattern
  const hasSaltyOrJunkSnacks =
    todayLog.namkeenKatori >= 1 ||
    todayLog.packagedJunkPackets >= 1 ||
    week.avgNamkeenKatori >= 1 ||
    week.avgPackagedJunk >= 0.5;

  if (hasSaltyOrJunkSnacks) {
    const parts: string[] = [];
    if (todayLog.namkeenKatori > 0) {
      parts.push(`${todayLog.namkeenKatori} Katori Namkeen / Farsan`);
    } else if (week.avgNamkeenKatori >= 1) {
      parts.push(`Daily Namkeen (${week.avgNamkeenKatori} katori/day)`);
    }
    if (todayLog.packagedJunkPackets > 0) {
      parts.push(`${todayLog.packagedJunkPackets} Packaged Snack${todayLog.packagedJunkPackets > 1 ? 's' : ''}`);
    } else if (week.avgPackagedJunk >= 0.5) {
      parts.push(`Packaged Snacks (${week.avgPackagedJunk}/day avg)`);
    }

    insights.push(
      `Fried namkeen & packaged packets drive up hidden sodium (~${metrics.namkeenSodiumMg + metrics.junkSodiumMg}mg today) and reused frying oils.`,
    );

    swaps.push({
      id: 'swap_namkeen_junk',
      triggerLabel: parts.join(' + ') || 'Packaged Namkeen / Snacks',
      swapTitle: 'Swap with Spiced Roasted Peanuts, Sprouts Chaat, or Whole Wheat Methi Khakhra',
      reason:
        'Dry-roasted peanuts, moong sprouts with lemon, and roasted khakhra deliver the exact evening namkeen crunch with far less sodium and zero deep-frying.',
      nutritionBenefit: 'Plant protein + crunch · ~65% lower sodium & oil',
      severity: 'attention',
      buyOptions: [
        { foodId: 'swap_roasted_peanuts', label: 'Spiced Roasted Peanuts', unitNote: '500g pack' },
        { foodId: 'dal_moong', label: 'Whole Green Moong (For Sprouts)', unitNote: '500g pack' },
        { foodId: 'swap_methi_khakhra', label: 'Whole Wheat Methi Khakhra', unitNote: '1 pack' },
      ],
    });
  }

  // 3. Added Sugar > 25g / 5 tsp moderation benchmark
  if (
    todayLog.addedSugarTsp > DAILY_SUGAR_BENCHMARK_TSP ||
    metrics.totalEstimatedAddedSugarGrams > DAILY_SUGAR_BENCHMARK_GRAMS ||
    week.avgAddedSugarGrams > DAILY_SUGAR_BENCHMARK_GRAMS
  ) {
    insights.push(
      `Direct added sugar is ${metrics.directAddedSugarGrams}g (${todayLog.addedSugarTsp} tsp) vs the ~25g (5 tsp) daily moderation benchmark.`,
    );

    swaps.push({
      id: 'swap_added_sugar',
      triggerLabel: `Added Sugar (${todayLog.addedSugarTsp} tsp · ${metrics.directAddedSugarGrams}g)`,
      swapTitle: 'Cut 1 tsp per cup & satisfy sweet cravings with Guava, Apple, or 2 Soft Dates',
      reason:
        'Whole fruits and 1–2 dates pair natural sweetness with dietary fiber, avoiding sudden post-snack energy dips.',
      nutritionBenefit: 'Natural fiber-bound sweetness · Cuts 10–15g free sugar/day',
      severity: 'attention',
      buyOptions: [
        { foodId: 'fruit_guava', label: 'Fresh Guava (Amrood)', unitNote: '500g fresh' },
        { foodId: 'fruit_dates', label: 'Soft Dates (Khajoor)', unitNote: '250g pack' },
      ],
    });
  }

  // 4. Low Water / Low Vegetables or Fruits
  const isLowHydration = todayLog.waterGlasses < Math.ceil(waterGoal * 0.75);
  const isLowProduce = todayLog.vegetablesKatori < 2 || todayLog.fruitsServings < 1;

  if (isLowHydration || isLowProduce) {
    const lowParts: string[] = [];
    if (isLowProduce) lowParts.push(`Low Veg/Fruit (${todayLog.vegetablesKatori} sabzi, ${todayLog.fruitsServings} fruit)`);
    if (isLowHydration) lowParts.push(`Low Water (${todayLog.waterGlasses}/${waterGoal} glasses)`);

    insights.push(
      isLowHydration
        ? `Hydration is at ${metrics.waterMl} ml (${todayLog.waterGlasses}/${waterGoal} glasses)—mild afternoon thirst often feels like chai or snack cravings.`
        : `Adding 1 raw salad bowl before lunch boosts fiber, potassium, and steady fullness.`,
    );

    const drinkBuy: HabitSwapBuyOption =
      diet === 'vegan'
        ? { foodId: 'swap_nimbu_ginger_pack', label: 'Fresh Lemons & Ginger (Nimbu Pani)', unitNote: '250g fresh' }
        : { foodId: 'dairy_buttermilk', label: 'Fresh Chaas (Spiced Buttermilk)', unitNote: '500ml pack' };

    swaps.push({
      id: 'swap_low_veg_water',
      triggerLabel: lowParts.join(' · ') || 'Low Vegetable / Water Count',
      swapTitle:
        diet === 'vegan'
          ? 'Add 1 bowl Cucumber-Carrot Salad before lunch + 1 glass Fresh Nimbu Pani'
          : 'Add 1 bowl Cucumber-Carrot Salad before lunch + 1 glass Chaas / Nimbu Pani',
      reason:
        'A pre-lunch kachumber salad plus natural electrolyte hydration boosts daily vegetable servings and curbs 5 PM biscuit cravings.',
      nutritionBenefit: '+4g fiber · Natural hydration & gut comfort',
      severity: 'moderate',
      buyOptions: [
        { foodId: 'veg_kheera', label: 'Fresh Cucumber (Kheera)', unitNote: '500g fresh' },
        { foodId: 'veg_gajar', label: 'Fresh Carrots (Gajar)', unitNote: '500g fresh' },
        drinkBuy,
      ],
    });
  }

  // 5. High Coffee (> 2 cups)
  if (todayLog.coffeeCups >= 3) {
    insights.push(
      `${todayLog.coffeeCups} cups of coffee today — keep caffeine before 3 PM so evening sleep quality stays restorative.`,
    );
    swaps.push({
      id: 'swap_coffee_hydration',
      triggerLabel: `${todayLog.coffeeCups} Cups Coffee`,
      swapTitle: 'Swap afternoon coffee with Warm Ginger-Lemon Water or Light Jeera Chaas',
      reason:
        'Hydrating afternoon drinks refresh alertness without late-day caffeine jitters or extra milk sugar.',
      nutritionBenefit: 'Zero afternoon caffeine · Better sleep & hydration',
      severity: 'moderate',
      buyOptions: [
        { foodId: 'swap_nimbu_ginger_pack', label: 'Fresh Lemons & Ginger', unitNote: '250g fresh' },
      ],
    });
  }

  // Always show starter swaps even on a fresh 0-logged day so users can immediately explore & add healthy Indian staples
  if (swaps.length === 0) {
    swaps.push(
      {
        id: 'swap_default_chai',
        triggerLabel: '2 Cups Sugary Chai + 4 Biscuits (Common Indian Pattern)',
        swapTitle:
          'Try 1 Ginger/Elaichi Chai (half sugar) + 1 Katori Roasted Makhana or Roasted Chana',
        reason:
          'Swapping tea-time biscuits for roasted makhana or bhuna chana adds crunch & plant protein while skipping refined maida and palm oil.',
        nutritionBenefit: 'High protein, zero maida & half the sugar',
        severity: 'positive',
        buyOptions: [
          { foodId: 'dry_makhana', label: 'Roasted Makhana (Fox Nuts)', unitNote: '250g pack' },
          { foodId: 'swap_roasted_chana', label: 'Roasted Chana (Bhuna Chana)', unitNote: '500g pack' },
        ],
      },
      {
        id: 'swap_default_namkeen',
        triggerLabel: 'Evening Packaged Namkeen / Farsan',
        swapTitle: 'Swap with Spiced Roasted Peanuts, Sprouts Chaat, or Whole Wheat Khakhra',
        reason:
          'Gives authentic Indian evening crunch with far less sodium and zero deep-frying oil.',
        nutritionBenefit: 'High fiber & protein · Lower sodium',
        severity: 'positive',
        buyOptions: [
          { foodId: 'swap_roasted_peanuts', label: 'Spiced Roasted Peanuts', unitNote: '500g pack' },
          { foodId: 'swap_methi_khakhra', label: 'Whole Wheat Methi Khakhra', unitNote: '1 pack' },
        ],
      },
    );
  }

  const patternHeadline =
    metrics.totalLoggedInteractions === 0
      ? 'Tap + on today’s habits to spot your tea, snack & hydration patterns'
      : swaps.some((s) => s.severity === 'attention')
        ? `Spot ${swaps.filter((s) => s.severity === 'attention').length} high-impact Indian snack & sugar swap${swaps.filter((s) => s.severity === 'attention').length > 1 ? 's' : ''} today`
        : 'Steady daily food habits — keep hydration & colorful veggies strong!';

  if (insights.length === 0) {
    insights.push(
      week.daysTracked > 0
        ? `7-day average: ${week.avgTeaCups} chai, ${week.avgAddedSugarGrams}g added sugar, ${week.avgWaterGlasses} glasses water, ${week.avgVegetables} sabzi katori.`
        : 'Log your chai, sugar, snacks, water, fruits, and sabzi above for personalized 7-day pattern insights.',
    );
  }

  return {
    patternHeadline,
    patternInsights: insights.slice(0, 3),
    swaps: swaps.slice(0, 4),
    sources: [],
    isAiGenerated: false,
    grounded: false,
  };
}

/**
 * Sanitizes and normalizes Gemini AI habit swap JSON responses into strict typed UI cards,
 * guaranteeing every suggestion has at least one valid "+ Add to Buy List" item.
 */
export function normalizeAiHabitSwapsResponse(
  raw: unknown,
  fallback: HabitPatternAnalysisResult,
  sources: Array<{ title: string; uri: string }> = [],
  grounded = false,
): HabitPatternAnalysisResult {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const patternHeadline =
    typeof obj.patternHeadline === 'string' && obj.patternHeadline.trim().length >= 6
      ? obj.patternHeadline.trim().slice(0, 140)
      : fallback.patternHeadline;

  const rawInsights = Array.isArray(obj.patternInsights)
    ? obj.patternInsights
        .filter((item): item is string => typeof item === 'string' && item.trim().length >= 6)
        .map((s) => s.trim().slice(0, 190))
        .slice(0, 3)
    : [];

  const catalog = buildMergedHabitBuyCatalog();
  const rawSwaps = Array.isArray(obj.swaps) ? obj.swaps : [];
  const parsedSwaps: HabitSwapRecommendation[] = [];

  rawSwaps.slice(0, 4).forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const e = entry as Record<string, unknown>;
    const triggerLabel =
      typeof e.triggerLabel === 'string' ? e.triggerLabel.trim().slice(0, 90) : '';
    const swapTitle = typeof e.swapTitle === 'string' ? e.swapTitle.trim().slice(0, 140) : '';
    const reason = typeof e.reason === 'string' ? e.reason.trim().slice(0, 220) : '';
    const nutritionBenefit =
      typeof e.nutritionBenefit === 'string' && e.nutritionBenefit.trim()
        ? e.nutritionBenefit.trim().slice(0, 90)
        : 'ICMR-NIN whole-food swap';

    if (!triggerLabel || !swapTitle) return;

    const rawBuyItems = Array.isArray(e.buyOptions)
      ? e.buyOptions
      : Array.isArray(e.buyItems)
        ? e.buyItems
        : [];
    const buyOptions: HabitSwapBuyOption[] = [];

    for (const bi of rawBuyItems.slice(0, 3)) {
      if (typeof bi === 'string' && bi.trim().length >= 2) {
        const label = bi.trim().slice(0, 64);
        const resolved = resolveHabitSwapBuyFood(
          { foodId: '', label, unitNote: '1 pack / fresh' },
          catalog,
        );
        buyOptions.push({
          foodId: resolved.id,
          label,
          unitNote: resolved.pieceLabel || '1 pack',
        });
      } else if (bi && typeof bi === 'object') {
        const bObj = bi as Record<string, unknown>;
        const label = typeof bObj.label === 'string' ? bObj.label.trim().slice(0, 64) : '';
        const foodIdHint = typeof bObj.foodId === 'string' ? bObj.foodId.trim().slice(0, 64) : '';
        if (label.length >= 2) {
          const unitNote =
            typeof bObj.unitNote === 'string' && bObj.unitNote.trim()
              ? bObj.unitNote.trim().slice(0, 36)
              : '1 pack / fresh';
          const resolved = resolveHabitSwapBuyFood(
            { foodId: foodIdHint, label, unitNote },
            catalog,
          );
          buyOptions.push({ foodId: resolved.id, label, unitNote });
        }
      }
    }

    if (buyOptions.length === 0) {
      buyOptions.push({
        foodId: 'swap_roasted_chana',
        label: 'Roasted Chana (Bhuna Chana)',
        unitNote: '500g pack',
      });
    }

    const rawSeverity = typeof e.severity === 'string' ? e.severity : 'attention';
    const severity: HabitSwapRecommendation['severity'] =
      rawSeverity === 'moderate' || rawSeverity === 'positive' ? rawSeverity : 'attention';

    parsedSwaps.push({
      id: `ai_swap_${idx}_${Date.now()}`,
      triggerLabel,
      swapTitle,
      reason: reason || 'Balanced Indian home-friendly alternative with better nutrition.',
      nutritionBenefit,
      severity,
      buyOptions,
    });
  });

  if (parsedSwaps.length === 0) return fallback;

  return {
    patternHeadline,
    patternInsights: rawInsights.length > 0 ? rawInsights : fallback.patternInsights,
    swaps: parsedSwaps,
    sources: sources.slice(0, 5),
    isAiGenerated: true,
    grounded,
  };
}
