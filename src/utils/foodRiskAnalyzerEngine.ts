import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData.ts';
import type { BuyListItem, FoodAllergy, FoodEncyclopediaItem } from '../types/nutriscan.ts';
import { sanitizePlainText } from './securityGuards.ts';

export type FoodRiskAllergyId =
  | 'tree_nuts'
  | 'peanuts'
  | 'dairy_lactose'
  | 'gluten_wheat'
  | 'soy'
  | 'sesame'
  | 'eggs_seafood';

export type DietaryCautionId =
  | 'high_sodium'
  | 'added_sugar'
  | 'saturated_fat'
  | 'oxalate_caution'
  | 'jain_no_roots';

export interface AllergyOption {
  id: FoodRiskAllergyId;
  label: string;
  shortLabel: string;
  keywords: string[];
  onboardingMap?: FoodAllergy;
}

export interface DietaryCautionOption {
  id: DietaryCautionId;
  label: string;
  shortLabel: string;
  keywords: string[];
}

export interface UserFoodRiskProfile {
  allergies: FoodRiskAllergyId[];
  customAllergies: string[];
  dietaryCautions: DietaryCautionId[];
  updatedAtIso: string;
}

export interface FoodRiskMatrixItem {
  id: string;
  foodName: string;
  regionalName: string;
  category: string;
  isCoreExample: boolean;
  benefits: string[];
  considerations: string[];
  triggerAllergies: FoodRiskAllergyId[];
  triggerCautions: DietaryCautionId[];
  searchTokens: string;
  portionTip: string;
}

export interface PersonalRiskAlert {
  type: 'allergy' | 'custom_allergy' | 'caution';
  label: string;
  reason: string;
}

export interface LiveFoodRiskAnalysis {
  foodName: string;
  regionalName: string;
  category: string;
  nutritionalBenefits: string[];
  healthConsiderations: string[];
  matchedPersonalAlerts: PersonalRiskAlert[];
  portionAndPrepTip: string;
  saferAlternatives: string[];
  educationalNote: string;
  sources: Array<{ title: string; uri: string }>;
  model?: string;
}

export const FOOD_RISK_EDUCATIONAL_NOTE =
  'Educational food-science guidance only — consult a qualified doctor or allergist for food allergies or medical conditions.';

export const MAX_CUSTOM_ALLERGIES = 8;
export const MAX_CUSTOM_ALLERGY_LENGTH = 40;

export const ALLERGY_OPTIONS: AllergyOption[] = [
  {
    id: 'tree_nuts',
    label: 'Tree Nuts (Almonds/Walnuts/Cashews)',
    shortLabel: 'Tree Nuts',
    keywords: [
      'almond',
      'badam',
      'walnut',
      'akhrot',
      'cashew',
      'kaju',
      'pistachio',
      'pista',
      'hazelnut',
      'pecan',
      'tree nut',
      'dry fruit',
    ],
    onboardingMap: 'tree_nuts',
  },
  {
    id: 'peanuts',
    label: 'Peanuts',
    shortLabel: 'Peanuts',
    keywords: ['peanut', 'moongfali', 'mungfali', 'groundnut', 'chikki', 'peanut butter'],
    onboardingMap: 'peanuts',
  },
  {
    id: 'dairy_lactose',
    label: 'Dairy / Lactose Intolerance',
    shortLabel: 'Dairy / Lactose',
    keywords: [
      'milk',
      'doodh',
      'dahi',
      'curd',
      'paneer',
      'cheese',
      'butter',
      'makkhan',
      'ghee',
      'lassi',
      'chaas',
      'buttermilk',
      'khoya',
      'mawa',
      'cream',
      'dairy',
      'lactose',
      'whey',
    ],
    onboardingMap: 'dairy',
  },
  {
    id: 'gluten_wheat',
    label: 'Gluten / Wheat',
    shortLabel: 'Gluten / Wheat',
    keywords: [
      'wheat',
      'gehu',
      'atta',
      'roti',
      'chapati',
      'paratha',
      'naan',
      'maida',
      'suji',
      'sooji',
      'rava',
      'semolina',
      'dalia',
      'bread',
      'biscuit',
      'noodle',
      'pasta',
      'barley',
      'jau',
      'gluten',
      'samosa',
      'poori',
      'puri',
      'kulcha',
    ],
    onboardingMap: 'gluten',
  },
  {
    id: 'soy',
    label: 'Soy',
    shortLabel: 'Soy',
    keywords: ['soy', 'soya', 'tofu', 'edamame', 'soybean', 'soya chunk', 'soy sauce'],
    onboardingMap: 'soy',
  },
  {
    id: 'sesame',
    label: 'Sesame (Til)',
    shortLabel: 'Sesame (Til)',
    keywords: ['sesame', 'til', 'tahini', 'gajak', 'rewari', 'tilkut'],
  },
  {
    id: 'eggs_seafood',
    label: 'Eggs / Seafood',
    shortLabel: 'Eggs / Seafood',
    keywords: [
      'egg',
      'anda',
      'omelette',
      'bhurji',
      'fish',
      'machli',
      'prawn',
      'shrimp',
      'crab',
      'seafood',
      'rohu',
      'hilsa',
      'pomfret',
      'surmai',
      'tuna',
      'salmon',
    ],
    onboardingMap: 'egg',
  },
];

export const DIETARY_CAUTION_OPTIONS: DietaryCautionOption[] = [
  {
    id: 'high_sodium',
    label: 'High-Sodium Watch (BP/Salt)',
    shortLabel: 'High-Sodium Watch',
    keywords: [
      'pickle',
      'achar',
      'achaar',
      'papad',
      'namkeen',
      'bhujia',
      'sev',
      'chips',
      'noodle',
      'maggi',
      'soup',
      'sauce',
      'ketchup',
      'cheese',
      'salted',
      'chutney',
      'chaat',
      'samosa',
      'kachori',
      'bhel',
    ],
  },
  {
    id: 'added_sugar',
    label: 'Added Sugar Watch',
    shortLabel: 'Added Sugar Watch',
    keywords: [
      'sugar',
      'mithai',
      'ladoo',
      'laddu',
      'gulab jamun',
      'jalebi',
      'halwa',
      'kheer',
      'barfi',
      'biscuit',
      'cake',
      'cookie',
      'chocolate',
      'cola',
      'soda',
      'juice',
      'jam',
      'syrup',
      'ketchup',
      'sweetened',
      'chikki',
      'ice cream',
    ],
  },
  {
    id: 'saturated_fat',
    label: 'Saturated Fat Watch',
    shortLabel: 'Saturated Fat Watch',
    keywords: [
      'ghee',
      'butter',
      'makkhan',
      'malai',
      'cream',
      'coconut oil',
      'palm oil',
      'cheese',
      'paneer',
      'khoya',
      'deep-fried',
      'deep fried',
      'samosa',
      'pakora',
      'poori',
      'puri',
      'bhatura',
      'kachori',
      'paratha',
      'vada',
    ],
  },
  {
    id: 'oxalate_caution',
    label: 'Oxalate Caution (e.g., Beetroot/Spinach moderation)',
    shortLabel: 'Oxalate Caution',
    keywords: [
      'beetroot',
      'chukandar',
      'spinach',
      'palak',
      'amaranth',
      'chaulai',
      'sweet potato',
      'shakarkand',
      'almond',
      'badam',
      'cashew',
      'kaju',
      'peanut',
      'rhubarb',
      'okra',
      'bhindi',
      'starfruit',
      'cocoa',
      'dark chocolate',
      'black tea',
    ],
  },
  {
    id: 'jain_no_roots',
    label: 'Jain (No Root Vegetables)',
    shortLabel: 'Jain (No Roots)',
    keywords: [
      'potato',
      'aloo',
      'beetroot',
      'chukandar',
      'onion',
      'pyaz',
      'garlic',
      'lahsun',
      'ginger',
      'adrak',
      'carrot',
      'gajar',
      'radish',
      'mooli',
      'sweet potato',
      'shakarkand',
      'turnip',
      'shalgam',
      'arbi',
      'taro',
      'yam',
      'jimikand',
      'suran',
      'turmeric root',
    ],
  },
];

export const CORE_FOOD_RISK_EXAMPLES: FoodRiskMatrixItem[] = [
  {
    id: 'core_potato_aloo',
    foodName: 'Potato (Aloo)',
    regionalName: 'Aloo / Batata',
    category: 'Vegetables (Sabzi)',
    isCoreExample: true,
    benefits: ['Potassium', 'Carbohydrates', 'Vitamin C & Vitamin B6 (with skin)'],
    considerations: [
      'Preparation method & portion size matter (boiled/low-oil vs deep-fried)',
      'Root vegetable — excluded in strict Jain diets',
    ],
    triggerAllergies: [],
    triggerCautions: ['jain_no_roots'],
    searchTokens: 'potato aloo batata sabzi fries chips root vegetable potassium carbs',
    portionTip: 'Prefer boiled, roasted, or low-oil jeera aloo paired with dal & green salad.',
  },
  {
    id: 'core_beetroot_chukandar',
    foodName: 'Beetroot (Chukandar)',
    regionalName: 'Chukandar',
    category: 'Vegetables (Sabzi)',
    isCoreExample: true,
    benefits: ['Folate', 'Natural Nitrates (supports blood flow & stamina)', 'Dietary Fiber (whole)'],
    considerations: [
      'Oxalate caution for some individuals (moderation advised if prone to kidney stones)',
      'Root vegetable — excluded in strict Jain diets; strained juice has less fiber than whole beetroot',
    ],
    triggerAllergies: [],
    triggerCautions: ['oxalate_caution', 'jain_no_roots'],
    searchTokens: 'beetroot chukandar beet juice salad folate nitrates oxalate kidney stone',
    portionTip: '1 small whole beetroot (or 1/2 cup grated) with curd or lemon works well for most adults.',
  },
  {
    id: 'core_almonds_badam',
    foodName: 'Almonds (Badam)',
    regionalName: 'Badam',
    category: 'Dry Fruits & Seeds',
    isCoreExample: true,
    benefits: ['Vitamin E', 'Unsaturated Fat (heart-friendly MUFA)', 'Plant Protein & Magnesium'],
    considerations: [
      'Tree nut allergy risk; high energy density (watch handful portions)',
      'Contains moderate oxalates — keep portions modest if watching oxalates',
    ],
    triggerAllergies: ['tree_nuts'],
    triggerCautions: ['oxalate_caution'],
    searchTokens: 'almonds badam dry fruits tree nuts vitamin e healthy fats soaked',
    portionTip: '5–8 soaked almonds per day provide steady nutrients without excessive calories.',
  },
  {
    id: 'core_milk_doodh',
    foodName: 'Milk (Doodh)',
    regionalName: 'Doodh (Toned / Full Cream)',
    category: 'Dairy',
    isCoreExample: true,
    benefits: ['Calcium', 'Complete Protein', 'Vitamin B12 & Riboflavin'],
    considerations: [
      'Lactose intolerance or dairy sensitivity in some people',
      'Full-cream milk adds higher saturated fat compared to toned/double-toned milk',
    ],
    triggerAllergies: ['dairy_lactose'],
    triggerCautions: ['saturated_fat'],
    searchTokens: 'milk doodh dairy lactose calcium protein toned full cream',
    portionTip: '1 glass (200–250 ml) toned milk or fermented dahi/chaas is easier for mild lactose sensitivity.',
  },
  {
    id: 'core_pickle_achar',
    foodName: 'Pickle (Achar)',
    regionalName: 'Aam / Nimbu / Mixed Achar',
    category: 'Packaged & Grocery',
    isCoreExample: true,
    benefits: [
      'Flavor & appetite enhancer for simple Indian meals',
      'Trace micronutrients & traditional fermented spices (in homemade low-salt versions)',
    ],
    considerations: [
      'Sodium & oil content can be high (limit portion)',
      'Frequent large servings can push daily salt above WHO ~2000 mg sodium guidance',
    ],
    triggerAllergies: [],
    triggerCautions: ['high_sodium', 'saturated_fat'],
    searchTokens: 'pickle achar achaar mango lemon mixed sodium salt oil condiment',
    portionTip: 'Keep to 1/2–1 small teaspoon occasionally rather than multiple spoonfuls per meal.',
  },
  {
    id: 'core_ghee',
    foodName: 'Ghee',
    regionalName: 'Desi Cow / Buffalo Ghee',
    category: 'Dairy',
    isCoreExample: true,
    benefits: [
      'Energy & fat-soluble vitamin absorption (Vitamins A, D, E, K)',
      'High smoke point for light Indian tadka and roti topping',
    ],
    considerations: [
      'High Saturated Fat & calorie density (moderation matters)',
      'Derived from milk fat — check tolerance if strictly dairy-allergic (trace milk proteins)',
    ],
    triggerAllergies: ['dairy_lactose'],
    triggerCautions: ['saturated_fat'],
    searchTokens: 'ghee desi ghee clarified butter saturated fat calories dairy fat',
    portionTip: '1–2 teaspoons per day across meals (not tablespoons) keeps saturated fat balanced.',
  },
];

const CORE_CANONICAL_NAMES = new Set([
  'potato',
  'aloo',
  'beetroot',
  'chukandar',
  'almonds',
  'badam',
  'milk',
  'doodh',
  'cow milk',
  'toned milk',
  'pickle',
  'achar',
  'ghee',
  'desi ghee',
]);

export function createDefaultRiskProfile(
  onboardingAllergies: FoodAllergy[] = [],
  dietPreference?: string,
): UserFoodRiskProfile {
  const mappedAllergies = new Set<FoodRiskAllergyId>();
  for (const item of onboardingAllergies) {
    if (item === 'tree_nuts') mappedAllergies.add('tree_nuts');
    if (item === 'peanuts') mappedAllergies.add('peanuts');
    if (item === 'dairy') mappedAllergies.add('dairy_lactose');
    if (item === 'gluten') mappedAllergies.add('gluten_wheat');
    if (item === 'soy') mappedAllergies.add('soy');
    if (item === 'egg') mappedAllergies.add('eggs_seafood');
  }

  const mappedCautions = new Set<DietaryCautionId>();
  if (dietPreference === 'jain') {
    mappedCautions.add('jain_no_roots');
  }

  return {
    allergies: Array.from(mappedAllergies),
    customAllergies: [],
    dietaryCautions: Array.from(mappedCautions),
    updatedAtIso: new Date().toISOString(),
  };
}

export function mapRiskAllergiesToOnboarding(allergies: FoodRiskAllergyId[]): FoodAllergy[] {
  const mapped = new Set<FoodAllergy>();
  for (const id of allergies) {
    const opt = ALLERGY_OPTIONS.find((o) => o.id === id);
    if (opt?.onboardingMap) {
      mapped.add(opt.onboardingMap);
    }
  }
  return mapped.size > 0 ? Array.from(mapped) : ['none'];
}

export function sanitizeCustomAllergyLabel(raw: string): string {
  const cleaned = sanitizePlainText(raw, MAX_CUSTOM_ALLERGY_LENGTH)
    .replace(/[^a-zA-Z0-9\s/()&-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned;
}

export function sanitizeRiskProfile(input: Partial<UserFoodRiskProfile> | null | undefined): UserFoodRiskProfile {
  const validAllergyIds = new Set<string>(ALLERGY_OPTIONS.map((a) => a.id));
  const validCautionIds = new Set<string>(DIETARY_CAUTION_OPTIONS.map((c) => c.id));

  const allergies = Array.isArray(input?.allergies)
    ? Array.from(
        new Set(
          input.allergies.filter((id): id is FoodRiskAllergyId => typeof id === 'string' && validAllergyIds.has(id)),
        ),
      )
    : [];

  const dietaryCautions = Array.isArray(input?.dietaryCautions)
    ? Array.from(
        new Set(
          input.dietaryCautions.filter(
            (id): id is DietaryCautionId => typeof id === 'string' && validCautionIds.has(id),
          ),
        ),
      )
    : [];

  const customSeen = new Set<string>();
  const customAllergies: string[] = [];
  if (Array.isArray(input?.customAllergies)) {
    for (const raw of input.customAllergies) {
      if (typeof raw !== 'string') continue;
      const clean = sanitizeCustomAllergyLabel(raw);
      if (!clean || clean.length < 2) continue;
      const key = clean.toLowerCase();
      if (customSeen.has(key)) continue;
      customSeen.add(key);
      customAllergies.push(clean);
      if (customAllergies.length >= MAX_CUSTOM_ALLERGIES) break;
    }
  }

  return {
    allergies,
    customAllergies,
    dietaryCautions,
    updatedAtIso:
      typeof input?.updatedAtIso === 'string' && input.updatedAtIso.length >= 10
        ? input.updatedAtIso.slice(0, 40)
        : new Date().toISOString(),
  };
}

function inferTriggersForCatalogFood(item: FoodEncyclopediaItem): {
  triggerAllergies: FoodRiskAllergyId[];
  triggerCautions: DietaryCautionId[];
} {
  const haystack = [
    item.foodName,
    item.regionalName,
    item.category,
    item.brandName || '',
    ...(item.allergens || []),
    ...(item.considerations || []),
    ...(item.searchAliases || []),
  ]
    .join(' ')
    .toLowerCase();

  const triggerAllergies = new Set<FoodRiskAllergyId>();
  for (const opt of ALLERGY_OPTIONS) {
    if (opt.keywords.some((kw) => haystack.includes(kw))) {
      triggerAllergies.add(opt.id);
    }
  }
  if (item.category === 'Dairy') {
    triggerAllergies.add('dairy_lactose');
  }

  const triggerCautions = new Set<DietaryCautionId>();
  for (const opt of DIETARY_CAUTION_OPTIONS) {
    if (opt.keywords.some((kw) => haystack.includes(kw))) {
      triggerCautions.add(opt.id);
    }
  }

  // Quantitative ICMR-NIN macro/mineral thresholds per 100g
  if (item.sodium >= 350) triggerCautions.add('high_sodium');
  if (item.addedSugar >= 5) triggerCautions.add('added_sugar');
  if (item.saturatedFat >= 5) triggerCautions.add('saturated_fat');

  return {
    triggerAllergies: Array.from(triggerAllergies),
    triggerCautions: Array.from(triggerCautions),
  };
}

let cachedMatrixItems: FoodRiskMatrixItem[] | null = null;

export function buildFoodRiskMatrixItems(): FoodRiskMatrixItem[] {
  if (cachedMatrixItems) return cachedMatrixItems;

  const items: FoodRiskMatrixItem[] = [...CORE_FOOD_RISK_EXAMPLES];

  for (const food of FOOD_ENCYCLOPEDIA_ITEMS) {
    const normName = food.foodName.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
    const normRegional = food.regionalName.toLowerCase().trim();
    if (CORE_CANONICAL_NAMES.has(normName) || CORE_CANONICAL_NAMES.has(normRegional)) {
      continue;
    }

    const { triggerAllergies, triggerCautions } = inferTriggersForCatalogFood(food);
    const benefits =
      food.foodBenefits && food.foodBenefits.length > 0
        ? food.foodBenefits.slice(0, 3)
        : [
            food.protein >= 8 ? `Good protein (~${food.protein}g/100g)` : `Balanced everyday energy (${food.calories} kcal/100g)`,
            food.fiber >= 3 ? `Rich dietary fiber (${food.fiber}g/100g)` : 'Micronutrient support',
          ];

    const considerations =
      food.considerations && food.considerations.length > 0
        ? food.considerations.slice(0, 3)
        : ['Portion size and low-oil cooking method matter for daily balance'];

    items.push({
      id: `enc_${food.id}`,
      foodName: food.foodName,
      regionalName: food.regionalName,
      category: food.category,
      isCoreExample: false,
      benefits,
      considerations,
      triggerAllergies,
      triggerCautions,
      searchTokens: [
        food.foodName,
        food.regionalName,
        food.category,
        food.brandName || '',
        ...benefits,
        ...considerations,
        ...(food.searchAliases || []),
      ]
        .join(' ')
        .toLowerCase(),
      portionTip: `Standard serving: ~${food.bowlGrams}g (${food.pieceLabel}) — prefer steamed, boiled, or light home tadka.`,
    });
  }

  cachedMatrixItems = items;
  return items;
}

export function evaluateFoodAgainstUserRisks(
  item: Pick<FoodRiskMatrixItem, 'foodName' | 'regionalName' | 'searchTokens' | 'triggerAllergies' | 'triggerCautions'>,
  profile: UserFoodRiskProfile,
): PersonalRiskAlert[] {
  const alerts: PersonalRiskAlert[] = [];

  for (const allergyId of profile.allergies) {
    if (item.triggerAllergies.includes(allergyId)) {
      const opt = ALLERGY_OPTIONS.find((o) => o.id === allergyId);
      if (opt) {
        alerts.push({
          type: 'allergy',
          label: opt.shortLabel,
          reason: `Matches your saved allergy: ${opt.label}`,
        });
      }
    }
  }

  const lowerTokens = `${item.foodName} ${item.regionalName} ${item.searchTokens}`.toLowerCase();
  for (const custom of profile.customAllergies) {
    const clean = custom.trim().toLowerCase();
    if (clean.length >= 2 && lowerTokens.includes(clean)) {
      alerts.push({
        type: 'custom_allergy',
        label: custom,
        reason: `Matches your custom allergy/avoid item: ${custom}`,
      });
    }
  }

  for (const cautionId of profile.dietaryCautions) {
    if (item.triggerCautions.includes(cautionId)) {
      const opt = DIETARY_CAUTION_OPTIONS.find((o) => o.id === cautionId);
      if (opt) {
        alerts.push({
          type: 'caution',
          label: opt.shortLabel,
          reason: `Dietary watch active: ${opt.label}`,
        });
      }
    }
  }

  return alerts;
}

export function filterFoodRiskMatrix(
  items: FoodRiskMatrixItem[],
  query: string,
  filterTab: 'all' | 'alerts' | 'core' | string,
  profile: UserFoodRiskProfile,
): Array<{ item: FoodRiskMatrixItem; alerts: PersonalRiskAlert[] }> {
  const q = query.trim().toLowerCase();

  return items
    .map((item) => ({
      item,
      alerts: evaluateFoodAgainstUserRisks(item, profile),
    }))
    .filter(({ item, alerts }) => {
      if (filterTab === 'core' && !item.isCoreExample) return false;
      if (filterTab === 'alerts' && alerts.length === 0) return false;
      if (
        filterTab !== 'all' &&
        filterTab !== 'core' &&
        filterTab !== 'alerts' &&
        item.category !== filterTab
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.foodName.toLowerCase().includes(q) ||
        item.regionalName.toLowerCase().includes(q) ||
        item.searchTokens.includes(q)
      );
    });
}

export function normalizeLiveFoodRiskAnalysis(
  raw: unknown,
  fallbackFoodQuery: string,
  sources: Array<{ title: string; uri: string }> = [],
  model?: string,
): LiveFoodRiskAnalysis {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  const toStringList = (val: unknown, maxItems = 5, maxLen = 180): string[] => {
    if (!Array.isArray(val)) return [];
    return val
      .map((entry) => sanitizePlainText(entry, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  };

  const allergyLabelMap = new Map<string, string>(
    ALLERGY_OPTIONS.map((opt) => [opt.id.toLowerCase(), opt.shortLabel]),
  );
  const cautionLabelMap = new Map<string, string>(
    DIETARY_CAUTION_OPTIONS.map((opt) => [opt.id.toLowerCase(), opt.shortLabel]),
  );

  const rawAlerts = Array.isArray(obj.matchedPersonalAlerts) ? obj.matchedPersonalAlerts : [];
  const matchedPersonalAlerts: PersonalRiskAlert[] = rawAlerts
    .map((entry): PersonalRiskAlert | null => {
      if (!entry || typeof entry !== 'object') return null;
      const rec = entry as Record<string, unknown>;
      const rawType = rec.type;
      const type: PersonalRiskAlert['type'] =
        rawType === 'allergy' || rawType === 'custom_allergy' || rawType === 'caution'
          ? rawType
          : 'caution';
      const rawLabel = sanitizePlainText(rec.label, 60);
      const lowerKey = rawLabel.toLowerCase();
      const label =
        allergyLabelMap.get(lowerKey) ??
        cautionLabelMap.get(lowerKey) ??
        rawLabel;
      const reason = sanitizePlainText(rec.reason, 180);
      if (!label || !reason) return null;
      return { type, label, reason };
    })
    .filter((a): a is PersonalRiskAlert => Boolean(a))
    .slice(0, 6);

  return {
    foodName: sanitizePlainText(obj.foodName, 90) || sanitizePlainText(fallbackFoodQuery, 90) || 'Indian Food Item',
    regionalName: sanitizePlainText(obj.regionalName, 90) || '',
    category: sanitizePlainText(obj.category, 50) || 'Everyday Food',
    nutritionalBenefits:
      toStringList(obj.nutritionalBenefits, 5, 180).length > 0
        ? toStringList(obj.nutritionalBenefits, 5, 180)
        : ['Provides everyday culinary energy and essential nutrients when eaten in balanced home portions.'],
    healthConsiderations:
      toStringList(obj.healthConsiderations, 5, 180).length > 0
        ? toStringList(obj.healthConsiderations, 5, 180)
        : ['Portion size, added salt/sugar, and cooking oil method influence overall nutritional impact.'],
    matchedPersonalAlerts,
    portionAndPrepTip:
      sanitizePlainText(obj.portionAndPrepTip, 220) ||
      'Keep portions balanced and prefer steaming, boiling, or minimal-oil home preparation.',
    saferAlternatives: toStringList(obj.saferAlternatives, 4, 120),
    educationalNote: FOOD_RISK_EDUCATIONAL_NOTE,
    sources,
    model,
  };
}

// =========================================================================
// MODULE 9 (PART 2): REAL-TIME CROSS-APP ALLERGY & RISK ALERT MATCHING
// =========================================================================

const SAFER_SWAP_BY_ALLERGY: Record<FoodRiskAllergyId, string> = {
  tree_nuts: 'Swap almonds/cashews/walnuts with roasted pumpkin seeds, sunflower seeds, or roasted chana.',
  peanuts: 'Swap peanuts/peanut butter with roasted chana, sattu, or sunflower seeds.',
  dairy_lactose: 'Try tofu, moong dal chilla, roasted chana, or unsweetened soy/oat milk instead of dairy.',
  gluten_wheat: 'Choose jowar, bajra, or ragi roti, besan chilla, or rice poha instead of wheat/maida.',
  soy: 'Choose moong dal, kala chana, rajma, or roasted chana instead of soya chunks/tofu.',
  sesame: 'Swap til/sesame paste with roasted flaxseeds, pumpkin seeds, or jeera-dhaniya tadka.',
  eggs_seafood: 'Choose moong dal, sprouted chana, sattu, or low-fat paneer/tofu for clean protein.',
};

const SAFER_SWAP_BY_CAUTION: Record<DietaryCautionId, string> = {
  high_sodium: 'Swap pickle/namkeen/packaged masalas with fresh nimbu, roasted jeera, mint chutney, or unsalted makhana.',
  added_sugar: 'Choose whole fruit (guava/apple), cinnamon unsweetened chai, or roasted chana instead of sugary snacks.',
  saturated_fat: 'Prefer boiled, steamed, tawa-roasted, or 1-tsp light-oil home dishes over deep-fried food or excess ghee/cream.',
  oxalate_caution: 'Keep high-oxalate veggies (beetroot/palak) moderate with extra water, or swap with lauki, tori, or cucumber.',
  jain_no_roots: 'Swap onion/garlic/potato/beetroot with kachcha kela (raw banana), lauki, bhindi, and jeera-hing tadka.',
};

export interface ScannedMealRiskMatch {
  type: 'allergy' | 'custom_allergy' | 'caution';
  label: string;
  matchedItem: string;
  reason: string;
  saferAlternative: string;
}

export interface ScannedMealPersonalRiskResult {
  hasAlerts: boolean;
  severity: 'red' | 'amber' | 'none';
  headline: string;
  matchedAlerts: ScannedMealRiskMatch[];
  saferAlternatives: string[];
}

export function evaluateScannedMealPersonalRisks(
  input: {
    mealTitle: string;
    dishNames: string[];
    cookingStyles?: string[];
    calories?: number;
    totalFats?: number;
    sodiumMg?: number;
    addedSugarG?: number;
  },
  profile: UserFoodRiskProfile,
): ScannedMealPersonalRiskResult {
  const totalGuards =
    profile.allergies.length + profile.customAllergies.length + profile.dietaryCautions.length;
  if (totalGuards === 0) {
    return {
      hasAlerts: false,
      severity: 'none',
      headline: '',
      matchedAlerts: [],
      saferAlternatives: [],
    };
  }

  const candidateTexts = [input.mealTitle, ...input.dishNames].filter(Boolean);
  const fullHaystack = [
    ...candidateTexts,
    ...(input.cookingStyles ?? []),
  ]
    .join(' ')
    .toLowerCase();

  const findMatchedDish = (keywords: string[]): string => {
    for (const dish of input.dishNames) {
      const lower = dish.toLowerCase();
      if (keywords.some((kw) => lower.includes(kw))) return dish;
    }
    return input.mealTitle || input.dishNames[0] || 'Scanned meal';
  };

  const matchedAlerts: ScannedMealRiskMatch[] = [];
  const seenKeys = new Set<string>();
  const saferSet = new Set<string>();

  // 1. Saved core allergies
  for (const allergyId of profile.allergies) {
    const opt = ALLERGY_OPTIONS.find((o) => o.id === allergyId);
    if (!opt) continue;
    if (opt.keywords.some((kw) => fullHaystack.includes(kw))) {
      const key = `allergy:${opt.id}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const dish = findMatchedDish(opt.keywords);
      const swap = SAFER_SWAP_BY_ALLERGY[opt.id];
      saferSet.add(swap);
      matchedAlerts.push({
        type: 'allergy',
        label: opt.shortLabel,
        matchedItem: dish,
        reason: `Detected "${dish}" which conflicts with your saved ${opt.label} allergy.`,
        saferAlternative: swap,
      });
    }
  }

  // 2. Saved custom allergies
  for (const custom of profile.customAllergies) {
    const clean = custom.trim().toLowerCase();
    if (clean.length < 2) continue;
    if (fullHaystack.includes(clean)) {
      const key = `custom:${clean}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const dish = findMatchedDish([clean]);
      const swap = `Avoid dishes containing ${custom} and choose a clean seasonal sabzi, dal, or whole fruit.`;
      saferSet.add(swap);
      matchedAlerts.push({
        type: 'custom_allergy',
        label: custom,
        matchedItem: dish,
        reason: `Detected "${dish}" matching your custom avoid item (${custom}).`,
        saferAlternative: swap,
      });
    }
  }

  // 3. Saved dietary cautions (keywords + live numeric thresholds)
  const cookingList = (input.cookingStyles ?? []).map((s) => s.toLowerCase());
  const isDeepFriedOrGhee = cookingList.some(
    (s) => s.includes('deep_fried') || s.includes('deep fried') || s.includes('with_ghee') || s.includes('ghee'),
  );
  const sodiumMg = input.sodiumMg ?? 0;
  const addedSugarG = input.addedSugarG ?? 0;
  const totalFats = input.totalFats ?? 0;

  for (const cautionId of profile.dietaryCautions) {
    const opt = DIETARY_CAUTION_OPTIONS.find((o) => o.id === cautionId);
    if (!opt) continue;

    let triggered = opt.keywords.some((kw) => fullHaystack.includes(kw));
    let reason = '';
    let matchedItem = findMatchedDish(opt.keywords);

    if (cautionId === 'high_sodium' && (triggered || sodiumMg >= 500)) {
      triggered = true;
      reason =
        sodiumMg >= 500
          ? `Estimated ~${Math.round(sodiumMg)}mg sodium in "${matchedItem}" — watch portion for your High-Sodium Watch.`
          : `"${matchedItem}" can be high in salt/sodium — keep portions small for your High-Sodium Watch.`;
    } else if (cautionId === 'added_sugar' && (triggered || addedSugarG >= 10)) {
      triggered = true;
      reason =
        addedSugarG >= 10
          ? `Estimated ~${Math.round(addedSugarG)}g added sugar — above ideal single-meal moderation for your Added Sugar Watch.`
          : `"${matchedItem}" typically contains added sugar — consider a lower-sugar portion.`;
    } else if (cautionId === 'saturated_fat' && (triggered || isDeepFriedOrGhee || totalFats >= 22)) {
      triggered = true;
      reason = isDeepFriedOrGhee
        ? `"${matchedItem}" uses deep-frying or ghee/heavy fat — watch saturated fat for your Saturated Fat Watch.`
        : `"${matchedItem}" is higher in saturated fat/oil (~${Math.round(totalFats)}g fat) — moderation helps.`;
    } else if (triggered) {
      reason = `"${matchedItem}" triggers your ${opt.label}.`;
    }

    if (triggered) {
      const key = `caution:${opt.id}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const swap = SAFER_SWAP_BY_CAUTION[opt.id];
      saferSet.add(swap);
      matchedAlerts.push({
        type: 'caution',
        label: opt.shortLabel,
        matchedItem,
        reason,
        saferAlternative: swap,
      });
    }
  }

  if (matchedAlerts.length === 0) {
    return {
      hasAlerts: false,
      severity: 'none',
      headline: '',
      matchedAlerts: [],
      saferAlternatives: [],
    };
  }

  const hasAllergy = matchedAlerts.some((a) => a.type === 'allergy' || a.type === 'custom_allergy');
  const topLabels = matchedAlerts
    .slice(0, 2)
    .map((a) => a.label)
    .join(' & ');

  return {
    hasAlerts: true,
    severity: hasAllergy ? 'red' : 'amber',
    headline: hasAllergy
      ? `Personal Allergy Alert: ${topLabels}`
      : `Personal Caution: ${topLabels}`,
    matchedAlerts,
    saferAlternatives: Array.from(saferSet).slice(0, 3),
  };
}

export interface EncyclopediaPersonalMatchResult {
  status: 'match' | 'caution';
  severity: 'green' | 'amber' | 'red';
  pillLabel: string;
  alerts: PersonalRiskAlert[];
  benefitsSummary: string[];
  considerationsSummary: string[];
  saferAlternative?: string;
}

export function evaluateEncyclopediaItemPersonalMatch(
  item: FoodEncyclopediaItem,
  profile: UserFoodRiskProfile,
): EncyclopediaPersonalMatchResult {
  const { triggerAllergies, triggerCautions } = inferTriggersForCatalogFood(item);
  const searchTokens = [
    item.foodName,
    item.regionalName,
    item.category,
    item.brandName || '',
    ...(item.allergens || []),
    ...(item.considerations || []),
    ...(item.searchAliases || []),
  ]
    .join(' ')
    .toLowerCase();

  const alerts = evaluateFoodAgainstUserRisks(
    {
      foodName: item.foodName,
      regionalName: item.regionalName,
      searchTokens,
      triggerAllergies,
      triggerCautions,
    },
    profile,
  );

  const benefitsSummary =
    item.foodBenefits && item.foodBenefits.length > 0
      ? item.foodBenefits.slice(0, 3)
      : [
          item.protein >= 8
            ? `Good protein source (~${item.protein}g per 100g)`
            : `Everyday energy (${item.calories} kcal/100g)`,
          item.fiber >= 3
            ? `Dietary fiber (${item.fiber}g/100g) supports digestion`
            : 'Natural micronutrients for daily meals',
        ];

  const considerationsSummary =
    item.considerations && item.considerations.length > 0
      ? item.considerations.slice(0, 3)
      : ['Enjoy in balanced portions and prefer low-oil, steamed, or boiled home cooking.'];

  if (alerts.length === 0) {
    return {
      status: 'match',
      severity: 'green',
      pillLabel: 'Matches Your Profile',
      alerts: [],
      benefitsSummary,
      considerationsSummary,
    };
  }

  const primary = alerts[0];
  const hasAllergy = alerts.some((a) => a.type === 'allergy' || a.type === 'custom_allergy');
  const pillLabel =
    primary.type === 'caution'
      ? `Caution: ${primary.label}`
      : `Caution: Contains ${primary.label}`;

  let saferAlternative: string | undefined;
  if (primary.type === 'allergy') {
    const matchedOpt = ALLERGY_OPTIONS.find((o) => o.shortLabel === primary.label);
    if (matchedOpt) saferAlternative = SAFER_SWAP_BY_ALLERGY[matchedOpt.id];
  } else if (primary.type === 'caution') {
    const matchedOpt = DIETARY_CAUTION_OPTIONS.find((o) => o.shortLabel === primary.label);
    if (matchedOpt) saferAlternative = SAFER_SWAP_BY_CAUTION[matchedOpt.id];
  } else {
    saferAlternative = `Avoid foods containing ${primary.label} and pick a safe single-ingredient alternative.`;
  }

  return {
    status: 'caution',
    severity: hasAllergy ? 'red' : 'amber',
    pillLabel,
    alerts,
    benefitsSummary,
    considerationsSummary,
    saferAlternative,
  };
}

export interface BuyListItemRiskBadge {
  hasRisk: boolean;
  severity: 'red' | 'amber' | 'none';
  badgeLabel: string;
  reason: string;
  alerts: PersonalRiskAlert[];
}

export function evaluateBuyListItemRisk(
  entry: BuyListItem,
  catalog: FoodEncyclopediaItem[],
  profile: UserFoodRiskProfile,
): BuyListItemRiskBadge {
  const totalGuards =
    profile.allergies.length + profile.customAllergies.length + profile.dietaryCautions.length;
  if (totalGuards === 0) {
    return { hasRisk: false, severity: 'none', badgeLabel: '', reason: '', alerts: [] };
  }

  const matchedCatalog = catalog.find(
    (c) =>
      c.id === entry.foodId ||
      c.foodName.toLowerCase() === entry.foodName.toLowerCase(),
  );

  if (matchedCatalog) {
    const match = evaluateEncyclopediaItemPersonalMatch(matchedCatalog, profile);
    if (match.status === 'match') {
      return { hasRisk: false, severity: 'none', badgeLabel: '', reason: '', alerts: [] };
    }
    const primaryLabel = match.alerts[0]?.label || 'Guard Match';
    const extraCount = match.alerts.length > 1 ? ` +${match.alerts.length - 1}` : '';
    return {
      hasRisk: true,
      severity: match.severity === 'red' ? 'red' : 'amber',
      badgeLabel: `Caution: ${primaryLabel}${extraCount}`,
      reason: match.alerts[0]?.reason || 'Matches one of your saved dietary guards.',
      alerts: match.alerts,
    };
  }

  // Fallback text evaluation for custom/kitchen-added buy items not in catalog
  const lower = `${entry.foodName} ${entry.brandName || ''} ${entry.category}`.toLowerCase();
  const triggerAllergies: FoodRiskAllergyId[] = [];
  for (const opt of ALLERGY_OPTIONS) {
    if (opt.keywords.some((kw) => lower.includes(kw))) triggerAllergies.push(opt.id);
  }
  if (entry.category === 'Dairy' && !triggerAllergies.includes('dairy_lactose')) {
    triggerAllergies.push('dairy_lactose');
  }
  const triggerCautions: DietaryCautionId[] = [];
  for (const opt of DIETARY_CAUTION_OPTIONS) {
    if (opt.keywords.some((kw) => lower.includes(kw))) triggerCautions.push(opt.id);
  }

  const alerts = evaluateFoodAgainstUserRisks(
    {
      foodName: entry.foodName,
      regionalName: '',
      searchTokens: lower,
      triggerAllergies,
      triggerCautions,
    },
    profile,
  );

  if (alerts.length === 0) {
    return { hasRisk: false, severity: 'none', badgeLabel: '', reason: '', alerts: [] };
  }

  const hasAllergy = alerts.some((a) => a.type === 'allergy' || a.type === 'custom_allergy');
  const primaryLabel = alerts[0]?.label || 'Guard Match';
  const extraCount = alerts.length > 1 ? ` +${alerts.length - 1}` : '';
  return {
    hasRisk: true,
    severity: hasAllergy ? 'red' : 'amber',
    badgeLabel: `Caution: ${primaryLabel}${extraCount}`,
    reason: alerts[0]?.reason || 'Matches one of your saved dietary guards.',
    alerts,
  };
}

export function evaluateKitchenTextAgainstRiskProfile(
  textFields: string[],
  profile: UserFoodRiskProfile,
): PersonalRiskAlert[] {
  const combined = textFields.filter(Boolean).join(' ').toLowerCase();
  if (!combined) return [];

  const triggerAllergies: FoodRiskAllergyId[] = [];
  for (const opt of ALLERGY_OPTIONS) {
    if (opt.keywords.some((kw) => combined.includes(kw))) triggerAllergies.push(opt.id);
  }
  const triggerCautions: DietaryCautionId[] = [];
  for (const opt of DIETARY_CAUTION_OPTIONS) {
    if (opt.keywords.some((kw) => combined.includes(kw))) triggerCautions.push(opt.id);
  }

  return evaluateFoodAgainstUserRisks(
    {
      foodName: textFields[0] || '',
      regionalName: '',
      searchTokens: combined,
      triggerAllergies,
      triggerCautions,
    },
    profile,
  );
}

export interface FormattedRiskPromptContext {
  allergyLabels: string[];
  customAllergies: string[];
  cautionLabels: string[];
  totalGuards: number;
  summaryLine: string;
}

export function formatRiskProfilePromptContext(
  profile: UserFoodRiskProfile,
): FormattedRiskPromptContext {
  const allergyLabels = profile.allergies
    .map((id) => ALLERGY_OPTIONS.find((o) => o.id === id)?.shortLabel)
    .filter((v): v is string => Boolean(v));
  const cautionLabels = profile.dietaryCautions
    .map((id) => DIETARY_CAUTION_OPTIONS.find((o) => o.id === id)?.shortLabel)
    .filter((v): v is string => Boolean(v));
  const customAllergies = [...profile.customAllergies];
  const totalGuards = allergyLabels.length + customAllergies.length + cautionLabels.length;

  const parts = [...allergyLabels, ...customAllergies, ...cautionLabels];
  const summaryLine =
    parts.length > 0 ? parts.join(' · ') : 'No personal allergy or caution guards set';

  return {
    allergyLabels,
    customAllergies,
    cautionLabels,
    totalGuards,
    summaryLine,
  };
}

