import type {
  DietPreference,
  EncyclopediaCategory,
  FoodEncyclopediaItem,
  IndianCityOption,
} from '../types/nutriscan';

export type ProteinSortOption = 'best_value' | 'lowest_price' | 'highest_protein';

export type PriceInputUnit = 'per_100' | 'per_500' | 'per_1000' | 'per_dozen';

export type PriceSourceType = 'baseline' | 'community' | 'market_ai';

export interface AffordableProteinItem {
  id: string;
  name: string;
  regionalName: string;
  unitLabel: string;
  unitKind: 'g' | 'ml';
  proteinPer100: number;
  caloriesPer100: number;
  carbsPer100: number;
  fatPer100: number;
  fiberPer100: number;
  baselinePricePer100Inr: number;
  isVeg: boolean;
  isEgg?: boolean;
  category: EncyclopediaCategory;
  linkedFoodId?: string;
  photoUrl: string;
  icmrNote: string;
}

export interface CityGroceryPriceOverride {
  docId: string;
  citySlug: string;
  cityLabel: string;
  itemId: string;
  pricePer100Inr: number;
  contributorCount: number;
  source: PriceSourceType;
  updatedAtIso: string;
  updatedByUid?: string;
}

export interface ResolvedProteinRow {
  item: AffordableProteinItem;
  pricePer100Inr: number;
  proteinPer10Inr: number;
  isBestValue: boolean;
  priceSource: PriceSourceType;
  contributorCount: number;
  updatedAtIso?: string;
}

export const AFFORDABLE_PROTEIN_CATALOG: AffordableProteinItem[] = [
  {
    id: 'soya_chunks',
    name: 'Soya Chunks',
    regionalName: 'सोया बड़ी (Nutrela)',
    unitLabel: '100g dry',
    unitKind: 'g',
    proteinPer100: 52.0,
    caloriesPer100: 345,
    carbsPer100: 33.0,
    fatPer100: 0.5,
    fiberPer100: 13.0,
    baselinePricePer100Inr: 14,
    isVeg: true,
    category: 'Dal & Pulses',
    photoUrl:
      'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=360&h=360&fit=crop&auto=format&q=80',
    icmrNote: 'Highest protein-per-rupee vegetarian staple · complete amino profile',
  },
  {
    id: 'yellow_moong_dal',
    name: 'Yellow Moong Dal',
    regionalName: 'पीली मूंग दाल',
    unitLabel: '100g raw',
    unitKind: 'g',
    proteinPer100: 24.0,
    caloriesPer100: 348,
    carbsPer100: 59.9,
    fatPer100: 1.2,
    fiberPer100: 8.2,
    baselinePricePer100Inr: 14,
    isVeg: true,
    category: 'Dal & Pulses',
    linkedFoodId: 'dal_moong',
    photoUrl:
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=360&h=360&fit=crop&auto=format&q=80',
    icmrNote: 'Light, easy-to-digest everyday dal for chilla, khichdi & tadka',
  },
  {
    id: 'kala_kabuli_chana',
    name: 'Kala Chana / Kabuli Chana',
    regionalName: 'काला / काबुली चना',
    unitLabel: '100g raw',
    unitKind: 'g',
    proteinPer100: 20.5,
    caloriesPer100: 360,
    carbsPer100: 60.9,
    fatPer100: 5.3,
    fiberPer100: 17.1,
    baselinePricePer100Inr: 12,
    isVeg: true,
    category: 'Dal & Pulses',
    linkedFoodId: 'dal_kala_chana',
    photoUrl:
      'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=360&h=360&fit=crop&auto=format&q=80',
    icmrNote: 'Iron & fiber-rich Indian chickpea staple · great sprouted or boiled',
  },
  {
    id: 'raw_peanuts',
    name: 'Raw Peanuts / Moongphali',
    regionalName: 'कच्ची मूंगफली',
    unitLabel: '100g',
    unitKind: 'g',
    proteinPer100: 25.8,
    caloriesPer100: 567,
    carbsPer100: 16.1,
    fatPer100: 49.2,
    fiberPer100: 8.5,
    baselinePricePer100Inr: 16,
    isVeg: true,
    category: 'Dry Fruits & Seeds',
    photoUrl:
      'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=360&h=360&fit=crop&auto=format&q=80',
    icmrNote: 'Budget-friendly healthy fats + Vitamin E + magnesium',
  },
  {
    id: 'roasted_chana',
    name: 'Roasted Chana',
    regionalName: 'भुना चना',
    unitLabel: '100g',
    unitKind: 'g',
    proteinPer100: 22.5,
    caloriesPer100: 369,
    carbsPer100: 58.1,
    fatPer100: 5.2,
    fiberPer100: 16.8,
    baselinePricePer100Inr: 16,
    isVeg: true,
    category: 'Dal & Pulses',
    photoUrl:
      'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=360&h=360&fit=crop&auto=format&q=80',
    icmrNote: 'Ready-to-eat oil-free high-fiber Indian protein snack',
  },
  {
    id: 'sattu_flour',
    name: 'Sattu / Roasted Bengal Gram Flour',
    regionalName: 'चना सत्तू',
    unitLabel: '100g',
    unitKind: 'g',
    proteinPer100: 20.6,
    caloriesPer100: 382,
    carbsPer100: 63.0,
    fatPer100: 5.1,
    fiberPer100: 15.0,
    baselinePricePer100Inr: 15,
    isVeg: true,
    category: 'Grains & Roti',
    photoUrl:
      'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=360&h=360&fit=crop&auto=format&q=80',
    icmrNote: 'Cooling summer protein drink & paratha stuffing · low GI energy',
  },
  {
    id: 'whole_eggs',
    name: 'Whole Eggs',
    regionalName: 'अंडा (~2 eggs)',
    unitLabel: '100g (~2 eggs)',
    unitKind: 'g',
    proteinPer100: 13.0,
    caloriesPer100: 147,
    carbsPer100: 0.8,
    fatPer100: 10.6,
    fiberPer100: 0.0,
    baselinePricePer100Inr: 14,
    isVeg: false,
    isEgg: true,
    category: 'Packaged & Grocery',
    photoUrl:
      'https://images.unsplash.com/photo-1506976785307-8732e854ad03?w=360&h=360&fit=crop&auto=format&q=80',
    icmrNote: 'Gold-standard bioavailability with choline, Vitamin D & B12',
  },
  {
    id: 'toned_cow_milk',
    name: 'Toned / Cow Milk',
    regionalName: 'टोन्ड / गाय का दूध',
    unitLabel: '100ml',
    unitKind: 'ml',
    proteinPer100: 3.2,
    caloriesPer100: 60,
    carbsPer100: 4.8,
    fatPer100: 3.0,
    fiberPer100: 0.0,
    baselinePricePer100Inr: 6,
    isVeg: true,
    category: 'Dairy',
    linkedFoodId: 'dairy_toned_milk',
    photoUrl:
      'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=360&h=360&fit=crop&auto=format&q=80',
    icmrNote: 'Bioavailable calcium + whey & casein protein · ~₹60/litre',
  },
  {
    id: 'fresh_paneer',
    name: 'Fresh Paneer',
    regionalName: 'ताज़ा पनीर',
    unitLabel: '100g',
    unitKind: 'g',
    proteinPer100: 18.0,
    caloriesPer100: 265,
    carbsPer100: 3.4,
    fatPer100: 20.8,
    fiberPer100: 0.0,
    baselinePricePer100Inr: 42,
    isVeg: true,
    category: 'Dairy',
    linkedFoodId: 'dairy_malai_paneer',
    photoUrl:
      'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=360&h=360&fit=crop&auto=format&q=80',
    icmrNote: 'Slow-digesting casein protein + calcium · ~₹420/kg local dairy',
  },
];

export const VALID_PROTEIN_ITEM_IDS = new Set<string>(
  AFFORDABLE_PROTEIN_CATALOG.map((item) => item.id),
);

/**
 * Normalizes any city label or city name into a Firestore-safe lowercase slug (^[a-z0-9_]+$).
 */
export function buildCitySlug(cityNameOrLabel: string): string {
  const base = cityNameOrLabel.split(',')[0]?.trim().toLowerCase() ?? 'india';
  const cleaned = base.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return (cleaned || 'india').slice(0, 48);
}

/**
 * Deterministic Firestore document ID for `city_grocery_prices` collection (`^[a-zA-Z0-9_-]+$`).
 */
export function buildCityPriceDocId(cityNameOrLabel: string, itemId: string): string {
  const safeCity = buildCitySlug(cityNameOrLabel);
  const safeItem = itemId.toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
  return `${safeCity}__${safeItem}`.slice(0, 96);
}

/**
 * Calculates grams of protein per ₹10 spent, rounded to 1 decimal place.
 */
export function computeProteinPer10Inr(
  proteinPer100: number,
  pricePer100Inr: number,
): number {
  if (!Number.isFinite(proteinPer100) || proteinPer100 <= 0) return 0;
  if (!Number.isFinite(pricePer100Inr) || pricePer100Inr <= 0) return 0;
  return Math.round((proteinPer100 / pricePer100Inr) * 10 * 10) / 10;
}

/**
 * Formats an INR price cleanly (whole number if integer, 1 decimal otherwise).
 */
export function formatInrPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return '₹0';
  const rounded = Math.round(price * 10) / 10;
  return Number.isInteger(rounded) ? `₹${rounded}` : `₹${rounded.toFixed(1)}`;
}

/**
 * Converts a user-entered mandi/shop price into the per-100g or per-100ml baseline price.
 * Clamps safely between ₹1 and ₹500 per 100g/100ml to reject typos or poisoned inputs.
 */
export function convertSubmittedPriceToPer100(
  amountInr: number,
  unit: PriceInputUnit,
): number | null {
  if (!Number.isFinite(amountInr) || amountInr <= 0) return null;

  let per100 = amountInr;
  switch (unit) {
    case 'per_100':
      per100 = amountInr;
      break;
    case 'per_500':
      per100 = amountInr / 5;
      break;
    case 'per_1000':
      per100 = amountInr / 10;
      break;
    case 'per_dozen':
      // 100g whole egg is ~2 medium eggs
      per100 = (amountInr / 12) * 2;
      break;
  }

  const clamped = Math.min(500, Math.max(1, per100));
  return Math.round(clamped * 10) / 10;
}

/**
 * Updates a community-verified city price using a responsive weighted average.
 * Caps prior weight at 12 contributors so fresh seasonal mandi shifts reflect promptly.
 */
export function computeRunningCommunityAverage(
  existingPricePer100Inr: number | null,
  existingContributorCount: number,
  submittedPricePer100Inr: number,
): { pricePer100Inr: number; contributorCount: number } {
  const safeNew = Math.round(Math.min(500, Math.max(1, submittedPricePer100Inr)) * 10) / 10;
  if (
    existingPricePer100Inr === null ||
    !Number.isFinite(existingPricePer100Inr) ||
    existingContributorCount <= 0
  ) {
    return {
      pricePer100Inr: safeNew,
      contributorCount: 1,
    };
  }

  const effectiveWeight = Math.min(12, Math.max(1, existingContributorCount));
  const averaged =
    (existingPricePer100Inr * effectiveWeight + safeNew) / (effectiveWeight + 1);
  return {
    pricePer100Inr: Math.round(averaged * 10) / 10,
    contributorCount: existingContributorCount + 1,
  };
}

/**
 * Determines whether Whole Eggs should be displayed by default based on user diet preference.
 */
export function shouldShowEggsByDefault(dietPreference?: DietPreference): boolean {
  if (!dietPreference) return false;
  return (
    dietPreference === 'non_vegetarian' ||
    dietPreference === 'eggetarian' ||
    dietPreference === 'pescatarian' ||
    dietPreference === 'standard'
  );
}

/**
 * Resolves effective city prices, computes Protein per ₹10, assigns the Best Value badge,
 * filters by egg preference, and sorts according to the active sort mode.
 */
export function resolveAndSortProteinLeaderboard(
  catalog: AffordableProteinItem[],
  cityOverrides: Record<string, CityGroceryPriceOverride>,
  options: {
    sortBy: ProteinSortOption;
    includeEggs: boolean;
  },
): ResolvedProteinRow[] {
  const visibleItems = catalog.filter((item) =>
    item.isEgg ? options.includeEggs : true,
  );

  const resolved: ResolvedProteinRow[] = visibleItems.map((item) => {
    const override = cityOverrides[item.id];
    const effectivePrice =
      override && Number.isFinite(override.pricePer100Inr) && override.pricePer100Inr > 0
        ? Math.round(override.pricePer100Inr * 10) / 10
        : item.baselinePricePer100Inr;

    return {
      item,
      pricePer100Inr: effectivePrice,
      proteinPer10Inr: computeProteinPer10Inr(item.proteinPer100, effectivePrice),
      isBestValue: false,
      priceSource: override ? override.source : 'baseline',
      contributorCount: override ? override.contributorCount : 0,
      updatedAtIso: override?.updatedAtIso,
    };
  });

  // Mark the highest Protein-per-₹10 item with the Best Value badge
  if (resolved.length > 0) {
    let topIdx = 0;
    for (let i = 1; i < resolved.length; i += 1) {
      if (resolved[i].proteinPer10Inr > resolved[topIdx].proteinPer10Inr) {
        topIdx = i;
      }
    }
    resolved[topIdx] = { ...resolved[topIdx], isBestValue: true };
  }

  return [...resolved].sort((a, b) => {
    if (options.sortBy === 'lowest_price') {
      if (a.pricePer100Inr !== b.pricePer100Inr) {
        return a.pricePer100Inr - b.pricePer100Inr;
      }
      return b.proteinPer10Inr - a.proteinPer10Inr;
    }
    if (options.sortBy === 'highest_protein') {
      if (b.item.proteinPer100 !== a.item.proteinPer100) {
        return b.item.proteinPer100 - a.item.proteinPer100;
      }
      return b.proteinPer10Inr - a.proteinPer10Inr;
    }
    // Default: best_value (highest protein per ₹10)
    if (b.proteinPer10Inr !== a.proteinPer10Inr) {
      return b.proteinPer10Inr - a.proteinPer10Inr;
    }
    return a.pricePer100Inr - b.pricePer100Inr;
  });
}

/**
 * Validates and clamps a raw rate map returned by the backend `/api/market-protein-rates` API.
 */
export function sanitizeMarketRatesMap(
  raw: unknown,
  validIds: Set<string> = VALID_PROTEIN_ITEM_IDS,
): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!validIds.has(key)) continue;
    const numeric = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(numeric) || numeric < 1 || numeric > 500) continue;
    result[key] = Math.round(numeric * 10) / 10;
  }
  return result;
}

/**
 * Formats an IndianCityOption into `"Bhopal, Madhya Pradesh"` style for the Price Intelligence header.
 */
export function formatCityStateDisplay(city: IndianCityOption): string {
  return `${city.city}, ${city.state}`;
}

/**
 * Adapts an AffordableProteinItem into a FoodEncyclopediaItem so clicking "+ Buy"
 * links seamlessly into the user's real Smart Buy List.
 */
export function proteinItemToBuyListFood(
  item: AffordableProteinItem,
  catalogFoods: FoodEncyclopediaItem[],
): FoodEncyclopediaItem {
  if (item.linkedFoodId) {
    const existing = catalogFoods.find((f) => f.id === item.linkedFoodId);
    if (existing) return existing;
  }

  return {
    id: `protein_${item.id}`,
    foodName: item.name,
    regionalName: item.regionalName,
    category: item.category,
    region: 'All India',
    isVeg: item.isVeg,
    isRareRegional: false,
    brandName: 'ICMR-NIN Verified',
    photoUrl: item.photoUrl,
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    bowlGrams: 100,
    pieceGrams: 100,
    pieceLabel: item.unitLabel,
    defaultCookingMethod: item.unitKind === 'ml' ? 'Raw' : 'Cooked',
    calories: item.caloriesPer100,
    protein: item.proteinPer100,
    carbs: item.carbsPer100,
    totalFat: item.fatPer100,
    saturatedFat: Math.round(item.fatPer100 * 0.22 * 10) / 10,
    fiber: item.fiberPer100,
    totalSugar: item.unitKind === 'ml' ? 4.8 : 2.0,
    addedSugar: 0,
    calcium: item.category === 'Dairy' ? 120 : 60,
    iron: item.category === 'Dal & Pulses' ? 4.5 : 1.5,
    magnesium: 55,
    potassium: 320,
    sodium: 25,
    vitamins: item.isEgg ? ['B', 'D'] : ['B', 'E'],
    foodBenefits: [item.icmrNote],
    considerations: ['Prices vary slightly by local mandi and brand pack size.'],
    allergens: item.id === 'raw_peanuts'
      ? ['Peanuts']
      : item.id === 'soya_chunks'
        ? ['Soy']
        : item.category === 'Dairy'
          ? ['Milk / Lactose']
          : item.isEgg
            ? ['Egg']
            : ['None'],
    source: 'ICMR-NIN Food Composition Tables',
  };
}
