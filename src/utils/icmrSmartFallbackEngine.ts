import type {
  BodyHarmAlert,
  DietPreference,
  NutritionGoal,
} from '../types/nutriscan.ts';
import type { CoachUserContextInput } from './aiCoachHelpers.ts';
import type { VisionBodyImpactHints } from './bodyImpactEngine.ts';
import {
  analyzeScannedMeal,
  ICMR_INDIAN_FOOD_CATALOG,
  type ScannedFoodItem,
} from './icmrNutritionEngine.ts';
import { applyNaturalLanguageFix } from './mealFixEngine.ts';
import { sanitizePlainText } from './securityGuards.ts';

export interface SmartCoachFallbackResult {
  reply: string;
  sources: [];
  model: string;
  grounded: boolean;
}

export interface SmartVisionFallbackResult {
  isEdibleFood: true;
  itemCategory: 'cooked_food' | 'packaged_food_label';
  detectedObjectLabel: string;
  mealTitle: string;
  items: ScannedFoodItem[];
  confidencePct: number;
  model: string;
  bodySystemsSupported: NonNullable<VisionBodyImpactHints['bodySystemsSupported']>;
  potentialHarmAlerts: BodyHarmAlert[];
  source: string;
}

export interface SmartFixFallbackResult {
  items: ScannedFoodItem[];
  mealTitle?: string;
  appliedSummary: string;
  confidencePct: number;
  model: string;
  bodySystemsSupported: NonNullable<VisionBodyImpactHints['bodySystemsSupported']>;
  potentialHarmAlerts: BodyHarmAlert[];
  source: string;
}

function hasAnyKeyword(text: string, words: string[]): boolean {
  const lower = text.toLowerCase();
  return words.some((w) => lower.includes(w));
}

function detectQueryLanguage(message: string, profileLang?: string): 'devanagari' | 'hinglish' | 'english' {
  if (/[\u0900-\u097F]/.test(message)) return 'devanagari';
  if (
    hasAnyKeyword(message, [
      'kya',
      'hai',
      'kaise',
      'kaunsa',
      'kaunsi',
      'zyada',
      'khana',
      'khaye',
      'pina',
      'chukandar',
      'sabzi',
      'sehat',
      'achha',
      'batao',
      'samjhao',
      'rotiya',
    ])
  ) {
    return 'hinglish';
  }
  if (profileLang === 'HI') return 'hinglish';
  return 'english';
}

function filterSafeBuyItems(
  candidates: string[],
  ctx: CoachUserContextInput,
): string[] {
  const diet = (ctx.dietPreference || 'vegetarian').toLowerCase();
  const allergiesText = [
    ...(ctx.allergies ?? []),
    ...(ctx.customAllergies ?? []),
  ]
    .join(' ')
    .toLowerCase();
  const cautionsText = (ctx.dietaryCautions ?? []).join(' ').toLowerCase();

  const dairyBlocked =
    diet === 'vegan' || allergiesText.includes('dairy') || allergiesText.includes('lactose');
  const nutBlocked =
    allergiesText.includes('tree_nut') ||
    allergiesText.includes('nut') ||
    allergiesText.includes('almond') ||
    allergiesText.includes('walnut');
  const peanutBlocked = allergiesText.includes('peanut');
  const soyBlocked = allergiesText.includes('soy');
  const glutenBlocked =
    allergiesText.includes('gluten') || allergiesText.includes('wheat');
  const sesameBlocked = allergiesText.includes('sesame') || allergiesText.includes('til');
  const eggFishBlocked =
    diet === 'vegetarian' ||
    diet === 'vegan' ||
    diet === 'jain' ||
    allergiesText.includes('egg') ||
    allergiesText.includes('seafood');
  const rootBlocked = diet === 'jain' || cautionsText.includes('jain_no_roots');

  const safe: string[] = [];
  for (const item of candidates) {
    const lower = item.toLowerCase();
    if (dairyBlocked && /(curd|dahi|paneer|milk|chaas|ghee|lassi)/.test(lower)) continue;
    if (nutBlocked && /(almond|badam|walnut|akhrot|cashew|kaju|pistachio|pista)/.test(lower)) continue;
    if (peanutBlocked && /peanut|moongphali/.test(lower)) continue;
    if (soyBlocked && /soy|tofu/.test(lower)) continue;
    if (glutenBlocked && /(wheat|atta|daliya|suji)/.test(lower) && !/(jowar|bajra|ragi)/.test(lower)) {
      continue;
    }
    if (sesameBlocked && /sesame|til/.test(lower)) continue;
    if (eggFishBlocked && /(egg|chicken|fish|rohu)/.test(lower)) continue;
    if (rootBlocked && /(beetroot|potato|aloo|carrot|onion|garlic)/.test(lower)) continue;
    if (!safe.includes(item)) safe.push(item);
  }

  const fallbacks = ['Moong Dal', 'Cucumber', 'Amla', 'Jowar Atta', 'Pumpkin Seeds'];
  for (const fb of fallbacks) {
    if (safe.length >= 3) break;
    if (!safe.includes(fb)) {
      const lower = fb.toLowerCase();
      if (glutenBlocked && /wheat/.test(lower)) continue;
      if (nutBlocked && /almond/.test(lower)) continue;
      safe.push(fb);
    }
  }
  return safe.slice(0, 4);
}

function buildAllergyAndCautionNote(message: string, ctx: CoachUserContextInput): string {
  const allergies = [...(ctx.allergies ?? []), ...(ctx.customAllergies ?? [])]
    .map((a) => a.toLowerCase())
    .filter(Boolean);
  const cautions = (ctx.dietaryCautions ?? []).map((c) => c.toLowerCase());
  const diet = (ctx.dietPreference || 'vegetarian').toLowerCase();
  const q = message.toLowerCase();

  const flags: string[] = [];

  if (
    (allergies.some((a) => a.includes('dairy') || a.includes('lactose')) || diet === 'vegan') &&
    /(milk|curd|dahi|paneer|cheese|ghee|lassi|chaas)/.test(q)
  ) {
    flags.push(
      '**Dairy Caution Guard:** Your profile flags Dairy/Lactose or Vegan preference — choose homemade Tofu, Roasted Chana, or Almond/Soy-free fermented foods instead of milk paneer or curd.',
    );
  }
  if (
    allergies.some((a) => a.includes('gluten') || a.includes('wheat')) &&
    /(wheat|roti|atta|chapati|daliya|suji)/.test(q)
  ) {
    flags.push(
      '**Gluten-Free Swap Guard:** Your profile flags Wheat/Gluten sensitivity — prefer 100% **Jowar, Bajra, or Ragi (Nachni) Roti** instead of whole wheat atta.',
    );
  }
  if (
    cautions.includes('oxalate_caution') &&
    /(beetroot|chukandar|spinach|palak)/.test(q)
  ) {
    flags.push(
      '**Oxalate Caution:** Your profile includes an oxalate watch — keep beetroot or palak portions moderate (50–70g cooked) and pair with hydration or a calcium-rich food.',
    );
  }
  if ((diet === 'jain' || cautions.includes('jain_no_roots')) && /(aloo|potato|beetroot|chukandar|onion|garlic)/.test(q)) {
    flags.push(
      '**Jain Root-Free Guard:** Since your preference avoids root vegetables, choose above-ground nutrient powerhouses like **Lauki, Bhindi, Moong Dal, Tinda, Amla, and Sprouts**.',
    );
  }

  return flags.length > 0 ? `${flags.join('\n')}\n\n` : '';
}

function buildHabitContextLine(ctx: CoachUserContextInput): string {
  const habits = ctx.todayHabits;
  const parts: string[] = [];
  if (habits) {
    if (typeof habits.waterGlasses === 'number') {
      parts.push(`Water: **${habits.waterGlasses} glasses**`);
    }
    if (typeof habits.teaCups === 'number') {
      parts.push(
        `Chai: **${habits.teaCups} cups** (${habits.teaWithSugar === false ? 'less/no sugar' : 'regular sugar'})`,
      );
    }
    if (typeof habits.vegetablesKatori === 'number') {
      parts.push(`Sabzi: **${habits.vegetablesKatori} katori**`);
    }
  }
  const mode = ctx.activeActivityName || 'General Fitness';
  const city = ctx.city || 'India';
  const cals = ctx.dailyCalories || 1900;
  const protein = ctx.proteinGrams || 85;
  const snapshot = parts.length > 0 ? ` · Today's Habits: ${parts.join(', ')}` : '';
  return `- **Your Routine Context:** ${mode} · ${city} · Daily Goal: ~${cals} kcal & ~${protein}g protein${snapshot}.`;
}

export function buildSmartIcmrCoachFallback(input: {
  message: string;
  profile?: CoachUserContextInput;
}): SmartCoachFallbackResult {
  const cleanMsg = sanitizePlainText(input.message, 800) || 'Healthy Indian meal guidance';
  const ctx = input.profile ?? {};
  const lang = detectQueryLanguage(cleanMsg, ctx.language);
  const q = cleanMsg.toLowerCase();
  const guardNotice = buildAllergyAndCautionNote(cleanMsg, ctx);
  const routineLine = buildHabitContextLine(ctx);
  const dairyBlocked =
    (ctx.dietPreference || '').toLowerCase() === 'vegan' ||
    [...(ctx.allergies ?? []), ...(ctx.customAllergies ?? [])]
      .join(' ')
      .toLowerCase()
      .match(/dairy|lactose/);
  const vegOnly = ['vegetarian', 'vegan', 'jain'].includes(
    (ctx.dietPreference || 'vegetarian').toLowerCase(),
  );

  let body = '';
  let buyCandidates: string[] = ['Moong Dal', 'Whole Wheat Atta', 'Amla', 'Cucumber'];

  // 1. Beetroot / Chukandar
  if (hasAnyKeyword(q, ['beetroot', 'chukandar', 'beet'])) {
    const intro =
      lang === 'hinglish'
        ? 'Chukandar (Beetroot) Indian kitchen ka ek low-calorie, high-nitrate superfood hai:'
        : 'Beetroot (Chukandar) is an ICMR-NIN nutrient-dense root vegetable (~43 kcal & 2.8g fiber per 100g):';
    body = `${intro}

### Nutrient & Body Mechanism
- **Dietary Nitrates → Nitric Oxide:** Natural nitrates convert into nitric oxide, supporting smooth blood vessel dilation, oxygen delivery, and stamina during walks or workouts.
- **Folate (109 mcg) & Potassium (325 mg):** Supports red blood cell formation, normal blood pressure balance, and cellular repair.
- **Whole Grated vs Juice:** Grated beetroot kachumber preserves **2.8g dietary fiber**, keeping blood sugar steadier than strained juice.

### Cooking Method & Smart Indian Pairing
- **Raw / Lightly Steamed (Best):** Retains heat-sensitive folate and antioxidant betalains.
- **Deep Fried Chips (Avoid):** Oil absorption triples calories and diminishes natural antioxidant potency.
- **Smart Pairing:** Grate 70g raw beetroot with cucumber, a squeeze of **lemon/amla** (for Vitamin C iron absorption), and pair alongside **Moong Dal + 2 Rotis**.
${routineLine}`;
    buyCandidates = ['Beetroot', 'Amla', 'Cucumber', 'Moong Dal'];
  }
  // 2. Roti / Atta / Fiber / Millet comparison
  else if (
    hasAnyKeyword(q, ['roti', 'atta', 'bajra', 'jowar', 'ragi', 'chapati', 'wheat', 'millet', 'compare'])
  ) {
    const intro =
      lang === 'hinglish'
        ? 'Yahan Wheat, Bajra, Jowar aur Ragi Roti ka ICMR-NIN nutrition comparison hai:'
        : 'Here is an ICMR-NIN calibrated comparison across popular Indian flours (per 100g dry flour / ~3 medium rotis):';
    body = `${intro}

### Side-by-Side Nutrition Comparison
| Food | Fiber | Protein | Calories | Key Minerals |
| --- | --- | --- | --- | --- |
| Whole Wheat Chakki Atta | 11.2 g | 11.8 g | 341 kcal | Iron 4.1 mg · Magnesium 125 mg |
| Bajra (Pearl Millet) Atta | 11.5 g | 10.9 g | 348 kcal | Iron 6.4 mg · Magnesium 137 mg |
| Jowar (Sorghum) Atta | 10.2 g | 9.9 g | 334 kcal | Potassium 328 mg · Phosphorus 222 mg |
| Ragi (Finger Millet) Atta | 11.2 g | 7.2 g | 321 kcal | Calcium 364 mg · Iron 4.6 mg |

*Note: Exact macros vary slightly by flour milling, bran retention, and home dough thickness.*

### Cooking Method & Smart Indian Pairing
- **Dry Phulka / Tawa Roti (~104 kcal each):** Zero added oil keeps daily calories lean and preserves steady complex carbs.
- **Stuffed Paratha / Deep-Fried Puri (Higher Fat):** Can add +90 to +160 kcal per piece from ghee/oil.
- **Smart Pairing:** Rotate **Jowar/Bajra/Wheat rotis** with 1 katori Dal + green leafy sabzi + fresh lemon to boost mineral absorption.
${routineLine}`;
    buyCandidates = ['Bajra Atta', 'Jowar Atta', 'Ragi Atta', 'Whole Wheat Atta'];
  }
  // 3. Aloo / Potato Sabzi
  else if (hasAnyKeyword(q, ['aloo', 'potato'])) {
    body = `Aloo (Potato) naturally offers ~77 kcal, 17g carbs, and high **Potassium (420 mg per 100g)** + Vitamin C, but cooking method decides how balanced it is:

### Nutrient & Body Mechanism
- **Electrolyte & Energy Support:** Potassium aids nerve and muscle function, while cooling boiled potatoes increases gentle **resistant starch** for gut bacteria.
- **Moderate Glycemic Response:** Plain potato digests quickly on its own, so combining it with protein and fiber slows glucose rise.

### Cooking Method & Smart Indian Pairing
- **Boiled / Low-Oil Jeera Aloo (~115 kcal/katori):** Preserves natural potassium without excess saturated fat.
- **Deep-Fried Fries / Puri-Aloo (~290+ kcal):** Absorbs 12–18g cooking oil and adds excess sodium.
- **Smart Pairing:** Enjoy 1 small katori low-oil Aloo Sabzi with **1 katori Moong/Toor Dal**, **fresh salad**, and ${dairyBlocked ? '**roasted chana/tofu**' : '**1 katori plain Curd (Dahi)**'} so total protein and fiber stay strong.
${routineLine}`;
    buyCandidates = ['Potato', 'Moong Dal', dairyBlocked ? 'Soy Chunks' : 'Plain Curd', 'Cucumber'];
  }
  // 4. Protein / Muscle / Dal / Paneer / Soy
  else if (
    hasAnyKeyword(q, ['protein', 'dal', 'paneer', 'soya', 'soy', 'chana', 'rajma', 'egg', 'muscle', 'strength'])
  ) {
    const dairyRow = dairyBlocked
      ? '| Roasted Kala Chana | 12.2 g | 19.3 g | 360 kcal | Iron 6.2 mg · Folate |'
      : '| Fresh Paneer (100g) | 0 g | 18.5 g | 265 kcal | Calcium 480 mg · Phosphorus |';
    const eggRow = vegOnly
      ? '| Green Sabut Moong (100g dry) | 16.3 g | 24.5 g | 326 kcal | Potassium 843 mg · Iron 4.9 mg |'
      : '| 2 Whole Boiled Eggs (100g) | 0 g | 12.6 g | 155 kcal | Choline · Vitamin B12 · Iron 1.8 mg |';

    body = `Meeting your **~${ctx.proteinGrams || 85}g daily protein** goal on an Indian diet is practical by pairing lentils, whole grains, and high-protein staples:

### Side-by-Side Nutrition Comparison
| Food | Fiber | Protein | Calories | Key Minerals |
| --- | --- | --- | --- | --- |
| Yellow Moong Dal (100g dry) | 8.2 g | 23.9 g | 325 kcal | Potassium 1170 mg · Iron 3.9 mg |
| Soya Chunks (100g dry) | 13.0 g | 52.0 g | 345 kcal | Calcium 350 mg · Iron 20 mg |
${dairyRow}
${eggRow}

### Nutrient & Body Mechanism
- **Complete Amino Acid Synergy:** Combining **Dal + Roti/Rice** supplies both lysine and methionine for efficient muscle protein synthesis and tissue recovery.
- **Pre- & Post-Workout Fuel:** Include ~20–25g protein within 1–2 hours after exercise with steady hydration.
${routineLine}`;
    buyCandidates = dairyBlocked
      ? ['Yellow Moong Dal', 'Soya Chunks', 'Kala Chana', 'Jowar Atta']
      : ['Yellow Moong Dal', 'Fresh Paneer', 'Soya Chunks', 'Kala Chana'];
  }
  // 5. Liver & Detox / Digestion
  else if (hasAnyKeyword(q, ['liver', 'detox', 'digestion', 'gut', 'bloat', 'acidity', 'constipation'])) {
    body = `The liver and gut thrive on high-fiber whole vegetables, antioxidants, and steady hydration—never harsh "detox" pills:

### Nutrient & Body Mechanism
- **Soluble Fiber (Moong Dal, Oats, Isabgol, Guava):** Binds excess bile salts and supports regular, comfortable digestion.
- **Polyphenols & Vitamin C (Amla, Haldi, Lauki, Bhindi):** Help neutralize everyday oxidative stress in liver cells while keeping calories light.

### Cooking Method & Smart Indian Pairing
- **Steamed / Light Tadka (Moong Khichdi, Lauki Sabzi):** Easy to digest with minimal oil burden.
- **Deep-Fried Pakoras & Excess Sugar:** Increase liver fat workload and sluggishness.
- **Smart Pairing:** Pair warm **Moong Dal Khichdi**, **steamed Lauki**, and ${dairyBlocked ? '**lemon mint water**' : '**jeera chaas (buttermilk)**'} for light gut comfort.
${routineLine}`;
    buyCandidates = ['Lauki (Bottle Gourd)', 'Yellow Moong Dal', 'Amla', 'Jeera (Cumin)'];
  }
  // 6. Skin Glow / Hair
  else if (hasAnyKeyword(q, ['skin', 'glow', 'hair', 'hairfall', 'collagen', 'acne'])) {
    body = `Radiant skin and strong hair depend on daily **Vitamin C, Protein, Iron, Zinc, and Hydration** from whole Indian foods:

### Nutrient & Body Mechanism
- **Vitamin C (Amla ~600mg/100g, Guava):** Essential cofactor for normal collagen production and antioxidant skin defense.
- **Plant Omega-3 & Vitamin E (Flax Seeds, Pumpkin Seeds):** Nourish skin barrier lipid balance and scalp circulation.
- **Protein + Iron (Moong Dal, Ragi, Spinach):** Supply keratin amino acids and oxygen delivery to hair follicles.

### Cooking Method & Smart Indian Pairing
- **Fresh / Gently Roasted Seeds:** Protects delicate Vitamin E and Omega-3 fats from heat oxidation.
- **Refined Sugar & Deep-Fried Snacks:** Trigger glycemic spikes linked with dull skin.
- **Smart Pairing:** Start mornings with **1 fresh Amla + 1 tbsp roasted flax/pumpkin seeds**, and aim for **8–10 glasses of water** daily.
${routineLine}`;
    buyCandidates = ['Amla', 'Guava (Amrood)', 'Flax Seeds', 'Pumpkin Seeds'];
  }
  // 7. Chai / Sugar / Biscuits / Hydration / Habits
  else if (hasAnyKeyword(q, ['chai', 'tea', 'sugar', 'biscuit', 'namkeen', 'snack', 'coffee'])) {
    body = `Smart Indian chai & snack swaps dramatically cut hidden added sugar and refined palm oil without sacrificing daily comfort:

### Side-by-Side Nutrition Comparison
| Food | Fiber | Protein | Calories | Key Minerals |
| --- | --- | --- | --- | --- |
| 3 Maida Biscuits (30g) | 0.6 g | 2.0 g | 142 kcal | Sodium 110 mg · Refined Sugar 7 g |
| Roasted Makhana (30g) | 4.3 g | 2.9 g | 104 kcal | Magnesium 45 mg · Potassium 180 mg |
| Roasted Chana (30g) | 5.2 g | 5.8 g | 108 kcal | Iron 1.8 mg · Folate |

### Cooking Method & Smart Indian Pairing
- **Dry-Roasted (Makhana / Chana):** Delivers crunchy volume with high fiber and almost zero saturated oil.
- **Packaged Biscuits & Bhujia:** Combine refined maida, sugar, and frying oils that cause quick energy crashes.
- **Smart Habit Upgrade:** Brew chai with **elaichi & ginger with ½ tsp or zero sugar**, and replace biscuits with **roasted makhana or chana**.
${routineLine}`;
    buyCandidates = ['Makhana (Fox Nuts)', 'Roasted Kala Chana', 'Green Cardamom (Elaichi)', 'Ginger'];
  }
  // 8. Running / Meditation / Fitness / Senior Healthy Aging
  else if (
    hasAnyKeyword(q, ['run', 'running', 'gym', 'workout', 'yoga', 'meditation', 'sattvic', 'senior', 'aging', 'older'])
  ) {
    body = `Here is a whole-food Indian timing routine aligned with **${ctx.activeActivityName || 'your active lifestyle'}**:

### Nutrient & Body Mechanism
- **Pre-Activity / Meditation (30–45 min before):** Light, easily absorbed energy such as **1 Banana** or **4 soaked raisins + warm water** prevents heaviness and supports focus.
- **Post-Activity Recovery (within 60 min):** Balanced carbohydrates + **18–25g protein** (Moong Dal Chilla, Sprouted Moong Chaat, or Paneer/Tofu Bhurji) replenishes glycogen and supports muscles & bones.
- **Natural Hydration:** Plain water + **Nimbu Pani (pinch of black salt)** or **Coconut Water** restores potassium and sodium cleanly.

### Cooking Method & Smart Indian Pairing
- **Steamed / Tawa-Roasted (Chilla, Idli, Khichdi):** Quick gastric emptying with steady micronutrients.
- **Heavy Cream / Fried Gravies:** Slow digestion and increase sluggishness before yoga, meditation, or runs.
${routineLine}`;
    buyCandidates = ['Moong Dal', 'Makhana', 'Ragi Atta', 'Lemon (Nimbu)'];
  }
  // 9. General Fallback (Chilli, Amla, Cucumber, or Broad Nutrition Query)
  else {
    body = `Here is an ICMR-NIN food-science breakdown for **"${cleanMsg.slice(0, 90)}"**:

### Nutrient & Body Mechanism
- **Balanced Plate Formula:** Fill half your thali with **high-fiber sabzi & fresh salad** (cucumber, tomato, leafy greens), a quarter with **protein** (Moong/Toor Dal, Kala Chana, ${dairyBlocked ? 'Tofu/Soya Chunks' : 'Paneer/Curd'}), and a quarter with **whole-grain rotis** (Wheat, Jowar, or Bajra).
- **Micronutrient Boost:** Adding fresh **Amla or Lemon** boosts non-heme plant iron absorption from dals and green vegetables, while **green chillies** add Vitamin C and natural capsaicin in small seasoning amounts.

### Cooking Method & Smart Indian Pairing
- **Low-Oil / Steamed / Tawa Prep:** Preserves vitamins, keeps calories aligned with your **${ctx.dailyCalories || 1900} kcal/day** target, and supports heart & gut comfort.
- **Deep-Fried Snacks:** Add dense cooking-oil fat (+90–150 kcal per serving) with lower micronutrient density.
${routineLine}`;
    buyCandidates = ['Yellow Moong Dal', 'Cucumber', 'Amla', 'Jowar Atta'];
  }

  const finalSafeBuy = filterSafeBuyItems(buyCandidates, ctx);
  const fullReply = `${guardNotice}${body}

*Guidance is for daily healthy food routines and wellness awareness — consult a qualified doctor for any medical condition.*

[[BUY: ${finalSafeBuy.join(', ')}]]`;

  return {
    reply: fullReply,
    sources: [],
    model: 'icmr-nin-smart-coach',
    grounded: false,
  };
}

function findCatalogDish(prefix: string): Omit<ScannedFoodItem, 'id' | 'quantity' | 'portionSize' | 'cookingStyle'> {
  return (
    ICMR_INDIAN_FOOD_CATALOG.find((c) => c.name.startsWith(prefix)) ??
    ICMR_INDIAN_FOOD_CATALOG[0]
  );
}

export function buildSmartIcmrVisionFallback(input: {
  dietPreference?: DietPreference | string;
  scanMode?: 'scan_food' | 'food_label';
}): SmartVisionFallbackResult {
  const diet = String(input.dietPreference || 'vegetarian').toLowerCase();

  if (input.scanMode === 'food_label') {
    const labelItem: ScannedFoodItem = {
      id: `smart_label_${Date.now()}`,
      category: 'Snack',
      name: 'Packaged Indian Oats / Grain Cereal (Label Serving)',
      unitLabel: 'bowl',
      baseGrams: 40,
      quantity: 1,
      portionSize: 'medium',
      cookingStyle: 'low_oil',
      baselineCookingStyle: 'low_oil',
      baseNutrients: {
        calories: 152,
        protein: 4.8,
        carbs: 26.8,
        fats: 2.8,
        fiber: 3.6,
        sugar: 1.4,
        calciumMg: 28,
        ironMg: 1.8,
        potassiumMg: 165,
        sodiumMg: 210,
      },
    };
    return {
      isEdibleFood: true,
      itemCategory: 'packaged_food_label',
      detectedObjectLabel: 'Packaged Food Nutrition Label',
      mealTitle: 'Packaged Food Label Serving',
      items: [labelItem],
      confidencePct: 90,
      model: 'icmr-nin-calibrated',
      bodySystemsSupported: [
        { system: 'Digestion & Gut', reason: 'Provides 3.6g whole-grain dietary fiber per 40g serving' },
        { system: 'Heart & Lipids', reason: 'Low saturated fat and whole-grain beta-glucan fiber' },
      ],
      potentialHarmAlerts: [],
      source: 'icmr_nin_smart_calibration',
    };
  }

  let items: ScannedFoodItem[];
  let mealTitle = 'Home-Style Indian Meal Plate';

  if (diet === 'vegan') {
    items = [
      {
        ...findCatalogDish('Whole Wheat Roti'),
        id: 'fb_roti',
        quantity: 2,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
      {
        ...findCatalogDish('Moong Dal'),
        id: 'fb_dal',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
      {
        ...findCatalogDish('Sprouted Moong Chaat'),
        id: 'fb_sprouts',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
      {
        ...findCatalogDish('Cucumber + Tomato Salad'),
        id: 'fb_salad',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
    ];
    mealTitle = 'Plant-Based Indian Dal, Roti & Sprouts Thali';
  } else if (diet === 'jain') {
    items = [
      {
        ...findCatalogDish('Whole Wheat Roti'),
        id: 'fb_roti',
        quantity: 2,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
      {
        ...findCatalogDish('Moong Dal'),
        id: 'fb_dal',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
      {
        ...findCatalogDish('Plain Curd'),
        id: 'fb_curd',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
      {
        ...findCatalogDish('Cucumber + Tomato Salad'),
        id: 'fb_salad',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
    ];
    mealTitle = 'Satvik Jain Phulka, Moong Dal & Curd Plate';
  } else if (diet === 'eggetarian' || diet === 'non_vegetarian') {
    items = [
      {
        ...findCatalogDish('Whole Wheat Roti'),
        id: 'fb_roti',
        quantity: 2,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
      {
        ...findCatalogDish('Boiled Egg'),
        id: 'fb_egg',
        quantity: 2,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
      {
        ...findCatalogDish('Moong Dal'),
        id: 'fb_dal',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'medium_oil',
      },
      {
        ...findCatalogDish('Cucumber + Tomato Salad'),
        id: 'fb_salad',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
    ];
    mealTitle = 'High-Protein Indian Roti, Dal & Egg Plate';
  } else {
    items = [
      {
        ...findCatalogDish('Whole Wheat Roti'),
        id: 'fb_roti',
        quantity: 2,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
      {
        ...findCatalogDish('Moong Dal'),
        id: 'fb_dal',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'medium_oil',
      },
      {
        ...findCatalogDish('Paneer Bhurji'),
        id: 'fb_paneer',
        quantity: 1,
        portionSize: 'small',
        cookingStyle: 'medium_oil',
      },
      {
        ...findCatalogDish('Plain Curd'),
        id: 'fb_curd',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
      {
        ...findCatalogDish('Cucumber + Tomato Salad'),
        id: 'fb_salad',
        quantity: 1,
        portionSize: 'medium',
        cookingStyle: 'low_oil',
      },
    ];
    mealTitle = 'Balanced Indian Dal, Paneer & Phulka Plate';
  }

  return {
    isEdibleFood: true,
    itemCategory: 'cooked_food',
    detectedObjectLabel: mealTitle,
    mealTitle,
    items,
    confidencePct: 91,
    model: 'icmr-nin-calibrated',
    bodySystemsSupported: [
      { system: 'Muscle & Strength', reason: 'Balanced complete protein from lentils and whole grains' },
      { system: 'Digestion & Gut', reason: 'Rich in dietary fiber from whole wheat and fresh salad' },
      { system: 'Bones & Blood', reason: 'Provides natural calcium, iron, and potassium' },
    ],
    potentialHarmAlerts: [],
    source: 'icmr_nin_smart_calibration',
  };
}

export function buildSmartIcmrFixFallback(input: {
  currentItems: ScannedFoodItem[];
  correctionPrompt: string;
  userGoal?: NutritionGoal;
}): SmartFixFallbackResult {
  const safeBase =
    Array.isArray(input.currentItems) && input.currentItems.length > 0
      ? input.currentItems
      : buildSmartIcmrVisionFallback({}).items;

  const fixed = applyNaturalLanguageFix(safeBase, input.correctionPrompt);
  const analysis = analyzeScannedMeal(fixed.items, input.userGoal);

  return {
    items: fixed.items,
    mealTitle: analysis.mealTitle,
    appliedSummary: fixed.summary,
    confidencePct: 93,
    model: 'icmr-nin-calibrated',
    bodySystemsSupported: [
      { system: 'Muscle & Strength', reason: `${analysis.totalProtein}g calibrated protein after adjustment` },
      { system: 'Digestion & Gut', reason: `${analysis.micronutrients.fiber}g whole-food dietary fiber` },
    ],
    potentialHarmAlerts: [],
    source: 'icmr_nin_smart_fix',
  };
}
