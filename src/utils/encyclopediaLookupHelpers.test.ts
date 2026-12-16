import assert from 'node:assert/strict';
import test from 'node:test';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData.ts';
import type { BuyListItem } from '../types/nutriscan.ts';
import {
  buildEncyclopediaFoodDocId,
  computeBuyListNutritionTotals,
  extractJsonObjectFromText,
  mapRawCategory,
  mapRawRegion,
  mergeEncyclopediaCatalog,
  normalizeLiveEncyclopediaFoodItem,
} from './encyclopediaLookupHelpers.ts';

test('extractJsonObjectFromText parses raw JSON, fenced JSON, and prose-wrapped JSON', () => {
  const fenced = '```json\n{"foodName":"Bedai Kachori","calories":310}\n```';
  const parsed = extractJsonObjectFromText(fenced);
  assert.ok(parsed);
  assert.equal(parsed.foodName, 'Bedai Kachori');
  assert.equal(parsed.calories, 310);

  const prose = 'Here is the ICMR-NIN profile:\n{"foodName":"Makhana Kheer","calories":145}\nEnjoy!';
  const parsed2 = extractJsonObjectFromText(prose);
  assert.ok(parsed2);
  assert.equal(parsed2.foodName, 'Makhana Kheer');
});

test('normalizeLiveEncyclopediaFoodItem validates categories, regions, unsafe URLs, and rejects non-foods', () => {
  const rejected = normalizeLiveEncyclopediaFoodItem(
    { isEdibleFood: false, foodName: 'Cotton Saree' },
    'Cotton Saree',
  );
  assert.equal(rejected.ok, false);

  const normalized = normalizeLiveEncyclopediaFoodItem(
    {
      isEdibleFood: true,
      foodName: 'Gwalior Bedai & Aloo Sabzi',
      regionalName: 'ग्वालियर बेड़ई आलू',
      category: 'State Foods',
      region: 'Madhya Pradesh',
      isVeg: true,
      brandName: 'ICMR-NIN Verified',
      photoUrl: 'javascript:alert(1)',
      calories: 285,
      protein: 6.4,
      carbs: 42.5,
      totalFat: 9.8,
      saturatedFat: 2.1,
      fiber: 3.4,
      totalSugar: 2.0,
      addedSugar: 0.4,
      calcium: 44,
      iron: 2.3,
      magnesium: 38,
      potassium: 290,
      sodium: 460,
      vitamins: ['B', 'C', 'Vitamin E', 'Z'],
      foodBenefits: ['Spiced urad dal stuffing provides plant protein and morning energy'],
      considerations: ['Deep-fried bread; balance with curd or salad'],
      allergens: ['Gluten'],
      source: 'ICMR-NIN Food Composition Tables',
    },
    'Gwalior Bedai',
  );

  assert.equal(normalized.ok, true);
  if (normalized.ok) {
    assert.equal(normalized.item.region, 'MP');
    assert.equal(normalized.item.brandName, null);
    assert.equal(normalized.item.photoUrl, ''); // unsafe javascript: stripped cleanly
    assert.deepEqual(normalized.item.vitamins, ['B', 'C', 'E']);
    assert.equal(normalized.item.isLiveFetched, true);
    assert.ok(normalized.item.id.startsWith('live_'));
  }

  assert.equal(mapRawCategory('Vegetables'), 'Vegetables (Sabzi)');
  assert.equal(mapRawCategory('Fruits'), 'Fruits (Phal)');
  assert.equal(mapRawRegion('Indore, MP'), 'MP');
  assert.equal(mapRawRegion('Hyderabad'), 'South');
  assert.match(buildEncyclopediaFoodDocId('MTR Rava Idli Mix', 'MTR'), /^live_[a-z0-9_]+$/);
});

test('mergeEncyclopediaCatalog deduplicates and preserves live-fetched entries', () => {
  const liveRes = normalizeLiveEncyclopediaFoodItem(
    {
      isEdibleFood: true,
      foodName: 'Gwalior Gajak (Til Gud)',
      regionalName: 'ग्वालियर गजक',
      category: 'State Foods',
      region: 'MP',
      calories: 468,
      protein: 10.2,
      carbs: 54.0,
      totalFat: 23.4,
      saturatedFat: 3.8,
      fiber: 4.5,
      totalSugar: 38.0,
      addedSugar: 34.0,
      calcium: 410,
      iron: 6.8,
      magnesium: 185,
      potassium: 270,
      sodium: 35,
      vitamins: ['B', 'E'],
    },
    'Gwalior Gajak',
  );
  assert.equal(liveRes.ok, true);
  if (!liveRes.ok) return;

  const merged = mergeEncyclopediaCatalog(FOOD_ENCYCLOPEDIA_ITEMS, [
    liveRes.item,
    FOOD_ENCYCLOPEDIA_ITEMS[0], // duplicate should not be added twice
  ]);
  assert.equal(merged.length, FOOD_ENCYCLOPEDIA_ITEMS.length + 1);
  assert.ok(merged.some((i) => i.id === liveRes.item.id));
});

test('computeBuyListNutritionTotals calculates combined protein, carbs, fat, calories & veg status', () => {
  const palak = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.id === 'veg_palak');
  const almonds = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.foodName.startsWith('Almonds'));
  assert.ok(palak && almonds);

  const buyList: BuyListItem[] = [
    {
      foodId: palak.id,
      foodName: palak.foodName,
      regionalName: palak.regionalName,
      category: palak.category,
      brandName: palak.brandName,
      isVeg: palak.isVeg,
      photoUrl: palak.photoUrl,
      quantity: 2,
      unitNote: '1 bunch',
      addedAt: new Date().toISOString(),
    },
    {
      foodId: almonds.id,
      foodName: almonds.foodName,
      regionalName: almonds.regionalName,
      category: almonds.category,
      brandName: almonds.brandName,
      isVeg: almonds.isVeg,
      photoUrl: almonds.photoUrl,
      quantity: 1,
      unitNote: '250g',
      addedAt: new Date().toISOString(),
    },
  ];

  const totals = computeBuyListNutritionTotals(buyList, FOOD_ENCYCLOPEDIA_ITEMS);
  assert.equal(totals.totalItems, 3);
  assert.equal(totals.allVeg, true);
  assert.equal(totals.calories, Math.round(palak.calories * 2 + almonds.calories));
  assert.equal(
    totals.totalSugar,
    Math.round((palak.totalSugar * 2 + almonds.totalSugar) * 10) / 10,
  );
  assert.ok(totals.protein > 20);
});
