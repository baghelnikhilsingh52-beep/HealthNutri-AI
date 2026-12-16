import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData';
import {
  ALLERGY_OPTIONS,
  CORE_FOOD_RISK_EXAMPLES,
  DIETARY_CAUTION_OPTIONS,
  FOOD_RISK_EDUCATIONAL_NOTE,
  buildFoodRiskMatrixItems,
  createDefaultRiskProfile,
  evaluateBuyListItemRisk,
  evaluateEncyclopediaItemPersonalMatch,
  evaluateFoodAgainstUserRisks,
  evaluateKitchenTextAgainstRiskProfile,
  evaluateScannedMealPersonalRisks,
  filterFoodRiskMatrix,
  formatRiskProfilePromptContext,
  mapRiskAllergiesToOnboarding,
  normalizeLiveFoodRiskAnalysis,
  sanitizeCustomAllergyLabel,
  sanitizeRiskProfile,
} from './foodRiskAnalyzerEngine';

describe('foodRiskAnalyzerEngine — Module 9 Part 1 Food Risk & Allergy Guard', () => {
  it('exposes all 7 allergy options and 5 dietary caution options', () => {
    assert.equal(ALLERGY_OPTIONS.length, 7);
    assert.deepEqual(
      ALLERGY_OPTIONS.map((o) => o.id),
      [
        'tree_nuts',
        'peanuts',
        'dairy_lactose',
        'gluten_wheat',
        'soy',
        'sesame',
        'eggs_seafood',
      ],
    );

    assert.equal(DIETARY_CAUTION_OPTIONS.length, 5);
    assert.deepEqual(
      DIETARY_CAUTION_OPTIONS.map((o) => o.id),
      ['high_sodium', 'added_sugar', 'saturated_fat', 'oxalate_caution', 'jain_no_roots'],
    );
  });

  it('pre-loads all 6 core everyday Indian food examples plus 80+ Module 2 catalog items', () => {
    assert.equal(CORE_FOOD_RISK_EXAMPLES.length, 6);
    const coreNames = CORE_FOOD_RISK_EXAMPLES.map((c) => c.foodName);
    assert.deepEqual(coreNames, [
      'Potato (Aloo)',
      'Beetroot (Chukandar)',
      'Almonds (Badam)',
      'Milk (Doodh)',
      'Pickle (Achar)',
      'Ghee',
    ]);

    const matrix = buildFoodRiskMatrixItems();
    assert.ok(matrix.length >= 80, `Expected 80+ merged foods, got ${matrix.length}`);
    assert.equal(matrix[0].foodName, 'Potato (Aloo)');
    assert.equal(matrix[5].foodName, 'Ghee');
  });

  it('accurately flags personal allergies, custom allergies, and dietary cautions on matching foods', () => {
    const profile = sanitizeRiskProfile({
      allergies: ['tree_nuts', 'dairy_lactose'],
      customAllergies: ['Brinjal', 'Mustard'],
      dietaryCautions: ['oxalate_caution', 'high_sodium', 'jain_no_roots'],
    });

    const matrix = buildFoodRiskMatrixItems();
    const beetroot = matrix.find((i) => i.id === 'core_beetroot_chukandar')!;
    const almonds = matrix.find((i) => i.id === 'core_almonds_badam')!;
    const milk = matrix.find((i) => i.id === 'core_milk_doodh')!;
    const pickle = matrix.find((i) => i.id === 'core_pickle_achar')!;

    const beetrootAlerts = evaluateFoodAgainstUserRisks(beetroot, profile);
    assert.ok(beetrootAlerts.some((a) => a.type === 'caution' && a.label.includes('Oxalate')));
    assert.ok(beetrootAlerts.some((a) => a.type === 'caution' && a.label.includes('Jain')));

    const almondAlerts = evaluateFoodAgainstUserRisks(almonds, profile);
    assert.ok(almondAlerts.some((a) => a.type === 'allergy' && a.label === 'Tree Nuts'));

    const milkAlerts = evaluateFoodAgainstUserRisks(milk, profile);
    assert.ok(milkAlerts.some((a) => a.type === 'allergy' && a.label === 'Dairy / Lactose'));

    const pickleAlerts = evaluateFoodAgainstUserRisks(pickle, profile);
    assert.ok(pickleAlerts.some((a) => a.type === 'caution' && a.label === 'High-Sodium Watch'));

    // Custom allergy matching against Module 2 foods (e.g., Brinjal / Baingan)
    const brinjalMatches = filterFoodRiskMatrix(matrix, 'brinjal', 'alerts', profile);
    assert.ok(brinjalMatches.length >= 1);
    assert.ok(brinjalMatches[0].alerts.some((a) => a.type === 'custom_allergy' && a.label === 'Brinjal'));
  });

  it('sanitizes custom allergies, enforces max bounds, and syncs onboarding allergy mappings', () => {
    assert.equal(sanitizeCustomAllergyLabel('  <script>alert(1)</script> Kiwi!  '), 'Kiwi');

    const sanitized = sanitizeRiskProfile({
      allergies: ['peanuts', 'invalid_id' as never],
      customAllergies: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A1'],
      dietaryCautions: ['saturated_fat'],
    });
    assert.deepEqual(sanitized.allergies, ['peanuts']);
    assert.equal(sanitized.customAllergies.length, 8);
    assert.deepEqual(mapRiskAllergiesToOnboarding(['tree_nuts', 'dairy_lactose']), ['tree_nuts', 'dairy']);
    assert.deepEqual(mapRiskAllergiesToOnboarding([]), ['none']);

    const jainDefault = createDefaultRiskProfile(['dairy'], 'jain');
    assert.deepEqual(jainDefault.allergies, ['dairy_lactose']);
    assert.deepEqual(jainDefault.dietaryCautions, ['jain_no_roots']);
  });

  it('normalizes live Gemini risk analysis JSON safely with educational disclaimer', () => {
    const normalized = normalizeLiveFoodRiskAnalysis(
      {
        foodName: 'Palak Paneer',
        regionalName: 'Spinach Cottage Cheese Curry',
        category: 'Vegetables (Sabzi)',
        nutritionalBenefits: ['Rich in Calcium & Protein from paneer', 'Iron, Folate & Vitamin K from spinach'],
        healthConsiderations: ['Spinach is high in oxalates; paneer contains dairy lactose & saturated fat'],
        matchedPersonalAlerts: [
          { type: 'allergy', label: 'Dairy / Lactose', reason: 'Contains paneer (dairy milk protein & lactose).' },
          { type: 'caution', label: 'Oxalate Caution', reason: 'Spinach is naturally high in oxalates.' },
        ],
        portionAndPrepTip: 'Blanching spinach reduces soluble oxalates; use low-fat paneer or tofu if dairy-sensitive.',
        saferAlternatives: ['Palak Tofu (dairy-free)', 'Lauki Chana Dal (low oxalate)'],
      },
      'Palak Paneer',
      [{ title: 'ICMR-NIN', uri: 'https://www.nin.res.in/' }],
      'gemini-2.5-flash',
    );

    assert.equal(normalized.foodName, 'Palak Paneer');
    assert.equal(normalized.matchedPersonalAlerts.length, 2);
    assert.equal(normalized.saferAlternatives.length, 2);
    assert.equal(normalized.educationalNote, FOOD_RISK_EDUCATIONAL_NOTE);
  });

  it('Module 9 Part 2: evaluates scanned meals against saved allergies, cooking styles & numeric thresholds', () => {
    const profile = sanitizeRiskProfile({
      allergies: ['dairy_lactose', 'tree_nuts'],
      customAllergies: ['Brinjal'],
      dietaryCautions: ['high_sodium', 'saturated_fat'],
    });

    // 1. Milk/Paneer -> High-visibility RED Personal Allergy Banner
    const paneerResult = evaluateScannedMealPersonalRisks(
      {
        mealTitle: 'Amul Fresh Malai Paneer (100g)',
        dishNames: ['Amul Fresh Malai Paneer'],
        cookingStyles: ['with_ghee'],
        totalFats: 24,
        sodiumMg: 120,
        addedSugarG: 0,
      },
      profile,
    );
    assert.equal(paneerResult.hasAlerts, true);
    assert.equal(paneerResult.severity, 'red');
    assert.ok(paneerResult.matchedAlerts.some((a) => a.type === 'allergy' && a.label === 'Dairy / Lactose'));
    assert.ok(paneerResult.matchedAlerts.some((a) => a.type === 'caution' && a.label === 'Saturated Fat Watch'));
    assert.ok(paneerResult.saferAlternatives.length >= 1);

    // 2. High-sodium packaged snack without allergy -> AMBER Personal Caution Banner
    const namkeenResult = evaluateScannedMealPersonalRisks(
      {
        mealTitle: 'Masala Oats & Mango Pickle',
        dishNames: ['Masala Oats', 'Mango Pickle (Achar)'],
        cookingStyles: ['low_oil'],
        totalFats: 5,
        sodiumMg: 780,
        addedSugarG: 2,
      },
      profile,
    );
    assert.equal(namkeenResult.hasAlerts, true);
    assert.equal(namkeenResult.severity, 'amber');
    assert.ok(namkeenResult.matchedAlerts.some((a) => a.label === 'High-Sodium Watch'));

    // 3. Clean meal matching profile -> No alert
    const safeResult = evaluateScannedMealPersonalRisks(
      {
        mealTitle: 'Steamed Lauki & Moong Dal',
        dishNames: ['Lauki Sabzi', 'Yellow Moong Dal'],
        cookingStyles: ['low_oil'],
        totalFats: 4,
        sodiumMg: 210,
        addedSugarG: 0,
      },
      profile,
    );
    assert.equal(safeResult.hasAlerts, false);
    assert.equal(safeResult.severity, 'none');
  });

  it('Module 9 Part 2: evaluates encyclopedia items, Smart Buy List rows, kitchen recipes & prompt context', () => {
    const profile = sanitizeRiskProfile({
      allergies: ['tree_nuts', 'dairy_lactose'],
      customAllergies: ['Brinjal'],
      dietaryCautions: ['oxalate_caution', 'high_sodium'],
    });

    const almonds = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.foodName.toLowerCase().includes('almond'))!;
    const apple = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.foodName.toLowerCase().includes('apple') && i.category === 'Fruits (Phal)')!;
    assert.ok(almonds && apple);

    const almondMatch = evaluateEncyclopediaItemPersonalMatch(almonds, profile);
    assert.equal(almondMatch.status, 'caution');
    assert.equal(almondMatch.severity, 'red');
    assert.match(almondMatch.pillLabel, /Caution: Contains Tree Nuts/i);
    assert.ok(almondMatch.benefitsSummary.length >= 1);
    assert.ok(almondMatch.considerationsSummary.length >= 1);

    const appleMatch = evaluateEncyclopediaItemPersonalMatch(apple, profile);
    assert.equal(appleMatch.status, 'match');
    assert.equal(appleMatch.severity, 'green');
    assert.equal(appleMatch.pillLabel, 'Matches Your Profile');

    // Buy List row conflict detection
    const almondBuyRisk = evaluateBuyListItemRisk(
      {
        foodId: almonds.id,
        foodName: almonds.foodName,
        regionalName: almonds.regionalName,
        category: almonds.category,
        brandName: almonds.brandName || 'Local Farm',
        photoUrl: almonds.photoUrl,
        isVeg: true,
        quantity: 1,
        unitNote: '250g',
        addedAt: new Date().toISOString(),
      },
      FOOD_ENCYCLOPEDIA_ITEMS,
      profile,
    );
    assert.equal(almondBuyRisk.hasRisk, true);
    assert.equal(almondBuyRisk.severity, 'red');
    assert.match(almondBuyRisk.badgeLabel, /Tree Nuts/i);

    const appleBuyRisk = evaluateBuyListItemRisk(
      {
        foodId: apple.id,
        foodName: apple.foodName,
        regionalName: apple.regionalName,
        category: apple.category,
        brandName: apple.brandName || 'Local Farm',
        photoUrl: apple.photoUrl,
        isVeg: true,
        quantity: 1,
        unitNote: '1 kg',
        addedAt: new Date().toISOString(),
      },
      FOOD_ENCYCLOPEDIA_ITEMS,
      profile,
    );
    assert.equal(appleBuyRisk.hasRisk, false);

    // Kitchen recipe text check & prompt context formatting
    const recipeAlerts = evaluateKitchenTextAgainstRiskProfile(
      ['Paneer Bhurji & Whole Wheat Roti', 'Paneer', 'Onion'],
      profile,
    );
    assert.ok(recipeAlerts.some((a) => a.label === 'Dairy / Lactose'));

    const promptCtx = formatRiskProfilePromptContext(profile);
    assert.equal(promptCtx.totalGuards, 5);
    assert.ok(promptCtx.allergyLabels.includes('Dairy / Lactose'));
    assert.ok(promptCtx.cautionLabels.includes('Oxalate Caution'));
  });
});

