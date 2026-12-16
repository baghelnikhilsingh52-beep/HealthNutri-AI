import type { FoodEncyclopediaItem } from '../types/nutriscan.ts';

export type FoodClockSlotId =
  | 'early_morning'
  | 'breakfast'
  | 'mid_morning'
  | 'lunch'
  | 'evening_snack'
  | 'dinner'
  | 'late_night_avoid';

export interface DailyFoodClockSlot {
  id: FoodClockSlotId;
  shortLabel: string;
  timeWindow: string;
  title: string;
  hindiSubtitle: string;
  tone: 'emerald' | 'amber' | 'blue' | 'rose';
  bestFoods: string[];
  avoidFoods: string[];
  scienceReason: string;
}

export interface FoodGroupTimingGuide {
  id: 'fruits' | 'vegetables_salads' | 'dairy' | 'tea_coffee' | 'dry_fruits_grains_snacks';
  title: string;
  hindiLabel: string;
  examples: string;
  bestTimePill: string;
  avoidTimePill: string;
  guidance: string;
  scienceReason: string;
}

export interface FoodTimingBadge {
  bestTime: string; // e.g. "Best: Morning / Mid-Day"
  avoidTime: string; // e.g. "Avoid: Late Night"
  reason: string; // 1-line circadian / ICMR-NIN reason
  slotId: FoodClockSlotId;
}

export interface FoodTimingQaResult {
  question: string;
  bestTime: string;
  avoidTime: string;
  directAnswer: string;
  scienceReason: string;
  indianTips: string[];
  individualNote: string;
  sources: Array<{ title: string; uri: string }>;
  isAiGenerated: boolean;
  grounded: boolean;
}

export const INDIVIDUAL_DIGESTION_NOTE =
  'Individual digestion varies by age, activity, and sleep schedule. If you have acidity, diabetes, kidney, or other medical conditions, please consult a qualified doctor or registered dietitian.';

export const ASK_FOOD_TIMING_PROMPTS: string[] = [
  'Can I eat curd or banana at night?',
  'Best time to eat beetroot or amla?',
  'Should I drink chai right after palak or dal?',
  'Best time for soaked almonds and paneer?',
];

export const DAILY_FOOD_CLOCK_SLOTS: DailyFoodClockSlot[] = [
  {
    id: 'early_morning',
    shortLabel: 'Early Morning',
    timeWindow: '6:00–7:30 AM',
    title: 'Early Morning (Empty Stomach)',
    hindiSubtitle: 'सुबह खाली पेट',
    tone: 'emerald',
    bestFoods: [
      'Warm plain water or jeera / methi soaked water',
      '4–6 soaked almonds (peeled) & 2 soaked walnuts',
      'Amla juice diluted in water or 2 soaked figs (anjeer)',
    ],
    avoidFoods: [
      'Milk tea (chai) or black coffee on an empty stomach',
      'Cold refrigerated curd or leftover fried snacks',
      'Very sour citrus juices if prone to acidity',
    ],
    scienceReason:
      'Overnight fasting leaves stomach acid unbuffered; warm water and soaked nuts gently wake digestion, while caffeine & tannins on an empty stomach can trigger acidity.',
  },
  {
    id: 'breakfast',
    shortLabel: 'Breakfast',
    timeWindow: '8:00–10:00 AM',
    title: 'Breakfast (8–10 AM)',
    hindiSubtitle: 'सुबह का नाश्ता',
    tone: 'emerald',
    bestFoods: [
      'Poha with peanuts, Moong Dal Chilla, Idli-Sambar, Dalia, Oats, or Boiled Eggs',
      'Banana or Papaya alongside or before a balanced breakfast',
      'Tea or Coffee 45–60 minutes after breakfast',
    ],
    avoidFoods: [
      'Tea/coffee mixed immediately with iron-rich poha, chana, or greens',
      'Sugary biscuits & packaged cereals alone without protein or fiber',
    ],
    scienceReason:
      'Morning insulin sensitivity is naturally higher, making 8–10 AM ideal for complex Indian carbs plus protein for steady work energy.',
  },
  {
    id: 'mid_morning',
    shortLabel: 'Mid-Morning',
    timeWindow: '10:30–11:30 AM',
    title: 'Mid-Morning (11 AM)',
    hindiSubtitle: 'दोपहर से पहले (फलों का समय)',
    tone: 'blue',
    bestFoods: [
      'Whole seasonal fruits: Apple, Guava, Papaya, Pomegranate, Orange/Citrus, Watermelon',
      'Fresh coconut water (nariyal pani) or lightly salted nimbu pani',
      'A small handful of roasted seeds (pumpkin/sunflower)',
    ],
    avoidFoods: [
      'Deep-fried samosa, kachori, or heavy cream biscuits',
      'Sugary packaged fruit juices instead of whole fiber-rich fruit',
    ],
    scienceReason:
      'Whole fruits digest cleanly between meals in the late morning, delivering natural glucose, hydration, and Vitamin C without post-lunch fermentation or heaviness.',
  },
  {
    id: 'lunch',
    shortLabel: 'Lunch',
    timeWindow: '1:00–2:30 PM',
    title: 'Lunch (1–2 PM)',
    hindiSubtitle: 'दोपहर का भोजन (सबसे मजबूत पाचन)',
    tone: 'emerald',
    bestFoods: [
      'Raw crunchy salad first (Cucumber, Carrot, Beetroot, Tomato) before/with lunch',
      'Fresh Curd (Dahi) or spiced Chaas (Buttermilk) during daytime',
      'Heavier grains & pulses: Rajma, Chole, Bajra, Dal Bafla, Brown Rice, Palak, Bhindi',
    ],
    avoidFoods: [
      'Tea or coffee within 45–60 minutes of iron-rich Palak, Dal, or Chana',
      'Eating fruit immediately on top of a heavy lunch plate',
    ],
    scienceReason:
      'Digestive enzyme activity and metabolic rate peak around midday, making lunch the best window for raw salads, curd, and denser legumes or millets. Tannins in chai block non-heme iron absorption if taken too soon after lunch.',
  },
  {
    id: 'evening_snack',
    shortLabel: 'Evening Snack',
    timeWindow: '5:00–6:00 PM',
    title: 'Evening Snack (5–6 PM)',
    hindiSubtitle: 'शाम का हल्का नाश्ता',
    tone: 'amber',
    bestFoods: [
      'Early evening Ginger/Elaichi Chai (half or no sugar) or light coffee before 5:30 PM',
      'Roasted Makhana, Roasted Chana, Spiced Roasted Peanuts, Sprouts Chaat, or Khakhra',
      'Light roasted corn (bhutta) or homemade murmura bhel',
    ],
    avoidFoods: [
      'Maida biscuits, deep-fried namkeen/farsan, or extra-sweet chai after 6 PM',
      'Heavy milkshakes or sugary desserts that spoil dinner appetite',
    ],
    scienceReason:
      'Protein- and fiber-rich evening snacks bridge the gap to dinner without spiking blood sugar, while keeping caffeine before evening protects nighttime melatonin.',
  },
  {
    id: 'dinner',
    shortLabel: 'Dinner',
    timeWindow: '7:30–8:30 PM',
    title: 'Dinner (7:30–8:30 PM)',
    hindiSubtitle: 'शाम का हल्का और गर्म भोजन',
    tone: 'blue',
    bestFoods: [
      'Lighter warm meals: Moong Dal Khichdi, Phulka Roti + warm Lauki, Torai, or Palak Sabzi',
      'Warm vegetable soup, lightly cooked paneer bhurji, or grilled tofu/dal',
      'Optional 1 cup warm milk (haldi/elaichi doodh) 1–2 hours after a light dinner',
    ],
    avoidFoods: [
      'Heavy fried paneer curries, Rajma/Chole in large portions, or Dal Bafla late at night',
      'Large bowls of cold raw salads if they trigger nighttime gas or bloating',
    ],
    scienceReason:
      'Circadian metabolism slows after sunset; finishing a warm, easy-to-digest dinner 2–3 hours before sleep supports calm digestion and deeper rest.',
  },
  {
    id: 'late_night_avoid',
    shortLabel: 'Late Night',
    timeWindow: 'After 9:30 PM',
    title: 'Late Night Avoid',
    hindiSubtitle: 'देर रात किन चीज़ों से बचें',
    tone: 'rose',
    bestFoods: [
      'Plain warm water or caffeine-free chamomile/fennel (saunf) infusion if needed',
      'Small cup of warm milk only if hungry and not lactose-sensitive',
    ],
    avoidFoods: [
      'Tea, coffee, dark chocolate, or cola (caffeine disrupts deep sleep)',
      'Cold curd/dahi, heavy fried paneer, deep-fried namkeen, or sugary desserts',
      'Heavy raw salads, watermelon, or citrus fruits immediately before lying down',
    ],
    scienceReason:
      'Melatonin rise lowers nighttime insulin sensitivity and slows gastric emptying; eating heavy, cold, sugary, or caffeinated foods late at night increases reflux and poor sleep.',
  },
];

export const FOOD_GROUP_TIMING_GUIDES: FoodGroupTimingGuide[] = [
  {
    id: 'fruits',
    title: 'Fruits (Phal)',
    hindiLabel: 'फल कब खाएं',
    examples: 'Apple, Banana, Papaya, Guava, Pomegranate, Citrus, Watermelon',
    bestTimePill: 'Best: Morning / Mid-Morning (10–11 AM) / Pre-Workout',
    avoidTimePill: 'Avoid: Very Late Night / Right After Heavy Meals',
    guidance:
      'Enjoy whole seasonal fruits in the morning, mid-morning (10–11 AM), or 30–45 minutes before exercise for steady natural energy and comfortable digestion.',
    scienceReason:
      'Natural fruit sugars and fiber absorb smoothly on a light stomach during active daylight hours, whereas eating fruits immediately on top of a heavy dinner can cause bloating for some people.',
  },
  {
    id: 'vegetables_salads',
    title: 'Vegetables & Raw Salads',
    hindiLabel: 'सब्ज़ी और कच्चा सलाद',
    examples: 'Cucumber, Carrot, Beetroot (Raw) · Palak, Lauki, Torai, Bhindi (Cooked)',
    bestTimePill: 'Best: Raw Salad at Lunch · Warm Sabzi at Lunch & Early Dinner',
    avoidTimePill: 'Avoid: Heavy Raw Salads Late at Night',
    guidance:
      'Eat raw crunchy salads (cucumber, carrot, beetroot) before or with lunch when digestion is strongest; prefer warm cooked sabziyan (lauki, torai, moong, palak) for early dinner.',
    scienceReason:
      'Cooking softens insoluble vegetable fibers for gentler evening digestion, while heavy raw fibrous salads late at night can ferment and cause gas or bloating in sensitive stomachs.',
  },
  {
    id: 'dairy',
    title: 'Dairy (Curd, Chaas, Milk, Paneer)',
    hindiLabel: 'दही, छाछ, दूध और पनीर',
    examples: 'Curd / Dahi, Spiced Chaas, Warm Milk, Fresh Paneer',
    bestTimePill: 'Best: Curd & Chaas at Lunch · Warm Milk in Evening/Night',
    avoidTimePill: 'Avoid: Cold Curd or Heavy Fried Paneer Late at Night',
    guidance:
      'Have probiotic curd (dahi) and spiced chaas during daytime/lunch; warm plain or lightly spiced milk suits evening/night, while keeping paneer lightly cooked rather than heavy fried late at night.',
    scienceReason:
      'Daytime warmth supports easy digestion of fermented dairy like dahi/chaas; warm milk contains tryptophan that pairs calmly with evening rest, whereas cold or rich fried dairy late at night feels heavy.',
  },
  {
    id: 'tea_coffee',
    title: 'Tea (Chai) & Coffee',
    hindiLabel: 'चाय और कॉफ़ी का सही समय',
    examples: 'Masala Chai, Ginger/Elaichi Tea, Filter Coffee, Black Coffee',
    bestTimePill: 'Best: 45–60 Min After Breakfast / Early Evening (4–5:30 PM)',
    avoidTimePill: 'Avoid: Empty Stomach, Within 45 Min of Iron Meals & Late Night',
    guidance:
      'Sip chai or coffee 45–60 minutes after breakfast or in the early evening; keep a 45–60 minute gap around iron-rich Palak, Dal, or Chana meals.',
    scienceReason:
      'Tea/coffee on an empty stomach can irritate gastric lining and trigger acidity; tannins and polyphenols also bind plant iron (ICMR-NIN guidance) if consumed right with meals, and late caffeine impairs sleep.',
  },
  {
    id: 'dry_fruits_grains_snacks',
    title: 'Dry Fruits, Grains & Snacks',
    hindiLabel: 'ड्राई फ्रूट्स, अनाज और नाश्ता',
    examples: 'Soaked Almonds/Walnuts · Rajma, Chole, Bajra, Dal Bafla · Moong Khichdi',
    bestTimePill: 'Best: Soaked Nuts Morning · Heavy Grains Lunch · Light Roti/Khichdi Dinner',
    avoidTimePill: 'Avoid: Heavy Legumes or Deep-Fried Snacks Late at Night',
    guidance:
      'Start the morning with soaked almonds/walnuts, schedule denser grains & legumes (Rajma, Chole, Bajra, Dal Bafla) for lunch, and keep early dinner light with Moong Dal Khichdi or Roti-Sabzi.',
    scienceReason:
      'Complex legumes and millet dishes require longer daytime digestive transit and active energy burn, while lighter protein-carb dinners prevent nighttime sluggishness.',
  },
];

/**
 * Resolves a concise, science-backed Best Time & Avoid Time badge for any FoodEncyclopediaItem.
 */
export function resolveFoodTimingForItem(item: FoodEncyclopediaItem): FoodTimingBadge {
  const haystack = `${item.id} ${item.foodName} ${item.regionalName} ${(item.searchAliases ?? []).join(' ')}`.toLowerCase();

  // 1. Tea & Coffee
  if (/\b(chai|tea|coffee|espresso|cappuccino|latte)\b/.test(haystack)) {
    return {
      bestTime: 'Best: 45–60m Post-Breakfast / Early Eve',
      avoidTime: 'Avoid: Empty Stomach / With Iron Meals',
      reason:
        'Empty-stomach chai/coffee can trigger acidity, and tannins reduce iron absorption from Palak, Dal, or Chana if taken within 45 min.',
      slotId: 'evening_snack',
    };
  }

  // 2. Specific Dairy rules
  if (/\b(curd|dahi|yogurt|yoghurt|chaas|buttermilk|lassi|raita)\b/.test(haystack)) {
    return {
      bestTime: 'Best: Daytime / Lunch (1–2 PM)',
      avoidTime: 'Avoid: Cold / Late Night',
      reason:
        'Probiotic curd and chaas digest most comfortably during daytime meals; very cold curd late at night can feel heavy for some people.',
      slotId: 'lunch',
    };
  }
  if (/\b(milk|doodh)\b/.test(haystack) && item.category === 'Dairy') {
    return {
      bestTime: 'Best: Morning / Warm at Night',
      avoidTime: 'Avoid: Immediately With Salty / Citrus Meals',
      reason:
        'Warm milk works well in the evening or morning; avoid pairing chilled milk directly with heavy salty or sour dishes if digestion feels sensitive.',
      slotId: 'dinner',
    };
  }
  if (/\b(paneer|cheese|cottage)\b/.test(haystack)) {
    return {
      bestTime: 'Best: Lunch / Early Dinner (Lightly Cooked)',
      avoidTime: 'Avoid: Heavy Fried Paneer Late Night',
      reason:
        'Paneer provides slow-digesting casein protein ideal for lunch or light early dinner; rich fried gravies late at night digest slowly.',
      slotId: 'lunch',
    };
  }

  // 3. Fruits (Phal)
  if (
    item.category === 'Fruits (Phal)' ||
    /\b(apple|banana|papaya|guava|amrood|pomegranate|anar|orange|citrus|mosambi|watermelon|tarbooz|amla|mango|dates|khajoor|grapes|jamun|chikoo|pomegranate)\b/.test(
      haystack,
    )
  ) {
    if (/\b(watermelon|tarbooz|muskmelon|kharbooja|orange|mosambi|citrus|amla)\b/.test(haystack)) {
      return {
        bestTime: 'Best: Morning / Mid-Morning (10–11 AM)',
        avoidTime: 'Avoid: Late Night / Right After Heavy Dinner',
        reason:
          'High-water and citrus fruits hydrate cleanly during active daytime hours, whereas eating them very late at night can disturb sleep or feel acidic.',
        slotId: 'mid_morning',
      };
    }
    if (/\b(banana|kela|dates|khajoor)\b/.test(haystack)) {
      return {
        bestTime: 'Best: Morning / Pre-Workout',
        avoidTime: 'Avoid: Very Late Night After Heavy Meal',
        reason:
          'Natural quick-release carbs & potassium fuel morning activity or workouts; avoid stacking right after a heavy late dinner.',
        slotId: 'breakfast',
      };
    }
    return {
      bestTime: 'Best: Morning / Mid-Morning (10–11 AM)',
      avoidTime: 'Avoid: Late Night / Immediately After Meal',
      reason:
        'Whole fruits digest cleanly between morning and afternoon meals for steady energy and vitamin absorption without post-meal heaviness.',
      slotId: 'mid_morning',
    };
  }

  // 4. Vegetables & Raw Salads
  if (item.category === 'Vegetables (Sabzi)') {
    if (/\b(kheera|cucumber|gajar|carrot|beetroot|chukandar|mooli|radish|tomato|onion)\b/.test(haystack)) {
      return {
        bestTime: 'Best: Raw Before Lunch · Cooked Anytime',
        avoidTime: 'Avoid: Heavy Raw Salad Late Night',
        reason:
          'Raw crunchy salads support fullness and fiber best before or with lunch; heavy raw salad late at night may cause bloating for some people.',
        slotId: 'lunch',
      };
    }
    if (/\b(lauki|torai|tinda|parwal|palak|spinach|bhindi|methi|bathua|chaulai|gilki)\b/.test(haystack)) {
      return {
        bestTime: 'Best: Lunch & Early Warm Dinner',
        avoidTime: 'Avoid: Pairing Iron Greens With Tea/Coffee',
        reason:
          'Warm cooked light sabziyan are gentle for both lunch and early dinner; keep chai/coffee 45 min away from iron-rich greens like palak.',
        slotId: 'dinner',
      };
    }
    return {
      bestTime: 'Best: Lunch & Early Dinner (Cooked)',
      avoidTime: 'Avoid: Deep-Fried Late at Night',
      reason:
        'Lightly cooked seasonal Indian sabziyan deliver steady fiber and micronutrients at lunch and early dinner without weighing down sleep.',
      slotId: 'lunch',
    };
  }

  // 5. Dry Fruits & Seeds
  if (item.category === 'Dry Fruits & Seeds') {
    if (/\b(makhana|fox nut|peanut|moongfali|singdana|chana)\b/.test(haystack)) {
      return {
        bestTime: 'Best: Evening Snack (5–6 PM) / Mid-Morning',
        avoidTime: 'Avoid: Deep-Fried / Heavy Late Night',
        reason:
          'Roasted makhana and peanuts provide crunchy satiety and plant protein for evening tea-time without refined maida or excess oil.',
        slotId: 'evening_snack',
      };
    }
    return {
      bestTime: 'Best: Early Morning (Soaked) / Mid-Morning',
      avoidTime: 'Avoid: Large Portions Late at Night',
      reason:
        'Soaked almonds, walnuts, and seeds digest easily in the morning for sustained healthy fats and brain/skin nutrition.',
      slotId: 'early_morning',
    };
  }

  // 6. Heavy Pulses / Regional Dishes / Grains
  if (/\b(rajma|chole|chana|kabuli|dal bafla|baati|biryani|paratha|sarson|makki|bajra|poori|bhature|pav bhaji|vada pav)\b/.test(haystack)) {
    return {
      bestTime: 'Best: Lunch (1–2 PM) / Active Daytime',
      avoidTime: 'Avoid: Late Night Dinner',
      reason:
        'Hearty legumes, millets, and rich regional staples digest best at midday when metabolism and digestive enzymes are strongest.',
      slotId: 'lunch',
    };
  }

  if (/\b(moong|khichdi|dalia|idli|poha|oats|upma|roti|phulka|chapati|sattu)\b/.test(haystack)) {
    if (/\b(poha|idli|oats|upma|sattu)\b/.test(haystack)) {
      return {
        bestTime: 'Best: Breakfast (8–10 AM) / Mid-Day',
        avoidTime: 'Avoid: Very Late Night',
        reason:
          'Light, balanced Indian grain breakfasts fuel morning energy smoothly without heavy afternoon sluggishness.',
        slotId: 'breakfast',
      };
    }
    return {
      bestTime: 'Best: Lunch & Early Dinner (7:30–8:30 PM)',
      avoidTime: 'Avoid: Eating Within 2h of Sleep',
      reason:
        'Warm moong dal, khichdi, and phulka roti are gentle on evening digestion and help keep nighttime energy calm.',
      slotId: 'dinner',
    };
  }

  // 6b. Indian Masale & Spices + Dry Vegetables
  if (
    item.id.startsWith('spice_') ||
    /\b(masale|haldi|turmeric|jeera|cumin|garam masala|kali mirch|hing|ajwain|saunf|elaichi|dalchini|laung|lal mirch|amchur|kala namak|sendha namak)\b/.test(
      haystack,
    )
  ) {
    return {
      bestTime: 'Best: Daily Cooking Tadka (Lunch & Dinner)',
      avoidTime: 'Avoid: Excess Chilli / Salt Late at Night',
      reason:
        'Traditional Indian masale like haldi, jeera, hing & ajwain support digestion and antioxidants when tempered lightly in fresh home meals.',
      slotId: 'lunch',
    };
  }

  if (
    item.id.startsWith('veg_dry_') ||
    /\b(dry vegetables|kasuri methi|ker sangri|mangodi|vadi|badi)\b/.test(haystack)
  ) {
    return {
      bestTime: 'Best: Lunch & Warm Early Dinner (7:30 PM)',
      avoidTime: 'Avoid: Unsoaked / Heavy Fried Prep Late Night',
      reason:
        'Sun-dried Indian vegetables concentrate protein and fiber; soak or simmer in warm light curries for comfortable digestion.',
      slotId: 'lunch',
    };
  }

  // 7. Packaged / Snacks / High Sugar
  if (
    item.category === 'Packaged & Grocery' ||
    item.addedSugar >= 10 ||
    item.sodium >= 450
  ) {
    return {
      bestTime: 'Best: Occasional Daytime / Active Hours',
      avoidTime: 'Avoid: Empty Stomach / Late Night',
      reason:
        'High-sodium or packaged foods are best kept small during active daytime hours rather than empty stomach or before sleep.',
      slotId: 'evening_snack',
    };
  }

  // 8. Dal & Pulses general
  if (item.category === 'Dal & Pulses') {
    return {
      bestTime: 'Best: Lunch & Early Dinner',
      avoidTime: 'Avoid: Tea/Coffee Within 45m (Iron)',
      reason:
        'Pulses provide steady plant protein and iron; avoid drinking chai/coffee right after dal so tannins do not reduce iron absorption.',
      slotId: 'lunch',
    };
  }

  // Default balanced Indian food
  return {
    bestTime: 'Best: Daytime / Lunch & Early Dinner',
    avoidTime: 'Avoid: Very Late Night (After 9:30 PM)',
    reason:
      'Eating balanced whole Indian meals during daylight and early evening aligns with circadian digestion and restful sleep.',
    slotId: 'lunch',
  };
}

/**
 * Resolves Best Time / Avoid Time guidance for a Module 1 Food Scanner plate or LoggedMeal.
 */
export function resolveFoodTimingForScannedMeal(input: {
  mealTitle: string;
  dishNames?: string[];
  addedSugarG?: number;
  sodiumMg?: number;
  totalCalories?: number;
}): FoodTimingBadge {
  const combined = `${input.mealTitle} ${(input.dishNames ?? []).join(' ')}`.toLowerCase();

  if (/\b(chai|tea|coffee)\b/.test(combined)) {
    return {
      bestTime: 'Best: 45–60m Post-Breakfast / Early Eve',
      avoidTime: 'Avoid: Empty Stomach / Late Night',
      reason:
        'Keep tea or coffee away from an empty stomach (acidity) and 45 min apart from iron-rich meals like Palak, Dal, or Chana.',
      slotId: 'evening_snack',
    };
  }

  if (/\b(curd|dahi|chaas|buttermilk|lassi|raita)\b/.test(combined)) {
    return {
      bestTime: 'Best: Daytime / Lunch (1–2 PM)',
      avoidTime: 'Avoid: Cold Late at Night',
      reason:
        'Meals featuring curd or chaas digest most smoothly at lunch; avoid very cold curd right before bedtime.',
      slotId: 'lunch',
    };
  }

  if (/\b(apple|banana|papaya|guava|pomegranate|orange|watermelon|fruit|amla)\b/.test(combined)) {
    return {
      bestTime: 'Best: Morning / Mid-Morning (10–11 AM)',
      avoidTime: 'Avoid: Late Night / Right After Heavy Dinner',
      reason:
        'Fruit-rich plates digest cleanly in the morning, mid-morning, or pre-workout for steady energy without late-night heaviness.',
      slotId: 'mid_morning',
    };
  }

  if (/\b(salad|cucumber|kheera|carrot|gajar|beetroot|chukandar)\b/.test(combined) && !/\b(roti|dal|khichdi|rice|sabzi)\b/.test(combined)) {
    return {
      bestTime: 'Best: Before / With Lunch (1–2 PM)',
      avoidTime: 'Avoid: Heavy Raw Salad Late Night',
      reason:
        'Raw crunchy salads work best at lunch when digestive enzymes peak; large raw salads late at night can trigger bloating.',
      slotId: 'lunch',
    };
  }

  if (/\b(rajma|chole|biryani|paratha|dal bafla|baati|paneer|pakora|samosa|bhature|pizza|burger|fried)\b/.test(combined) || (input.totalCalories ?? 0) >= 650) {
    return {
      bestTime: 'Best: Lunch (1–2 PM) / Active Mid-Day',
      avoidTime: 'Avoid: Late Night Dinner (After 9 PM)',
      reason:
        'Hearty, calorie-dense, or legume-rich meals digest best during midday activity rather than close to bedtime.',
      slotId: 'lunch',
    };
  }

  if (/\b(palak|spinach|dal|chana|chole|rajma|saag)\b/.test(combined)) {
    return {
      bestTime: 'Best: Lunch & Early Dinner',
      avoidTime: 'Avoid: Tea/Coffee Within 45 Min',
      reason:
        'Iron-rich greens and dals absorb better with a squeeze of lemon (Vitamin C) and without tea/coffee tannins for 45–60 minutes.',
      slotId: 'lunch',
    };
  }

  if (/\b(poha|idli|upma|oats|dalia|chilla|omelette|egg)\b/.test(combined)) {
    return {
      bestTime: 'Best: Breakfast (8–10 AM) / Mid-Day',
      avoidTime: 'Avoid: Very Late Night',
      reason:
        'Balanced carb-protein breakfast plates match peak morning insulin sensitivity for steady daytime energy.',
      slotId: 'breakfast',
    };
  }

  if (/\b(khichdi|lauki|torai|moong|soup|roti|sabzi)\b/.test(combined)) {
    return {
      bestTime: 'Best: Lunch & Early Dinner (7:30–8:30 PM)',
      avoidTime: 'Avoid: Within 2 Hours of Sleep',
      reason:
        'Warm, lightly cooked Indian meals like moong khichdi or roti-sabzi digest gently at lunch and early dinner.',
      slotId: 'dinner',
    };
  }

  if ((input.addedSugarG ?? 0) >= 12 || (input.sodiumMg ?? 0) >= 900) {
    return {
      bestTime: 'Best: Small Portion During Daytime',
      avoidTime: 'Avoid: Empty Stomach / Late Night',
      reason:
        'Higher sugar or sodium foods can disrupt sleep and fluid balance if eaten late at night; pair with water and fiber during the day.',
      slotId: 'evening_snack',
    };
  }

  return {
    bestTime: 'Best: Lunch / Early Dinner (Daytime)',
    avoidTime: 'Avoid: Very Late Night (After 9:30 PM)',
    reason:
      'Finishing balanced meals during daytime and early evening aligns with circadian digestion and supports calm sleep.',
    slotId: 'lunch',
  };
}

/**
 * Deterministic ICMR-NIN & circadian fallback answer for live "Ask Food Timing" queries.
 */
export function buildLocalFoodTimingAnswer(rawQuestion: string): FoodTimingQaResult {
  const question = rawQuestion.trim() || 'Best time to eat everyday Indian foods?';
  const q = question.toLowerCase();

  if (/\b(curd|dahi|chaas|buttermilk)\b/.test(q) && /\b(banana|kela)\b/.test(q)) {
    return {
      question,
      bestTime: 'Best: Curd at Lunch · Banana in Morning / Pre-Workout',
      avoidTime: 'Avoid: Cold Curd or Heavy Banana Meal Late at Night',
      directAnswer:
        'Both curd and banana are best enjoyed during daytime hours: curd (dahi) digests most comfortably with lunch (1–2 PM), while banana is ideal in the morning, mid-morning, or pre-workout. If eaten late at night, very cold curd can feel heavy or trigger throat congestion in sensitive people, and stacking banana on top of a heavy dinner may feel sluggish.',
      scienceReason:
        'Digestive enzyme activity and insulin sensitivity are higher during the day; warmer daytime meals help probiotic dairy and natural fruit carbohydrates digest smoothly.',
      indianTips: [
        'Have room-temperature curd or spiced jeera chaas with lunch.',
        'Eat banana in the morning with soaked almonds or 30–45 min before walking/gym.',
        'If craving something calming at night, prefer 1 small cup of warm milk instead of cold curd.',
      ],
      individualNote: INDIVIDUAL_DIGESTION_NOTE,
      sources: [],
      isAiGenerated: false,
      grounded: false,
    };
  }

  if (/\b(curd|dahi|chaas|buttermilk)\b/.test(q)) {
    return {
      question,
      bestTime: 'Best: Daytime / Lunch (1–2 PM)',
      avoidTime: 'Avoid: Cold Curd Late at Night',
      directAnswer:
        'Fresh curd (dahi) and spiced chaas are generally best with lunch during daytime hours. Some people digest small room-temperature portions fine at early dinner, while cold curd very late at night can feel heavy or aggravate sinus/mucus sensitivity.',
      scienceReason:
        'Probiotic lactobacilli in dahi support gut flora best alongside midday fiber-rich meals when body metabolism is active.',
      indianTips: [
        'Add roasted jeera powder or a pinch of black pepper to daytime curd or chaas.',
        'Avoid eating fridge-cold curd right before sleep.',
      ],
      individualNote: INDIVIDUAL_DIGESTION_NOTE,
      sources: [],
      isAiGenerated: false,
      grounded: false,
    };
  }

  if (/\b(beetroot|chukandar|amla|gooseberry)\b/.test(q)) {
    return {
      question,
      bestTime: 'Best: Amla Morning/Mid-Morning · Beetroot Before/With Lunch',
      avoidTime: 'Avoid: Raw Beetroot Late Night / Amla on Sensitive Acidic Stomach',
      directAnswer:
        'Amla is great in the morning (diluted in water) or mid-morning for Vitamin C and iron support, while raw grated beetroot works best in a salad before or with lunch (or lightly steamed/cooked at early dinner).',
      scienceReason:
        'Beetroot nitrates support daytime blood flow and stamina, and Amla Vitamin C enhances plant iron absorption from daytime meals; raw fibrous beetroot late at night can cause bloating for some.',
      indianTips: [
        'Pair amla or lemon juice with iron-rich lunch dal or palak to boost absorption.',
        'Enjoy raw cucumber-carrot-beetroot kachumber before lunch; have cooked beetroot sabzi if eating in the evening.',
      ],
      individualNote: INDIVIDUAL_DIGESTION_NOTE,
      sources: [],
      isAiGenerated: false,
      grounded: false,
    };
  }

  if (/\b(chai|tea|coffee)\b/.test(q)) {
    return {
      question,
      bestTime: 'Best: 45–60 Min After Breakfast / Early Evening (4–5:30 PM)',
      avoidTime: 'Avoid: Empty Stomach, Within 45m of Iron Meals & Late Night',
      directAnswer:
        'Drink chai or coffee 45–60 minutes after breakfast or in the early evening (before 5:30–6 PM). Avoid having it first thing on an empty stomach (can trigger acidity) and keep a 45–60 minute gap around iron-rich meals like Palak, Dal, or Chana.',
      scienceReason:
        'ICMR-NIN highlights that tea and coffee tannins/polyphenols bind non-heme plant iron and reduce its absorption when taken with meals, while late-evening caffeine delays restorative sleep.',
      indianTips: [
        'Start the morning with warm water and 4–5 soaked almonds before your first cup of chai.',
        'Switch evening chai to ginger/elaichi chai with half or no sugar + roasted makhana or bhuna chana.',
      ],
      individualNote: INDIVIDUAL_DIGESTION_NOTE,
      sources: [],
      isAiGenerated: false,
      grounded: false,
    };
  }

  if (/\b(almond|badam|walnut|akhrot|dry fruit|paneer)\b/.test(q)) {
    return {
      question,
      bestTime: 'Best: Soaked Nuts Morning · Light Paneer Lunch / Early Dinner',
      avoidTime: 'Avoid: Heavy Fried Paneer Late at Night',
      directAnswer:
        'Soaked almonds and walnuts are best eaten in the early morning or with breakfast for clean digestion and steady energy. Fresh paneer works well at lunch or as a light grilled/bhurji early dinner, while heavy cream/fried paneer gravies late at night feel sluggish.',
      scienceReason:
        'Soaking nuts overnight softens phytic acid and skin tannins for easier morning nutrient uptake; casein protein in paneer digests slowly, making daytime or light early dinner ideal.',
      indianTips: [
        'Soak 4–6 almonds and 2 walnut halves overnight and peel almonds in the morning.',
        'Prefer lightly sautéed paneer bhurji or grilled paneer over deep-fried paneer dishes at dinner.',
      ],
      individualNote: INDIVIDUAL_DIGESTION_NOTE,
      sources: [],
      isAiGenerated: false,
      grounded: false,
    };
  }

  if (/\b(fruit|apple|banana|papaya|guava|watermelon|mango|citrus|orange)\b/.test(q)) {
    return {
      question,
      bestTime: 'Best: Morning / Mid-Morning (10–11 AM) / Pre-Workout',
      avoidTime: 'Avoid: Very Late Night / Immediately After Heavy Meals',
      directAnswer:
        'Whole fruits like apple, banana, papaya, guava, pomegranate, citrus, and watermelon are generally best eaten in the morning, mid-morning (10–11 AM), or 30–45 minutes before exercise.',
      scienceReason:
        'Daytime insulin sensitivity handles natural fruit sugars smoothly, and eating fruit between meals avoids post-dinner fullness or reflux.',
      indianTips: [
        'Eat whole fruit with fiber instead of strained sugary fruit juice.',
        'Avoid watermelon or citrus right before sleeping if you experience nighttime wake-ups or acidity.',
      ],
      individualNote: INDIVIDUAL_DIGESTION_NOTE,
      sources: [],
      isAiGenerated: false,
      grounded: false,
    };
  }

  return {
    question,
    bestTime: 'Best: Heavier & Raw Foods Daytime · Light Warm Food Early Dinner',
    avoidTime: 'Avoid: Heavy, Cold, Caffeinated, or Fried Foods After 9:30 PM',
    directAnswer:
      'Circadian nutrition and ICMR-NIN principles favor soaked nuts & balanced breakfast in the morning, whole fruits mid-morning (10–11 AM), raw salads + curd + hearty pulses at lunch (1–2 PM), roasted snacks at 5 PM, and light warm meals like Moong Dal Khichdi or Roti-Sabzi by 7:30–8:30 PM.',
    scienceReason:
      'Metabolism and digestive secretions peak during daylight hours and taper as nighttime melatonin rises, so eating lighter earlier supports comfortable digestion and better sleep.',
    indianTips: [
      'Keep a 2–3 hour gap between dinner and bedtime whenever practical.',
      'Separate chai/coffee by 45–60 minutes from iron-rich meals like Palak, Dal, and Chana.',
    ],
    individualNote: INDIVIDUAL_DIGESTION_NOTE,
    sources: [],
    isAiGenerated: false,
    grounded: false,
  };
}

/**
 * Sanitizes Gemini 2.5 Flash (+ Google Search) JSON answer into a strict FoodTimingQaResult.
 */
export function normalizeAiFoodTimingResponse(
  raw: unknown,
  question: string,
  fallback: FoodTimingQaResult,
  sources: Array<{ title: string; uri: string }> = [],
  grounded = false,
): FoodTimingQaResult {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const bestTime =
    typeof obj.bestTime === 'string' && obj.bestTime.trim().length >= 4
      ? obj.bestTime.trim().slice(0, 95)
      : fallback.bestTime;
  const avoidTime =
    typeof obj.avoidTime === 'string' && obj.avoidTime.trim().length >= 4
      ? obj.avoidTime.trim().slice(0, 95)
      : fallback.avoidTime;
  const directAnswer =
    typeof obj.directAnswer === 'string' && obj.directAnswer.trim().length >= 15
      ? obj.directAnswer.trim().slice(0, 480)
      : fallback.directAnswer;
  const scienceReason =
    typeof obj.scienceReason === 'string' && obj.scienceReason.trim().length >= 10
      ? obj.scienceReason.trim().slice(0, 320)
      : fallback.scienceReason;

  const rawTips = Array.isArray(obj.indianTips)
    ? obj.indianTips
        .filter((t): t is string => typeof t === 'string' && t.trim().length >= 6)
        .map((t) => t.trim().slice(0, 170))
        .slice(0, 3)
    : [];

  return {
    question: question.trim().slice(0, 180),
    bestTime: bestTime.startsWith('Best:') ? bestTime : `Best: ${bestTime}`,
    avoidTime: avoidTime.startsWith('Avoid:') ? avoidTime : `Avoid: ${avoidTime}`,
    directAnswer,
    scienceReason,
    indianTips: rawTips.length > 0 ? rawTips : fallback.indianTips,
    individualNote: INDIVIDUAL_DIGESTION_NOTE,
    sources: sources.slice(0, 4),
    isAiGenerated: true,
    grounded,
  };
}
