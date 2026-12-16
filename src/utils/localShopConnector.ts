import type { BuyListItem, FoodEncyclopediaItem, IndianCityOption } from '../types/nutriscan';
import { isSafeHttpsUrl, sanitizePlainText } from './securityGuards.ts';

export type LocalShopCategory =
  | 'Kirana, Atta, Dal & Masale Stores'
  | 'Fresh Sabzi & Fruit Mandi'
  | 'Dry Fruits & Organic Marts'
  | 'Dairy & Paneer Booths';

export const LOCAL_SHOP_CATEGORY_ORDER: LocalShopCategory[] = [
  'Kirana, Atta, Dal & Masale Stores',
  'Fresh Sabzi & Fruit Mandi',
  'Dry Fruits & Organic Marts',
  'Dairy & Paneer Booths',
];

export interface LocalShopItem {
  id: string;
  name: string;
  category: LocalShopCategory;
  locality: string;
  distance: string;
  rating: string;
  phone: string | null;
  telHref: string | null;
  mapsUrl: string;
  isLiveGrounded: boolean;
}

export interface OnlineGroceryPlatformLink {
  id: string;
  name: string;
  etaLabel: string;
  storeType: 'grocery' | 'cooked_meals';
  url: string;
  queryUsed: string;
}

const VALID_SHOP_CATEGORIES: LocalShopCategory[] = [...LOCAL_SHOP_CATEGORY_ORDER];

export function mapShopCategory(raw: unknown): LocalShopCategory {
  if (typeof raw !== 'string') return 'Kirana, Atta, Dal & Masale Stores';
  const cleaned = raw.trim().toLowerCase();
  const exact = VALID_SHOP_CATEGORIES.find((c) => c.toLowerCase() === cleaned);
  if (exact) return exact;

  if (
    cleaned.includes('veg') ||
    cleaned.includes('sabzi') ||
    cleaned.includes('mandi') ||
    cleaned.includes('fruit')
  ) {
    return 'Fresh Sabzi & Fruit Mandi';
  }
  if (
    cleaned.includes('dairy') ||
    cleaned.includes('milk') ||
    cleaned.includes('paneer') ||
    cleaned.includes('amul') ||
    cleaned.includes('sanchi') ||
    cleaned.includes('verka') ||
    cleaned.includes('nandini') ||
    cleaned.includes('mother dairy') ||
    cleaned.includes('sudha')
  ) {
    return 'Dairy & Paneer Booths';
  }
  if (
    cleaned.includes('dry fruit') ||
    cleaned.includes('dry-fruit') ||
    cleaned.includes('dryfruit') ||
    cleaned.includes('organic') ||
    cleaned.includes('nuts')
  ) {
    return 'Dry Fruits & Organic Marts';
  }
  if (
    cleaned.includes('kirana') ||
    cleaned.includes('atta') ||
    cleaned.includes('dal') ||
    cleaned.includes('masal') ||
    cleaned.includes('flour') ||
    cleaned.includes('grocery') ||
    cleaned.includes('chakki') ||
    cleaned.includes('provision') ||
    cleaned.includes('supermarket')
  ) {
    return 'Kirana, Atta, Dal & Masale Stores';
  }
  return 'Kirana, Atta, Dal & Masale Stores';
}

export function sanitizePhoneToTelHref(
  rawPhone: unknown,
): { display: string; href: string } | null {
  if (typeof rawPhone !== 'string') return null;
  const trimmed = rawPhone.trim();
  if (!trimmed || trimmed.length > 24) return null;

  // Reject anything containing letters or URI schemes
  if (/[a-zA-Z:]/.test(trimmed)) return null;

  const hasLeadingPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 13) return null;

  // Reject obvious fake/placeholder numbers (e.g., 0000000000, 1234567890)
  if (/^(\d)\1{7,}$/.test(digits) || digits === '1234567890' || digits === '9876543210') {
    return null;
  }

  const normalized = hasLeadingPlus
    ? `+${digits}`
    : digits.length === 10
      ? `+91${digits}`
      : digits;

  return {
    display: trimmed,
    href: `tel:${normalized}`,
  };
}

export function buildSafeGoogleMapsSearchUrl(shopName: string, city: string, state: string): string {
  const query = sanitizePlainText(`${shopName} ${city} ${state}`, 140);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function normalizeLocalShopResults(
  raw: unknown,
  city: string,
  state: string,
  isLiveGrounded: boolean,
): LocalShopItem[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { shops?: unknown[] }).shops)
      ? (raw as { shops: unknown[] }).shops
      : [];

  const normalized: LocalShopItem[] = [];
  const seenNames = new Set<string>();

  for (let i = 0; i < list.length && normalized.length < 8; i += 1) {
    const entry = list[i];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;

    const name = sanitizePlainText(obj.name ?? obj.shopName, 80);
    if (!name || name.length < 3) continue;
    const dedupKey = name.toLowerCase();
    if (seenNames.has(dedupKey)) continue;
    seenNames.add(dedupKey);

    const category = mapShopCategory(obj.category);
    const locality = sanitizePlainText(obj.locality ?? obj.area ?? obj.address, 60) || city;
    const rawDistance = sanitizePlainText(obj.distance, 24);
    const distance = rawDistance || `${(0.7 + i * 0.5).toFixed(1)} km away`;

    const ratingNum = Number(obj.rating);
    const rating =
      Number.isFinite(ratingNum) && ratingNum >= 3.0 && ratingNum <= 5.0
        ? ratingNum.toFixed(1)
        : '4.6';

    const phoneObj = sanitizePhoneToTelHref(obj.phone ?? obj.phoneNumber);
    const rawMapsUrl = typeof obj.mapsUrl === 'string' ? obj.mapsUrl.trim() : '';
    const mapsUrl =
      isSafeHttpsUrl(rawMapsUrl) && /google\.com\/maps|maps\.app\.goo\.gl/i.test(rawMapsUrl)
        ? rawMapsUrl
        : buildSafeGoogleMapsSearchUrl(name, city, state);

    normalized.push({
      id: `shop_${city.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${i}_${dedupKey
        .replace(/[^a-z0-9]+/g, '_')
        .slice(0, 24)}`,
      name,
      category,
      locality,
      distance,
      rating,
      phone: phoneObj ? phoneObj.display : null,
      telHref: phoneObj ? phoneObj.href : null,
      mapsUrl,
      isLiveGrounded,
    });
  }

  return normalized;
}

function makeCityShop(
  id: string,
  name: string,
  category: LocalShopCategory,
  locality: string,
  distance: string,
  rating: string,
  city: string,
  state: string,
): LocalShopItem {
  return {
    id,
    name,
    category,
    locality,
    distance,
    rating,
    phone: null,
    telHref: null,
    mapsUrl: buildSafeGoogleMapsSearchUrl(name, city, state),
    isLiveGrounded: false,
  };
}

export function getFallbackLocalShopsForCity(city: IndianCityOption): LocalShopItem[] {
  const c = city.city;
  const s = city.state;
  const lower = c.toLowerCase();

  if (lower === 'gwalior') {
    return [
      makeCityShop('fallback_gwalior_kirana', 'Bada Bazar Chakki Atta, Dal & Kirana Store', 'Kirana, Atta, Dal & Masale Stores', 'Maharaj Bada, Lashkar', '0.9 km away', '4.7', c, s),
      makeCityShop('fallback_gwalior_kirana_2', 'City Centre Super Kirana & Spices Emporium', 'Kirana, Atta, Dal & Masale Stores', 'City Centre, Gwalior', '1.3 km away', '4.6', c, s),
      makeCityShop('fallback_gwalior_mandi', 'Phoolbagh Fresh Sabzi & Fruit Mandi', 'Fresh Sabzi & Fruit Mandi', 'Phoolbagh, Lashkar', '1.2 km away', '4.6', c, s),
      makeCityShop('fallback_gwalior_organic', 'Chambal Dry Fruits, Mewas & Organic Mart', 'Dry Fruits & Organic Marts', 'Naya Bazar, Gwalior', '1.4 km away', '4.6', c, s),
      makeCityShop('fallback_gwalior_dairy', 'Sanchi & Amul Dairy & Paneer Booth', 'Dairy & Paneer Booths', 'City Centre, Gwalior', '0.6 km away', '4.8', c, s),
    ];
  }

  if (lower === 'bhopal') {
    return [
      makeCityShop('fallback_bhopal_kirana', 'New Market Atta Chakki, Dal & Kirana Mart', 'Kirana, Atta, Dal & Masale Stores', 'TT Nagar / New Market', '1.0 km away', '4.7', c, s),
      makeCityShop('fallback_bhopal_mandi', 'Bittan Market Fresh Sabzi & Fruit Mandi', 'Fresh Sabzi & Fruit Mandi', 'Arera Colony, Bhopal', '1.3 km away', '4.7', c, s),
      makeCityShop('fallback_bhopal_organic', 'MP Nagar Dry Fruits, Seeds & Organic Store', 'Dry Fruits & Organic Marts', 'MP Nagar Zone II, Bhopal', '1.5 km away', '4.6', c, s),
      makeCityShop('fallback_bhopal_dairy', 'Sanchi Milk & Fresh Paneer Booth', 'Dairy & Paneer Booths', 'Kolar Road / Arera', '0.7 km away', '4.8', c, s),
    ];
  }

  if (lower === 'indore') {
    return [
      makeCityShop('fallback_indore_kirana', 'Siyaganj Kirana, Dal, Atta & Masale Market', 'Kirana, Atta, Dal & Masale Stores', 'Siyaganj, Indore', '1.1 km away', '4.7', c, s),
      makeCityShop('fallback_indore_mandi', 'Choithram Fresh Sabzi & Fruit Mandi', 'Fresh Sabzi & Fruit Mandi', 'Manik Bagh, Indore', '1.6 km away', '4.7', c, s),
      makeCityShop('fallback_indore_organic', 'Vijay Nagar Dry Fruits & Organic Mart', 'Dry Fruits & Organic Marts', 'Vijay Nagar, Indore', '1.2 km away', '4.6', c, s),
      makeCityShop('fallback_indore_dairy', 'Sanchi & Amul Fresh Paneer Parlour', 'Dairy & Paneer Booths', 'Palasia, Indore', '0.8 km away', '4.8', c, s),
    ];
  }

  if (lower === 'delhi' || lower === 'new delhi') {
    return [
      makeCityShop('fallback_delhi_kirana', 'Khari Baoli & Lajpat Atta, Dal, Masale Store', 'Kirana, Atta, Dal & Masale Stores', 'Lajpat Nagar / Old Delhi', '1.1 km away', '4.7', c, s),
      makeCityShop('fallback_delhi_mandi', 'INA & Azadpur Fresh Sabzi & Fruit Mandi', 'Fresh Sabzi & Fruit Mandi', 'INA Market, New Delhi', '1.4 km away', '4.6', c, s),
      makeCityShop('fallback_delhi_organic', 'South Ex Dry Fruits, Nuts & Organic Mart', 'Dry Fruits & Organic Marts', 'South Extension, Delhi', '1.3 km away', '4.7', c, s),
      makeCityShop('fallback_delhi_dairy', 'Mother Dairy & Amul Paneer Booth', 'Dairy & Paneer Booths', 'Safdarjung / Central Delhi', '0.5 km away', '4.8', c, s),
    ];
  }

  if (lower === 'mumbai') {
    return [
      makeCityShop('fallback_mumbai_kirana', 'Dadar Grain, Chakki Atta & Masale Kirana', 'Kirana, Atta, Dal & Masale Stores', 'Dadar West, Mumbai', '0.9 km away', '4.7', c, s),
      makeCityShop('fallback_mumbai_mandi', 'Byculla & Bandra Fresh Sabzi & Fruit Market', 'Fresh Sabzi & Fruit Mandi', 'Bandra West, Mumbai', '1.3 km away', '4.6', c, s),
      makeCityShop('fallback_mumbai_organic', 'Crawford & Juhu Dry Fruits & Organic Mart', 'Dry Fruits & Organic Marts', 'Juhu / Vile Parle, Mumbai', '1.5 km away', '4.7', c, s),
      makeCityShop('fallback_mumbai_dairy', 'Amul & Gokul Fresh Milk & Paneer Booth', 'Dairy & Paneer Booths', 'Andheri West, Mumbai', '0.6 km away', '4.8', c, s),
    ];
  }

  const regionalDairy =
    city.region === 'Punjab'
      ? 'Verka & Amul'
      : city.region === 'South'
        ? 'Nandini & Aavin'
        : city.region === 'Maharashtra'
          ? 'Gokul & Amul'
          : city.region === 'Rajasthan'
            ? 'Saras & Amul'
            : city.region === 'Gujarat'
              ? 'Amul Parlour'
              : city.region === 'UP' || city.region === 'Bihar'
                ? 'Mother Dairy & Sudha'
                : city.region === 'Bengal'
                  ? 'Mother Dairy & Amul'
                  : 'Sanchi & Amul';

  return [
    makeCityShop(
      `fallback_${lower}_kirana`,
      `${c} Main Kirana, Chakki Atta, Dal & Masale Store`,
      'Kirana, Atta, Dal & Masale Stores',
      `Main Bazar, ${c}`,
      '0.9 km away',
      '4.7',
      c,
      s,
    ),
    makeCityShop(
      `fallback_${lower}_mandi`,
      `${c} Main Fresh Sabzi & Fruit Mandi`,
      'Fresh Sabzi & Fruit Mandi',
      `Central Market, ${c}`,
      '1.1 km away',
      '4.6',
      c,
      s,
    ),
    makeCityShop(
      `fallback_${lower}_organic`,
      `${c} Dry Fruits, Nuts & Organic Mart`,
      'Dry Fruits & Organic Marts',
      `Civil Lines, ${c}`,
      '1.5 km away',
      '4.6',
      c,
      s,
    ),
    makeCityShop(
      `fallback_${lower}_dairy`,
      `${regionalDairy} Dairy & Paneer Booth`,
      'Dairy & Paneer Booths',
      `${c} Main Road`,
      '0.7 km away',
      '4.8',
      c,
      s,
    ),
  ];
}

export function buildWhatsAppOrderMessage(
  buyList: BuyListItem[],
  city: IndianCityOption,
  shopName?: string,
): string {
  const header = shopName
    ? `Hello ${sanitizePlainText(shopName, 80)},`
    : 'Hello,';

  if (buyList.length === 0) {
    return `${header}\nI would like to check today's fresh stock availability in ${city.label}.`;
  }

  const lines = buyList.map(
    (item, idx) =>
      `${idx + 1}. ${item.foodName} (${item.regionalName})${
        item.brandName ? ` - ${item.brandName}` : ''
      } × ${item.quantity}`,
  );

  return [
    header,
    `Please share availability & delivery for my HealthNutri AI Buy List (${city.label}):`,
    ...lines,
  ].join('\n');
}

export function buildWhatsAppOrderHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildOnlineGroceryPlatformLinks(
  buyList: BuyListItem[],
  catalog?: FoodEncyclopediaItem[],
): OnlineGroceryPlatformLink[] {
  const rawGroceryItem = buyList.find((item) => item.category !== 'State Foods') ?? buyList[0];
  const cookedMealItem = buyList.find((item) => item.category === 'State Foods') ?? buyList[0];

  const groceryQuery = rawGroceryItem
    ? rawGroceryItem.brandName
      ? `${rawGroceryItem.brandName} ${rawGroceryItem.foodName}`
      : rawGroceryItem.foodName
    : 'fresh vegetables paneer dal';

  const mealQuery = cookedMealItem ? cookedMealItem.foodName : 'healthy Indian thali poha dal';

  // Use catalog lookup if provided only to keep signature extensible
  void catalog;

  return [
    {
      id: 'blinkit',
      name: 'Blinkit',
      etaLabel: '12 mins',
      storeType: 'grocery',
      queryUsed: groceryQuery,
      url: `https://blinkit.com/s/?q=${encodeURIComponent(groceryQuery)}`,
    },
    {
      id: 'bigbasket',
      name: 'BigBasket',
      etaLabel: 'BB Now',
      storeType: 'grocery',
      queryUsed: groceryQuery,
      url: `https://www.bigbasket.com/ps/?q=${encodeURIComponent(groceryQuery)}`,
    },
    {
      id: 'zepto',
      name: 'Zepto',
      etaLabel: '10 mins',
      storeType: 'grocery',
      queryUsed: groceryQuery,
      url: `https://www.zeptonow.com/search?query=${encodeURIComponent(groceryQuery)}`,
    },
    {
      id: 'instamart',
      name: 'Swiggy Instamart',
      etaLabel: '15 mins',
      storeType: 'grocery',
      queryUsed: groceryQuery,
      url: `https://www.swiggy.com/instamart/search?custom_back=true&query=${encodeURIComponent(
        groceryQuery,
      )}`,
    },
    {
      id: 'amazon-fresh',
      name: 'Amazon Fresh',
      etaLabel: '2-hr slot',
      storeType: 'grocery',
      queryUsed: groceryQuery,
      url: `https://www.amazon.in/s?k=${encodeURIComponent(groceryQuery)}`,
    },
    {
      id: 'jiomart',
      name: 'JioMart',
      etaLabel: 'Same day',
      storeType: 'grocery',
      queryUsed: groceryQuery,
      url: `https://www.jiomart.com/search/${encodeURIComponent(groceryQuery)}`,
    },
    {
      id: 'zomato-swiggy',
      name: 'Zomato / Swiggy',
      etaLabel: '30 mins',
      storeType: 'cooked_meals',
      queryUsed: mealQuery,
      url: `https://www.zomato.com/search?q=${encodeURIComponent(mealQuery)}`,
    },
  ];
}
