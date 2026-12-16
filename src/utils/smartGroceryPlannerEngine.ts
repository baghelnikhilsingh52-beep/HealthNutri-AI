import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData';
import type {
  EncyclopediaCategory,
  FoodEncyclopediaItem,
  IndianCityOption,
} from '../types/nutriscan';
import type { CityGroceryPriceOverride } from './affordableProteinEngine';
import {
  FAMILY_SIZE_META,
  getCurrentIndianSeason,
  type BudgetDietMode,
  type BudgetFamilySize,
  type IndianSeason,
} from './cityGroceryBudgetEngine';
import { resolveIngredientToBuyListEntry } from './kitchenAssistantEngine';

export type GroceryPlanDuration = 'weekly' | 'monthly';

export type SmartGroceryCategoryId =
  | 'grains_atta'
  | 'dal_pulses'
  | 'dairy_protein'
  | 'fresh_vegetables'
  | 'seasonal_fruits'
  | 'dry_fruits_oils';

export interface SmartGroceryCategoryMeta {
  id: SmartGroceryCategoryId;
  label: string;
  shortLabel: string;
  encyclopediaFallbackCategory: EncyclopediaCategory;
}

export const SMART_GROCERY_CATEGORIES: SmartGroceryCategoryMeta[] = [
  {
    id: 'grains_atta',
    label: 'Grains & Atta',
    shortLabel: 'Grains & Atta',
    encyclopediaFallbackCategory: 'Grains & Roti',
  },
  {
    id: 'dal_pulses',
    label: 'Dal & Pulses',
    shortLabel: 'Dal & Pulses',
    encyclopediaFallbackCategory: 'Dal & Pulses',
  },
  {
    id: 'dairy_protein',
    label: 'Dairy & Protein',
    shortLabel: 'Dairy & Protein',
    encyclopediaFallbackCategory: 'Dairy',
  },
  {
    id: 'fresh_vegetables',
    label: 'Fresh Vegetables',
    shortLabel: 'Vegetables',
    encyclopediaFallbackCategory: 'Vegetables (Sabzi)',
  },
  {
    id: 'seasonal_fruits',
    label: 'Seasonal Fruits',
    shortLabel: 'Fruits',
    encyclopediaFallbackCategory: 'Fruits (Phal)',
  },
  {
    id: 'dry_fruits_oils',
    label: 'Dry Fruits & Healthy Oils',
    shortLabel: 'Dry Fruits & Oils',
    encyclopediaFallbackCategory: 'Dry Fruits & Seeds',
  },
];

export interface SmartGroceryPlanItem {
  id: string;
  name: string;
  hindiName: string;
  categoryId: SmartGroceryCategoryId;
  quantityLabel: string;
  unitRateLabel: string;
  estimatedCostInr: number;
  priceSource: 'community' | 'city_baseline' | 'live_ai';
  buyQuery: string;
  proteinPer100g: number;
  fiberPer100g: number;
  totalGrams: number;
  note?: string;
}

export interface SmartGroceryCategoryGroup {
  categoryId: SmartGroceryCategoryId;
  label: string;
  subtotalInr: number;
  items: SmartGroceryPlanItem[];
}

export interface SmartGroceryPlanResult {
  duration: GroceryPlanDuration;
  days: number;
  cityLabel: string;
  stateName: string;
  season: IndianSeason;
  householdSize: BudgetFamilySize;
  householdLabel: string;
  memberCount: number;
  dietType: BudgetDietMode;
  targetBudgetInr: number;
  totalEstimatedCostInr: number;
  budgetDifferenceInr: number; // positive = under budget (savings), negative = over budget
  dailyAvgProteinPerPersonG: number;
  dailyAvgFiberPerPersonG: number;
  categories: SmartGroceryCategoryGroup[];
  optimizationNote: string;
  usedCommunityOverridesCount: number;
  isLiveAi: boolean;
}

export type SeasonalGroupId = 'vegetables' | 'fruits' | 'grains_millets' | 'spices';

export interface SeasonalGroupMeta {
  id: SeasonalGroupId;
  label: string;
  subtitle: string;
}

export const SEASONAL_GROUP_META: SeasonalGroupMeta[] = [
  {
    id: 'vegetables',
    label: 'Seasonal Vegetables',
    subtitle: 'Peak-harvest fresh sabziyan & leafy greens',
  },
  {
    id: 'fruits',
    label: 'Seasonal Fruits',
    subtitle: 'Naturally sweet, vitamin-rich local fruits',
  },
  {
    id: 'grains_millets',
    label: 'Seasonal Grains & Millets',
    subtitle: 'Traditional rotis, khichdi & steady-energy grains',
  },
  {
    id: 'spices',
    label: 'Warming / Cooling Kitchen Spices',
    subtitle: 'Everyday tadka & digestion-friendly Indian spices',
  },
];

export interface SeasonalFoodRecommendation {
  id: string;
  name: string;
  hindiName: string;
  groupId: SeasonalGroupId;
  indicativeRateLabel: string;
  keyNutrients: string;
  whyEatNow: string;
  bestWayToUse: string;
  buyQuery: string;
}

export interface SeasonalFoodGuideResult {
  season: IndianSeason;
  monthLabel: string;
  cityLabel: string;
  regionLabel: string;
  whySeasonalHeadline: string;
  whySeasonalBullets: string[];
  groups: Record<SeasonalGroupId, SeasonalFoodRecommendation[]>;
  isLiveAi: boolean;
}

export type ComparisonItemKind = 'meal_combo' | 'encyclopedia';

export interface ComparisonCatalogEntry {
  id: string;
  name: string;
  hindiName: string;
  kind: ComparisonItemKind;
  servingLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  ironMg: number;
  calciumMg: number;
  baseCostInr: number;
  communityPriceKey?: string;
  communityWeightGrams?: number;
  isVeg: boolean;
  tags: string[];
  buyQuery: string;
}

export interface ComparisonPreset {
  id: string;
  label: string;
  entryIds: string[];
}

export interface EvaluatedComparisonEntry extends ComparisonCatalogEntry {
  estimatedCostInr: number;
  proteinPer10Inr: number;
  bestBodyGoalMatch: string;
}

export interface ComparisonSummary {
  entries: EvaluatedComparisonEntry[];
  highestProteinId: string;
  highestFiberId: string;
  lowestCaloriesId: string;
  lowestSugarId: string;
  lowestCostId: string;
  highestIronId: string;
  highestCalciumId: string;
  wellnessNote: string;
}

export function getCityRetailMultiplier(city: IndianCityOption): number {
  const metros = new Set([
    'Mumbai',
    'New Delhi',
    'Bengaluru',
    'Gurugram',
    'Chennai',
    'Hyderabad',
    'Pune',
    'Noida',
  ]);
  if (metros.has(city.city)) return 1.08;
  const affordable = new Set([
    'Bhopal',
    'Indore',
    'Gwalior',
    'Ujjain',
    'Jabalpur',
    'Jaipur',
    'Patna',
    'Lucknow',
    'Kanpur',
    'Varanasi',
    'Nagpur',
  ]);
  if (affordable.has(city.city)) return 0.95;
  return 1.0;
}

export function getIndianRegionLabel(city: IndianCityOption): string {
  const st = city.state.toLowerCase();
  if (st.includes('madhya pradesh') || st.includes('chhattisgarh')) return 'Central India';
  if (
    st.includes('delhi') ||
    st.includes('uttar pradesh') ||
    st.includes('punjab') ||
    st.includes('haryana') ||
    st.includes('rajasthan') ||
    st.includes('uttarakhand') ||
    st.includes('himachal') ||
    st.includes('jammu')
  ) {
    return 'North India';
  }
  if (st.includes('maharashtra') || st.includes('gujarat') || st.includes('goa')) {
    return 'West India';
  }
  if (
    st.includes('karnataka') ||
    st.includes('tamil nadu') ||
    st.includes('kerala') ||
    st.includes('telangana') ||
    st.includes('andhra')
  ) {
    return 'South India';
  }
  return 'East & North-East India';
}

export function getDefaultBudgetInr(
  duration: GroceryPlanDuration,
  householdSize: BudgetFamilySize,
): number {
  const weeklyMap: Record<BudgetFamilySize, number> = {
    '1': 1400,
    '2_3': 2800,
    '4_plus': 4200,
  };
  const base = weeklyMap[householdSize];
  return duration === 'monthly' ? Math.round(base * 4) : base;
}

interface GroceryBlueprintItem {
  id: string;
  name: string;
  hindiName: string;
  categoryId: SmartGroceryCategoryId;
  unitKind: 'kg' | 'g' | 'L' | 'dozen';
  basePerPersonPerWeek: number; // in unitKind
  baseRatePerUnitInr: number; // per 1 kg, 100g (if 'g' wait: keep per 1 kg or 1 L or 1 dozen, for 'g' per 100g)
  communityItemId?: string;
  proteinPer100g: number;
  fiberPer100g: number;
  gramsPerUnit: number;
  buyQuery: string;
  dietFilter?: 'all' | 'veg_only' | 'egg_or_non_veg' | 'non_veg_only';
  seasons?: IndianSeason[];
  note: string;
}

const GROCERY_BLUEPRINT: GroceryBlueprintItem[] = [
  // 1. Grains & Atta
  {
    id: 'wheat_atta',
    name: 'Whole Wheat Atta (Chakki Fresh)',
    hindiName: 'Gehun Atta',
    categoryId: 'grains_atta',
    unitKind: 'kg',
    basePerPersonPerWeek: 1.0,
    baseRatePerUnitInr: 44,
    proteinPer100g: 11.2,
    fiberPer100g: 11.0,
    gramsPerUnit: 1000,
    buyQuery: 'Whole Wheat Atta (Raw 100g)',
    note: 'Daily phulka & chapati fiber staple',
  },
  {
    id: 'rice_staple',
    name: 'Basmati / Parboiled Rice',
    hindiName: 'Chawal',
    categoryId: 'grains_atta',
    unitKind: 'kg',
    basePerPersonPerWeek: 0.45,
    baseRatePerUnitInr: 72,
    proteinPer100g: 7.4,
    fiberPer100g: 2.2,
    gramsPerUnit: 1000,
    buyQuery: 'Brown Rice',
    note: 'Lunch dal-chawal & light dinner khichdi',
  },
  {
    id: 'poha_oats',
    name: 'Thick Poha & Rolled Oats',
    hindiName: 'Poha / Oats',
    categoryId: 'grains_atta',
    unitKind: 'kg',
    basePerPersonPerWeek: 0.3,
    baseRatePerUnitInr: 86,
    proteinPer100g: 9.8,
    fiberPer100g: 6.5,
    gramsPerUnit: 1000,
    buyQuery: 'Poha',
    note: 'Quick 10-minute breakfast carbs',
  },
  {
    id: 'seasonal_millet_atta',
    name: 'Bajra / Jowar / Ragi Millet Flour',
    hindiName: 'Bajra / Jowar Atta',
    categoryId: 'grains_atta',
    unitKind: 'kg',
    basePerPersonPerWeek: 0.25,
    baseRatePerUnitInr: 68,
    proteinPer100g: 10.6,
    fiberPer100g: 11.4,
    gramsPerUnit: 1000,
    buyQuery: 'Bajra Roti',
    note: 'High-fiber iron & calcium roti rotation',
  },

  // 2. Dal & Pulses
  {
    id: 'moong_dal',
    name: 'Yellow / Green Moong Dal',
    hindiName: 'Moong Dal',
    categoryId: 'dal_pulses',
    unitKind: 'kg',
    basePerPersonPerWeek: 0.25,
    baseRatePerUnitInr: 132,
    communityItemId: 'moong_dal',
    proteinPer100g: 24.0,
    fiberPer100g: 8.2,
    gramsPerUnit: 1000,
    buyQuery: 'Moong Dal (Yellow Split)',
    note: 'Light gut-friendly daily dal & chilla',
  },
  {
    id: 'toor_masoor_dal',
    name: 'Toor & Masoor Dal Mix',
    hindiName: 'Arhar / Masoor Dal',
    categoryId: 'dal_pulses',
    unitKind: 'kg',
    basePerPersonPerWeek: 0.25,
    baseRatePerUnitInr: 158,
    communityItemId: 'toor_dal',
    proteinPer100g: 22.3,
    fiberPer100g: 9.0,
    gramsPerUnit: 1000,
    buyQuery: 'Toor Dal (Arhar / Pigeon Pea)',
    note: 'Classic Indian lunch dal tadka',
  },
  {
    id: 'kala_chana_besan',
    name: 'Kala Chana / Roasted Chana & Besan',
    hindiName: 'Kala Chana & Besan',
    categoryId: 'dal_pulses',
    unitKind: 'kg',
    basePerPersonPerWeek: 0.2,
    baseRatePerUnitInr: 108,
    communityItemId: 'kala_chana',
    proteinPer100g: 20.5,
    fiberPer100g: 12.2,
    gramsPerUnit: 1000,
    buyQuery: 'Black Chickpeas (Kala Chana)',
    note: 'Evening snack & high-fiber sprouts',
  },

  // 3. Dairy & Protein
  {
    id: 'toned_milk',
    name: 'Toned Milk & Fresh Curd (Dahi)',
    hindiName: 'Doodh & Dahi',
    categoryId: 'dairy_protein',
    unitKind: 'L',
    basePerPersonPerWeek: 2.25,
    baseRatePerUnitInr: 58,
    communityItemId: 'toned_milk',
    proteinPer100g: 3.3,
    fiberPer100g: 0,
    gramsPerUnit: 1000,
    buyQuery: 'Toned Milk',
    note: 'Daily calcium, B12 & probiotic dahi',
  },
  {
    id: 'soya_chunks',
    name: 'Soya Chunks (Nutrela / Soyabean)',
    hindiName: 'Soya Badi',
    categoryId: 'dairy_protein',
    unitKind: 'g',
    basePerPersonPerWeek: 150,
    baseRatePerUnitInr: 16, // per 100g
    communityItemId: 'soya_chunks',
    proteinPer100g: 52.0,
    fiberPer100g: 13.0,
    gramsPerUnit: 1,
    buyQuery: 'Soybeans (Soya Bean / Chunks)',
    note: 'Most economical 52% lean plant protein',
  },
  {
    id: 'fresh_paneer',
    name: 'Fresh Malai / Low-Fat Paneer',
    hindiName: 'Paneer',
    categoryId: 'dairy_protein',
    unitKind: 'g',
    basePerPersonPerWeek: 175,
    baseRatePerUnitInr: 42, // per 100g
    communityItemId: 'paneer',
    proteinPer100g: 18.3,
    fiberPer100g: 0,
    gramsPerUnit: 1,
    buyQuery: 'Malai Paneer (Cottage Cheese)',
    dietFilter: 'all',
    note: 'Protein + calcium for bhurji & wraps',
  },
  {
    id: 'farm_eggs',
    name: 'Farm Eggs',
    hindiName: 'Ande',
    categoryId: 'dairy_protein',
    unitKind: 'dozen',
    basePerPersonPerWeek: 0.6,
    baseRatePerUnitInr: 86,
    communityItemId: 'eggs',
    proteinPer100g: 13.0,
    fiberPer100g: 0,
    gramsPerUnit: 600,
    buyQuery: 'Farm Eggs',
    dietFilter: 'egg_or_non_veg',
    note: 'Complete amino acids for breakfast/post-workout',
  },
  {
    id: 'chicken_breast',
    name: 'Lean Chicken Breast / Curry Cut',
    hindiName: 'Chicken',
    categoryId: 'dairy_protein',
    unitKind: 'kg',
    basePerPersonPerWeek: 0.4,
    baseRatePerUnitInr: 280,
    communityItemId: 'chicken_breast',
    proteinPer100g: 27.0,
    fiberPer100g: 0,
    gramsPerUnit: 1000,
    buyQuery: 'Chicken Breast',
    dietFilter: 'non_veg_only',
    note: 'High lean protein for active recovery',
  },

  // 4. Fresh Vegetables
  {
    id: 'leafy_greens',
    name: 'Fresh Palak, Methi & Coriander',
    hindiName: 'Palak / Hari Sabzi',
    categoryId: 'fresh_vegetables',
    unitKind: 'kg',
    basePerPersonPerWeek: 0.65,
    baseRatePerUnitInr: 48,
    proteinPer100g: 2.9,
    fiberPer100g: 2.6,
    gramsPerUnit: 1000,
    buyQuery: 'Spinach',
    note: 'Iron, folate & daily green micronutrients',
  },
  {
    id: 'daily_sabzi_mix',
    name: 'Lauki, Bhindi, Gobhi / Seasonal Sabzi',
    hindiName: 'Taza Sabziyan',
    categoryId: 'fresh_vegetables',
    unitKind: 'kg',
    basePerPersonPerWeek: 1.25,
    baseRatePerUnitInr: 52,
    proteinPer100g: 1.9,
    fiberPer100g: 3.0,
    gramsPerUnit: 1000,
    buyQuery: 'Bottle Gourd',
    note: 'Lunch & light dinner cooked sabzi',
  },
  {
    id: 'salad_roots',
    name: 'Carrot, Beetroot, Cucumber, Onion & Tomato',
    hindiName: 'Gajar, Chukandar, Kheera, Pyaz-Tamatar',
    categoryId: 'fresh_vegetables',
    unitKind: 'kg',
    basePerPersonPerWeek: 1.25,
    baseRatePerUnitInr: 46,
    proteinPer100g: 1.3,
    fiberPer100g: 2.8,
    gramsPerUnit: 1000,
    buyQuery: 'Beetroot',
    note: 'Pre-lunch crunchy salad & daily tadka base',
  },

  // 5. Seasonal Fruits
  {
    id: 'bananas_staple',
    name: 'Fresh Bananas (Elaichi / Robusta)',
    hindiName: 'Kela',
    categoryId: 'seasonal_fruits',
    unitKind: 'dozen',
    basePerPersonPerWeek: 0.6,
    baseRatePerUnitInr: 62,
    proteinPer100g: 1.1,
    fiberPer100g: 2.6,
    gramsPerUnit: 1100,
    buyQuery: 'Banana',
    note: 'Natural potassium & pre-workout energy',
  },
  {
    id: 'seasonal_vitamin_c_fruits',
    name: 'Guava, Orange / Kinnow, Papaya & Amla',
    hindiName: 'Amrud, Santra, Papita, Amla',
    categoryId: 'seasonal_fruits',
    unitKind: 'kg',
    basePerPersonPerWeek: 1.1,
    baseRatePerUnitInr: 82,
    proteinPer100g: 1.2,
    fiberPer100g: 4.1,
    gramsPerUnit: 1000,
    buyQuery: 'Guava',
    note: 'Vitamin C & digestive fiber mid-morning',
  },

  // 6. Dry Fruits & Healthy Oils
  {
    id: 'peanuts_seeds',
    name: 'Raw Peanuts, Almonds & Flax/Chia Mix',
    hindiName: 'Moongfali, Badam & Seeds',
    categoryId: 'dry_fruits_oils',
    unitKind: 'g',
    basePerPersonPerWeek: 150,
    baseRatePerUnitInr: 36, // blended per 100g
    communityItemId: 'peanuts',
    proteinPer100g: 23.0,
    fiberPer100g: 9.5,
    gramsPerUnit: 1,
    buyQuery: 'Almonds',
    note: 'Healthy fats, Vitamin E & crunchy evening snack',
  },
  {
    id: 'cooking_oil_ghee',
    name: 'Cold-Pressed Mustard / Groundnut Oil & Desi Ghee',
    hindiName: 'Kachi Ghani Tel & Ghee',
    categoryId: 'dry_fruits_oils',
    unitKind: 'L',
    basePerPersonPerWeek: 0.2,
    baseRatePerUnitInr: 230,
    proteinPer100g: 0,
    fiberPer100g: 0,
    gramsPerUnit: 920,
    buyQuery: 'Kachi Ghani Mustard Oil',
    note: 'Measured 2–3 tsp/day for nutrient absorption',
  },
];

function roundQuantity(value: number, unitKind: 'kg' | 'g' | 'L' | 'dozen'): number {
  if (unitKind === 'g') {
    return Math.max(100, Math.round(value / 50) * 50);
  }
  if (unitKind === 'dozen') {
    return Math.max(0.5, Math.round(value * 2) / 2);
  }
  if (value >= 2) {
    return Math.round(value * 2) / 2;
  }
  return Math.max(0.25, Math.round(value * 4) / 4);
}

function formatQuantityLabel(qty: number, unitKind: 'kg' | 'g' | 'L' | 'dozen'): string {
  if (unitKind === 'g') {
    if (qty >= 1000) {
      const kg = Number((qty / 1000).toFixed(2));
      return `${kg} kg`;
    }
    return `${Math.round(qty)}g`;
  }
  if (unitKind === 'dozen') {
    if (qty === 0.5) return '6 pcs (½ dozen)';
    if (qty === 1) return '1 dozen (12 pcs)';
    return `${qty} dozen`;
  }
  if (unitKind === 'L') {
    return `${qty} L`;
  }
  if (qty < 1) {
    return `${Math.round(qty * 1000)}g`;
  }
  return `${qty} kg`;
}

export function buildCitySmartGroceryPlan(params: {
  duration: GroceryPlanDuration;
  city: IndianCityOption;
  householdSize: BudgetFamilySize;
  dietType: BudgetDietMode;
  targetBudgetInr: number;
  communityPrices?: Record<string, CityGroceryPriceOverride>;
  date?: Date;
}): SmartGroceryPlanResult {
  const days = params.duration === 'monthly' ? 30 : 7;
  const weekFactor = params.duration === 'monthly' ? 4.2 : 1.0;
  const familyMeta = FAMILY_SIZE_META[params.householdSize];
  const memberCount = familyMeta.memberCount;
  const season = getCurrentIndianSeason(params.date);
  const multiplier = getCityRetailMultiplier(params.city);
  const communityPrices = params.communityPrices ?? {};

  // Economy-of-scale household factor (families waste less per capita)
  const householdScale =
    params.householdSize === '1'
      ? 1.0
      : params.householdSize === '2_3'
        ? 2.25
        : 3.6;

  // Budget tightness scale (0.82 to 1.15) to gently tailor quantities toward target budget
  const defaultBudget = getDefaultBudgetInr(params.duration, params.householdSize);
  const safeTarget = Math.max(400, Math.round(params.targetBudgetInr || defaultBudget));
  const budgetRatio = Math.max(0.78, Math.min(1.18, safeTarget / defaultBudget));

  let usedCommunityOverridesCount = 0;

  const seasonalFruitName =
    season === 'Winter'
      ? 'Guava, Kinnow/Orange, Papaya & Amla'
      : season === 'Summer'
        ? 'Watermelon, Muskmelon, Papaya & Mango'
        : season === 'Monsoon'
          ? 'Pomegranate, Apple, Jamun & Pear'
          : 'Guava, Pomegranate, Apple & Papaya';

  const seasonalVegName =
    season === 'Winter'
      ? 'Gajar, Matar, Gobhi, Lauki & Palak'
      : season === 'Summer'
        ? 'Lauki, Tori, Bhindi, Tinda & Parwal'
        : season === 'Monsoon'
          ? 'Karela, Lauki, Tinda & Bhindi'
          : 'Bhindi, Lauki, Beans & Shimla Mirch';

  const allItems: SmartGroceryPlanItem[] = [];

  for (const bp of GROCERY_BLUEPRINT) {
    if (bp.dietFilter === 'egg_or_non_veg' && params.dietType === 'veg') continue;
    if (bp.dietFilter === 'non_veg_only' && params.dietType !== 'non_veg') continue;

    // Slight protein rebalancing when non-veg/egg is enabled
    let dietQtyFactor = 1.0;
    if (bp.id === 'fresh_paneer' && params.dietType !== 'veg') {
      dietQtyFactor = 0.65;
    }
    if (bp.id === 'soya_chunks' && params.dietType === 'non_veg') {
      dietQtyFactor = 0.7;
    }

    const rawQty =
      bp.basePerPersonPerWeek *
      householdScale *
      weekFactor *
      dietQtyFactor *
      (bp.categoryId === 'dry_fruits_oils' || bp.id === 'fresh_paneer'
        ? Math.min(1.15, Math.max(0.7, budgetRatio))
        : Math.min(1.08, Math.max(0.85, budgetRatio)));

    const qty = roundQuantity(rawQty, bp.unitKind);

    // Price lookup with Firestore community override support
    let ratePerUnit = Math.max(1, Math.round(bp.baseRatePerUnitInr * multiplier));
    let priceSource: 'community' | 'city_baseline' = 'city_baseline';

    if (bp.communityItemId && communityPrices[bp.communityItemId]) {
      const override = communityPrices[bp.communityItemId];
      if (Number.isFinite(override.pricePer100Inr) && override.pricePer100Inr > 0) {
        usedCommunityOverridesCount += 1;
        priceSource = 'community';
        if (bp.unitKind === 'g') {
          ratePerUnit = Math.round(override.pricePer100Inr);
        } else if (bp.unitKind === 'dozen') {
          // Eggs community override is per 100g (~2 eggs), so dozen ~ 6x
          ratePerUnit = Math.round(override.pricePer100Inr * 6);
        } else {
          // kg or L => 10x per 100g/100ml
          ratePerUnit = Math.round(override.pricePer100Inr * 10);
        }
      }
    }

    const estimatedCostInr =
      bp.unitKind === 'g'
        ? Math.max(15, Math.round((qty / 100) * ratePerUnit))
        : Math.max(20, Math.round(qty * ratePerUnit));

    const unitRateLabel =
      bp.unitKind === 'g'
        ? `₹${ratePerUnit}/100g`
        : bp.unitKind === 'dozen'
          ? `₹${ratePerUnit}/doz`
          : `₹${ratePerUnit}/${bp.unitKind}`;

    const totalGrams = qty * bp.gramsPerUnit;
    const displayName =
      bp.id === 'seasonal_vitamin_c_fruits'
        ? seasonalFruitName
        : bp.id === 'daily_sabzi_mix'
          ? seasonalVegName
          : bp.name;

    allItems.push({
      id: bp.id,
      name: displayName,
      hindiName: bp.hindiName,
      categoryId: bp.categoryId,
      quantityLabel: formatQuantityLabel(qty, bp.unitKind),
      unitRateLabel,
      estimatedCostInr,
      priceSource,
      buyQuery: bp.buyQuery,
      proteinPer100g: bp.proteinPer100g,
      fiberPer100g: bp.fiberPer100g,
      totalGrams,
      note: bp.note,
    });
  }

  const categories: SmartGroceryCategoryGroup[] = SMART_GROCERY_CATEGORIES.map((meta) => {
    const items = allItems.filter((item) => item.categoryId === meta.id);
    const subtotalInr = items.reduce((sum, i) => sum + i.estimatedCostInr, 0);
    return {
      categoryId: meta.id,
      label: meta.label,
      subtotalInr,
      items,
    };
  });

  const totalEstimatedCostInr = categories.reduce((sum, cat) => sum + cat.subtotalInr, 0);
  const budgetDifferenceInr = safeTarget - totalEstimatedCostInr;

  const totalProteinGrams = allItems.reduce(
    (sum, item) => sum + (item.totalGrams / 100) * item.proteinPer100g,
    0,
  );
  const totalFiberGrams = allItems.reduce(
    (sum, item) => sum + (item.totalGrams / 100) * item.fiberPer100g,
    0,
  );

  // Edible yield ~ 0.88 for home kitchen peeling/prep
  const dailyAvgProteinPerPersonG = Math.max(
    24,
    Math.round((totalProteinGrams * 0.88) / (days * memberCount)),
  );
  const dailyAvgFiberPerPersonG = Math.max(
    18,
    Math.round((totalFiberGrams * 0.88) / (days * memberCount)),
  );

  const optimizationNote =
    budgetDifferenceInr >= 0
      ? `Balanced ${season.toLowerCase()} basket for ${params.city.city} — stays ₹${budgetDifferenceInr.toLocaleString('en-IN')} within your ₹${safeTarget.toLocaleString('en-IN')} target while delivering ~${dailyAvgProteinPerPersonG}g protein & ~${dailyAvgFiberPerPersonG}g fiber per person daily.`
      : `Current ${params.city.city} retail estimate is ₹${Math.abs(budgetDifferenceInr).toLocaleString('en-IN')} above target; lean more on Soya Chunks, Moong Dal & seasonal mandi sabziyan to trim cost without losing protein.`;

  return {
    duration: params.duration,
    days,
    cityLabel: params.city.label,
    stateName: params.city.state,
    season,
    householdSize: params.householdSize,
    householdLabel: familyMeta.label,
    memberCount,
    dietType: params.dietType,
    targetBudgetInr: safeTarget,
    totalEstimatedCostInr,
    budgetDifferenceInr,
    dailyAvgProteinPerPersonG,
    dailyAvgFiberPerPersonG,
    categories,
    optimizationNote,
    usedCommunityOverridesCount,
    isLiveAi: false,
  };
}

export function normalizeLiveGroceryPlanResponse(
  raw: unknown,
  fallbackPlan: SmartGroceryPlanResult,
): SmartGroceryPlanResult {
  if (!raw || typeof raw !== 'object') return fallbackPlan;
  const obj = raw as Record<string, unknown>;
  const rawCategories = Array.isArray(obj.categories) ? obj.categories : [];
  if (rawCategories.length === 0) return fallbackPlan;

  const validCategoryIds = new Set<SmartGroceryCategoryId>(
    SMART_GROCERY_CATEGORIES.map((c) => c.id),
  );

  const parsedMap = new Map<SmartGroceryCategoryId, SmartGroceryPlanItem[]>();
  for (const catMeta of SMART_GROCERY_CATEGORIES) {
    parsedMap.set(catMeta.id, []);
  }

  for (const catEntry of rawCategories) {
    if (!catEntry || typeof catEntry !== 'object') continue;
    const c = catEntry as Record<string, unknown>;
    const catId = String(c.categoryId ?? '').trim() as SmartGroceryCategoryId;
    if (!validCategoryIds.has(catId)) continue;
    const rawItems = Array.isArray(c.items) ? c.items : [];
    const targetList = parsedMap.get(catId)!;
    for (let idx = 0; idx < rawItems.length && targetList.length < 5; idx++) {
      const it = rawItems[idx];
      if (!it || typeof it !== 'object') continue;
      const itemObj = it as Record<string, unknown>;
      const name = String(itemObj.name ?? '').trim();
      const quantityLabel = String(itemObj.quantityLabel ?? '').trim();
      const cost = Number(itemObj.estimatedCostInr);
      if (!name || !quantityLabel || !Number.isFinite(cost) || cost <= 0) continue;
      targetList.push({
        id: `live_${catId}_${idx}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        name: name.slice(0, 80),
        hindiName: String(itemObj.hindiName ?? '').trim().slice(0, 60),
        categoryId: catId,
        quantityLabel: quantityLabel.slice(0, 40),
        unitRateLabel: String(itemObj.unitRateLabel ?? '').trim().slice(0, 32) || 'Local rate',
        estimatedCostInr: Math.min(25000, Math.max(10, Math.round(cost))),
        priceSource: 'live_ai',
        buyQuery: String(itemObj.buyQuery ?? name).trim().slice(0, 60),
        proteinPer100g: Math.max(0, Number(itemObj.proteinPer100g) || 0),
        fiberPer100g: Math.max(0, Number(itemObj.fiberPer100g) || 0),
        totalGrams: Math.max(50, Number(itemObj.totalGrams) || 500),
        note: String(itemObj.note ?? '').trim().slice(0, 120) || undefined,
      });
    }
  }

  // Ensure all 6 categories have items (backfill missing categories from baseline)
  const categories: SmartGroceryCategoryGroup[] = SMART_GROCERY_CATEGORIES.map((meta) => {
    const liveItems = parsedMap.get(meta.id) ?? [];
    const fallbackCat = fallbackPlan.categories.find((c) => c.categoryId === meta.id);
    const items = liveItems.length > 0 ? liveItems : (fallbackCat?.items ?? []);
    const subtotalInr = items.reduce((sum, i) => sum + i.estimatedCostInr, 0);
    return {
      categoryId: meta.id,
      label: meta.label,
      subtotalInr,
      items,
    };
  });

  const totalEstimatedCostInr = categories.reduce((sum, cat) => sum + cat.subtotalInr, 0);
  const avgProtein = Number(obj.dailyAvgProteinPerPersonG);
  const avgFiber = Number(obj.dailyAvgFiberPerPersonG);

  return {
    ...fallbackPlan,
    totalEstimatedCostInr,
    budgetDifferenceInr: fallbackPlan.targetBudgetInr - totalEstimatedCostInr,
    dailyAvgProteinPerPersonG:
      Number.isFinite(avgProtein) && avgProtein >= 15 && avgProtein <= 180
        ? Math.round(avgProtein)
        : fallbackPlan.dailyAvgProteinPerPersonG,
    dailyAvgFiberPerPersonG:
      Number.isFinite(avgFiber) && avgFiber >= 10 && avgFiber <= 80
        ? Math.round(avgFiber)
        : fallbackPlan.dailyAvgFiberPerPersonG,
    categories,
    optimizationNote:
      String(obj.optimizationNote ?? '').trim().slice(0, 260) || fallbackPlan.optimizationNote,
    isLiveAi: true,
  };
}

export function buildBuyListEntriesFromGroceryPlan(
  plan: SmartGroceryPlanResult,
): Array<{ food: FoodEncyclopediaItem; unitNote: string }> {
  const entries: Array<{ food: FoodEncyclopediaItem; unitNote: string }> = [];
  const seenIds = new Set<string>();
  const EGG_PHOTO =
    'https://images.unsplash.com/photo-1506976785307-8732e854ad03?w=360&h=360&fit=crop&auto=format&q=80';
  const CHICKEN_PHOTO =
    'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=360&h=360&fit=crop&auto=format&q=80';
  const PEANUT_PHOTO =
    'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=360&h=360&fit=crop&auto=format&q=80';

  for (const cat of plan.categories) {
    const catMeta = SMART_GROCERY_CATEGORIES.find((m) => m.id === cat.categoryId);
    for (const item of cat.items) {
      const { food: resolved } = resolveIngredientToBuyListEntry(item.buyQuery || item.name);
      const isEggItem = item.id === 'farm_eggs' || /\begg/i.test(item.name);
      const isChickenItem = item.id === 'chicken_breast' || /\bchicken\b/i.test(item.name);
      const isPeanutMix = item.id === 'peanuts_seeds';

      const finalId =
        isEggItem || isChickenItem || resolved.id.startsWith('kitchen_buy_')
          ? `plan_${item.id}`
          : resolved.id;
      const uniqueKey = `${finalId}__${item.id}`;
      if (seenIds.has(uniqueKey)) continue;
      seenIds.add(uniqueKey);

      entries.push({
        food: {
          ...resolved,
          id: finalId,
          foodName: item.name,
          regionalName: item.hindiName || resolved.regionalName,
          brandName: isEggItem || isChickenItem || isPeanutMix ? null : resolved.brandName,
          isVeg: isEggItem || isChickenItem ? false : resolved.isVeg,
          photoUrl: isEggItem
            ? EGG_PHOTO
            : isChickenItem
              ? CHICKEN_PHOTO
              : isPeanutMix
                ? PEANUT_PHOTO
                : resolved.photoUrl,
          category:
            isEggItem || isChickenItem || resolved.id.startsWith('kitchen_buy_')
              ? (catMeta?.encyclopediaFallbackCategory ?? resolved.category)
              : resolved.category,
        },
        unitNote: `${item.quantityLabel} (~₹${item.estimatedCostInr})`,
      });
    }
  }
  return entries;
}

/* ============================================================================
 * PART 2: SEASONAL FOOD RECOMMENDATIONS (ICMR-NIN + REGIONAL INDIA BASELINES)
 * ============================================================================ */

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SEASONAL_CATALOG: Record<
  IndianSeason,
  {
    headline: string;
    bullets: string[];
    groups: Record<SeasonalGroupId, SeasonalFoodRecommendation[]>;
  }
> = {
  Winter: {
    headline: 'Peak Winter Harvest — Fresh, Sweeter & Budget-Friendly',
    bullets: [
      'Winter greens, roots & citrus grow abundantly in Indian mandis right now, keeping retail prices lower and nutrient density higher.',
      'Warming millets (bajra, makki) and kitchen spices support comfortable digestion and natural warmth in cool weather.',
      'Vitamin C-rich amla, guava and kinnow pair well with iron-rich palak and sarson for steady daily vitality.',
    ],
    groups: {
      vegetables: [
        {
          id: 'w_palak',
          name: 'Spinach & Mustard Greens (Palak / Sarson)',
          hindiName: 'Palak / Sarson Saag',
          groupId: 'vegetables',
          indicativeRateLabel: '₹30–₹45 / kg',
          keyNutrients: 'Iron, Folate, Vitamin K & Fiber',
          whyEatNow: 'Tender winter leaves are naturally sweeter and far cheaper than off-season greens.',
          bestWayToUse: 'Lightly cooked palak dal or sarson saag with a squeeze of lemon.',
          buyQuery: 'Spinach',
        },
        {
          id: 'w_gajar_beet',
          name: 'Red Winter Carrot & Beetroot',
          hindiName: 'Laal Gajar & Chukandar',
          groupId: 'vegetables',
          indicativeRateLabel: '₹35–₹55 / kg',
          keyNutrients: 'Beta-Carotene, Antioxidants & Fiber',
          whyEatNow: 'Juicy desi red carrots appear only in Indian winters and support eye & skin wellness.',
          bestWayToUse: 'Pre-lunch crunchy salad or gajar-matar dry sabzi.',
          buyQuery: 'Beetroot',
        },
        {
          id: 'w_matar_methi',
          name: 'Fresh Green Peas & Fenugreek Leaves',
          hindiName: 'Hari Matar & Methi',
          groupId: 'vegetables',
          indicativeRateLabel: '₹45–₹70 / kg',
          keyNutrients: 'Plant Protein, Soluble Fiber & Vitamin C',
          whyEatNow: 'Peak harvest makes fresh matar and methi aromatic, tender, and digestive-friendly.',
          bestWayToUse: 'Methi thepla, matar poha, or aloo-methi with minimal oil.',
          buyQuery: 'Green Peas',
        },
      ],
      fruits: [
        {
          id: 'w_amla',
          name: 'Indian Gooseberry (Amla)',
          hindiName: 'Amla',
          groupId: 'fruits',
          indicativeRateLabel: '₹60–₹90 / kg',
          keyNutrients: 'Rich Natural Vitamin C & Polyphenols',
          whyEatNow: 'Winter is peak amla season — one fresh amla supports daily antioxidant & iron absorption.',
          bestWayToUse: '1 fresh grated amla in morning chutney or warm water.',
          buyQuery: 'Amla',
        },
        {
          id: 'w_amrud',
          name: 'Fresh Pink / White Guava',
          hindiName: 'Amrud',
          groupId: 'fruits',
          indicativeRateLabel: '₹50–₹80 / kg',
          keyNutrients: 'Dietary Fiber, Vitamin C & Potassium',
          whyEatNow: 'Crisp winter guavas are affordable, low-GI, and great for gut regularity.',
          bestWayToUse: 'Mid-morning fruit snack with a pinch of roasted jeera & kala namak.',
          buyQuery: 'Guava',
        },
        {
          id: 'w_kinnow',
          name: 'Kinnow / Nagpur Orange',
          hindiName: 'Santra / Kinnow',
          groupId: 'fruits',
          indicativeRateLabel: '₹55–₹85 / kg',
          keyNutrients: 'Vitamin C, Citrus Bioflavonoids & Hydration',
          whyEatNow: 'In-season winter citrus is naturally sweet without added sugar.',
          bestWayToUse: 'Whole fruit segments at 11 AM (prefer whole fruit over strained juice).',
          buyQuery: 'Orange',
        },
      ],
      grains_millets: [
        {
          id: 'w_bajra',
          name: 'Pearl Millet (Bajra)',
          hindiName: 'Bajra Atta',
          groupId: 'grains_millets',
          indicativeRateLabel: '₹48–₹65 / kg',
          keyNutrients: 'Iron, Magnesium, Warming Complex Carbs',
          whyEatNow: 'Traditional winter grain that provides slow-release warmth and long satiety.',
          bestWayToUse: 'Hot bajra roti with ½ tsp desi ghee and green saag or dal.',
          buyQuery: 'Bajra Roti',
        },
        {
          id: 'w_ragi',
          name: 'Finger Millet (Ragi / Nachni)',
          hindiName: 'Ragi Atta',
          groupId: 'grains_millets',
          indicativeRateLabel: '₹65–₹85 / kg',
          keyNutrients: 'High Plant Calcium & Dietary Fiber',
          whyEatNow: 'Supports bone strength and steady energy during cooler days.',
          bestWayToUse: 'Ragi vegetable chilla or warm ragi malt with cardamom.',
          buyQuery: 'Ragi',
        },
      ],
      spices: [
        {
          id: 'w_ginger_turmeric',
          name: 'Fresh Ginger & Raw Haldi (Turmeric)',
          hindiName: 'Adrak & Kacchi Haldi',
          groupId: 'spices',
          indicativeRateLabel: '₹80–₹130 / kg',
          keyNutrients: 'Warming Gingerols & Curcuminoids',
          whyEatNow: 'Fresh winter root haldi and ginger gently warm meals and support comfortable digestion.',
          bestWayToUse: 'Grate into dal tadka, vegetable soup, or warm haldi milk with a pinch of black pepper.',
          buyQuery: 'Turmeric',
        },
        {
          id: 'w_til_ajwain',
          name: 'White Sesame Seeds & Carom Seeds',
          hindiName: 'Safed Til & Ajwain',
          groupId: 'spices',
          indicativeRateLabel: '₹22–₹35 / 100g',
          keyNutrients: 'Calcium, Healthy Fats & Digestive Oils',
          whyEatNow: 'Winter til boosts calcium naturally while ajwain keeps heavy winter rotis light on the stomach.',
          bestWayToUse: 'Sprinkle roasted til on sabzi/chutney and add a pinch of ajwain to paratha dough.',
          buyQuery: 'Sesame Seeds',
        },
      ],
    },
  },
  Summer: {
    headline: 'Peak Summer Cooling Foods — Hydrating & Light on Digestion',
    bullets: [
      'Summer gourds and melons contain 90%+ natural water and electrolytes to keep you refreshed in Indian heat.',
      'Cooling grains like jowar and sattu digest easily without making lunch feel heavy.',
      'Fennel, mint, and coriander help calm afternoon warmth naturally.',
    ],
    groups: {
      vegetables: [
        {
          id: 's_lauki',
          name: 'Bottle Gourd & Ridge Gourd',
          hindiName: 'Lauki & Tori',
          groupId: 'vegetables',
          indicativeRateLabel: '₹30–₹50 / kg',
          keyNutrients: 'Hydration, Potassium & Gentle Fiber',
          whyEatNow: 'Abundant in summer and naturally cooling for everyday lunch and light dinner.',
          bestWayToUse: 'Lauki chana dal or lightly spiced tori sabzi with phulka.',
          buyQuery: 'Bottle Gourd',
        },
        {
          id: 's_kheera',
          name: 'Desi Cucumber & Fresh Mint',
          hindiName: 'Kheera & Pudina',
          groupId: 'vegetables',
          indicativeRateLabel: '₹35–₹55 / kg',
          keyNutrients: '95% Water, Silica & Electrolytes',
          whyEatNow: 'Crisp summer hydration that keeps lunch meals light and refreshing.',
          bestWayToUse: 'Pre-lunch cucumber salad or mint-jeera buttermilk (chaas).',
          buyQuery: 'Cucumber',
        },
        {
          id: 's_bhindi',
          name: 'Tender Okra (Bhindi)',
          hindiName: 'Bhindi',
          groupId: 'vegetables',
          indicativeRateLabel: '₹45–₹70 / kg',
          keyNutrients: 'Prebiotic Soluble Fiber & Folate',
          whyEatNow: 'Summer peak crop — tender pods cook quickly with minimal oil.',
          bestWayToUse: 'Dry jeera-ajwain bhindi with jowar or wheat roti.',
          buyQuery: 'Ladyfinger',
        },
      ],
      fruits: [
        {
          id: 's_watermelon',
          name: 'Watermelon & Muskmelon',
          hindiName: 'Tarbooz & Kharbooja',
          groupId: 'fruits',
          indicativeRateLabel: '₹25–₹45 / kg',
          keyNutrients: 'Electrolytes, Lycopene & Hydration',
          whyEatNow: 'Most affordable summer hydration fruit rich in natural water and potassium.',
          bestWayToUse: 'Mid-morning 11 AM bowl (avoid pairing right after heavy meals).',
          buyQuery: 'Watermelon',
        },
        {
          id: 's_papaya',
          name: 'Ripe Papaya',
          hindiName: 'Papita',
          groupId: 'fruits',
          indicativeRateLabel: '₹40–₹65 / kg',
          keyNutrients: 'Papain Enzyme, Vitamin A & Fiber',
          whyEatNow: 'Light on the stomach and naturally sweet for morning digestion.',
          bestWayToUse: '1 bowl ripe papaya at breakfast or mid-morning.',
          buyQuery: 'Papaya',
        },
      ],
      grains_millets: [
        {
          id: 's_jowar',
          name: 'Sorghum Millet (Jowar) & Chana Sattu',
          hindiName: 'Jowar Atta & Sattu',
          groupId: 'grains_millets',
          indicativeRateLabel: '₹55–₹95 / kg',
          keyNutrients: 'Cooling Fiber, Plant Protein & Iron',
          whyEatNow: 'Traditional summer cooler across Central & North India for sustained energy.',
          bestWayToUse: 'Jowar roti at lunch or chilled nimbu-jeera sattu drink at 11 AM.',
          buyQuery: 'Jowar Roti',
        },
      ],
      spices: [
        {
          id: 's_saunf_dhaniya',
          name: 'Fennel Seeds, Coriander & Roasted Jeera',
          hindiName: 'Saunf, Dhaniya & Bhuna Jeera',
          groupId: 'spices',
          indicativeRateLabel: '₹25–₹40 / 100g',
          keyNutrients: 'Cooling Aromatic Oils & Digestion Support',
          whyEatNow: 'Naturally cooling spices ideal for summer chaas, salads, and light sabzis.',
          bestWayToUse: 'Stir roasted jeera into dahi chaas or chew ½ tsp saunf after meals.',
          buyQuery: 'Coriander',
        },
      ],
    },
  },
  Monsoon: {
    headline: 'Monsoon Gut-Friendly Picks — Clean, Warm & Digestible',
    bullets: [
      'Humid weather favors freshly cooked, warm seasonal gourds, ginger, and moong dal over raw street salads.',
      'In-season jamun, pomegranate, and pears provide antioxidants while staying gentle on digestion.',
      'Warming spices like haldi, jeera, and black pepper keep everyday home meals crisp and light.',
    ],
    groups: {
      vegetables: [
        {
          id: 'm_karela_lauki',
          name: 'Bitter Gourd, Lauki & Tinda',
          hindiName: 'Karela, Lauki & Tinda',
          groupId: 'vegetables',
          indicativeRateLabel: '₹40–₹65 / kg',
          keyNutrients: 'Phytonutrients, Fiber & Light Hydration',
          whyEatNow: 'Above-ground monsoon gourds stay cleaner and easier to digest than damp leafy greens.',
          bestWayToUse: 'Lightly sautéed stuffed tinda or warm lauki-moong dal.',
          buyQuery: 'Bottle Gourd',
        },
        {
          id: 'm_corn_bhindi',
          name: 'Sweet Corn & Fresh Bhindi',
          hindiName: 'Bhutta & Bhindi',
          groupId: 'vegetables',
          indicativeRateLabel: '₹45–₹75 / kg',
          keyNutrients: 'Complex Carbs, Lutein & Fiber',
          whyEatNow: 'Fresh monsoon bhutta is abundant, affordable, and a great wholesome evening snack.',
          bestWayToUse: 'Roasted bhutta with lemon and black salt instead of fried pakoras.',
          buyQuery: 'Sweet Corn',
        },
      ],
      fruits: [
        {
          id: 'm_anar',
          name: 'Pomegranate & Crisp Pear',
          hindiName: 'Anar & Nashpati',
          groupId: 'fruits',
          indicativeRateLabel: '₹110–₹160 / kg',
          keyNutrients: 'Polyphenols, Fiber & Vitamin C',
          whyEatNow: 'Thick-skinned fruits stay hygienic in monsoon and offer crisp natural fiber.',
          bestWayToUse: 'Fresh arils over poha or mid-morning fruit bowl.',
          buyQuery: 'Pomegranate',
        },
        {
          id: 'm_apple',
          name: 'Fresh Himachal / Kashmiri Apple',
          hindiName: 'Seb',
          groupId: 'fruits',
          indicativeRateLabel: '₹110–₹155 / kg',
          keyNutrients: 'Pectin Prebiotic Fiber & Antioxidants',
          whyEatNow: 'Early harvest Indian apples are crisp, sweet, and easy to carry anywhere.',
          bestWayToUse: 'Wash well and enjoy whole with peel at 11 AM or 5 PM.',
          buyQuery: 'Apple',
        },
      ],
      grains_millets: [
        {
          id: 'm_moong_khichdi',
          name: 'Split Moong, Daliya & Brown Rice',
          hindiName: 'Moong Dal & Gehun Daliya',
          groupId: 'grains_millets',
          indicativeRateLabel: '₹65–₹135 / kg',
          keyNutrients: 'Easy-to-Digest Protein & Warm Fiber',
          whyEatNow: 'Warm one-pot dals and daliya are gentle on monsoon digestion.',
          bestWayToUse: 'Vegetable daliya upma or moong-rice khichdi with ½ tsp ghee.',
          buyQuery: 'Moong Dal',
        },
      ],
      spices: [
        {
          id: 'm_pepper_hing',
          name: 'Black Pepper, Ginger, Haldi & Hing',
          hindiName: 'Kali Mirch, Adrak & Hing',
          groupId: 'spices',
          indicativeRateLabel: '₹35–₹65 / 100g',
          keyNutrients: 'Warming Digestives & Antioxidants',
          whyEatNow: 'Traditional monsoon tadka spices keep dals and sabzis light and aromatic.',
          bestWayToUse: 'Add a pinch of hing & grated ginger to dal and soups.',
          buyQuery: 'Turmeric',
        },
      ],
    },
  },
  Autumn: {
    headline: 'Post-Monsoon Festive Harvest — Fresh Greens & Orchard Fruits',
    bullets: [
      'Transitioning weather brings crisp apples, guavas, pomegranates, and early winter vegetables at great value.',
      'Balanced grains like wheat, oats, and jowar keep energy steady through festive weeks.',
      'Gentle spices like cardamom, cinnamon, and jeera add natural aroma without heavy sugar.',
    ],
    groups: {
      vegetables: [
        {
          id: 'a_palak_beans',
          name: 'Fresh Spinach, French Beans & Pumpkin',
          hindiName: 'Palak, Beans & Kaddu',
          groupId: 'vegetables',
          indicativeRateLabel: '₹35–₹60 / kg',
          keyNutrients: 'Vitamin A, Iron & Fiber',
          whyEatNow: 'Post-monsoon soil produces vibrant, crisp vegetables at fair mandi prices.',
          bestWayToUse: 'Khatta-meetha kaddu or stir-fried beans with dal-roti.',
          buyQuery: 'Spinach',
        },
        {
          id: 'a_beet_tomato',
          name: 'Beetroot, Radish & Local Tomatoes',
          hindiName: 'Chukandar, Mooli & Tamatar',
          groupId: 'vegetables',
          indicativeRateLabel: '₹35–₹55 / kg',
          keyNutrients: 'Natural Nitrates, Vitamin C & Fiber',
          whyEatNow: 'Tender autumn roots add crunch and iron support to daily lunch.',
          bestWayToUse: 'Grated beetroot-carrot raita or fresh lunch salad.',
          buyQuery: 'Beetroot',
        },
      ],
      fruits: [
        {
          id: 'a_apple_guava',
          name: 'Fresh Apple, Guava & Pomegranate',
          hindiName: 'Seb, Amrud & Anar',
          groupId: 'fruits',
          indicativeRateLabel: '₹70–₹145 / kg',
          keyNutrients: 'Soluble Fiber, Vitamin C & Antioxidants',
          whyEatNow: 'Peak orchard arrivals bring crisp sweetness at the best value of the year.',
          bestWayToUse: '1 whole fruit mid-morning and post-walk.',
          buyQuery: 'Guava',
        },
      ],
      grains_millets: [
        {
          id: 'a_oats_jowar',
          name: 'Whole Wheat, Oats & Jowar Mix',
          hindiName: 'Gehun, Oats & Jowar',
          groupId: 'grains_millets',
          indicativeRateLabel: '₹48–₹90 / kg',
          keyNutrients: 'Beta-Glucan Fiber & Steady Carbs',
          whyEatNow: 'Balanced everyday grains keep blood sugar steady and digestion comfortable.',
          bestWayToUse: 'Multigrain roti for lunch and warm vegetable oats for breakfast.',
          buyQuery: 'Oats',
        },
      ],
      spices: [
        {
          id: 'a_elaichi_jeera',
          name: 'Green Cardamom, Cinnamon & Cumin',
          hindiName: 'Elaichi, Dalchini & Jeera',
          groupId: 'spices',
          indicativeRateLabel: '₹30–₹55 / 50g',
          keyNutrients: 'Aromatic Polyphenols & Digestion Support',
          whyEatNow: 'Adds natural sweetness to oats, chai, and milk so you need far less sugar.',
          bestWayToUse: 'Brew crushed elaichi in chai or sprinkle cinnamon on oats.',
          buyQuery: 'Turmeric',
        },
      ],
    },
  },
};

export function getBaselineSeasonalRecommendations(
  city: IndianCityOption,
  date: Date = new Date(),
): SeasonalFoodGuideResult {
  const season = getCurrentIndianSeason(date);
  const monthLabel = MONTH_NAMES[date.getMonth()] ?? 'December';
  const regionLabel = getIndianRegionLabel(city);
  const base = SEASONAL_CATALOG[season];

  return {
    season,
    monthLabel,
    cityLabel: city.label,
    regionLabel,
    whySeasonalHeadline: base.headline,
    whySeasonalBullets: base.bullets,
    groups: {
      vegetables: [...base.groups.vegetables],
      fruits: [...base.groups.fruits],
      grains_millets: [...base.groups.grains_millets],
      spices: [...base.groups.spices],
    },
    isLiveAi: false,
  };
}

export function normalizeLiveSeasonalResponse(
  raw: unknown,
  fallback: SeasonalFoodGuideResult,
): SeasonalFoodGuideResult {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const rawGroups =
    obj.groups && typeof obj.groups === 'object'
      ? (obj.groups as Record<string, unknown>)
      : null;
  if (!rawGroups) return fallback;

  const groupIds: SeasonalGroupId[] = ['vegetables', 'fruits', 'grains_millets', 'spices'];
  const nextGroups: Record<SeasonalGroupId, SeasonalFoodRecommendation[]> = {
    vegetables: [],
    fruits: [],
    grains_millets: [],
    spices: [],
  };

  for (const gid of groupIds) {
    const arr = Array.isArray(rawGroups[gid]) ? (rawGroups[gid] as unknown[]) : [];
    const parsed: SeasonalFoodRecommendation[] = [];
    for (let i = 0; i < arr.length && parsed.length < 4; i++) {
      const entry = arr[i];
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const name = String(e.name ?? '').trim();
      if (!name) continue;
      parsed.push({
        id: `live_season_${gid}_${i}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        name: name.slice(0, 70),
        hindiName: String(e.hindiName ?? '').trim().slice(0, 50),
        groupId: gid,
        indicativeRateLabel: String(e.indicativeRateLabel ?? 'Seasonal rate').trim().slice(0, 32),
        keyNutrients: String(e.keyNutrients ?? 'Seasonal vitamins & fiber').trim().slice(0, 75),
        whyEatNow:
          String(e.whyEatNow ?? 'Peak local harvest with crisp taste and fair mandi rates.')
            .trim()
            .slice(0, 140),
        bestWayToUse:
          String(e.bestWayToUse ?? 'Enjoy fresh in everyday home-cooked meals.')
            .trim()
            .slice(0, 120),
        buyQuery: String(e.buyQuery ?? name).trim().slice(0, 60),
      });
    }
    nextGroups[gid] = parsed.length > 0 ? parsed : fallback.groups[gid];
  }

  const bullets = Array.isArray(obj.whySeasonalBullets)
    ? (obj.whySeasonalBullets as unknown[])
        .map((b) => String(b ?? '').trim().slice(0, 160))
        .filter(Boolean)
        .slice(0, 3)
    : [];

  return {
    ...fallback,
    whySeasonalHeadline:
      String(obj.whySeasonalHeadline ?? '').trim().slice(0, 110) || fallback.whySeasonalHeadline,
    whySeasonalBullets: bullets.length >= 2 ? bullets : fallback.whySeasonalBullets,
    groups: nextGroups,
    isLiveAi: true,
  };
}

/* ============================================================================
 * PART 3: SIDE-BY-SIDE NUTRITION & VALUE COMPARISON TOOL (2 OR 3 ITEMS)
 * ============================================================================ */

export const KITCHEN_MEAL_COMPARISON_ENTRIES: ComparisonCatalogEntry[] = [
  {
    id: 'meal_soya_bhurji_roti',
    name: 'Soya Chunks Bhurji + 2 Wheat Roti',
    hindiName: 'Soya Bhurji + 2 Phulka',
    kind: 'meal_combo',
    servingLabel: '1 plate (~60g dry soya + 2 roti)',
    calories: 435,
    protein: 37.5,
    carbs: 54.0,
    fat: 6.5,
    fiber: 13.8,
    sugar: 3.4,
    ironMg: 8.6,
    calciumMg: 165,
    baseCostInr: 24,
    communityPriceKey: 'soya_chunks',
    communityWeightGrams: 60,
    isVeg: true,
    tags: ['High Protein', 'Budget King', 'High Fiber'],
    buyQuery: 'Soya Chunks',
  },
  {
    id: 'meal_paneer_bhurji_roti',
    name: 'Paneer Bhurji + 2 Wheat Roti',
    hindiName: 'Paneer Bhurji + 2 Phulka',
    kind: 'meal_combo',
    servingLabel: '1 plate (100g paneer + 2 roti)',
    calories: 498,
    protein: 24.8,
    carbs: 42.5,
    fat: 24.2,
    fiber: 6.2,
    sugar: 4.1,
    ironMg: 3.1,
    calciumMg: 495,
    baseCostInr: 56,
    communityPriceKey: 'paneer',
    communityWeightGrams: 100,
    isVeg: true,
    tags: ['High Calcium', 'Vegetarian Protein'],
    buyQuery: 'Paneer',
  },
  {
    id: 'meal_moong_chilla_paneer',
    name: 'Moong Dal Chilla + Paneer Stuffing',
    hindiName: 'Moong Dal Chilla + Paneer',
    kind: 'meal_combo',
    servingLabel: '2 medium chillas + 50g paneer',
    calories: 378,
    protein: 24.2,
    carbs: 38.4,
    fat: 12.6,
    fiber: 8.4,
    sugar: 2.8,
    ironMg: 4.2,
    calciumMg: 268,
    baseCostInr: 36,
    communityPriceKey: 'moong_dal',
    communityWeightGrams: 75,
    isVeg: true,
    tags: ['Balanced Breakfast', 'Light Digestion'],
    buyQuery: 'Moong Dal',
  },
  {
    id: 'meal_peanut_sprouts_poha',
    name: 'Indori Poha + Roasted Peanuts & Sprouts',
    hindiName: 'Sprouts Moongfali Poha',
    kind: 'meal_combo',
    servingLabel: '1 bowl (75g dry poha + 25g peanuts)',
    calories: 365,
    protein: 13.8,
    carbs: 54.0,
    fat: 10.2,
    fiber: 5.8,
    sugar: 3.2,
    ironMg: 4.9,
    calciumMg: 54,
    baseCostInr: 22,
    communityPriceKey: 'peanuts',
    communityWeightGrams: 30,
    isVeg: true,
    tags: ['Quick Energy', 'Budget Breakfast'],
    buyQuery: 'Poha',
  },
  {
    id: 'meal_oats_milk_banana',
    name: 'Rolled Oats + Toned Milk & Banana Bowl',
    hindiName: 'Oats Doodh & Kela',
    kind: 'meal_combo',
    servingLabel: '1 bowl (50g oats + 250ml milk + 1 banana)',
    calories: 392,
    protein: 15.8,
    carbs: 63.5,
    fat: 7.4,
    fiber: 7.9,
    sugar: 16.5,
    ironMg: 2.8,
    calciumMg: 318,
    baseCostInr: 34,
    communityPriceKey: 'toned_milk',
    communityWeightGrams: 250,
    isVeg: true,
    tags: ['Sustained Energy', 'Heart Fiber'],
    buyQuery: 'Oats',
  },
  {
    id: 'meal_egg_bhurji_roti',
    name: '3-Egg Bhurji + 2 Wheat Roti',
    hindiName: 'Anda Bhurji + 2 Phulka',
    kind: 'meal_combo',
    servingLabel: '1 plate (3 eggs + 2 roti)',
    calories: 448,
    protein: 25.4,
    carbs: 39.2,
    fat: 19.6,
    fiber: 5.9,
    sugar: 2.5,
    ironMg: 4.8,
    calciumMg: 98,
    baseCostInr: 34,
    communityPriceKey: 'eggs',
    communityWeightGrams: 150,
    isVeg: false,
    tags: ['Complete Protein', 'Post-Workout'],
    buyQuery: 'Boiled Eggs',
  },
  {
    id: 'meal_bajra_roti_pair',
    name: 'Bajra Roti (2 Medium Rotis)',
    hindiName: 'Bajra ki Roti (2 pcs)',
    kind: 'meal_combo',
    servingLabel: '2 rotis (~80g bajra flour)',
    calories: 278,
    protein: 8.8,
    carbs: 52.4,
    fat: 4.0,
    fiber: 9.1,
    sugar: 1.0,
    ironMg: 6.4,
    calciumMg: 36,
    baseCostInr: 12,
    isVeg: true,
    tags: ['High Fiber & Iron', 'Winter Millet'],
    buyQuery: 'Bajra Roti',
  },
  {
    id: 'meal_wheat_roti_pair',
    name: 'Whole Wheat Roti (2 Medium Phulkas)',
    hindiName: 'Gehun Phulka (2 pcs)',
    kind: 'meal_combo',
    servingLabel: '2 rotis (~70g wheat atta)',
    calories: 238,
    protein: 7.8,
    carbs: 48.2,
    fat: 1.2,
    fiber: 7.7,
    sugar: 0.8,
    ironMg: 3.4,
    calciumMg: 29,
    baseCostInr: 8,
    isVeg: true,
    tags: ['Balanced Staple', 'Low Fat'],
    buyQuery: 'Whole Wheat Roti',
  },
  {
    id: 'meal_steamed_rice_bowl',
    name: 'Steamed White Rice (1 Medium Bowl)',
    hindiName: 'Ubla Safed Chawal (1 Katori)',
    kind: 'meal_combo',
    servingLabel: '1 cooked bowl (~180g cooked)',
    calories: 234,
    protein: 4.6,
    carbs: 51.0,
    fat: 0.5,
    fiber: 0.8,
    sugar: 0.2,
    ironMg: 0.6,
    calciumMg: 16,
    baseCostInr: 9,
    isVeg: true,
    tags: ['Easy Digestion', 'Quick Carbs'],
    buyQuery: 'Steamed Rice',
  },
];

export const COMPARISON_PRESETS: ComparisonPreset[] = [
  {
    id: 'preset_soya_vs_paneer',
    label: 'Soya Bhurji + Roti vs Paneer Bhurji + Roti',
    entryIds: ['meal_soya_bhurji_roti', 'meal_paneer_bhurji_roti'],
  },
  {
    id: 'preset_bajra_wheat_rice',
    label: 'Bajra Roti vs Wheat Roti vs Steamed Rice',
    entryIds: ['meal_bajra_roti_pair', 'meal_wheat_roti_pair', 'meal_steamed_rice_bowl'],
  },
  {
    id: 'preset_breakfast_trio',
    label: 'Moong Chilla vs Peanut Poha vs Oats Milk Bowl',
    entryIds: ['meal_moong_chilla_paneer', 'meal_peanut_sprouts_poha', 'meal_oats_milk_banana'],
  },
  {
    id: 'preset_protein_trio',
    label: 'Soya Bhurji vs Paneer Bhurji vs Egg Bhurji',
    entryIds: ['meal_soya_bhurji_roti', 'meal_paneer_bhurji_roti', 'meal_egg_bhurji_roti'],
  },
];

function estimateEncyclopediaItemBaseCostInr(item: FoodEncyclopediaItem): number {
  const lower = item.foodName.toLowerCase();
  if (lower.includes('almond') || lower.includes('walnut') || lower.includes('pistachio') || lower.includes('cashew')) {
    return 95; // per 100g
  }
  if (lower.includes('paneer')) return 42;
  if (lower.includes('soya chunk')) return 16;
  if (lower.includes('chicken')) return 32;
  if (lower.includes('egg')) return 15;
  if (lower.includes('milk') || lower.includes('curd') || lower.includes('dahi')) return 8;
  if (lower.includes('dal') || lower.includes('chana') || lower.includes('rajma')) return 14;
  if (lower.includes('blueberry') || lower.includes('avocado') || lower.includes('kiwi')) return 72;
  if (item.category === 'Fruits (Phal)') return 14;
  if (item.category === 'Vegetables (Sabzi)') return 7;
  if (item.category === 'Grains & Roti') return 9;
  if (item.category === 'Dal & Pulses') return 14;
  if (item.category === 'Dairy') return 26;
  if (item.category === 'Dry Fruits & Seeds') return 68;
  return 18;
}

export function buildUnifiedComparisonCatalog(): ComparisonCatalogEntry[] {
  const encyclopediaEntries: ComparisonCatalogEntry[] = FOOD_ENCYCLOPEDIA_ITEMS.map((item) => {
    const tags: string[] = [item.category];
    if (item.region !== 'All India') tags.push(item.region);
    return {
      id: `enc_${item.id}`,
      name: item.foodName,
      hindiName: item.regionalName,
      kind: 'encyclopedia',
      servingLabel: 'Per 100g (ICMR-NIN)',
      calories: Math.round(item.calories),
      protein: Number(item.protein.toFixed(1)),
      carbs: Number(item.carbs.toFixed(1)),
      fat: Number(item.totalFat.toFixed(1)),
      fiber: Number(item.fiber.toFixed(1)),
      sugar: Number(item.totalSugar.toFixed(1)),
      ironMg: Number(item.iron.toFixed(1)),
      calciumMg: Math.round(item.calcium),
      baseCostInr: estimateEncyclopediaItemBaseCostInr(item),
      isVeg: item.isVeg,
      tags,
      buyQuery: item.foodName,
    };
  });

  return [...KITCHEN_MEAL_COMPARISON_ENTRIES, ...encyclopediaEntries];
}

export function searchComparisonCatalog(
  catalog: ComparisonCatalogEntry[],
  query: string,
  limit = 18,
): ComparisonCatalogEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return catalog.slice(0, limit);
  const scored: Array<{ entry: ComparisonCatalogEntry; score: number }> = [];
  for (const entry of catalog) {
    const hay = `${entry.name} ${entry.hindiName} ${entry.tags.join(' ')}`.toLowerCase();
    if (hay.startsWith(q)) {
      scored.push({ entry, score: 100 });
    } else if (hay.includes(q)) {
      scored.push({ entry, score: 70 });
    } else {
      const tokens = q.split(/\s+/).filter(Boolean);
      const matched = tokens.filter((t) => hay.includes(t)).length;
      if (matched > 0) {
        scored.push({ entry, score: Math.round((matched / tokens.length) * 55) });
      }
    }
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.entry);
}

function assignBestBodyGoalMatch(entry: EvaluatedComparisonEntry): string {
  if (entry.protein >= 20 && entry.proteinPer10Inr >= 6.5) {
    return 'Best for Lean Protein & Budget';
  }
  if (entry.calciumMg >= 250 && entry.protein >= 12) {
    return 'Best for Bone Calcium & Satiety';
  }
  if (entry.fiber >= 7.5 && entry.ironMg >= 4) {
    return 'Best for Gut Fiber & Iron';
  }
  if (entry.fiber >= 6) {
    return 'Best for Sustained Energy & Fiber';
  }
  if (entry.protein >= 18) {
    return 'Best for Muscle Recovery';
  }
  if (entry.calories <= 160 && entry.sugar <= 8) {
    return 'Best for Light Calorie Balance';
  }
  if (entry.carbs >= 40 && entry.fat <= 5) {
    return 'Best for Easy Digestible Energy';
  }
  return 'Balanced Everyday Nutrition';
}

export function computeComparisonSummary(params: {
  entries: ComparisonCatalogEntry[];
  city: IndianCityOption;
  communityPrices?: Record<string, CityGroceryPriceOverride>;
}): ComparisonSummary {
  const selected = params.entries.slice(0, 3);
  const multiplier = getCityRetailMultiplier(params.city);
  const communityPrices = params.communityPrices ?? {};

  const evaluated: EvaluatedComparisonEntry[] = selected.map((entry) => {
    let estimatedCostInr = Math.max(4, Math.round(entry.baseCostInr * multiplier));
    if (
      entry.communityPriceKey &&
      entry.communityWeightGrams &&
      communityPrices[entry.communityPriceKey]
    ) {
      const override = communityPrices[entry.communityPriceKey];
      if (Number.isFinite(override.pricePer100Inr) && override.pricePer100Inr > 0) {
        const mainCost = (entry.communityWeightGrams / 100) * override.pricePer100Inr;
        const baseAccompaniment = entry.kind === 'meal_combo' ? 12 : 0;
        estimatedCostInr = Math.max(6, Math.round(mainCost + baseAccompaniment));
      }
    }

    const proteinPer10Inr = Number(((entry.protein / Math.max(1, estimatedCostInr)) * 10).toFixed(1));
    const provisional: EvaluatedComparisonEntry = {
      ...entry,
      estimatedCostInr,
      proteinPer10Inr,
      bestBodyGoalMatch: '',
    };
    provisional.bestBodyGoalMatch = assignBestBodyGoalMatch(provisional);
    return provisional;
  });

  if (evaluated.length === 0) {
    return {
      entries: [],
      highestProteinId: '',
      highestFiberId: '',
      lowestCaloriesId: '',
      lowestSugarId: '',
      lowestCostId: '',
      highestIronId: '',
      highestCalciumId: '',
      wellnessNote: 'Select 2 or 3 foods or Indian meal combos to compare their nutrition and local value.',
    };
  }

  const pickMax = (fn: (e: EvaluatedComparisonEntry) => number) =>
    evaluated.reduce((best, cur) => (fn(cur) > fn(best) ? cur : best), evaluated[0]).id;
  const pickMin = (fn: (e: EvaluatedComparisonEntry) => number) =>
    evaluated.reduce((best, cur) => (fn(cur) < fn(best) ? cur : best), evaluated[0]).id;

  const highestProteinId = pickMax((e) => e.protein);
  const highestFiberId = pickMax((e) => e.fiber);
  const lowestCaloriesId = pickMin((e) => e.calories);
  const lowestSugarId = pickMin((e) => e.sugar);
  const lowestCostId = pickMin((e) => e.estimatedCostInr);
  const highestIronId = pickMax((e) => e.ironMg);
  const highestCalciumId = pickMax((e) => e.calciumMg);

  const proteinLeader = evaluated.find((e) => e.id === highestProteinId)!;
  const fiberLeader = evaluated.find((e) => e.id === highestFiberId)!;
  const budgetLeader = evaluated.find((e) => e.id === lowestCostId)!;

  const wellnessNote =
    proteinLeader.id === budgetLeader.id
      ? `${proteinLeader.name} leads on both protein (${proteinLeader.protein}g) and everyday affordability (~₹${budgetLeader.estimatedCostInr} in ${params.city.city}), while ${fiberLeader.name} tops dietary fiber (${fiberLeader.fiber}g). Rotate foods across the week for balanced nutrition.`
      : `${proteinLeader.name} delivers the highest protein (${proteinLeader.protein}g), ${fiberLeader.name} leads in fiber (${fiberLeader.fiber}g), and ${budgetLeader.name} is the most budget-friendly (~₹${budgetLeader.estimatedCostInr} in ${params.city.city}). Choose based on your meal goal and digestion comfort.`;

  return {
    entries: evaluated,
    highestProteinId,
    highestFiberId,
    lowestCaloriesId,
    lowestSugarId,
    lowestCostId,
    highestIronId,
    highestCalciumId,
    wellnessNote,
  };
}
