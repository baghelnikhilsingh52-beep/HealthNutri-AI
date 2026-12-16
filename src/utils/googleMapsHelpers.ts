import type { IndianCityOption } from '../types/nutriscan';
import { isSafeHttpsUrl, sanitizePlainText } from './securityGuards';

export type NutritionMapCategoryId =
  | 'all_stores'
  | 'kirana'
  | 'mandi'
  | 'organic'
  | 'dairy'
  | 'dietitian';

export interface NutritionMapCategoryOption {
  id: NutritionMapCategoryId;
  label: string;
  shortLabel: string;
  pinColor: string;
  pinBorder: string;
  pinGlyphColor: string;
  searchQueryPrefix: string;
}

export const NUTRITION_MAP_CATEGORIES: NutritionMapCategoryOption[] = [
  {
    id: 'all_stores',
    label: 'All Healthy Food Stores',
    shortLabel: 'All Stores',
    pinColor: '#111827',
    pinBorder: '#030712',
    pinGlyphColor: '#34D399',
    searchQueryPrefix: 'grocery store fresh produce kirana organic market',
  },
  {
    id: 'kirana',
    label: 'Kirana, Atta & Dal',
    shortLabel: 'Kirana & Dal',
    pinColor: '#B45309',
    pinBorder: '#78350F',
    pinGlyphColor: '#FFFFFF',
    searchQueryPrefix: 'kirana grocery store flour mill atta dal',
  },
  {
    id: 'mandi',
    label: 'Fresh Sabzi & Fruit Mandi',
    shortLabel: 'Sabzi Mandi',
    pinColor: '#059669',
    pinBorder: '#065F46',
    pinGlyphColor: '#FFFFFF',
    searchQueryPrefix: 'fresh vegetable fruit market sabzi mandi',
  },
  {
    id: 'organic',
    label: 'Dry Fruits & Organic',
    shortLabel: 'Dry Fruits',
    pinColor: '#7C3AED',
    pinBorder: '#5B21B6',
    pinGlyphColor: '#FFFFFF',
    searchQueryPrefix: 'dry fruits nuts organic health food store',
  },
  {
    id: 'dairy',
    label: 'Dairy & Paneer Booth',
    shortLabel: 'Dairy & Paneer',
    pinColor: '#2563EB',
    pinBorder: '#1E40AF',
    pinGlyphColor: '#FFFFFF',
    searchQueryPrefix: 'fresh milk dairy paneer parlour booth',
  },
  {
    id: 'dietitian',
    label: 'Registered Dietitians & Clinics',
    shortLabel: 'Dietitians (RD)',
    pinColor: '#DC2626',
    pinBorder: '#991B1B',
    pinGlyphColor: '#FFFFFF',
    searchQueryPrefix: 'registered dietitian nutritionist clinic',
  },
];

export interface LatLngLiteral {
  lat: number;
  lng: number;
}

const INDIAN_CITY_COORDS: Record<string, LatLngLiteral> = {
  gwalior: { lat: 26.2183, lng: 78.1828 },
  indore: { lat: 22.7196, lng: 75.8577 },
  bhopal: { lat: 23.2599, lng: 77.4126 },
  jabalpur: { lat: 23.1815, lng: 79.9864 },
  ujjain: { lat: 23.1765, lng: 75.7885 },
  morena: { lat: 26.4947, lng: 77.994 },
  'new delhi': { lat: 28.6139, lng: 77.209 },
  delhi: { lat: 28.6139, lng: 77.209 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  faridabad: { lat: 28.4089, lng: 77.3178 },
  hisar: { lat: 29.1492, lng: 75.7217 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  pune: { lat: 18.5204, lng: 73.8567 },
  nagpur: { lat: 21.1458, lng: 79.0882 },
  nashik: { lat: 19.9975, lng: 73.7898 },
  'chhatrapati sambhajinagar': { lat: 19.8762, lng: 75.3433 },
  panaji: { lat: 15.4909, lng: 73.8278 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  mysuru: { lat: 12.2958, lng: 76.6394 },
  mangaluru: { lat: 12.9141, lng: 74.856 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  madurai: { lat: 9.9252, lng: 78.1198 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  warangal: { lat: 17.9689, lng: 79.5941 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185 },
  vijayawada: { lat: 16.5062, lng: 80.648 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  thiruvananthapuram: { lat: 8.5241, lng: 76.9366 },
  kozhikode: { lat: 11.2588, lng: 75.7804 },
  puducherry: { lat: 11.9416, lng: 79.8083 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  udaipur: { lat: 24.5854, lng: 73.7125 },
  jodhpur: { lat: 26.2389, lng: 73.0243 },
  kota: { lat: 25.2138, lng: 75.8648 },
  ajmer: { lat: 26.4499, lng: 74.6399 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  surat: { lat: 21.1702, lng: 72.8311 },
  vadodara: { lat: 22.3072, lng: 73.1812 },
  rajkot: { lat: 22.3039, lng: 70.8022 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  amritsar: { lat: 31.634, lng: 74.8723 },
  ludhiana: { lat: 30.901, lng: 75.8573 },
  jalandhar: { lat: 31.326, lng: 75.5762 },
  shimla: { lat: 31.1048, lng: 77.1734 },
  srinagar: { lat: 34.0837, lng: 74.7973 },
  jammu: { lat: 32.7266, lng: 74.857 },
  leh: { lat: 34.1526, lng: 77.5771 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  noida: { lat: 28.5355, lng: 77.391 },
  kanpur: { lat: 26.4499, lng: 80.3319 },
  agra: { lat: 27.1767, lng: 78.0081 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
  prayagraj: { lat: 25.4358, lng: 81.8463 },
  meerut: { lat: 28.9845, lng: 77.7064 },
  dehradun: { lat: 30.3165, lng: 78.0322 },
  haldwani: { lat: 29.2183, lng: 79.513 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  siliguri: { lat: 26.7271, lng: 88.3953 },
  bhubaneswar: { lat: 20.2961, lng: 85.8245 },
  cuttack: { lat: 20.4625, lng: 85.883 },
  patna: { lat: 25.5941, lng: 85.1376 },
  gaya: { lat: 24.7914, lng: 85.0002 },
  muzaffarpur: { lat: 26.1209, lng: 85.3647 },
  ranchi: { lat: 23.3441, lng: 85.3096 },
  jamshedpur: { lat: 22.8046, lng: 86.2029 },
  raipur: { lat: 21.2514, lng: 81.6296 },
  bilaspur: { lat: 22.0797, lng: 82.1409 },
  guwahati: { lat: 26.1445, lng: 91.7362 },
  dibrugarh: { lat: 27.4728, lng: 94.912 },
  shillong: { lat: 25.5788, lng: 91.8933 },
  imphal: { lat: 24.817, lng: 93.9368 },
  agartala: { lat: 23.8315, lng: 91.2868 },
  aizawl: { lat: 23.7271, lng: 92.7176 },
  kohima: { lat: 25.6751, lng: 94.1086 },
  itanagar: { lat: 27.0844, lng: 93.6053 },
  gangtok: { lat: 27.3314, lng: 88.6138 },
};

export function resolveCityCoordinates(city?: Pick<IndianCityOption, 'city'> | null): LatLngLiteral {
  const key = city?.city?.trim().toLowerCase() ?? '';
  if (key && INDIAN_CITY_COORDS[key]) {
    return INDIAN_CITY_COORDS[key];
  }
  return INDIAN_CITY_COORDS.gwalior;
}

export function buildNutritionPlaceQuery(
  category: NutritionMapCategoryId,
  cityLabel: string,
  customSearch?: string,
): string {
  const cleanSearch = sanitizePlainText(customSearch ?? '', 80);
  const cleanCity = sanitizePlainText(cityLabel, 60) || 'India';
  if (cleanSearch) {
    return `${cleanSearch} near ${cleanCity}`;
  }
  const cat =
    NUTRITION_MAP_CATEGORIES.find((c) => c.id === category) ?? NUTRITION_MAP_CATEGORIES[0];
  return `${cat.searchQueryPrefix} in ${cleanCity}`;
}

export function isGmpQuotaError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === 'object') {
    const obj = err as { status?: unknown; code?: unknown; message?: unknown };
    if (obj.status === 429 || obj.code === 429) return true;
    const statusStr = String(obj.status ?? obj.code ?? '').toUpperCase();
    if (statusStr === 'RESOURCE_EXHAUSTED' || statusStr === 'OVER_QUERY_LIMIT') {
      return true;
    }
  }
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : JSON.stringify(err);
  return /OverQuotaMapError|QuotaExceededError|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|\b429\b|quota exceeded/i.test(
    msg,
  );
}

export interface NormalizedGooglePlace {
  id: string;
  displayName: string;
  formattedAddress: string;
  position: LatLngLiteral;
  rating: number | null;
  userRatingCount: number | null;
  nationalPhoneNumber: string | null;
  telHref: string | null;
  googleMapsURI: string;
  businessStatus: string | null;
  attributions: Array<{ provider: string; providerURI: string | null }>;
}

export function extractLatLngLiteral(location: unknown): LatLngLiteral | null {
  if (!location || typeof location !== 'object') return null;
  const obj = location as {
    lat?: number | (() => number);
    lng?: number | (() => number);
    toJSON?: () => { lat: number; lng: number };
  };
  if (typeof obj.toJSON === 'function') {
    const json = obj.toJSON();
    if (Number.isFinite(json.lat) && Number.isFinite(json.lng)) {
      return { lat: json.lat, lng: json.lng };
    }
  }
  const lat = typeof obj.lat === 'function' ? obj.lat() : obj.lat;
  const lng = typeof obj.lng === 'function' ? obj.lng() : obj.lng;
  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    return { lat, lng };
  }
  return null;
}

export function normalizeGooglePlaceResult(
  rawPlace: unknown,
  fallbackIndex = 0,
): NormalizedGooglePlace | null {
  if (!rawPlace || typeof rawPlace !== 'object') return null;
  const place = rawPlace as Record<string, unknown>;
  const position = extractLatLngLiteral(place.location);
  if (!position) return null;

  const displayName =
    sanitizePlainText(place.displayName, 90) || `Verified Place #${fallbackIndex + 1}`;
  const formattedAddress =
    sanitizePlainText(place.formattedAddress, 140) || 'Address available on Google Maps';

  const id =
    typeof place.id === 'string' && place.id.trim()
      ? place.id.trim()
      : `gmp_place_${fallbackIndex}_${position.lat.toFixed(5)}_${position.lng.toFixed(5)}`;

  const ratingRaw = Number(place.rating);
  const rating =
    Number.isFinite(ratingRaw) && ratingRaw >= 1 && ratingRaw <= 5 ? ratingRaw : null;

  const countRaw = Number(place.userRatingCount);
  const userRatingCount =
    Number.isFinite(countRaw) && countRaw >= 0 ? Math.round(countRaw) : null;

  const rawPhone =
    typeof place.nationalPhoneNumber === 'string' ? place.nationalPhoneNumber.trim() : '';
  const phoneDigits = rawPhone.replace(/\D/g, '');
  const telHref =
    phoneDigits.length >= 8 && phoneDigits.length <= 13
      ? `tel:${rawPhone.startsWith('+') ? `+${phoneDigits}` : phoneDigits}`
      : null;

  const rawUri = typeof place.googleMapsURI === 'string' ? place.googleMapsURI.trim() : '';
  const googleMapsURI = isSafeHttpsUrl(rawUri)
    ? rawUri
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${displayName} ${formattedAddress}`,
      )}`;

  const rawAttributions = Array.isArray(place.attributions) ? place.attributions : [];
  const attributions = rawAttributions
    .map((attr) => {
      if (!attr || typeof attr !== 'object') return null;
      const a = attr as { provider?: unknown; providerURI?: unknown };
      const provider = sanitizePlainText(a.provider, 80);
      if (!provider) return null;
      const providerURI =
        typeof a.providerURI === 'string' && isSafeHttpsUrl(a.providerURI)
          ? a.providerURI
          : null;
      return { provider, providerURI };
    })
    .filter((x): x is { provider: string; providerURI: string | null } => Boolean(x));

  return {
    id,
    displayName,
    formattedAddress,
    position,
    rating,
    userRatingCount,
    nationalPhoneNumber: rawPhone || null,
    telHref,
    googleMapsURI,
    businessStatus:
      typeof place.businessStatus === 'string' ? place.businessStatus : null,
    attributions,
  };
}

export function formatDistanceKm(from: LatLngLiteral, to: LatLngLiteral): string {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(from.lat)) *
      Math.cos(toRad(to.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const km = R * c;
  if (!Number.isFinite(km)) return '';
  if (km < 1) return `${Math.max(50, Math.round(km * 1000))} m`;
  return `${km.toFixed(1)} km`;
}
