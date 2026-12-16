import type {
  BodyGoalTag,
  BodyHarmAlert,
  BodySystemSupportPill,
  CookingMethodOption,
  FoodEncyclopediaItem,
} from '../types/nutriscan';
import { BODY_NUTRITION_SYSTEMS } from './bodyNutritionSystem';
import type { AdjustedFoodNutrition } from './foodEncyclopediaEngine';
import type { CompleteMealAnalysis } from './icmrNutritionEngine';

export const BODY_GOAL_FILTER_OPTIONS: Array<'All' | BodyGoalTag> = [
  'All',
  'Skin',
  'Hair',
  'Liver',
  'Heart',
  'Bones',
  'Digestion',
  'Brain',
  'Muscle',
];

export const SCANNER_MEDICAL_SAFETY_NOTE =
  'For daily healthy eating only — consult a doctor for any medical condition.';

export interface VisionBodyImpactHints {
  bodySystemsSupported?: Array<{
    system: string;
    reason: string;
  }>;
  potentialHarmAlerts?: Array<{
    flag: BodyHarmAlert['flag'];
    headline: string;
    guidance: string;
  }>;
}

export interface ScannedMealBodyImpact {
  supportedSystems: BodySystemSupportPill[];
  harmAlerts: BodyHarmAlert[];
  safetyNote: string;
}

export interface FoodDetailBodyImpactProfile {
  supportedGoals: BodyGoalTag[];
  howItBenefits: string[];
  whatCouldHarmOrConsider: string[];
  watchOutAlert: BodyHarmAlert | null;
  safetyNote: string;
}

const SYSTEM_CODE_TO_GOAL_TAG: Record<string, BodyGoalTag> = {
  A: 'Skin',
  B: 'Hair',
  C: 'Liver',
  D: 'Heart',
  E: 'Bones',
  F: 'Digestion',
  G: 'Brain',
  H: 'Muscle',
};

const CURATED_FOOD_BODY_GOALS_MAP: Map<string, BodyGoalTag[]> = (() => {
  const map = new Map<string, BodyGoalTag[]>();
  for (const sys of BODY_NUTRITION_SYSTEMS) {
    const tag = SYSTEM_CODE_TO_GOAL_TAG[sys.code];
    if (!tag) continue;
    for (const foodId of sys.recommendedFoodIds) {
      const existing = map.get(foodId) ?? [];
      if (!existing.includes(tag)) {
        existing.push(tag);
        map.set(foodId, existing);
      }
    }
  }
  return map;
})();

function inferToneFromSystemName(name: string): BodySystemSupportPill['tone'] {
  const lower = name.toLowerCase();
  if (lower.includes('skin') || lower.includes('immunity')) return 'amber';
  if (lower.includes('muscle') || lower.includes('hair')) return 'rose';
  if (lower.includes('heart') || lower.includes('bone')) return 'blue';
  if (lower.includes('brain') || lower.includes('cognitive') || lower.includes('energy')) {
    return 'violet';
  }
  return 'emerald';
}

function inferGoalTagFromSystemName(name: string): BodyGoalTag | undefined {
  const lower = name.toLowerCase();
  if (lower.includes('skin')) return 'Skin';
  if (lower.includes('hair')) return 'Hair';
  if (lower.includes('liver')) return 'Liver';
  if (lower.includes('heart')) return 'Heart';
  if (lower.includes('bone')) return 'Bones';
  if (lower.includes('digest') || lower.includes('gut')) return 'Digestion';
  if (lower.includes('brain') || lower.includes('cognit')) return 'Brain';
  if (lower.includes('muscle') || lower.includes('recovery')) return 'Muscle';
  return undefined;
}

/**
 * Evaluates Module 1 scanned meals into:
 * 1) 2–4 Body Systems Supported pills with 1-line nutrient-backed reasons
 * 2) Soft Amber/Coral Potential Harm / Watch-Out alerts for Added Sugar, Sodium,
 *    Saturated / Deep-Fried Fat, or Low Fiber
 * 3) Mandatory non-medical safety note
 */
export function evaluateScannedMealBodyImpact(
  analysis: CompleteMealAnalysis,
  aiHints?: VisionBodyImpactHints | null,
): ScannedMealBodyImpact {
  const { totalCalories, totalProtein, totalFats, micronutrients, itemsComputed } = analysis;
  const hasDeepFried = itemsComputed.some((c) => c.item.cookingStyle === 'deep_fried');
  const gheeItemCount = itemsComputed.filter((c) => c.item.cookingStyle === 'with_ghee').length;
  const combinedText = itemsComputed
    .map((c) => `${c.item.name} ${c.item.category}`)
    .join(' ')
    .toLowerCase();

  const supported: BodySystemSupportPill[] = [];
  const seenKeys = new Set<string>();

  const pushSystem = (pill: BodySystemSupportPill) => {
    const key = pill.goalTag || pill.system.toLowerCase();
    if (seenKeys.has(key) || supported.length >= 4) return;
    seenKeys.add(key);
    supported.push(pill);
  };

  // Prefer AI Vision nutrient-backed hints first (sanitized & non-medical)
  if (aiHints?.bodySystemsSupported && Array.isArray(aiHints.bodySystemsSupported)) {
    for (const raw of aiHints.bodySystemsSupported.slice(0, 4)) {
      const sys = String(raw.system ?? '').trim();
      const reason = String(raw.reason ?? '').trim();
      if (!sys || !reason) continue;
      // Guardrail: never allow cure/detox/medicine claims
      if (/\b(cure|treat|heal|medicine|prescription|detox)\b/i.test(`${sys} ${reason}`)) {
        continue;
      }
      pushSystem({
        system: sys.slice(0, 36),
        goalTag: inferGoalTagFromSystemName(sys),
        reason: reason.slice(0, 140),
        tone: inferToneFromSystemName(sys),
      });
    }
  }

  // Deterministic ICMR-NIN nutrient-backed body system detection
  if (totalProtein >= 12) {
    pushSystem({
      system: 'Muscle Recovery',
      goalTag: 'Muscle',
      reason: `${totalProtein}g protein supplies amino acids that support normal muscle repair and satiety.`,
      tone: 'rose',
    });
  }

  if (
    micronutrients.fiber >= 4 ||
    combinedText.includes('curd') ||
    combinedText.includes('dahi') ||
    combinedText.includes('chaas') ||
    combinedText.includes('idli')
  ) {
    pushSystem({
      system: 'Digestive Health',
      goalTag: 'Digestion',
      reason:
        micronutrients.fiber >= 4
          ? `${micronutrients.fiber}g dietary fiber supports healthy bowel regularity and gut microbiome balance.`
          : 'Fermented dairy/grains provide gentle gut-friendly nourishment for daily digestion.',
      tone: 'emerald',
    });
  }

  if (micronutrients.calciumMg >= 120) {
    pushSystem({
      system: 'Bone Health',
      goalTag: 'Bones',
      reason: `${micronutrients.calciumMg}mg calcium supports normal bone mineral density and teeth strength.`,
      tone: 'blue',
    });
  }

  if (
    micronutrients.potassiumMg >= 400 &&
    micronutrients.sodiumMg < 850 &&
    !hasDeepFried
  ) {
    pushSystem({
      system: 'Heart Health',
      goalTag: 'Heart',
      reason: `${micronutrients.potassiumMg}mg potassium with balanced sodium supports normal cardiovascular function.`,
      tone: 'blue',
    });
  }

  if (
    combinedText.includes('amla') ||
    combinedText.includes('guava') ||
    combinedText.includes('orange') ||
    combinedText.includes('fruit') ||
    combinedText.includes('salad') ||
    combinedText.includes('tomato') ||
    combinedText.includes('almond') ||
    combinedText.includes('seed') ||
    combinedText.includes('sabzi') ||
    combinedText.includes('palak')
  ) {
    pushSystem({
      system: 'Skin & Immunity',
      goalTag: 'Skin',
      reason: 'Antioxidant-rich produce and healthy plant micronutrients support normal skin barrier and immunity.',
      tone: 'amber',
    });
  }

  if (
    micronutrients.ironMg >= 2.5 ||
    combinedText.includes('walnut') ||
    combinedText.includes('fish') ||
    combinedText.includes('egg') ||
    combinedText.includes('spinach') ||
    combinedText.includes('palak')
  ) {
    pushSystem({
      system: 'Brain & Energy',
      goalTag: 'Brain',
      reason: `${micronutrients.ironMg}mg iron and balanced nutrients support normal oxygen transport and mental focus.`,
      tone: 'violet',
    });
  }

  if (
    totalProtein >= 8 &&
    micronutrients.ironMg >= 2 &&
    !seenKeys.has('Hair')
  ) {
    pushSystem({
      system: 'Hair & Scalp',
      goalTag: 'Hair',
      reason: `${totalProtein}g protein paired with ${micronutrients.ironMg}mg iron nourishes normal hair keratin structure.`,
      tone: 'rose',
    });
  }

  if (
    micronutrients.fiber >= 5 &&
    micronutrients.addedSugarG <= 10 &&
    !hasDeepFried &&
    !seenKeys.has('Liver')
  ) {
    pushSystem({
      system: 'Liver Wellness',
      goalTag: 'Liver',
      reason: 'Balanced whole-food fiber with low added sugar supports everyday metabolic and liver balance.',
      tone: 'emerald',
    });
  }

  // Guarantee at least 2 useful educational pills even for simple low-macro foods
  if (supported.length < 2) {
    if (!seenKeys.has('Brain')) {
      pushSystem({
        system: 'Daily Energy & Focus',
        goalTag: 'Brain',
        reason: `${totalCalories} kcal of carbohydrates provide steady fuel for daily brain and body activity.`,
        tone: 'violet',
      });
    }
    if (supported.length < 2 && !seenKeys.has('Digestion')) {
      pushSystem({
        system: 'Digestive Health',
        goalTag: 'Digestion',
        reason: 'Pair with fiber-rich salad, dal, or plain water to round out daily digestive support.',
        tone: 'emerald',
      });
    }
  }

  // Automatic Potential Harm / Watch-Out Alert Detection
  const harmAlerts: BodyHarmAlert[] = [];
  const flaggedSet = new Set<BodyHarmAlert['flag']>();

  const isHighSodium = micronutrients.sodiumMg >= 800;
  const isHighSugar = micronutrients.addedSugarG >= 15;
  const isHighSatOrFriedFat =
    hasDeepFried || totalFats >= 24 || (gheeItemCount >= 2 && totalFats >= 18);
  const isLowFiber = totalCalories >= 220 && micronutrients.fiber < 3;

  // Combined high-impact alert when both High Sodium & Fried Oil occur together
  if (isHighSodium && isHighSatOrFriedFat) {
    flaggedSet.add('High Sodium');
    flaggedSet.add('Saturated / Deep-Fried Fat');
    harmAlerts.push({
      flag: 'Saturated / Deep-Fried Fat',
      severity: 'coral',
      headline: hasDeepFried ? 'High Sodium & Fried Oil' : 'High Sodium & Rich Fats',
      guidance: `Contains ${micronutrients.sodiumMg}mg sodium and ${totalFats}g fat — frequent intake may strain Heart & Liver health; balance with fiber-rich salad and water.`,
    });
  } else {
    if (isHighSodium) {
      flaggedSet.add('High Sodium');
      harmAlerts.push({
        flag: 'High Sodium',
        severity: micronutrients.sodiumMg >= 1200 ? 'coral' : 'amber',
        headline: `High Sodium (${micronutrients.sodiumMg}mg)`,
        guidance:
          'Elevated salt intake can strain normal blood pressure and Heart health — skip extra pickles/papad and hydrate well.',
      });
    }
    if (isHighSatOrFriedFat) {
      flaggedSet.add('Saturated / Deep-Fried Fat');
      harmAlerts.push({
        flag: 'Saturated / Deep-Fried Fat',
        severity: hasDeepFried ? 'coral' : 'amber',
        headline: hasDeepFried
          ? `Deep-Fried Oil (${totalFats}g Fat)`
          : `Higher Saturated / Cooking Fat (${totalFats}g)`,
        guidance:
          'Frequent deep-fried or heavy-fat meals may strain Heart & Liver balance — prefer tawa-roasted prep and pair with fresh vegetables.',
      });
    }
  }

  if (isHighSugar) {
    flaggedSet.add('Added Sugar');
    harmAlerts.push({
      flag: 'Added Sugar',
      severity: micronutrients.addedSugarG >= 22 ? 'coral' : 'amber',
      headline: `High Sugar (${micronutrients.addedSugarG}g)`,
      guidance:
        'Frequent high-sugar foods can spike blood glucose and affect Skin & Liver balance — keep portions mindful and pair with protein or fiber.',
    });
  }

  if (isLowFiber) {
    flaggedSet.add('Low Fiber');
    harmAlerts.push({
      flag: 'Low Fiber',
      severity: 'amber',
      headline: `Low Dietary Fiber (${micronutrients.fiber}g)`,
      guidance:
        'Low fiber slows Digestive & Heart support — add a bowl of cucumber-tomato salad, dal, or whole fruit alongside this meal.',
    });
  }

  // Merge any additional safe AI-detected watch-out alerts not already covered
  if (aiHints?.potentialHarmAlerts && Array.isArray(aiHints.potentialHarmAlerts)) {
    for (const raw of aiHints.potentialHarmAlerts.slice(0, 3)) {
      if (!raw || !raw.flag || flaggedSet.has(raw.flag)) continue;
      const headline = String(raw.headline ?? '').trim();
      const guidance = String(raw.guidance ?? '').trim();
      if (!headline || !guidance) continue;
      if (/\b(cure|treat|medicine|prescription)\b/i.test(`${headline} ${guidance}`)) continue;
      flaggedSet.add(raw.flag);
      harmAlerts.push({
        flag: raw.flag,
        severity: raw.flag === 'Low Fiber' ? 'amber' : 'coral',
        headline: headline.slice(0, 64),
        guidance: guidance.slice(0, 190),
      });
    }
  }

  return {
    supportedSystems: supported.slice(0, 4),
    harmAlerts: harmAlerts.slice(0, 4),
    safetyNote: SCANNER_MEDICAL_SAFETY_NOTE,
  };
}

/**
 * Returns the canonical Body Goal tags ('Skin', 'Hair', 'Liver', 'Heart',
 * 'Bones', 'Digestion', 'Brain', 'Muscle') supported by any Food Encyclopedia item
 * (both curated dataset and live-fetched AI foods).
 */
export function getFoodBodyGoals(item: FoodEncyclopediaItem): BodyGoalTag[] {
  const tags: BodyGoalTag[] = [];
  const add = (tag: BodyGoalTag) => {
    if (!tags.includes(tag)) tags.push(tag);
  };

  // 1. Explicit curated mapping from Module 3 Part 1 (A–H Body Nutrition System)
  const curated = CURATED_FOOD_BODY_GOALS_MAP.get(item.id);
  if (curated) {
    for (const t of curated) add(t);
  }

  const text = `${item.foodName} ${item.regionalName} ${item.category} ${item.foodBenefits.join(' ')}`.toLowerCase();
  const isUnhealthyPackaged =
    item.addedSugar >= 18 || item.sodium >= 750 || item.defaultCookingMethod === 'Fried';

  // 2. Nutrient-backed inference so ALL 65+ foods and live AI foods get accurate Body Goal tags
  if (
    item.vitamins.includes('C') ||
    item.vitamins.includes('E') ||
    text.includes('skin') ||
    text.includes('collagen') ||
    text.includes('antioxidant') ||
    text.includes('hydration')
  ) {
    if (!isUnhealthyPackaged) add('Skin');
  }

  if (
    (item.protein >= 10 && item.iron >= 2.0) ||
    text.includes('hair') ||
    text.includes('biotin') ||
    text.includes('keratin') ||
    text.includes('omega-3')
  ) {
    if (!isUnhealthyPackaged) add('Hair');
  }

  if (
    !isUnhealthyPackaged &&
    ((item.fiber >= 4 && item.addedSugar <= 4 && item.saturatedFat <= 2.5) ||
      text.includes('liver') ||
      text.includes('gourd') ||
      text.includes('lauki') ||
      text.includes('turmeric') ||
      text.includes('garlic'))
  ) {
    add('Liver');
  }

  if (
    !isUnhealthyPackaged &&
    ((item.potassium >= 320 && item.sodium <= 250 && item.saturatedFat <= 3.5) ||
      (item.fiber >= 5 && item.sodium <= 300) ||
      text.includes('heart') ||
      text.includes('cholesterol') ||
      text.includes('omega-3') ||
      text.includes('mustard oil'))
  ) {
    add('Heart');
  }

  if (
    item.calcium >= 85 ||
    item.vitamins.includes('D') ||
    item.vitamins.includes('K') ||
    text.includes('bone') ||
    text.includes('calcium') ||
    text.includes('ragi') ||
    text.includes('sesame')
  ) {
    if (item.addedSugar < 25) add('Bones');
  }

  if (
    item.fiber >= 3.2 ||
    text.includes('digest') ||
    text.includes('probiotic') ||
    text.includes('ferment') ||
    text.includes('gut') ||
    text.includes('curd') ||
    text.includes('buttermilk') ||
    text.includes('chaas') ||
    text.includes('idli') ||
    text.includes('dhokla')
  ) {
    if (!isUnhealthyPackaged) add('Digestion');
  }

  if (
    text.includes('omega-3') ||
    text.includes('walnut') ||
    text.includes('almond') ||
    text.includes('brain') ||
    text.includes('folate') ||
    text.includes('cognit') ||
    text.includes('fish') ||
    (item.iron >= 3.2 && item.vitamins.includes('B')) ||
    (item.magnesium >= 90 && !isUnhealthyPackaged)
  ) {
    add('Brain');
  }

  if (
    item.protein >= 11 ||
    text.includes('muscle') ||
    text.includes('recovery') ||
    text.includes('paneer') ||
    text.includes('soya') ||
    text.includes('sprout') ||
    text.includes('dal') ||
    text.includes('egg') ||
    text.includes('chicken') ||
    text.includes('fish')
  ) {
    if (!isUnhealthyPackaged) add('Muscle');
  }

  // Fallback for light/energy items so every food has at least 1 honest tag unless ultra-processed
  if (tags.length === 0) {
    if (item.protein >= 6) add('Muscle');
    else if (item.fiber >= 2) add('Digestion');
    else if (item.calcium >= 40) add('Bones');
    else add('Brain');
  }

  return tags;
}

export function doesFoodMatchBodyGoal(
  item: FoodEncyclopediaItem,
  goal: 'All' | BodyGoalTag | undefined,
): boolean {
  if (!goal || goal === 'All') return true;
  return getFoodBodyGoals(item).includes(goal);
}

/**
 * Builds the complete Body Impact profile for the Food Intelligence Detail Sheet,
 * dynamically adapting considerations & watch-out alerts when the user switches
 * preparation methods (e.g., Raw vs Cooked vs With Ghee vs Fried) or serving sizes.
 */
export function buildFoodDetailBodyImpact(
  item: FoodEncyclopediaItem,
  adjusted: AdjustedFoodNutrition,
  cookingMethod: CookingMethodOption,
): FoodDetailBodyImpactProfile {
  const supportedGoals = getFoodBodyGoals(item).slice(0, 4);

  const howItBenefits: string[] = [...item.foodBenefits];
  if (item.vitamins.length > 0 && howItBenefits.length < 4) {
    howItBenefits.push(
      `Supplies Vitamins ${item.vitamins.join(', ')} alongside key minerals (${adjusted.iron}mg Iron, ${adjusted.calcium}mg Calcium, ${adjusted.potassium}mg Potassium per serving).`,
    );
  }

  const whatCouldHarmOrConsider: string[] = [...item.considerations];

  // Dynamic cooking-method & nutrient caution notes (strictly educational, no medical claims)
  if (cookingMethod === 'Fried') {
    whatCouldHarmOrConsider.unshift(
      `Deep-fried prep adds significant cooking oil (${adjusted.totalFat}g fat, ${adjusted.calories} kcal per serving) — enjoy occasionally and prefer Raw, Boiled, or lightly Cooked styles for everyday Heart & Liver balance.`,
    );
  } else if (cookingMethod === 'With Ghee') {
    whatCouldHarmOrConsider.unshift(
      `Finished with ghee (${adjusted.saturatedFat}g saturated fat per serving) — keep to ~1 tsp per meal to stay within daily saturated-fat limits.`,
    );
  }

  if (adjusted.sodium >= 450 && !whatCouldHarmOrConsider.some((n) => /sodium|salt/i.test(n))) {
    whatCouldHarmOrConsider.push(
      `Contains ${adjusted.sodium}mg sodium in this serving — watch total daily salt from pickles, papad, and packaged snacks.`,
    );
  }

  if (adjusted.addedSugar >= 10 && !whatCouldHarmOrConsider.some((n) => /sugar/i.test(n))) {
    whatCouldHarmOrConsider.push(
      `Contains ${adjusted.addedSugar}g added sugar in this serving — enjoy in moderate portions and avoid pairing with sugary drinks.`,
    );
  }

  const realAllergens = item.allergens.filter((a) => a.toLowerCase() !== 'none');
  if (realAllergens.length > 0 && !whatCouldHarmOrConsider.some((n) => /allergen/i.test(n))) {
    whatCouldHarmOrConsider.push(
      `Allergen notice: Contains ${realAllergens.join(', ')} — verify labels if you have known food sensitivities.`,
    );
  }

  // Soft Amber/Coral Watch-Out Alert when warranted by nutrient values or Fried mode
  let watchOutAlert: BodyHarmAlert | null = null;
  if (cookingMethod === 'Fried' && adjusted.sodium >= 450) {
    watchOutAlert = {
      flag: 'Saturated / Deep-Fried Fat',
      severity: 'coral',
      headline: 'Fried Oil & Elevated Sodium',
      guidance:
        'Deep-frying increases oil fat and sodium — frequent intake may strain Heart & Liver wellness. Switch to Boiled or lightly Cooked for daily meals.',
    };
  } else if (cookingMethod === 'Fried') {
    watchOutAlert = {
      flag: 'Saturated / Deep-Fried Fat',
      severity: 'coral',
      headline: `Deep-Fried Preparation (${adjusted.totalFat}g Fat)`,
      guidance:
        'Deep-frying sharply raises calories and oil fat compared to Raw or Boiled prep — enjoy in small portions paired with fiber-rich salad.',
    };
  } else if (adjusted.addedSugar >= 12) {
    watchOutAlert = {
      flag: 'Added Sugar',
      severity: 'coral',
      headline: `High Added Sugar (${adjusted.addedSugar}g)`,
      guidance:
        'Keep portions mindful — frequent added sugar can affect daily Skin, Liver, and energy balance.',
    };
  } else if (adjusted.sodium >= 600) {
    watchOutAlert = {
      flag: 'High Sodium',
      severity: 'amber',
      headline: `High Sodium (${adjusted.sodium}mg)`,
      guidance:
        'Higher salt content in this serving — balance the rest of your day with potassium-rich fruits, vegetables, and plain water.',
    };
  } else if (adjusted.saturatedFat >= 8) {
    watchOutAlert = {
      flag: 'Saturated / Deep-Fried Fat',
      severity: 'amber',
      headline: `Higher Saturated Fat (${adjusted.saturatedFat}g)`,
      guidance:
        'Keep serving size moderate and balance with high-fiber whole grains and vegetables for Heart wellness.',
    };
  }

  return {
    supportedGoals,
    howItBenefits,
    whatCouldHarmOrConsider,
    watchOutAlert,
    safetyNote: SCANNER_MEDICAL_SAFETY_NOTE,
  };
}
