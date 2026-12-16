import type { AiCoachGroundingSource, IndianCityOption } from '../types/nutriscan';
import {
  buildCityPriceDocId,
  buildCitySlug,
  computeRunningCommunityAverage,
  sanitizeMarketRatesMap,
  type CityGroceryPriceOverride,
} from '../utils/affordableProteinEngine';
import {
  getBaselineCityGroceryIntelligence,
  sanitizeLiveCityGroceryIntelligence,
  type CityGroceryIntelligence,
} from '../utils/cityGroceryBudgetEngine';
import {
  fetchCityGroceryPricesFromFirestore,
  upsertCityGroceryPriceToFirestore,
} from './firebase';

const STORAGE_KEY_PREFIX = 'nutriscan_city_grocery_prices_v1_';
const CITY_INTEL_CACHE_PREFIX = 'nutriscan_city_grocery_intel_v1_';

function readCityPricesFromLocal(
  citySlug: string,
): Record<string, CityGroceryPriceOverride> {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${citySlug}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CityGroceryPriceOverride>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed;
  } catch {
    return {};
  }
}

function writeCityPricesToLocal(
  citySlug: string,
  map: Record<string, CityGroceryPriceOverride>,
): void {
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${citySlug}`, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Returns locally cached city grocery price overrides immediately for zero-latency render.
 */
export function getLocalCityGroceryPrices(
  city: IndianCityOption,
): Record<string, CityGroceryPriceOverride> {
  return readCityPricesFromLocal(buildCitySlug(city.label));
}

/**
 * Hydrates crowdsourced city grocery prices from Firestore and merges with local cache.
 */
export async function hydrateCityGroceryPrices(
  city: IndianCityOption,
): Promise<Record<string, CityGroceryPriceOverride>> {
  const citySlug = buildCitySlug(city.label);
  const localMap = readCityPricesFromLocal(citySlug);
  const remoteList = await fetchCityGroceryPricesFromFirestore(citySlug);
  if (remoteList.length === 0) return localMap;

  const merged: Record<string, CityGroceryPriceOverride> = { ...localMap };
  for (const remote of remoteList) {
    const existing = merged[remote.itemId];
    if (
      !existing ||
      remote.contributorCount >= existing.contributorCount ||
      remote.updatedAtIso > existing.updatedAtIso
    ) {
      merged[remote.itemId] = {
        docId: remote.docId,
        citySlug: remote.citySlug,
        cityLabel: remote.cityLabel,
        itemId: remote.itemId,
        pricePer100Inr: remote.pricePer100Inr,
        contributorCount: remote.contributorCount,
        source: remote.source,
        updatedAtIso: remote.updatedAtIso,
        updatedByUid: remote.updatedByUid,
      };
    }
  }

  writeCityPricesToLocal(citySlug, merged);
  return merged;
}

/**
 * Submits a user-verified local mandi/shop price for a specific food in the active city.
 * Updates localStorage immediately and syncs to Firestore `city_grocery_prices` asynchronously.
 */
export async function submitCommunityLocalPrice(params: {
  city: IndianCityOption;
  itemId: string;
  submittedPricePer100Inr: number;
  userId?: string;
}): Promise<{
  updatedMap: Record<string, CityGroceryPriceOverride>;
  record: CityGroceryPriceOverride;
  syncedToCloud: boolean;
}> {
  const citySlug = buildCitySlug(params.city.label);
  const docId = buildCityPriceDocId(params.city.label, params.itemId);
  const currentMap = readCityPricesFromLocal(citySlug);
  const existing = currentMap[params.itemId];

  const averaged = computeRunningCommunityAverage(
    existing && existing.source === 'community' ? existing.pricePer100Inr : null,
    existing && existing.source === 'community' ? existing.contributorCount : 0,
    params.submittedPricePer100Inr,
  );

  const nowIso = new Date().toISOString();
  const record: CityGroceryPriceOverride = {
    docId,
    citySlug,
    cityLabel: `${params.city.city}, ${params.city.state}`,
    itemId: params.itemId,
    pricePer100Inr: averaged.pricePer100Inr,
    contributorCount: averaged.contributorCount,
    source: 'community',
    updatedAtIso: nowIso,
    updatedByUid: params.userId,
  };

  const updatedMap: Record<string, CityGroceryPriceOverride> = {
    ...currentMap,
    [params.itemId]: record,
  };
  writeCityPricesToLocal(citySlug, updatedMap);

  const syncedToCloud = await upsertCityGroceryPriceToFirestore({
    docId: record.docId,
    citySlug: record.citySlug,
    cityLabel: record.cityLabel,
    itemId: record.itemId,
    pricePer100Inr: record.pricePer100Inr,
    contributorCount: record.contributorCount,
    source: 'community',
    updatedAtIso: record.updatedAtIso,
  });

  return { updatedMap, record, syncedToCloud };
}

export interface RefreshMarketRatesResult {
  updatedMap: Record<string, CityGroceryPriceOverride>;
  updatedCount: number;
  grounded: boolean;
  sources: AiCoachGroundingSource[];
  updatedAtIso: string;
  note?: string;
}

/**
 * Calls `/api/market-protein-rates` (`gemini-2.5-flash` + Google Search grounding) to refresh
 * current Indian retail & mandi protein prices for the selected city, saving locally & to Firestore.
 */
export async function refreshCityMarketRates(
  city: IndianCityOption,
  userId?: string,
): Promise<RefreshMarketRatesResult> {
  const res = await fetch('/api/market-protein-rates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      city: city.city,
      state: city.state,
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    rates?: unknown;
    grounded?: boolean;
    sources?: AiCoachGroundingSource[];
    updatedAtIso?: string;
    note?: string;
    error?: string;
  };

  if (!res.ok) {
    throw new Error(
      payload.error || 'Could not refresh live market rates right now. Please retry.',
    );
  }

  const sanitizedRates = sanitizeMarketRatesMap(payload.rates);
  const citySlug = buildCitySlug(city.label);
  const currentMap = readCityPricesFromLocal(citySlug);
  const nowIso = payload.updatedAtIso || new Date().toISOString();
  const nextMap: Record<string, CityGroceryPriceOverride> = { ...currentMap };

  let updatedCount = 0;
  const syncTasks: Array<Promise<boolean>> = [];

  for (const [itemId, pricePer100Inr] of Object.entries(sanitizedRates)) {
    const docId = buildCityPriceDocId(city.label, itemId);
    const prev = nextMap[itemId];
    const record: CityGroceryPriceOverride = {
      docId,
      citySlug,
      cityLabel: `${city.city}, ${city.state}`,
      itemId,
      pricePer100Inr,
      contributorCount: prev ? Math.max(1, prev.contributorCount) : 1,
      source: 'market_ai',
      updatedAtIso: nowIso,
      updatedByUid: userId,
    };
    nextMap[itemId] = record;
    updatedCount += 1;

    syncTasks.push(
      upsertCityGroceryPriceToFirestore({
        docId: record.docId,
        citySlug: record.citySlug,
        cityLabel: record.cityLabel,
        itemId: record.itemId,
        pricePer100Inr: record.pricePer100Inr,
        contributorCount: record.contributorCount,
        source: 'market_ai',
        updatedAtIso: record.updatedAtIso,
      }),
    );
  }

  writeCityPricesToLocal(citySlug, nextMap);
  void Promise.allSettled(syncTasks);

  return {
    updatedMap: nextMap,
    updatedCount,
    grounded: Boolean(payload.grounded),
    sources: Array.isArray(payload.sources) ? payload.sources.slice(0, 4) : [],
    updatedAtIso: nowIso,
    note: payload.note,
  };
}

/**
 * Returns locally cached live city grocery intelligence if available, otherwise instant regional baseline.
 */
export function getInitialCityGroceryIntelligence(
  city: IndianCityOption,
): CityGroceryIntelligence {
  const baseline = getBaselineCityGroceryIntelligence(city);
  const key = `${CITY_INTEL_CACHE_PREFIX}${buildCitySlug(city.label)}_${baseline.season.toLowerCase()}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return baseline;
    const parsed = JSON.parse(raw) as CityGroceryIntelligence;
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray(parsed.dairyItems) &&
      parsed.dairyItems.length > 0 &&
      parsed.season === baseline.season
    ) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return baseline;
}

export interface LiveCityGroceryResult {
  intelligence: CityGroceryIntelligence;
  grounded: boolean;
  sources: AiCoachGroundingSource[];
}

/**
 * Calls POST /api/city-grocery-intelligence (gemini-2.5-flash + googleSearch grounding)
 * and persists the sanitized city dashboard to localStorage.
 */
export async function refreshLiveCityGroceryIntelligence(
  city: IndianCityOption,
): Promise<LiveCityGroceryResult> {
  const baseline = getBaselineCityGroceryIntelligence(city);
  const res = await fetch('/api/city-grocery-intelligence', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      city: city.city,
      state: city.state,
      season: baseline.season,
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    data?: unknown;
    grounded?: boolean;
    sources?: AiCoachGroundingSource[];
    error?: string;
  };

  if (!res.ok) {
    throw new Error(
      payload.error || 'Could not refresh live city grocery intel right now.',
    );
  }

  const grounded = Boolean(payload.grounded);
  const sanitized = sanitizeLiveCityGroceryIntelligence(payload.data, baseline, grounded);
  const key = `${CITY_INTEL_CACHE_PREFIX}${buildCitySlug(city.label)}_${baseline.season.toLowerCase()}`;
  try {
    localStorage.setItem(key, JSON.stringify(sanitized));
  } catch {
    // Ignore quota errors
  }

  return {
    intelligence: sanitized,
    grounded,
    sources: Array.isArray(payload.sources) ? payload.sources.slice(0, 4) : [],
  };
}

