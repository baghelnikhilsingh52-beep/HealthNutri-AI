import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AFFORDABLE_PROTEIN_CATALOG,
  buildCityPriceDocId,
  buildCitySlug,
  computeProteinPer10Inr,
  computeRunningCommunityAverage,
  convertSubmittedPriceToPer100,
  formatCityStateDisplay,
  proteinItemToBuyListFood,
  resolveAndSortProteinLeaderboard,
  sanitizeMarketRatesMap,
  shouldShowEggsByDefault,
} from './affordableProteinEngine';

test('computeProteinPer10Inr matches ICMR-NIN baseline benchmarks', () => {
  assert.equal(computeProteinPer10Inr(52.0, 14), 37.1); // Soya Chunks
  assert.equal(computeProteinPer10Inr(24.0, 14), 17.1); // Yellow Moong Dal
  assert.equal(computeProteinPer10Inr(20.5, 12), 17.1); // Kala / Kabuli Chana
  assert.equal(computeProteinPer10Inr(25.8, 16), 16.1); // Raw Peanuts
  assert.equal(computeProteinPer10Inr(22.5, 16), 14.1); // Roasted Chana
  assert.equal(computeProteinPer10Inr(20.6, 15), 13.7); // Sattu
  assert.equal(computeProteinPer10Inr(13.0, 14), 9.3);  // Whole Eggs
  assert.equal(computeProteinPer10Inr(3.2, 6), 5.3);    // Toned / Cow Milk
  assert.equal(computeProteinPer10Inr(18.0, 42), 4.3);  // Fresh Paneer
  assert.equal(computeProteinPer10Inr(18.0, 0), 0);
});

test('resolveAndSortProteinLeaderboard assigns Best Value badge and supports all 3 sort modes', () => {
  const bestValue = resolveAndSortProteinLeaderboard(AFFORDABLE_PROTEIN_CATALOG, {}, {
    sortBy: 'best_value',
    includeEggs: true,
  });
  assert.equal(bestValue.length, 9);
  assert.equal(bestValue[0].item.id, 'soya_chunks');
  assert.equal(bestValue[0].isBestValue, true);
  assert.equal(bestValue[0].proteinPer10Inr, 37.1);
  assert.equal(bestValue.filter((row) => row.isBestValue).length, 1);

  const lowestPrice = resolveAndSortProteinLeaderboard(AFFORDABLE_PROTEIN_CATALOG, {}, {
    sortBy: 'lowest_price',
    includeEggs: false,
  });
  assert.equal(lowestPrice.length, 8);
  assert.equal(lowestPrice[0].item.id, 'toned_cow_milk');
  assert.equal(lowestPrice[0].pricePer100Inr, 6);
  assert.equal(lowestPrice.some((row) => row.item.id === 'whole_eggs'), false);

  const highestProtein = resolveAndSortProteinLeaderboard(AFFORDABLE_PROTEIN_CATALOG, {}, {
    sortBy: 'highest_protein',
    includeEggs: true,
  });
  assert.equal(highestProtein[0].item.id, 'soya_chunks');
  assert.equal(highestProtein[1].item.id, 'raw_peanuts');
  assert.equal(highestProtein[highestProtein.length - 1].item.id, 'toned_cow_milk');
});

test('convertSubmittedPriceToPer100 converts 1kg, 500g, 100g, and dozen eggs safely', () => {
  assert.equal(convertSubmittedPriceToPer100(380, 'per_1000'), 38);
  assert.equal(convertSubmittedPriceToPer100(65, 'per_1000'), 6.5);
  assert.equal(convertSubmittedPriceToPer100(85, 'per_500'), 17);
  assert.equal(convertSubmittedPriceToPer100(15, 'per_100'), 15);
  assert.equal(convertSubmittedPriceToPer100(84, 'per_dozen'), 14);
  assert.equal(convertSubmittedPriceToPer100(0, 'per_100'), null);
  assert.equal(convertSubmittedPriceToPer100(-5, 'per_100'), null);
  assert.equal(convertSubmittedPriceToPer100(99999, 'per_100'), 500);
});

test('computeRunningCommunityAverage computes responsive community verified prices', () => {
  const first = computeRunningCommunityAverage(null, 0, 38);
  assert.deepEqual(first, { pricePer100Inr: 38, contributorCount: 1 });

  const second = computeRunningCommunityAverage(38, 1, 42);
  assert.deepEqual(second, { pricePer100Inr: 40, contributorCount: 2 });

  const third = computeRunningCommunityAverage(40, 2, 43);
  assert.deepEqual(third, { pricePer100Inr: 41, contributorCount: 3 });
});

test('city slugs and Firestore doc IDs are deterministic and rules-safe', () => {
  assert.equal(buildCitySlug('Bhopal, MP'), 'bhopal');
  assert.equal(buildCitySlug('New Delhi, DL'), 'new_delhi');
  const docId = buildCityPriceDocId('Bhopal, MP', 'soya_chunks');
  assert.equal(docId, 'bhopal__soya_chunks');
  assert.match(docId, /^[a-zA-Z0-9_-]+$/);
  assert.equal(
    formatCityStateDisplay({
      label: 'Bhopal, MP',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      region: 'MP',
    }),
    'Bhopal, Madhya Pradesh',
  );
});

test('shouldShowEggsByDefault respects vegetarian/vegan/jain vs non-veg/egg profiles', () => {
  assert.equal(shouldShowEggsByDefault('vegetarian'), false);
  assert.equal(shouldShowEggsByDefault('vegan'), false);
  assert.equal(shouldShowEggsByDefault('jain'), false);
  assert.equal(shouldShowEggsByDefault('eggetarian'), true);
  assert.equal(shouldShowEggsByDefault('non_vegetarian'), true);
  assert.equal(shouldShowEggsByDefault('standard'), true);
});

test('sanitizeMarketRatesMap strips unknown keys and out-of-range prices', () => {
  const cleaned = sanitizeMarketRatesMap({
    soya_chunks: 13.46,
    fresh_paneer: '39.5',
    whole_eggs: 14,
    unknown_item: 50,
    roasted_chana: -10,
    toned_cow_milk: 9999,
  });
  assert.deepEqual(cleaned, {
    soya_chunks: 13.5,
    fresh_paneer: 39.5,
    whole_eggs: 14,
  });
});

test('proteinItemToBuyListFood builds valid Buy List entry for unlinked items', () => {
  const soya = AFFORDABLE_PROTEIN_CATALOG.find((i) => i.id === 'soya_chunks')!;
  const buyFood = proteinItemToBuyListFood(soya, []);
  assert.equal(buyFood.foodName, 'Soya Chunks');
  assert.equal(buyFood.protein, 52);
  assert.equal(buyFood.isVeg, true);
  assert.equal(buyFood.id, 'protein_soya_chunks');
});
