import type {
  BodyGoalTag,
  CookingMethodOption,
  EncyclopediaCategory,
  EncyclopediaRegion,
  FoodEncyclopediaItem,
  IndianCityOption,
  LoggedMeal,
  ServingSizeOption,
} from '../types/nutriscan';
import { doesFoodMatchBodyGoal } from './bodyImpactEngine';
import type { FitnessActivityId } from './fitnessNutritionEngine';
import {
  doesFoodMatchWorkoutTiming,
  type WorkoutTimingFilter,
} from './holisticSyncEngine';

export const ENCYCLOPEDIA_CATEGORIES: Array<'All 8 Categories' | EncyclopediaCategory> = [
  'All 8 Categories',
  'Vegetables (Sabzi)',
  'Fruits (Phal)',
  'Dry Fruits & Seeds',
  'Grains & Roti',
  'Dal & Pulses',
  'Dairy',
  'Packaged & Grocery',
  'State Foods',
];

export const ENCYCLOPEDIA_REGIONS: Array<'All' | Exclude<EncyclopediaRegion, 'All India'>> = [
  'All',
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

export const ENCYCLOPEDIA_ALPHABET: string[] = [
  'All',
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
];

export const ALL_INDIA_CITIES: IndianCityOption[] = [
  // Madhya Pradesh
  { label: 'Gwalior, MP', city: 'Gwalior', state: 'Madhya Pradesh', region: 'MP' },
  { label: 'Indore, MP', city: 'Indore', state: 'Madhya Pradesh', region: 'MP' },
  { label: 'Bhopal, MP', city: 'Bhopal', state: 'Madhya Pradesh', region: 'MP' },
  { label: 'Jabalpur, MP', city: 'Jabalpur', state: 'Madhya Pradesh', region: 'MP' },
  { label: 'Ujjain, MP', city: 'Ujjain', state: 'Madhya Pradesh', region: 'MP' },
  { label: 'Morena, MP', city: 'Morena', state: 'Madhya Pradesh', region: 'MP' },
  // Delhi NCR & Haryana
  { label: 'New Delhi, DL', city: 'New Delhi', state: 'Delhi NCR', region: 'UP' },
  { label: 'Gurugram, HR', city: 'Gurugram', state: 'Haryana', region: 'Punjab' },
  { label: 'Faridabad, HR', city: 'Faridabad', state: 'Haryana', region: 'Punjab' },
  { label: 'Hisar, HR', city: 'Hisar', state: 'Haryana', region: 'Punjab' },
  // Maharashtra & Goa
  { label: 'Mumbai, MH', city: 'Mumbai', state: 'Maharashtra', region: 'Maharashtra' },
  { label: 'Pune, MH', city: 'Pune', state: 'Maharashtra', region: 'Maharashtra' },
  { label: 'Nagpur, MH', city: 'Nagpur', state: 'Maharashtra', region: 'Maharashtra' },
  { label: 'Nashik, MH', city: 'Nashik', state: 'Maharashtra', region: 'Maharashtra' },
  { label: 'Chhatrapati Sambhajinagar, MH', city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', region: 'Maharashtra' },
  { label: 'Panaji, GA', city: 'Panaji', state: 'Goa', region: 'Maharashtra' },
  // Karnataka, Tamil Nadu, Telangana, Andhra Pradesh, Kerala, Puducherry
  { label: 'Bengaluru, KA', city: 'Bengaluru', state: 'Karnataka', region: 'South' },
  { label: 'Mysuru, KA', city: 'Mysuru', state: 'Karnataka', region: 'South' },
  { label: 'Mangaluru, KA', city: 'Mangaluru', state: 'Karnataka', region: 'South' },
  { label: 'Chennai, TN', city: 'Chennai', state: 'Tamil Nadu', region: 'South' },
  { label: 'Coimbatore, TN', city: 'Coimbatore', state: 'Tamil Nadu', region: 'South' },
  { label: 'Madurai, TN', city: 'Madurai', state: 'Tamil Nadu', region: 'South' },
  { label: 'Hyderabad, TS', city: 'Hyderabad', state: 'Telangana', region: 'South' },
  { label: 'Warangal, TS', city: 'Warangal', state: 'Telangana', region: 'South' },
  { label: 'Visakhapatnam, AP', city: 'Visakhapatnam', state: 'Andhra Pradesh', region: 'South' },
  { label: 'Vijayawada, AP', city: 'Vijayawada', state: 'Andhra Pradesh', region: 'South' },
  { label: 'Kochi, KL', city: 'Kochi', state: 'Kerala', region: 'South' },
  { label: 'Thiruvananthapuram, KL', city: 'Thiruvananthapuram', state: 'Kerala', region: 'South' },
  { label: 'Kozhikode, KL', city: 'Kozhikode', state: 'Kerala', region: 'South' },
  { label: 'Puducherry, PY', city: 'Puducherry', state: 'Puducherry', region: 'South' },
  // Rajasthan
  { label: 'Jaipur, RJ', city: 'Jaipur', state: 'Rajasthan', region: 'Rajasthan' },
  { label: 'Udaipur, RJ', city: 'Udaipur', state: 'Rajasthan', region: 'Rajasthan' },
  { label: 'Jodhpur, RJ', city: 'Jodhpur', state: 'Rajasthan', region: 'Rajasthan' },
  { label: 'Kota, RJ', city: 'Kota', state: 'Rajasthan', region: 'Rajasthan' },
  { label: 'Ajmer, RJ', city: 'Ajmer', state: 'Rajasthan', region: 'Rajasthan' },
  // Gujarat
  { label: 'Ahmedabad, GJ', city: 'Ahmedabad', state: 'Gujarat', region: 'Gujarat' },
  { label: 'Surat, GJ', city: 'Surat', state: 'Gujarat', region: 'Gujarat' },
  { label: 'Vadodara, GJ', city: 'Vadodara', state: 'Gujarat', region: 'Gujarat' },
  { label: 'Rajkot, GJ', city: 'Rajkot', state: 'Gujarat', region: 'Gujarat' },
  // Punjab, Chandigarh, Himachal Pradesh, J&K, Ladakh
  { label: 'Chandigarh, CH', city: 'Chandigarh', state: 'Chandigarh', region: 'Punjab' },
  { label: 'Amritsar, PB', city: 'Amritsar', state: 'Punjab', region: 'Punjab' },
  { label: 'Ludhiana, PB', city: 'Ludhiana', state: 'Punjab', region: 'Punjab' },
  { label: 'Jalandhar, PB', city: 'Jalandhar', state: 'Punjab', region: 'Punjab' },
  { label: 'Shimla, HP', city: 'Shimla', state: 'Himachal Pradesh', region: 'Kashmir' },
  { label: 'Srinagar, JK', city: 'Srinagar', state: 'Jammu & Kashmir', region: 'Kashmir' },
  { label: 'Jammu, JK', city: 'Jammu', state: 'Jammu & Kashmir', region: 'Kashmir' },
  { label: 'Leh, LA', city: 'Leh', state: 'Ladakh', region: 'Kashmir' },
  // Uttar Pradesh & Uttarakhand
  { label: 'Lucknow, UP', city: 'Lucknow', state: 'Uttar Pradesh', region: 'UP' },
  { label: 'Noida, UP', city: 'Noida', state: 'Uttar Pradesh', region: 'UP' },
  { label: 'Kanpur, UP', city: 'Kanpur', state: 'Uttar Pradesh', region: 'UP' },
  { label: 'Agra, UP', city: 'Agra', state: 'Uttar Pradesh', region: 'UP' },
  { label: 'Varanasi, UP', city: 'Varanasi', state: 'Uttar Pradesh', region: 'UP' },
  { label: 'Prayagraj, UP', city: 'Prayagraj', state: 'Uttar Pradesh', region: 'UP' },
  { label: 'Meerut, UP', city: 'Meerut', state: 'Uttar Pradesh', region: 'UP' },
  { label: 'Dehradun, UK', city: 'Dehradun', state: 'Uttarakhand', region: 'UP' },
  { label: 'Haldwani, UK', city: 'Haldwani', state: 'Uttarakhand', region: 'UP' },
  // West Bengal, Odisha, Bihar, Jharkhand, Chhattisgarh
  { label: 'Kolkata, WB', city: 'Kolkata', state: 'West Bengal', region: 'Bengal' },
  { label: 'Siliguri, WB', city: 'Siliguri', state: 'West Bengal', region: 'Bengal' },
  { label: 'Bhubaneswar, OD', city: 'Bhubaneswar', state: 'Odisha', region: 'Bengal' },
  { label: 'Cuttack, OD', city: 'Cuttack', state: 'Odisha', region: 'Bengal' },
  { label: 'Patna, BR', city: 'Patna', state: 'Bihar', region: 'Bihar' },
  { label: 'Gaya, BR', city: 'Gaya', state: 'Bihar', region: 'Bihar' },
  { label: 'Muzaffarpur, BR', city: 'Muzaffarpur', state: 'Bihar', region: 'Bihar' },
  { label: 'Ranchi, JH', city: 'Ranchi', state: 'Jharkhand', region: 'Bihar' },
  { label: 'Jamshedpur, JH', city: 'Jamshedpur', state: 'Jharkhand', region: 'Bihar' },
  { label: 'Raipur, CG', city: 'Raipur', state: 'Chhattisgarh', region: 'MP' },
  { label: 'Bilaspur, CG', city: 'Bilaspur', state: 'Chhattisgarh', region: 'MP' },
  // Northeast India (All 8 States)
  { label: 'Guwahati, AS', city: 'Guwahati', state: 'Assam', region: 'Northeast' },
  { label: 'Dibrugarh, AS', city: 'Dibrugarh', state: 'Assam', region: 'Northeast' },
  { label: 'Shillong, ML', city: 'Shillong', state: 'Meghalaya', region: 'Northeast' },
  { label: 'Imphal, MN', city: 'Imphal', state: 'Manipur', region: 'Northeast' },
  { label: 'Agartala, TR', city: 'Agartala', state: 'Tripura', region: 'Northeast' },
  { label: 'Aizawl, MZ', city: 'Aizawl', state: 'Mizoram', region: 'Northeast' },
  { label: 'Kohima, NL', city: 'Kohima', state: 'Nagaland', region: 'Northeast' },
  { label: 'Itanagar, AR', city: 'Itanagar', state: 'Arunachal Pradesh', region: 'Northeast' },
  { label: 'Gangtok, SK', city: 'Gangtok', state: 'Sikkim', region: 'Northeast' },
];

export const DEFAULT_CITY_OPTION: IndianCityOption = ALL_INDIA_CITIES[0]; // Gwalior, MP

export interface EncyclopediaFilterState {
  query: string;
  letter: string; // 'All' | 'A'..'Z'
  category: 'All 8 Categories' | EncyclopediaCategory;
  region: 'All' | Exclude<EncyclopediaRegion, 'All India'>;
  bodyGoal?: 'All' | BodyGoalTag;
  workoutTiming?: WorkoutTimingFilter;
  activeActivityId?: FitnessActivityId;
  rareOnly?: boolean;
  vegOnly?: boolean;
}

export function getPrimarySortLetter(foodName: string): string {
  const cleaned = foodName.trim().toUpperCase();
  const match = cleaned.match(/[A-Z]/);
  return match ? match[0] : '#';
}

export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[()/,·\-_'"`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Phonetic & spelling-variant normalizer tailored to Indian Hinglish & English foods:
 * - Maps common vowel swaps (ea/ee/ie -> i, oo/ou -> u, aa -> a)
 * - Collapses double consonants (corrinder -> corinder, brocoli == broccoli, bananna -> banana)
 * - Preserves Devanagari Unicode characters cleanly
 */
export function phoneticNormalizeToken(token: string): string {
  const cleaned = normalizeSearchText(token);
  if (!cleaned) return '';
  if (/[^\x00-\x7F]/.test(cleaned)) {
    return cleaned.replace(/\s+/g, '');
  }
  return cleaned
    .replace(/\s+/g, '')
    .replace(/ph/g, 'f')
    .replace(/ea|ee|ie/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/([a-z])\1+/g, '$1');
}

/**
 * Bounded Damerau-Levenshtein (Optimal String Alignment) edit distance.
 * Treats single insertions, deletions, substitutions, and adjacent transpositions as 1 edit.
 */
export function boundedEditDistance(a: string, b: string, maxDist: number): number {
  if (a === b) return 0;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const dp: number[][] = Array.from({ length: lenA + 1 }, () =>
    new Array<number>(lenB + 1).fill(0),
  );
  for (let i = 0; i <= lenA; i++) dp[i][0] = i;
  for (let j = 0; j <= lenB; j++) dp[0][j] = j;

  for (let i = 1; i <= lenA; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[lenA][lenB];
}

/**
 * Computes a positive relevance score if `item` matches `rawQuery` (supporting English,
 * Hinglish, Hindi Devanagari, phonetic vowel swaps like beatroot/amrud, and typos like corrinder).
 * Returns 0 when no match.
 */
export function scoreFoodSearchMatch(item: FoodEncyclopediaItem, rawQuery: string): number {
  const normQuery = normalizeSearchText(rawQuery);
  if (!normQuery) return 1;

  const compactQuery = normQuery.replace(/\s+/g, '');
  const phoneticQuery = phoneticNormalizeToken(normQuery);

  const primaryStrings = [
    item.foodName,
    item.regionalName,
    item.brandName ?? '',
    ...(item.searchAliases ?? []),
  ]
    .map(normalizeSearchText)
    .filter(Boolean);

  let bestPhraseScore = 0;

  for (const entry of primaryStrings) {
    const compactEntry = entry.replace(/\s+/g, '');
    if (entry === normQuery || compactEntry === compactQuery) {
      bestPhraseScore = Math.max(bestPhraseScore, 100);
      continue;
    }
    if (entry.startsWith(normQuery) || compactEntry.startsWith(compactQuery)) {
      bestPhraseScore = Math.max(bestPhraseScore, 88);
      continue;
    }
    if (entry.includes(normQuery) || compactEntry.includes(compactQuery)) {
      bestPhraseScore = Math.max(bestPhraseScore, 76);
      continue;
    }

    const phoneticEntry = phoneticNormalizeToken(entry);
    if (phoneticQuery.length >= 3 && phoneticEntry) {
      if (phoneticEntry === phoneticQuery) {
        bestPhraseScore = Math.max(bestPhraseScore, 86);
        continue;
      }
      if (phoneticQuery.length >= 4 && phoneticEntry.includes(phoneticQuery)) {
        bestPhraseScore = Math.max(bestPhraseScore, 70);
        continue;
      }
    }

    // Whole-phrase fuzzy match for typos (strictly guarded so short words like chilli/cheeni never collide)
    if (compactQuery.length >= 4 && compactEntry.length >= 4 && compactQuery[0] === compactEntry[0]) {
      const maxDist = compactQuery.length >= 7 ? 2 : 1;
      const rawDist = boundedEditDistance(compactQuery, compactEntry, maxDist);
      if (rawDist <= maxDist && (compactQuery.length >= 5 || compactQuery.slice(0, 2) === compactEntry.slice(0, 2))) {
        bestPhraseScore = Math.max(bestPhraseScore, 62 - rawDist * 6);
        continue;
      }
      if (phoneticQuery.length >= 6 && phoneticEntry.length >= 6 && phoneticQuery[0] === phoneticEntry[0]) {
        const phDist = boundedEditDistance(phoneticQuery, phoneticEntry, maxDist);
        if (phDist <= maxDist) {
          bestPhraseScore = Math.max(bestPhraseScore, 58 - phDist * 6);
        }
      }
    }
  }

  if (bestPhraseScore > 0) return bestPhraseScore;

  // Token-level matching across primary words + secondary metadata (category, region, benefits)
  const primaryWords = Array.from(
    new Set(
      primaryStrings
        .flatMap((s) => s.split(' '))
        .filter((w) => w.length >= 2),
    ),
  );
  const primaryWordPhonetics = primaryWords.map((w) => ({
    raw: w,
    phonetic: phoneticNormalizeToken(w),
  }));

  const secondaryHaystack = normalizeSearchText(
    [item.category, item.region, ...item.foodBenefits].join(' '),
  );

  const tokens = normQuery.split(' ').filter(Boolean);
  let totalTokenScore = 0;

  for (const tok of tokens) {
    const phTok = phoneticNormalizeToken(tok);
    let tokenBest = 0;

    for (const pw of primaryWordPhonetics) {
      if (pw.raw === tok) {
        tokenBest = Math.max(tokenBest, 84);
        break;
      }
      if (pw.raw.startsWith(tok) || (tok.length >= 4 && pw.raw.includes(tok))) {
        tokenBest = Math.max(tokenBest, 66);
        continue;
      }
      if (phTok.length >= 3 && pw.phonetic === phTok) {
        tokenBest = Math.max(tokenBest, 74);
        continue;
      }
      if (phTok.length >= 4 && pw.phonetic.includes(phTok)) {
        tokenBest = Math.max(tokenBest, 54);
        continue;
      }
      if (tok.length >= 4 && pw.raw.length >= 3 && tok[0] === pw.raw[0]) {
        const maxDist = tok.length >= 7 ? 2 : 1;
        if (maxDist === 2 && pw.raw.length < 5) continue;
        const dRaw = boundedEditDistance(tok, pw.raw, maxDist);
        if (dRaw <= maxDist && (tok.length >= 5 || tok.slice(0, 2) === pw.raw.slice(0, 2))) {
          tokenBest = Math.max(tokenBest, 46 - dRaw * 6);
          continue;
        }
        if (phTok.length >= 6 && pw.phonetic.length >= 6 && phTok[0] === pw.phonetic[0]) {
          const dPh = boundedEditDistance(phTok, pw.phonetic, maxDist);
          if (dPh <= maxDist) {
            tokenBest = Math.max(tokenBest, 42 - dPh * 6);
          }
        }
      }
    }

    if (tokenBest === 0 && tok.length >= 4 && secondaryHaystack.includes(tok)) {
      tokenBest = 18;
    }

    if (tokenBest === 0) {
      return 0;
    }
    totalTokenScore += tokenBest;
  }

  return Math.round(totalTokenScore / tokens.length);
}

export function filterEncyclopediaFoods(
  items: FoodEncyclopediaItem[],
  filters: EncyclopediaFilterState,
): FoodEncyclopediaItem[] {
  const q = filters.query.trim();

  const scored: Array<{ item: FoodEncyclopediaItem; score: number }> = [];

  for (const item of items) {
    if (filters.category !== 'All 8 Categories' && item.category !== filters.category) {
      continue;
    }

    if (filters.region !== 'All' && item.region !== filters.region) {
      continue;
    }

    if (
      filters.bodyGoal &&
      filters.bodyGoal !== 'All' &&
      !doesFoodMatchBodyGoal(item, filters.bodyGoal)
    ) {
      continue;
    }

    if (
      filters.workoutTiming &&
      filters.workoutTiming !== 'All' &&
      !doesFoodMatchWorkoutTiming(item, filters.workoutTiming, filters.activeActivityId)
    ) {
      continue;
    }

    if (filters.rareOnly && !item.isRareRegional) {
      continue;
    }

    if (filters.vegOnly && !item.isVeg) {
      continue;
    }

    if (filters.letter && filters.letter !== 'All') {
      const target = filters.letter.toUpperCase();
      const primaryLetter = getPrimarySortLetter(item.foodName);
      const aliasStarts = (item.searchAliases ?? []).some(
        (alias) => getPrimarySortLetter(alias) === target,
      );
      if (primaryLetter !== target && !aliasStarts) {
        continue;
      }
    }

    const score = q ? scoreFoodSearchMatch(item, q) : 1;
    if (score <= 0) continue;

    scored.push({ item, score });
  }

  if (q) {
    const topScore = scored.reduce((max, entry) => Math.max(max, entry.score), 0);
    const filteredScored =
      topScore >= 70 ? scored.filter((entry) => entry.score >= 45) : scored;

    return filteredScored
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.item.foodName.localeCompare(b.item.foodName);
      })
      .map((entry) => entry.item);
  }

  return scored
    .sort((a, b) => a.item.foodName.localeCompare(b.item.foodName))
    .map((entry) => entry.item);
}

export interface AdjustedFoodNutrition {
  grams: number;
  servingDescription: string;
  servingSummaryLine: string;
  calories: number;
  protein: number;
  carbs: number;
  totalFat: number;
  saturatedFat: number;
  fiber: number;
  totalSugar: number;
  addedSugar: number;
  calcium: number;
  iron: number;
  magnesium: number;
  potassium: number;
  sodium: number;
  prepComparisonNote: string | null;
}

export interface MineralBarMetric {
  key: 'iron' | 'calcium' | 'magnesium' | 'potassium' | 'sodium';
  label: string;
  value: number;
  unit: 'mg';
  dailyTarget: number;
  percentDv: number;
  barWidthPercent: number;
  tone: 'emerald' | 'amber' | 'rose';
}

const SALAD_VEG_KEYWORDS = [
  'cucumber',
  'kheera',
  'carrot',
  'gajar',
  'radish',
  'mooli',
  'beetroot',
  'chukandar',
  'tomato',
  'tamatar',
  'onion',
  'pyaz',
  'coriander',
  'dhaniya',
  'mint',
  'pudina',
  'cabbage',
  'patta gobhi',
  'lemon',
  'nimbu',
  'capsicum',
  'shimla',
  'lettuce',
];

const RAW_GRAIN_OR_FLOUR_KEYWORDS = ['raw', 'flour', 'atta', 'dry', 'uncooked'];

/**
 * Automatically selects the most natural default preparation method:
 * - Fresh fruits, dry fruits & seeds, salad vegetables, and raw flours -> 'Raw'
 * - Dals, rotis, cooked sabzis, and state dishes -> 'Cooked'
 */
export function getSmartDefaultCookingMethod(item: FoodEncyclopediaItem): CookingMethodOption {
  if (item.category === 'Fruits (Phal)' || item.category === 'Dry Fruits & Seeds') {
    return 'Raw';
  }

  const combined = `${item.foodName} ${item.regionalName} ${(item.searchAliases ?? []).join(' ')}`.toLowerCase();

  if (item.category === 'Vegetables (Sabzi)') {
    if (SALAD_VEG_KEYWORDS.some((kw) => combined.includes(kw))) {
      return 'Raw';
    }
    return item.defaultCookingMethod === 'Raw' ? 'Raw' : 'Cooked';
  }

  if (item.category === 'Grains & Roti') {
    if (RAW_GRAIN_OR_FLOUR_KEYWORDS.some((kw) => combined.includes(kw))) {
      return 'Raw';
    }
    if (combined.includes('ghee')) {
      return 'With Ghee';
    }
    return 'Cooked';
  }

  if (item.category === 'Dal & Pulses' || item.category === 'State Foods') {
    if (combined.includes('ghee') || combined.includes('bafla')) {
      return item.defaultCookingMethod === 'With Ghee' ? 'With Ghee' : 'Cooked';
    }
    return 'Cooked';
  }

  if (item.category === 'Dairy' || item.category === 'Packaged & Grocery') {
    return item.defaultCookingMethod;
  }

  return item.defaultCookingMethod;
}

export function getVerifiedSourceBadge(item: FoodEncyclopediaItem): string {
  if (item.brandName) {
    return 'Verified Brand Nutrition Label';
  }
  return 'ICMR-NIN Food Composition Table';
}

export function getServingDisplayLabel(size: ServingSizeOption): string {
  if (size === '100g') return '100g';
  if (size === '1 Bowl') return '1 Katori / Bowl';
  return '1 Piece / Plate';
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function computeAdjustedNutrition(
  item: FoodEncyclopediaItem,
  servingSize: ServingSizeOption,
  cookingMethod: CookingMethodOption,
): AdjustedFoodNutrition {
  const grams =
    servingSize === '100g'
      ? 100
      : servingSize === '1 Bowl'
        ? item.bowlGrams
        : item.pieceGrams;

  const scale = grams / 100;
  const baselineMethod = item.defaultCookingMethod;
  const combinedName = `${item.foodName} ${item.regionalName}`.toLowerCase();
  const isRawDryFlourOrGrain =
    item.category === 'Grains & Roti' &&
    RAW_GRAIN_OR_FLOUR_KEYWORDS.some((kw) => combinedName.includes(kw));

  // Relative nutritional deltas per 100g from the item's baseline preparation
  let densityFactor = 1;
  let extraFatPer100g = 0;
  let extraSatFatPer100g = 0;
  let extraSodiumPer100g = 0;
  let prepComparisonNote: string | null = null;

  const methodRank: Record<CookingMethodOption, number> = {
    Raw: 0,
    Boiled: 1,
    Cooked: 2,
    'With Ghee': 3,
    Fried: 4,
  };

  if (cookingMethod !== baselineMethod) {
    if (isRawDryFlourOrGrain && cookingMethod === 'Cooked') {
      // Raw dry atta (~341 kcal/100g) hydrated into plain tawa roti (~297 kcal/100g)
      densityFactor = 0.87;
      extraSodiumPer100g = 65;
      prepComparisonNote = 'Hydrated & dry-roasted on tawa (similar to plain phulka roti per 100g)';
    } else if (isRawDryFlourOrGrain && cookingMethod === 'Boiled') {
      densityFactor = 0.72;
      extraSodiumPer100g = 40;
      prepComparisonNote = 'Water-absorbed boiled preparation lowers calorie density per 100g';
    } else if (isRawDryFlourOrGrain && cookingMethod === 'With Ghee') {
      densityFactor = 0.87;
      extraFatPer100g = 5.2;
      extraSatFatPer100g = 3.2;
      extraSodiumPer100g = 80;
      prepComparisonNote = 'Tawa-cooked with ~1 tsp desi ghee (+47 kcal & +5.2g fat per 100g)';
    } else if (isRawDryFlourOrGrain && cookingMethod === 'Fried') {
      densityFactor = 0.92;
      extraFatPer100g = 11.5;
      extraSatFatPer100g = 2.8;
      extraSodiumPer100g = 160;
      prepComparisonNote = 'Deep-fried preparation (like poori/paratha) adds ~104 kcal from oil per 100g';
    } else if (cookingMethod === 'Raw') {
      // Moving from a cooked baseline back to raw strips added cooking oil/tadka sodium
      if (methodRank[baselineMethod] >= 2) {
        extraFatPer100g = -Math.min(item.totalFat * 0.45, baselineMethod === 'With Ghee' ? 5.0 : 2.2);
        extraSatFatPer100g = -Math.min(item.saturatedFat * 0.45, baselineMethod === 'With Ghee' ? 3.0 : 0.4);
        extraSodiumPer100g = -Math.min(item.sodium * 0.5, 110);
        prepComparisonNote = 'Unprocessed raw baseline with zero added oil, ghee, or tadka salt';
      }
    } else if (cookingMethod === 'Boiled') {
      if (baselineMethod === 'Raw') {
        densityFactor = item.category === 'Vegetables (Sabzi)' ? 0.94 : 0.92;
        extraSodiumPer100g = 35;
        prepComparisonNote = 'Steamed / boiled in water with zero added oil';
      } else {
        extraFatPer100g = -Math.min(item.totalFat * 0.4, baselineMethod === 'Fried' ? 8.0 : 2.0);
        extraSatFatPer100g = -Math.min(item.saturatedFat * 0.4, baselineMethod === 'With Ghee' ? 2.8 : 0.4);
        extraSodiumPer100g = -Math.min(item.sodium * 0.35, 80);
        prepComparisonNote = 'Oil-free boiled preparation cuts added cooking fat';
      }
    } else if (cookingMethod === 'Cooked') {
      if (baselineMethod === 'Raw' || baselineMethod === 'Boiled') {
        extraFatPer100g = 2.6;
        extraSatFatPer100g = 0.4;
        extraSodiumPer100g = 120;
        prepComparisonNote = 'Home-style light tadka/sauté (+23 kcal & +2.6g oil per 100g)';
      } else if (baselineMethod === 'With Ghee') {
        extraFatPer100g = -Math.min(item.totalFat * 0.35, 3.8);
        extraSatFatPer100g = -Math.min(item.saturatedFat * 0.45, 2.3);
        prepComparisonNote = 'Plain cooked without added ghee topping';
      } else if (baselineMethod === 'Fried') {
        extraFatPer100g = -Math.min(item.totalFat * 0.45, 7.5);
        extraSatFatPer100g = -Math.min(item.saturatedFat * 0.4, 2.0);
        prepComparisonNote = 'Pan-cooked instead of deep-fried reduces oil absorption';
      }
    } else if (cookingMethod === 'With Ghee') {
      extraFatPer100g = baselineMethod === 'Cooked' ? 4.8 : 5.4;
      extraSatFatPer100g = 3.1;
      extraSodiumPer100g = baselineMethod === 'Raw' ? 95 : 25;
      prepComparisonNote = 'Finished with ~1 tsp pure cow ghee (+45 kcal & +3.1g sat. fat per 100g)';
    } else if (cookingMethod === 'Fried') {
      extraFatPer100g = baselineMethod === 'Cooked' ? 9.5 : 11.2;
      extraSatFatPer100g = 2.6;
      extraSodiumPer100g = baselineMethod === 'Raw' ? 180 : 90;
      prepComparisonNote = 'Deep-fried preparation increases oil fat & calories significantly';
    }
  } else if (combinedName.includes('wheat flour') || combinedName.includes('phulka') || combinedName.includes('ghee roti')) {
    prepComparisonNote =
      'Tip: Switch between Raw, Cooked & With Ghee to compare Atta (~341 kcal) vs Tawa Roti (~297 kcal) vs Ghee Roti (~342 kcal)';
  }

  const baseProtein = Math.max(0, item.protein * densityFactor);
  const baseCarbs = Math.max(0, item.carbs * densityFactor);
  const baseFiber = Math.max(0, item.fiber * densityFactor);
  const baseTotalSugar = Math.max(0, item.totalSugar * densityFactor);
  const baseAddedSugar = Math.max(0, item.addedSugar * densityFactor);
  const baseFat = Math.max(0, item.totalFat * densityFactor + extraFatPer100g);
  const baseSatFat = Math.min(
    baseFat,
    Math.max(0, item.saturatedFat * densityFactor + extraSatFatPer100g),
  );
  const baseCalories = Math.max(
    0,
    item.calories * densityFactor + extraFatPer100g * 9,
  );

  const servingDescription =
    servingSize === '100g'
      ? '100g'
      : servingSize === '1 Bowl'
        ? `1 Katori / Bowl (~${item.bowlGrams}g)`
        : `${item.pieceLabel} (~${item.pieceGrams}g)`;

  const shortServing =
    servingSize === '100g'
      ? '100g'
      : servingSize === '1 Bowl'
        ? '1 Katori'
        : item.pieceLabel;

  return {
    grams,
    servingDescription,
    servingSummaryLine: `${cookingMethod} · ${shortServing}`,
    calories: Math.round(baseCalories * scale),
    protein: round1(baseProtein * scale),
    carbs: round1(baseCarbs * scale),
    totalFat: round1(baseFat * scale),
    saturatedFat: round1(baseSatFat * scale),
    fiber: round1(baseFiber * scale),
    totalSugar: round1(baseTotalSugar * scale),
    addedSugar: round1(baseAddedSugar * scale),
    calcium: Math.round(item.calcium * densityFactor * scale),
    iron: round1(item.iron * densityFactor * scale),
    magnesium: Math.round(item.magnesium * densityFactor * scale),
    potassium: Math.round(item.potassium * densityFactor * scale),
    sodium: Math.round(Math.max(0, (item.sodium * densityFactor + extraSodiumPer100g) * scale)),
    prepComparisonNote,
  };
}

export function computeMineralProgressBars(nutrition: AdjustedFoodNutrition): MineralBarMetric[] {
  const build = (
    key: MineralBarMetric['key'],
    label: string,
    value: number,
    dailyTarget: number,
    isLimitMetric = false,
  ): MineralBarMetric => {
    const percentDv = Math.round((value / dailyTarget) * 100);
    const barWidthPercent = Math.min(100, Math.max(value > 0 ? 4 : 0, percentDv));
    let tone: MineralBarMetric['tone'] = 'emerald';
    if (isLimitMetric) {
      tone = percentDv >= 30 ? 'rose' : percentDv >= 15 ? 'amber' : 'emerald';
    }
    return {
      key,
      label,
      value,
      unit: 'mg',
      dailyTarget,
      percentDv,
      barWidthPercent,
      tone,
    };
  };

  return [
    build('iron', 'Iron', nutrition.iron, 19),
    build('calcium', 'Calcium', nutrition.calcium, 1000),
    build('magnesium', 'Magnesium', nutrition.magnesium, 400),
    build('potassium', 'Potassium', nutrition.potassium, 3500),
    build('sodium', 'Sodium', nutrition.sodium, 2000, true),
  ];
}

export function inferCurrentMealType(now = new Date()): LoggedMeal['mealType'] {
  const hour = now.getHours();
  if (hour >= 5 && hour < 11) return 'Breakfast';
  if (hour >= 11 && hour < 16) return 'Lunch';
  if (hour >= 16 && hour < 19) return 'Snack';
  return 'Dinner';
}

export function computeEncyclopediaHealthScore(item: FoodEncyclopediaItem, method: CookingMethodOption): number {
  let score = 8.4;
  if (item.category === 'Vegetables (Sabzi)' || item.category === 'Fruits (Phal)' || item.category === 'Dal & Pulses') {
    score = 9.2;
  } else if (item.category === 'Dry Fruits & Seeds' || item.category === 'Grains & Roti') {
    score = 8.7;
  } else if (item.category === 'Packaged & Grocery') {
    score = item.addedSugar > 10 || item.sodium > 600 ? 5.6 : 7.4;
  }
  if (item.fiber >= 5) score += 0.3;
  if (item.protein >= 12) score += 0.3;
  if (item.addedSugar >= 20) score -= 1.8;
  if (method === 'Fried') score -= 1.3;
  if (method === 'With Ghee') score -= 0.2;
  if (method === 'Raw' && (item.category === 'Vegetables (Sabzi)' || item.category === 'Fruits (Phal)')) {
    score += 0.2;
  }
  return Math.max(3.5, Math.min(9.9, round1(score)));
}

export function computeEncyclopediaHealthScore100(
  item: FoodEncyclopediaItem,
  method: CookingMethodOption,
): number {
  return Math.round(computeEncyclopediaHealthScore(item, method) * 10);
}

export function encyclopediaItemToLoggedMeal(
  item: FoodEncyclopediaItem,
  servingSize: ServingSizeOption = '1 Bowl',
  cookingMethod: CookingMethodOption = item.defaultCookingMethod,
  fallbackPhotoUrl?: string,
  now = new Date(),
): Omit<LoggedMeal, 'id'> {
  const adjusted = computeAdjustedNutrition(item, servingSize, cookingMethod);
  const healthScore = computeEncyclopediaHealthScore(item, cookingMethod);
  const timeLabel = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const displayTitle = item.brandName ? `${item.foodName} (${item.brandName})` : item.foodName;

  return {
    name: displayTitle,
    dishNames: [item.foodName, item.regionalName].filter(Boolean),
    mealType: inferCurrentMealType(now),
    calories: adjusted.calories,
    protein: adjusted.protein,
    carbs: adjusted.carbs,
    fats: adjusted.totalFat,
    micronutrients: {
      fiber: adjusted.fiber,
      addedSugarG: adjusted.addedSugar,
      calciumMg: adjusted.calcium,
      ironMg: adjusted.iron,
      potassiumMg: adjusted.potassium,
      sodiumMg: adjusted.sodium,
    },
    healthScore,
    healthLabel:
      healthScore >= 8.5
        ? 'ICMR-NIN Nutrient-Dense Choice'
        : healthScore >= 7
          ? 'Balanced Indian Food Choice'
          : 'Enjoy Mindfully in Moderate Portions',
    thumbnailUrl: fallbackPhotoUrl || item.photoUrl,
    time: timeLabel,
    items: [
      {
        name: `${item.foodName} (${cookingMethod})`,
        portion: adjusted.servingDescription,
        calories: adjusted.calories,
        protein: adjusted.protein,
      },
    ],
    bodyBenefits: item.foodBenefits,
    smartTip: item.considerations[0] || `Logged from ${item.source}.`,
    strengths: item.foodBenefits,
    gaps: item.considerations,
    wellnessNote: `${item.source} · Vitamins: ${item.vitamins.length > 0 ? item.vitamins.join(', ') : 'Trace'}`,
  };
}
