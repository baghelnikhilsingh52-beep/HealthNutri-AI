import assert from 'node:assert/strict';
import test from 'node:test';
import {
  budgetItemToBuyListEntry,
  generateMonthlyBudgetBasket,
  getBaselineCityGroceryIntelligence,
  getCurrentIndianSeason,
  mapDietPreferenceToBudgetDiet,
  sanitizeLiveCityGroceryIntelligence,
} from './cityGroceryBudgetEngine';
import { ALL_INDIA_CITIES } from './foodEncyclopediaEngine';

function findCity(label: string) {
  const match = ALL_INDIA_CITIES.find((c) => c.label === label);
  assert.ok(match, `Expected city ${label} in ALL_INDIA_CITIES`);
  return match;
}

test('getBaselineCityGroceryIntelligence maps authentic state dairy cooperatives across India', () => {
  const bhopal = getBaselineCityGroceryIntelligence(findCity('Bhopal, MP'), new Date('2026-12-14'));
  assert.match(bhopal.dairyBrandsSummary, /Sanchi/i);
  assert.match(bhopal.dairyBrandsSummary, /Amul/i);
  assert.equal(bhopal.season, 'Winter');
  assert.ok(bhopal.localGrains.some((g) => /Sharbati/i.test(g.name)));

  const delhi = getBaselineCityGroceryIntelligence(findCity('New Delhi, DL'), new Date('2026-12-14'));
  assert.match(delhi.dairyBrandsSummary, /Mother Dairy/i);

  const mumbai = getBaselineCityGroceryIntelligence(findCity('Mumbai, MH'), new Date('2026-12-14'));
  assert.match(mumbai.dairyBrandsSummary, /Gokul/i);

  const bengaluru = getBaselineCityGroceryIntelligence(findCity('Bengaluru, KA'), new Date('2026-12-14'));
  assert.match(bengaluru.dairyBrandsSummary, /Nandini/i);
  assert.ok(bengaluru.localGrains.some((g) => /Ragi/i.test(g.name)));

  const jaipur = getBaselineCityGroceryIntelligence(findCity('Jaipur, RJ'), new Date('2026-12-14'));
  assert.match(jaipur.dairyBrandsSummary, /Saras/i);
});

test('getCurrentIndianSeason and seasonal produce adapt accurately between Winter and Summer', () => {
  assert.equal(getCurrentIndianSeason(new Date('2026-12-15')), 'Winter');
  assert.equal(getCurrentIndianSeason(new Date('2026-05-10')), 'Summer');
  assert.equal(getCurrentIndianSeason(new Date('2026-08-10')), 'Monsoon');
  assert.equal(getCurrentIndianSeason(new Date('2026-10-20')), 'Autumn');

  const gwalior = findCity('Gwalior, MP');
  const winter = getBaselineCityGroceryIntelligence(gwalior, new Date('2026-12-15'));
  assert.ok(winter.seasonalVegetables.some((v) => /Palak/i.test(v.name)));
  assert.ok(winter.seasonalFruits.some((f) => /Guava|Amla/i.test(f.name)));

  const summer = getBaselineCityGroceryIntelligence(gwalior, new Date('2026-05-15'));
  assert.ok(summer.seasonalVegetables.some((v) => /Lauki/i.test(v.name)));
  assert.ok(summer.seasonalFruits.some((f) => /Mango/i.test(f.name)));
});

test('generateMonthlyBudgetBasket strictly respects ₹ budget across all budgets, family sizes, and diets', () => {
  const bhopal = findCity('Bhopal, MP');
  const mumbai = findCity('Mumbai, MH');
  const budgets = [1800, 2500, 4000, 6000, 9500];
  const familySizes = ['1', '2_3', '4_plus'] as const;
  const diets = ['veg', 'egg', 'non_veg'] as const;

  for (const city of [bhopal, mumbai]) {
    for (const budgetInr of budgets) {
      for (const familySize of familySizes) {
        for (const dietMode of diets) {
          const plan = generateMonthlyBudgetBasket({
            city,
            budgetInr,
            familySize,
            dietMode,
          });
          assert.ok(
            plan.totalMonthlyCostInr <= plan.budgetInr,
            `Budget exceeded for ${city.label} ₹${budgetInr} ${familySize} ${dietMode}: ${plan.totalMonthlyCostInr}`,
          );
          assert.ok(plan.items.length >= 4, 'Expected a multi-category nutrition basket');
          assert.ok(plan.avgDailyProteinPerPersonG > 15, 'Expected meaningful daily protein');
          if (dietMode === 'veg') {
            assert.equal(
              plan.items.every((i) => i.isVeg),
              true,
              'Veg basket must contain only vegetarian items',
            );
          }
          if (dietMode === 'egg') {
            assert.equal(
              plan.items.some((i) => /chicken/i.test(i.name)),
              false,
              'Egg basket must not include chicken',
            );
          }
        }
      }
    }
  }
});

test('generateMonthlyBudgetBasket incorporates crowdsourced city price overrides and maps cleanly to Buy List', () => {
  const bhopal = findCity('Bhopal, MP');
  const planDefault = generateMonthlyBudgetBasket({
    city: bhopal,
    budgetInr: 3500,
    familySize: '1',
    dietMode: 'veg',
  });

  const planWithOverride = generateMonthlyBudgetBasket({
    city: bhopal,
    budgetInr: 3500,
    familySize: '1',
    dietMode: 'veg',
    cityPriceOverrides: {
      soya_chunks: {
        docId: 'bhopal__soya_chunks',
        citySlug: 'bhopal',
        cityLabel: 'Bhopal, Madhya Pradesh',
        itemId: 'soya_chunks',
        pricePer100Inr: 12,
        contributorCount: 3,
        source: 'community',
        updatedAtIso: new Date().toISOString(),
      },
    },
  });

  const soyaItem = planWithOverride.items.find((i) => i.id === 'basket_soya_chunks');
  assert.ok(soyaItem);
  assert.equal(soyaItem.unitPriceInr, 120);
  assert.ok(planDefault.avgDailyProteinPerPersonG >= 45);

  const buyEntry = budgetItemToBuyListEntry(soyaItem);
  assert.equal(buyEntry.food.foodName, 'Soya Chunks (Dry)');
  assert.match(buyEntry.unitNote, /kg/);
});

test('sanitizeLiveCityGroceryIntelligence preserves valid live data and falls back cleanly on bad input', () => {
  const fallback = getBaselineCityGroceryIntelligence(findCity('Indore, MP'), new Date('2026-12-14'));
  const bad = sanitizeLiveCityGroceryIntelligence(null, fallback, false);
  assert.deepEqual(bad, fallback);

  const merged = sanitizeLiveCityGroceryIntelligence(
    {
      dairyBrandsSummary: 'Sanchi, Amul & Indore Local Dairy',
      dairyItems: [
        { name: 'Sanchi Gold Milk', brandHighlight: 'Sanchi', unitLabel: 'per 100ml', priceInr: 6.2, proteinPer100: 3.4, note: 'Fresh MPCDF booth rate' },
        { name: 'Sanchi Paneer', brandHighlight: 'Sanchi', unitLabel: 'per 100g', priceInr: 40, proteinPer100: 18, note: '₹400/kg fresh' },
      ],
      seasonalVegetables: [
        { name: 'Indore Palak', regionalName: 'पालक', priceInr: 30, priceUnit: '₹/kg', keyNutrients: 'Iron & Folate', benefit: 'Fresh Choithram mandi rate' },
        { name: 'Desi Tamatar', regionalName: 'टमाटर', priceInr: 28, priceUnit: '₹/kg', keyNutrients: 'Vitamin C', benefit: 'Low winter mandi rate' },
      ],
      note: 'Updated from Choithram Mandi Indore rates.',
    },
    fallback,
    true,
  );

  assert.equal(merged.grounded, true);
  assert.equal(merged.dairyBrandsSummary, 'Sanchi, Amul & Indore Local Dairy');
  assert.equal(merged.dairyItems[0].priceInr, 6.2);
  assert.equal(merged.seasonalVegetables[0].priceInr, 30);
  // Missing arrays fall back cleanly
  assert.equal(merged.localGrains.length, fallback.localGrains.length);
  assert.equal(mapDietPreferenceToBudgetDiet('non_vegetarian'), 'non_veg');
  assert.equal(mapDietPreferenceToBudgetDiet('eggetarian'), 'egg');
  assert.equal(mapDietPreferenceToBudgetDiet('vegetarian'), 'veg');
});
