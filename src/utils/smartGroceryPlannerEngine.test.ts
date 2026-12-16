import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALL_INDIA_CITIES } from './foodEncyclopediaEngine';
import type { CityGroceryPriceOverride } from './affordableProteinEngine';
import {
  COMPARISON_PRESETS,
  SMART_GROCERY_CATEGORIES,
  buildBuyListEntriesFromGroceryPlan,
  buildCitySmartGroceryPlan,
  buildUnifiedComparisonCatalog,
  computeComparisonSummary,
  getBaselineSeasonalRecommendations,
  getDefaultBudgetInr,
  normalizeLiveGroceryPlanResponse,
  normalizeLiveSeasonalResponse,
  searchComparisonCatalog,
} from './smartGroceryPlannerEngine';

const bhopalCity = ALL_INDIA_CITIES.find((c) => c.city === 'Bhopal') ?? ALL_INDIA_CITIES[0];
const mumbaiCity = ALL_INDIA_CITIES.find((c) => c.city === 'Mumbai') ?? ALL_INDIA_CITIES[0];

describe('smartGroceryPlannerEngine — Weekly & Monthly Grocery Planner', () => {
  it('generates all 6 required categories and scales Weekly (7d) vs Monthly (30d)', () => {
    const weekly = buildCitySmartGroceryPlan({
      duration: 'weekly',
      city: bhopalCity,
      householdSize: '2_3',
      dietType: 'veg',
      targetBudgetInr: getDefaultBudgetInr('weekly', '2_3'),
      date: new Date('2026-12-15T10:00:00Z'),
    });

    const monthly = buildCitySmartGroceryPlan({
      duration: 'monthly',
      city: bhopalCity,
      householdSize: '2_3',
      dietType: 'veg',
      targetBudgetInr: getDefaultBudgetInr('monthly', '2_3'),
      date: new Date('2026-12-15T10:00:00Z'),
    });

    assert.equal(weekly.days, 7);
    assert.equal(monthly.days, 30);
    assert.equal(weekly.categories.length, SMART_GROCERY_CATEGORIES.length);
    assert.equal(monthly.categories.length, 6);
    for (const cat of weekly.categories) {
      assert.ok(cat.items.length > 0, `Category ${cat.label} should have items`);
      assert.ok(cat.subtotalInr > 0);
    }
    assert.ok(monthly.totalEstimatedCostInr > weekly.totalEstimatedCostInr * 3.5);
    assert.ok(weekly.dailyAvgProteinPerPersonG >= 24);
    assert.ok(weekly.dailyAvgFiberPerPersonG >= 18);
  });

  it('scales cleanly by household size and adapts items for Veg, Egg, and Non-Veg', () => {
    const singleVeg = buildCitySmartGroceryPlan({
      duration: 'weekly',
      city: bhopalCity,
      householdSize: '1',
      dietType: 'veg',
      targetBudgetInr: 1400,
    });
    const familyEgg = buildCitySmartGroceryPlan({
      duration: 'weekly',
      city: bhopalCity,
      householdSize: '4_plus',
      dietType: 'egg',
      targetBudgetInr: 4200,
    });
    const familyNonVeg = buildCitySmartGroceryPlan({
      duration: 'weekly',
      city: bhopalCity,
      householdSize: '4_plus',
      dietType: 'non_veg',
      targetBudgetInr: 4500,
    });

    assert.ok(familyEgg.totalEstimatedCostInr > singleVeg.totalEstimatedCostInr * 2.5);
    const vegItems = singleVeg.categories.flatMap((c) => c.items.map((i) => i.id));
    const eggItems = familyEgg.categories.flatMap((c) => c.items.map((i) => i.id));
    const nonVegItems = familyNonVeg.categories.flatMap((c) => c.items.map((i) => i.id));

    assert.ok(!vegItems.includes('farm_eggs'));
    assert.ok(!vegItems.includes('chicken_breast'));
    assert.ok(eggItems.includes('farm_eggs'));
    assert.ok(!eggItems.includes('chicken_breast'));
    assert.ok(nonVegItems.includes('chicken_breast'));
  });

  it('applies Firestore community price overrides and builds Buy List entries for all items', () => {
    const overrides: Record<string, CityGroceryPriceOverride> = {
      soya_chunks: {
        docId: 'bhopal_soya_chunks',
        citySlug: 'bhopal_mp',
        cityLabel: 'Bhopal, Madhya Pradesh',
        itemId: 'soya_chunks',
        pricePer100Inr: 30, // higher than default 16
        contributorCount: 4,
        source: 'community',
        updatedAtIso: '2026-12-15T00:00:00Z',
      },
      paneer: {
        docId: 'bhopal_paneer',
        citySlug: 'bhopal_mp',
        cityLabel: 'Bhopal, Madhya Pradesh',
        itemId: 'paneer',
        pricePer100Inr: 55,
        contributorCount: 3,
        source: 'community',
        updatedAtIso: '2026-12-15T00:00:00Z',
      },
    };

    const basePlan = buildCitySmartGroceryPlan({
      duration: 'weekly',
      city: bhopalCity,
      householdSize: '2_3',
      dietType: 'veg',
      targetBudgetInr: 2800,
    });
    const communityPlan = buildCitySmartGroceryPlan({
      duration: 'weekly',
      city: bhopalCity,
      householdSize: '2_3',
      dietType: 'veg',
      targetBudgetInr: 2800,
      communityPrices: overrides,
    });

    assert.equal(communityPlan.usedCommunityOverridesCount, 2);
    assert.ok(communityPlan.totalEstimatedCostInr > basePlan.totalEstimatedCostInr);

    const buyEntries = buildBuyListEntriesFromGroceryPlan(communityPlan);
    assert.ok(buyEntries.length >= 12);
    assert.ok(buyEntries.every((e) => e.food.foodName.length > 0 && e.unitNote.includes('₹')));
  });

  it('normalizes live AI grocery plan JSON and backfills any missing categories safely', () => {
    const fallback = buildCitySmartGroceryPlan({
      duration: 'weekly',
      city: mumbaiCity,
      householdSize: '1',
      dietType: 'veg',
      targetBudgetInr: 1500,
    });

    const normalized = normalizeLiveGroceryPlanResponse(
      {
        dailyAvgProteinPerPersonG: 64,
        dailyAvgFiberPerPersonG: 31,
        optimizationNote: 'Tailored Mumbai weekly basket with local market rates.',
        categories: [
          {
            categoryId: 'grains_atta',
            items: [
              {
                name: 'MP Sharbati Wheat Atta',
                hindiName: 'Gehun Atta',
                quantityLabel: '2 kg',
                unitRateLabel: '₹52/kg',
                estimatedCostInr: 104,
                buyQuery: 'Whole Wheat Roti',
              },
            ],
          },
        ],
      },
      fallback,
    );

    assert.equal(normalized.isLiveAi, true);
    assert.equal(normalized.categories.length, 6);
    assert.equal(normalized.categories[0].items[0].name, 'MP Sharbati Wheat Atta');
    assert.equal(normalized.dailyAvgProteinPerPersonG, 64);
  });
});

describe('smartGroceryPlannerEngine — Seasonal Indian Foods', () => {
  it('returns December Winter recommendations across all 4 groups with buy queries', () => {
    const winter = getBaselineSeasonalRecommendations(
      bhopalCity,
      new Date('2026-12-15T10:00:00Z'),
    );
    assert.equal(winter.season, 'Winter');
    assert.equal(winter.monthLabel, 'December');
    assert.equal(winter.regionLabel, 'Central India');
    assert.ok(winter.groups.vegetables.length >= 2);
    assert.ok(winter.groups.fruits.length >= 2);
    assert.ok(winter.groups.grains_millets.length >= 1);
    assert.ok(winter.groups.spices.length >= 1);

    const summer = getBaselineSeasonalRecommendations(
      mumbaiCity,
      new Date('2026-05-10T10:00:00Z'),
    );
    assert.equal(summer.season, 'Summer');
    assert.equal(summer.regionLabel, 'West India');

    const normalized = normalizeLiveSeasonalResponse(
      {
        whySeasonalHeadline: 'Fresh December Harvest in Bhopal',
        groups: {
          fruits: [
            {
              name: 'Fresh Deshi Amla',
              hindiName: 'Amla',
              indicativeRateLabel: '₹70/kg',
              keyNutrients: 'Vitamin C & Antioxidants',
              whyEatNow: 'Peak December mandi supply.',
              bestWayToUse: 'Morning chutney or warm water.',
              buyQuery: 'Amla',
            },
          ],
        },
      },
      winter,
    );
    assert.equal(normalized.isLiveAi, true);
    assert.equal(normalized.groups.fruits[0].name, 'Fresh Deshi Amla');
    assert.ok(normalized.groups.vegetables.length >= 2);
  });
});

describe('smartGroceryPlannerEngine — Side-by-Side Food & Meal Comparison', () => {
  it('compares 2 meal combos (Soya vs Paneer Bhurji) and 3 items (Bajra vs Wheat vs Rice)', () => {
    const catalog = buildUnifiedComparisonCatalog();
    assert.ok(catalog.length >= 150, 'Should combine Kitchen meals and full Food Encyclopedia');

    const soyaPaneerPreset = COMPARISON_PRESETS[0];
    const twoItems = soyaPaneerPreset.entryIds
      .map((id) => catalog.find((c) => c.id === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const summary2 = computeComparisonSummary({
      entries: twoItems,
      city: bhopalCity,
    });
    assert.equal(summary2.entries.length, 2);
    assert.equal(summary2.highestProteinId, 'meal_soya_bhurji_roti');
    assert.equal(summary2.lowestCostId, 'meal_soya_bhurji_roti');
    assert.equal(summary2.highestCalciumId, 'meal_paneer_bhurji_roti');
    assert.ok(summary2.entries[0].bestBodyGoalMatch.includes('Protein'));

    const threeItems = COMPARISON_PRESETS[1].entryIds
      .map((id) => catalog.find((c) => c.id === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    const summary3 = computeComparisonSummary({
      entries: threeItems,
      city: mumbaiCity,
    });
    assert.equal(summary3.entries.length, 3);
    assert.equal(summary3.highestFiberId, 'meal_bajra_roti_pair');
    assert.equal(summary3.highestIronId, 'meal_bajra_roti_pair');

    const searchMatches = searchComparisonCatalog(catalog, 'amla');
    assert.ok(searchMatches.some((m) => m.name.toLowerCase().includes('amla')));
  });
});
