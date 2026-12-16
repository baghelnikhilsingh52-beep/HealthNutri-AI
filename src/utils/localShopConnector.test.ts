import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOnlineGroceryPlatformLinks,
  buildWhatsAppOrderHref,
  buildWhatsAppOrderMessage,
  getFallbackLocalShopsForCity,
  normalizeLocalShopResults,
  sanitizePhoneToTelHref,
} from './localShopConnector.ts';
import type { BuyListItem, IndianCityOption } from '../types/nutriscan';

const GWALIOR: IndianCityOption = {
  label: 'Gwalior, MP',
  city: 'Gwalior',
  state: 'Madhya Pradesh',
  region: 'MP',
};

const SAMPLE_BUY_LIST: BuyListItem[] = [
  {
    foodId: 'amul_paneer',
    foodName: 'Malai Paneer',
    regionalName: 'पनीर',
    brandName: 'Amul',
    category: 'Dairy',
    isVeg: true,
    photoUrl: '',
    quantity: 2,
    unitNote: '200g pack',
    addedAt: '2026-12-14T00:00:00Z',
  },
  {
    foodId: 'indori_poha',
    foodName: 'Indori Poha',
    regionalName: 'इंदौरी पोहा',
    brandName: null,
    category: 'State Foods',
    isVeg: true,
    photoUrl: '',
    quantity: 1,
    unitNote: '1 plate',
    addedAt: '2026-12-14T00:01:00Z',
  },
];

test('sanitizePhoneToTelHref validates Indian phone numbers and blocks URI/script payloads', () => {
  const valid10 = sanitizePhoneToTelHref('9425112233');
  assert.ok(valid10);
  assert.equal(valid10.href, 'tel:+919425112233');

  const validPlus = sanitizePhoneToTelHref('+91 751 242 1199');
  assert.ok(validPlus);
  assert.equal(validPlus.href, 'tel:+917512421199');

  // Block fake/placeholder and script payloads
  assert.equal(sanitizePhoneToTelHref('1234567890'), null);
  assert.equal(sanitizePhoneToTelHref('0000000000'), null);
  assert.equal(sanitizePhoneToTelHref('javascript:alert(1)'), null);
  assert.equal(sanitizePhoneToTelHref('tel:9425112233'), null);
});

test('normalizeLocalShopResults sanitizes shop fields, validates tel/maps URLs, and deduplicates', () => {
  const shops = normalizeLocalShopResults(
    {
      shops: [
        {
          name: '<b>Phoolbagh Sabzi Mandi</b>',
          category: 'Vegetable Market',
          locality: 'Phoolbagh',
          distance: '1.1 km away',
          rating: 4.7,
          phone: '+91 751 234 5678',
          mapsUrl: 'javascript:alert(1)',
        },
        {
          name: 'Phoolbagh Sabzi Mandi', // duplicate should be dropped
          category: 'Vegetables & Fruits',
        },
        {
          name: 'Sanchi Parlour City Centre',
          category: 'Dairy & Paneer',
          locality: 'City Centre',
          rating: 4.8,
          phone: 'invalid',
        },
      ],
    },
    'Gwalior',
    'Madhya Pradesh',
    true,
  );

  assert.equal(shops.length, 2);
  assert.equal(shops[0].name, 'Phoolbagh Sabzi Mandi');
  assert.equal(shops[0].category, 'Fresh Sabzi & Fruit Mandi');
  assert.equal(shops[0].telHref, 'tel:+917512345678');
  assert.ok(shops[0].mapsUrl.startsWith('https://www.google.com/maps/search/'));
  assert.equal(shops[0].isLiveGrounded, true);

  assert.equal(shops[1].category, 'Dairy & Paneer Booths');
  assert.equal(shops[1].telHref, null);
});

test('getFallbackLocalShopsForCity covers all 4 requested Indian grocery categories across cities', () => {
  const gwaliorShops = getFallbackLocalShopsForCity(GWALIOR);
  assert.ok(gwaliorShops.length >= 4);
  const categories = new Set(gwaliorShops.map((s) => s.category));
  assert.ok(categories.has('Kirana, Atta, Dal & Masale Stores'));
  assert.ok(categories.has('Fresh Sabzi & Fruit Mandi'));
  assert.ok(categories.has('Dry Fruits & Organic Marts'));
  assert.ok(categories.has('Dairy & Paneer Booths'));
  assert.ok(gwaliorShops.every((s) => s.mapsUrl.startsWith('https://www.google.com/maps/search/')));

  for (const cityName of ['Bhopal', 'Indore', 'Delhi', 'Mumbai', 'Jaipur']) {
    const cityShops = getFallbackLocalShopsForCity({
      label: cityName,
      city: cityName,
      state: 'India',
      region: 'MP',
    });
    const cityCats = new Set(cityShops.map((s) => s.category));
    assert.equal(cityCats.size, 4, `${cityName} should cover all 4 local shop categories`);
  }
});

test('buildWhatsAppOrderMessage and buildWhatsAppOrderHref include items, quantities, and city', () => {
  const msg = buildWhatsAppOrderMessage(SAMPLE_BUY_LIST, GWALIOR, 'Phoolbagh Fresh Sabzi Mandi');
  assert.ok(msg.includes('Phoolbagh Fresh Sabzi Mandi'));
  assert.ok(msg.includes('Gwalior, MP'));
  assert.ok(msg.includes('Malai Paneer'));
  assert.ok(msg.includes('× 2'));
  assert.ok(msg.includes('Indori Poha'));

  const href = buildWhatsAppOrderHref(msg);
  assert.ok(href.startsWith('https://wa.me/?text='));
  assert.ok(decodeURIComponent(href).includes('Gwalior, MP'));
});

test('buildOnlineGroceryPlatformLinks builds pre-populated search URLs for all 7 Indian stores', () => {
  const links = buildOnlineGroceryPlatformLinks(SAMPLE_BUY_LIST);
  assert.equal(links.length, 7);

  const byId = new Map(links.map((l) => [l.id, l]));
  assert.ok(byId.get('blinkit')?.url.startsWith('https://blinkit.com/s/?q='));
  assert.ok(byId.get('bigbasket')?.url.startsWith('https://www.bigbasket.com/ps/?q='));
  assert.ok(byId.get('zepto')?.url.startsWith('https://www.zeptonow.com/search?query='));
  assert.ok(
    byId.get('instamart')?.url.startsWith('https://www.swiggy.com/instamart/search?custom_back=true&query='),
  );
  assert.ok(byId.get('amazon-fresh')?.url.startsWith('https://www.amazon.in/s?k='));
  assert.ok(byId.get('jiomart')?.url.startsWith('https://www.jiomart.com/search/'));
  assert.ok(byId.get('zomato-swiggy')?.url.startsWith('https://www.zomato.com/search?q='));
  // Grocery stores search raw/packaged item; Zomato searches cooked regional dish
  assert.ok(decodeURIComponent(byId.get('blinkit')!.url).includes('Amul Malai Paneer'));
  assert.ok(decodeURIComponent(byId.get('zomato-swiggy')!.url).includes('Indori Poha'));
});
