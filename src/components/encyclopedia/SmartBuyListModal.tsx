import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useUsageQuota } from '../../contexts/UsageQuotaContext';
import {
  fetchLocalShopsForCity,
  getCachedOrFallbackLocalShops,
} from '../../services/localShopsService';
import type {
  BuyListItem,
  FoodEncyclopediaItem,
  IndianCityOption,
} from '../../types/nutriscan';
import { computeBuyListNutritionTotals } from '../../utils/encyclopediaLookupHelpers';
import {
  evaluateBuyListItemRisk,
  type UserFoodRiskProfile,
} from '../../utils/foodRiskAnalyzerEngine';
import {
  LOCAL_SHOP_CATEGORY_ORDER,
  buildOnlineGroceryPlatformLinks,
  buildWhatsAppOrderHref,
  buildWhatsAppOrderMessage,
  type LocalShopItem,
} from '../../utils/localShopConnector';
import { NutritionLocatorMapCard } from '../maps/NutritionLocatorMapCard';
import { CATEGORY_FALLBACK_PHOTO } from './foodCategoryImages';

interface SmartBuyListModalProps {
  accountId: string;
  buyList: BuyListItem[];
  catalog: FoodEncyclopediaItem[];
  selectedCity: IndianCityOption;
  riskProfile?: UserFoodRiskProfile;
  onClose: () => void;
  onOpenCityPicker: () => void;
  onUpdateQty: (foodId: string, delta: number) => void;
  onRemoveItem: (foodId: string) => void;
  onClearAll: () => void;
  onNotify: (msg: string) => void;
}

function BuyItemThumb({ entry }: { entry: BuyListItem }) {
  const fallback = CATEGORY_FALLBACK_PHOTO[entry.category];
  const [src, setSrc] = useState(entry.photoUrl || fallback);

  useEffect(() => {
    setSrc(entry.photoUrl || fallback);
  }, [entry.foodId, entry.photoUrl, fallback]);

  return (
    <img
      src={src}
      alt={entry.foodName}
      referrerPolicy="no-referrer"
      onError={() => {
        if (src !== fallback) setSrc(fallback);
      }}
      className="w-11 h-11 rounded-[12px] object-cover border border-[#E5E7EB] shrink-0 bg-[#F3F4F6]"
    />
  );
}

export function SmartBuyListModal({
  accountId,
  buyList,
  catalog,
  selectedCity,
  riskProfile,
  onClose,
  onOpenCityPicker,
  onUpdateQty,
  onRemoveItem,
  onClearAll,
  onNotify,
}: SmartBuyListModalProps) {
  const { getQuota, tryConsumeCounter, showUpgradePrompt } = useUsageQuota();
  const localQuota = getQuota('localShopsUsed');
  const onlineQuota = getQuota('onlineShopsUsed');
  const [activeTab, setActiveTab] = useState<'local' | 'online'>('local');
  const [copiedList, setCopiedList] = useState(false);

  // Live Google-grounded local shops with instant cached/city-directory baseline
  const [localShops, setLocalShops] = useState<LocalShopItem[]>(
    () => getCachedOrFallbackLocalShops(selectedCity).shops,
  );
  const [shopsSourceMode, setShopsSourceMode] = useState<'live_google' | 'city_directory'>(
    () => getCachedOrFallbackLocalShops(selectedCity).sourceMode,
  );
  const [loadingShops, setLoadingShops] = useState(false);
  const [showInteractiveMap, setShowInteractiveMap] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const initial = getCachedOrFallbackLocalShops(selectedCity);
    setLocalShops(initial.shops);
    setShopsSourceMode(initial.sourceMode);

    setLoadingShops(true);
    void fetchLocalShopsForCity(selectedCity, accountId, false).then((result) => {
      if (cancelled) return;
      setLocalShops(result.shops);
      setShopsSourceMode(result.sourceMode);
      setLoadingShops(false);
    });

    return () => {
      cancelled = true;
    };
  }, [selectedCity, accountId]);

  const handleRefreshLocalShops = async () => {
    if (loadingShops) return;
    setLoadingShops(true);
    const result = await fetchLocalShopsForCity(selectedCity, accountId, true);
    setLocalShops(result.shops);
    setShopsSourceMode(result.sourceMode);
    setLoadingShops(false);
    onNotify(
      result.sourceMode === 'live_google'
        ? `Updated live local shops for ${selectedCity.city}`
        : `Showing verified local directory for ${selectedCity.city}`,
    );
  };

  const totals = useMemo(
    () => computeBuyListNutritionTotals(buyList, catalog),
    [buyList, catalog],
  );

  const itemRiskMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateBuyListItemRisk>>();
    if (!riskProfile) return map;
    for (const entry of buyList) {
      map.set(entry.foodId, evaluateBuyListItemRisk(entry, catalog, riskProfile));
    }
    return map;
  }, [buyList, catalog, riskProfile]);

  const conflictingItemsCount = useMemo(() => {
    let count = 0;
    itemRiskMap.forEach((risk) => {
      if (risk.hasRisk) count += 1;
    });
    return count;
  }, [itemRiskMap]);

  const onlinePlatforms = useMemo(
    () => buildOnlineGroceryPlatformLinks(buyList, catalog),
    [buyList, catalog],
  );

  const fullGroceryCopyText = useMemo(
    () => buildWhatsAppOrderMessage(buyList, selectedCity),
    [buyList, selectedCity],
  );

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  const handleCopyFullList = async () => {
    if (buyList.length === 0) return;
    const ok = await copyTextToClipboard(fullGroceryCopyText);
    if (ok) {
      setCopiedList(true);
      onNotify('Full grocery list copied to clipboard!');
      setTimeout(() => setCopiedList(false), 1800);
    } else {
      onNotify('Clipboard copy not available on this browser');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#ECEEF2]/95 flex justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-buy-list-title"
      data-testid="encyclopedia-buy-list-drawer"
    >
      <div className="w-full max-w-[430px] h-full bg-[#F8F9FA] flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-[#E5E7EB]">
        {/* STICKY PURE-WHITE TOP BAR */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Food Encyclopedia"
              data-testid="buylist-back-btn"
              className="w-9 h-9 rounded-full bg-white border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h1
              id="smart-buy-list-title"
              className="font-display font-bold text-[18px] text-[#111827] tracking-tight whitespace-nowrap truncate"
            >
              Smart Buy List
            </h1>
          </div>

          <button
            type="button"
            onClick={onOpenCityPicker}
            data-testid="buylist-city-btn"
            className="h-8 px-3 rounded-full bg-white border border-[#E5E7EB] hover:border-[#9CA3AF] text-[#111827] text-[12px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
            <span className="max-w-[130px] truncate">{selectedCity.label}</span>
            <ChevronDown className="w-3 h-3 text-[#6B7280] shrink-0" />
          </button>
        </header>

        {/* SCROLLABLE BODY */}
        <main className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* 1. SELECTED BUY LIST CART & COMBINED NUTRITION SUMMARY CARD */}
          <section
            data-testid="buylist-summary-card"
            className="bg-white rounded-[22px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.03)] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                data-testid="buylist-summary-title"
                className="font-display font-bold text-[15px] text-[#111827]"
              >
                Selected Buy List ({totals.totalItems}{' '}
                {totals.totalItems === 1 ? 'Item' : 'Items'})
              </h2>
              {buyList.length > 0 && (
                <span
                  data-testid="buylist-veg-badge"
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${
                    totals.allVeg
                      ? 'bg-[#ECFDF5] text-[#065F46]'
                      : 'bg-[#FEF2F2] text-[#B91C1C]'
                  }`}
                >
                  {totals.allVeg ? '100% Veg' : 'Veg & Non-Veg'}
                </span>
              )}
            </div>

            {buyList.length === 0 ? (
              <div className="py-7 text-center space-y-2">
                <div className="w-11 h-11 rounded-full bg-[#F3F4F6] text-[#6B7280] flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <p className="font-display font-bold text-[14.5px] text-[#111827]">
                  Your Smart Buy List is empty
                </p>
                <p className="text-[12px] text-[#6B7280] max-w-[260px] mx-auto">
                  Tap <strong>+ Buy</strong> on any vegetable, fruit, dry fruit, or grocery brand
                  in the encyclopedia to build your order.
                </p>
              </div>
            ) : (
              <>
                {/* 5 Combined Nutrition Pills: Protein, Carbs, Fat, Sugar, Energy (kcal) */}
                <div
                  data-testid="buylist-nutrition-totals"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <span className="rounded-full bg-[#FEF2F2] text-[#B91C1C] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
                    {totals.protein}g Protein
                  </span>
                  <span className="rounded-full bg-[#FFFBEB] text-[#B45309] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
                    {totals.carbs}g Carbs
                  </span>
                  <span className="rounded-full bg-[#EFF6FF] text-[#1D4ED8] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
                    {totals.totalFat}g Fat
                  </span>
                  <span className="rounded-full bg-[#F5F3FF] text-[#6D28D9] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
                    {totals.totalSugar}g Sugar
                  </span>
                  <span className="rounded-full bg-[#F3F4F6] text-[#111827] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
                    {totals.calories.toLocaleString('en-IN')} kcal
                  </span>
                </div>

                {/* Subtle Pre-Order Allergy / Caution Guard Summary */}
                {conflictingItemsCount > 0 && (
                  <div
                    role="status"
                    data-testid="buylist-guard-summary"
                    className="rounded-[14px] bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 flex items-start gap-2 text-[11.5px] text-[#92400E]"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
                    <span>
                      <strong>
                        {conflictingItemsCount}{' '}
                        {conflictingItemsCount === 1 ? 'item' : 'items'}
                      </strong>{' '}
                      flagged against your saved allergy or dietary guards — review badges below
                      before ordering.
                    </span>
                  </div>
                )}

                {/* Selected Item Rows with Quantity Stepper & Remove */}
                <div className="flex flex-col divide-y divide-[#E5E7EB]">
                  {buyList.map((entry) => {
                    const risk = itemRiskMap.get(entry.foodId);
                    return (
                    <div
                      key={entry.foodId}
                      data-testid={`buylist-row-${entry.foodId}`}
                      className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BuyItemThumb entry={entry} />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              title={entry.isVeg ? 'FSSAI Vegetarian' : 'FSSAI Non-Vegetarian'}
                              className={`shrink-0 w-3 h-3 rounded-[3px] border flex items-center justify-center ${
                                entry.isVeg ? 'border-[#10B981]' : 'border-[#DC2626]'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  entry.isVeg ? 'bg-[#10B981]' : 'bg-[#DC2626]'
                                }`}
                              />
                            </span>
                            <span className="font-display font-semibold text-[13.5px] text-[#111827] truncate">
                              {entry.foodName}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-[#6B7280] truncate">
                            {entry.brandName ? entry.brandName : 'Local Farm / ICMR-NIN'}
                          </p>
                          {risk?.hasRisk && (
                            <span
                              title={risk.reason}
                              data-testid={`buylist-caution-badge-${entry.foodId}`}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold max-w-full ${
                                risk.severity === 'red'
                                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                                  : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                              }`}
                            >
                              {risk.severity === 'red' ? (
                                <ShieldAlert className="w-2.5 h-2.5 shrink-0" />
                              ) : (
                                <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                              )}
                              <span className="truncate">{risk.badgeLabel}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <div className="flex items-center gap-1.5 rounded-full bg-[#F3F4F6] border border-[#E5E7EB] px-2 py-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.foodId, -1)}
                            aria-label={`Decrease quantity for ${entry.foodName}`}
                            className="w-5 h-5 flex items-center justify-center text-[#111827] hover:text-[#047857]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-mono font-bold text-[12px] text-[#111827] tabular-nums min-w-[14px] text-center">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.foodId, 1)}
                            aria-label={`Increase quantity for ${entry.foodName}`}
                            className="w-5 h-5 flex items-center justify-center text-[#111827] hover:text-[#047857]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(entry.foodId)}
                          aria-label={`Remove ${entry.foodName}`}
                          className="w-7 h-7 rounded-full text-[#9CA3AF] hover:text-[#DC2626] flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    );
                  })}
                </div>

                {/* 1-Tap Copy Full Grocery List & Clear List */}
                <div className="pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onClearAll}
                    data-testid="buylist-clear-btn"
                    className="h-9 px-3.5 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#374151] text-[12px] font-semibold transition-colors"
                  >
                    Clear List
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyFullList()}
                    data-testid="buylist-copy-btn"
                    className="h-9 px-4 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    {copiedList ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#10B981]" />
                        <span>List Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Full Grocery List</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </section>

          {/* 2. SEGMENTED WHITE / BLACK TAB SWITCHER */}
          <div className="space-y-3 pb-4">
            <div
              role="tablist"
              aria-label="Shop channels"
              className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 border border-[#E5E7EB]"
            >
              <button
                type="button"
                role="tab"
                id="buylist-tab-local"
                aria-selected={activeTab === 'local'}
                data-testid="buylist-tab-local"
                onClick={() => setActiveTab('local')}
                className={`rounded-full py-2 px-2.5 text-center text-[11.5px] font-semibold truncate transition-colors ${
                  activeTab === 'local'
                    ? 'bg-[#111827] text-white'
                    : 'text-[#111827] hover:bg-[#F3F4F6]'
                }`}
              >
                Local Shops ({selectedCity.city})
              </button>
              <button
                type="button"
                role="tab"
                id="buylist-tab-online"
                aria-selected={activeTab === 'online'}
                data-testid="buylist-tab-online"
                onClick={() => setActiveTab('online')}
                className={`rounded-full py-2 px-2.5 text-center text-[11.5px] font-semibold truncate transition-colors ${
                  activeTab === 'online'
                    ? 'bg-[#111827] text-white'
                    : 'text-[#111827] hover:bg-[#F3F4F6]'
                }`}
              >
                Online Grocery Apps
              </button>
            </div>

            {/* TAB 1: LOCAL SHOPS & HOME FOOD (GEMINI + GOOGLE SEARCH GROUNDED WITH CITY FALLBACK) */}
            {activeTab === 'local' ? (
              <div
                role="tabpanel"
                aria-labelledby="buylist-tab-local"
                data-testid="buylist-panel-local"
                className="space-y-3"
              >
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-[12px] font-semibold text-[#111827] truncate">
                        Categorized Local Grocery Shops · {selectedCity.city}
                      </p>
                      <span
                        data-testid="buylist-local-quota-pill"
                        className="px-2 py-0.5 rounded-full bg-white border border-[#E5E7EB] text-[10px] font-bold text-[#374151] tabular-nums"
                      >
                        {localQuota.badgeText}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B7280] flex items-center gap-1">
                      {loadingShops ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin text-[#10B981]" />
                          <span>Searching {selectedCity.city}, {selectedCity.state}...</span>
                        </>
                      ) : shopsSourceMode === 'live_google' ? (
                        <>
                          <Globe className="w-3 h-3 text-[#10B981]" />
                          <span>Live Google Search · {localShops.length} Nearby</span>
                        </>
                      ) : (
                        <span>Verified City Directory · {localShops.length} Nearby</span>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleRefreshLocalShops()}
                    disabled={loadingShops}
                    data-testid="buylist-refresh-shops-btn"
                    className="h-7 px-2.5 rounded-full bg-white border border-[#E5E7EB] hover:border-[#111827] disabled:opacity-50 text-[#111827] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingShops ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                {/* Expandable Live Google Maps Store Locator */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    data-testid="buylist-toggle-google-map-btn"
                    onClick={() => setShowInteractiveMap((prev) => !prev)}
                    className="w-full h-10 px-4 rounded-full bg-white border border-[#E5E7EB] hover:border-[#111827] text-[#111827] text-[12px] font-semibold inline-flex items-center justify-between transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#059669]" />
                      <span>
                        {showInteractiveMap
                          ? 'Hide Interactive Google Map'
                          : `View Nearby Stores on Google Map (${selectedCity.city})`}
                      </span>
                    </span>
                    <span className="text-[10.5px] font-bold text-[#059669]">
                      {showInteractiveMap ? 'Hide' : 'Open Map'}
                    </span>
                  </button>

                  {showInteractiveMap && (
                    <NutritionLocatorMapCard
                      selectedCity={selectedCity}
                      compact
                      defaultCategory="all_stores"
                      onOpenCityPicker={onOpenCityPicker}
                      onNotify={onNotify}
                    />
                  )}
                </div>

                {LOCAL_SHOP_CATEGORY_ORDER.map((categoryName) => {
                  const categoryShops = localShops.filter((s) => s.category === categoryName);
                  if (categoryShops.length === 0) return null;

                  return (
                    <div
                      key={categoryName}
                      data-testid={`shop-category-group-${categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                      className="space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 px-1 pt-1">
                        <h3 className="text-[11.5px] font-bold uppercase tracking-wide text-[#374151]">
                          {categoryName}
                        </h3>
                        <span className="text-[10.5px] font-semibold text-[#6B7280] tabular-nums">
                          {categoryShops.length} {categoryShops.length === 1 ? 'store' : 'stores'}
                        </span>
                      </div>

                      {categoryShops.map((shop) => {
                        const whatsappMsg = buildWhatsAppOrderMessage(buyList, selectedCity, shop.name);
                        const whatsappUrl = buildWhatsAppOrderHref(whatsappMsg);
                        const callHref = shop.telHref ?? shop.mapsUrl;
                        const isDirectCall = Boolean(shop.telHref);

                        return (
                          <article
                            key={shop.id}
                            data-testid={`local-shop-card-${shop.id}`}
                            className="bg-white rounded-[22px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.03)] p-4 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="font-display font-bold text-[15px] text-[#111827] leading-snug">
                                  {shop.name}
                                </h4>
                                <p className="text-[12px] text-[#6B7280] mt-0.5">
                                  {shop.locality} · {shop.distance}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-full bg-[#FFFBEB] text-[#B45309] px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums">
                                {shop.rating} ★
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <a
                                href={callHref}
                                target={isDirectCall ? undefined : '_blank'}
                                rel={isDirectCall ? undefined : 'noopener noreferrer'}
                                onClick={(e) => {
                                  let allowed = false;
                                  tryConsumeCounter('localShopsUsed', 'Local Shop Contacts', () => {
                                    allowed = true;
                                  });
                                  if (!allowed) {
                                    e.preventDefault();
                                    return;
                                  }
                                  onNotify(`Opening call details for ${shop.name}...`);
                                }}
                                title={
                                  shop.phone
                                    ? `Call ${shop.name} (${shop.phone})`
                                    : `Find ${shop.name} on Google Maps to call`
                                }
                                data-testid={`shop-call-btn-${shop.id}`}
                                className="h-9 rounded-full bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>Call Shop</span>
                              </a>
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                data-testid={`shop-whatsapp-btn-${shop.id}`}
                                onClick={(e) => {
                                  let allowed = false;
                                  tryConsumeCounter('localShopsUsed', 'Local Shop Contacts', () => {
                                    allowed = true;
                                  });
                                  if (!allowed) {
                                    e.preventDefault();
                                    return;
                                  }
                                  void copyTextToClipboard(whatsappMsg);
                                  onNotify(`Opening WhatsApp order for ${shop.name}...`);
                                }}
                                className="h-9 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WhatsApp Order</span>
                              </a>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* TAB 2: ONLINE GROCERY & FOOD APPS (ALL 7 INDIAN PLATFORMS) */
              <div
                role="tabpanel"
                aria-labelledby="buylist-tab-online"
                data-testid="buylist-panel-online"
                className="space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <p className="text-[12px] text-[#6B7280]">
                    Online Grocery &amp; Food Apps · Copy &amp; open store
                  </p>
                  <span
                    data-testid="buylist-online-quota-pill"
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 tabular-nums ${
                      onlineQuota.limit === 0
                        ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                        : 'bg-white border-[#E5E7EB] text-[#374151]'
                    }`}
                  >
                    {onlineQuota.limit === 0 ? 'Locked · Plus+' : onlineQuota.badgeText}
                  </span>
                </div>

                {onlineQuota.limit === 0 && (
                  <div
                    data-testid="buylist-online-locked-card"
                    className="rounded-[18px] bg-white border border-[#E5E7EB] p-3.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <Lock className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                      <p className="text-[11.5px] text-[#374151] leading-snug">
                        Online grocery links unlock on <strong>Plus (₹500: 1/day)</strong>,{' '}
                        <strong>Pro (₹3,000: 5/day)</strong> &amp; <strong>Elite (₹4,500)</strong>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        showUpgradePrompt(
                          'Online Grocery App Links',
                          'Starter (₹300) includes 1 local shop contact/day. Upgrade to Plus (₹500) for 1 online link/day, Pro (₹3,000) for 5/day, or Elite (₹4,500) for Unlimited.',
                        )
                      }
                      className="h-7 px-3 rounded-full bg-[#111827] text-white text-[11px] font-semibold shrink-0"
                    >
                      Unlock
                    </button>
                  </div>
                )}

                {onlinePlatforms.map((platform) => {
                  const sublabel =
                    platform.storeType === 'cooked_meals'
                      ? 'Ready-to-eat regional & healthy meals'
                      : buyList.length > 0
                        ? `${platform.etaLabel} · ${buyList.length}/${buyList.length} items ready`
                        : `${platform.etaLabel} · Fresh groceries & staples`;

                  return (
                    <article
                      key={platform.id}
                      data-testid={`online-store-card-${platform.id}`}
                      className="bg-white rounded-[22px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.03)] p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-[15px] text-[#111827] truncate">
                          {platform.name}
                        </h3>
                        <p className="text-[12px] text-[#6B7280] truncate mt-0.5">{sublabel}</p>
                      </div>

                      <a
                        href={platform.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`online-store-btn-${platform.id}`}
                        onClick={(e) => {
                          if (onlineQuota.limit === 0) {
                            e.preventDefault();
                            showUpgradePrompt(
                              'Online Grocery App Links',
                              'Online grocery app links unlock starting on Plus (₹500/mo) with 1/day, Pro (₹3,000/yr) with 5/day, and Unlimited on Elite (₹4,500/yr).',
                            );
                            return;
                          }
                          let allowed = false;
                          tryConsumeCounter('onlineShopsUsed', 'Online Grocery App Links', () => {
                            allowed = true;
                          });
                          if (!allowed) {
                            e.preventDefault();
                            return;
                          }
                          void copyTextToClipboard(fullGroceryCopyText);
                          onNotify(`Items copied! Opening ${platform.name}...`);
                        }}
                        className={`shrink-0 h-9 px-3.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 transition-colors ${
                          onlineQuota.limit === 0
                            ? 'bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB]'
                            : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                        }`}
                      >
                        {onlineQuota.limit === 0 ? (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>Plus+</span>
                          </>
                        ) : (
                          <>
                            <span>Add &amp; Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </>
                        )}
                      </a>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
