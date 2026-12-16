import type { AiCoachGroundingSource, FoodEncyclopediaItem } from '../types/nutriscan';
import {
  fetchCachedEncyclopediaFoodsFromFirestore,
  saveEncyclopediaFoodToFirestore,
} from './firebase';

const LOCAL_AI_FOODS_KEY = 'nutriscan_encyclopedia_ai_cache_v1';

export function getLocalCachedEncyclopediaFoods(): FoodEncyclopediaItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_AI_FOODS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FoodEncyclopediaItem[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalCachedEncyclopediaFood(item: FoodEncyclopediaItem): FoodEncyclopediaItem[] {
  const existing = getLocalCachedEncyclopediaFoods();
  const filtered = existing.filter(
    (entry) =>
      entry.id !== item.id &&
      entry.foodName.trim().toLowerCase() !== item.foodName.trim().toLowerCase(),
  );
  const next = [{ ...item, isLiveFetched: true }, ...filtered].slice(0, 150);
  try {
    localStorage.setItem(LOCAL_AI_FOODS_KEY, JSON.stringify(next));
  } catch {
    // Ignore localStorage quota failures
  }
  return next;
}

export async function hydrateCachedEncyclopediaFoods(): Promise<FoodEncyclopediaItem[]> {
  const localItems = getLocalCachedEncyclopediaFoods();
  const remoteItems = await fetchCachedEncyclopediaFoodsFromFirestore();
  if (remoteItems.length === 0) return localItems;

  const byId = new Map<string, FoodEncyclopediaItem>();
  for (const item of [...remoteItems, ...localItems]) {
    if (!byId.has(item.id)) {
      byId.set(item.id, { ...item, isLiveFetched: true });
    }
  }
  const merged = Array.from(byId.values()).slice(0, 150);
  try {
    localStorage.setItem(LOCAL_AI_FOODS_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage issues
  }
  return merged;
}

export interface LiveEncyclopediaLookupResult {
  item: FoodEncyclopediaItem;
  grounded: boolean;
  sources: AiCoachGroundingSource[];
}

export async function lookupLiveEncyclopediaFood(
  query: string,
  regionHint: string,
  userId?: string,
): Promise<LiveEncyclopediaLookupResult> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (userId) {
    headers['x-nutriscan-user'] = userId;
  }

  const res = await fetch('/api/encyclopedia-lookup', {
    method: 'POST',
    headers,
    body: JSON.stringify({ query: query.trim(), regionHint }),
  });

  let data: {
    item?: FoodEncyclopediaItem;
    grounded?: boolean;
    sources?: AiCoachGroundingSource[];
    error?: string;
  } = {};
  try {
    data = (await res.json()) as typeof data;
  } catch {
    // Handle non-JSON responses gracefully
  }

  if (!res.ok || !data.item) {
    throw new Error(
      data.error || 'Live ICMR-NIN lookup failed — please check your connection or retry.',
    );
  }

  const normalizedQuery = query.trim().toLowerCase();
  const existingAliases = Array.isArray(data.item.searchAliases) ? data.item.searchAliases : [];
  const mergedAliases =
    normalizedQuery && !existingAliases.some((alias) => alias.toLowerCase() === normalizedQuery)
      ? [...existingAliases, normalizedQuery]
      : existingAliases;

  const savedItem: FoodEncyclopediaItem = {
    ...data.item,
    searchAliases: mergedAliases,
    isLiveFetched: true,
  };
  saveLocalCachedEncyclopediaFood(savedItem);
  // Fire-and-forget Firestore shared cache persistence (non-blocking)
  void saveEncyclopediaFoodToFirestore(savedItem);

  return {
    item: savedItem,
    grounded: Boolean(data.grounded),
    sources: Array.isArray(data.sources) ? data.sources : [],
  };
}
