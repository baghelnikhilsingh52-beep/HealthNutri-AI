import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLiveSearchLinks,
  filterExploreChannels,
  validateExternalChannelUrl,
  VERIFIED_EXPLORE_CHANNELS,
} from './communityChannels';
import { analyzeScannedMeal, createSampleIndianThaliItems } from './icmrNutritionEngine';
import { applyNaturalLanguageFix, lookupIndianBarcode } from './mealFixEngine';

test('VERIFIED_EXPLORE_CHANNELS includes all 15 required real URLs across 5 platforms', () => {
  assert.equal(VERIFIED_EXPLORE_CHANNELS.length, 15);
  const platforms = new Set(VERIFIED_EXPLORE_CHANNELS.map((c) => c.platform));
  assert.deepEqual(
    [...platforms].sort(),
    ['Discord', 'Google', 'Reddit', 'X', 'YouTube'],
  );

  for (const ch of VERIFIED_EXPLORE_CHANNELS) {
    assert.ok(ch.url.startsWith('https://'), `Channel ${ch.name} must use https://`);
    assert.equal(validateExternalChannelUrl(ch.url).valid, true);
  }
});

test('validateExternalChannelUrl blocks unsafe schemes and private hosts', () => {
  assert.equal(validateExternalChannelUrl('javascript:alert(1)').valid, false);
  assert.equal(validateExternalChannelUrl('http://example.com').valid, false);
  assert.equal(validateExternalChannelUrl('https://localhost:3000').valid, false);
  assert.equal(validateExternalChannelUrl('https://127.0.0.1/test').valid, false);
  assert.equal(validateExternalChannelUrl('https://www.nin.res.in/').valid, true);
});

test('buildLiveSearchLinks generates real encoded URLs for YouTube, Reddit, X, and Google', () => {
  const links = buildLiveSearchLinks('high protein veg diet');
  assert.equal(links.length, 4);
  assert.equal(
    links[0].url,
    'https://www.youtube.com/results?search_query=high%20protein%20veg%20diet+fitness+nutrition',
  );
  assert.equal(
    links[1].url,
    'https://www.reddit.com/search/?q=high%20protein%20veg%20diet',
  );
  assert.equal(
    links[2].url,
    'https://x.com/search?q=high%20protein%20veg%20diet&src=typed_query',
  );
  assert.equal(
    links[3].url,
    'https://www.google.com/search?q=high%20protein%20veg%20diet+nutrition+science',
  );
});

test('filterExploreChannels filters by platform, topic, search query, and saved bookmarks', () => {
  const yt = filterExploreChannels(VERIFIED_EXPLORE_CHANNELS, {
    query: '',
    platform: 'YouTube',
    topic: 'All Topics',
    savedIds: new Set(),
  });
  assert.equal(yt.length, 4);

  const icmr = filterExploreChannels(VERIFIED_EXPLORE_CHANNELS, {
    query: 'ICMR',
    platform: 'All',
    topic: 'All Topics',
    savedIds: new Set(),
  });
  assert.equal(icmr.length, 1);
  assert.equal(icmr[0].url, 'https://www.nin.res.in/');

  const savedOnly = filterExploreChannels(VERIFIED_EXPLORE_CHANNELS, {
    query: '',
    platform: 'Saved',
    topic: 'All Topics',
    savedIds: new Set(['ch_reddit_fitness_india', 'ch_yt_fittuber']),
  });
  assert.equal(savedOnly.length, 2);
});

test('applyNaturalLanguageFix recalculates Indian thali macros deterministically', () => {
  const baseItems = createSampleIndianThaliItems();
  const baseAnalysis = analyzeScannedMeal(baseItems, 'improve_nutrition');
  assert.equal(baseAnalysis.totalCalories, 709);

  // "It was cooked in ghee, not oil" -> rotis & dal/sabzi switch to with_ghee
  const gheeFix = applyNaturalLanguageFix(baseItems, 'It was cooked in ghee, not oil');
  const gheeAnalysis = analyzeScannedMeal(gheeFix.items, 'improve_nutrition');
  assert.ok(gheeAnalysis.totalCalories > baseAnalysis.totalCalories);
  assert.ok(gheeFix.appliedSummary.includes('With Ghee'));

  // "Add 1 katori curd" -> increments curd count 1 -> 2 (+62 kcal)
  const curdFix = applyNaturalLanguageFix(baseItems, 'Add 1 katori curd');
  const curdAnalysis = analyzeScannedMeal(curdFix.items, 'improve_nutrition');
  assert.equal(curdAnalysis.totalCalories, 709 + 62);

  // "Only 2 rotis" -> reduces rotis 3 -> 2 (-104 kcal)
  const rotiFix = applyNaturalLanguageFix(baseItems, 'Only 2 rotis');
  const rotiAnalysis = analyzeScannedMeal(rotiFix.items, 'improve_nutrition');
  assert.equal(rotiAnalysis.totalCalories, 709 - 104);
});

test('lookupIndianBarcode resolves packaged Indian food barcodes cleanly', () => {
  const amulMilk = lookupIndianBarcode('8901262010016');
  assert.ok(amulMilk);
  assert.equal(amulMilk.item.baseNutrients.calories, 118);
  assert.equal(lookupIndianBarcode('0000000'), null);
});
