import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NUTRITION_MAP_CATEGORIES,
  buildNutritionPlaceQuery,
  formatDistanceKm,
  isGmpQuotaError,
  normalizeGooglePlaceResult,
  resolveCityCoordinates,
} from './googleMapsHelpers';

test('resolveCityCoordinates maps Indian cities accurately and falls back safely', () => {
  const gwalior = resolveCityCoordinates({ city: 'Gwalior' });
  assert.ok(gwalior.lat > 26 && gwalior.lng > 78);

  const bengaluru = resolveCityCoordinates({ city: 'Bengaluru' });
  assert.ok(bengaluru.lat > 12 && bengaluru.lat < 14);

  const fallback = resolveCityCoordinates(null);
  assert.deepEqual(fallback, gwalior);
});

test('buildNutritionPlaceQuery constructs clean category and custom search queries', () => {
  assert.equal(NUTRITION_MAP_CATEGORIES.length, 6);
  const dietQuery = buildNutritionPlaceQuery('dietitian', 'Bhopal, MP');
  assert.match(dietQuery, /registered dietitian/i);
  assert.match(dietQuery, /Bhopal, MP/);

  const customQuery = buildNutritionPlaceQuery('mandi', 'Gwalior, MP', 'Phoolbagh sabzi');
  assert.equal(customQuery, 'Phoolbagh sabzi near Gwalior, MP');
});

test('isGmpQuotaError detects quota exhaustion without false positives', () => {
  assert.equal(isGmpQuotaError(new Error('OverQuotaMapError: daily limit')), true);
  assert.equal(isGmpQuotaError({ status: 429 }), true);
  assert.equal(isGmpQuotaError({ status: 'RESOURCE_EXHAUSTED' }), true);
  assert.equal(isGmpQuotaError({ code: 'OVER_QUERY_LIMIT' }), true);

  // No false positives for empty results or generic errors
  assert.equal(isGmpQuotaError(null), false);
  assert.equal(isGmpQuotaError(new Error('ZERO_RESULTS')), false);
  assert.equal(isGmpQuotaError({ status: 404, message: 'Place not found' }), false);
  assert.equal(isGmpQuotaError(new Error('Network offline')), false);
});

test('normalizeGooglePlaceResult extracts LatLng methods, sanitizes URI, and formats distance', () => {
  const normalized = normalizeGooglePlaceResult({
    id: 'ChIJ123',
    displayName: 'Bada Organic & Dry Fruits',
    formattedAddress: 'Maharaj Bada, Gwalior, MP',
    location: {
      lat: () => 26.2124,
      lng: () => 78.1772,
    },
    rating: 4.6,
    userRatingCount: 128,
    nationalPhoneNumber: '+91 98260 12345',
    googleMapsURI: 'https://maps.google.com/?cid=12345',
    businessStatus: 'OPERATIONAL',
    attributions: [{ provider: 'Google', providerURI: 'https://google.com' }],
  });

  assert.ok(normalized);
  assert.equal(normalized.id, 'ChIJ123');
  assert.equal(normalized.position.lat, 26.2124);
  assert.equal(normalized.telHref, 'tel:+919826012345');
  assert.equal(normalized.googleMapsURI, 'https://maps.google.com/?cid=12345');

  const dist = formatDistanceKm({ lat: 26.2183, lng: 78.1828 }, normalized.position);
  assert.match(dist, /m$|km$/);

  // Unsafe javascript: URI gets replaced with safe HTTPS maps search URL
  const unsafe = normalizeGooglePlaceResult({
    id: 'unsafe1',
    displayName: 'Test Dairy',
    formattedAddress: 'Gwalior',
    location: { lat: 26.21, lng: 78.18 },
    googleMapsURI: 'javascript:alert(1)',
  });
  assert.ok(unsafe);
  assert.ok(unsafe.googleMapsURI.startsWith('https://www.google.com/maps/search/'));
});
