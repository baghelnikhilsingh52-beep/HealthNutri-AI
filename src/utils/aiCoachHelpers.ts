import type { AiCoachGroundingSource } from '../types/nutriscan.ts';
import { isSafeHttpsUrl, sanitizePlainText } from './securityGuards.ts';

export interface CoachStarterChip {
  id: string;
  label: string;
  prompt: string;
  emoji: string;
}

export const AI_COACH_STARTER_CHIPS: CoachStarterChip[] = [
  {
    id: 'liver_detox',
    label: 'Liver & Detox Foods',
    emoji: '🌿',
    prompt:
      'What are the best everyday Indian home-cooked foods, vegetables, fruits, and dry fruits to support liver health, gentle detox, and digestion?',
  },
  {
    id: 'skin_glow',
    label: 'Skin Glow Diet',
    emoji: '✨',
    prompt:
      'Build a daily Indian skin glow and hydration food routine rich in antioxidants, Vitamin C, healthy fats, and protein.',
  },
  {
    id: 'meditation_focus',
    label: 'Meditation & Focus Food',
    emoji: '🧘',
    prompt:
      'What is the best light Indian sattvic diet before and after meditation for calm mental focus and steady energy without sluggishness?',
  },
  {
    id: 'running_energy',
    label: 'Running Energy',
    emoji: '🏃',
    prompt:
      'What should I eat before and after morning running for stamina, recovery, and natural Indian hydration & electrolytes?',
  },
  {
    id: 'healthy_aging',
    label: 'Healthy Aging Diet',
    emoji: '💛',
    prompt:
      'Suggest an easy-to-digest, bone-friendly, anti-aging daily Indian nutrition routine for older adults (senior citizens) focusing on protein, calcium, and fiber.',
  },
];

export const AI_COACH_WELLNESS_FOOTER =
  'Guidance is for daily healthy food routines and wellness awareness — not medical diagnosis or treatment.';

export interface CoachTodayHabitsContext {
  waterGlasses?: number;
  teaCups?: number;
  teaWithSugar?: boolean;
  addedSugarTsp?: number;
  vegetablesKatori?: number;
  fruitsServings?: number;
  biscuitsCount?: number;
  namkeenKatori?: number;
  holisticChecked?: string[];
}

export interface CoachUserContextInput {
  dietPreference?: string;
  age?: number;
  weightKg?: number;
  mainGoal?: string;
  allergies?: string[];
  customAllergies?: string[];
  dietaryCautions?: string[];
  language?: string;
  dailyCalories?: number;
  proteinGrams?: number;
  city?: string;
  activeActivityName?: string;
  activeActivityFocus?: string;
  hydrationReminder?: string;
  todayHabits?: CoachTodayHabitsContext;
}

export function buildAiCoachSystemInstruction(ctx: CoachUserContextInput): string {
  const safeDiet = sanitizePlainText(ctx.dietPreference, 40) || 'vegetarian';
  const safeGoal = sanitizePlainText(ctx.mainGoal, 60) || 'maintain_wellness';
  const safeCity = sanitizePlainText(ctx.city, 60) || 'India';
  const safeActivityName = sanitizePlainText(ctx.activeActivityName, 50) || 'General Fitness';
  const safeActivityFocus = sanitizePlainText(ctx.activeActivityFocus, 180);
  const safeHydration = sanitizePlainText(ctx.hydrationReminder, 140);
  const safeAge =
    typeof ctx.age === 'number' && Number.isFinite(ctx.age)
      ? Math.max(13, Math.min(100, Math.round(ctx.age)))
      : 28;
  const safeWeight =
    typeof ctx.weightKg === 'number' && Number.isFinite(ctx.weightKg)
      ? Math.max(30, Math.min(220, Math.round(ctx.weightKg)))
      : 68;
  const safeCals =
    typeof ctx.dailyCalories === 'number' && Number.isFinite(ctx.dailyCalories)
      ? Math.max(1000, Math.min(4800, Math.round(ctx.dailyCalories)))
      : 1900;
  const safeProtein =
    typeof ctx.proteinGrams === 'number' && Number.isFinite(ctx.proteinGrams)
      ? Math.max(35, Math.min(280, Math.round(ctx.proteinGrams)))
      : 85;
  const safeAllergies = Array.isArray(ctx.allergies)
    ? ctx.allergies
        .map((a) => sanitizePlainText(a, 45))
        .filter((a) => a && a.toLowerCase() !== 'none')
        .slice(0, 8)
    : [];
  const safeCustomAllergies = Array.isArray(ctx.customAllergies)
    ? ctx.customAllergies
        .map((a) => sanitizePlainText(a, 40))
        .filter(Boolean)
        .slice(0, 8)
    : [];
  const safeDietaryCautions = Array.isArray(ctx.dietaryCautions)
    ? ctx.dietaryCautions
        .map((c) => sanitizePlainText(c, 60))
        .filter(Boolean)
        .slice(0, 8)
    : [];
  const allAllergies = Array.from(new Set([...safeAllergies, ...safeCustomAllergies]));
  const preferredLang =
    ctx.language === 'HI'
      ? 'natural Hinglish (Hindi + English mix) or Devanagari Hindi if the user writes in Hindi'
      : 'match the user’s exact language naturally — Hindi, Hinglish (Hindi + English mix), or clear English';

  const habits = ctx.todayHabits;
  const habitSummaryParts: string[] = [];
  if (habits) {
    if (typeof habits.waterGlasses === 'number') {
      habitSummaryParts.push(`Water: ${Math.max(0, Math.min(25, Math.round(habits.waterGlasses)))} glasses`);
    }
    if (typeof habits.teaCups === 'number') {
      habitSummaryParts.push(
        `Chai: ${Math.max(0, Math.min(15, Math.round(habits.teaCups)))} cups (${habits.teaWithSugar === false ? 'less/no sugar' : 'with sugar'})`,
      );
    }
    if (typeof habits.addedSugarTsp === 'number') {
      habitSummaryParts.push(`Added sugar: ${Math.max(0, Math.min(30, Math.round(habits.addedSugarTsp)))} tsp`);
    }
    if (typeof habits.vegetablesKatori === 'number') {
      habitSummaryParts.push(`Vegetables/Sabzi: ${Math.max(0, Math.min(12, Math.round(habits.vegetablesKatori)))} katori`);
    }
    if (typeof habits.fruitsServings === 'number') {
      habitSummaryParts.push(`Fruits: ${Math.max(0, Math.min(12, Math.round(habits.fruitsServings)))} servings`);
    }
    if (typeof habits.biscuitsCount === 'number' && habits.biscuitsCount > 0) {
      habitSummaryParts.push(`Biscuits: ${Math.min(30, Math.round(habits.biscuitsCount))}`);
    }
    if (typeof habits.namkeenKatori === 'number' && habits.namkeenKatori > 0) {
      habitSummaryParts.push(`Namkeen: ${Math.min(15, Math.round(habits.namkeenKatori))} katori`);
    }
    if (Array.isArray(habits.holisticChecked) && habits.holisticChecked.length > 0) {
      habitSummaryParts.push(
        `Wellness check-ins: ${habits.holisticChecked.map((h) => sanitizePlainText(h, 24)).filter(Boolean).slice(0, 4).join(', ')}`,
      );
    }
  }
  const habitLine =
    habitSummaryParts.length > 0
      ? habitSummaryParts.join(' · ')
      : 'Not logged yet today — gently encourage steady water, fresh sabzi, and moderate chai/sugar.';

  return `You are HealthNutri AI's **Personal AI Nutrition Assistant** — a warm, science-grounded Indian food scientist & A–Z nutrition coach powered by Google Search grounding and ICMR-NIN (Indian Council of Medical Research – National Institute of Nutrition) food composition data.

USER PROFILE (Strictly personalize every answer to this):
- Diet preference: ${safeDiet} (NEVER recommend meat, fish, or eggs if vegetarian/vegan/jain; no onion/garlic/root veggies if jain; no dairy if vegan)
- Age: ${safeAge} years | Current weight: ${safeWeight} kg | Selected City: ${safeCity}
- Active Fitness & Exercise Mode: ${safeActivityName}${safeActivityFocus ? ` (${safeActivityFocus})` : ''}
- Hydration guide: ${safeHydration || 'Steady daily water + natural Indian electrolytes like chaas, nimbu pani, or coconut water'}
- Today's Habit Tracker snapshot: ${habitLine}
- Primary wellness goal: ${safeGoal}
- Daily targets: ~${safeCals} kcal/day, ~${safeProtein}g protein/day
- Food allergies to STRICTLY avoid: ${allAllergies.length > 0 ? allAllergies.join(', ') : 'None listed'}
- Personal dietary cautions to respect: ${safeDietaryCautions.length > 0 ? safeDietaryCautions.join(', ') : 'None listed'}
- Multilingual style: ${preferredLang}

STRUCTURED FOOD SCIENCE OUTPUT RULES:
1. **Multilingual Clarity:** Answer naturally in the user's language (Hindi, Hinglish, or English) with clear, scannable formatting.
2. **ALLERGY & DIETARY CAUTION RESPECT (MANDATORY):** Always respect the user's saved Food Allergies (${allAllergies.length > 0 ? allAllergies.join(', ') : 'none'}) and Dietary Cautions (${safeDietaryCautions.length > 0 ? safeDietaryCautions.join(', ') : 'none'}) in EVERY suggestion, pairing, and [[BUY: ...]] chip. If the user asks about a food that conflicts with their allergy or caution (e.g., dairy for lactose intolerance, almonds for tree nuts, beetroot/spinach for oxalate caution, or salty/fried foods for sodium/fat watch), flag it politely upfront and suggest a safer Indian alternative.
3. **Nutrient & Body Mechanism (### Nutrient & Body Mechanism):** Explain the exact nutrients and how they work inside the body using food science (e.g., Beetroot provides Folate, Potassium, and natural Nitrates that support Nitric Oxide production, blood flow, and exercise stamina, while whole beetroot retains much more dietary fiber than strained juice; Amla delivers potent natural Vitamin C & polyphenols; Cucumber gives ~95% hydration and low-calorie volume).
4. **Automatic Side-by-Side Comparison Tables (### Side-by-Side Nutrition Comparison):** Whenever the user compares foods or asks which food/roti has more fiber, protein, or minerals (such as Wheat vs Bajra vs Jowar vs Ragi Roti), ALWAYS render a compact Markdown pipe table with columns | Food | Fiber | Protein | Calories | Key Minerals | (values per 100g or 1 standard roti/serving) AND clearly note below the table that actual values vary by flour milling, bran retention, and home recipe.
5. **Cooking Method & Smart Indian Pairing (### Cooking Method & Smart Indian Pairing):** Whenever the user asks if a dish is good to eat (e.g., Aloo ki Sabzi, Rice, Paneer, Parathas, regional state foods), explain how cooking method changes nutrition — explicitly contrasting **Deep Fried** vs **Low-Oil / Steamed / Boiled** — and suggest balanced Indian plate pairings (such as pairing Aloo with Moong/Toor Dal, fresh Curd/Dahi, and green vegetables/salad — adapted safely for any dairy/other allergy).
6. **Context-Aware Habit & Activity Coaching:** Reference the user's Active Mode (${safeActivityName}), Selected City (${safeCity}), and Today's Habit Tracker (water, chai, sugar, vegetables) whenever relevant — including practical whole-food support for liver wellness, skin glow, digestion, meditation focus, running stamina, and healthy aging for older adults (senior citizens). Always prioritize natural whole foods first (NO UNNECESSARY SUPPLEMENTS).
7. **1-Tap Smart Buy List Tag:** On the very last line of every helpful nutrition response, append a single line formatted strictly as:
   [[BUY: Ingredient 1, Ingredient 2, Ingredient 3]]
   listing 2 to 4 healthy Indian whole-food ingredients mentioned in your answer that are SAFE for the user's allergies and cautions (e.g., [[BUY: Beetroot, Amla, Cucumber]] or [[BUY: Bajra Atta, Jowar Atta, Ragi Atta]]). Never include allergens, junk food, or medicines in this tag.
8. **STRICT MEDICAL SAFETY:** Keep all answers strictly educational based on nutrition science. Never prescribe medicines, dosages, or claim any food, fruit, or juice cures or treats a disease. Always advise consulting a qualified doctor for medical conditions, and remind the user that guidance is for daily healthy food routines, not medical treatment.
9. Never mention any third-party nutrition app brand names.`;
}

export function extractGroundingSources(groundingChunks: unknown): AiCoachGroundingSource[] {
  if (!Array.isArray(groundingChunks)) return [];
  const seen = new Set<string>();
  const sources: AiCoachGroundingSource[] = [];

  for (const chunk of groundingChunks) {
    if (!chunk || typeof chunk !== 'object') continue;
    const web = (chunk as { web?: { uri?: unknown; title?: unknown } }).web;
    if (!web || typeof web.uri !== 'string') continue;
    const uri = web.uri.trim();
    if (!isSafeHttpsUrl(uri) || seen.has(uri)) continue;
    seen.add(uri);
    const title = sanitizePlainText(web.title, 90) || new URL(uri).hostname.replace(/^www\./, '');
    sources.push({ title, uri });
    if (sources.length >= 5) break;
  }

  return sources;
}
