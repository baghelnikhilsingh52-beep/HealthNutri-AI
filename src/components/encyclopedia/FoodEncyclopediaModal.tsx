import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Apple,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Droplets,
  Dumbbell,
  Globe,
  HeartPulse,
  IndianRupee,
  Leaf,
  Loader2,
  Map as MapIcon,
  MapPin,
  Package,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Soup,
  Sparkles,
  Sprout,
  Wheat,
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
import {
  getLocalCachedEncyclopediaFoods,
  hydrateCachedEncyclopediaFoods,
  lookupLiveEncyclopediaFood,
} from '../../services/encyclopediaCacheService';
import type {
  BodyGoalTag,
  BuyListItem,
  CookingMethodOption,
  EncyclopediaCategory,
  EncyclopediaRegion,
  FoodEncyclopediaItem,
  IndianCityOption,
  LoggedMeal,
  ServingSizeOption,
  UserAccount,
} from '../../types/nutriscan';
import {
  BODY_GOAL_FILTER_OPTIONS,
  getFoodBodyGoals,
} from '../../utils/bodyImpactEngine';
import { mergeEncyclopediaCatalog } from '../../utils/encyclopediaLookupHelpers';
import {
  ALL_INDIA_CITIES,
  ENCYCLOPEDIA_ALPHABET,
  ENCYCLOPEDIA_CATEGORIES,
  ENCYCLOPEDIA_REGIONS,
  encyclopediaItemToLoggedMeal,
  filterEncyclopediaFoods,
  scoreFoodSearchMatch,
} from '../../utils/foodEncyclopediaEngine';
import {
  getFitnessActivityById,
  type FitnessActivityId,
} from '../../utils/fitnessNutritionEngine';
import {
  WORKOUT_FILTER_OPTIONS,
  type WorkoutTimingFilter,
} from '../../utils/holisticSyncEngine';
import { loadLocalFoodRiskProfile } from '../../services/foodRiskProfileService';
import {
  evaluateEncyclopediaItemPersonalMatch,
  type UserFoodRiskProfile,
} from '../../utils/foodRiskAnalyzerEngine';
import { resolveFoodTimingForItem } from '../../utils/foodTimingEngine';
import { useUsageQuota } from '../../contexts/UsageQuotaContext';
import { FoodTimingGuidePanel } from '../habits/FoodTimingGuidePanel';
import { CATEGORY_FALLBACK_PHOTO } from './foodCategoryImages';
import { FoodDetailSheet } from './FoodDetailSheet';
import { SmartBuyListModal } from './SmartBuyListModal';

interface FoodEncyclopediaModalProps {
  account: UserAccount;
  activeActivityId?: FitnessActivityId;
  riskProfile?: UserFoodRiskProfile;
  onClose: () => void;
  onLogMeal: (meal: Omit<LoggedMeal, 'id'>) => void;
  onOpenAffordableProtein?: () => void;
}

function CategoryPillIcon({ category }: { category: 'All 8 Categories' | EncyclopediaCategory }) {
  switch (category) {
    case 'Vegetables (Sabzi)':
      return <Leaf className="w-3.5 h-3.5 text-[#10B981] shrink-0" />;
    case 'Fruits (Phal)':
      return <Apple className="w-3.5 h-3.5 text-[#B45309] shrink-0" />;
    case 'Dry Fruits & Seeds':
      return <Sprout className="w-3.5 h-3.5 text-[#B45309] shrink-0" />;
    case 'Grains & Roti':
      return <Wheat className="w-3.5 h-3.5 text-[#B45309] shrink-0" />;
    case 'Dal & Pulses':
      return <Soup className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />;
    case 'Dairy':
      return <Droplets className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />;
    case 'Packaged & Grocery':
      return <Package className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />;
    case 'State Foods':
      return <MapIcon className="w-3.5 h-3.5 text-[#10B981] shrink-0" />;
    default:
      return null;
  }
}

function FoodSquarePhoto({
  item,
  sizeClass = 'w-20 h-20 rounded-[16px]',
}: {
  item: FoodEncyclopediaItem;
  sizeClass?: string;
}) {
  const fallback = CATEGORY_FALLBACK_PHOTO[item.category];
  const [src, setSrc] = useState(item.photoUrl || fallback);

  useEffect(() => {
    setSrc(item.photoUrl || fallback);
  }, [item.id, item.photoUrl, fallback]);

  return (
    <img
      src={src}
      alt={item.foodName}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        if (src !== fallback) setSrc(fallback);
      }}
      className={`${sizeClass} object-cover shrink-0 bg-[#F3F4F6] border border-[#E5E7EB]`}
    />
  );
}

function FssaiDot({ isVeg }: { isVeg: boolean }) {
  return (
    <span
      title={isVeg ? 'FSSAI Vegetarian' : 'FSSAI Non-Vegetarian'}
      aria-label={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 ${
        isVeg ? 'border-[#10B981]' : 'border-[#DC2626]'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${isVeg ? 'bg-[#10B981]' : 'bg-[#DC2626]'}`}
      />
    </span>
  );
}

export function FoodEncyclopediaModal({
  account,
  activeActivityId,
  riskProfile,
  onClose,
  onLogMeal,
  onOpenAffordableProtein,
}: FoodEncyclopediaModalProps) {
  const { getQuota, tryConsumeCounter } = useUsageQuota();
  const encyclopediaQuota = getQuota('encyclopediaItemsOpened');
  const activeRiskProfile = useMemo(
    () => riskProfile ?? loadLocalFoodRiskProfile(account),
    [riskProfile, account],
  );
  const [activeViewTab, setActiveViewTab] = useState<'browse' | 'timing'>('browse');
  const [selectedCity, setSelectedCity] = useState<IndianCityOption>(() =>
    getSelectedCityForUser(account.id),
  );
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');

  const [buyList, setBuyList] = useState<BuyListItem[]>(() =>
    getBuyListForUser(account.id),
  );
  const [buyDrawerOpen, setBuyDrawerOpen] = useState(false);

  const [cachedAiFoods, setCachedAiFoods] = useState<FoodEncyclopediaItem[]>(() =>
    getLocalCachedEncyclopediaFoods(),
  );
  const [liveLookupLoading, setLiveLookupLoading] = useState(false);
  const [liveLookupQuery, setLiveLookupQuery] = useState<string | null>(null);
  const [liveLookupError, setLiveLookupError] = useState<string | null>(null);
  const [lastFetchedFoodId, setLastFetchedFoodId] = useState<string | null>(null);

  const autoAttemptedQueriesRef = useRef<Set<string>>(new Set());
  const autoLookupTimerRef = useRef<number | null>(null);

  const [query, setQuery] = useState('');
  const [activeLetter, setActiveLetter] = useState('All');
  const [activeCategory, setActiveCategory] = useState<
    'All 8 Categories' | EncyclopediaCategory
  >('All 8 Categories');
  const [activeRegion, setActiveRegion] = useState<
    'All' | Exclude<EncyclopediaRegion, 'All India'>
  >('All');
  const [activeBodyGoal, setActiveBodyGoal] = useState<'All' | BodyGoalTag>('All');
  const [workoutTiming, setWorkoutTiming] = useState<WorkoutTimingFilter>('All');
  const [rareOnly, setRareOnly] = useState(false);

  const [selectedFood, setSelectedFood] = useState<FoodEncyclopediaItem | null>(null);
  const [loggedIds, setLoggedIds] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Hydrate shared Firestore cache on mount so live-fetched foods load instantly
  useEffect(() => {
    let cancelled = false;
    void hydrateCachedEncyclopediaFoods().then((hydrated) => {
      if (!cancelled && hydrated.length > 0) {
        setCachedAiFoods(hydrated);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Reset live lookup error whenever query changes
  useEffect(() => {
    if (liveLookupError) setLiveLookupError(null);
  }, [query]);

  const allCatalogFoods = useMemo(
    () => mergeEncyclopediaCatalog(FOOD_ENCYCLOPEDIA_ITEMS, cachedAiFoods),
    [cachedAiFoods],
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

  const filteredFoods = useMemo(
    () =>
      filterEncyclopediaFoods(allCatalogFoods, {
        query,
        letter: activeLetter,
        category: activeCategory,
        region: activeRegion,
        bodyGoal: activeBodyGoal,
        workoutTiming,
        activeActivityId,
        rareOnly,
      }),
    [
      allCatalogFoods,
      query,
      activeLetter,
      activeCategory,
      activeRegion,
      activeBodyGoal,
      workoutTiming,
      activeActivityId,
      rareOnly,
    ],
  );

  const trimmedQuery = query.trim();

  const unfilteredQueryMatches = useMemo(() => {
    if (!trimmedQuery) return allCatalogFoods;
    return filterEncyclopediaFoods(allCatalogFoods, {
      query: trimmedQuery,
      letter: 'All',
      category: 'All 8 Categories',
      region: 'All',
    });
  }, [allCatalogFoods, trimmedQuery]);

  const hasStrongCatalogMatch = useMemo(() => {
    if (trimmedQuery.length < 2) return true;
    return allCatalogFoods.some((item) => scoreFoodSearchMatch(item, trimmedQuery) >= 75);
  }, [allCatalogFoods, trimmedQuery]);

  const showLiveLookupCard = trimmedQuery.length >= 2 && !hasStrongCatalogMatch;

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

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const handleLiveLookup = useCallback(
    async (explicitQuery?: string) => {
      const target = (explicitQuery ?? query).trim();
      if (target.length < 2 || liveLookupLoading) return;

      if (autoLookupTimerRef.current !== null) {
        window.clearTimeout(autoLookupTimerRef.current);
        autoLookupTimerRef.current = null;
      }

      setLiveLookupLoading(true);
      setLiveLookupQuery(target);
      setLiveLookupError(null);

      try {
        const result = await lookupLiveEncyclopediaFood(target, selectedCity.label, account.id);
        const targetLower = target.toLowerCase();
        const existingAliases = result.item.searchAliases ?? [];
        const hasAlias = existingAliases.some((a) => a.toLowerCase() === targetLower);
        const enrichedItem: FoodEncyclopediaItem = hasAlias
          ? result.item
          : {
              ...result.item,
              searchAliases: [...existingAliases, targetLower],
            };

        setCachedAiFoods((prev) => {
          const withoutDup = prev.filter(
            (entry) =>
              entry.id !== enrichedItem.id &&
              entry.foodName.toLowerCase() !== enrichedItem.foodName.toLowerCase(),
          );
          return [enrichedItem, ...withoutDup];
        });
        setLastFetchedFoodId(enrichedItem.id);
        // Clear restrictive filter pills so the newly fetched food card is immediately visible
        setActiveLetter('All');
        setActiveCategory('All 8 Categories');
        setActiveRegion('All');
        setActiveBodyGoal('All');
        setWorkoutTiming('All');
        setRareOnly(false);
        showToast(`Added ${enrichedItem.foodName} to Food Encyclopedia`);
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Live ICMR-NIN lookup failed — please check your connection or retry.';
        setLiveLookupError(message);
      } finally {
        setLiveLookupLoading(false);
        setLiveLookupQuery(null);
      }
    },
    [account.id, liveLookupLoading, query, selectedCity.label, showToast],
  );

  // Automatic zero-dead-end live AI lookup after 600ms when a searched food is not in the catalog
  useEffect(() => {
    if (autoLookupTimerRef.current !== null) {
      window.clearTimeout(autoLookupTimerRef.current);
      autoLookupTimerRef.current = null;
    }

    if (activeViewTab !== 'browse') return;
    if (trimmedQuery.length < 3) return;
    if (unfilteredQueryMatches.length > 0) return;
    if (liveLookupLoading) return;

    const normalizedKey = trimmedQuery.toLowerCase();
    if (autoAttemptedQueriesRef.current.has(normalizedKey)) return;

    autoLookupTimerRef.current = window.setTimeout(() => {
      autoLookupTimerRef.current = null;
      autoAttemptedQueriesRef.current.add(normalizedKey);
      void handleLiveLookup(trimmedQuery);
    }, 600);

    return () => {
      if (autoLookupTimerRef.current !== null) {
        window.clearTimeout(autoLookupTimerRef.current);
        autoLookupTimerRef.current = null;
      }
    };
  }, [
    activeViewTab,
    handleLiveLookup,
    liveLookupLoading,
    trimmedQuery,
    unfilteredQueryMatches.length,
  ]);

  const handleQuickLog = (
    item: FoodEncyclopediaItem,
    servingSize: ServingSizeOption = '100g',
    cookingMethod: CookingMethodOption = item.defaultCookingMethod,
    resolvedPhotoUrl?: string,
  ) => {
    const fallback = CATEGORY_FALLBACK_PHOTO[item.category];
    const logged = encyclopediaItemToLoggedMeal(
      item,
      servingSize,
      cookingMethod,
      resolvedPhotoUrl || item.photoUrl || fallback,
    );
    onLogMeal(logged);
    setLoggedIds((prev) => ({ ...prev, [item.id]: true }));
    showToast(`Logged ${item.foodName} (${logged.calories} kcal) to Today's Diet`);
  };

  const handleAddToBuy = (item: FoodEncyclopediaItem) => {
    const updated = addFoodToBuyList(account.id, item);
    setBuyList(updated);
    showToast(`Added ${item.foodName} to Buy List`);
  };

  const handleOpenFoodDetail = (item: FoodEncyclopediaItem) => {
    tryConsumeCounter('encyclopediaItemsOpened', 'Food Encyclopedia Items', () => {
      setSelectedFood(item);
    });
  };

  const handleSelectCity = (city: IndianCityOption) => {
    setSelectedCity(city);
    saveSelectedCityForUser(account.id, city);
    setCityPickerOpen(false);
    setCitySearch('');
    showToast(`Location set to ${city.label}`);
  };

  const resetAllFilters = () => {
    setQuery('');
    setActiveLetter('All');
    setActiveCategory('All 8 Categories');
    setActiveRegion('All');
    setActiveBodyGoal('All');
    setWorkoutTiming('All');
    setRareOnly(false);
    setLiveLookupError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#ECEEF2]/95 flex justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="food-encyclopedia-title"
      data-testid="food-encyclopedia-modal"
    >
      <div className="w-full max-w-[430px] h-full bg-[#F8F9FA] flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-[#E5E7EB]">
        {/* 1. TOP STICKY WHITE HEADER & A-Z SEARCH */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 pt-4 pb-3 space-y-2.5 shrink-0">
          {/* Top Bar: Untruncated Title + Subtitle + City Selector + Buy List Cart */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Food Encyclopedia"
                  className="w-9 h-9 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h1
                  id="food-encyclopedia-title"
                  className="font-display font-extrabold text-[19px] text-[#111827] leading-tight whitespace-nowrap"
                >
                  Food Encyclopedia
                </h1>
              </div>

              {/* Jet-Black Buy List Cart Pill */}
              <button
                type="button"
                data-testid="encyclopedia-buy-list-btn"
                onClick={() => setBuyDrawerOpen(true)}
                className="h-9 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Buy List ({totalBuyCount})</span>
              </button>
            </div>

            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <p className="text-[11px] font-medium text-[#6B7280] pl-0.5 leading-snug">
                  ICMR-NIN Verified Indian Food &amp; Grocery Database + Live AI
                </p>
                <span
                  data-testid="encyclopedia-quota-pill"
                  className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10px] font-bold text-[#374151] shrink-0 tabular-nums"
                >
                  {encyclopediaQuota.badgeText}
                </span>
              </div>

              {/* All-India State & City Selector Pill */}
              <button
                type="button"
                data-testid="encyclopedia-city-selector-btn"
                onClick={() => setCityPickerOpen(true)}
                className="h-7 px-2.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:border-[#9CA3AF] text-[#111827] text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
              >
                <MapPin className="w-3 h-3 text-[#10B981] shrink-0" />
                <span>{selectedCity.label}</span>
                <ChevronDown className="w-3 h-3 text-[#6B7280] shrink-0" />
              </button>
            </div>
          </div>

          {/* 2-Tab Switcher: A–Z Encyclopedia vs Food & Sabzi Timing Guide */}
          <div
            role="tablist"
            aria-label="Food Encyclopedia sections"
            className="grid grid-cols-2 gap-1.5 bg-[#F8F9FA] p-1 rounded-full border border-[#E5E7EB]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeViewTab === 'browse'}
              data-testid="encyclopedia-tab-browse"
              onClick={() => setActiveViewTab('browse')}
              className={`h-8 px-2.5 rounded-full text-[11.5px] font-semibold transition-colors whitespace-nowrap truncate ${
                activeViewTab === 'browse'
                  ? 'bg-[#111827] text-white'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              A–Z Encyclopedia
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeViewTab === 'timing'}
              data-testid="encyclopedia-tab-timing"
              onClick={() => setActiveViewTab('timing')}
              className={`h-8 px-2.5 rounded-full text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap truncate ${
                activeViewTab === 'timing'
                  ? 'bg-[#111827] text-white'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
              <span className="truncate">Food &amp; Sabzi Timing</span>
            </button>
          </div>

          {activeViewTab === 'browse' && (
            <>
              {/* Minimalist Search Bar (Auto-triggers Live AI lookup at 600ms or immediately on Enter) */}
              <form
                className="relative"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (filteredFoods.length === 0 && unfilteredQueryMatches.length > 0) {
                    setActiveLetter('All');
                    setActiveCategory('All 8 Categories');
                    setActiveRegion('All');
                    setActiveBodyGoal('All');
                    setWorkoutTiming('All');
                    setRareOnly(false);
                    return;
                  }
                  if (trimmedQuery.length >= 2 && !hasStrongCatalogMatch) {
                    autoAttemptedQueriesRef.current.delete(trimmedQuery.toLowerCase());
                    void handleLiveLookup(trimmedQuery);
                  }
                }}
              >
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    const next = e.target.value;
                    setQuery(next);
                    if (next.trim().length > 0 && activeLetter !== 'All') {
                      setActiveLetter('All');
                    }
                  }}
                  placeholder="Search Amla, Beetroot, Amrud, Dhaniya, Blueberry, or any food..."
                  aria-label="Search Indian foods, vegetables, fruits, dal, or brands"
                  data-testid="encyclopedia-search-input"
                  className="w-full h-10 pl-10 pr-9 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827] focus:bg-white transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="w-6 h-6 rounded-full bg-[#E5E7EB] text-[#374151] flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>

              {/* Horizontal A-Z Alphabet Quick-Filter Strip */}
              <div
                className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5"
                role="tablist"
                aria-label="A to Z alphabetical filter"
                data-testid="encyclopedia-az-strip"
              >
                {ENCYCLOPEDIA_ALPHABET.map((letter) => {
                  const active = activeLetter === letter;
                  return (
                    <button
                      key={letter}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveLetter(letter)}
                      className={`h-7 min-w-[28px] px-2 rounded-full text-[11px] font-bold shrink-0 transition-all ${
                        active
                          ? 'bg-[#111827] text-white'
                          : 'bg-[#F8F9FA] text-[#4B5563] border border-[#E5E7EB] hover:border-[#9CA3AF]'
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </header>

        {/* Scrollable Filter Rows + Food Cards List (or Timing Guide Tab) */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {activeViewTab === 'timing' ? (
            <div className="pb-6">
              <FoodTimingGuidePanel
                userId={account.id}
                dietPreference={account.onboarding.dietPreference}
                testIdPrefix="encyclopedia"
              />
            </div>
          ) : (
            <>
          {/* Module 4 Launcher: Affordable Protein & Grocery Price Intelligence */}
          {onOpenAffordableProtein && (
            <button
              type="button"
              data-testid="encyclopedia-affordable-protein-btn"
              onClick={onOpenAffordableProtein}
              className="w-full text-left rounded-[22px] bg-white border border-[#E5E7EB] hover:border-[#111827] px-3.5 py-3 flex items-center justify-between gap-2.5 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                  <IndianRupee className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display font-bold text-[13.5px] text-[#111827] truncate">
                      Affordable Protein &amp; Price ₹
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-[#ECFDF5] text-[#047857] text-[10px] font-extrabold shrink-0">
                      Best / ₹10
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B7280] truncate">
                    Compare Soya, Dal, Chana &amp; Paneer prices in {selectedCity.city}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
            </button>
          )}

          {/* 2. ALL 8 CATEGORY PILLS */}
          <section aria-label="Food categories" className="space-y-2">
            <div
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
              data-testid="encyclopedia-category-pills"
            >
              {ENCYCLOPEDIA_CATEGORIES.map((category) => {
                const active = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      setActiveCategory(category);
                      if (category !== 'Vegetables (Sabzi)' && category !== 'All 8 Categories') {
                        setRareOnly(false);
                      }
                    }}
                    className={`h-8 px-3.5 rounded-full text-[12px] font-semibold shrink-0 border inline-flex items-center gap-1.5 transition-all ${
                      active
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-white text-[#111827] border-[#E5E7EB] hover:border-[#9CA3AF]'
                    }`}
                  >
                    {!active && <CategoryPillIcon category={category} />}
                    <span>{category}</span>
                  </button>
                );
              })}
            </div>

            {/* 11 STATE / REGION FILTER TAGS + RARE SABZI TOGGLE */}
            <div
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
              data-testid="encyclopedia-region-tags"
            >
              {(activeCategory === 'All 8 Categories' ||
                activeCategory === 'Vegetables (Sabzi)') && (
                <button
                  type="button"
                  onClick={() => setRareOnly((prev) => !prev)}
                  className={`h-7 px-3 rounded-full text-[11px] font-bold shrink-0 border inline-flex items-center gap-1 transition-all ${
                    rareOnly
                      ? 'bg-[#ECFDF5] text-[#047857] border-[#10B981]'
                      : 'bg-white text-[#047857] border-[#A7F3D0] hover:bg-[#ECFDF5]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Rare Sabzi</span>
                </button>
              )}

              {ENCYCLOPEDIA_REGIONS.map((region) => {
                const active = activeRegion === region;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setActiveRegion(region)}
                    className={`h-7 px-3 rounded-full text-[11px] font-semibold shrink-0 border transition-all ${
                      active
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:border-[#9CA3AF]'
                    }`}
                  >
                    {region === 'All' ? 'All Regions' : region}
                  </button>
                );
              })}
            </div>
            {/* PRE-WORKOUT / YOGA & POST-WORKOUT RECOVERY QUICK FILTER PILLS */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                  <span className="text-[11px] font-bold text-[#374151]">
                    Workout &amp; Activity Fuel
                  </span>
                </div>
                {activeActivityId && (
                  <span className="text-[10.5px] font-semibold text-[#059669]">
                    Mode: {getFitnessActivityById(activeActivityId).shortName}
                  </span>
                )}
              </div>
              <div
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                data-testid="encyclopedia-workout-filter-bar"
              >
                {WORKOUT_FILTER_OPTIONS.map((opt) => {
                  const active = workoutTiming === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      data-testid={`workout-filter-${opt.id}`}
                      onClick={() =>
                        setWorkoutTiming((prev) => (prev === opt.id ? 'All' : opt.id))
                      }
                      className={`h-8 px-3.5 rounded-full text-[11.5px] font-semibold shrink-0 border transition-all ${
                        active
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-white text-[#111827] border-[#E5E7EB] hover:border-[#10B981]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* FILTER BY BODY GOAL HORIZONTAL PILL BAR (All, Skin, Hair, Liver, Heart, Bones, Digestion, Brain, Muscle) */}
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 px-0.5">
                <HeartPulse className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span className="text-[11px] font-bold text-[#374151]">Filter by Body Goal</span>
              </div>
              <div
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                data-testid="encyclopedia-body-goal-bar"
              >
                {BODY_GOAL_FILTER_OPTIONS.map((goal) => {
                  const active = activeBodyGoal === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      data-testid={`body-goal-pill-${goal}`}
                      onClick={() => setActiveBodyGoal(goal)}
                      className={`h-7 px-3 rounded-full text-[11px] font-semibold shrink-0 border transition-all ${
                        active
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-[#ECFDF5]/65 text-[#065F46] border-[#A7F3D0] hover:bg-[#ECFDF5]'
                      }`}
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Section Header & Results Count */}
          <div className="flex items-center justify-between gap-2 px-0.5 pt-0.5">
            <h2 className="font-display font-semibold text-[15px] text-[#111827] truncate">
              {!query &&
              activeLetter === 'All' &&
              activeCategory === 'All 8 Categories' &&
              activeRegion === 'All' &&
              activeBodyGoal === 'All' &&
              workoutTiming === 'All' &&
              !rareOnly
                ? `Popular in ${selectedCity.label}`
                : workoutTiming === 'pre_workout_yoga'
                  ? 'Pre-Workout / Yoga Foods'
                  : workoutTiming === 'post_workout_recovery'
                    ? 'Post-Workout Recovery Foods'
                    : activeBodyGoal !== 'All'
                      ? `Best Foods for ${activeBodyGoal}`
                      : activeCategory !== 'All 8 Categories'
                        ? activeCategory
                        : activeRegion !== 'All'
                          ? `${activeRegion} Specialties`
                          : 'Filtered Foods'}
            </h2>
            <div className="flex items-center gap-2 shrink-0 text-[12px] text-[#6B7280]">
              <span className="tabular-nums font-medium">
                {filteredFoods.length} {filteredFoods.length === 1 ? 'item' : 'items'}
              </span>
              {(query ||
                activeLetter !== 'All' ||
                activeCategory !== 'All 8 Categories' ||
                activeRegion !== 'All' ||
                activeBodyGoal !== 'All' ||
                workoutTiming !== 'All' ||
                rareOnly) && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="font-semibold text-[#111827] underline underline-offset-2"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* AUTOMATIC LIVE AI LOADING CARD (ZERO-DEAD-END GENERATOR) */}
          {liveLookupLoading && (
            <section
              role="status"
              aria-live="polite"
              data-testid="encyclopedia-auto-loading-card"
              className="bg-white rounded-[22px] border border-[#10B981]/50 p-4 shadow-[0_2px_12px_rgba(16,185,129,0.08)] space-y-3"
            >
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center shrink-0">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-[14px] text-[#111827] leading-snug">
                    Fetching ICMR-NIN &amp; Google Nutrition Data for &lsquo;
                    {liveLookupQuery || trimmedQuery}&rsquo;...
                  </p>
                  <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-relaxed">
                    Gathering verified macros, vitamins, minerals, raw vs cooked adjustments, and
                    best eating times — then saving automatically for instant future search.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1 animate-pulse" aria-hidden="true">
                <span className="h-5 w-14 rounded-full bg-[#FEF2F2]" />
                <span className="h-5 w-14 rounded-full bg-[#FFFBEB]" />
                <span className="h-5 w-14 rounded-full bg-[#EFF6FF]" />
                <span className="h-5 w-16 rounded-full bg-[#F3F4F6]" />
              </div>
            </section>
          )}

          {/* LIVE AI + GOOGLE SEARCH ACTION / RETRY CARD */}
          {!liveLookupLoading && showLiveLookupCard && (
            <section
              data-testid="encyclopedia-live-lookup-card"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)] space-y-3"
            >
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center shrink-0">
                  <Globe className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-[14px] text-[#111827] leading-snug">
                    Search Live ICMR-NIN &amp; Brand Database for &lsquo;{trimmedQuery}&rsquo;
                  </p>
                  <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-relaxed">
                    Fetch complete per-100g nutrition, raw vs cooked adjustments, body benefits, and
                    cache it permanently for instant future access.
                  </p>
                </div>
              </div>

              {liveLookupError && (
                <div
                  role="alert"
                  data-testid="encyclopedia-live-error"
                  className="rounded-[14px] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2.5 flex items-start gap-2 text-[12px] text-[#991B1B]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                  <span>{liveLookupError}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    autoAttemptedQueriesRef.current.delete(trimmedQuery.toLowerCase());
                    void handleLiveLookup(trimmedQuery);
                  }}
                  data-testid="encyclopedia-live-lookup-btn"
                  className="flex-1 h-10 px-4 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {liveLookupError ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Retry Live Search</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>Fetch Live Nutrition</span>
                    </>
                  )}
                </button>
              </div>

              {liveLookupError && filteredFoods.length === 0 && (
                <div className="pt-1 border-t border-[#F3F4F6] space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#6B7280]">
                    Or explore popular pre-loaded foods:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {['Amla', 'Beetroot', 'Guava (Amrud)', 'Coriander', 'Blueberry'].map(
                      (quickItem) => (
                        <button
                          key={quickItem}
                          type="button"
                          onClick={() => {
                            setQuery(quickItem);
                            setActiveLetter('All');
                            setActiveCategory('All 8 Categories');
                            setActiveRegion('All');
                            setActiveBodyGoal('All');
                            setWorkoutTiming('All');
                            setRareOnly(false);
                          }}
                          className="h-7 px-3 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:border-[#111827] text-[11px] font-semibold text-[#111827] transition-colors"
                        >
                          {quickItem}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* FILTER RESCUE CARD: Query matched foods in another category/region/goal */}
          {filteredFoods.length === 0 && trimmedQuery.length > 0 && unfilteredQueryMatches.length > 0 && (
            <section
              data-testid="encyclopedia-filter-rescue-card"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-5 text-center space-y-2.5"
            >
              <p className="font-display font-bold text-[15px] text-[#111827]">
                Found {unfilteredQueryMatches.length}{' '}
                {unfilteredQueryMatches.length === 1 ? 'match' : 'matches'} for &lsquo;{trimmedQuery}
                &rsquo; in other categories
              </p>
              <p className="text-[12px] text-[#6B7280]">
                Clear active category, region, or goal filters to view all matching foods.
              </p>
              <button
                type="button"
                data-testid="encyclopedia-show-all-matches-btn"
                onClick={() => {
                  setActiveLetter('All');
                  setActiveCategory('All 8 Categories');
                  setActiveRegion('All');
                  setActiveBodyGoal('All');
                  setWorkoutTiming('All');
                  setRareOnly(false);
                }}
                className="h-9 px-4 rounded-full bg-[#111827] text-white text-[12px] font-semibold"
              >
                Show All Matches
              </button>
            </section>
          )}

          {/* 4. CLEAN MINIMALIST WHITE FOOD CARDS */}
          {filteredFoods.length === 0 ? (
            !showLiveLookupCard && !liveLookupLoading && unfilteredQueryMatches.length === 0 && (
              <div className="bg-white rounded-[22px] border border-[#E5E7EB] p-8 text-center space-y-2.5">
                <p className="font-display font-bold text-[15px] text-[#111827]">
                  No foods matched your current filters
                </p>
                <p className="text-[12.5px] text-[#6B7280]">
                  Try searching by English or Hindi name (like Amla, Beetroot, Amrud, Dhaniya, or Blueberry).
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="h-9 px-4 rounded-full bg-[#111827] text-white text-[12px] font-semibold"
                >
                  Show All Foods
                </button>
              </div>
            )
          ) : (
            <div className="space-y-2.5 pb-6" data-testid="encyclopedia-food-list">
              {filteredFoods.map((item) => {
                const buyQty = buyQtyMap.get(item.id) ?? 0;
                const isLogged = Boolean(loggedIds[item.id]);
                const isJustFetched = lastFetchedFoodId === item.id;
                return (
                  <article
                    key={item.id}
                    data-testid={`encyclopedia-card-${item.id}`}
                    className={`bg-white rounded-[22px] border p-3 shadow-xs transition-all ${
                      isJustFetched
                        ? 'border-[#10B981] ring-2 ring-[#ECFDF5]'
                        : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Clickable Photo + Info to open full Food Intelligence Detail Sheet */}
                      <button
                        type="button"
                        onClick={() => handleOpenFoodDetail(item)}
                        className="shrink-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] rounded-[16px]"
                        aria-label={`View full nutrition details for ${item.foodName}`}
                      >
                        <FoodSquarePhoto item={item} />
                      </button>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenFoodDetail(item)}
                          className="w-full text-left focus:outline-none group"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <FssaiDot isVeg={item.isVeg} />
                            <h3 className="font-display font-semibold text-[15px] text-[#111827] leading-snug truncate group-hover:underline">
                              {item.foodName} · {item.regionalName}
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {item.brandName ? (
                              <>
                                <span className="inline-flex items-center rounded-full bg-[#F3F4F6] text-[#111827] px-2 py-0.5 text-[10.5px] font-semibold">
                                  {item.brandName}
                                </span>
                                <span className="inline-flex items-center rounded-full bg-[#ECFDF5] text-[#065F46] px-2 py-0.5 text-[10.5px] font-semibold">
                                  Verified Label
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="inline-flex items-center rounded-full bg-[#ECFDF5] text-[#065F46] px-2 py-0.5 text-[10.5px] font-semibold">
                                  ICMR-NIN Verified
                                </span>
                                {item.region !== 'All India' && (
                                  <span className="text-[11px] font-medium text-[#6B7280]">
                                    {item.region}
                                  </span>
                                )}
                              </>
                            )}
                            <span
                              data-testid={`source-badge-${item.id}`}
                              className="inline-flex items-center gap-0.5 rounded-full bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB] px-2 py-0.5 text-[10px] font-semibold"
                            >
                              {item.isLiveFetched ? (
                                <>
                                  <Sparkles className="w-2.5 h-2.5 text-[#10B981]" />
                                  <span>Source: Live Google Search + Gemini</span>
                                </>
                              ) : (
                                <span>Source: ICMR-NIN Base</span>
                              )}
                            </span>
                          </div>
                        </button>

                        {/* Soft Pastel Macro Pills (Red P, Amber C, Blue F, Neutral kcal) */}
                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          <span className="px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C] font-mono text-[10.5px] font-bold tabular-nums">
                            {item.protein}g P
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] font-mono text-[10.5px] font-bold tabular-nums">
                            {item.carbs}g C
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-mono text-[10.5px] font-bold tabular-nums">
                            {item.totalFat}g F
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#111827] font-mono text-[10.5px] font-bold tabular-nums">
                            {item.calories} kcal
                          </span>
                        </div>

                        {/* Personal Profile Status Pill + Body Systems + Best/Avoid Timing + Benefits vs Considerations */}
                        {(() => {
                          const bodyGoals = getFoodBodyGoals(item).slice(0, 3);
                          const timing = resolveFoodTimingForItem(item);
                          const personalMatch = evaluateEncyclopediaItemPersonalMatch(
                            item,
                            activeRiskProfile,
                          );
                          return (
                            <div className="pt-1 space-y-1.5">
                              {/* Personalized Status Pill */}
                              <div className="flex flex-wrap items-center gap-1">
                                <span
                                  data-testid={`card-personal-match-${item.id}`}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                                    personalMatch.severity === 'red'
                                      ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                                      : personalMatch.severity === 'amber'
                                        ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                                        : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                                  }`}
                                >
                                  {personalMatch.severity === 'red' ? (
                                    <ShieldAlert className="w-2.5 h-2.5 shrink-0" />
                                  ) : personalMatch.severity === 'amber' ? (
                                    <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                                  ) : (
                                    <ShieldCheck className="w-2.5 h-2.5 text-[#10B981] shrink-0" />
                                  )}
                                  <span>{personalMatch.pillLabel}</span>
                                </span>
                              </div>

                              <div
                                data-testid={`card-body-badges-${item.id}`}
                                className="flex flex-wrap items-center gap-1"
                              >
                                {bodyGoals.map((goal) => (
                                  <span
                                    key={goal}
                                    className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[10px] font-bold"
                                  >
                                    {goal}
                                  </span>
                                ))}
                              </div>

                              {/* Grounded Timing Badges: Best Time (Green) + Avoid/Limit (Amber) */}
                              <div
                                data-testid={`card-timing-badges-${item.id}`}
                                className="flex flex-wrap items-center gap-1"
                              >
                                <span
                                  data-testid={`card-timing-best-${item.id}`}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[10px] font-semibold"
                                >
                                  <Clock className="w-2.5 h-2.5 text-[#10B981] shrink-0" />
                                  <span>{timing.bestTime}</span>
                                </span>
                                <span
                                  data-testid={`card-timing-avoid-${item.id}`}
                                  className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[10px] font-semibold"
                                >
                                  {timing.avoidTime}
                                </span>
                              </div>

                              {/* Compact Benefits (Green) vs Considerations & Limits (Amber) Split */}
                              <div
                                data-testid={`card-benefits-considerations-${item.id}`}
                                className="grid grid-cols-1 gap-1 pt-0.5"
                              >
                                <p className="text-[10.5px] leading-snug rounded-[10px] bg-[#ECFDF5]/70 border border-[#A7F3D0]/70 px-2 py-1 text-[#065F46] line-clamp-1">
                                  <CheckCircle2 className="w-2.5 h-2.5 inline mr-1 text-[#10B981] -mt-0.5" />
                                  <strong className="font-bold">Benefits:</strong>{' '}
                                  {personalMatch.benefitsSummary[0]}
                                </p>
                                <p className="text-[10.5px] leading-snug rounded-[10px] bg-[#FFFBEB]/80 border border-[#FDE68A]/80 px-2 py-1 text-[#92400E] line-clamp-1">
                                  <AlertTriangle className="w-2.5 h-2.5 inline mr-1 text-[#D97706] -mt-0.5" />
                                  <strong className="font-bold">Considerations:</strong>{' '}
                                  {personalMatch.considerationsSummary[0]}
                                </p>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Action Footer: Details link + + Log & + Buy pills */}
                    <div className="mt-2.5 pt-2.5 border-t border-[#E5E7EB]/80 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenFoodDetail(item)}
                        className="text-[11.5px] font-semibold text-[#6B7280] hover:text-[#111827] transition-colors"
                      >
                        Nutrition &amp; Vitamins →
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleQuickLog(item, '100g', item.defaultCookingMethod)}
                          data-testid={`log-btn-${item.id}`}
                          className={`h-8 px-3.5 rounded-full text-[11.5px] font-semibold transition-colors ${
                            isLogged
                              ? 'bg-[#ECFDF5] text-[#065F46]'
                              : 'bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111827]'
                          }`}
                        >
                          {isLogged ? 'Logged ✓' : '+ Log'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddToBuy(item)}
                          data-testid={`buy-btn-${item.id}`}
                          className={`h-8 px-3.5 rounded-full text-[11.5px] font-semibold transition-colors ${
                            buyQty > 0
                              ? 'bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/40'
                              : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                          }`}
                        >
                          {buyQty > 0 ? `Added (${buyQty})` : '+ Buy'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
            </>
          )}
        </div>

        {/* Live Action Toast */}
        {toastMessage && (
          <div
            role="status"
            className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-[95] px-4 py-2.5 rounded-full bg-[#111827] text-white text-[12px] font-semibold shadow-xl flex items-center gap-2 max-w-[360px]"
          >
            <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </div>
        )}

        {/* Food Intelligence Detail Sheet (Module 2 Part 2) */}
        {selectedFood && (
          <FoodDetailSheet
            item={selectedFood}
            buyQty={buyQtyMap.get(selectedFood.id) ?? 0}
            totalBuyCount={totalBuyCount}
            riskProfile={activeRiskProfile}
            onClose={() => setSelectedFood(null)}
            onOpenBuyList={() => setBuyDrawerOpen(true)}
            onLogFood={(item, serving, method, resolvedPhoto) =>
              handleQuickLog(item, serving, method, resolvedPhoto)
            }
            onAddToBuyList={handleAddToBuy}
          />
        )}

        {/* SMART BUY LIST & SHOPS MODAL (Module 2 Part 4) */}
        {buyDrawerOpen && (
          <SmartBuyListModal
            accountId={account.id}
            buyList={buyList}
            catalog={allCatalogFoods}
            selectedCity={selectedCity}
            riskProfile={activeRiskProfile}
            onClose={() => setBuyDrawerOpen(false)}
            onOpenCityPicker={() => setCityPickerOpen(true)}
            onUpdateQty={(foodId, delta) =>
              setBuyList(updateBuyListItemQuantity(account.id, foodId, delta))
            }
            onRemoveItem={(foodId) => setBuyList(removeBuyListItem(account.id, foodId))}
            onClearAll={() => setBuyList(clearBuyListForUser(account.id))}
            onNotify={showToast}
          />
        )}

        {/* ALL-INDIA STATE & CITY SELECTOR MODAL (z-[90] so it layers over Buy List too) */}
        {cityPickerOpen && (
          <div
            className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
            role="dialog"
            aria-modal="true"
            aria-labelledby="city-picker-title"
            data-testid="encyclopedia-city-picker-modal"
          >
            <div className="w-full max-w-[390px] max-h-[80vh] bg-white rounded-[24px] border border-[#E5E7EB] shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 pt-4 pb-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
                <div>
                  <h2
                    id="city-picker-title"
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
                  placeholder="Search Gwalior, Jabalpur, Jaipur, Kochi, Patna, Guwahati..."
                  data-testid="city-picker-search-input"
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
