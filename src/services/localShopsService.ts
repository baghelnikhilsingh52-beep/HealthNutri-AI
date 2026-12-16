import type { IndianCityOption } from '../types/nutriscan';
import {
  getFallbackLocalShopsForCity,
  type LocalShopItem,
} from '../utils/localShopConnector';

const LOCAL_SHOPS_CACHE_KEY = 'nutriscan_local_shops_cache_v2';

interface CachedCityShops {
  shops: LocalShopItem[];
  grounded: boolean;
  cachedAt: number;
}

const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function readShopsCache(): Record<string, CachedCityShops> {
  try {
    const raw = localStorage.getItem(LOCAL_SHOPS_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, CachedCityShops>) : {};
  } catch {
    return {};
  }
}

function writeShopsCache(cityKey: string, entry: CachedCityShops): void {
  try {
    const cache = readShopsCache();
    cache[cityKey] = entry;
    localStorage.setItem(LOCAL_SHOPS_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

export interface LocalShopsLookupResult {
  shops: LocalShopItem[];
  sourceMode: 'live_google' | 'city_directory';
  grounded: boolean;
}

export function getCachedOrFallbackLocalShops(city: IndianCityOption): LocalShopsLookupResult {
  const key = city.label.toLowerCase();
  const cached = readShopsCache()[key];
  if (
    cached &&
    Array.isArray(cached.shops) &&
    cached.shops.length > 0 &&
    Date.now() - cached.cachedAt < CACHE_TTL_MS
  ) {
    return {
      shops: cached.shops,
      sourceMode: cached.grounded ? 'live_google' : 'city_directory',
      grounded: cached.grounded,
    };
  }
  return {
    shops: getFallbackLocalShopsForCity(city),
    sourceMode: 'city_directory',
    grounded: false,
  };
}

export async function fetchLocalShopsForCity(
  city: IndianCityOption,
  userId?: string,
  forceRefresh = false,
): Promise<LocalShopsLookupResult> {
  const key = city.label.toLowerCase();
  if (!forceRefresh) {
    const cached = readShopsCache()[key];
    if (
      cached &&
      Array.isArray(cached.shops) &&
      cached.shops.length > 0 &&
      Date.now() - cached.cachedAt < CACHE_TTL_MS
    ) {
      return {
        shops: cached.shops,
        sourceMode: 'live_google',
        grounded: cached.grounded,
      };
    }
  }

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (userId) {
      headers['x-nutriscan-user'] = userId;
    }

    const res = await fetch('/api/local-shops-lookup', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        city: city.city,
        state: city.state,
        region: city.region,
      }),
    });

    if (!res.ok) {
      return {
        shops: getFallbackLocalShopsForCity(city),
        sourceMode: 'city_directory',
        grounded: false,
      };
    }

    const data = (await res.json()) as {
      shops?: LocalShopItem[];
      grounded?: boolean;
    };

    if (Array.isArray(data.shops) && data.shops.length > 0) {
      const grounded = Boolean(data.grounded);
      writeShopsCache(key, {
        shops: data.shops,
        grounded,
        cachedAt: Date.now(),
      });
      return {
        shops: data.shops,
        sourceMode: 'live_google',
        grounded,
      };
    }
  } catch {
    // Offline or sandbox network fallback
  }

  return {
    shops: getFallbackLocalShopsForCity(city),
    sourceMode: 'city_directory',
    grounded: false,
  };
}
