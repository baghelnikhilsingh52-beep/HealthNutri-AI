import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bone,
  Brain,
  Check,
  ChevronRight,
  Dumbbell,
  Heart,
  HelpCircle,
  Info,
  Leaf,
  MessageSquare,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Wind,
  X,
} from 'lucide-react';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../../data/foodEncyclopediaData';
import {
  addFoodToBuyList,
  clearBuyListForUser,
  getBuyListForUser,
  getSelectedCityForUser,
  removeBuyListItem,
  saveSelectedCityForUser,
  updateBuyListItemQuantity,
} from '../../services/buyListService';
import { getLocalCachedEncyclopediaFoods } from '../../services/encyclopediaCacheService';
import type {
  BuyListItem,
  CookingMethodOption,
  FoodEncyclopediaItem,
  IndianCityOption,
  LoggedMeal,
  ServingSizeOption,
  UserAccount,
} from '../../types/nutriscan';
import {
  BODY_NUTRITION_SAFETY_BANNER,
  BODY_NUTRITION_SYSTEMS,
  filterBodySystems,
  resolveRecommendedFoodsForSystem,
  type BodySystemCode,
  type BodySystemGuide,
  type NutrientPillTone,
} from '../../utils/bodyNutritionSystem';
import { mergeEncyclopediaCatalog } from '../../utils/encyclopediaLookupHelpers';
import {
  ALL_INDIA_CITIES,
  encyclopediaItemToLoggedMeal,
} from '../../utils/foodEncyclopediaEngine';
import { CATEGORY_FALLBACK_PHOTO } from '../encyclopedia/foodCategoryImages';
import { FoodDetailSheet } from '../encyclopedia/FoodDetailSheet';
import { SmartBuyListModal } from '../encyclopedia/SmartBuyListModal';
import { useUsageQuota } from '../../contexts/UsageQuotaContext';

interface BodyNutritionModalProps {
  account: UserAccount;
  initialSystemCode?: BodySystemCode | null;
  onClose: () => void;
  onLogMeal: (meal: Omit<LoggedMeal, 'id'>) => void;
  onAskAiEducator: (question: string) => void;
}

function BodySystemIcon({ code, className = 'w-5 h-5' }: { code: BodySystemCode; className?: string }) {
  switch (code) {
    case 'A':
      return <Sun className={className} />;
    case 'B':
      return <Wind className={className} />;
    case 'C':
      return <Activity className={className} />;
    case 'D':
      return <Heart className={className} />;
    case 'E':
      return <Bone className={className} />;
    case 'F':
      return <Leaf className={className} />;
    case 'G':
      return <Brain className={className} />;
    case 'H':
      return <Dumbbell className={className} />;
  }
}

const SYSTEM_ICON_SURFACE: Record<BodySystemCode, string> = {
  A: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  B: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
  C: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  D: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  E: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  F: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  G: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
  H: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
};

const NUTRIENT_CARD_STYLES: Record<
  NutrientPillTone,
  { card: string; pill: string; text: string }
> = {
  emerald: {
    card: 'bg-[#ECFDF5]/65 border-[#A7F3D0]',
    pill: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
    text: 'text-[#1F2937]',
  },
  amber: {
    card: 'bg-[#FFFBEB]/75 border-[#FDE68A]',
    pill: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
    text: 'text-[#1F2937]',
  },
  rose: {
    card: 'bg-[#FEF2F2]/75 border-[#FECACA]',
    pill: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
    text: 'text-[#1F2937]',
  },
  blue: {
    card: 'bg-[#EFF6FF]/75 border-[#BFDBFE]',
    pill: 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]',
    text: 'text-[#1F2937]',
  },
  violet: {
    card: 'bg-[#F5F3FF]/75 border-[#DDD6FE]',
    pill: 'bg-[#F5F3FF] text-[#5B21B6] border-[#DDD6FE]',
    text: 'text-[#1F2937]',
  },
};

function SafetyDisclaimerBanner({ position }: { position: 'top' | 'bottom' }) {
  return (
    <div
      data-testid={`body-safety-banner-${position}`}
      className="rounded-[20px] bg-white border border-[#A7F3D0] p-3.5 flex items-start gap-2.5"
    >
      <span className="w-7 h-7 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center shrink-0 mt-0.5">
        <ShieldCheck className="w-4 h-4" />
      </span>
      <p className="text-[11.5px] text-[#374151] leading-relaxed">
        <strong className="text-[#065F46]">Educational Nutrition Guidance Only:</strong>{' '}
        {BODY_NUTRITION_SAFETY_BANNER.replace('Educational Nutrition Guidance Only: ', '')}
      </p>
    </div>
  );
}

function LinkedFoodThumb({ item }: { item: FoodEncyclopediaItem }) {
  const fallback = CATEGORY_FALLBACK_PHOTO[item.category];
  const [src, setSrc] = useState(item.photoUrl || fallback);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSrc(item.photoUrl || fallback);
    setLoaded(false);
  }, [item.id, item.photoUrl, fallback]);

  const showOverlay = src !== fallback;

  return (
    <div className="relative w-14 h-14 rounded-[14px] overflow-hidden border border-[#E5E7EB] bg-[#F3F4F6] shrink-0">
      <img
        src={fallback}
        alt={showOverlay ? '' : item.foodName}
        aria-hidden={showOverlay ? true : undefined}
        className="w-full h-full object-cover"
      />
      {showOverlay && (
        <img
          src={src}
          alt={item.foodName}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => {
            setSrc(fallback);
            setLoaded(true);
          }}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}

export function BodyNutritionModal({
  account,
  initialSystemCode = null,
  onClose,
  onLogMeal,
  onAskAiEducator,
}: BodyNutritionModalProps) {
  const { getQuota, tryConsumeCounter } = useUsageQuota();
  const bodyQuota = getQuota('bodyChecksUsed');
  const [activeCode, setActiveCode] = useState<BodySystemCode | null>(initialSystemCode);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodEncyclopediaItem | null>(null);

  const [buyList, setBuyList] = useState<BuyListItem[]>(() => getBuyListForUser(account.id));
  const [buyListOpen, setBuyListOpen] = useState(false);

  const [selectedCity, setSelectedCity] = useState<IndianCityOption>(() =>
    getSelectedCityForUser(account.id),
  );
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeCode]);

  const allCatalogFoods = useMemo(
    () => mergeEncyclopediaCatalog(FOOD_ENCYCLOPEDIA_ITEMS, getLocalCachedEncyclopediaFoods()),
    [],
  );

  const filteredSystems = useMemo(
    () => filterBodySystems(searchQuery, allCatalogFoods),
    [searchQuery, allCatalogFoods],
  );

  const activeSystem: BodySystemGuide | null = useMemo(
    () => (activeCode ? BODY_NUTRITION_SYSTEMS.find((s) => s.code === activeCode) ?? null : null),
    [activeCode],
  );

  const activeFoods = useMemo(
    () => (activeSystem ? resolveRecommendedFoodsForSystem(activeSystem, allCatalogFoods) : []),
    [activeSystem, allCatalogFoods],
  );

  const totalBuyCount = useMemo(
    () => buyList.reduce((acc, item) => acc + item.quantity, 0),
    [buyList],
  );

  const buyQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of buyList) map.set(entry.foodId, entry.quantity);
    return map;
  }, [buyList]);

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return ALL_INDIA_CITIES;
    return ALL_INDIA_CITIES.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q),
    );
  }, [citySearch]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleSelectBodySystem = (code: BodySystemCode) => {
    if (code === activeCode) return;
    tryConsumeCounter('bodyChecksUsed', 'Body Impact Check (A–H)', () => {
      setActiveCode(code);
    });
  };

  const handleAddToBuy = (item: FoodEncyclopediaItem) => {
    const updated = addFoodToBuyList(account.id, item);
    setBuyList(updated);
    showToast(`Added ${item.foodName} to Buy List`);
  };

  const handleLogFromDetail = (
    item: FoodEncyclopediaItem,
    servingSize: ServingSizeOption,
    cookingMethod: CookingMethodOption,
    resolvedPhotoUrl: string,
  ) => {
    const fallback = CATEGORY_FALLBACK_PHOTO[item.category];
    const logged = encyclopediaItemToLoggedMeal(
      item,
      servingSize,
      cookingMethod,
      resolvedPhotoUrl || item.photoUrl || fallback,
    );
    onLogMeal(logged);
    showToast(`Logged ${item.foodName} (${logged.calories} kcal) to Today's Diet`);
  };

  const handleSelectCity = (city: IndianCityOption) => {
    setSelectedCity(city);
    saveSelectedCityForUser(account.id, city);
    setCityPickerOpen(false);
    setCitySearch('');
    showToast(`Location set to ${city.label}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#ECEEF2]/95 flex justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="body-nutrition-modal-title"
      data-testid="body-nutrition-modal"
    >
      <div className="w-full max-w-[430px] h-full bg-[#F8F9FA] flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-[#E5E7EB]">
        {/* STICKY PURE-WHITE TOP BAR */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (activeSystem) {
                  setActiveCode(null);
                } else {
                  onClose();
                }
              }}
              aria-label={activeSystem ? 'Back to all 8 body systems' : 'Close Body Impact'}
              data-testid="body-header-back-btn"
              className="w-9 h-9 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h1
              id="body-nutrition-modal-title"
              className="font-display font-bold text-[17.5px] text-[#111827] tracking-tight whitespace-nowrap truncate"
            >
              {activeSystem ? `${activeSystem.code}. ${activeSystem.title}` : 'Body Impact (A–H)'}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              data-testid="body-quota-pill"
              className="px-2 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-semibold text-[#374151] tabular-nums whitespace-nowrap"
            >
              {bodyQuota.badgeText}
            </span>
            <button
              type="button"
              onClick={() => setBuyListOpen(true)}
              data-testid="body-buy-list-btn"
              className="h-9 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">Buy List ({totalBuyCount})</span>
            </button>
          </div>
        </header>

        {/* SCROLLABLE BODY */}
        <div
          ref={scrollBodyRef}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5"
        >
          {/* TOP PERMANENT NON-MEDICAL SAFETY GUARDRAIL */}
          <SafetyDisclaimerBanner position="top" />

          {!activeSystem ? (
            /* VIEW 1: 8-BODY-SYSTEM INTERACTIVE EXPLORER (A–H) */
            <>
              {/* Search & Quick A-H Switcher */}
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Skin, Liver, Vitamin C, Calcium, Ragi..."
                    aria-label="Search body systems, nutrients, or Indian foods"
                    data-testid="body-search-input"
                    className="w-full h-10 pl-10 pr-9 rounded-full bg-white border border-[#E5E7EB] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="w-6 h-6 rounded-full bg-[#E5E7EB] text-[#374151] flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* A–H Quick Jump Pills */}
                <div
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                  aria-label="Jump to body system A through H"
                >
                  {BODY_NUTRITION_SYSTEMS.map((sys) => (
                    <button
                      key={sys.code}
                      type="button"
                      onClick={() => handleSelectBodySystem(sys.code)}
                      data-testid={`body-jump-${sys.code}`}
                      className="h-8 px-3 rounded-full bg-white border border-[#E5E7EB] hover:border-[#111827] text-[11.5px] font-semibold text-[#111827] shrink-0 whitespace-nowrap inline-flex items-center gap-1 transition-colors"
                    >
                      <span className="font-mono font-bold text-[#047857]">{sys.code}</span>
                      <span>{sys.shortTitle}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 8 Clean White Body System Cards */}
              {filteredSystems.length === 0 ? (
                <div className="bg-white rounded-[22px] border border-[#E5E7EB] p-6 text-center space-y-2">
                  <p className="font-display font-bold text-[15px] text-[#111827]">
                    No body system matched &ldquo;{searchQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="h-9 px-4 rounded-full bg-[#111827] text-white text-[12px] font-semibold"
                  >
                    Show All 8 Systems (A–H)
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5" data-testid="body-systems-grid">
                  {filteredSystems.map((system) => {
                    const foodCount = resolveRecommendedFoodsForSystem(
                      system,
                      allCatalogFoods,
                    ).length;
                    return (
                      <button
                        key={system.code}
                        type="button"
                        onClick={() => handleSelectBodySystem(system.code)}
                        data-testid={`body-system-card-${system.code}`}
                        className="w-full text-left bg-white rounded-[22px] border border-[#E5E7EB] hover:border-[#9CA3AF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)] transition-all active:scale-[0.99] space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className={`w-11 h-11 rounded-[16px] border flex items-center justify-center shrink-0 ${SYSTEM_ICON_SURFACE[system.code]}`}
                            >
                              <BodySystemIcon code={system.code} />
                            </span>
                            <div className="min-w-0">
                              <h2 className="font-display font-bold text-[15.5px] text-[#111827] leading-snug">
                                {system.code}. {system.title}
                              </h2>
                              <p className="text-[12px] text-[#6B7280] leading-snug mt-0.5">
                                {system.tagline}
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0 mt-1" />
                        </div>

                        <div className="pt-2 border-t border-[#F3F4F6] flex items-center justify-between gap-2 text-[11.5px]">
                          <p className="text-[#374151] font-medium truncate">
                            {system.nutrients
                              .slice(0, 4)
                              .map((n) => n.name)
                              .join(' · ')}
                          </p>
                          <span className="font-semibold text-[#047857] shrink-0 whitespace-nowrap">
                            {foodCount} foods →
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            /* VIEW 2: INDIVIDUAL BODY SYSTEM DETAIL VIEW */
            <div className="space-y-3.5" data-testid={`body-system-detail-${activeSystem.code}`}>
              {/* Quick System Switcher Strip inside Detail */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                {BODY_NUTRITION_SYSTEMS.map((sys) => {
                  const active = sys.code === activeSystem.code;
                  return (
                    <button
                      key={sys.code}
                      type="button"
                      onClick={() => handleSelectBodySystem(sys.code)}
                      className={`h-8 px-3 rounded-full text-[11.5px] font-semibold shrink-0 whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#111827] text-white'
                          : 'bg-white border border-[#E5E7EB] text-[#374151] hover:border-[#9CA3AF]'
                      }`}
                    >
                      {sys.code}. {sys.shortTitle}
                    </button>
                  );
                })}
              </div>

              {/* Hero Overview Card */}
              <section className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <span
                    className={`w-12 h-12 rounded-[16px] border flex items-center justify-center shrink-0 ${SYSTEM_ICON_SURFACE[activeSystem.code]}`}
                  >
                    <BodySystemIcon code={activeSystem.code} className="w-6 h-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-[18px] text-[#111827] leading-tight">
                      {activeSystem.code}. {activeSystem.title}
                    </h2>
                    <p className="text-[12.5px] text-[#6B7280] mt-0.5">{activeSystem.tagline}</p>
                  </div>
                </div>

                <p className="text-[13px] text-[#374151] leading-relaxed">{activeSystem.overview}</p>

                {/* Explicit Scientific Callout (e.g., Liver Health No-Detox / No-Cure Rule) */}
                {activeSystem.specialSafetyNote && (
                  <div
                    data-testid="liver-no-detox-callout"
                    className="rounded-[16px] bg-[#FFFBEB] border border-[#FDE68A] p-3 flex items-start gap-2.5"
                  >
                    <Info className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                    <p className="text-[12px] text-[#78350F] font-medium leading-relaxed">
                      {activeSystem.specialSafetyNote}
                    </p>
                  </div>
                )}
              </section>

              {/* 1. NUTRIENT ROLE CARDS */}
              <section
                data-testid="body-nutrient-roles-section"
                className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-[15px] text-[#111827]">
                    Key Nutrients &amp; Roles
                  </h3>
                  <span className="text-[11.5px] text-[#6B7280] font-medium">
                    {activeSystem.nutrients.length} pillars
                  </span>
                </div>

                <div className="space-y-2">
                  {activeSystem.nutrients.map((nutrient) => {
                    const style = NUTRIENT_CARD_STYLES[nutrient.tone];
                    return (
                      <div
                        key={nutrient.name}
                        className={`rounded-[16px] border p-3 space-y-1.5 ${style.card}`}
                      >
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold ${style.pill}`}
                        >
                          {nutrient.name}
                        </span>
                        <p className={`text-[12.5px] leading-relaxed ${style.text}`}>
                          {nutrient.role}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 2. RECOMMENDED INDIAN FOODS (LINKED TO ENCYCLOPEDIA & BUY LIST) */}
              <section
                data-testid="body-recommended-foods-section"
                className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-[15px] text-[#111827]">
                      Recommended Indian Foods
                    </h3>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Linked directly to ICMR-NIN Encyclopedia &amp; Smart Buy List
                    </p>
                  </div>
                  <span className="text-[11.5px] font-semibold text-[#047857] shrink-0">
                    {activeFoods.length} foods
                  </span>
                </div>

                <div className="divide-y divide-[#E5E7EB]">
                  {activeFoods.map((food) => {
                    const qty = buyQtyMap.get(food.id) ?? 0;
                    return (
                      <article
                        key={food.id}
                        data-testid={`body-food-row-${food.id}`}
                        className="py-3 first:pt-1 last:pb-1 space-y-2.5"
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedFood(food)}
                            aria-label={`View nutrition for ${food.foodName}`}
                            className="shrink-0 rounded-[14px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111827]"
                          >
                            <LinkedFoodThumb item={food} />
                          </button>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                title={food.isVeg ? 'FSSAI Vegetarian' : 'FSSAI Non-Vegetarian'}
                                className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 ${
                                  food.isVeg ? 'border-[#10B981]' : 'border-[#DC2626]'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    food.isVeg ? 'bg-[#10B981]' : 'bg-[#DC2626]'
                                  }`}
                                />
                              </span>
                              <h4 className="font-display font-semibold text-[14px] text-[#111827] truncate">
                                {food.foodName}
                              </h4>
                            </div>

                            <p className="text-[11.5px] text-[#6B7280] truncate">
                              {food.regionalName} · {food.category}
                            </p>

                            <p className="font-mono text-[11px] text-[#374151] tabular-nums">
                              {food.protein}g P · {food.carbs}g C · {food.totalFat}g F ·{' '}
                              {food.calories} kcal
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedFood(food)}
                            data-testid={`body-view-nutrition-${food.id}`}
                            className="flex-1 h-9 px-3 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:border-[#111827] text-[#111827] text-[12px] font-semibold transition-colors whitespace-nowrap"
                          >
                            View Nutrition
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddToBuy(food)}
                            data-testid={`body-add-buy-${food.id}`}
                            className={`h-9 px-4 rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              qty > 0
                                ? 'bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/50'
                                : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                            }`}
                          >
                            {qty > 0 ? `Added (${qty})` : '+ Buy'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {activeSystem.extraDietaryNote && (
                  <p className="text-[12px] text-[#374151] bg-[#F8F9FA] border border-[#E5E7EB] rounded-[14px] px-3 py-2.5 leading-relaxed">
                    <strong className="text-[#111827]">Daily Routine Tip:</strong>{' '}
                    {activeSystem.extraDietaryNote}
                  </p>
                )}
              </section>

              {/* 3. WHAT CAN HARM / LIMIT */}
              <section
                data-testid="body-harm-limit-section"
                className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-[15px] text-[#111827]">
                      What Can Harm / Limit
                    </h3>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Dietary habits and excess nutrients to watch out for
                    </p>
                  </div>
                </div>

                <ul className="space-y-2 pt-1">
                  {activeSystem.harmOrLimitList.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-[12.5px] text-[#374151] leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-[#DC2626] shrink-0 mt-2"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* 4. QUICK EDUCATIONAL Q&A CHIPS -> AI NUTRITION EDUCATOR */}
              <section
                data-testid="body-qa-chips-section"
                className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0">
                    <HelpCircle className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-[15px] text-[#111827]">
                      Quick Educational Q&amp;A
                    </h3>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Tap any question to ask the AI Nutrition Educator
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {activeSystem.quickQuestions.map((question, idx) => (
                    <button
                      key={question}
                      type="button"
                      data-testid={`body-qa-chip-${idx}`}
                      onClick={() => onAskAiEducator(question)}
                      className="w-full text-left rounded-[16px] bg-[#F8F9FA] hover:bg-[#F3F4F6] border border-[#E5E7EB] hover:border-[#111827] px-3.5 py-3 flex items-center justify-between gap-2.5 transition-colors"
                    >
                      <span className="text-[12.5px] font-medium text-[#111827] leading-snug">
                        {question}
                      </span>
                      <span className="w-7 h-7 rounded-full bg-[#111827] text-white flex items-center justify-center shrink-0">
                        <MessageSquare className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* BOTTOM PERMANENT NON-MEDICAL SAFETY GUARDRAIL */}
          <div className="pb-4">
            <SafetyDisclaimerBanner position="bottom" />
          </div>
        </div>

        {/* Non-blocking Toast */}
        {toastMessage && (
          <div
            role="status"
            className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-[95] px-4 py-2.5 rounded-full bg-[#111827] text-white text-[12px] font-semibold shadow-xl flex items-center gap-2 max-w-[360px]"
          >
            <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </div>
        )}

        {/* Linked Part 2 Food Intelligence Detail Sheet */}
        {selectedFood && (
          <FoodDetailSheet
            item={selectedFood}
            buyQty={buyQtyMap.get(selectedFood.id) ?? 0}
            totalBuyCount={totalBuyCount}
            onClose={() => setSelectedFood(null)}
            onOpenBuyList={() => setBuyListOpen(true)}
            onLogFood={handleLogFromDetail}
            onAddToBuyList={handleAddToBuy}
          />
        )}

        {/* Linked Part 4 Smart Buy List & All-India Shops Modal */}
        {buyListOpen && (
          <SmartBuyListModal
            accountId={account.id}
            buyList={buyList}
            catalog={allCatalogFoods}
            selectedCity={selectedCity}
            onClose={() => setBuyListOpen(false)}
            onOpenCityPicker={() => setCityPickerOpen(true)}
            onUpdateQty={(foodId, delta) =>
              setBuyList(updateBuyListItemQuantity(account.id, foodId, delta))
            }
            onRemoveItem={(foodId) => setBuyList(removeBuyListItem(account.id, foodId))}
            onClearAll={() => setBuyList(clearBuyListForUser(account.id))}
            onNotify={showToast}
          />
        )}

        {/* City Picker Modal (layers over Smart Buy List) */}
        {cityPickerOpen && (
          <div
            className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
            role="dialog"
            aria-modal="true"
            aria-labelledby="body-city-picker-title"
          >
            <div className="w-full max-w-[390px] max-h-[80vh] bg-white rounded-[24px] border border-[#E5E7EB] shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 pt-4 pb-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
                <div>
                  <h2
                    id="body-city-picker-title"
                    className="font-display font-bold text-[16.5px] text-[#111827]"
                  >
                    Select Indian City &amp; State
                  </h2>
                  <p className="text-[11.5px] text-[#6B7280]">
                    All 28 States &amp; UTs · Major, Tier-2 &amp; Tier-3 Cities
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCityPickerOpen(false)}
                  aria-label="Close city selector"
                  className="w-8 h-8 rounded-full bg-[#F3F4F6] text-[#111827] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="px-4 py-2.5 border-b border-[#F3F4F6]">
                <input
                  type="text"
                  value={citySearch}
                  onChange={(e) => setCitySearch(e.target.value)}
                  placeholder="Search Gwalior, Jabalpur, Jaipur, Kochi, Patna..."
                  className="w-full h-9 px-3.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[12.5px] focus:outline-none focus:border-[#111827]"
                />
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {filteredCities.map((city) => {
                  const isSelected = city.label === selectedCity.label;
                  return (
                    <button
                      key={city.label}
                      type="button"
                      onClick={() => handleSelectCity(city)}
                      className={`w-full px-3.5 py-2.5 rounded-[16px] flex items-center justify-between text-left transition-colors ${
                        isSelected
                          ? 'bg-[#111827] text-white'
                          : 'hover:bg-[#F8F9FA] text-[#111827]'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-[13.5px]">{city.label}</p>
                        <p
                          className={`text-[11px] ${
                            isSelected ? 'text-white/75' : 'text-[#6B7280]'
                          }`}
                        >
                          {city.state} · {city.region} Cuisine
                        </p>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-[#10B981]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
