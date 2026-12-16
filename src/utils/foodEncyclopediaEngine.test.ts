import assert from 'node:assert/strict';
import test from 'node:test';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../data/foodEncyclopediaData.ts';
import {
  ALL_INDIA_CITIES,
  computeAdjustedNutrition,
  computeEncyclopediaHealthScore100,
  computeMineralProgressBars,
  DEFAULT_CITY_OPTION,
  ENCYCLOPEDIA_ALPHABET,
  ENCYCLOPEDIA_CATEGORIES,
  ENCYCLOPEDIA_REGIONS,
  encyclopediaItemToLoggedMeal,
  filterEncyclopediaFoods,
  getSmartDefaultCookingMethod,
  getVerifiedSourceBadge,
} from './foodEncyclopediaEngine.ts';

test('dataset populates all 8 categories and all 11 Indian state/region filters with complete metadata', () => {
  assert.ok(FOOD_ENCYCLOPEDIA_ITEMS.length >= 130, `Expected >=130 items, got ${FOOD_ENCYCLOPEDIA_ITEMS.length}`);

  const categories = ENCYCLOPEDIA_CATEGORIES.filter((c) => c !== 'All 8 Categories');
  assert.equal(categories.length, 8);
  for (const cat of categories) {
    const count = FOOD_ENCYCLOPEDIA_ITEMS.filter((i) => i.category === cat).length;
    assert.ok(count >= 10, `Expected >=10 items in category ${cat}, got ${count}`);
  }

  const regions = ENCYCLOPEDIA_REGIONS.filter((r) => r !== 'All');
  assert.equal(regions.length, 11);
  for (const region of regions) {
    const count = FOOD_ENCYCLOPEDIA_ITEMS.filter((i) => i.region === region).length;
    assert.ok(count >= 1, `Expected >=1 food item for region ${region}, got ${count}`);
  }

  for (const item of FOOD_ENCYCLOPEDIA_ITEMS) {
    assert.ok(item.foodName.length > 0);
    assert.ok(item.regionalName.length > 0);
    assert.ok(item.photoUrl.startsWith('https://'));
    assert.deepEqual(item.servingSizes, ['100g', '1 Bowl', '1 Piece']);
    assert.deepEqual(item.cookingMethods, ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried']);
    assert.ok(item.source.includes('ICMR-NIN') || item.source.includes('FSSAI'));
    assert.ok(item.foodBenefits.length >= 1);
    assert.ok(item.considerations.length >= 1);
  }
});

test('includes rare Indian regional vegetables, separate raw atta vs roti entries, and branded foods', () => {
  const rareNames = ['Bathua', 'Sarson Saag', 'Chaulai', 'Poi Saag', 'Parwal', 'Kundru', 'Kantola', 'Sahjan', 'Arbi', 'Jimikand', 'Kamal Kakdi', 'Kachcha Kela', 'Chichinda', 'Tinda', 'Kachcha Kathal'];
  for (const name of rareNames) {
    const matches = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
      query: name,
      letter: 'All',
      category: 'Vegetables (Sabzi)',
      region: 'All',
    });
    assert.ok(matches.length >= 1, `Missing rare vegetable: ${name}`);
  }

  const rawAtta = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.id === 'grain_wheat_atta_raw');
  const phulka = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.id === 'grain_phulka_roti');
  const gheeRoti = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.id === 'grain_ghee_roti');
  assert.ok(rawAtta && phulka && gheeRoti);
  assert.ok(gheeRoti.calories > phulka.calories);

  const branded = FOOD_ENCYCLOPEDIA_ITEMS.filter((i) => i.brandName !== null);
  assert.ok(branded.length >= 15);
  assert.ok(branded.some((b) => b.brandName === 'Fortune'));
  assert.ok(branded.some((b) => b.brandName === 'Amul'));
  assert.ok(branded.some((b) => b.brandName === 'Dabur'));
  assert.ok(branded.some((b) => b.brandName === 'Britannia'));
});

test('A-Z filter, Hindi/English search, and default Gwalior MP city work accurately', () => {
  assert.equal(DEFAULT_CITY_OPTION.label, 'Gwalior, MP');
  assert.ok(ALL_INDIA_CITIES.length >= 20);
  assert.equal(ENCYCLOPEDIA_ALPHABET.length, 27); // All + A..Z

  const beetroot = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
    query: 'beetroot',
    letter: 'All',
    category: 'All 8 Categories',
    region: 'All',
  });
  assert.ok(beetroot.some((i) => i.id === 'veg_chukandar'));

  const dhaniya = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
    query: 'dhaniya',
    letter: 'All',
    category: 'All 8 Categories',
    region: 'All',
  });
  assert.ok(dhaniya.some((i) => i.id === 'veg_hara_dhaniya'));

  const bathuaHindi = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
    query: 'बथुआ',
    letter: 'All',
    category: 'All 8 Categories',
    region: 'All',
  });
  assert.ok(bathuaHindi.some((i) => i.id === 'veg_bathua'));

  const letterA = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
    query: '',
    letter: 'A',
    category: 'All 8 Categories',
    region: 'All',
  });
  assert.ok(letterA.length >= 5);
  assert.ok(letterA.some((i) => i.foodName.startsWith('Almonds')));
});

test('computeAdjustedNutrition and encyclopediaItemToLoggedMeal scale serving size and cooking method accurately', () => {
  const palak = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.id === 'veg_palak');
  assert.ok(palak);

  const raw100 = computeAdjustedNutrition(palak, '100g', 'Raw');
  const gheeBowl = computeAdjustedNutrition(palak, '1 Bowl', 'With Ghee');
  const friedBowl = computeAdjustedNutrition(palak, '1 Bowl', 'Fried');

  assert.equal(raw100.grams, 100);
  assert.equal(gheeBowl.grams, palak.bowlGrams);
  assert.ok(gheeBowl.calories > raw100.calories);
  assert.ok(friedBowl.totalFat > gheeBowl.totalFat);
  assert.equal(raw100.servingSummaryLine, 'Raw · 100g');
  assert.equal(gheeBowl.servingSummaryLine, 'With Ghee · 1 Katori');

  const logged = encyclopediaItemToLoggedMeal(palak, '1 Bowl', 'Cooked');
  assert.ok(logged.name.includes('Spinach'));
  assert.ok(logged.calories > 0);
  assert.ok(logged.micronutrients.ironMg > 0);
  assert.ok(logged.healthScore >= 7);
});

test('Part 2 smart default cooking method, raw-vs-cooked-vs-ghee flour transitions, 0-100 health score & mineral bars', () => {
  const mango = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.category === 'Fruits (Phal)');
  const almonds = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.category === 'Dry Fruits & Seeds');
  const beetroot = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.id === 'veg_chukandar');
  const dal = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.category === 'Dal & Pulses');
  const phulka = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.id === 'grain_phulka_roti');
  const rawAtta = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.id === 'grain_wheat_atta_raw');
  const poha = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.foodName.toLowerCase().includes('poha'));
  const branded = FOOD_ENCYCLOPEDIA_ITEMS.find((i) => i.brandName !== null);

  assert.ok(mango && almonds && beetroot && dal && phulka && rawAtta && poha && branded);

  // Automatic default preparation rules
  assert.equal(getSmartDefaultCookingMethod(mango), 'Raw');
  assert.equal(getSmartDefaultCookingMethod(almonds), 'Raw');
  assert.equal(getSmartDefaultCookingMethod(beetroot), 'Raw');
  assert.equal(getSmartDefaultCookingMethod(rawAtta), 'Raw');
  assert.equal(getSmartDefaultCookingMethod(dal), 'Cooked');
  assert.equal(getSmartDefaultCookingMethod(phulka), 'Cooked');
  assert.equal(getSmartDefaultCookingMethod(poha), 'Cooked');

  // Raw Wheat Flour -> Plain Cooked Roti -> Ghee Roti calorie & fat realism
  const attaRaw = computeAdjustedNutrition(rawAtta, '100g', 'Raw');
  const attaCooked = computeAdjustedNutrition(rawAtta, '100g', 'Cooked');
  const attaGhee = computeAdjustedNutrition(rawAtta, '100g', 'With Ghee');
  assert.ok(attaCooked.calories < attaRaw.calories, 'Hydrated tawa roti should be lower kcal/100g than dry raw atta');
  assert.ok(attaGhee.calories > attaCooked.calories, 'Ghee-applied roti should be higher kcal than plain tawa roti');
  assert.ok(attaGhee.saturatedFat > attaCooked.saturatedFat, 'Ghee adds saturated fat');

  // 0-100 Health Score & verified source badge
  const cookedScore = computeEncyclopediaHealthScore100(dal, 'Cooked');
  const friedScore = computeEncyclopediaHealthScore100(dal, 'Fried');
  assert.ok(cookedScore >= 80 && cookedScore <= 100);
  assert.ok(friedScore < cookedScore);
  assert.equal(getVerifiedSourceBadge(dal), 'ICMR-NIN Food Composition Table');
  assert.equal(getVerifiedSourceBadge(branded), 'Verified Brand Nutrition Label');

  // Mineral progress bars cover all 5 required minerals in exact order
  const bars = computeMineralProgressBars(attaCooked);
  assert.deepEqual(
    bars.map((b) => b.label),
    ['Iron', 'Calcium', 'Magnesium', 'Potassium', 'Sodium'],
  );
  for (const bar of bars) {
    assert.ok(bar.barWidthPercent >= 0 && bar.barWidthPercent <= 100);
    assert.equal(bar.unit, 'mg');
  }
});

test('contains every mandatory pre-loaded fruit, vegetable, dry fruit, grain/roti, dal, dairy, packaged & state food', () => {
  const mandatoryFoods = [
    // Fruits (26)
    'Amla', 'Guava', 'Blueberry', 'Apple', 'Banana', 'Mango', 'Papaya', 'Pomegranate', 'Orange', 'Watermelon',
    'Muskmelon', 'Grapes', 'Kiwi', 'Pineapple', 'Strawberry', 'Coconut', 'Jamun', 'Custard Apple', 'Ripe Jackfruit',
    'Lychee', 'Dates', 'Chikoo', 'Ber', 'Bael', 'Dragon Fruit', 'Avocado',
    // Vegetables (36)
    'Beetroot', 'Coriander', 'Spinach', 'Fenugreek', 'Bathua', 'Sarson Saag', 'Chaulai', 'Poi Saag', 'Bottle Gourd',
    'Ridge Gourd', 'Okra', 'Bitter Gourd', 'Brinjal', 'Potato', 'Sweet Potato', 'Carrot', 'Radish', 'Cauliflower',
    'Cabbage', 'Broccoli', 'Tomato', 'Onion', 'Garlic', 'Ginger', 'Pumpkin', 'Pointed Gourd', 'Ivy Gourd',
    'Spiny Gourd', 'Drumstick', 'Taro Root', 'Elephant Foot Yam', 'Lotus Stem', 'Raw Banana', 'Snake Gourd',
    'Tinda', 'Raw Jackfruit',
    // Dry Fruits & Seeds (12)
    'Almonds', 'Cashews', 'Walnuts', 'Pistachios', 'Raisins', 'Figs', 'Chia Seeds', 'Flax Seeds', 'Pumpkin Seeds',
    'Sunflower Seeds', 'Sesame Seeds', 'Makhana',
    // Grains, Atta & Rotis (12)
    'Whole Wheat Atta', 'Plain Tawa Phulka Roti', 'Ghee-Applied Roti', 'Multigrain Roti', 'Bajra Roti', 'Jowar Roti',
    'Ragi Roti', 'Oats', 'Brown Rice', 'White Rice', 'Red Rice', 'Quinoa',
    // Dal, Dairy, Packaged & State Foods (40)
    'Moong Dal', 'Masoor Dal', 'Toor Dal', 'Urad Dal', 'Chana Dal', 'Rajma', 'Kabuli Chana', 'Kala Chana', 'Soybeans',
    'Cow Milk', 'Buffalo Milk', 'Toned Milk', 'Skimmed Milk', 'Curd', 'Greek Yogurt', 'Chaas', 'Malai Paneer',
    'Desi Ghee', 'Mustard Oil', 'Groundnut Oil', 'Coconut Oil', 'Jaggery', 'Honey', 'Multigrain Bread', 'Peanut Butter',
    'Indori Poha', 'Dal Bafla', 'Makki Ki Roti', 'Dal Baati Churma', 'Dhokla', 'Thepla', 'Misal Pav', 'Idli', 'Dosa',
    'Sambar', 'Fish Curry', 'Litti Chokha', 'Kadhi Chawal', 'Kashmiri Kahwa', 'Bamboo Shoot',
  ];

  assert.ok(FOOD_ENCYCLOPEDIA_ITEMS.length >= 150, `Expected >= 150 items, got ${FOOD_ENCYCLOPEDIA_ITEMS.length}`);

  for (const name of mandatoryFoods) {
    const matches = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
      query: name,
      letter: 'All',
      category: 'All 8 Categories',
      region: 'All',
    });
    assert.ok(matches.length >= 1, `Mandatory food missing from pre-loaded catalog: ${name}`);
  }
});

test('smart multi-language alias & typo-tolerant search matches misspelled and Hindi queries immediately', () => {
  const cases: Array<[string, string]> = [
    ['beatroot', 'veg_chukandar'],
    ['chokandar', 'veg_chukandar'],
    ['चुकंदर', 'veg_chukandar'],
    ['corrinder', 'veg_hara_dhaniya'],
    ['corriander', 'veg_hara_dhaniya'],
    ['dhaniya', 'veg_hara_dhaniya'],
    ['धनिया', 'veg_hara_dhaniya'],
    ['cilantro', 'veg_hara_dhaniya'],
    ['amrud', 'fruit_guava'],
    ['amrood', 'fruit_guava'],
    ['अमरूद', 'fruit_guava'],
    ['amla', 'fruit_amla'],
    ['amala', 'fruit_amla'],
    ['आंवला', 'fruit_amla'],
    ['blueberry', 'fruit_blueberry'],
    ['blue berry', 'fruit_blueberry'],
    ['bluberry', 'fruit_blueberry'],
    ['नीलबदरी', 'fruit_blueberry'],
    ['peanutbutter', 'pkg_peanut_butter'],
    ['peenut butter', 'pkg_peanut_butter'],
    ['pomegrante', 'fruit_pomegranate'],
    ['spinch', 'veg_palak'],
    ['brocoli', 'veg_broccoli'],
    ['avacado', 'fruit_avocado'],
    ['bananna', 'fruit_banana'],
    ['sambhar', 'state_south_sambar'],
  ];

  for (const [query, expectedId] of cases) {
    const matches = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
      query,
      letter: 'All',
      category: 'All 8 Categories',
      region: 'All',
    });
    assert.ok(
      matches.length >= 1 && matches[0].id === expectedId,
      `Query "${query}" expected top result "${expectedId}", got ${matches[0]?.id ?? 'NONE'}`,
    );
  }

  // Truly unlisted foods return 0 so automatic 600ms live AI lookup triggers cleanly
  for (const unknown of ['rambutan', 'kombucha', 'persimmon']) {
    const matches = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
      query: unknown,
      letter: 'All',
      category: 'All 8 Categories',
      region: 'All',
    });
    assert.equal(matches.length, 0, `Expected 0 local matches for unlisted food "${unknown}"`);
  }
});

test('Chilli search bug fix and complete Atta, Dal, Dry Fruits, Dry Veg & Indian Masale database', () => {
  // Searching "Chilli", "hari mirch", "lal mirch", "mirchi" MUST match Chilli items first and NEVER Sugar
  for (const chilliQuery of ['Chilli', 'chilli', 'hari mirch', 'lal mirch', 'mirchi']) {
    const matches = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
      query: chilliQuery,
      letter: 'All',
      category: 'All 8 Categories',
      region: 'All',
    });
    assert.ok(matches.length >= 1, `Query "${chilliQuery}" should return chilli results`);
    assert.ok(
      matches[0].id === 'veg_green_chilli' || matches[0].id === 'spice_red_chilli',
      `Query "${chilliQuery}" expected chilli top match, got ${matches[0].id}`,
    );
    assert.equal(
      matches.some((m) => m.id === 'pkg_sugar'),
      false,
      `Query "${chilliQuery}" must NOT return Refined White Sugar`,
    );
  }

  // Every required grocery staple should resolve cleanly
  const requiredGroceryQueries = [
    'Besan',
    'Sattu',
    'Suji',
    'Daliya',
    'Soya Chunks',
    'Soya Granules',
    'Horse Gram',
    'Munakka',
    'Chironji',
    'Kasuri Methi',
    'Ker Sangri',
    'Mangodi',
    'Turmeric',
    'Jeera',
    'Hing',
    'Ajwain',
    'Amchur',
    'Sendha Namak',
    'Aloo',
  ];

  for (const q of requiredGroceryQueries) {
    const matches = filterEncyclopediaFoods(FOOD_ENCYCLOPEDIA_ITEMS, {
      query: q,
      letter: 'All',
      category: 'All 8 Categories',
      region: 'All',
    });
    assert.ok(matches.length >= 1, `Missing grocery/spice item for query: ${q}`);
  }
});


