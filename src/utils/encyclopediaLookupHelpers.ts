import type {
  BuyListItem,
  CookingMethodOption,
  EncyclopediaCategory,
  EncyclopediaRegion,
  FoodEncyclopediaItem,
  VitaminCode,
} from '../types/nutriscan';
import { isSafeHttpsUrl, sanitizePlainText } from './securityGuards.ts';

const VALID_CATEGORIES: EncyclopediaCategory[] = [
  'Vegetables (Sabzi)',
  'Fruits (Phal)',
  'Dry Fruits & Seeds',
  'Grains & Roti',
  'Dal & Pulses',
  'Dairy',
  'Packaged & Grocery',
  'State Foods',
];

const VALID_REGIONS: EncyclopediaRegion[] = [
  'All India',
  'MP',
  'Punjab',
  'Rajasthan',
  'Gujarat',
  'Maharashtra',
  'South',
  'Bengal',
  'Bihar',
  'UP',
  'Kashmir',
  'Northeast',
];

const VALID_VITAMINS: VitaminCode[] = ['A', 'B', 'C', 'D', 'E', 'K'];
const VALID_COOKING_METHODS: CookingMethodOption[] = [
  'Raw',
  'Boiled',
  'Cooked',
  'With Ghee',
  'Fried',
];

export function mapRawCategory(raw: unknown): EncyclopediaCategory {
  if (typeof raw !== 'string') return 'State Foods';
  const cleaned = raw.trim().toLowerCase();
  const exact = VALID_CATEGORIES.find((c) => c.toLowerCase() === cleaned);
  if (exact) return exact;

  if (cleaned.includes('veg') || cleaned.includes('sabzi') || cleaned.includes('saag')) {
    return 'Vegetables (Sabzi)';
  }
  if (cleaned.includes('dry fruit') || cleaned.includes('nut') || cleaned.includes('seed')) {
    return 'Dry Fruits & Seeds';
  }
  if (cleaned.includes('fruit') || cleaned.includes('phal')) {
    return 'Fruits (Phal)';
  }
  if (
    cleaned.includes('grain') ||
    cleaned.includes('roti') ||
    cleaned.includes('atta') ||
    cleaned.includes('millet') ||
    cleaned.includes('rice')
  ) {
    return 'Grains & Roti';
  }
  if (cleaned.includes('dal') || cleaned.includes('pulse') || cleaned.includes('lentil') || cleaned.includes('bean')) {
    return 'Dal & Pulses';
  }
  if (cleaned.includes('dairy') || cleaned.includes('milk') || cleaned.includes('paneer') || cleaned.includes('curd')) {
    return 'Dairy';
  }
  if (cleaned.includes('packaged') || cleaned.includes('grocery') || cleaned.includes('brand') || cleaned.includes('snack')) {
    return 'Packaged & Grocery';
  }
  return 'State Foods';
}

export function mapRawRegion(raw: unknown): EncyclopediaRegion {
  if (typeof raw !== 'string') return 'All India';
  const cleaned = raw.trim().toLowerCase();
  const exact = VALID_REGIONS.find((r) => r.toLowerCase() === cleaned);
  if (exact) return exact;

  if (cleaned.includes('madhya') || cleaned.includes('mp') || cleaned.includes('indore') || cleaned.includes('gwalior') || cleaned.includes('bhopal')) {
    return 'MP';
  }
  if (cleaned.includes('punjab') || cleaned.includes('amritsar') || cleaned.includes('chandigarh')) {
    return 'Punjab';
  }
  if (cleaned.includes('rajasthan') || cleaned.includes('jaipur') || cleaned.includes('marwar')) {
    return 'Rajasthan';
  }
  if (cleaned.includes('gujarat') || cleaned.includes('ahmedabad') || cleaned.includes('kathiawad')) {
    return 'Gujarat';
  }
  if (cleaned.includes('maharashtra') || cleaned.includes('mumbai') || cleaned.includes('pune') || cleaned.includes('konkan')) {
    return 'Maharashtra';
  }
  if (
    cleaned.includes('south') ||
    cleaned.includes('tamil') ||
    cleaned.includes('kerala') ||
    cleaned.includes('karnataka') ||
    cleaned.includes('andhra') ||
    cleaned.includes('telangana') ||
    cleaned.includes('hyderabad')
  ) {
    return 'South';
  }
  if (cleaned.includes('bengal') || cleaned.includes('kolkata') || cleaned.includes('odisha')) {
    return 'Bengal';
  }
  if (cleaned.includes('bihar') || cleaned.includes('jharkhand') || cleaned.includes('patna')) {
    return 'Bihar';
  }
  if (cleaned.includes('uttar') || cleaned.includes('up') || cleaned.includes('lucknow') || cleaned.includes('awadh') || cleaned.includes('delhi')) {
    return 'UP';
  }
  if (cleaned.includes('kashmir') || cleaned.includes('jammu') || cleaned.includes('himachal') || cleaned.includes('ladakh')) {
    return 'Kashmir';
  }
  if (
    cleaned.includes('northeast') ||
    cleaned.includes('assam') ||
    cleaned.includes('sikkim') ||
    cleaned.includes('meghalaya') ||
    cleaned.includes('manipur') ||
    cleaned.includes('nagaland')
  ) {
    return 'Northeast';
  }
  return 'All India';
}

function clampNum(value: unknown, min: number, max: number, decimals = 1): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return min;
  const clamped = Math.max(min, Math.min(max, n));
  const factor = Math.pow(10, decimals);
  return Math.round(clamped * factor) / factor;
}

export function buildEncyclopediaFoodDocId(foodName: string, brandName?: string | null): string {
  const base = `${foodName}_${brandName || 'icmr'}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 72);
  return `live_${base || 'food_item'}`;
}

export function extractJsonObjectFromText(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Strip optional markdown ```json ... ``` wrappers
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fallback: locate outermost JSON object braces
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        const sliced = JSON.parse(candidate.slice(start, end + 1));
        if (sliced && typeof sliced === 'object' && !Array.isArray(sliced)) {
          return sliced as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function normalizeLiveEncyclopediaFoodItem(
  raw: Record<string, unknown>,
  fallbackQuery: string,
): { ok: true; item: FoodEncyclopediaItem } | { ok: false; error: string } {
  if (raw.isEdibleFood === false) {
    return {
      ok: false,
      error:
        'Only edible foods, Indian dishes, vegetables, fruits, dry fruits, and grocery items can be added to the Food Encyclopedia.',
    };
  }

  const rawName = sanitizePlainText(raw.foodName, 90) || sanitizePlainText(fallbackQuery, 90);
  if (!rawName || rawName.length < 2) {
    return {
      ok: false,
      error: 'Could not identify a valid food item for that search query.',
    };
  }

  const regionalName = sanitizePlainText(raw.regionalName, 90) || rawName;
  const category = mapRawCategory(raw.category);
  const region = mapRawRegion(raw.region);
  const isVeg = typeof raw.isVeg === 'boolean' ? raw.isVeg : true;

  const rawBrand = sanitizePlainText(raw.brandName, 60);
  const normalizedBrand =
    !rawBrand ||
    /^icmr/i.test(rawBrand) ||
    /^none$/i.test(rawBrand) ||
    /^generic$/i.test(rawBrand) ||
    /^null$/i.test(rawBrand)
      ? null
      : rawBrand;

  const rawPhoto = typeof raw.photoUrl === 'string' ? raw.photoUrl.trim() : '';
  const photoUrl = isSafeHttpsUrl(rawPhoto) && rawPhoto.length <= 450 ? rawPhoto : '';

  const defaultMethodRaw =
    typeof raw.defaultCookingMethod === 'string' ? raw.defaultCookingMethod.trim() : '';
  const defaultCookingMethod: CookingMethodOption = VALID_COOKING_METHODS.includes(
    defaultMethodRaw as CookingMethodOption,
  )
    ? (defaultMethodRaw as CookingMethodOption)
    : category === 'Fruits (Phal)' || category === 'Dry Fruits & Seeds'
      ? 'Raw'
      : 'Cooked';

  const vitaminsRaw = Array.isArray(raw.vitamins) ? raw.vitamins : [];
  const vitamins: VitaminCode[] = Array.from(
    new Set(
      vitaminsRaw
        .map((v) => String(v ?? '').trim().toUpperCase().replace(/^VITAMIN\s*/i, '').slice(0, 1))
        .filter((v): v is VitaminCode => VALID_VITAMINS.includes(v as VitaminCode)),
    ),
  ).slice(0, 6);

  const normalizeTextList = (val: unknown, fallback: string[], maxItems: number, maxLen: number): string[] => {
    if (!Array.isArray(val)) return fallback;
    const cleaned = val
      .map((entry) => sanitizePlainText(entry, maxLen))
      .filter((entry) => entry.length >= 2)
      .slice(0, maxItems);
    return cleaned.length > 0 ? cleaned : fallback;
  };

  const foodBenefits = normalizeTextList(
    raw.foodBenefits,
    ['Provides balanced daily energy and essential micronutrients as part of a wholesome Indian diet'],
    5,
    180,
  );
  const considerations = normalizeTextList(
    raw.considerations,
    ['Enjoy in balanced portions tailored to your daily calorie and macro targets'],
    5,
    180,
  );
  const allergens = normalizeTextList(raw.allergens, ['None'], 6, 40);

  const searchAliases = Array.from(
    new Set(
      [
        fallbackQuery.trim(),
        regionalName,
        ...(Array.isArray(raw.searchAliases)
          ? raw.searchAliases.map((a) => sanitizePlainText(a, 50))
          : []),
      ].filter((a) => a.length >= 2),
    ),
  ).slice(0, 8);

  const sourceText = sanitizePlainText(raw.source, 90);
  const source =
    sourceText && (/icmr|nin|brand|fssai|label/i.test(sourceText))
      ? sourceText
      : normalizedBrand
        ? 'Verified Brand Nutrition Label'
        : 'ICMR-NIN Food Composition Tables';

  const calories = clampNum(raw.calories, 0, 950, 0);
  const protein = clampNum(raw.protein, 0, 100, 1);
  const carbs = clampNum(raw.carbs, 0, 100, 1);
  const totalFat = clampNum(raw.totalFat, 0, 100, 1);
  const saturatedFat = Math.min(totalFat, clampNum(raw.saturatedFat, 0, 100, 1));
  const fiber = clampNum(raw.fiber, 0, 80, 1);
  const totalSugar = clampNum(raw.totalSugar, 0, 100, 1);
  const addedSugar = Math.min(totalSugar, clampNum(raw.addedSugar, 0, 100, 1));

  const item: FoodEncyclopediaItem = {
    id: buildEncyclopediaFoodDocId(rawName, normalizedBrand),
    foodName: rawName,
    regionalName,
    searchAliases,
    category,
    region,
    isVeg,
    isRareRegional: Boolean(raw.isRareRegional),
    brandName: normalizedBrand,
    photoUrl,
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: clampNum(raw.bowlGrams ?? 150, 30, 400, 0),
    pieceGrams: clampNum(raw.pieceGrams ?? 80, 10, 400, 0),
    pieceLabel: sanitizePlainText(raw.pieceLabel, 40) || '1 serving / piece',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod,
    calories,
    protein,
    carbs,
    totalFat,
    saturatedFat,
    fiber,
    totalSugar,
    addedSugar,
    calcium: clampNum(raw.calcium, 0, 2500, 0),
    iron: clampNum(raw.iron, 0, 100, 1),
    magnesium: clampNum(raw.magnesium, 0, 1500, 0),
    potassium: clampNum(raw.potassium, 0, 5000, 0),
    sodium: clampNum(raw.sodium, 0, 8000, 0),
    vitamins,
    foodBenefits,
    considerations,
    allergens,
    source,
    isLiveFetched: true,
  };

  return { ok: true, item };
}

export function mergeEncyclopediaCatalog(
  baseItems: FoodEncyclopediaItem[],
  cachedItems: FoodEncyclopediaItem[],
): FoodEncyclopediaItem[] {
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const merged: FoodEncyclopediaItem[] = [];

  for (const item of baseItems) {
    seenIds.add(item.id);
    seenNames.add(item.foodName.trim().toLowerCase());
    merged.push(item);
  }

  for (const item of cachedItems) {
    const keyName = item.foodName.trim().toLowerCase();
    if (seenIds.has(item.id) || seenNames.has(keyName)) continue;
    seenIds.add(item.id);
    seenNames.add(keyName);
    merged.push(item);
  }

  return merged;
}

export interface BuyListNutritionTotals {
  totalItems: number;
  allVeg: boolean;
  calories: number;
  protein: number;
  carbs: number;
  totalFat: number;
  totalSugar: number;
}

export function computeBuyListNutritionTotals(
  buyList: BuyListItem[],
  catalog: FoodEncyclopediaItem[],
): BuyListNutritionTotals {
  const lookup = new Map<string, FoodEncyclopediaItem>();
  for (const item of catalog) lookup.set(item.id, item);

  let totalItems = 0;
  let allVeg = true;
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let totalFat = 0;
  let totalSugar = 0;

  for (const entry of buyList) {
    totalItems += entry.quantity;
    if (!entry.isVeg) allVeg = false;
    const food = lookup.get(entry.foodId);
    if (food) {
      const factor = entry.quantity;
      calories += food.calories * factor;
      protein += food.protein * factor;
      carbs += food.carbs * factor;
      totalFat += food.totalFat * factor;
      totalSugar += food.totalSugar * factor;
    }
  }

  return {
    totalItems,
    allVeg,
    calories: Math.round(calories),
    protein: Math.round(protein * 10) / 10,
    carbs: Math.round(carbs * 10) / 10,
    totalFat: Math.round(totalFat * 10) / 10,
    totalSugar: Math.round(totalSugar * 10) / 10,
  };
}
