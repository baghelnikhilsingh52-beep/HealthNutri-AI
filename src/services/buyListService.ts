import type { BuyListItem, FoodEncyclopediaItem, IndianCityOption } from '../types/nutriscan';
import { ALL_INDIA_CITIES, DEFAULT_CITY_OPTION } from '../utils/foodEncyclopediaEngine';

const BUY_LIST_KEY_PREFIX = 'nutriscan_buy_list_v1_';
const SELECTED_CITY_KEY_PREFIX = 'nutriscan_encyclopedia_city_v1_';

export function getBuyListForUser(userId: string): BuyListItem[] {
  try {
    const raw = localStorage.getItem(`${BUY_LIST_KEY_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BuyListItem[]) : [];
  } catch {
    return [];
  }
}

export function saveBuyListForUser(userId: string, items: BuyListItem[]): BuyListItem[] {
  try {
    localStorage.setItem(`${BUY_LIST_KEY_PREFIX}${userId}`, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues
  }
  return items;
}

export function addFoodToBuyList(userId: string, food: FoodEncyclopediaItem): BuyListItem[] {
  const existing = getBuyListForUser(userId);
  const idx = existing.findIndex((i) => i.foodId === food.id);
  if (idx >= 0) {
    const updated = existing.map((item, i) =>
      i === idx ? { ...item, quantity: Math.min(20, item.quantity + 1) } : item,
    );
    return saveBuyListForUser(userId, updated);
  }
  const next: BuyListItem[] = [
    {
      foodId: food.id,
      foodName: food.foodName,
      regionalName: food.regionalName,
      category: food.category,
      brandName: food.brandName,
      isVeg: food.isVeg,
      photoUrl: food.photoUrl,
      quantity: 1,
      unitNote: food.category === 'Packaged & Grocery' ? '1 pack / bottle' : '500g / 1 pack',
      addedAt: new Date().toISOString(),
    },
    ...existing,
  ];
  return saveBuyListForUser(userId, next);
}

export function addMultipleFoodsToBuyList(
  userId: string,
  entries: Array<{ food: FoodEncyclopediaItem; unitNote?: string }>,
): BuyListItem[] {
  const current = [...getBuyListForUser(userId)];
  const nowIso = new Date().toISOString();

  for (const { food, unitNote } of entries) {
    const idx = current.findIndex((i) => i.foodId === food.id);
    if (idx >= 0) {
      current[idx] = {
        ...current[idx],
        quantity: Math.min(20, current[idx].quantity + 1),
        unitNote: unitNote || current[idx].unitNote,
      };
    } else {
      current.unshift({
        foodId: food.id,
        foodName: food.foodName,
        regionalName: food.regionalName,
        category: food.category,
        brandName: food.brandName,
        isVeg: food.isVeg,
        photoUrl: food.photoUrl,
        quantity: 1,
        unitNote:
          unitNote ||
          (food.category === 'Packaged & Grocery' ? '1 pack / bottle' : '500g / 1 pack'),
        addedAt: nowIso,
      });
    }
  }

  return saveBuyListForUser(userId, current);
}

export function updateBuyListItemQuantity(
  userId: string,
  foodId: string,
  delta: number,
): BuyListItem[] {
  const existing = getBuyListForUser(userId);
  const updated = existing
    .map((item) =>
      item.foodId === foodId ? { ...item, quantity: item.quantity + delta } : item,
    )
    .filter((item) => item.quantity > 0);
  return saveBuyListForUser(userId, updated);
}

export function removeBuyListItem(userId: string, foodId: string): BuyListItem[] {
  const existing = getBuyListForUser(userId);
  return saveBuyListForUser(
    userId,
    existing.filter((item) => item.foodId !== foodId),
  );
}

export function clearBuyListForUser(userId: string): BuyListItem[] {
  return saveBuyListForUser(userId, []);
}

export function getSelectedCityForUser(userId: string): IndianCityOption {
  try {
    const saved = localStorage.getItem(`${SELECTED_CITY_KEY_PREFIX}${userId}`);
    if (saved) {
      const match = ALL_INDIA_CITIES.find((c) => c.label === saved);
      if (match) return match;
    }
  } catch {
    // Ignore storage issues
  }
  return DEFAULT_CITY_OPTION; // Default: "Gwalior, MP"
}

export function saveSelectedCityForUser(userId: string, city: IndianCityOption): void {
  try {
    localStorage.setItem(`${SELECTED_CITY_KEY_PREFIX}${userId}`, city.label);
  } catch {
    // Ignore storage issues
  }
}
