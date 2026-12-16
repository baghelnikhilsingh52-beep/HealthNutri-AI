import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData';
import type {
  BodyGoalTag,
  DayOfWeekKey,
  DietPreference,
  FoodEncyclopediaItem,
  MealSlotId,
  PlannedMealSlot,
  WeeklyMealPlanState,
} from '../types/nutriscan';
import { filterEncyclopediaFoods } from './foodEncyclopediaEngine';
import { MEAL_SLOT_DEFINITIONS } from './mealPlannerEngine';

export type PantryGroupId =
  | 'atta_flours'
  | 'rice_poha_suji'
  | 'dals_pulses'
  | 'soya_paneer_dairy'
  | 'dry_fruits_seeds'
  | 'dry_vegetables'
  | 'masale_chilli_potato'
  | 'fresh_vegetables'
  | 'fruits';

export type KitchenMealFilterId =
  | 'all'
  | 'breakfast'
  | 'lunch'
  | 'evening_snack'
  | 'light_dinner'
  | 'high_protein';

export type CookingStyleBadge = 'Low Oil' | 'Steamed' | 'Tawa Roasted' | 'One-Pot';

export interface PantryIngredientOption {
  id: string;
  label: string;
  hinglishHint: string;
  group: PantryGroupId;
  iconKey:
    | 'wheat'
    | 'rice'
    | 'poha'
    | 'oats'
    | 'besan'
    | 'millets'
    | 'dal'
    | 'soya'
    | 'paneer'
    | 'milk'
    | 'curd'
    | 'sprouts'
    | 'eggs'
    | 'greens'
    | 'tomato_onion'
    | 'gourd'
    | 'root'
    | 'potato'
    | 'banana'
    | 'fruit'
    | 'dry_fruits'
    | 'dry_veg'
    | 'spice';
  keywords: string[];
  requiresEggOrNonVeg?: boolean;
}

export interface PantryGroupMeta {
  id: PantryGroupId;
  title: string;
  subtitle: string;
}

export interface KitchenMealFilterOption {
  id: KitchenMealFilterId;
  label: string;
}

export interface KitchenRecipeItem {
  id: string;
  titleEnglish: string;
  titleHindi: string;
  prepCookTime: string;
  cookingStyle: CookingStyleBadge;
  mealTypes: Exclude<KitchenMealFilterId, 'all'>[];
  suggestedSlotId: MealSlotId;
  dietTag: 'veg' | 'egg' | 'non_veg';
  usedIngredients: string[];
  missingIngredients: string[];
  steps: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  bodySystems: BodyGoalTag[];
  bestTimeToEat: string;
  nutritionNote: string;
  photoUrl: string;
  youtubeUrl: string;
  isLiveAi?: boolean;
}

export interface KitchenSubstituteAlternative {
  name: string;
  hindiName: string;
  whyBetter: string;
  macroDiffBadges: string[];
  usageTip: string;
  buyQuery: string;
  caloriesDeltaLabel: string;
  fiberDeltaLabel: string;
}

export interface KitchenSubstituteGuide {
  id: string;
  originalIngredient: string;
  originalHindi: string;
  originalSummary: string;
  alternatives: KitchenSubstituteAlternative[];
  isLiveAi?: boolean;
}

const RECIPE_PHOTOS = {
  thali: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=480&h=320&fit=crop&auto=format&q=80',
  roti: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=480&h=320&fit=crop&auto=format&q=80',
  dal: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=480&h=320&fit=crop&auto=format&q=80',
  poha: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=480&h=320&fit=crop&auto=format&q=80',
  oats: 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=480&h=320&fit=crop&auto=format&q=80',
  paneer: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=480&h=320&fit=crop&auto=format&q=80',
  dosa: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=480&h=320&fit=crop&auto=format&q=80',
  rice: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=480&h=320&fit=crop&auto=format&q=80',
  salad: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=480&h=320&fit=crop&auto=format&q=80',
  almonds: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=480&h=320&fit=crop&auto=format&q=80',
  yogurt: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=480&h=320&fit=crop&auto=format&q=80',
  south: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=480&h=320&fit=crop&auto=format&q=80',
} as const;

export function buildYoutubeRecipeUrl(titleEnglish: string): string {
  const q = `${titleEnglish.replace(/\+/g, ' ').trim()} healthy Indian recipe`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

export function resolveRecipePhotoUrl(titleEnglish: string, explicit?: string): string {
  if (explicit && /^https:\/\/images\.unsplash\.com\//.test(explicit)) return explicit;
  const lower = titleEnglish.toLowerCase();
  if (/poha|upma|chaat|bhel|papad/.test(lower)) return RECIPE_PHOTOS.poha;
  if (/oats|daliya|porridge|parfait|malt|bowl/.test(lower)) return RECIPE_PHOTOS.oats;
  if (/chilla|dosa|uttapam|akki roti|idli/.test(lower)) return RECIPE_PHOTOS.dosa;
  if (/paneer|bhurji|egg/.test(lower)) return RECIPE_PHOTOS.paneer;
  if (/khichdi|dal|rajma|chana|soya/.test(lower)) return RECIPE_PHOTOS.dal;
  if (/pulao|rice|chawal/.test(lower)) return RECIPE_PHOTOS.rice;
  if (/makhana|dry fruit|badam|peanut/.test(lower)) return RECIPE_PHOTOS.almonds;
  if (/roti|paratha|bhakri|tikki/.test(lower)) return RECIPE_PHOTOS.roti;
  if (/salad|kachumber/.test(lower)) return RECIPE_PHOTOS.salad;
  if (/dahi|curd|chaas/.test(lower)) return RECIPE_PHOTOS.yogurt;
  return RECIPE_PHOTOS.thali;
}

export const PANTRY_GROUPS: PantryGroupMeta[] = [
  {
    id: 'atta_flours',
    title: 'Atta & Flours',
    subtitle: 'Wheat chakki, multigrain, besan, millets, sattu & rice flour',
  },
  {
    id: 'rice_poha_suji',
    title: 'Rice, Poha & Suji',
    subtitle: 'Chawal, poha, suji rava, oats & broken wheat daliya',
  },
  {
    id: 'dals_pulses',
    title: 'Dals & Chana/Rajma',
    subtitle: 'Moong, toor, masoor, chana, rajma, chole & kala chana',
  },
  {
    id: 'soya_paneer_dairy',
    title: 'Soya & Paneer/Dairy',
    subtitle: 'Soya chunks/granules, fresh paneer, curd, milk & eggs',
  },
  {
    id: 'dry_fruits_seeds',
    title: 'Dry Fruits & Seeds',
    subtitle: 'Badam, makhana, kishmish, peanuts, dates, chia & flax seeds',
  },
  {
    id: 'dry_vegetables',
    title: 'Dry Vegetables',
    subtitle: 'Kasuri methi, mangodi, urad badi, dried pudina, ker-sangri & papad',
  },
  {
    id: 'masale_chilli_potato',
    title: 'Potato, Green/Red Chilli & Indian Masale',
    subtitle: 'Aloo, green/red chilli, haldi, jeera, dhaniya, garam masala & ginger-garlic',
  },
  {
    id: 'fresh_vegetables',
    title: 'Fresh Vegetables',
    subtitle: 'Palak, methi, tamatar-pyaz, lauki, bhindi, gajar, beetroot & gobhi',
  },
  {
    id: 'fruits',
    title: 'Fruits',
    subtitle: 'Banana, apple, papaya, guava, pomegranate, orange & lemon',
  },
];

export const PANTRY_INGREDIENTS: PantryIngredientOption[] = [
  // 1. Atta & Flours
  {
    id: 'atta',
    label: 'Chakki / Multigrain Atta',
    hinglishHint: 'Whole wheat & multigrain atta',
    group: 'atta_flours',
    iconKey: 'wheat',
    keywords: ['atta', 'whole wheat', 'multigrain', 'gehun', 'roti', 'phulka', 'chapati'],
  },
  {
    id: 'besan',
    label: 'Besan (Gram Flour)',
    hinglishHint: 'Besan chilla / kadhi / missi',
    group: 'atta_flours',
    iconKey: 'besan',
    keywords: ['besan', 'gram flour', 'chana flour', 'chilla', 'cheela'],
  },
  {
    id: 'millets',
    label: 'Bajra / Jowar / Ragi Atta',
    hinglishHint: 'Bajra, jowar, ragi, makki, sattu',
    group: 'atta_flours',
    iconKey: 'millets',
    keywords: ['millet', 'millets', 'bajra', 'jowar', 'ragi', 'nachni', 'makki', 'sattu'],
  },
  {
    id: 'rice_flour',
    label: 'Rice Flour & Sattu',
    hinglishHint: 'Chawal atta / chana sattu',
    group: 'atta_flours',
    iconKey: 'wheat',
    keywords: ['rice flour', 'chawal ka atta', 'sattu', 'akki roti'],
  },

  // 2. Rice, Poha & Suji
  {
    id: 'rice',
    label: 'Rice (White / Brown)',
    hinglishHint: 'Chawal / steamed / leftover rice',
    group: 'rice_poha_suji',
    iconKey: 'rice',
    keywords: ['rice', 'chawal', 'basmati', 'bacha hua chawal', 'brown rice', 'khichdi'],
  },
  {
    id: 'poha',
    label: 'Poha',
    hinglishHint: 'Flattened rice / Indori poha',
    group: 'rice_poha_suji',
    iconKey: 'poha',
    keywords: ['poha', 'chivda', 'flattened rice', 'indori poha'],
  },
  {
    id: 'suji_rava',
    label: 'Suji / Rava',
    hinglishHint: 'Semolina for upma, chilla, idli',
    group: 'rice_poha_suji',
    iconKey: 'oats',
    keywords: ['suji', 'sooji', 'rava', 'semolina', 'upma'],
  },
  {
    id: 'oats',
    label: 'Oats & Daliya',
    hinglishHint: 'Rolled oats / broken wheat',
    group: 'rice_poha_suji',
    iconKey: 'oats',
    keywords: ['oats', 'rolled oats', 'masala oats', 'daliya', 'dalia'],
  },

  // 3. Dals & Chana/Rajma
  {
    id: 'dal',
    label: 'Dal (Moong/Toor/Masoor)',
    hinglishHint: 'Yellow moong, sabut moong, toor, masoor, chana dal',
    group: 'dals_pulses',
    iconKey: 'dal',
    keywords: ['dal', 'moong', 'toor', 'arhar', 'chana dal', 'masoor', 'urad', 'lentil', 'khichdi'],
  },
  {
    id: 'rajma_chole',
    label: 'Rajma / Kabuli Chole / Lobia',
    hinglishHint: 'Kidney beans, chickpeas, lobia',
    group: 'dals_pulses',
    iconKey: 'dal',
    keywords: ['rajma', 'chole', 'kabuli chana', 'lobia', 'dried matar'],
  },
  {
    id: 'sprouts_peanuts',
    label: 'Kala Chana & Sprouts',
    hinglishHint: 'Ankurit moong / desi kala chana',
    group: 'dals_pulses',
    iconKey: 'sprouts',
    keywords: ['sprouts', 'ankurit', 'kala chana', 'desi chana', 'chana'],
  },

  // 4. Soya & Paneer/Dairy
  {
    id: 'soya_chunks',
    label: 'Soya Chunks / Granules',
    hinglishHint: 'Nutrela / soya badi / keema',
    group: 'soya_paneer_dairy',
    iconKey: 'soya',
    keywords: ['soya', 'soya chunks', 'soya granules', 'nutrela', 'soya badi', 'soy'],
  },
  {
    id: 'paneer',
    label: 'Paneer',
    hinglishHint: 'Fresh malai / low-fat paneer',
    group: 'soya_paneer_dairy',
    iconKey: 'paneer',
    keywords: ['paneer', 'cottage cheese', 'chenna'],
  },
  {
    id: 'curd',
    label: 'Curd (Dahi / Chaas)',
    hinglishHint: 'Homemade dahi / hung curd / buttermilk',
    group: 'soya_paneer_dairy',
    iconKey: 'curd',
    keywords: ['curd', 'dahi', 'yogurt', 'raita', 'chaas', 'buttermilk', 'hung curd'],
  },
  {
    id: 'milk',
    label: 'Milk (Doodh)',
    hinglishHint: 'Toned / cow milk',
    group: 'soya_paneer_dairy',
    iconKey: 'milk',
    keywords: ['milk', 'doodh', 'toned milk', 'cow milk'],
  },
  {
    id: 'eggs',
    label: 'Eggs',
    hinglishHint: 'Boiled / bhurji / omelette',
    group: 'soya_paneer_dairy',
    iconKey: 'eggs',
    keywords: ['egg', 'eggs', 'anda', 'omelette', 'egg bhurji'],
    requiresEggOrNonVeg: true,
  },

  // 5. Dry Fruits & Seeds
  {
    id: 'dry_fruits_seeds',
    label: 'Badam, Walnuts, Kishmish & Seeds',
    hinglishHint: 'Badam, akhrot, kishmish, dates, chia, flax',
    group: 'dry_fruits_seeds',
    iconKey: 'dry_fruits',
    keywords: ['dry fruits', 'badam', 'almond', 'walnut', 'akhrot', 'kishmish', 'raisins', 'chia', 'flax', 'seeds', 'dates', 'khajoor', 'anjeer'],
  },
  {
    id: 'makhana_peanuts',
    label: 'Makhana & Peanuts',
    hinglishHint: 'Fox nuts, moongfali, pumpkin/til seeds',
    group: 'dry_fruits_seeds',
    iconKey: 'dry_fruits',
    keywords: ['makhana', 'fox nuts', 'peanuts', 'moongfali', 'mungfali', 'singdana', 'til', 'sesame'],
  },

  // 6. Dry Vegetables
  {
    id: 'kasuri_methi',
    label: 'Kasuri Methi & Dried Pudina',
    hinglishHint: 'Dried fenugreek, mint, curry leaves',
    group: 'dry_vegetables',
    iconKey: 'dry_veg',
    keywords: ['kasuri methi', 'kasoori methi', 'dried mint', 'sukha pudina', 'kadi patta', 'dry vegetables'],
  },
  {
    id: 'mangodi_badi',
    label: 'Mangodi / Urad Badi / Papad',
    hinglishHint: 'Sun-dried dal mangodi, vadi, roasted papad',
    group: 'dry_vegetables',
    iconKey: 'dry_veg',
    keywords: ['mangodi', 'badi', 'vadi', 'urad badi', 'papad', 'ker sangri', 'sun dried tomato'],
  },

  // 7. Potato, Green/Red Chilli & Indian Masale
  {
    id: 'aloo_shakarkand',
    label: 'Aloo / Shakarkand',
    hinglishHint: 'Potato & sweet potato',
    group: 'masale_chilli_potato',
    iconKey: 'potato',
    keywords: ['aloo', 'potato', 'shakarkand', 'sweet potato'],
  },
  {
    id: 'green_red_chilli',
    label: 'Green / Red Chilli',
    hinglishHint: 'Hari mirch, lal mirch, shimla mirch',
    group: 'masale_chilli_potato',
    iconKey: 'spice',
    keywords: ['chilli', 'chili', 'hari mirch', 'lal mirch', 'green chilli', 'red chilli', 'shimla mirch'],
  },
  {
    id: 'indian_masale',
    label: 'Indian Masale (Haldi, Jeera, Dhaniya, Garam Masala)',
    hinglishHint: 'Haldi, jeera, dhaniya, hing, ajwain, saunf',
    group: 'masale_chilli_potato',
    iconKey: 'spice',
    keywords: ['haldi', 'jeera', 'dhaniya', 'garam masala', 'hing', 'ajwain', 'saunf', 'kali mirch', 'amchur', 'masale'],
  },
  {
    id: 'adrak_lahsun',
    label: 'Adrak & Lahsun',
    hinglishHint: 'Fresh ginger & garlic paste/cloves',
    group: 'masale_chilli_potato',
    iconKey: 'spice',
    keywords: ['adrak', 'lahsun', 'ginger', 'garlic'],
  },

  // 8. Fresh Vegetables
  {
    id: 'palak_greens',
    label: 'Palak / Methi / Coriander',
    hinglishHint: 'Palak, methi, dhaniya, bathua, pudina',
    group: 'fresh_vegetables',
    iconKey: 'greens',
    keywords: ['palak', 'spinach', 'methi', 'greens', 'saag', 'dhaniya', 'coriander', 'bathua', 'mint', 'pudina'],
  },
  {
    id: 'tamatar_pyaz',
    label: 'Tamatar & Pyaz',
    hinglishHint: 'Tomato & onion base',
    group: 'fresh_vegetables',
    iconKey: 'tomato_onion',
    keywords: ['tamatar', 'tomato', 'pyaz', 'onion'],
  },
  {
    id: 'lauki_bhindi',
    label: 'Lauki / Bhindi / Torai',
    hinglishHint: 'Bottle gourd, okra, ridge gourd, kheera',
    group: 'fresh_vegetables',
    iconKey: 'gourd',
    keywords: ['lauki', 'dudhi', 'ghiya', 'bhindi', 'okra', 'torai', 'tinda', 'cucumber', 'kheera'],
  },
  {
    id: 'gajar_beetroot',
    label: 'Gajar / Beetroot / Gobhi',
    hinglishHint: 'Carrot, chukandar, mooli, phoolgobhi, matar',
    group: 'fresh_vegetables',
    iconKey: 'root',
    keywords: ['gajar', 'carrot', 'beetroot', 'chukandar', 'mooli', 'radish', 'gobhi', 'broccoli', 'beans', 'matar'],
  },

  // 9. Fruits
  {
    id: 'banana',
    label: 'Banana (Kela)',
    hinglishHint: 'Ripe banana / pre-workout energy',
    group: 'fruits',
    iconKey: 'banana',
    keywords: ['banana', 'kela'],
  },
  {
    id: 'apple_papaya',
    label: 'Apple, Papaya, Guava & Anar',
    hinglishHint: 'Seb, papita, amrud, anar, orange, lemon',
    group: 'fruits',
    iconKey: 'fruit',
    keywords: ['apple', 'seb', 'papaya', 'papita', 'guava', 'amrud', 'pomegranate', 'anar', 'orange', 'lemon', 'nimbu', 'amla'],
  },
];

export const KITCHEN_MEAL_FILTERS: KitchenMealFilterOption[] = [
  { id: 'all', label: 'All Meals' },
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'evening_snack', label: 'Evening Snack' },
  { id: 'light_dinner', label: 'Light Dinner' },
  { id: 'high_protein', label: 'High-Protein' },
];

export const DEFAULT_PANTRY_SELECTION_IDS = [
  'atta',
  'dal',
  'soya_chunks',
  'paneer',
  'curd',
  'indian_masale',
  'green_red_chilli',
  'palak_greens',
  'tamatar_pyaz',
];

export function allowsEggsForDiet(dietPreference: DietPreference): boolean {
  return dietPreference === 'eggetarian' || dietPreference === 'non_vegetarian';
}

export function getVisiblePantryIngredients(
  dietPreference: DietPreference,
): PantryIngredientOption[] {
  const canEatEggs = allowsEggsForDiet(dietPreference);
  return PANTRY_INGREDIENTS.filter((item) => !item.requiresEggOrNonVeg || canEatEggs);
}

export function parseExtraHomeItems(extraText: string): string[] {
  return extraText
    .split(/[,;\n/|]+/)
    .map((part) => part.trim())
    .filter((part) => part.length >= 2)
    .slice(0, 15);
}

interface BaselineRecipeSeed {
  id: string;
  titleEnglish: string;
  titleHindi: string;
  prepCookTime: string;
  cookingStyle: CookingStyleBadge;
  mealTypes: Exclude<KitchenMealFilterId, 'all'>[];
  suggestedSlotId: MealSlotId;
  dietTag: 'veg' | 'egg' | 'non_veg';
  photoUrl: string;
  ingredients: Array<{ label: string; pantryIds: string[]; extraKeywords?: string[] }>;
  steps: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  bodySystems: BodyGoalTag[];
  bestTimeToEat: string;
  nutritionNote: string;
}

export const BASELINE_KITCHEN_RECIPES: BaselineRecipeSeed[] = [
  {
    id: 'soya_palak_bhurji_roti',
    titleEnglish: 'Soya-Palak Bhurji + 2 Phulka Rotis + Cucumber Raita',
    titleHindi: 'सोया-पालक भुर्जी + 2 फुल्का रोटी + खीरा रायता',
    prepCookTime: '20 mins',
    cookingStyle: 'Low Oil',
    mealTypes: ['lunch', 'light_dinner', 'high_protein'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.paneer,
    ingredients: [
      { label: 'Soya Chunks (45g dry)', pantryIds: ['soya_chunks'] },
      { label: 'Fresh Palak (1 cup chopped)', pantryIds: ['palak_greens'] },
      { label: 'Whole Wheat Atta (2 phulkas)', pantryIds: ['atta'] },
      { label: 'Tamatar & Pyaz (1 small each)', pantryIds: ['tamatar_pyaz'] },
      { label: 'Fresh Curd / Dahi (1 katori)', pantryIds: ['curd'] },
      { label: 'Haldi, Jeera & Green Chilli', pantryIds: ['indian_masale', 'green_red_chilli'], extraKeywords: ['haldi', 'jeera', 'mirch'] },
    ],
    steps: [
      'Soak soya chunks in warm salted water for 8 minutes, squeeze thoroughly, and coarsely mince.',
      'Heat 1 tsp mustard oil or ghee; temper jeera, chopped pyaz, green chilli, adrak-lahsun, and tamatar until soft.',
      'Add haldi, dhaniya powder, and chopped palak; stir 2 minutes until wilted.',
      'Fold in soya chunks, cook 5 minutes, and serve with 2 phulka rotis and jeera-cucumber raita.',
    ],
    calories: 445, protein: 32, carbs: 54, fat: 9, fiber: 11, sugar: 5,
    bodySystems: ['Muscle', 'Digestion', 'Heart'],
    bestTimeToEat: 'Lunch (1–2 PM) or Post-Workout',
    nutritionNote: 'Complete plant protein + iron-rich spinach paired with probiotic curd for clean recovery.',
  },
  {
    id: 'moong_dal_paneer_chilla',
    titleEnglish: 'Moong Dal Chilla Stuffed with Paneer + Mint Chutney',
    titleHindi: 'पनीर स्टफ्ड मूंग दाल चीला + पुदीना चटनी',
    prepCookTime: '18 mins',
    cookingStyle: 'Tawa Roasted',
    mealTypes: ['breakfast', 'high_protein', 'light_dinner'],
    suggestedSlotId: 'breakfast',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.dosa,
    ingredients: [
      { label: 'Moong Dal / Besan batter (1/2 cup)', pantryIds: ['dal', 'besan'] },
      { label: 'Crumbled Paneer (60g)', pantryIds: ['paneer'] },
      { label: 'Tamatar & Pyaz (finely chopped)', pantryIds: ['tamatar_pyaz'] },
      { label: 'Fresh Coriander / Mint leaves', pantryIds: ['palak_greens'], extraKeywords: ['dhaniya', 'pudina', 'mint'] },
      { label: 'Green Chilli & Adrak', pantryIds: ['green_red_chilli', 'adrak_lahsun'], extraKeywords: ['mirch', 'adrak'] },
    ],
    steps: [
      'Blend soaked moong dal (or whisk besan) with ginger, pinch of haldi, and salt into a smooth batter.',
      'Mix crumbled paneer with chopped pyaz, tamatar, dhaniya, green chilli, and roasted jeera.',
      'Spread batter on a hot tawa brushed with 1/2 tsp oil and roast until crisp.',
      'Stuff spiced paneer inside, fold cleanly, and serve hot with fresh pudina-dhaniya chutney.',
    ],
    calories: 380, protein: 24, carbs: 38, fat: 13, fiber: 8, sugar: 4,
    bodySystems: ['Muscle', 'Skin', 'Digestion'],
    bestTimeToEat: 'Breakfast (8–10 AM) or Post-Yoga',
    nutritionNote: 'Slow-digesting dal protein + calcium-rich paneer keeps blood sugar steady.',
  },
  {
    id: 'peanut_sprouts_poha',
    titleEnglish: 'Sprouted Moong & Roasted Peanut Vegetable Poha',
    titleHindi: 'अंकुरित मूंग और मूंगफली वेजिटेबल पोहा',
    prepCookTime: '15 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['breakfast', 'evening_snack'],
    suggestedSlotId: 'breakfast',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.poha,
    ingredients: [
      { label: 'Thick Poha (60g rinsed)', pantryIds: ['poha'] },
      { label: 'Sprouts & Peanuts (1/2 cup)', pantryIds: ['sprouts_peanuts', 'makhana_peanuts'] },
      { label: 'Tamatar & Pyaz', pantryIds: ['tamatar_pyaz'] },
      { label: 'Haldi, Rai & Green Chilli', pantryIds: ['indian_masale', 'green_red_chilli'] },
      { label: 'Fresh Dhaniya & Lemon', pantryIds: ['palak_greens', 'apple_papaya'], extraKeywords: ['nimbu', 'lemon', 'dhaniya'] },
    ],
    steps: [
      'Rinse poha gently in a strainer and rest 4 minutes with haldi and salt.',
      'Roast peanuts in 1 tsp oil; crackle rai, chopped green chilli, curry leaves, and sauté pyaz and gajar.',
      'Add steamed sprouts and fluffed poha on low flame; steam covered 2 minutes.',
      'Turn off heat, squeeze fresh lemon juice, and garnish with hara dhaniya.',
    ],
    calories: 335, protein: 13, carbs: 49, fat: 9, fiber: 7, sugar: 4,
    bodySystems: ['Digestion', 'Brain', 'Heart'],
    bestTimeToEat: 'Breakfast (8–10 AM) or Pre-Run',
    nutritionNote: 'Light iron-rich poha upgraded with sprouts and Vitamin C lemon.',
  },
  {
    id: 'oats_banana_seeds_bowl',
    titleEnglish: 'Warm Milk Oats Bowl with Banana, Almonds & Chia Seeds',
    titleHindi: 'केला, बादाम और चिया सीड्स वाला ओट्स बाउल',
    prepCookTime: '10 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['breakfast', 'evening_snack'],
    suggestedSlotId: 'breakfast',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.oats,
    ingredients: [
      { label: 'Rolled Oats (50g)', pantryIds: ['oats'] },
      { label: 'Toned Milk (200ml)', pantryIds: ['milk'] },
      { label: 'Ripe Banana (1 medium sliced)', pantryIds: ['banana'] },
      { label: 'Almonds, Walnuts & Chia Seeds', pantryIds: ['dry_fruits_seeds'] },
    ],
    steps: [
      'Simmer rolled oats with milk and water on medium-low flame for 5–6 minutes until creamy.',
      'Add a pinch of cinnamon (dalchini) or elaichi instead of white sugar.',
      'Pour into a bowl and top with banana slices and soaked almonds, walnuts & chia seeds.',
      'Serve warm for sustained morning energy.',
    ],
    calories: 390, protein: 15, carbs: 56, fat: 11, fiber: 9, sugar: 14,
    bodySystems: ['Heart', 'Brain', 'Digestion'],
    bestTimeToEat: 'Breakfast (8–10 AM) or Pre-Workout',
    nutritionNote: 'Beta-glucan fiber from oats + omega-3 nuts support heart health and focus.',
  },
  {
    id: 'lauki_moong_khichdi_dahi',
    titleEnglish: 'One-Pot Lauki-Moong Dal Khichdi + Roasted Jeera Dahi',
    titleHindi: 'लौकी-मूंग दाल खिचड़ी + भुना जीरा दही',
    prepCookTime: '22 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['light_dinner', 'lunch'],
    suggestedSlotId: 'dinner',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.dal,
    ingredients: [
      { label: 'Yellow Moong Dal (1/2 cup)', pantryIds: ['dal'] },
      { label: 'Rice or Millets (1/3 cup)', pantryIds: ['rice', 'millets'] },
      { label: 'Diced Lauki (1 cup)', pantryIds: ['lauki_bhindi'] },
      { label: 'Haldi, Jeera, Hing & Adrak', pantryIds: ['indian_masale', 'adrak_lahsun'] },
      { label: 'Fresh Curd / Dahi (1 bowl)', pantryIds: ['curd'] },
    ],
    steps: [
      'Wash moong dal and rice together and soak for 10 minutes.',
      'In a cooker, temper 1 tsp ghee with jeera, hing, ginger, and diced lauki for 2 minutes.',
      'Add dal-rice, haldi, salt, and 3.5 cups water; pressure cook for 2–3 whistles.',
      'Serve warm with a bowl of roasted jeera dahi 2 hours before sleep.',
    ],
    calories: 365, protein: 15, carbs: 58, fat: 7, fiber: 8, sugar: 5,
    bodySystems: ['Digestion', 'Liver', 'Heart'],
    bestTimeToEat: 'Light Dinner (7:30–8:30 PM)',
    nutritionNote: 'Sattvic, easy-to-digest meal combining hydrating lauki with moong protein.',
  },
  {
    id: 'ragi_besan_beetroot_roti_curd',
    titleEnglish: 'Beetroot-Palak Millet Roti + Tadka Dal + Dahi',
    titleHindi: 'चुकंदर-पालक बाजरा/रागी रोटी + तड़का दाल + दही',
    prepCookTime: '25 mins',
    cookingStyle: 'Tawa Roasted',
    mealTypes: ['lunch', 'light_dinner'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.roti,
    ingredients: [
      { label: 'Millets or Whole Wheat Atta (60g)', pantryIds: ['millets', 'atta'] },
      { label: 'Grated Beetroot & Carrot', pantryIds: ['gajar_beetroot'] },
      { label: 'Chopped Palak / Methi', pantryIds: ['palak_greens'] },
      { label: 'Cooked Dal (1 large katori)', pantryIds: ['dal'] },
      { label: 'Fresh Curd / Dahi', pantryIds: ['curd'] },
    ],
    steps: [
      'Knead millet/wheat atta with grated beetroot, chopped palak, ajwain, and warm water.',
      'Roll 2 medium rotis and roast on a hot tawa until puffed and crisp.',
      'Prepare a 1-tsp ghee jeera-garlic tadka over boiled moong or toor dal.',
      'Serve warm with dal and plain homemade dahi.',
    ],
    calories: 420, protein: 17, carbs: 66, fat: 8, fiber: 12, sugar: 6,
    bodySystems: ['Skin', 'Hair', 'Bones'],
    bestTimeToEat: 'Lunch (1–2 PM)',
    nutritionNote: 'High-calcium ragi/millets + beetroot nitrates boost circulation and bone health.',
  },
  {
    id: 'egg_palak_bhurji_roti',
    titleEnglish: '3-Egg Palak-Tomato Bhurji + 2 Phulka Rotis',
    titleHindi: 'अंडा-पालक भुर्जी + 2 फुल्का रोटी',
    prepCookTime: '14 mins',
    cookingStyle: 'Low Oil',
    mealTypes: ['breakfast', 'high_protein', 'light_dinner'],
    suggestedSlotId: 'breakfast',
    dietTag: 'egg',
    photoUrl: RECIPE_PHOTOS.paneer,
    ingredients: [
      { label: 'Eggs (2 whole + 1 egg white)', pantryIds: ['eggs'] },
      { label: 'Fresh Palak / Dhaniya (1 cup)', pantryIds: ['palak_greens'] },
      { label: 'Tamatar & Pyaz', pantryIds: ['tamatar_pyaz'] },
      { label: 'Green Chilli & Haldi', pantryIds: ['green_red_chilli', 'indian_masale'] },
      { label: 'Whole Wheat Atta (2 phulkas)', pantryIds: ['atta'] },
    ],
    steps: [
      'Heat 1 tsp oil; sauté chopped pyaz, green chilli, and tamatar with pinch of haldi.',
      'Stir in chopped palak until wilted and moisture evaporates.',
      'Crack eggs in, season with crushed black pepper & salt, and scramble softly.',
      'Garnish with fresh coriander and serve with 2 warm phulka rotis.',
    ],
    calories: 410, protein: 27, carbs: 42, fat: 14, fiber: 7, sugar: 4,
    bodySystems: ['Muscle', 'Brain', 'Hair'],
    bestTimeToEat: 'Breakfast or Post-Workout Recovery',
    nutritionNote: 'Choline-rich egg protein with iron greens for lean muscle and focus.',
  },
  {
    id: 'shakarkand_sprouts_chaat',
    titleEnglish: 'Roasted Shakarkand & Sprouts Protein Chaat',
    titleHindi: 'भुनी शकरकंद और अंकुरित चाट',
    prepCookTime: '15 mins',
    cookingStyle: 'Steamed',
    mealTypes: ['evening_snack', 'high_protein'],
    suggestedSlotId: 'evening_snack',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.salad,
    ingredients: [
      { label: 'Sweet Potato / Shakarkand (1 medium)', pantryIds: ['aloo_shakarkand'] },
      { label: 'Steamed Sprouts & Peanuts', pantryIds: ['sprouts_peanuts', 'makhana_peanuts'] },
      { label: 'Apple / Anar / Lemon', pantryIds: ['apple_papaya'] },
      { label: 'Tamatar, Pyaz & Fresh Dhaniya', pantryIds: ['tamatar_pyaz', 'palak_greens'] },
      { label: 'Green Chilli & Roasted Jeera', pantryIds: ['green_red_chilli', 'indian_masale'] },
    ],
    steps: [
      'Steam or tawa-roast peeled shakarkand cubes until tender and golden.',
      'Toss with steamed moong sprouts, chopped onion, tomato, green chilli, and fruit cubes.',
      'Sprinkle roasted jeera powder, kala namak, dhaniya, and fresh lemon juice.',
      'Top with roasted peanuts for a clean 5 PM energy chaat.',
    ],
    calories: 295, protein: 12, carbs: 48, fat: 6, fiber: 9, sugar: 10,
    bodySystems: ['Digestion', 'Skin', 'Heart'],
    bestTimeToEat: 'Evening Snack (5–6 PM) or Pre-Workout',
    nutritionNote: 'Replaces fried namkeen with beta-carotene, complex carbs, and sprouts.',
  },
  {
    id: 'paneer_besan_tikki_salad',
    titleEnglish: 'Tawa Paneer-Besan Cutlets + Beetroot-Carrot Kachumber',
    titleHindi: 'तवा पनीर-बेसन टिक्की + चुकंदर-गाजर सलाद',
    prepCookTime: '20 mins',
    cookingStyle: 'Tawa Roasted',
    mealTypes: ['evening_snack', 'high_protein', 'light_dinner'],
    suggestedSlotId: 'evening_snack',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.roti,
    ingredients: [
      { label: 'Fresh Paneer (80g grated)', pantryIds: ['paneer'] },
      { label: 'Besan (2 tbsp roasted)', pantryIds: ['besan'] },
      { label: 'Gajar & Beetroot (grated)', pantryIds: ['gajar_beetroot'] },
      { label: 'Fresh Dhaniya, Pyaz & Green Chilli', pantryIds: ['palak_greens', 'tamatar_pyaz', 'green_red_chilli'] },
      { label: 'Hung Curd Dip (2 tbsp)', pantryIds: ['curd'] },
    ],
    steps: [
      'Combine grated paneer, roasted besan, half the grated carrot/beetroot, green chilli, ajwain, and spices.',
      'Shape into 4 flat patties and tawa-roast 4 minutes per side with minimal oil.',
      'Toss remaining carrot, beetroot, tomato, and dhaniya with lemon juice.',
      'Serve golden tikkis hot with spiced hung curd dip.',
    ],
    calories: 360, protein: 22, carbs: 28, fat: 17, fiber: 7, sugar: 5,
    bodySystems: ['Muscle', 'Bones', 'Skin'],
    bestTimeToEat: 'Evening Snack (5–6 PM) or Light Dinner',
    nutritionNote: 'High-protein tawa snack without deep frying or refined maida.',
  },
  {
    id: 'soya_oats_veg_pulao',
    titleEnglish: 'High-Protein Soya & Veg Masala Pulao + Dahi',
    titleHindi: 'सोया वेज मसाला पुलाव + ताज़ा दही',
    prepCookTime: '20 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['lunch', 'high_protein', 'light_dinner'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.rice,
    ingredients: [
      { label: 'Rice or Oats (1/2 cup)', pantryIds: ['rice', 'oats'] },
      { label: 'Soya Chunks (45g soaked)', pantryIds: ['soya_chunks'] },
      { label: 'Mixed Vegetables (Gajar/Gobhi/Palak)', pantryIds: ['gajar_beetroot', 'palak_greens', 'lauki_bhindi'] },
      { label: 'Haldi, Garam Masala & Adrak-Lahsun', pantryIds: ['indian_masale', 'adrak_lahsun'] },
      { label: 'Fresh Curd / Dahi (1 bowl)', pantryIds: ['curd'] },
    ],
    steps: [
      'Soak soya chunks, squeeze dry, and coat with 1 tbsp curd and haldi.',
      'Sauté whole jeera, bay leaf, ginger-garlic, pyaz, chopped veggies & garam masala in 1 tsp ghee.',
      'Add soaked rice and soya chunks with double water; cook covered until fluffy.',
      'Garnish with coriander and serve with plain dahi.',
    ],
    calories: 430, protein: 28, carbs: 60, fat: 8, fiber: 9, sugar: 5,
    bodySystems: ['Muscle', 'Digestion', 'Heart'],
    bestTimeToEat: 'Lunch (1–2 PM) or Post-Gym',
    nutritionNote: 'Budget-friendly 28g protein Indian one-pot lunch.',
  },
  {
    id: 'kasuri_methi_aloo_jeera_roti',
    titleEnglish: 'Kasuri Methi Aloo-Jeera + Toor Dal + 2 Phulka Rotis',
    titleHindi: 'कसूरी मेथी आलू-जीरा + तूर दाल + 2 फुल्का रोटी',
    prepCookTime: '22 mins',
    cookingStyle: 'Low Oil',
    mealTypes: ['lunch', 'light_dinner'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.thali,
    ingredients: [
      { label: 'Boiled Potato / Aloo (150g cubed)', pantryIds: ['aloo_shakarkand'] },
      { label: 'Crushed Kasuri Methi (1 tbsp)', pantryIds: ['kasuri_methi'] },
      { label: 'Green Chilli, Haldi, Jeera & Dhaniya Powder', pantryIds: ['green_red_chilli', 'indian_masale'] },
      { label: 'Toor / Moong Dal (1 katori)', pantryIds: ['dal'] },
      { label: 'Whole Wheat Atta (2 phulkas)', pantryIds: ['atta'] },
    ],
    steps: [
      'Heat 1 tsp mustard oil/ghee in a pan; crackle jeera, pinch of hing, and slit green chilli.',
      'Toss cubed boiled potatoes with haldi, dhaniya powder, and amchur until crisp-edged.',
      'Crush dried kasuri methi between palms and toss over potatoes for 1 minute.',
      'Serve hot alongside tadka dal and 2 soft whole-wheat phulkas.',
    ],
    calories: 435, protein: 16, carbs: 71, fat: 8, fiber: 10, sugar: 4,
    bodySystems: ['Digestion', 'Heart', 'Brain'],
    bestTimeToEat: 'Lunch (1–2 PM)',
    nutritionNote: 'Classic Indian home thali pairing dry kasuri methi aroma with low-oil potato & dal protein.',
  },
  {
    id: 'mangodi_palak_sabzi_roti',
    titleEnglish: 'Rajasthani Moong Mangodi-Palak Curry + 2 Rotis',
    titleHindi: 'मूंग मंगोड़ी-पालक सब्ज़ी + 2 रोटी',
    prepCookTime: '22 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['lunch', 'light_dinner', 'high_protein'],
    suggestedSlotId: 'dinner',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.dal,
    ingredients: [
      { label: 'Moong Dal Mangodi (1/2 cup)', pantryIds: ['mangodi_badi'] },
      { label: 'Fresh Palak / Greens (1.5 cups)', pantryIds: ['palak_greens'] },
      { label: 'Tamatar, Pyaz & Adrak-Lahsun', pantryIds: ['tamatar_pyaz', 'adrak_lahsun'] },
      { label: 'Red Chilli, Haldi, Jeera & Hing', pantryIds: ['green_red_chilli', 'indian_masale'] },
      { label: 'Whole Wheat / Bajra Atta (2 rotis)', pantryIds: ['atta', 'millets'] },
    ],
    steps: [
      'Dry-roast mangodi nuggets with 1/2 tsp ghee until fragrant and lightly golden; crush slightly.',
      'Temper jeera, hing, adrak-lahsun, tamatar, haldi, and red chilli powder in a cooker.',
      'Add chopped palak, roasted mangodi, and 1.5 cups water; simmer or cook 2 whistles.',
      'Serve piping hot with wheat or millet rotis.',
    ],
    calories: 390, protein: 21, carbs: 58, fat: 7, fiber: 12, sugar: 4,
    bodySystems: ['Muscle', 'Digestion', 'Bones'],
    bestTimeToEat: 'Lunch or Warm Early Dinner',
    nutritionNote: 'Sun-dried moong mangodi turns pantry staples into a 21g protein iron-rich meal.',
  },
  {
    id: 'masala_makhana_peanut_dry_fruit_bowl',
    titleEnglish: 'Turmeric Roasted Makhana, Peanuts & Badam Energy Mix',
    titleHindi: 'हल्दी भुना मखाना, मूंगफली और बादाम एनर्जी मिक्स',
    prepCookTime: '10 mins',
    cookingStyle: 'Tawa Roasted',
    mealTypes: ['evening_snack', 'high_protein'],
    suggestedSlotId: 'evening_snack',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.almonds,
    ingredients: [
      { label: 'Fox Nuts / Makhana (1.5 cups)', pantryIds: ['makhana_peanuts'] },
      { label: 'Raw Peanuts / Moongfali (2 tbsp)', pantryIds: ['makhana_peanuts', 'sprouts_peanuts'] },
      { label: 'Almonds & Raisins (8 almonds + 1 tbsp)', pantryIds: ['dry_fruits_seeds'] },
      { label: 'Haldi, Kali Mirch, Dried Pudina & Red Chilli', pantryIds: ['indian_masale', 'kasuri_methi', 'green_red_chilli'] },
    ],
    steps: [
      'Dry-roast makhana on low flame for 6 minutes until crisp enough to snap cleanly.',
      'Add 1/2 tsp ghee, raw peanuts, and sliced almonds; roast another 3 minutes.',
      'Turn off heat and sprinkle haldi, kali mirch, pinch of red chilli, kala namak, and dried pudina.',
      'Cool briefly, toss in kishmish, and enjoy with evening tea or travel.',
    ],
    calories: 270, protein: 11, carbs: 29, fat: 13, fiber: 5, sugar: 6,
    bodySystems: ['Brain', 'Heart', 'Bones'],
    bestTimeToEat: 'Evening Snack (5–6 PM)',
    nutritionNote: 'Zero-maida crunchy evening snack rich in Vitamin E, magnesium, and plant protein.',
  },
  {
    id: 'suji_vegetable_upma_peanuts',
    titleEnglish: 'Roasted Suji Rava Vegetable Upma + Roasted Peanuts',
    titleHindi: 'वेजिटेबल सूजी उपमा + भुनी मूंगफली',
    prepCookTime: '16 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['breakfast', 'light_dinner'],
    suggestedSlotId: 'breakfast',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.poha,
    ingredients: [
      { label: 'Suji / Rava (1/2 cup dry)', pantryIds: ['suji_rava'] },
      { label: 'Gajar, Matar & Tamatar-Pyaz', pantryIds: ['gajar_beetroot', 'tamatar_pyaz'] },
      { label: 'Green Chilli, Rai, Adrak & Curry Leaves', pantryIds: ['green_red_chilli', 'indian_masale', 'adrak_lahsun', 'kasuri_methi'] },
      { label: 'Peanuts (1.5 tbsp)', pantryIds: ['makhana_peanuts', 'sprouts_peanuts'] },
    ],
    steps: [
      'Dry-roast suji on low flame for 4 minutes until aromatic and set aside.',
      'Heat 1 tsp oil/ghee; crackle rai, curry leaves, peanuts, chopped ginger, and green chilli.',
      'Sauté pyaz, gajar, and peas for 3 minutes; pour 1.5 cups boiling water with salt.',
      'Slowly stir in roasted suji until fluffy; finish with lemon juice and fresh dhaniya.',
    ],
    calories: 345, protein: 11, carbs: 55, fat: 9, fiber: 6, sugar: 4,
    bodySystems: ['Digestion', 'Heart', 'Brain'],
    bestTimeToEat: 'Breakfast (8–10 AM)',
    nutritionNote: 'Balanced South-Indian style breakfast enriched with vegetables and peanut crunch.',
  },
  {
    id: 'rajma_chawal_jeera_kachumber',
    titleEnglish: 'Homestyle Ginger-Tomato Rajma + Jeera Rice + Salad',
    titleHindi: 'अदरक-टमाटर राजमा + जीरा राइस + सलाद',
    prepCookTime: '28 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['lunch', 'high_protein'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.dal,
    ingredients: [
      { label: 'Boiled Rajma / Chole (1.5 cups cooked)', pantryIds: ['rajma_chole'] },
      { label: 'Steamed Rice (1 cup cooked)', pantryIds: ['rice'] },
      { label: 'Tamatar, Pyaz & Adrak-Lahsun', pantryIds: ['tamatar_pyaz', 'adrak_lahsun'] },
      { label: 'Jeera, Haldi, Dhaniya & Garam Masala', pantryIds: ['indian_masale', 'green_red_chilli'] },
      { label: 'Cucumber & Carrot Kachumber', pantryIds: ['gajar_beetroot', 'lauki_bhindi'] },
    ],
    steps: [
      'Pressure-cook overnight-soaked rajma with bay leaf until creamy tender.',
      'Sauté jeera, ginger-garlic paste, chopped onion, and pureed tomato with haldi, dhaniya & Kashmiri mirch.',
      'Simmer rajma in masala for 10 minutes; mash a few beans for thick gravy.',
      'Serve over fragrant jeera rice alongside fresh cucumber-carrot salad.',
    ],
    calories: 470, protein: 19, carbs: 81, fat: 7, fiber: 15, sugar: 6,
    bodySystems: ['Muscle', 'Heart', 'Digestion'],
    bestTimeToEat: 'Lunch (1–2 PM)',
    nutritionNote: 'Complementary grain-legume amino acids delivering 15g fiber and long-lasting stamina.',
  },
  {
    id: 'kala_chana_masala_chaat',
    titleEnglish: 'High-Protein Kala Chana-Aloo Nimbu Chaat',
    titleHindi: 'काला चना-आलू नींबू चाट',
    prepCookTime: '14 mins',
    cookingStyle: 'Steamed',
    mealTypes: ['breakfast', 'evening_snack', 'high_protein'],
    suggestedSlotId: 'evening_snack',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.salad,
    ingredients: [
      { label: 'Boiled Kala Chana (1 cup)', pantryIds: ['sprouts_peanuts', 'rajma_chole'] },
      { label: 'Diced Boiled Aloo / Kheera', pantryIds: ['aloo_shakarkand', 'lauki_bhindi'] },
      { label: 'Pyaz, Tamatar & Fresh Dhaniya', pantryIds: ['tamatar_pyaz', 'palak_greens'] },
      { label: 'Green Chilli, Jeera & Lemon Juice', pantryIds: ['green_red_chilli', 'indian_masale', 'apple_papaya'] },
    ],
    steps: [
      'Boil soaked kala chana with a pinch of salt and haldi until soft yet firm.',
      'Mix warm kala chana with small boiled potato cubes, finely chopped pyaz, tamatar, and green chilli.',
      'Season with roasted jeera, amchur, kala namak, and fresh coriander.',
      'Finish with fresh lemon juice for boosted plant iron uptake.',
    ],
    calories: 310, protein: 16, carbs: 49, fat: 5, fiber: 13, sugar: 5,
    bodySystems: ['Muscle', 'Digestion', 'Heart'],
    bestTimeToEat: 'Mid-Morning or Evening Snack (5 PM)',
    nutritionNote: 'Dense plant iron + 13g fiber that energizes workouts without heavy oils.',
  },
  {
    id: 'sattu_chaas_methi_paratha',
    titleEnglish: 'Sattu-Stuffed Methi Paratha + Mint Jeera Chaas',
    titleHindi: 'सत्तू-मेथी पराठा + पुदीना जीरा छाछ',
    prepCookTime: '20 mins',
    cookingStyle: 'Tawa Roasted',
    mealTypes: ['breakfast', 'lunch', 'high_protein'],
    suggestedSlotId: 'breakfast',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.roti,
    ingredients: [
      { label: 'Chana Sattu / Besan (3 tbsp)', pantryIds: ['rice_flour', 'besan', 'millets'] },
      { label: 'Whole Wheat Atta (2 parathas)', pantryIds: ['atta'] },
      { label: 'Fresh Methi / Palak & Dhaniya', pantryIds: ['palak_greens'] },
      { label: 'Green Chilli, Ajwain, Adrak & Lahsun', pantryIds: ['green_red_chilli', 'indian_masale', 'adrak_lahsun'] },
      { label: 'Curd / Dahi (for spiced chaas)', pantryIds: ['curd'] },
    ],
    steps: [
      'Mix roasted chana sattu with finely chopped onion, garlic, green chilli, ajwain, lemon juice & 1 tsp mustard oil.',
      'Knead atta with chopped methi leaves; stuff sattu mix inside and roll gently.',
      'Roast on hot tawa brushing just 1/2 tsp ghee per paratha.',
      'Pair with cool churned chaas spiced with roasted jeera and dried pudina.',
    ],
    calories: 430, protein: 19, carbs: 64, fat: 10, fiber: 11, sugar: 4,
    bodySystems: ['Muscle', 'Digestion', 'Bones'],
    bestTimeToEat: 'Breakfast (8–10 AM)',
    nutritionNote: 'Traditional Bihar-style roasted gram protein paratha paired with probiotic buttermilk.',
  },
  {
    id: 'jowar_bajra_bhakri_lasun_chutney',
    titleEnglish: 'Jowar-Bajra Bhakri + Garlic-Red Chilli Chutney + Curd',
    titleHindi: 'ज्वार-बाजरा भाकरी + लहसुन मिर्च चटनी + दही',
    prepCookTime: '22 mins',
    cookingStyle: 'Tawa Roasted',
    mealTypes: ['lunch', 'light_dinner'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.roti,
    ingredients: [
      { label: 'Jowar / Bajra Millets Flour', pantryIds: ['millets'] },
      { label: 'Garlic & Roasted Peanuts', pantryIds: ['adrak_lahsun', 'makhana_peanuts'] },
      { label: 'Red / Kashmiri Chilli & Jeera', pantryIds: ['green_red_chilli', 'indian_masale'] },
      { label: 'Homemade Dahi / Curd', pantryIds: ['curd'] },
    ],
    steps: [
      'Knead millet flour using warm water into a pliable dough; pat or roll into 2 rustic bhakris.',
      'Cook on a hot clay or iron tawa with damp cloth pressing until crisp.',
      'Grind garlic cloves, Kashmiri red chilli, roasted peanuts, and jeera into a coarse chutney.',
      'Serve bhakri warm with spicy peanut-garlic chutney and cool plain dahi.',
    ],
    calories: 385, protein: 14, carbs: 59, fat: 10, fiber: 10, sugar: 4,
    bodySystems: ['Heart', 'Bones', 'Digestion'],
    bestTimeToEat: 'Lunch (1–2 PM)',
    nutritionNote: 'Gluten-free rustic millet meal loaded with allicin, magnesium, and probiotics.',
  },
  {
    id: 'soya_granules_matar_keema_roti',
    titleEnglish: 'Matar-Soya Granules Keema Masala + 2 Rotis',
    titleHindi: 'मटर-सोया कीमा मसाला + 2 रोटी',
    prepCookTime: '20 mins',
    cookingStyle: 'Low Oil',
    mealTypes: ['lunch', 'light_dinner', 'high_protein'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.dal,
    ingredients: [
      { label: 'Soya Granules / Chunks (45g)', pantryIds: ['soya_chunks'] },
      { label: 'Tamatar, Pyaz & Green Peas', pantryIds: ['tamatar_pyaz', 'gajar_beetroot'] },
      { label: 'Kasuri Methi & Garam Masala', pantryIds: ['kasuri_methi', 'indian_masale'] },
      { label: 'Adrak, Lahsun & Green Chilli', pantryIds: ['adrak_lahsun', 'green_red_chilli'] },
      { label: 'Whole Wheat Atta (2 rotis)', pantryIds: ['atta'] },
    ],
    steps: [
      'Soak soya granules in hot water for 5 minutes and squeeze out water cleanly.',
      'Sauté jeera, chopped pyaz, adrak-lahsun, and green chilli in 1 tsp oil until golden.',
      'Add chopped tamatar, haldi, dhaniya powder, and garam masala; simmer with soya granules and peas.',
      'Finish with crushed kasuri methi and serve hot with 2 phulkas.',
    ],
    calories: 425, protein: 30, carbs: 56, fat: 7, fiber: 13, sugar: 5,
    bodySystems: ['Muscle', 'Heart', 'Digestion'],
    bestTimeToEat: 'Lunch or Post-Workout Dinner',
    nutritionNote: 'Lean 30g vegetarian protein curry with aromatic kasuri methi depth.',
  },
  {
    id: 'daliya_moong_veg_porridge',
    titleEnglish: 'Broken Wheat Daliya & Moong Vegetable Khichdi',
    titleHindi: 'सब्ज़ी और मूंग दाल वाला दलिया',
    prepCookTime: '18 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['breakfast', 'light_dinner'],
    suggestedSlotId: 'breakfast',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.oats,
    ingredients: [
      { label: 'Broken Wheat Daliya / Oats (1/2 cup)', pantryIds: ['oats'] },
      { label: 'Yellow Moong Dal (3 tbsp)', pantryIds: ['dal'] },
      { label: 'Gajar, Beans & Tamatar', pantryIds: ['gajar_beetroot', 'tamatar_pyaz'] },
      { label: 'Haldi, Jeera, Hing & Green Chilli', pantryIds: ['indian_masale', 'green_red_chilli'] },
    ],
    steps: [
      'Dry-roast daliya in 1/2 tsp ghee for 3 minutes until nutty.',
      'Temper jeera, hing, green chilli, chopped carrot & tomato.',
      'Add washed moong dal, roasted daliya, haldi, and 3 cups water; cook 2 pressure whistles.',
      'Garnish with fresh coriander for a warm, fiber-rich comfort bowl.',
    ],
    calories: 325, protein: 13, carbs: 56, fat: 5, fiber: 10, sugar: 4,
    bodySystems: ['Digestion', 'Heart', 'Liver'],
    bestTimeToEat: 'Breakfast or Light Early Dinner',
    nutritionNote: 'Slow-release whole-wheat fiber and soft moong protein ideal for all ages.',
  },
  {
    id: 'besan_suji_uttapam_dhaniya',
    titleEnglish: 'Instant Besan-Suji Veggie Uttapam + Curd Chutney',
    titleHindi: 'बेसन-सूजी वेज उत्तपम + दही चटनी',
    prepCookTime: '16 mins',
    cookingStyle: 'Tawa Roasted',
    mealTypes: ['breakfast', 'evening_snack'],
    suggestedSlotId: 'breakfast',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.dosa,
    ingredients: [
      { label: 'Suji / Rava & Besan (1/3 cup each)', pantryIds: ['suji_rava', 'besan'] },
      { label: 'Curd / Dahi (1/2 cup)', pantryIds: ['curd'] },
      { label: 'Finely Chopped Tamatar, Pyaz & Capsicum', pantryIds: ['tamatar_pyaz', 'green_red_chilli'] },
      { label: 'Fresh Dhaniya, Rai & Curry Leaves', pantryIds: ['palak_greens', 'kasuri_methi', 'indian_masale'] },
    ],
    steps: [
      'Whisk suji, besan, dahi, and water into a thick pourable batter; rest 8 minutes.',
      'Stir in chopped pyaz, tamatar, green chilli, grated gajar, and fresh coriander.',
      'Pour ladlefuls onto a hot greased tawa and cook covered 3 minutes per side.',
      'Serve golden uttapams with cool mint-dahi chutney.',
    ],
    calories: 350, protein: 14, carbs: 54, fat: 8, fiber: 7, sugar: 5,
    bodySystems: ['Digestion', 'Muscle', 'Skin'],
    bestTimeToEat: 'Breakfast (8–10 AM)',
    nutritionNote: 'No-fermentation crisp veggie uttapam pairing probiotic dahi with besan protein.',
  },
  {
    id: 'bhindi_pyaz_tadka_dal_phulka',
    titleEnglish: 'Kurkuri Bhindi-Pyaz Sabzi + Yellow Dal + 2 Phulkas',
    titleHindi: 'भिंडी-प्याज सब्ज़ी + पीली दाल + 2 फुल्का',
    prepCookTime: '22 mins',
    cookingStyle: 'Low Oil',
    mealTypes: ['lunch', 'light_dinner'],
    suggestedSlotId: 'dinner',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.thali,
    ingredients: [
      { label: 'Okra / Bhindi (200g chopped dry)', pantryIds: ['lauki_bhindi'] },
      { label: 'Tamatar & Pyaz', pantryIds: ['tamatar_pyaz'] },
      { label: 'Haldi, Dhaniya, Amchur & Green Chilli', pantryIds: ['indian_masale', 'green_red_chilli'] },
      { label: 'Moong / Toor Dal (1 katori)', pantryIds: ['dal'] },
      { label: 'Whole Wheat Atta (2 phulkas)', pantryIds: ['atta'] },
    ],
    steps: [
      'Wash, wipe completely dry, and slice bhindi lengthwise or in rounds.',
      'Sauté sliced onion, green chilli, and ajwain in 1 tsp oil; add bhindi uncovered on medium heat.',
      'Season with haldi, dhaniya powder, and amchur near the end so bhindi stays non-sticky.',
      'Serve warm with simple home dal and 2 oil-free tawa phulkas.',
    ],
    calories: 395, protein: 15, carbs: 63, fat: 8, fiber: 11, sugar: 5,
    bodySystems: ['Digestion', 'Heart', 'Liver'],
    bestTimeToEat: 'Lunch or Light Early Dinner',
    nutritionNote: 'Prebiotic okra mucilage + everyday lentil-wheat balance.',
  },
  {
    id: 'gobhi_aloo_kasuri_methi_roti',
    titleEnglish: 'Tawa-Roasted Gobhi-Aloo Methi Masala + 2 Rotis',
    titleHindi: 'गोभी-आलू कसूरी मेथी मसाला + 2 रोटी',
    prepCookTime: '24 mins',
    cookingStyle: 'Low Oil',
    mealTypes: ['lunch'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.thali,
    ingredients: [
      { label: 'Cauliflower / Gobhi & Peas (1.5 cups)', pantryIds: ['gajar_beetroot'] },
      { label: 'Potato / Aloo (1 small cubed)', pantryIds: ['aloo_shakarkand'] },
      { label: 'Kasuri Methi & Adrak Juliennes', pantryIds: ['kasuri_methi', 'adrak_lahsun'] },
      { label: 'Haldi, Jeera, Dhaniya & Garam Masala', pantryIds: ['indian_masale', 'green_red_chilli'] },
      { label: 'Whole Wheat Atta (2 rotis) + Dahi', pantryIds: ['atta', 'curd'] },
    ],
    steps: [
      'Blanch gobhi florets briefly in warm turmeric water and drain thoroughly.',
      'Sauté jeera, ajwain, ginger, and potato cubes in 1.5 tsp oil for 4 minutes.',
      'Add gobhi, green chilli, haldi, dhaniya powder, and cook covered on low steam until tender.',
      'Finish with crushed kasuri methi and serve with 2 rotis and dahi.',
    ],
    calories: 405, protein: 13, carbs: 67, fat: 8, fiber: 10, sugar: 6,
    bodySystems: ['Digestion', 'Liver', 'Heart'],
    bestTimeToEat: 'Lunch (1–2 PM)',
    nutritionNote: 'Vitamin C-rich cruciferous gobhi seasoned with ginger & ajwain for bloat-free comfort.',
  },
  {
    id: 'ker_sangri_bajra_roti_chaas',
    titleEnglish: 'Rajasthani Ker-Sangri Sabzi + Bajra Roti + Chaas',
    titleHindi: 'राजस्थानी केर-सांगरी सब्ज़ी + बाजरा रोटी + छाछ',
    prepCookTime: '25 mins',
    cookingStyle: 'Low Oil',
    mealTypes: ['lunch'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.thali,
    ingredients: [
      { label: 'Soaked Ker-Sangri (1 cup)', pantryIds: ['mangodi_badi'] },
      { label: 'Bajra / Millet Flour (2 rotis)', pantryIds: ['millets'] },
      { label: 'Red Chilli, Amchur, Saunf & Jeera', pantryIds: ['green_red_chilli', 'indian_masale'] },
      { label: 'Spiced Buttermilk / Chaas', pantryIds: ['curd'] },
    ],
    steps: [
      'Soak ker-sangri overnight, rinse clean, and boil for 10 minutes until tender.',
      'Sauté jeera, saunf, red chilli, dhaniya powder, and amchur in 1.5 tsp oil; toss in boiled ker-sangri and raisins.',
      'Roast 2 fresh hot bajra rotis on a tawa.',
      'Serve together with a tall glass of jeera-pudina chaas.',
    ],
    calories: 410, protein: 15, carbs: 62, fat: 10, fiber: 14, sugar: 5,
    bodySystems: ['Digestion', 'Bones', 'Heart'],
    bestTimeToEat: 'Lunch (1–2 PM)',
    nutritionNote: 'Heritage sun-dried Rajasthani sabzi with 14g prebiotic fiber and iron.',
  },
  {
    id: 'badam_khajoor_ragi_malt',
    titleEnglish: 'Warm Ragi-Almond-Dates Immunity Malt (Sugar-Free)',
    titleHindi: 'रागी, बादाम और खजूर इम्यूनिटी माल्ट',
    prepCookTime: '12 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['breakfast', 'evening_snack'],
    suggestedSlotId: 'breakfast',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.oats,
    ingredients: [
      { label: 'Ragi / Nachni Flour (3 tbsp)', pantryIds: ['millets'] },
      { label: 'Toned Milk (220ml)', pantryIds: ['milk'] },
      { label: 'Soaked Almonds & Seeded Dates/Raisins', pantryIds: ['dry_fruits_seeds'] },
      { label: 'Crushed Green Elaichi', pantryIds: ['indian_masale'] },
    ],
    steps: [
      'Whisk ragi flour in 1/2 cup cold water until completely lump-free.',
      'Boil milk with crushed elaichi and finely chopped dates/raisins; slowly pour in ragi slurry.',
      'Stir continuously on low flame for 4–5 minutes until glossy and silky.',
      'Top with slivered almonds and serve warm for strong bones and calm energy.',
    ],
    calories: 310, protein: 11, carbs: 46, fat: 9, fiber: 6, sugar: 14,
    bodySystems: ['Bones', 'Brain', 'Hair'],
    bestTimeToEat: 'Morning Breakfast or Evening Snack',
    nutritionNote: 'Naturally calcium-dense ragi sweetened only with dates/raisins — ideal for teens & seniors.',
  },
  {
    id: 'apple_anar_chia_dahi_parfait',
    titleEnglish: 'Apple-Anar Soaked Chia & Walnut Dahi Bowl',
    titleHindi: 'सेब, अनार, चिया और अखरोट दही बाउल',
    prepCookTime: '8 mins',
    cookingStyle: 'Low Oil',
    mealTypes: ['breakfast', 'evening_snack'],
    suggestedSlotId: 'breakfast',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.yogurt,
    ingredients: [
      { label: 'Homemade Dahi / Hung Curd (1 bowl)', pantryIds: ['curd'] },
      { label: 'Chopped Apple & Pomegranate Arils', pantryIds: ['apple_papaya'] },
      { label: 'Soaked Chia Seeds, Walnuts & Badam', pantryIds: ['dry_fruits_seeds'] },
    ],
    steps: [
      'Whisk fresh thick curd (or hung curd) with a pinch of cinnamon until smooth.',
      'Fold in soaked chia seeds (1 tbsp soaked in water for 15 mins).',
      'Top with crisp apple cubes, ruby pomegranate seeds, and crushed walnuts & almonds.',
      'Enjoy mid-morning or breakfast during active daylight hours.',
    ],
    calories: 295, protein: 11, carbs: 32, fat: 14, fiber: 8, sugar: 18,
    bodySystems: ['Skin', 'Brain', 'Digestion'],
    bestTimeToEat: 'Breakfast or Mid-Morning (10–11 AM)',
    nutritionNote: 'Antioxidant polyphenols + probiotics + omega-3 walnuts for gut and skin glow.',
  },
  {
    id: 'rice_flour_akki_roti_chutney',
    titleEnglish: 'Karnataka-Style Rice Flour Akki Roti + Peanut Chutney',
    titleHindi: 'चावल आटा अक्की रोटी + मूंगफली चटनी',
    prepCookTime: '20 mins',
    cookingStyle: 'Tawa Roasted',
    mealTypes: ['breakfast', 'lunch'],
    suggestedSlotId: 'breakfast',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.dosa,
    ingredients: [
      { label: 'Rice Flour (1/2 cup)', pantryIds: ['rice_flour'] },
      { label: 'Grated Carrot, Pyaz & Fresh Dhaniya', pantryIds: ['gajar_beetroot', 'tamatar_pyaz', 'palak_greens'] },
      { label: 'Green Chilli, Jeera & Dried Curry Leaves', pantryIds: ['green_red_chilli', 'indian_masale', 'kasuri_methi'] },
      { label: 'Roasted Peanuts (2 tbsp for chutney)', pantryIds: ['makhana_peanuts', 'sprouts_peanuts'] },
    ],
    steps: [
      'Mix rice flour with grated carrot, chopped onion, dhaniya, green chilli, jeera, and warm water into a soft dough.',
      'Pat thinly onto parchment paper or directly on a cool greased tawa; cook until crisp.',
      'Blend roasted peanuts, garlic clove, green chilli & tamarind/lemon into smooth chutney.',
      'Serve crisp gluten-free akki roti hot with peanut chutney.',
    ],
    calories: 365, protein: 10, carbs: 61, fat: 9, fiber: 5, sugar: 4,
    bodySystems: ['Digestion', 'Heart', 'Brain'],
    bestTimeToEat: 'Breakfast (8–10 AM)',
    nutritionNote: 'Naturally gluten-free crisp breakfast flatbread enriched with carrot fiber & peanut protein.',
  },
  {
    id: 'palak_paneer_kasuri_methi_bhakri',
    titleEnglish: 'Homestyle Lasooni Palak Paneer + 2 Jowar/Phulka Rotis',
    titleHindi: 'लहसुनी पालक पनीर + 2 ज्वार/फुल्का रोटी',
    prepCookTime: '24 mins',
    cookingStyle: 'Low Oil',
    mealTypes: ['lunch', 'light_dinner', 'high_protein'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.paneer,
    ingredients: [
      { label: 'Fresh Paneer Cubes (90g)', pantryIds: ['paneer'] },
      { label: 'Blanched Palak Puree (2 cups)', pantryIds: ['palak_greens'] },
      { label: 'Garlic, Ginger & Tamatar', pantryIds: ['adrak_lahsun', 'tamatar_pyaz'] },
      { label: 'Kasuri Methi, Jeera & Green Chilli', pantryIds: ['kasuri_methi', 'indian_masale', 'green_red_chilli'] },
      { label: 'Jowar or Wheat Atta (2 rotis)', pantryIds: ['millets', 'atta'] },
    ],
    steps: [
      'Blanch washed palak leaves 2 minutes, chill, and blend smoothly with green chilli & ginger.',
      'Sauté chopped garlic and jeera in 1 tsp ghee/oil; cook finely chopped tomato with haldi.',
      'Simmer spinach puree for 4 minutes, add cubed paneer and crushed kasuri methi (zero heavy cream needed).',
      'Serve warm with 2 soft rotis.',
    ],
    calories: 440, protein: 24, carbs: 46, fat: 17, fiber: 9, sugar: 5,
    bodySystems: ['Muscle', 'Bones', 'Hair'],
    bestTimeToEat: 'Lunch or Light Early Dinner',
    nutritionNote: 'Cream-free lasooni palak paneer packing high calcium, iron & 24g protein.',
  },
  {
    id: 'urad_badi_aloo_matar_curry_rice',
    titleEnglish: 'Punjabi Urad Badi-Aloo-Matar Curry + Steamed Rice',
    titleHindi: 'अमृतसरी बड़ी-आलू-मटर सब्ज़ी + चावल',
    prepCookTime: '25 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['lunch', 'high_protein'],
    suggestedSlotId: 'lunch',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.dal,
    ingredients: [
      { label: 'Broken Urad Dal Badi / Mangodi (1/2 cup)', pantryIds: ['mangodi_badi'] },
      { label: 'Potato / Aloo & Matar (1 cup)', pantryIds: ['aloo_shakarkand', 'gajar_beetroot'] },
      { label: 'Tamatar, Pyaz & Adrak-Lahsun', pantryIds: ['tamatar_pyaz', 'adrak_lahsun'] },
      { label: 'Haldi, Red Chilli & Garam Masala', pantryIds: ['indian_masale', 'green_red_chilli'] },
      { label: 'Steamed Rice (1 cup cooked)', pantryIds: ['rice'] },
    ],
    steps: [
      'Roast broken urad badi pieces in 1 tsp oil until aromatic.',
      'Sauté onion, ginger-garlic, and pureed tomato with haldi, red chilli, and dhaniya powder.',
      'Add cubed potatoes, peas, roasted badi & 2 cups water; pressure cook 2 whistles.',
      'Finish with fresh coriander and serve hot with steamed rice.',
    ],
    calories: 445, protein: 18, carbs: 74, fat: 8, fiber: 10, sugar: 5,
    bodySystems: ['Muscle', 'Digestion', 'Heart'],
    bestTimeToEat: 'Lunch (1–2 PM)',
    nutritionNote: 'Pantry-stable urad badi elevates classic aloo-matar rice to 18g protein.',
  },
  {
    id: 'roasted_papad_sprouts_bhel',
    titleEnglish: 'Roasted Papad-Sprouts-Peanut Crunchy Salad Bhel',
    titleHindi: 'भुना पापड़, अंकुरित मूंग और मूंगफली भेल',
    prepCookTime: '10 mins',
    cookingStyle: 'Tawa Roasted',
    mealTypes: ['evening_snack'],
    suggestedSlotId: 'evening_snack',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.poha,
    ingredients: [
      { label: 'Flame-Roasted Moong Papad (2 broken)', pantryIds: ['mangodi_badi'] },
      { label: 'Steamed Moong Sprouts & Peanuts', pantryIds: ['sprouts_peanuts', 'makhana_peanuts'] },
      { label: 'Finely Chopped Tamatar, Pyaz & Dhaniya', pantryIds: ['tamatar_pyaz', 'palak_greens'] },
      { label: 'Green Chilli & Lemon Juice', pantryIds: ['green_red_chilli', 'apple_papaya'] },
    ],
    steps: [
      'Roast 2 moong papads directly over low flame or tawa until crisp (zero oil).',
      'Toss steamed sprouts, chopped tomato, onion, green chilli, dhaniya & roasted peanuts.',
      'Crush roasted papad into crunchy bite-size shards right before eating.',
      'Squeeze fresh lemon juice and enjoy immediately.',
    ],
    calories: 245, protein: 14, carbs: 34, fat: 6, fiber: 8, sugar: 4,
    bodySystems: ['Digestion', 'Heart', 'Muscle'],
    bestTimeToEat: 'Evening Snack (5–6 PM)',
    nutritionNote: 'Crispy oil-free tea-time snack replacing deep-fried samosa/namkeen.',
  },
  {
    id: 'boiled_egg_chana_masala_salad',
    titleEnglish: 'Boiled Egg & Kala Chana Protein Salad Bowl',
    titleHindi: 'उबले अंडे और काला चना प्रोटीन सलाद',
    prepCookTime: '12 mins',
    cookingStyle: 'Steamed',
    mealTypes: ['lunch', 'evening_snack', 'high_protein'],
    suggestedSlotId: 'lunch',
    dietTag: 'egg',
    photoUrl: RECIPE_PHOTOS.salad,
    ingredients: [
      { label: '2 Boiled Eggs (quartered)', pantryIds: ['eggs'] },
      { label: 'Boiled Kala Chana / Sprouts (1/2 cup)', pantryIds: ['sprouts_peanuts'] },
      { label: 'Kheera, Tamatar, Pyaz & Dhaniya', pantryIds: ['lauki_bhindi', 'tamatar_pyaz', 'palak_greens'] },
      { label: 'Kali Mirch, Jeera, Chilli & Lemon', pantryIds: ['indian_masale', 'green_red_chilli', 'apple_papaya'] },
    ],
    steps: [
      'Hard-boil 2 eggs for 9 minutes, cool in water, peel and quarter.',
      'Toss boiled kala chana with diced cucumber, tomato, onion, green chilli & coriander.',
      'Season with roasted jeera, crushed black pepper, kala namak, and lemon juice.',
      'Arrange boiled eggs on top for a clean 21g+ protein bowl.',
    ],
    calories: 320, protein: 22, carbs: 29, fat: 12, fiber: 9, sugar: 4,
    bodySystems: ['Muscle', 'Brain', 'Heart'],
    bestTimeToEat: 'Lunch or Post-Workout',
    nutritionNote: 'Fast 12-minute high-protein egg + legume combo with zero heavy sauces.',
  },
  {
    id: 'masoor_dal_garlic_tadka_brown_rice',
    titleEnglish: 'Lasooni Masoor Dal Tadka + Steamed Brown Rice + Cucumber',
    titleHindi: 'लहसुनी मसूर दाल तड़का + ब्राउन राइस + खीरा',
    prepCookTime: '22 mins',
    cookingStyle: 'One-Pot',
    mealTypes: ['light_dinner', 'lunch'],
    suggestedSlotId: 'dinner',
    dietTag: 'veg',
    photoUrl: RECIPE_PHOTOS.dal,
    ingredients: [
      { label: 'Red Masoor / Moong Dal (1/2 cup)', pantryIds: ['dal'] },
      { label: 'Brown or White Rice (1/2 cup dry)', pantryIds: ['rice'] },
      { label: 'Garlic, Jeera, Haldi & Dried Red Chilli', pantryIds: ['adrak_lahsun', 'indian_masale', 'green_red_chilli'] },
      { label: 'Tamatar & Fresh Dhaniya', pantryIds: ['tamatar_pyaz', 'palak_greens'] },
    ],
    steps: [
      'Boil washed masoor dal with haldi, chopped tomato, and salt until soft and creamy.',
      'Prepare a 1-tsp ghee tadka with sliced garlic, jeera, hing, and whole dry red chilli.',
      'Pour sizzling tadka over dal and top with fresh coriander.',
      'Serve alongside steamed rice and sliced cucumber.',
    ],
    calories: 405, protein: 17, carbs: 70, fat: 6, fiber: 9, sugar: 3,
    bodySystems: ['Digestion', 'Heart', 'Liver'],
    bestTimeToEat: 'Light Dinner (7:30–8:30 PM)',
    nutritionNote: 'Iron-rich red lentils with garlic prebiotics for calm evening digestion.',
  },
];

function recipeIngredientAvailable(
  ing: { label: string; pantryIds: string[]; extraKeywords?: string[] },
  selectedSet: Set<string>,
  extraTokensLower: string[],
): boolean {
  if (ing.pantryIds.some((id) => selectedSet.has(id))) return true;
  if (extraTokensLower.length === 0) return false;
  const searchTerms = [
    ing.label.toLowerCase(),
    ...(ing.extraKeywords ?? []).map((k) => k.toLowerCase()),
  ];
  return extraTokensLower.some((extra) =>
    searchTerms.some((term) => term.includes(extra) || extra.includes(term)),
  );
}

/**
 * Deterministic ICMR-NIN pantry matcher that ALWAYS returns 4-6 authentic Indian recipes
 * matching selected kitchen ingredients, Hinglish extras, diet & meal filter — even offline.
 */
export function matchPantryRecipes(params: {
  selectedPantryIds: string[];
  extraItemsText: string;
  mealFilter: KitchenMealFilterId;
  dietPreference: DietPreference;
  limit?: number;
}): KitchenRecipeItem[] {
  const canEatEggs = allowsEggsForDiet(params.dietPreference);
  const selectedSet = new Set(params.selectedPantryIds);
  const extraTokens = parseExtraHomeItems(params.extraItemsText).map((s) => s.toLowerCase());
  const limit = Math.max(4, Math.min(8, params.limit ?? 6));

  const eligible = BASELINE_KITCHEN_RECIPES.filter((recipe) => {
    if (recipe.dietTag === 'egg' && !canEatEggs) return false;
    if (recipe.dietTag === 'non_veg' && params.dietPreference !== 'non_vegetarian') return false;
    if (params.mealFilter !== 'all' && !recipe.mealTypes.includes(params.mealFilter)) {
      return false;
    }
    return true;
  });

  const pool =
    eligible.length >= limit
      ? eligible
      : BASELINE_KITCHEN_RECIPES.filter(
          (recipe) => !(recipe.dietTag === 'egg' && !canEatEggs),
        );

  const scored = pool.map((recipe) => {
    const usedIngredients: string[] = [];
    const missingIngredients: string[] = [];

    for (const ing of recipe.ingredients) {
      if (recipeIngredientAvailable(ing, selectedSet, extraTokens)) {
        usedIngredients.push(ing.label);
      } else {
        missingIngredients.push(ing.label);
      }
    }

    const mealMatchBoost =
      params.mealFilter === 'all' || recipe.mealTypes.includes(params.mealFilter) ? 30 : 0;
    const coverageRatio =
      recipe.ingredients.length > 0 ? usedIngredients.length / recipe.ingredients.length : 0;
    const score = mealMatchBoost + usedIngredients.length * 10 + coverageRatio * 20;

    return {
      score,
      item: {
        id: recipe.id,
        titleEnglish: recipe.titleEnglish,
        titleHindi: recipe.titleHindi,
        prepCookTime: recipe.prepCookTime,
        cookingStyle: recipe.cookingStyle,
        mealTypes: recipe.mealTypes,
        suggestedSlotId: recipe.suggestedSlotId,
        dietTag: recipe.dietTag,
        usedIngredients,
        missingIngredients: missingIngredients.slice(0, 3),
        steps: recipe.steps,
        calories: recipe.calories,
        protein: recipe.protein,
        carbs: recipe.carbs,
        fat: recipe.fat,
        fiber: recipe.fiber,
        sugar: recipe.sugar,
        bodySystems: recipe.bodySystems,
        bestTimeToEat: recipe.bestTimeToEat,
        nutritionNote: recipe.nutritionNote,
        photoUrl: recipe.photoUrl,
        youtubeUrl: buildYoutubeRecipeUrl(recipe.titleEnglish),
        isLiveAi: false,
      } satisfies KitchenRecipeItem,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((entry) => entry.item);
}

const VALID_BODY_SYSTEMS: BodyGoalTag[] = [
  'Skin',
  'Hair',
  'Liver',
  'Heart',
  'Bones',
  'Digestion',
  'Brain',
  'Muscle',
];

const VALID_COOKING_STYLES: CookingStyleBadge[] = [
  'Low Oil',
  'Steamed',
  'Tawa Roasted',
  'One-Pot',
];

const VALID_SLOT_IDS: MealSlotId[] = [
  'early_morning',
  'breakfast',
  'mid_morning',
  'lunch',
  'evening_snack',
  'dinner',
];

function clampMetric(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n * 10) / 10));
}

function normalizeCookingStyle(value: unknown): CookingStyleBadge {
  const s = String(value ?? '').trim().toLowerCase();
  const match = VALID_COOKING_STYLES.find((style) => style.toLowerCase() === s);
  if (match) return match;
  if (s.includes('steam') || s.includes('boil')) return 'Steamed';
  if (s.includes('tawa') || s.includes('roast') || s.includes('grill')) return 'Tawa Roasted';
  if (s.includes('pot') || s.includes('khichdi') || s.includes('pulao')) return 'One-Pot';
  return 'Low Oil';
}

function normalizeSlotId(value: unknown, mealFilter: KitchenMealFilterId): MealSlotId {
  const s = String(value ?? '').trim().toLowerCase();
  if (VALID_SLOT_IDS.includes(s as MealSlotId)) return s as MealSlotId;
  if (mealFilter === 'breakfast' || s.includes('breakfast') || s.includes('morning')) {
    return 'breakfast';
  }
  if (mealFilter === 'evening_snack' || s.includes('snack') || s.includes('evening')) {
    return 'evening_snack';
  }
  if (mealFilter === 'light_dinner' || s.includes('dinner') || s.includes('night')) {
    return 'dinner';
  }
  return 'lunch';
}

export function normalizeKitchenRecipesResponse(
  rawList: unknown,
  mealFilter: KitchenMealFilterId,
): KitchenRecipeItem[] {
  if (!Array.isArray(rawList)) return [];
  const results: KitchenRecipeItem[] = [];

  rawList.slice(0, 6).forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const obj = entry as Record<string, unknown>;
    const titleEnglish = String(obj.titleEnglish ?? '').trim();
    if (titleEnglish.length < 3) return;

    const titleHindi = String(obj.titleHindi ?? '').trim() || titleEnglish;
    const prepCookTime = String(obj.prepCookTime ?? '20 mins').trim().slice(0, 32);
    const usedIngredients = Array.isArray(obj.usedIngredients)
      ? obj.usedIngredients
          .map((s) => String(s ?? '').trim())
          .filter((s) => s.length >= 2)
          .slice(0, 8)
      : [];
    const missingIngredients = Array.isArray(obj.missingIngredients)
      ? obj.missingIngredients
          .map((s) => String(s ?? '').trim())
          .filter((s) => s.length >= 2)
          .slice(0, 4)
      : [];
    const steps = Array.isArray(obj.steps)
      ? obj.steps
          .map((s) => String(s ?? '').trim())
          .filter((s) => s.length >= 4)
          .slice(0, 7)
      : [];
    const bodySystemsRaw = Array.isArray(obj.bodySystems) ? obj.bodySystems : [];
    const bodySystems = bodySystemsRaw
      .map((s) => {
        const lower = String(s ?? '').trim().toLowerCase();
        return VALID_BODY_SYSTEMS.find((tag) => tag.toLowerCase() === lower);
      })
      .filter((tag): tag is BodyGoalTag => Boolean(tag))
      .slice(0, 4);

    results.push({
      id: `ai_kitchen_${Date.now()}_${idx}`,
      titleEnglish: titleEnglish.slice(0, 120),
      titleHindi: titleHindi.slice(0, 120),
      prepCookTime,
      cookingStyle: normalizeCookingStyle(obj.cookingStyle),
      mealTypes: mealFilter === 'all' ? ['lunch'] : [mealFilter],
      suggestedSlotId: normalizeSlotId(obj.suggestedSlotId, mealFilter),
      dietTag: 'veg',
      usedIngredients: usedIngredients.length > 0 ? usedIngredients : ['Selected home pantry'],
      missingIngredients,
      steps:
        steps.length > 0
          ? steps
          : [
              'Wash and prep the selected vegetables, grains, and protein ingredients.',
              'Cook using minimal oil (1 tsp) with jeera, haldi, ginger-garlic, and fresh herbs.',
              'Serve warm paired with curd or fresh salad for balanced digestion.',
            ],
      calories: Math.round(clampMetric(obj.calories, 80, 1400, 380)),
      protein: clampMetric(obj.protein, 1, 90, 18),
      carbs: clampMetric(obj.carbs, 2, 160, 45),
      fat: clampMetric(obj.fat, 0.5, 60, 10),
      fiber: clampMetric(obj.fiber, 0.5, 40, 8),
      sugar: clampMetric(obj.sugar, 0, 50, 4),
      bodySystems: bodySystems.length > 0 ? bodySystems : ['Digestion', 'Muscle'],
      bestTimeToEat: String(obj.bestTimeToEat ?? 'Lunch (1–2 PM)').trim().slice(0, 60),
      nutritionNote: String(
        obj.nutritionNote ?? 'Balanced Indian home meal calibrated to ICMR-NIN guidelines.',
      )
        .trim()
        .slice(0, 180),
      photoUrl: resolveRecipePhotoUrl(titleEnglish),
      youtubeUrl: buildYoutubeRecipeUrl(titleEnglish),
      isLiveAi: true,
    });
  });

  return results;
}

/**
 * Matches any missing recipe ingredient or healthy substitute name to our Food Encyclopedia
 * catalog, or builds a clean Buy-List-compatible FoodEncyclopediaItem fallback.
 */
export function resolveIngredientToBuyListEntry(
  rawName: string,
  catalog: FoodEncyclopediaItem[] = FOOD_ENCYCLOPEDIA_ITEMS,
): { food: FoodEncyclopediaItem; unitNote: string } {
  const withoutParens = rawName
    .replace(/\([^)]*\)/g, '')
    .replace(/\b\d+(\.\d+)?\s*(g|gm|ml|cup|cups|tbsp|tsp|small|medium|large|piece|pieces|katori)\b/gi, '')
    .trim();

  const strippedPrep = withoutParens
    .replace(
      /\b(fresh|chopped|grated|soaked|roasted|boiled|crumbled|diced|steamed|minced|sliced|warm|ripe|plain|homemade|thick|thin|dry|cooked|mashed|peeled|whole|small|medium|large|handful|pinch|of)\b/gi,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();

  const lookupQuery = strippedPrep || withoutParens || rawName.trim();
  const displayName = withoutParens || rawName.trim();

  const matches = filterEncyclopediaFoods(catalog, {
    query: lookupQuery,
    letter: 'All',
    category: 'All 8 Categories',
    region: 'All',
  });

  if (matches.length > 0) {
    const matched = matches[0];
    return {
      food: matched,
      unitNote:
        matched.category === 'Packaged & Grocery' ? '1 pack / jar' : '500g / 1 fresh pack',
    };
  }

  const slug = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40);

  const syntheticFood: FoodEncyclopediaItem = {
    id: `kitchen_buy_${slug || 'item'}`,
    foodName: displayName,
    regionalName: 'Kitchen Grocery Item',
    searchAliases: [lookupQuery.toLowerCase()],
    category: 'Packaged & Grocery',
    region: 'All India',
    isVeg: true,
    brandName: null,
    photoUrl:
      'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=360&h=360&fit=crop&auto=format&q=80',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 100,
    pieceGrams: 100,
    pieceLabel: '100g',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Cooked',
    calories: 120,
    protein: 4,
    carbs: 18,
    totalFat: 2,
    saturatedFat: 0.4,
    fiber: 3,
    totalSugar: 2,
    addedSugar: 0,
    calcium: 35,
    iron: 1.5,
    magnesium: 25,
    potassium: 180,
    sodium: 15,
    vitamins: ['C', 'B'],
    foodBenefits: ['Fresh Indian kitchen ingredient for balanced home-cooked meals.'],
    considerations: ['Choose fresh, minimally processed varieties with low added sodium.'],
    allergens: [],
    source: 'ICMR-NIN Kitchen Guide',
  };

  return {
    food: syntheticFood,
    unitNote: '1 pack / 500g',
  };
}

/**
 * Pure helper to save any AI Kitchen recipe directly into a chosen Day & Meal Slot
 * of the user's 7-Day Meal Planner while preserving alarms and all other slots.
 */
export function applyKitchenRecipeToWeeklyPlan(
  plan: WeeklyMealPlanState,
  recipe: KitchenRecipeItem,
  dayKey: DayOfWeekKey,
  slotId: MealSlotId,
): WeeklyMealPlanState {
  const currentDay = plan.days[dayKey];
  if (!currentDay) return plan;

  const slotDef =
    MEAL_SLOT_DEFINITIONS.find((def) => def.slotId === slotId) ?? MEAL_SLOT_DEFINITIONS[3];

  let updatedExisting = false;
  const nextSlots: PlannedMealSlot[] = currentDay.slots.map((slot) => {
    if (slot.slotId !== slotId) return slot;
    updatedExisting = true;
    return {
      ...slot,
      dishName: recipe.titleEnglish,
      portionNote: `${recipe.prepCookTime} · ${recipe.cookingStyle}`,
      calories: Math.round(recipe.calories),
      protein: Math.round(recipe.protein),
      carbs: Math.round(recipe.carbs),
      fats: Math.round(recipe.fat),
      fiber: Math.round(recipe.fiber),
    };
  });

  if (!updatedExisting) {
    nextSlots.push({
      slotId: slotDef.slotId,
      slotLabel: slotDef.slotLabel,
      time24: slotDef.defaultTime24,
      dishName: recipe.titleEnglish,
      portionNote: `${recipe.prepCookTime} · ${recipe.cookingStyle}`,
      calories: Math.round(recipe.calories),
      protein: Math.round(recipe.protein),
      carbs: Math.round(recipe.carbs),
      fats: Math.round(recipe.fat),
      fiber: Math.round(recipe.fiber),
      alarmEnabled: true,
    });
  }

  return {
    ...plan,
    days: {
      ...plan.days,
      [dayKey]: {
        ...currentDay,
        slots: nextSlots,
      },
    },
  };
}

// ============================================================================
// PART 3: SMART INGREDIENT SUBSTITUTION TOOL ("HEALTHY KITCHEN SWAPS")
// ============================================================================

export const HEALTHY_KITCHEN_SWAPS_CATALOG: KitchenSubstituteGuide[] = [
  {
    id: 'swap_maida',
    originalIngredient: 'Maida (Refined White Flour)',
    originalHindi: 'मैदा',
    originalSummary: '364 kcal · 2.7g Fiber · High GI, stripped bran & micronutrients',
    alternatives: [
      {
        name: 'Whole Wheat Atta (Chakki Fresh)',
        hindiName: 'गेहूँ का आटा',
        whyBetter: 'Retains wheat bran & germ for steady energy and smoother digestion.',
        macroDiffBadges: ['+8.5g Fiber / 100g', '+2.1g Protein', 'Lower GI'],
        usageTip: 'Use 1:1 for phulka rotis, homemade parathas, cheela, and baked snacks.',
        buyQuery: 'Whole Wheat Atta',
        caloriesDeltaLabel: '-23 kcal / 100g',
        fiberDeltaLabel: '+8.5g Fiber',
      },
      {
        name: 'Ragi / Jowar Millet Atta',
        hindiName: 'रागी / ज्वार आटा',
        whyBetter: 'Naturally gluten-free Indian millets packed with calcium, iron & prebiotic fiber.',
        macroDiffBadges: ['+344mg Calcium (Ragi)', '+8.8g Fiber', 'Gut-Friendly'],
        usageTip: 'Mix 50:50 with wheat atta for soft rotis or make crispy instant ragi dosa.',
        buyQuery: 'Ragi Atta',
        caloriesDeltaLabel: '-36 kcal / 100g',
        fiberDeltaLabel: '+8.8g Fiber',
      },
    ],
  },
  {
    id: 'swap_white_sugar',
    originalIngredient: 'White Sugar (Refined)',
    originalHindi: 'सफ़ेद चीनी',
    originalSummary: '398 kcal · 0g Fiber · 99.8g Rapid-spike sucrose, zero minerals',
    alternatives: [
      {
        name: 'Jaggery (Gur) in Moderation',
        hindiName: 'गुड़ (सीमित मात्रा में)',
        whyBetter: 'Unrefined cane sweetener with trace iron & potassium; still use sparingly (1–2 tsp max).',
        macroDiffBadges: ['Trace Iron & Minerals', 'Unbleached', 'Use in Moderation'],
        usageTip: 'Add grated gur to warm dalia, oats, or chai after switching off the flame so milk does not curdle.',
        buyQuery: 'Jaggery',
        caloriesDeltaLabel: '-15 kcal / 100g',
        fiberDeltaLabel: 'Unrefined Minerals',
      },
      {
        name: 'Seedless Dates (Khajoor) Paste',
        hindiName: 'खजूर पेस्ट',
        whyBetter: 'Whole-fruit sweetness buffered with natural fiber and potassium.',
        macroDiffBadges: ['+7.5g Fiber / 100g', '+656mg Potassium', 'Whole Fruit'],
        usageTip: 'Blend 2 soaked dates into milk smoothies, kheer, or homemade laddoos instead of refined sugar.',
        buyQuery: 'Dates',
        caloriesDeltaLabel: '-116 kcal / 100g',
        fiberDeltaLabel: '+7.5g Fiber',
      },
    ],
  },
  {
    id: 'swap_fried_puri_pakoda',
    originalIngredient: 'Deep-Fried Puri / Pakoda',
    originalHindi: 'तली पूरी / पकौड़ा',
    originalSummary: '340–420 kcal · 18–24g Oil/Fat · High reused trans-fat load',
    alternatives: [
      {
        name: 'Tawa Moong Dal / Besan Chilla',
        hindiName: 'तवा मूंग दाल / बेसन चीला',
        whyBetter: 'Same savoury Indian crunch with 70% less oil and double the plant protein.',
        macroDiffBadges: ['-14g Fat / serving', '+9g Protein', 'Tawa Roasted'],
        usageTip: 'Add grated lauki, palak, and ajwain to besan batter and cook with just 1/2 tsp oil.',
        buyQuery: 'Besan',
        caloriesDeltaLabel: '-150 kcal / serving',
        fiberDeltaLabel: '+5.2g Fiber',
      },
      {
        name: 'Steamed Dhokla or Baked Methi Thepla',
        hindiName: 'स्टीम्ड ढोकला / मेथी थेपला',
        whyBetter: 'Fermented steamed besan is light on the stomach and naturally low in saturated fat.',
        macroDiffBadges: ['-16g Oil / serving', 'Fermented Gut Boost', 'Light Digestion'],
        usageTip: 'Pair 2 pieces of steamed khaman dhokla with green pudina chutney at 5 PM chai time.',
        buyQuery: 'Moong Dal',
        caloriesDeltaLabel: '-175 kcal / serving',
        fiberDeltaLabel: '+4.5g Fiber',
      },
    ],
  },
  {
    id: 'swap_cream_mayo',
    originalIngredient: 'Heavy Cream / Eggless Mayo',
    originalHindi: 'क्रीम / मेयोनीज़',
    originalSummary: '340–680 kcal · 35–70g Fat · Refined seed oils & thickeners',
    alternatives: [
      {
        name: 'Thick Hung Curd (Chakka Dahi) Paste',
        hindiName: 'हंग कर्ड / चक्का दही',
        whyBetter: 'Creamy velvety texture with live probiotics, calcium, and 80% fewer calories than mayo.',
        macroDiffBadges: ['-480 kcal / 100g', '+7g Protein', 'Probiotic Calcium'],
        usageTip: 'Whisk hung curd with roasted garlic, black pepper, mint, and lemon for sandwiches & gravies.',
        buyQuery: 'Curd',
        caloriesDeltaLabel: '-480 kcal / 100g',
        fiberDeltaLabel: '+7g Protein',
      },
      {
        name: 'Soaked Cashew-Melon Seed Paste (Small Portion)',
        hindiName: 'काजू-मगज पेस्ट',
        whyBetter: 'Whole-food healthy fats for rich restaurant-style paneer curries without refined seed oils.',
        macroDiffBadges: ['Whole-Food Fats', 'Zero Emulsifiers', '+Magnesium'],
        usageTip: 'Blend 6 soaked cashews + 1 tbsp magaj seeds with warm water for silky shahi gravy.',
        buyQuery: 'Cashews',
        caloriesDeltaLabel: '-190 kcal / 100g',
        fiberDeltaLabel: '+3.3g Fiber',
      },
    ],
  },
  {
    id: 'swap_white_rice',
    originalIngredient: 'Polished White Rice',
    originalHindi: 'सफ़ेद पॉलिश चावल',
    originalSummary: '356 kcal · 0.6g Fiber · Higher glycemic load when eaten plain',
    alternatives: [
      {
        name: 'Hand-Pounded Brown Rice',
        hindiName: 'ब्राउन राइस',
        whyBetter: 'Retains outer bran layer with magnesium, B-vitamins, and slower glucose release.',
        macroDiffBadges: ['+3.0g Fiber / 100g', '+110mg Magnesium', 'Slower Energy'],
        usageTip: 'Soak brown rice for 30 minutes before cooking so grains turn fluffy and easy to digest.',
        buyQuery: 'Brown Rice',
        caloriesDeltaLabel: '-10 kcal / 100g',
        fiberDeltaLabel: '+3.0g Fiber',
      },
      {
        name: 'Broken Wheat Daliya / Quinoa',
        hindiName: 'दलिया / क्विनोआ',
        whyBetter: 'Higher protein and 5x more fiber per katori for superior fullness during weight management.',
        macroDiffBadges: ['+6.5g Fiber / 100g', '+5.5g Protein', 'High Satiety'],
        usageTip: 'Make vegetable masala daliya khichdi or pulao in a pressure cooker in just 12 minutes.',
        buyQuery: 'Daliya',
        caloriesDeltaLabel: '-25 kcal / 100g',
        fiberDeltaLabel: '+6.5g Fiber',
      },
    ],
  },
  {
    id: 'swap_packaged_namkeen',
    originalIngredient: 'Packaged Namkeen / Bhujia',
    originalHindi: 'पैकेट नमकीन / भुजिया',
    originalSummary: '540 kcal · 34g Palm Oil · ~750mg Sodium per 100g',
    alternatives: [
      {
        name: 'Roasted Chana (Bhuna Chana)',
        hindiName: 'भुना चना',
        whyBetter: 'Crunchy Indian classic with 3x protein, zero palm oil, and strong fiber satiety.',
        macroDiffBadges: ['-28g Oil / 100g', '+14g Protein', '+10g Fiber'],
        usageTip: 'Mix 1 handful bhuna chana with chopped onion, tomato, lemon & dhaniya for evening crunch.',
        buyQuery: 'Roasted Chana',
        caloriesDeltaLabel: '-185 kcal / 100g',
        fiberDeltaLabel: '+10.2g Fiber',
      },
      {
        name: 'Dry-Roasted Makhana (Fox Nuts)',
        hindiName: 'भुना मखाना',
        whyBetter: 'Ultra-light low-fat crunch with calcium and magnesium—ideal alongside evening chai.',
        macroDiffBadges: ['-32g Fat / 100g', 'Zero Palm Oil', 'Low Sodium'],
        usageTip: 'Dry-roast 1 bowl makhana with 1/2 tsp ghee, haldi, black pepper, and rock salt.',
        buyQuery: 'Makhana',
        caloriesDeltaLabel: '-193 kcal / 100g',
        fiberDeltaLabel: '+7.6g Fiber',
      },
    ],
  },
];

export function findLocalKitchenSwap(query: string): KitchenSubstituteGuide | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  for (const guide of HEALTHY_KITCHEN_SWAPS_CATALOG) {
    const haystack = `${guide.originalIngredient} ${guide.originalHindi} ${guide.id}`.toLowerCase();
    if (haystack.includes(q)) return guide;
    const words = q.split(/\s+/).filter((w) => w.length >= 3);
    if (words.length > 0 && words.every((w) => haystack.includes(w))) {
      return guide;
    }
  }
  return null;
}

export function normalizeKitchenSubstituteResponse(
  raw: unknown,
  fallbackIngredient: string,
): KitchenSubstituteGuide | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawAlts = Array.isArray(obj.alternatives) ? obj.alternatives : [];
  const alternatives: KitchenSubstituteAlternative[] = [];

  for (const entry of rawAlts.slice(0, 3)) {
    if (!entry || typeof entry !== 'object') continue;
    const a = entry as Record<string, unknown>;
    const name = String(a.name ?? '').trim();
    if (name.length < 2) continue;

    alternatives.push({
      name: name.slice(0, 90),
      hindiName: String(a.hindiName ?? '').trim().slice(0, 80) || name.slice(0, 80),
      whyBetter: String(
        a.whyBetter ?? 'Whole-food Indian alternative with better fiber and nutrient density.',
      )
        .trim()
        .slice(0, 200),
      macroDiffBadges: Array.isArray(a.macroDiffBadges)
        ? a.macroDiffBadges
            .map((b) => String(b ?? '').trim())
            .filter((b) => b.length >= 2)
            .slice(0, 4)
        : ['Higher Fiber', 'Whole-Food Swap'],
      usageTip: String(
        a.usageTip ?? 'Use directly in everyday Indian home cooking with minimal oil.',
      )
        .trim()
        .slice(0, 180),
      buyQuery: String(a.buyQuery ?? name).trim().slice(0, 60),
      caloriesDeltaLabel: String(a.caloriesDeltaLabel ?? 'Cleaner Calories').trim().slice(0, 40),
      fiberDeltaLabel: String(a.fiberDeltaLabel ?? '+Higher Fiber').trim().slice(0, 40),
    });
  }

  if (alternatives.length === 0) return null;

  return {
    id: `ai_swap_${Date.now()}`,
    originalIngredient:
      String(obj.originalIngredient ?? fallbackIngredient).trim().slice(0, 90) ||
      fallbackIngredient,
    originalHindi: String(obj.originalHindi ?? '').trim().slice(0, 60),
    originalSummary: String(
      obj.originalSummary ?? 'Refined or calorie-dense everyday kitchen ingredient.',
    )
      .trim()
      .slice(0, 160),
    alternatives,
    isLiveAi: true,
  };
}
