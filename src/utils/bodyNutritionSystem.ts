import type { FoodEncyclopediaItem } from '../types/nutriscan';

export type BodySystemCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';

export type NutrientPillTone = 'emerald' | 'amber' | 'rose' | 'blue' | 'violet';

export interface BodyNutrientRole {
  name: string;
  role: string;
  tone: NutrientPillTone;
}

export interface BodySystemGuide {
  code: BodySystemCode;
  id: string;
  title: string;
  shortTitle: string;
  tagline: string;
  overview: string;
  specialSafetyNote?: string;
  nutrients: BodyNutrientRole[];
  recommendedFoodIds: string[];
  extraDietaryNote?: string;
  harmOrLimitList: string[];
  quickQuestions: string[];
}

export const BODY_NUTRITION_SAFETY_BANNER =
  'Educational Nutrition Guidance Only: HealthNutri AI explains how everyday foods and nutrients support normal body functions. We do NOT provide medicines, prescriptions, or disease cures. If you have any illness, symptom, or medical condition, please consult a qualified doctor directly.';

export const BODY_NUTRITION_SYSTEMS: BodySystemGuide[] = [
  {
    code: 'A',
    id: 'skin_nutrition',
    title: 'Skin Nutrition',
    shortTitle: 'Skin',
    tagline: 'Collagen support, normal skin barrier & daily hydration',
    overview:
      'Everyday antioxidant-rich fruits, seeds, and steady water intake nourish skin cells from within and help maintain normal skin elasticity and moisture balance.',
    nutrients: [
      {
        name: 'Vitamin C',
        role: 'Supports normal collagen synthesis and helps protect skin cells from daily oxidative stress.',
        tone: 'amber',
      },
      {
        name: 'Vitamin E',
        role: 'Fat-soluble antioxidant that helps nourish cell membranes and maintain a healthy skin barrier.',
        tone: 'emerald',
      },
      {
        name: 'Zinc',
        role: 'Contributes to normal skin cell turnover, tissue repair, and oil-balance support.',
        tone: 'blue',
      },
      {
        name: 'Hydration',
        role: 'Adequate plain water and water-rich produce help keep skin supple and support nutrient transport.',
        tone: 'violet',
      },
    ],
    recommendedFoodIds: [
      'fruit_amla',
      'fruit_guava',
      'fruit_orange',
      'dry_almonds',
      'dry_sunflower_seeds',
      'dry_pumpkin_seeds',
      'fruit_watermelon',
      'veg_tamatar',
    ],
    extraDietaryNote:
      'Pair these foods with fresh cucumber (kheera) and 8–10 glasses of plain water spaced across the day.',
    harmOrLimitList: [
      'Frequent sugary beverages, packaged fruit juices, and excess added sugar that can contribute to glycation.',
      'Deep-fried snacks cooked in repeatedly reheated refined oils.',
      'Chronic low water intake and excessive caffeinated or salty packaged snacks.',
    ],
    quickQuestions: [
      'Which Indian foods have Vitamin C & Zinc for skin?',
      'How can I build a simple daily Indian meal routine for skin hydration?',
      'What everyday habits or added sugars should I limit for normal skin health?',
    ],
  },
  {
    code: 'B',
    id: 'hair_nutrition',
    title: 'Hair Nutrition',
    shortTitle: 'Hair',
    tagline: 'Keratin protein building blocks, iron & scalp nourishment',
    overview:
      'Hair strands are primarily made of keratin protein, while hair follicles rely on steady iron, zinc, omega-3 fats, and B-vitamins from balanced vegetarian or non-vegetarian Indian meals.',
    nutrients: [
      {
        name: 'Protein',
        role: 'Supplies amino acids required as the core structural building blocks of normal hair keratin.',
        tone: 'rose',
      },
      {
        name: 'Iron',
        role: 'Supports normal hemoglobin and oxygen delivery to active scalp and hair follicle cells.',
        tone: 'emerald',
      },
      {
        name: 'Zinc',
        role: 'Assists normal protein synthesis and helps maintain healthy oil glands around hair follicles.',
        tone: 'blue',
      },
      {
        name: 'Vitamin B12',
        role: 'Supports normal red blood cell formation and cell division in growing hair follicles.',
        tone: 'violet',
      },
      {
        name: 'Vitamin D',
        role: 'Plays a supportive role in normal follicle cycling and calcium-mineral balance.',
        tone: 'amber',
      },
      {
        name: 'Omega-3',
        role: 'Healthy unsaturated fatty acids that help nourish scalp skin hydration and natural shine.',
        tone: 'emerald',
      },
    ],
    recommendedFoodIds: [
      'dal_moong',
      'dairy_malai_paneer',
      'veg_palak',
      'dry_pumpkin_seeds',
      'dry_walnuts',
      'dry_flax',
      'dairy_curd',
      'state_bengal_fish_curry_rice',
    ],
    extraDietaryNote:
      'For non-vegetarians, boiled eggs and fatty fish add bioavailable protein, Vitamin B12, Vitamin D, and Omega-3; vegetarians can pair dal + dairy + soaked seeds with Vitamin C (amla/lemon) to aid iron absorption.',
    harmOrLimitList: [
      'Crash dieting or very low-protein, very low-calorie meal plans that starve follicles of amino acids.',
      'Drinking strong tea or coffee immediately with iron-rich meals (tannins can reduce plant iron absorption).',
      'Relying heavily on ultra-processed instant snacks lacking iron, zinc, and B-vitamins.',
    ],
    quickQuestions: [
      'What vegetarian Indian foods provide Protein, Iron, and Zinc for hair nutrition?',
      'How do Omega-3 seeds and Vitamin B12 support normal hair and scalp nutrition?',
      'Why does pairing lemon or amla with palak and dal help iron absorption?',
    ],
  },
  {
    code: 'C',
    id: 'liver_health',
    title: 'Liver Health',
    shortTitle: 'Liver',
    tagline: 'Balanced whole foods, dietary fiber & limiting added sugar',
    overview:
      'Your liver naturally handles hundreds of daily metabolic functions. Everyday home-cooked Indian meals rich in vegetables, whole grains, pulses, and water provide steady support without extreme fads.',
    specialSafetyNote:
      'Important Scientific Fact: NO single food, herb, kadha, or juice can "detox" or cure liver disease. Consistent balanced nutrition, fiber-rich foods, adequate water, and avoiding alcohol and excess added sugar are what support normal liver function.',
    nutrients: [
      {
        name: 'Balanced Nutrition',
        role: 'Moderate portions of whole grains, pulses, and vegetables help maintain healthy liver fat metabolism.',
        tone: 'emerald',
      },
      {
        name: 'Fiber-Rich Foods',
        role: 'Soluble and insoluble fiber slow sugar spikes and support normal bile and lipid balance.',
        tone: 'amber',
      },
      {
        name: 'Hydration',
        role: 'Plain water supports normal blood circulation, metabolic waste transport, and daily digestion.',
        tone: 'blue',
      },
      {
        name: 'Limit Added Sugar',
        role: 'Reducing refined sugar and sweet drinks helps prevent excess fructose load on the liver.',
        tone: 'rose',
      },
      {
        name: 'Avoid Excess Alcohol & Trans Fats',
        role: 'Limiting alcohol and ultra-processed fried fats protects liver cells from avoidable daily stress.',
        tone: 'violet',
      },
    ],
    recommendedFoodIds: [
      'veg_palak',
      'veg_lauki',
      'veg_chukandar',
      'grain_oats',
      'dal_moong',
      'fruit_papaya',
      'fruit_amla',
      'veg_lahsun',
    ],
    harmOrLimitList: [
      'Excessive alcohol consumption, which directly strains liver cells and disrupts fat metabolism.',
      'Sugary sodas, packaged fruit juices, sweets, and high-fructose syrups.',
      'Ultra-processed foods, vanaspati/trans fats, and heavy deep-fried snacks.',
      'Unverified "miracle liver detox" juices or unregulated herbal powders—always consult a doctor for liver concerns.',
    ],
    quickQuestions: [
      'How do fiber and hydration support liver health in an Indian diet?',
      'Which everyday home-cooked Indian meals are gentle and balanced for liver wellness?',
      'Why do nutritionists say no single juice or herb can detox the liver?',
    ],
  },
  {
    code: 'D',
    id: 'heart_health',
    title: 'Heart Health',
    shortTitle: 'Heart',
    tagline: 'Fiber, potassium, smart fats & mindful sodium balance',
    overview:
      'Heart-friendly nutrition focuses on overall daily eating patterns—prioritizing whole grains, millets, dals, fruits, greens, and unsaturated fats while keeping salt and fried saturated fats modest.',
    nutrients: [
      {
        name: 'Dietary Fiber',
        role: 'Soluble fiber from oats, dal, and millets helps bind cholesterol and supports normal lipid levels.',
        tone: 'emerald',
      },
      {
        name: 'Sodium Balance',
        role: 'Keeping daily salt moderate helps support normal blood pressure and fluid balance.',
        tone: 'rose',
      },
      {
        name: 'Saturated Fat (Keep Modest)',
        role: 'Balancing ghee, butter, and heavy cream in measured portions supports healthy cholesterol profiles.',
        tone: 'amber',
      },
      {
        name: 'Unsaturated Fat',
        role: 'Nuts, seeds, and cold-pressed oils provide heart-friendly MUFA and PUFA fats.',
        tone: 'blue',
      },
      {
        name: 'Potassium',
        role: 'Found in bananas, dal, and leafy greens; helps counterbalance dietary sodium naturally.',
        tone: 'violet',
      },
      {
        name: 'Overall Dietary Patterns',
        role: 'Consistent daily home-cooked plates matter far more than any single superfood.',
        tone: 'emerald',
      },
    ],
    recommendedFoodIds: [
      'grain_oats',
      'grain_bajra_roti',
      'dal_masoor',
      'dry_almonds',
      'dry_walnuts',
      'fruit_banana',
      'veg_palak',
      'pkg_fortune_mustard_oil',
    ],
    harmOrLimitList: [
      'High-sodium Indian pickles (achar), papads, packaged namkeen/bhujia, and instant noodles.',
      'Deep-fried street snacks cooked in trans-fat-rich or repeatedly reheated oils.',
      'Excess refined flour (maida) snacks paired with high saturated fat and added sugar.',
    ],
    quickQuestions: [
      'Which heart-friendly Indian foods are rich in soluble fiber and potassium?',
      'How can I cut excess sodium from Indian meals without losing taste?',
      'What is the difference between unsaturated fats and saturated fats in Indian cooking?',
    ],
  },
  {
    code: 'E',
    id: 'bone_health',
    title: 'Bone Health',
    shortTitle: 'Bones',
    tagline: 'Calcium, Vitamin D, magnesium, Vitamin K & protein',
    overview:
      'Strong bones are living tissues that constantly renew themselves. Combining calcium-rich Indian grains, seeds, and dairy with protein, magnesium, Vitamin K, and safe morning sunlight helps support lifelong bone density.',
    nutrients: [
      {
        name: 'Calcium',
        role: 'Primary structural mineral that maintains normal bone and teeth mineralization.',
        tone: 'blue',
      },
      {
        name: 'Vitamin D',
        role: 'Helps the body absorb dietary calcium efficiently; supported by safe morning sunlight.',
        tone: 'amber',
      },
      {
        name: 'Protein',
        role: 'Forms the collagen matrix framework of bone tissue alongside minerals.',
        tone: 'rose',
      },
      {
        name: 'Magnesium',
        role: 'Works alongside calcium and Vitamin D to support normal bone crystal structure.',
        tone: 'violet',
      },
      {
        name: 'Vitamin K',
        role: 'Abundant in green leafy sabzis; activates proteins involved in binding calcium to bone.',
        tone: 'emerald',
      },
    ],
    recommendedFoodIds: [
      'grain_ragi_roti',
      'dairy_cow_milk',
      'dairy_curd',
      'dairy_malai_paneer',
      'dry_sesame',
      'veg_palak',
      'veg_methi',
    ],
    extraDietaryNote:
      'Aim for 15–20 minutes of gentle morning sunlight when practical alongside calcium-rich ragi, til (sesame), and dairy.',
    harmOrLimitList: [
      'Excessive daily salt intake, which can increase urinary calcium loss over time.',
      'Replacing milk, curd, or water with phosphoric-acid-containing sugary cola drinks.',
      'Very low-protein diets or prolonged indoor lifestyles with little sunlight exposure.',
    ],
    quickQuestions: [
      'What are the best vegetarian Indian sources of Calcium besides milk?',
      'How do Ragi, Til (sesame seeds), and Vitamin K greens support bone health?',
      'Why do bones need Protein and Magnesium in addition to Calcium?',
    ],
  },
  {
    code: 'F',
    id: 'digestive_health',
    title: 'Digestive Health',
    shortTitle: 'Digestion',
    tagline: 'Dietary fiber, fermented dahi/chaas & gut microbiome balance',
    overview:
      'Traditional Indian meals naturally combine probiotic fermented foods like curd, buttermilk, idli, and dhokla with prebiotic fiber from whole grains, fruits, and seasonal sabzis to support comfortable digestion.',
    nutrients: [
      {
        name: 'Dietary Fiber',
        role: 'Adds natural bulk for regular bowel movement and feeds beneficial gut bacteria.',
        tone: 'emerald',
      },
      {
        name: 'Fermented Foods',
        role: 'Traditional fermentation (idli, dhokla, curd) improves digestibility and supports gut flora.',
        tone: 'amber',
      },
      {
        name: 'Curd / Dahi & Chaas',
        role: 'Provides live friendly lactic cultures plus soothing hydration for everyday gut comfort.',
        tone: 'blue',
      },
      {
        name: 'Whole Grains, Fruits & Vegetables',
        role: 'Diverse plant fibers and natural enzymes help maintain a resilient gut microbiome.',
        tone: 'violet',
      },
    ],
    recommendedFoodIds: [
      'dairy_curd',
      'dairy_buttermilk',
      'state_guj_dhokla',
      'state_south_idli_sambar',
      'fruit_papaya',
      'fruit_banana',
      'grain_brown_rice',
      'veg_lauki',
    ],
    harmOrLimitList: [
      'Low-fiber refined flour (maida) meals eaten without vegetables, salad, or adequate water.',
      'Very spicy, greasy late-night dinners eaten right before lying down.',
      'Excessive artificial sweeteners or ultra-processed packaged snacks.',
    ],
    quickQuestions: [
      'How do Dahi, Chaas, and fermented Indian foods support gut health?',
      'Which high-fiber Indian fruits and sabzis are gentlest for daily digestion?',
      'What simple meal-timing habits help support comfortable digestion?',
    ],
  },
  {
    code: 'G',
    id: 'brain_cognitive_health',
    title: 'Brain & Cognitive Health',
    shortTitle: 'Brain',
    tagline: 'Omega-3, B12, iron, folate & steady mental focus',
    overview:
      'The brain uses roughly 20% of daily energy and depends on omega-3 fats, B-vitamins, iron, folate, and stable complex carbohydrates for normal concentration, memory support, and calm mental focus.',
    nutrients: [
      {
        name: 'Omega-3',
        role: 'Key structural fatty acid supporting normal brain cell membrane fluidity and signaling.',
        tone: 'blue',
      },
      {
        name: 'Vitamin B12',
        role: 'Essential for normal nerve myelin maintenance and cognitive neurotransmitter function.',
        tone: 'violet',
      },
      {
        name: 'Iron',
        role: 'Supports steady oxygen transport to brain tissues for everyday alertness and focus.',
        tone: 'rose',
      },
      {
        name: 'Folate (Vitamin B9)',
        role: 'Rich in greens, beetroot, and legumes; supports normal nervous system metabolism.',
        tone: 'emerald',
      },
      {
        name: 'Balanced Nutrition',
        role: 'Pairing complex carbs with protein avoids sharp blood-sugar dips that cause afternoon sluggishness.',
        tone: 'amber',
      },
    ],
    recommendedFoodIds: [
      'dry_walnuts',
      'dry_flax',
      'dry_chia',
      'veg_palak',
      'veg_chukandar',
      'dal_kabuli_chana',
      'dairy_cow_milk',
      'state_bengal_fish_curry_rice',
    ],
    harmOrLimitList: [
      'Skipping meals followed by high-sugar snacks that cause rapid energy spikes and crashes.',
      'Excessive late-evening caffeine that disrupts restorative sleep needed for memory consolidation.',
      'Diets high in trans fats and ultra-processed foods with very low fruit, vegetable, and nut variety.',
    ],
    quickQuestions: [
      'Which Indian vegetarian foods provide Omega-3, Folate, and Iron for brain focus?',
      'What light Indian meal works well before study or meditation for steady focus?',
      'Why is Vitamin B12 important for nerve and cognitive wellness in vegetarian diets?',
    ],
  },
  {
    code: 'H',
    id: 'muscle_recovery',
    title: 'Muscle & Recovery Nutrition',
    shortTitle: 'Muscle',
    tagline: 'Protein synthesis, glycogen refill & electrolyte hydration',
    overview:
      'Whether you walk, run, lift weights, or stay active all day, combining quality protein with complex carbohydrates, fluids, calcium, and magnesium helps support normal muscle function and post-activity recovery.',
    nutrients: [
      {
        name: 'Protein',
        role: 'Provides essential amino acids that help repair and maintain normal muscle tissue after activity.',
        tone: 'rose',
      },
      {
        name: 'Carbohydrates',
        role: 'Replenishes muscle glycogen energy stores so you feel fueled for your next walk or workout.',
        tone: 'amber',
      },
      {
        name: 'Hydration & Electrolytes',
        role: 'Replaces fluids and salts lost through sweat to support stamina and prevent fatigue.',
        tone: 'blue',
      },
      {
        name: 'Calcium',
        role: 'Essential mineral for normal muscle fiber contraction and nerve-to-muscle signaling.',
        tone: 'emerald',
      },
      {
        name: 'Magnesium',
        role: 'Supports normal muscle relaxation, energy metabolism, and post-exercise recovery.',
        tone: 'violet',
      },
    ],
    recommendedFoodIds: [
      'dal_soybeans',
      'dairy_malai_paneer',
      'dal_moong',
      'state_mah_misal_pav',
      'fruit_banana',
      'dry_makhana',
      'dairy_buttermilk',
      'grain_ragi_roti',
    ],
    extraDietaryNote:
      'Pair post-workout meals with nimbu-pani (lemon water with a pinch of salt) or spiced chaas for gentle natural electrolyte replenishment.',
    harmOrLimitList: [
      'Training intensely while dehydrated or skipping post-workout protein and carbohydrate replenishment.',
      'Relying on unverified high-stimulant energy drinks or unregulated workout powders.',
      'Chronic sleep deprivation combined with inadequate total daily protein intake.',
    ],
    quickQuestions: [
      'What are the best high-protein vegetarian Indian recovery meals after exercise?',
      'How do Carbohydrates, Calcium, and Magnesium work together for muscle recovery?',
      'What natural Indian electrolyte drinks support hydration after running?',
    ],
  },
];

export function getBodySystemByCode(code: BodySystemCode): BodySystemGuide {
  return BODY_NUTRITION_SYSTEMS.find((s) => s.code === code) ?? BODY_NUTRITION_SYSTEMS[0];
}

export function resolveRecommendedFoodsForSystem(
  system: BodySystemGuide,
  catalog: FoodEncyclopediaItem[],
): FoodEncyclopediaItem[] {
  const byId = new Map<string, FoodEncyclopediaItem>();
  for (const item of catalog) {
    byId.set(item.id, item);
  }
  const resolved: FoodEncyclopediaItem[] = [];
  for (const foodId of system.recommendedFoodIds) {
    const found = byId.get(foodId);
    if (found) resolved.push(found);
  }
  return resolved;
}

export function filterBodySystems(
  query: string,
  catalog: FoodEncyclopediaItem[],
): BodySystemGuide[] {
  const q = query.trim().toLowerCase();
  if (!q) return BODY_NUTRITION_SYSTEMS;

  return BODY_NUTRITION_SYSTEMS.filter((system) => {
    const foods = resolveRecommendedFoodsForSystem(system, catalog);
    const haystack = [
      system.code,
      system.title,
      system.tagline,
      system.overview,
      ...system.nutrients.map((n) => `${n.name} ${n.role}`),
      ...foods.map((f) => `${f.foodName} ${f.regionalName}`),
    ]
      .join(' ')
      .toLowerCase();

    return q.split(/\s+/).filter(Boolean).every((token) => haystack.includes(token));
  });
}
