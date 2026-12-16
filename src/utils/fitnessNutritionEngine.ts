import type {
  DietPreference,
  ExerciseActivity,
  FoodEncyclopediaItem,
  OnboardingData,
} from '../types/nutriscan';

export type FitnessActivityId =
  | 'no_regular_exercise'
  | 'yoga'
  | 'walking'
  | 'running'
  | 'gym'
  | 'strength_training'
  | 'sports'
  | 'cycling'
  | 'swimming'
  | 'general_fitness';

export interface FitnessBuyFoodRef {
  foodId: string;
  label: string;
  portionHint: string;
  whyItHelps: string;
  /** Optional diet gate: 'egg' shown to eggetarian/non_veg/standard; 'dairy' hidden for vegan */
  dietTag?: 'all' | 'dairy' | 'egg';
}

export interface ActivityMacroRole {
  nutrient: 'Carbohydrates' | 'Natural Protein' | 'Dietary Fiber';
  accent: 'amber' | 'rose' | 'emerald';
  roleHeadline: string;
  explanation: string;
  indianWholeFoods: string;
}

export interface HydrationDrinkOption {
  foodId: string;
  name: string;
  regionalName: string;
  timing: string;
  benefit: string;
  dietTag?: 'all' | 'dairy';
}

export interface FitnessActivityProfile {
  id: FitnessActivityId;
  name: string;
  shortName: string;
  assistantTitle: string;
  focusSummary: string;
  plateRatioLabel: string;
  extraWaterMl: number;
  preActivityTiming: string;
  preActivityNote: string;
  preActivityOptions: FitnessBuyFoodRef[];
  postActivityTiming: string;
  postActivityNote: string;
  postActivityMeals: FitnessBuyFoodRef[];
  macroRoles: ActivityMacroRole[];
  hydrationSummary: string;
  hydrationDrinks: HydrationDrinkOption[];
  naturalFoodReminder: string;
}

export interface NaturalWellnessPillar {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  iconKey: 'vegetables' | 'meditation' | 'sleep' | 'nature' | 'smile';
}

export const FITNESS_DISCLAIMER_TEXT =
  'Educational fitness & nutrition guidance only — no medicines or supplements prescribed. Consult a qualified doctor for any illness, pain, or medical condition.';

export const ANTI_SUPPLEMENT_POLICY = {
  title: 'Natural Whole Foods First — No Supplements Needed',
  summary:
    'Meet your daily protein, stamina, and recovery needs through home-cooked Indian dals, dairy, nuts, seeds, whole grains, seasonal fruits, and fresh vegetables. Everyday fitness does not require commercial protein powders, fat burners, pre-workout stimulants, or synthetic supplements.',
  pillars: [
    'Home-cooked protein: Moong/masoor/chana dal, rajma, kala chana, soya chunks, curd, paneer, toned milk, and eggs (if eaten).',
    'Natural energy & stamina: Banana, rolled oats, Indori poha, sweet potato, whole wheat phulka, jowar/bajra/ragi roti.',
    'Zero synthetic shortcuts: Skip unnecessary whey powders, fat burners, or heavily sweetened energy drinks.',
  ],
} as const;

export const EVERYDAY_NATURAL_HEALTH_PILLARS: NaturalWellnessPillar[] = [
  {
    id: 'fresh_vegetables',
    title: 'Fresh Vegetables & Whole Home Food',
    subtitle: 'Daily seasonal sabziyan & fruits',
    description:
      'Fill half your thali with fresh seasonal sabziyan, leafy greens, and whole fruits for natural vitamins, minerals, and antioxidants.',
    iconKey: 'vegetables',
  },
  {
    id: 'meditation_pranayama',
    title: 'Meditation & Pranayama (10–15 mins)',
    subtitle: 'Calm breathing & mindful eating',
    description:
      'Spend 10–15 minutes with Anulom Vilom, Bhramari, or quiet seated breathing to steady the mind and eat with better awareness.',
    iconKey: 'meditation',
  },
  {
    id: 'stress_sleep',
    title: 'Stress Reduction & Restful Sleep',
    subtitle: '7–8 hours quality recovery',
    description:
      'Lowering daily stress and protecting consistent night sleep supports healthy digestion, steady appetite, and natural muscle recovery.',
    iconKey: 'sleep',
  },
  {
    id: 'nature_sunlight',
    title: 'Time in Nature & Morning Sunlight',
    subtitle: 'Fresh air & natural Vitamin D',
    description:
      'Step outside for 15–20 minutes of gentle morning sunlight and greenery to refresh mood and support natural Vitamin D synthesis.',
    iconKey: 'nature',
  },
  {
    id: 'smile_mindset',
    title: 'Smile & Positive Mindset',
    subtitle: 'Joyful everyday mind-body balance',
    description:
      'Staying relaxed, grateful, and smiling through everyday routines keeps stress low and turns healthy eating into a lifelong joy.',
    iconKey: 'smile',
  },
];

/**
 * Custom whole-food items not yet in the base Food Encyclopedia catalog so
 * every "+ Buy" button inside Module 5 resolves to real ICMR-NIN macro data
 * inside SmartBuyListModal (no 0g macros!).
 */
export const FITNESS_SUPPLEMENTAL_BUY_FOODS: FoodEncyclopediaItem[] = [
  {
    id: 'fit_coconut_water',
    foodName: 'Fresh Tender Coconut Water (Nariyal Pani)',
    regionalName: 'Nariyal Pani / Elaneer',
    category: 'Fruits (Phal)',
    region: 'All India',
    isVeg: true,
    brandName: null,
    photoUrl: '',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 240,
    pieceGrams: 300,
    pieceLabel: '1 Whole Tender Coconut',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Raw',
    calories: 24,
    protein: 0.7,
    carbs: 4.5,
    totalFat: 0.2,
    saturatedFat: 0.1,
    fiber: 1.1,
    totalSugar: 3.7,
    addedSugar: 0,
    calcium: 24,
    iron: 0.3,
    magnesium: 25,
    potassium: 250,
    sodium: 105,
    vitamins: ['C', 'B'],
    foodBenefits: ['Natural potassium-rich electrolyte hydration after walking, running, or yoga.'],
    considerations: ['Choose fresh unsweetened tender coconut water over packaged variants.'],
    allergens: [],
    source: 'ICMR-NIN IFCT 2017',
  },
  {
    id: 'fit_nimbu_pani',
    foodName: 'Fresh Lemons & Black Salt (Nimbu Pani Kit)',
    regionalName: 'Nimbu & Kala Namak',
    category: 'Fruits (Phal)',
    region: 'All India',
    isVeg: true,
    brandName: null,
    photoUrl: '',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 250,
    pieceGrams: 50,
    pieceLabel: '1 Fresh Lemon',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Raw',
    calories: 29,
    protein: 1.1,
    carbs: 9.3,
    totalFat: 0.3,
    saturatedFat: 0,
    fiber: 2.8,
    totalSugar: 2.5,
    addedSugar: 0,
    calcium: 26,
    iron: 0.6,
    magnesium: 8,
    potassium: 138,
    sodium: 2,
    vitamins: ['C'],
    foodBenefits: ['Vitamin C and refreshing natural electrolyte replenishment with a pinch of rock/black salt.'],
    considerations: ['Keep added sugar minimal or skip refined sugar entirely.'],
    allergens: [],
    source: 'ICMR-NIN IFCT 2017',
  },
  {
    id: 'fit_roasted_chana',
    foodName: 'Roasted Bengal Gram (Bhuna Chana)',
    regionalName: 'Bhuna Chana / Putnala Pappu',
    category: 'Dal & Pulses',
    region: 'All India',
    isVeg: true,
    brandName: null,
    photoUrl: '',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 50,
    pieceGrams: 30,
    pieceLabel: '1 Handful (30g)',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Raw',
    calories: 369,
    protein: 22.5,
    carbs: 58.1,
    totalFat: 5.2,
    saturatedFat: 0.6,
    fiber: 16.8,
    totalSugar: 4.2,
    addedSugar: 0,
    calcium: 58,
    iron: 9.5,
    magnesium: 130,
    potassium: 718,
    sodium: 37,
    vitamins: ['B'],
    foodBenefits: ['High-fiber, affordable plant protein snack ideal before gym, running, or evening workouts.'],
    considerations: ['Pair with water so high fiber digests comfortably.'],
    allergens: [],
    source: 'ICMR-NIN IFCT 2017',
  },
  {
    id: 'fit_boiled_eggs',
    foodName: 'Whole Farm Eggs (Ande)',
    regionalName: 'Desi / Farm Anda',
    category: 'Dairy',
    region: 'All India',
    isVeg: false,
    brandName: null,
    photoUrl: '',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 100,
    pieceGrams: 50,
    pieceLabel: '1 Whole Egg',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Boiled',
    calories: 135,
    protein: 13.3,
    carbs: 0.7,
    totalFat: 9.2,
    saturatedFat: 2.8,
    fiber: 0,
    totalSugar: 0.4,
    addedSugar: 0,
    calcium: 49,
    iron: 1.8,
    magnesium: 11,
    potassium: 138,
    sodium: 142,
    vitamins: ['D', 'B', 'A'],
    foodBenefits: ['Complete whole-food protein with all essential amino acids for post-workout muscle repair.'],
    considerations: ['Prefer boiled or lightly cooked preparation over deep-fried omelettes.'],
    allergens: ['Egg'],
    source: 'ICMR-NIN IFCT 2017',
  },
  {
    id: 'fit_sattu',
    foodName: 'Roasted Chana Sattu (Natural Cool Drink)',
    regionalName: 'Chana Sattu',
    category: 'Dal & Pulses',
    region: 'Bihar',
    isVeg: true,
    brandName: null,
    photoUrl: '',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 40,
    pieceGrams: 30,
    pieceLabel: '2 Tbsp (30g)',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Raw',
    calories: 382,
    protein: 21.8,
    carbs: 61.5,
    totalFat: 5.4,
    saturatedFat: 0.7,
    fiber: 14.5,
    totalSugar: 3.1,
    addedSugar: 0,
    calcium: 62,
    iron: 8.6,
    magnesium: 118,
    potassium: 690,
    sodium: 28,
    vitamins: ['B'],
    foodBenefits: ['Traditional Indian cooling whole-food protein and slow-release energy drink with lemon and roasted jeera.'],
    considerations: ['Whisk with cold water, lemon juice, and a pinch of kala namak instead of excess sugar.'],
    allergens: [],
    source: 'ICMR-NIN IFCT 2017',
  },
  {
    id: 'fit_cucumber',
    foodName: 'Fresh Cucumber (Kheera)',
    regionalName: 'Kheera / Kakdi',
    category: 'Vegetables (Sabzi)',
    region: 'All India',
    isVeg: true,
    brandName: null,
    photoUrl: '',
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 120,
    pieceGrams: 150,
    pieceLabel: '1 Medium Cucumber',
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Raw',
    calories: 16,
    protein: 0.7,
    carbs: 3.6,
    totalFat: 0.1,
    saturatedFat: 0,
    fiber: 0.8,
    totalSugar: 1.7,
    addedSugar: 0,
    calcium: 16,
    iron: 0.3,
    magnesium: 13,
    potassium: 147,
    sodium: 2,
    vitamins: ['K', 'C'],
    foodBenefits: ['95% water content with crisp cooling fiber that keeps meals light and hydrating.'],
    considerations: ['Wash well and eat with peel when tender for extra dietary fiber.'],
    allergens: [],
    source: 'ICMR-NIN IFCT 2017',
  },
];

export const FITNESS_ACTIVITY_PROFILES: FitnessActivityProfile[] = [
  {
    id: 'no_regular_exercise',
    name: 'No Regular Exercise',
    shortName: 'Everyday',
    assistantTitle: 'Everyday Balance Nutrition Assistant',
    focusSummary:
      'Portion balance, high-fiber seasonal vegetables, and steady natural energy without excess calories.',
    plateRatioLabel: '50% Sabzi & Salad · 25% Dal/Curd · 25% Roti/Millet',
    extraWaterMl: 0,
    preActivityTiming: 'Morning & Mid-Morning Routine',
    preActivityNote:
      'Start the day light with hydration and fiber-rich whole foods so energy stays steady through desk work without mid-morning crashes.',
    preActivityOptions: [
      {
        foodId: 'fruit_papaya',
        label: 'Fresh Papaya Bowl (1 katori)',
        portionHint: 'Morning light fruit',
        whyItHelps: 'Gentle fiber and natural enzymes keep digestion light without excess calories.',
      },
      {
        foodId: 'dry_almonds',
        label: '5–6 Soaked Almonds (Badam)',
        portionHint: 'With warm water',
        whyItHelps: 'Healthy fats and Vitamin E provide calm, sustained morning satiety.',
      },
      {
        foodId: 'fruit_guava',
        label: '1 Medium Guava (Amrood)',
        portionHint: 'Mid-morning snack',
        whyItHelps: 'High soluble fiber keeps hunger steady and supports gut regularity.',
      },
    ],
    postActivityTiming: 'Balanced Lunch & Light Dinner',
    postActivityNote:
      'Prioritize home-cooked sabzi, dal, and measured whole-grain portions to avoid afternoon sluggishness.',
    postActivityMeals: [
      {
        foodId: 'dal_moong',
        label: 'Yellow Moong Dal + 2 Phulka Roti',
        portionHint: '1 katori dal + seasonal sabzi',
        whyItHelps: 'Easy-to-digest plant protein with steady complex carbs.',
      },
      {
        foodId: 'veg_lauki',
        label: 'Lauki / Torai / Palak Sabzi + Salad',
        portionHint: 'Half plate colorful veggies',
        whyItHelps: 'High volume, low calorie, rich in natural micronutrients and fiber.',
      },
      {
        foodId: 'dairy_curd',
        label: 'Homemade Curd (Dahi) or Chaas',
        portionHint: '1 small bowl with lunch',
        whyItHelps: 'Probiotic comfort and natural calcium without heavy fat.',
        dietTag: 'dairy',
      },
    ],
    macroRoles: [
      {
        nutrient: 'Carbohydrates',
        accent: 'amber',
        roleHeadline: 'Measured slow-release fuel for steady desk focus',
        explanation:
          'Choose whole-grain phulka, jowar/bajra roti, or small rice portions instead of refined maida snacks so blood sugar stays calm all day.',
        indianWholeFoods: 'Whole wheat phulka, jowar roti, oats, brown rice, seasonal fruits',
      },
      {
        nutrient: 'Natural Protein',
        accent: 'rose',
        roleHeadline: 'Preserves lean tissue and controls cravings',
        explanation:
          'Including dal, curd, paneer, or roasted chana in every meal keeps you fuller longer without needing any synthetic shakes.',
        indianWholeFoods: 'Moong/masoor dal, homemade curd, kala chana, paneer, soya',
      },
      {
        nutrient: 'Dietary Fiber',
        accent: 'emerald',
        roleHeadline: 'Primary anchor for portion control & gut comfort',
        explanation:
          'Fiber from green sabziyan, cucumber salad, and whole pulses slows digestion naturally and prevents overeating.',
        indianWholeFoods: 'Palak, lauki, bhindi, carrot, cucumber, guava, whole dals',
      },
    ],
    hydrationSummary:
      'Sip plain water steadily across the day (about 1 glass every 1.5–2 hours) instead of sugary tea or packaged colas.',
    hydrationDrinks: [
      {
        foodId: 'dairy_buttermilk',
        name: 'Spiced Buttermilk (Jeera Chaas)',
        regionalName: 'Mattha / Chaas',
        timing: 'With or after lunch',
        benefit: 'Cooling probiotic hydration that aids light digestion.',
        dietTag: 'dairy',
      },
      {
        foodId: 'fit_nimbu_pani',
        name: 'Unsweetened Nimbu Pani',
        regionalName: 'Fresh Lemon Water',
        timing: 'Mid-morning or afternoon',
        benefit: 'Vitamin C refresh with zero added sugar.',
      },
      {
        foodId: 'fit_cucumber',
        name: 'Cucumber-Mint Infused Water / Salad',
        regionalName: 'Kheera Pani',
        timing: 'Throughout the day',
        benefit: 'Crisp natural hydration that cuts cravings between meals.',
      },
    ],
    naturalFoodReminder:
      'Consistent portion sizes, 2 bowls of fresh vegetables daily, and a short 15-minute post-meal walk beat any crash diet or fat-burner pill.',
  },
  {
    id: 'yoga',
    name: 'Yoga',
    shortName: 'Yoga',
    assistantTitle: 'Yoga Nutrition Assistant',
    focusSummary:
      'Light sattvic pre-yoga digestion, balanced home-cooked post-yoga recovery, hydration, and adequate protein & fiber.',
    plateRatioLabel: 'Light Sattvic Pre-Practice · Balanced Whole-Food Post-Practice',
    extraWaterMl: 350,
    preActivityTiming: '45–60 mins before Yoga practice',
    preActivityNote:
      'Yoga twists, forward bends, and pranayama feel best on a light stomach. Avoid heavy, oily, or spicy foods right before the mat.',
    preActivityOptions: [
      {
        foodId: 'fruit_banana',
        label: '1 Small Ripe Banana (Kela)',
        portionHint: '45–60 mins before mat',
        whyItHelps: 'Gentle natural potassium and light carbs for calm focus without heaviness.',
      },
      {
        foodId: 'fruit_apple',
        label: 'Fresh Apple Slices (Seb)',
        portionHint: '45–60 mins before mat',
        whyItHelps: 'Crisp sattvic fruit with mild fiber that digests comfortably before asanas.',
      },
      {
        foodId: 'dry_almonds',
        label: '4–5 Soaked & Peeled Almonds + Warm Water',
        portionHint: '30–45 mins before morning yoga',
        whyItHelps: 'Traditional light nourishment with zero bloating during pranayama.',
      },
    ],
    postActivityTiming: '30–60 mins after Shavasana & Pranayama',
    postActivityNote:
      'Rehydrate first with warm water or lemon water, then enjoy a wholesome freshly cooked sattvic Indian meal with protein and fiber.',
    postActivityMeals: [
      {
        foodId: 'dal_moong',
        label: 'Moong Dal + 2 Phulka Roti + Seasonal Sabzi',
        portionHint: 'Balanced home-cooked plate',
        whyItHelps: 'Light, complete plant amino balance with warm spices for smooth absorption.',
      },
      {
        foodId: 'dairy_curd',
        label: 'Fresh Homemade Curd (Dahi) + Kheera Salad',
        portionHint: '1 bowl curd + fresh salad',
        whyItHelps: 'Natural probiotics, calcium, and cooling hydration after practice.',
        dietTag: 'dairy',
      },
      {
        foodId: 'state_guj_khichdi',
        label: 'Moong Dal Vegetable Khichdi',
        portionHint: '1 warm bowl with 1 tsp ghee',
        whyItHelps: 'Classic sattvic recovery bowl pairing whole grains, dal protein, and veggies.',
      },
    ],
    macroRoles: [
      {
        nutrient: 'Carbohydrates',
        accent: 'amber',
        roleHeadline: 'Clean, steady fuel for breath & posture hold',
        explanation:
          'Light pre-yoga fruits and post-yoga phulka or khichdi restore calm energy without causing sluggishness or acid reflux during inversions.',
        indianWholeFoods: 'Banana, apple, phulka roti, moong khichdi, rolled oats, sweet potato',
      },
      {
        nutrient: 'Natural Protein',
        accent: 'rose',
        roleHeadline: 'Supports joint stability, core strength & flexibility',
        explanation:
          'Even gentle Hatha or Vinyasa yoga strengthens muscles; whole dals, curd, paneer, and soaked nuts supply ample natural protein.',
        indianWholeFoods: 'Moong dal, masoor dal, homemade curd, paneer, soaked almonds, pumpkin seeds',
      },
      {
        nutrient: 'Dietary Fiber',
        accent: 'emerald',
        roleHeadline: 'Keeps gut light for pranayama & mindful energy',
        explanation:
          'Seasonal cooked sabziyan and whole fruits keep digestion clean and regular, helping core engagement feel effortless on the mat.',
        indianWholeFoods: 'Lauki, palak, carrot, beetroot, apple, papaya, fresh coriander',
      },
    ],
    hydrationSummary:
      'Sip lukewarm water before practice (avoid gulping right before asanas), then replenish gradually after Shavasana with natural fluids.',
    hydrationDrinks: [
      {
        foodId: 'fit_coconut_water',
        name: 'Fresh Tender Coconut Water',
        regionalName: 'Nariyal Pani',
        timing: '15–20 mins after yoga',
        benefit: 'Light sattvic electrolytes (potassium & magnesium) to refresh after sweat.',
      },
      {
        foodId: 'fit_nimbu_pani',
        name: 'Warm or Room-Temp Nimbu Pani',
        regionalName: 'Lemon + Pinch of Rock Salt',
        timing: 'Morning or post-session',
        benefit: 'Gentle Vitamin C hydration that wakes up digestion naturally.',
      },
      {
        foodId: 'dairy_buttermilk',
        name: 'Light Jeera Chaas (Buttermilk)',
        regionalName: 'Spiced Mattha',
        timing: 'With post-yoga lunch',
        benefit: 'Cooling gut-friendly hydration paired with roasted cumin.',
        dietTag: 'dairy',
      },
    ],
    naturalFoodReminder:
      'Sattvic yoga nutrition honors fresh, warm, home-cooked Indian meals—never rely on artificial powders or caffeine-heavy pre-workouts.',
  },
  {
    id: 'walking',
    name: 'Walking',
    shortName: 'Walking',
    assistantTitle: 'Daily Walking Nutrition Assistant',
    focusSummary:
      'Daily hydration, antioxidant-rich Indian fruits & vegetables, and light natural energy for brisk walks.',
    plateRatioLabel: 'Antioxidant Fruits & Veggies · Steady Hydration · Balanced Meals',
    extraWaterMl: 400,
    preActivityTiming: '20–45 mins before Brisk Walk',
    preActivityNote:
      'Morning walks work well with water alone or a light fruit; evening walks benefit from a small whole-food snack so you do not return overly hungry.',
    preActivityOptions: [
      {
        foodId: 'fruit_apple',
        label: '1 Fresh Apple or Guava',
        portionHint: '30 mins before walk',
        whyItHelps: 'Antioxidant-rich light energy without weighing down your stride.',
      },
      {
        foodId: 'dry_makhana',
        label: 'Dry-Roasted Makhana (1 small bowl)',
        portionHint: 'Before evening walk',
        whyItHelps: 'Light, crunchy whole-food carbs and minerals with minimal fat.',
      },
      {
        foodId: 'dry_almonds',
        label: '5 Soaked Almonds + 2 Dates (Khajoor)',
        portionHint: 'Before early morning walk',
        whyItHelps: 'Quick natural iron and gentle stamina for brisk 45-minute walks.',
      },
    ],
    postActivityTiming: 'Within 45 mins after Walk',
    postActivityNote:
      'Follow your walk with water and a colorful home breakfast or lunch rich in antioxidants and natural protein.',
    postActivityMeals: [
      {
        foodId: 'state_mp_indori_poha',
        label: 'Vegetable Poha with Peanuts & Lemon',
        portionHint: '1 plate with fresh coriander',
        whyItHelps: 'Light iron-rich carbs with Vitamin C from lemon for better absorption.',
      },
      {
        foodId: 'veg_palak',
        label: 'Seasonal Green Sabzi + 2 Multigrain Roti',
        portionHint: 'With carrot-beetroot salad',
        whyItHelps: 'Antioxidants, folate, and dietary fiber support heart and joint health.',
      },
      {
        foodId: 'dal_kala_chana',
        label: 'Sprouted Kala Chana & Tomato Chaat',
        portionHint: '1 bowl with nimbu & ginger',
        whyItHelps: 'Whole-food plant protein and fiber that keep energy buoyant all morning.',
      },
    ],
    macroRoles: [
      {
        nutrient: 'Carbohydrates',
        accent: 'amber',
        roleHeadline: 'Light, steady energy for brisk daily steps',
        explanation:
          'Whole fruits, poha, and multigrain rotis fuel consistent walking pace without sudden sugar spikes.',
        indianWholeFoods: 'Poha, apple, guava, papaya, multigrain roti, makhana',
      },
      {
        nutrient: 'Natural Protein',
        accent: 'rose',
        roleHeadline: 'Maintains lower-body tone and everyday stamina',
        explanation:
          'Moderate whole-food protein from sprouts, dal, curd, and milk keeps leg muscles resilient across daily 7,000–10,000 step routines.',
        indianWholeFoods: 'Sprouted moong/chana, dal, curd, toned milk, peanuts',
      },
      {
        nutrient: 'Dietary Fiber',
        accent: 'emerald',
        roleHeadline: 'Pairs with walking to supercharge heart & gut wellness',
        explanation:
          'Walking stimulates gut motility; colorful seasonal vegetables and fruits supply fiber and protective antioxidants.',
        indianWholeFoods: 'Amla, guava, spinach, carrot, beetroot, tomato, cucumber',
      },
    ],
    hydrationSummary:
      'Drink 1 glass of water 15 minutes before stepping out and 1–2 glasses after returning, especially in warm Indian mornings.',
    hydrationDrinks: [
      {
        foodId: 'fit_nimbu_pani',
        name: 'Nimbu Pani with Pinch of Kala Namak',
        regionalName: 'Fresh Lemon Drink',
        timing: 'After morning/evening walk',
        benefit: 'Refreshes electrolytes and supplies natural Vitamin C.',
      },
      {
        foodId: 'fit_coconut_water',
        name: 'Tender Coconut Water',
        regionalName: 'Nariyal Pani',
        timing: 'After humid/summer walks',
        benefit: 'Naturally replaces sweat potassium without refined sugar.',
      },
      {
        foodId: 'dairy_buttermilk',
        name: 'Spiced Chaas (Buttermilk)',
        regionalName: 'Jeera-Pudina Mattha',
        timing: 'Mid-day hydration',
        benefit: 'Keeps body cool and adds light dairy calcium & probiotics.',
        dietTag: 'dairy',
      },
    ],
    naturalFoodReminder:
      'Daily walking paired with seasonal Indian fruits, colorful sabziyan, and clean hydration builds remarkable lifelong health with zero supplements.',
  },
  {
    id: 'running',
    name: 'Running',
    shortName: 'Running',
    assistantTitle: 'Running & Stamina Nutrition Assistant',
    focusSummary:
      'Complex carbohydrates for sustained stamina, natural electrolyte hydration (nimbu pani & coconut water), and whole-food post-run recovery.',
    plateRatioLabel: 'Complex Carbs for Stamina · Natural Electrolytes · Recovery Protein',
    extraWaterMl: 750,
    preActivityTiming: '45–75 mins before Run',
    preActivityNote:
      'Choose easily digestible natural carbohydrates before running to top up muscle glycogen while keeping your stomach settled.',
    preActivityOptions: [
      {
        foodId: 'fruit_banana',
        label: '1–2 Ripe Bananas (Kela)',
        portionHint: '45 mins before run',
        whyItHelps: 'Classic runner fuel: quick-steady carbs plus potassium to reduce cramping.',
      },
      {
        foodId: 'grain_oats',
        label: 'Small Bowl Rolled Oats with Dates',
        portionHint: '60–75 mins before long run',
        whyItHelps: 'Slow-release complex carbs sustain stamina across 5K–10K runs.',
      },
      {
        foodId: 'veg_shakarkand',
        label: 'Boiled Sweet Potato (Shakarkand)',
        portionHint: '60–75 mins before run',
        whyItHelps: 'Clean complex carbs, beta-carotene, and potassium with gentle digestion.',
      },
    ],
    postActivityTiming: 'Within 30–60 mins after Run',
    postActivityNote:
      'Rehydrate with electrolytes immediately, then pair complex carbohydrates with natural protein to refill energy stores and repair leg muscles.',
    postActivityMeals: [
      {
        foodId: 'state_south_idli_sambar',
        label: '3 Steamed Idlis with Drumstick Sambar',
        portionHint: 'Carb + lentil recovery plate',
        whyItHelps: 'Fermented easy-digest carbs paired with dal protein and vegetables.',
      },
      {
        foodId: 'dairy_malai_paneer',
        label: 'Paneer / Soya Bhurji + 2 Whole Wheat Roti',
        portionHint: 'With beetroot-carrot salad',
        whyItHelps: 'Replenishes muscle glycogen while delivering whole-food recovery protein.',
        dietTag: 'dairy',
      },
      {
        foodId: 'fit_boiled_eggs',
        label: '2 Boiled Eggs + Vegetable Poha',
        portionHint: 'High-recovery runner breakfast',
        whyItHelps: 'Complete egg amino acids alongside light, iron-rich Indian carbs.',
        dietTag: 'egg',
      },
    ],
    macroRoles: [
      {
        nutrient: 'Carbohydrates',
        accent: 'amber',
        roleHeadline: 'Primary engine for running pace & endurance',
        explanation:
          'Running relies heavily on stored muscle glycogen. Complex Indian carbs like oats, poha, sweet potato, roti, and banana prevent early fatigue.',
        indianWholeFoods: 'Banana, rolled oats, sweet potato, poha, idli, brown rice, phulka roti',
      },
      {
        nutrient: 'Natural Protein',
        accent: 'rose',
        roleHeadline: 'Repairs repetitive stride micro-wear in legs',
        explanation:
          'Whole-food protein from dals, sambar, curd, paneer, soya, or eggs rebuilds calf and quad fibers naturally after every run.',
        indianWholeFoods: 'Moong/toor dal, paneer, soya chunks, curd, roasted chana, boiled eggs',
      },
      {
        nutrient: 'Dietary Fiber',
        accent: 'emerald',
        roleHeadline: 'Keep low right before run, high in main meals',
        explanation:
          'Eat lower-fiber fuel (banana/dates) right before running to avoid stomach discomfort, then enjoy fiber-rich sabzi and beetroot in recovery meals.',
        indianWholeFoods: 'Beetroot (supports nitric oxide), spinach, orange, pomegranate, whole dals',
      },
    ],
    hydrationSummary:
      'Sweat loss during Indian outdoor runs depletes both water and sodium/potassium—rehydrate with natural electrolytes within 15 minutes of finishing.',
    hydrationDrinks: [
      {
        foodId: 'fit_coconut_water',
        name: 'Fresh Tender Coconut Water',
        regionalName: 'Nariyal Pani',
        timing: 'Immediately post-run',
        benefit: 'Natural potassium & fluid replenishment without synthetic colors.',
      },
      {
        foodId: 'fit_nimbu_pani',
        name: 'Nimbu Pani + Pinch of Salt & Jaggery',
        regionalName: 'Desi Electrolyte Drink',
        timing: 'After runs > 30 mins',
        benefit: 'Restores sodium, Vitamin C, and rapid hydration cleanly.',
      },
      {
        foodId: 'fit_sattu',
        name: 'Chilled Chana Sattu Sharbat (Salted)',
        regionalName: 'Namkeen Sattu Drink',
        timing: 'Post-morning run recovery',
        benefit: 'Cooling natural drink combining hydration, electrolytes, and plant protein.',
      },
    ],
    naturalFoodReminder:
      'Skip synthetic energy gels and caffeinated powders for everyday running—banana, dates, nimbu pani, coconut water, and home dal-roti fuel stamina naturally.',
  },
  {
    id: 'gym',
    name: 'Gym',
    shortName: 'Gym',
    assistantTitle: 'Gym Nutrition Assistant',
    focusSummary:
      'Whole-food protein sources, smart pre/post workout meal timing, the fuel role of carbohydrates, muscle recovery & hydration.',
    plateRatioLabel: 'Whole-Food Protein · Pre/Post Carb Timing · Clean Hydration',
    extraWaterMl: 800,
    preActivityTiming: '45–90 mins before Gym Session',
    preActivityNote:
      'Fuel your workout with clean complex carbohydrates and light natural protein 45–90 minutes before training so lifts feel strong and steady.',
    preActivityOptions: [
      {
        foodId: 'fruit_banana',
        label: '1–2 Bananas + Handful Roasted Chana',
        portionHint: '45–60 mins before gym',
        whyItHelps: 'Steady workout carbs paired with natural plant protein—zero synthetic pre-workout needed.',
      },
      {
        foodId: 'grain_oats',
        label: 'Rolled Oats with Toned Milk & Almonds',
        portionHint: '60–90 mins before gym',
        whyItHelps: 'Sustained glucose release powers heavy sets without energy crash.',
        dietTag: 'dairy',
      },
      {
        foodId: 'state_mp_indori_poha',
        label: 'Poha with Roasted Peanuts or Boiled Chana',
        portionHint: '60–90 mins before gym',
        whyItHelps: 'Light, non-greasy Indian carb base that settles easily before training.',
      },
      {
        foodId: 'fit_roasted_chana',
        label: 'Roasted Chana (Bhuna Chana · 40g)',
        portionHint: '45–60 mins before gym',
        whyItHelps: 'Affordable, portable 9g whole-food protein + slow carbs.',
      },
    ],
    postActivityTiming: 'Within 45–60 mins after Gym Session',
    postActivityNote:
      'Combine 20–30g natural Indian whole-food protein with complex carbohydrates and vegetables to repair muscle fibers and restore energy.',
    postActivityMeals: [
      {
        foodId: 'dairy_malai_paneer',
        label: 'Grilled / Tawa Paneer (100g) + 2 Phulka + Sabzi',
        portionHint: 'High-protein vegetarian plate',
        whyItHelps: 'Rich slow-digesting casein protein + calcium paired with whole-grain carbs.',
        dietTag: 'dairy',
      },
      {
        foodId: 'dal_soybeans',
        label: 'Soya Chunks Vegetable Pulao + Curd',
        portionHint: '50g dry soya chunks cooked',
        whyItHelps: 'Complete plant protein (~26g per 50g dry) for muscle repair on a budget.',
      },
      {
        foodId: 'dal_kala_chana',
        label: 'Thick Dal / Kala Chana + Brown Rice + Curd',
        portionHint: 'Complete grain + pulse pairing',
        whyItHelps: 'Combining dal and grains creates a full amino acid profile naturally.',
      },
      {
        foodId: 'fit_boiled_eggs',
        label: '3 Boiled Eggs + 2 Multigrain Roti + Salad',
        portionHint: 'Whole-food egg recovery meal',
        whyItHelps: 'High-bioavailability natural protein + Vitamin D + complex carbs.',
        dietTag: 'egg',
      },
    ],
    macroRoles: [
      {
        nutrient: 'Carbohydrates',
        accent: 'amber',
        roleHeadline: 'Carbs power lifts and protect muscle protein',
        explanation:
          'Never fear carbs at the gym: complex carbs (oats, poha, roti, sweet potato, banana) fuel training intensity so your body uses dietary protein for muscle repair instead of burning it for energy.',
        indianWholeFoods: 'Banana, rolled oats, poha, whole wheat roti, sweet potato, brown rice',
      },
      {
        nutrient: 'Natural Protein',
        accent: 'rose',
        roleHeadline: 'Builds & repairs muscle fibers from real food',
        explanation:
          'Spread natural protein across 3–4 meals using paneer, soya chunks, dal, kala chana, curd, toned milk, and eggs (if eaten)—no protein powder required.',
        indianWholeFoods: 'Paneer, soya chunks, moong/chana dal, kala chana, curd, Greek yogurt, eggs',
      },
      {
        nutrient: 'Dietary Fiber',
        accent: 'emerald',
        roleHeadline: 'Aids digestion of higher-protein whole-food meals',
        explanation:
          'Adequate fiber from green vegetables, salad, and whole pulses keeps digestion smooth when eating protein-rich meals.',
        indianWholeFoods: 'Palak, broccoli, carrot, cucumber, bhindi, pumpkin seeds, whole dals',
      },
    ],
    hydrationSummary:
      'Sip water between sets (around 500–750 ml during a 1-hour session) and replenish electrolytes afterward so muscles stay hydrated and cramp-free.',
    hydrationDrinks: [
      {
        foodId: 'dairy_buttermilk',
        name: 'Spiced Buttermilk (Chaas)',
        regionalName: 'Jeera Mattha',
        timing: 'With post-gym meal',
        benefit: 'Cooling hydration + light dairy protein and sodium balance.',
        dietTag: 'dairy',
      },
      {
        foodId: 'fit_nimbu_pani',
        name: 'Fresh Nimbu Pani (Rock Salt)',
        regionalName: 'Natural Electrolyte Water',
        timing: 'Right after gym sweat',
        benefit: 'Rehydrates cleanly with zero artificial sweeteners or dyes.',
      },
      {
        foodId: 'fit_sattu',
        name: 'Chana Sattu + Lemon Cool Drink',
        regionalName: 'Traditional Desi Recovery Drink',
        timing: 'Post-workout / evening snack',
        benefit: 'Whole-food plant protein, iron, and natural hydration in one glass.',
      },
    ],
    naturalFoodReminder:
      'Consistent training, 7–8 hours of sleep, and home-cooked paneer, soya, dal, curd, chana, and eggs deliver real results without unnecessary whey powders or fat burners.',
  },
  {
    id: 'strength_training',
    name: 'Strength Training',
    shortName: 'Strength',
    assistantTitle: 'Strength Training Nutrition Assistant',
    focusSummary:
      'Steady whole-food protein distributed across meals, magnesium & potassium-rich foods, and dedicated recovery hydration.',
    plateRatioLabel: 'Even Protein Across Meals · Magnesium & Potassium · Deep Recovery',
    extraWaterMl: 800,
    preActivityTiming: '60–90 mins before Lifting',
    preActivityNote:
      'Heavy compound lifts need steady blood glucose and mineral support—eat a grounded whole-food pre-session snack.',
    preActivityOptions: [
      {
        foodId: 'veg_shakarkand',
        label: 'Roasted Sweet Potato + Pinch of Chaat Masala',
        portionHint: '60–75 mins before lifting',
        whyItHelps: 'Dense complex carbs and potassium power heavy sets cleanly.',
      },
      {
        foodId: 'fit_roasted_chana',
        label: 'Roasted Chana + 1 Banana',
        portionHint: '45–60 mins before lifting',
        whyItHelps: 'Natural protein-carb combo with magnesium for muscle contraction.',
      },
      {
        foodId: 'grain_oats',
        label: 'Warm Oats with Pumpkin Seeds',
        portionHint: '75–90 mins before lifting',
        whyItHelps: 'Slow-release energy plus zinc and magnesium from pumpkin seeds.',
      },
    ],
    postActivityTiming: 'Within 60 mins after Strength Session',
    postActivityNote:
      'Support muscle protein synthesis across the next 24 hours by eating balanced whole-food protein at every meal alongside potassium-rich sabzi.',
    postActivityMeals: [
      {
        foodId: 'dal_soybeans',
        label: 'Soya Chunks Curry + 2 Jowar / Wheat Roti',
        portionHint: 'With palak sabzi',
        whyItHelps: 'High plant protein plus iron and magnesium for neuromuscular recovery.',
      },
      {
        foodId: 'dairy_greek_yogurt',
        label: 'Hung Curd (Chakka) + Rajma Chawal Bowl',
        portionHint: 'Balanced dinner or lunch',
        whyItHelps: 'Complete legume + grain amino acids boosted by thick protein-rich curd.',
        dietTag: 'dairy',
      },
      {
        foodId: 'dry_pumpkin_seeds',
        label: 'Roasted Pumpkin Seeds + Dal-Paneer Plate',
        portionHint: '1 tbsp seeds over meal',
        whyItHelps: 'Top natural source of magnesium & zinc for strength recovery.',
      },
    ],
    macroRoles: [
      {
        nutrient: 'Carbohydrates',
        accent: 'amber',
        roleHeadline: 'Restores muscle glycogen between heavy training days',
        explanation:
          'Adequate complex carbs keep bar speed strong and help shuttle amino acids into recovering muscle tissue.',
        indianWholeFoods: 'Sweet potato, whole wheat roti, jowar/ragi roti, brown rice, banana',
      },
      {
        nutrient: 'Natural Protein',
        accent: 'rose',
        roleHeadline: 'Steady 3–4 meal protein rhythm beats single mega-doses',
        explanation:
          'Spreading natural dal, paneer, soya, chana, curd, and eggs evenly across breakfast, lunch, snack, and dinner maximizes natural repair.',
        indianWholeFoods: 'Soya chunks, paneer, rajma, kala chana, hung curd, toned milk, eggs',
      },
      {
        nutrient: 'Dietary Fiber',
        accent: 'emerald',
        roleHeadline: 'Delivers magnesium, potassium & gut efficiency',
        explanation:
          'Leafy greens, seeds, and whole pulses pack magnesium and potassium that prevent cramps and aid nerve-muscle signaling.',
        indianWholeFoods: 'Spinach, pumpkin seeds, almonds, banana, drumstick, rajma',
      },
    ],
    hydrationSummary:
      'Even mild dehydration reduces lifting strength—hydrate consistently before, during, and after training with plain water and natural mineral drinks.',
    hydrationDrinks: [
      {
        foodId: 'fit_coconut_water',
        name: 'Fresh Tender Coconut Water',
        regionalName: 'Nariyal Pani',
        timing: 'After heavy strength session',
        benefit: 'Rich natural potassium and magnesium for cramp prevention.',
      },
      {
        foodId: 'dairy_buttermilk',
        name: 'Salted Jeera Chaas',
        regionalName: 'Spiced Buttermilk',
        timing: 'With lunch / post-workout meal',
        benefit: 'Hydrates while adding natural calcium and probiotics.',
        dietTag: 'dairy',
      },
      {
        foodId: 'fit_sattu',
        name: 'Roasted Chana Sattu Drink',
        regionalName: 'Namkeen Sattu',
        timing: 'Mid-afternoon recovery',
        benefit: 'Natural whole-food protein, minerals, and cooling hydration.',
      },
    ],
    naturalFoodReminder:
      'True strength is built from progressive training, restorative sleep, and nutrient-dense home meals—never risky steroid-laced powders or synthetic boosters.',
  },
  {
    id: 'sports',
    name: 'Sports',
    shortName: 'Sports',
    assistantTitle: 'Outdoor & Court Sports Nutrition Assistant',
    focusSummary:
      'Quick-release natural pre-game carbs, active electrolyte hydration, and colorful anti-inflammatory vegetables & fruits.',
    plateRatioLabel: 'Quick-Release Pre-Game Carbs · Active Electrolytes · Colorful Recovery',
    extraWaterMl: 900,
    preActivityTiming: '45–60 mins before Match / Practice',
    preActivityNote:
      'Sports like cricket, badminton, football, and kabaddi demand burst speed—fuel with light quick-release natural carbs that will not slow you down.',
    preActivityOptions: [
      {
        foodId: 'fruit_banana',
        label: '1–2 Bananas + 2–3 Soft Dates',
        portionHint: '45 mins before match',
        whyItHelps: 'Rapid yet natural carbohydrate energy plus cramp-fighting potassium.',
      },
      {
        foodId: 'fruit_orange',
        label: 'Fresh Orange (Santra) or Pomegranate',
        portionHint: '45–60 mins before match',
        whyItHelps: 'Hydrating natural sugars plus Vitamin C antioxidants.',
      },
      {
        foodId: 'state_mp_indori_poha',
        label: 'Light Vegetable Poha (1 small bowl)',
        portionHint: '75–90 mins before long match',
        whyItHelps: 'Easy-digesting carb foundation for 2-hour sports sessions.',
      },
    ],
    postActivityTiming: 'Within 30–60 mins after Match',
    postActivityNote:
      'Replace sweat salts first, then eat colorful anti-inflammatory Indian produce alongside whole-food protein and grains.',
    postActivityMeals: [
      {
        foodId: 'dal_rajma',
        label: 'Rajma / Chole + Rice + Pomegranate-Carrot Salad',
        portionHint: 'Complete post-game recovery plate',
        whyItHelps: 'Refills depleted glycogen and muscle amino acids with vibrant antioxidants.',
      },
      {
        foodId: 'veg_chukandar',
        label: 'Beetroot-Palak Sabzi + Paneer + 2 Phulka',
        portionHint: 'Anti-inflammatory recovery dinner',
        whyItHelps: 'Natural plant pigments ease post-match soreness and support circulation.',
        dietTag: 'dairy',
      },
      {
        foodId: 'fit_boiled_eggs',
        label: 'Boiled Eggs + Multigrain Toast / Roti + Fruit',
        portionHint: 'Quick team-sport recovery',
        whyItHelps: 'Clean whole-food protein paired with hydrating fruit.',
        dietTag: 'egg',
      },
    ],
    macroRoles: [
      {
        nutrient: 'Carbohydrates',
        accent: 'amber',
        roleHeadline: 'Fuels sprints, agility & sharp decision-making',
        explanation:
          'Fast-paced matches burn glycogen quickly; natural fruits, dates, poha, and whole grains keep reaction times sharp till the final whistle.',
        indianWholeFoods: 'Banana, dates, orange, pomegranate, poha, idli, rice, roti',
      },
      {
        nutrient: 'Natural Protein',
        accent: 'rose',
        roleHeadline: 'Rebuilds agile muscles after intense play',
        explanation:
          'Whole dals, paneer, curd, soya, peanuts, and eggs repair micro-tears from jumping, pivoting, and sprinting.',
        indianWholeFoods: 'Rajma, kala chana, paneer, curd, soya chunks, eggs',
      },
      {
        nutrient: 'Dietary Fiber',
        accent: 'emerald',
        roleHeadline: 'Colorful antioxidants calm post-match inflammation',
        explanation:
          'Bright Indian fruits and sabziyan (pomegranate, amla, beetroot, spinach, turmeric) supply phytonutrients that support faster recovery.',
        indianWholeFoods: 'Pomegranate, orange, beetroot, spinach, carrot, amla, haldi',
      },
    ],
    hydrationSummary:
      'Sip water every 15–20 minutes during breaks; use natural nimbu pani or coconut water instead of neon sugary sports drinks.',
    hydrationDrinks: [
      {
        foodId: 'fit_nimbu_pani',
        name: 'Desi Sports Nimbu Pani (Salt + Touch of Jaggery)',
        regionalName: 'Natural Match Hydration',
        timing: 'Half-time & post-match',
        benefit: 'Replaces sweat sodium and fluid cleanly without artificial dyes.',
      },
      {
        foodId: 'fit_coconut_water',
        name: 'Chilled Tender Coconut Water',
        regionalName: 'Nariyal Pani',
        timing: 'Right after game',
        benefit: 'High natural potassium prevents post-match calf cramps.',
      },
      {
        foodId: 'dairy_buttermilk',
        name: 'Cooling Pudina-Jeera Chaas',
        regionalName: 'Mint Buttermilk',
        timing: 'Post-match lunch',
        benefit: 'Cools body heat after outdoor sun play.',
        dietTag: 'dairy',
      },
    ],
    naturalFoodReminder:
      'Real athletic recovery comes from natural Indian whole foods, colorful produce, and clean electrolyte drinks—never synthetic energy shots or powders.',
  },
  {
    id: 'cycling',
    name: 'Cycling',
    shortName: 'Cycling',
    assistantTitle: 'Cycling Endurance Nutrition Assistant',
    focusSummary:
      'Slow-release complex carbs (oats, roti, sweet potato), sustained saddle hydration, and leg-recovery whole-food nutrition.',
    plateRatioLabel: 'Slow-Release Complex Carbs · Sustained Hydration · Leg Recovery',
    extraWaterMl: 850,
    preActivityTiming: '60–90 mins before Ride',
    preActivityNote:
      'Steady pedaling requires long-burning complex carbohydrates so your legs stay strong past the 15–30 km mark.',
    preActivityOptions: [
      {
        foodId: 'grain_oats',
        label: 'Rolled Oats + Banana + Pinch of Cinnamon',
        portionHint: '60–90 mins before ride',
        whyItHelps: 'Slow-release soluble fiber and complex carbs deliver smooth, lasting pedal power.',
      },
      {
        foodId: 'veg_shakarkand',
        label: 'Boiled Sweet Potato (Shakarkand · 150g)',
        portionHint: '60–75 mins before ride',
        whyItHelps: 'Sustained endurance carbs with potassium and zero heaviness.',
      },
      {
        foodId: 'grain_phulka_roti',
        label: '1–2 Whole Wheat Roti Roll with Jaggery/Banana',
        portionHint: '60–75 mins before long ride',
        whyItHelps: 'Traditional Indian long-burn fuel that packs easily and digests smoothly.',
      },
    ],
    postActivityTiming: 'Within 45 mins after Ride',
    postActivityNote:
      'Replenish fluids first, then eat a generous whole-food meal combining complex grains, natural protein, and magnesium-rich greens.',
    postActivityMeals: [
      {
        foodId: 'dal_moong',
        label: 'Thick Moong/Toor Dal + 2–3 Phulka + Palak Sabzi',
        portionHint: 'Classic cyclist recovery thali',
        whyItHelps: 'Restores leg glycogen while supplying plant protein, iron, and folate.',
      },
      {
        foodId: 'state_mah_thalipeeth',
        label: 'Multigrain Thalipeeth + Fresh Curd',
        portionHint: '2 warm thalipeeth + 1 bowl dahi',
        whyItHelps: 'Blend of jowar, bajra, wheat, and besan delivers rich minerals and protein.',
        dietTag: 'dairy',
      },
      {
        foodId: 'dal_kabuli_chana',
        label: 'Chana Masala + Brown Rice + Salad',
        portionHint: 'Hearty post-ride lunch',
        whyItHelps: 'High complex carbs + legume protein rebuild endurance stamina.',
      },
    ],
    macroRoles: [
      {
        nutrient: 'Carbohydrates',
        accent: 'amber',
        roleHeadline: 'Slow-release carbs prevent mid-ride energy bonk',
        explanation:
          'Oats, whole wheat roti, sweet potato, and millets drip-feed steady glucose into working leg muscles across long rides.',
        indianWholeFoods: 'Rolled oats, sweet potato, phulka roti, jowar/bajra roti, banana, dates',
      },
      {
        nutrient: 'Natural Protein',
        accent: 'rose',
        roleHeadline: 'Rebuilds quads & glutes after long climbs',
        explanation:
          'Natural Indian dals, curd, paneer, sattu, and eggs repair endurance muscle fibers without synthetic recovery tubs.',
        indianWholeFoods: 'Dal, kabuli/kala chana, sattu, curd, paneer, soya chunks, eggs',
      },
      {
        nutrient: 'Dietary Fiber',
        accent: 'emerald',
        roleHeadline: 'Supports steady energy release & mineral balance',
        explanation:
          'Whole grains, leafy sabziyan, and nuts provide iron and magnesium that support oxygen transport and smooth recovery.',
        indianWholeFoods: 'Spinach, beetroot, almonds, raisins, whole dals, multigrain atta',
      },
    ],
    hydrationSummary:
      'Carry a bottle on your frame and take small sips every 15 minutes; follow rides longer than 45 minutes with natural electrolytes.',
    hydrationDrinks: [
      {
        foodId: 'fit_nimbu_pani',
        name: 'Bottle Nimbu Pani (Pinch of Rock Salt)',
        regionalName: 'Ride Electrolyte Water',
        timing: 'During & right after ride',
        benefit: 'Prevents sweat-salt depletion on warm Indian roads.',
      },
      {
        foodId: 'fit_coconut_water',
        name: 'Fresh Tender Coconut Water',
        regionalName: 'Nariyal Pani',
        timing: 'Post-ride stop',
        benefit: 'Instant natural potassium & fluid recovery.',
      },
      {
        foodId: 'fit_sattu',
        name: 'Chana Sattu Cooling Drink',
        regionalName: 'Desi Endurance Cooler',
        timing: 'Within 30 mins post-ride',
        benefit: 'Refreshes heat, fluids, and plant protein naturally.',
      },
    ],
    naturalFoodReminder:
      'Long-distance cyclists thrive on real food—oats, sweet potato, banana, dates, nimbu pani, and home dal-roti outperform pricey synthetic powders.',
  },
  {
    id: 'swimming',
    name: 'Swimming',
    shortName: 'Swimming',
    assistantTitle: 'Swimming Nutrition Assistant',
    focusSummary:
      'Light pre-swim snack that settles comfortably in water, warm post-swim protein & carb meal, and steady hidden-sweat hydration.',
    plateRatioLabel: 'Light Pre-Swim Snack · Warm Recovery Plate · Pool Hydration',
    extraWaterMl: 600,
    preActivityTiming: '45–60 mins before Entering Pool',
    preActivityNote:
      'Horizontal swimming compresses the stomach, so avoid heavy or greasy meals for 2 hours prior—stick to one light natural carb snack 45–60 minutes before.',
    preActivityOptions: [
      {
        foodId: 'fruit_banana',
        label: '1 Medium Banana (Kela)',
        portionHint: '45 mins before laps',
        whyItHelps: 'Light, non-acidic, quick natural energy that will not cause cramps in water.',
      },
      {
        foodId: 'fruit_dates',
        label: '3–4 Soft Dates + 4 Almonds',
        portionHint: '45 mins before laps',
        whyItHelps: 'Compact energy without bulk so breathing and strokes feel light.',
      },
      {
        foodId: 'fruit_apple',
        label: 'Half-to-1 Fresh Apple (Seb)',
        portionHint: '45–60 mins before laps',
        whyItHelps: 'Crisp, clean pre-swim energy with gentle hydration.',
      },
    ],
    postActivityTiming: 'Within 45 mins after Swimming',
    postActivityNote:
      'Swimming uses every major muscle group and cools body temperature—enjoy a warm, nourishing Indian protein + carb meal afterward.',
    postActivityMeals: [
      {
        foodId: 'state_guj_khichdi',
        label: 'Warm Moong Dal Khichdi + Ghee + Vegetable Kadhi/Curd',
        portionHint: 'Comforting full-body recovery',
        whyItHelps: 'Warms you up after the pool while replenishing carbs and complete plant protein.',
      },
      {
        foodId: 'dairy_malai_paneer',
        label: 'Warm Paneer / Dal + 2 Phulka Roti + Gajar-Matar Sabzi',
        portionHint: 'Balanced whole-food recovery',
        whyItHelps: 'Supports shoulder, back, and core muscle recovery naturally.',
        dietTag: 'dairy',
      },
      {
        foodId: 'fit_boiled_eggs',
        label: 'Warm Egg Bhurji / Boiled Eggs + 2 Roti',
        portionHint: 'Full-body post-swim plate',
        whyItHelps: 'High-quality whole-food protein paired with warm complex carbs.',
        dietTag: 'egg',
      },
    ],
    macroRoles: [
      {
        nutrient: 'Carbohydrates',
        accent: 'amber',
        roleHeadline: 'Sustains full-body strokes & warms post-swim metabolism',
        explanation:
          'Water resistance works arms, core, and legs simultaneously—warm whole grains and fruits refill energy and prevent post-swim ravenous snacking.',
        indianWholeFoods: 'Banana, dates, warm khichdi, phulka roti, rolled oats, sweet potato',
      },
      {
        nutrient: 'Natural Protein',
        accent: 'rose',
        roleHeadline: 'Repairs shoulders, back, core & legs together',
        explanation:
          'Whole dals, paneer, curd, toned milk, soya, and eggs deliver steady natural amino acids for full-body recovery.',
        indianWholeFoods: 'Moong dal, paneer, curd, milk, soya chunks, kala chana, eggs',
      },
      {
        nutrient: 'Dietary Fiber',
        accent: 'emerald',
        roleHeadline: 'Keep light pre-swim, generous in post-swim warm meals',
        explanation:
          'Eating warm cooked seasonal vegetables after swimming curbs sharp post-pool hunger naturally.',
        indianWholeFoods: 'Carrot, green peas, spinach, lauki, pumpkin, apple, whole pulses',
      },
    ],
    hydrationSummary:
      'Swimmers sweat inside the pool without noticing! Keep a water bottle poolside and drink 1–2 glasses immediately after drying off.',
    hydrationDrinks: [
      {
        foodId: 'fit_nimbu_pani',
        name: 'Warm or Room-Temp Nimbu Pani',
        regionalName: 'Lemon Electrolyte Water',
        timing: 'Right after pool session',
        benefit: 'Replenishes hidden sweat loss and refreshes Vitamin C.',
      },
      {
        foodId: 'fit_coconut_water',
        name: 'Fresh Tender Coconut Water',
        regionalName: 'Nariyal Pani',
        timing: 'Post-swim recovery',
        benefit: 'Natural potassium prevents toe and calf cramps common in swimmers.',
      },
      {
        foodId: 'dairy_toned_milk',
        name: 'Warm Haldi Toned Milk',
        regionalName: 'Golden Milk (No Excess Sugar)',
        timing: 'Evening post-swim wind-down',
        benefit: 'Warms the body while supplying natural dairy protein and calcium.',
        dietTag: 'dairy',
      },
    ],
    naturalFoodReminder:
      'A light fruit before laps and a warm home-cooked dal, paneer, khichdi, or egg meal afterward cover every swimmer’s needs naturally.',
  },
  {
    id: 'general_fitness',
    name: 'General Fitness',
    shortName: 'General',
    assistantTitle: 'General Fitness 50-25-25 Assistant',
    focusSummary:
      'Balanced 50-25-25 Indian plate: 50% seasonal vegetables & fruits, 25% whole grains, and 25% natural whole-food protein.',
    plateRatioLabel: '50% Vegetables & Fruits · 25% Whole Grains · 25% Natural Protein',
    extraWaterMl: 500,
    preActivityTiming: '30–60 mins before Active Session',
    preActivityNote:
      'Whether you mix home workouts, stretching, brisk walks, or dancing, a simple natural fruit or nut snack keeps energy smooth.',
    preActivityOptions: [
      {
        foodId: 'fruit_banana',
        label: '1 Seasonal Fruit (Banana, Apple, or Guava)',
        portionHint: '30–45 mins before activity',
        whyItHelps: 'Clean natural glucose, vitamins, and zero processed additives.',
      },
      {
        foodId: 'dry_almonds',
        label: 'Handful Soaked Almonds & Walnuts (Akhrot)',
        portionHint: '45 mins before activity',
        whyItHelps: 'Plant omega-3s and steady satiety for active mornings.',
      },
      {
        foodId: 'fit_roasted_chana',
        label: 'Roasted Chana + Fresh Lemon',
        portionHint: '45–60 mins before evening session',
        whyItHelps: 'Crisp Indian whole-food protein + complex carbs.',
      },
    ],
    postActivityTiming: 'Balanced 50-25-25 Home Thali',
    postActivityNote:
      'Build every lunch and dinner with the simple Indian 50-25-25 visual guide: half plate sabzi/salad, quarter whole grains, quarter natural protein.',
    postActivityMeals: [
      {
        foodId: 'veg_palak',
        label: '50% Plate: Seasonal Sabzi + Fresh Kheera-Gajar Salad',
        portionHint: 'Palak, bhindi, lauki, or gobhi',
        whyItHelps: 'Supplies daily vitamins, minerals, antioxidants, and gut-friendly fiber.',
      },
      {
        foodId: 'grain_jowar_roti',
        label: '25% Plate: 2 Whole Wheat, Jowar, or Ragi Rotis',
        portionHint: 'Or 1 katori brown/hand-pounded rice',
        whyItHelps: 'Slow-release whole-grain energy with natural B-vitamins.',
      },
      {
        foodId: 'dal_moong',
        label: '25% Plate: Thick Dal / Paneer / Soya / Curd',
        portionHint: 'Plus boiled eggs if non-veg/egg',
        whyItHelps: 'Complete everyday whole-food protein without supplements.',
      },
    ],
    macroRoles: [
      {
        nutrient: 'Carbohydrates',
        accent: 'amber',
        roleHeadline: '25% Plate whole grains fuel active everyday living',
        explanation:
          'Rotating whole wheat, jowar, bajra, ragi, oats, and brown rice keeps energy vibrant without refined flour crashes.',
        indianWholeFoods: 'Whole wheat phulka, jowar/bajra/ragi roti, oats, poha, brown rice',
      },
      {
        nutrient: 'Natural Protein',
        accent: 'rose',
        roleHeadline: '25% Plate natural protein maintains daily strength',
        explanation:
          'Pairing everyday dals, chana, rajma, curd, paneer, soya, or eggs ensures steady repair across active weeks.',
        indianWholeFoods: 'Moong/toor/masoor dal, paneer, curd, soya, kala chana, eggs',
      },
      {
        nutrient: 'Dietary Fiber',
        accent: 'emerald',
        roleHeadline: '50% Plate fresh produce anchors lifelong health',
        explanation:
          'Half a plate of seasonal Indian vegetables and whole fruits delivers protective fiber, hydration, and natural micronutrients.',
        indianWholeFoods: 'Spinach, carrot, tomato, cucumber, guava, papaya, amla, orange',
      },
    ],
    hydrationSummary:
      'Aim for steady water sipping all day plus one cooling natural Indian drink like chaas, nimbu pani, or coconut water after activity.',
    hydrationDrinks: [
      {
        foodId: 'dairy_buttermilk',
        name: 'Spiced Buttermilk (Chaas)',
        regionalName: 'Jeera-Dhaniya Mattha',
        timing: 'With afternoon 50-25-25 thali',
        benefit: 'Traditional probiotic hydration and digestive ease.',
        dietTag: 'dairy',
      },
      {
        foodId: 'fit_nimbu_pani',
        name: 'Fresh Nimbu Pani',
        regionalName: 'Unsweetened Lemon Water',
        timing: 'After active workout',
        benefit: 'Vitamin C + clean natural electrolyte balance.',
      },
      {
        foodId: 'fit_coconut_water',
        name: 'Tender Coconut Water',
        regionalName: 'Nariyal Pani',
        timing: 'Mid-morning or post-exercise',
        benefit: 'Pure natural potassium hydration straight from nature.',
      },
    ],
    naturalFoodReminder:
      'The Indian 50-25-25 whole-food plate + daily movement + calm sleep is the most sustainable fitness formula—zero synthetic powders required.',
  },
];

export function getFitnessActivityById(id: FitnessActivityId): FitnessActivityProfile {
  return (
    FITNESS_ACTIVITY_PROFILES.find((p) => p.id === id) ??
    FITNESS_ACTIVITY_PROFILES.find((p) => p.id === 'general_fitness')!
  );
}

/**
 * Picks a sensible initial FitnessActivityId from the user's saved onboarding exercises.
 */
export function resolveDefaultActivityFromOnboarding(
  onboarding?: Pick<OnboardingData, 'exercises' | 'activityLevel'>,
): FitnessActivityId {
  const exercises: ExerciseActivity[] = onboarding?.exercises ?? [];
  const priorityOrder: Array<[ExerciseActivity, FitnessActivityId]> = [
    ['yoga', 'yoga'],
    ['gym', 'gym'],
    ['running', 'running'],
    ['cycling', 'cycling'],
    ['swimming', 'swimming'],
    ['sports', 'sports'],
    ['walking', 'walking'],
    ['none', 'no_regular_exercise'],
  ];

  for (const [onboardingKey, activityId] of priorityOrder) {
    if (exercises.includes(onboardingKey)) {
      return activityId;
    }
  }

  if (onboarding?.activityLevel === 'sedentary') {
    return 'no_regular_exercise';
  }
  return 'general_fitness';
}

/**
 * Computes personalized daily hydration guidance based on body weight (kg) and selected activity.
 */
export function computeActivityHydrationTarget(
  weightKg: number,
  activity: FitnessActivityProfile,
): { totalLiters: number; glassesCount: number; baseMl: number; activityBonusMl: number } {
  const safeWeight = Number.isFinite(weightKg) && weightKg > 25 ? Math.min(160, weightKg) : 65;
  // ~33 ml/kg baseline + activity sweat bonus, clamped to a healthy 2.0L–4.2L educational range
  const baseMl = Math.round(safeWeight * 33);
  const activityBonusMl = activity.extraWaterMl;
  const totalMl = Math.max(2000, Math.min(4200, baseMl + activityBonusMl));
  const totalLiters = Math.round((totalMl / 1000) * 10) / 10;
  const glassesCount = Math.round(totalMl / 250);
  return { totalLiters, glassesCount, baseMl, activityBonusMl };
}

/**
 * Filters food or hydration suggestions so Vegan / Vegetarian / Jain users never see incompatible items.
 */
export function filterItemsForDiet<T extends { dietTag?: 'all' | 'dairy' | 'egg' }>(
  items: T[],
  dietPreference: DietPreference,
): T[] {
  const allowEgg =
    dietPreference === 'eggetarian' ||
    dietPreference === 'non_vegetarian' ||
    dietPreference === 'standard';
  const allowDairy = dietPreference !== 'vegan';

  const filtered = items.filter((item) => {
    if (item.dietTag === 'egg' && !allowEgg) return false;
    if (item.dietTag === 'dairy' && !allowDairy) return false;
    return true;
  });

  return filtered.length > 0 ? filtered : items.filter((i) => !i.dietTag || i.dietTag === 'all');
}

/**
 * Resolves a foodId from either the main Food Encyclopedia catalog or the supplemental fitness whole-food list.
 */
export function resolveFitnessBuyFood(
  foodId: string,
  catalog: FoodEncyclopediaItem[],
): FoodEncyclopediaItem | null {
  const fromCatalog = catalog.find((item) => item.id === foodId);
  if (fromCatalog) return fromCatalog;
  return FITNESS_SUPPLEMENTAL_BUY_FOODS.find((item) => item.id === foodId) ?? null;
}

/**
 * Merges base Food Encyclopedia catalog with supplemental fitness whole foods (deduped by id)
 * so SmartBuyListModal computes combined macros for every item added from Module 5.
 */
export function buildMergedFitnessBuyCatalog(
  baseCatalog: FoodEncyclopediaItem[],
): FoodEncyclopediaItem[] {
  const seen = new Set<string>();
  const merged: FoodEncyclopediaItem[] = [];
  for (const item of [...baseCatalog, ...FITNESS_SUPPLEMENTAL_BUY_FOODS]) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}
