import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Award,
  Check,
  ChevronDown,
  ExternalLink,
  Globe,
  IndianRupee,
  LayoutGrid,
  Loader2,
  MapPin,
  PencilLine,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Table2,
  Users,
  X,
} from 'lucide-react';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../../data/foodEncyclopediaData';
import {
  getInitialCityGroceryIntelligence,
  getLocalCityGroceryPrices,
  hydrateCityGroceryPrices,
  refreshCityMarketRates,
  refreshLiveCityGroceryIntelligence,
  submitCommunityLocalPrice,
} from '../../services/affordableProteinService';
import {
  addFoodToBuyList,
  addMultipleFoodsToBuyList,
  clearBuyListForUser,
  getBuyListForUser,
  getSelectedCityForUser,
  removeBuyListItem,
  saveSelectedCityForUser,
  updateBuyListItemQuantity,
} from '../../services/buyListService';
import type {
  AiCoachGroundingSource,
  BuyListItem,
  FoodEncyclopediaItem,
  IndianCityOption,
  UserAccount,
} from '../../types/nutriscan';
import {
  AFFORDABLE_PROTEIN_CATALOG,
  computeProteinPer10Inr,
  convertSubmittedPriceToPer100,
  formatCityStateDisplay,
  formatInrPrice,
  proteinItemToBuyListFood,
  resolveAndSortProteinLeaderboard,
  shouldShowEggsByDefault,
  type AffordableProteinItem,
  type CityGroceryPriceOverride,
  type PriceInputUnit,
  type ProteinSortOption,
  type ResolvedProteinRow,
} from '../../utils/affordableProteinEngine';
import {
  budgetItemToBuyListEntry,
  type CityGroceryIntelligence,
  type MonthlyBudgetBasketPlan,
} from '../../utils/cityGroceryBudgetEngine';
import { ALL_INDIA_CITIES } from '../../utils/foodEncyclopediaEngine';
import { CATEGORY_FALLBACK_PHOTO } from '../encyclopedia/foodCategoryImages';
import { SmartBuyListModal } from '../encyclopedia/SmartBuyListModal';
import { CityGroceryDashboardView } from './CityGroceryDashboardView';
import { MonthlyBudgetPlannerView } from './MonthlyBudgetPlannerView';

interface AffordableProteinModalProps {
  account: UserAccount;
  onClose: () => void;
  onBuyListUpdated?: () => void;
}

const FEATURED_CITIES = [
  'Bhopal',
  'Indore',
  'Gwalior',
  'New Delhi',
  'Mumbai',
  'Jaipur',
  'Bengaluru',
];

type PriceHubTab = 'protein' | 'city_grocery' | 'budget_planner';

function FssaiSquareDot({ isVeg }: { isVeg: boolean }) {
  return (
    <span
      title={isVeg ? 'FSSAI Vegetarian' : 'FSSAI Non-Vegetarian / Egg'}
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

function ProteinFoodThumb({ item }: { item: AffordableProteinItem }) {
  const fallback = CATEGORY_FALLBACK_PHOTO[item.category];
  const [remoteLoaded, setRemoteLoaded] = useState(false);
  const [remoteFailed, setRemoteFailed] = useState(false);

  useEffect(() => {
    setRemoteLoaded(false);
    setRemoteFailed(false);
  }, [item.id, item.photoUrl]);

  return (
    <div className="relative w-14 h-14 rounded-[16px] overflow-hidden shrink-0 bg-[#F3F4F6] border border-[#E5E7EB]">
      <img
        src={fallback}
        alt=""
        aria-hidden="true"
        className="w-full h-full object-cover"
      />
      {item.photoUrl && !remoteFailed && (
        <img
          src={item.photoUrl}
          alt={item.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setRemoteLoaded(true)}
          onError={() => setRemoteFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
            remoteLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}

export function AffordableProteinModal({
  account,
  onClose,
  onBuyListUpdated,
}: AffordableProteinModalProps) {
  const [activeTab, setActiveTab] = useState<PriceHubTab>('protein');

  const [selectedCity, setSelectedCity] = useState<IndianCityOption>(() =>
    getSelectedCityForUser(account.id),
  );
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');

  const [cityOverrides, setCityOverrides] = useState<
    Record<string, CityGroceryPriceOverride>
  >(() => getLocalCityGroceryPrices(getSelectedCityForUser(account.id)));

  // Module 4 Part 2: City Grocery Intelligence state
  const [cityGroceryIntel, setCityGroceryIntel] = useState<CityGroceryIntelligence>(() =>
    getInitialCityGroceryIntelligence(getSelectedCityForUser(account.id)),
  );
  const [refreshingCityIntel, setRefreshingCityIntel] = useState(false);
  const [cityIntelSources, setCityIntelSources] = useState<AiCoachGroundingSource[]>([]);
  const [cityIntelError, setCityIntelError] = useState<string | null>(null);

  const [sortBy, setSortBy] = useState<ProteinSortOption>('best_value');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [includeEggs, setIncludeEggs] = useState<boolean>(() =>
    shouldShowEggsByDefault(account.onboarding.dietPreference),
  );

  const [buyList, setBuyList] = useState<BuyListItem[]>(() =>
    getBuyListForUser(account.id),
  );
  const [customBuyCatalog, setCustomBuyCatalog] = useState<FoodEncyclopediaItem[]>([]);
  const [buyDrawerOpen, setBuyDrawerOpen] = useState(false);

  // Crowdsourced local price editor state
  const [editingRow, setEditingRow] = useState<ResolvedProteinRow | null>(null);
  const [priceInputValue, setPriceInputValue] = useState('');
  const [priceInputUnit, setPriceInputUnit] = useState<PriceInputUnit>('per_100');
  const [savingPrice, setSavingPrice] = useState(false);
  const [priceInputError, setPriceInputError] = useState<string | null>(null);

  // Live Google-grounded market rates state
  const [refreshingRates, setRefreshingRates] = useState(false);
  const [marketBanner, setMarketBanner] = useState<{
    note: string;
    grounded: boolean;
    sources: AiCoachGroundingSource[];
    updatedAtLabel: string;
  } | null>(null);
  const [marketError, setMarketError] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Load city prices & regional grocery intel whenever selected city changes
  useEffect(() => {
    let cancelled = false;
    setCityOverrides(getLocalCityGroceryPrices(selectedCity));
    setCityGroceryIntel(getInitialCityGroceryIntelligence(selectedCity));
    setCityIntelSources([]);
    setCityIntelError(null);
    setMarketBanner(null);
    setMarketError(null);
    void hydrateCityGroceryPrices(selectedCity).then((hydrated) => {
      if (!cancelled) {
        setCityOverrides(hydrated);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedCity]);

  const rows = useMemo(
    () =>
      resolveAndSortProteinLeaderboard(AFFORDABLE_PROTEIN_CATALOG, cityOverrides, {
        sortBy,
        includeEggs,
      }),
    [cityOverrides, sortBy, includeEggs],
  );

  const totalBuyCount = useMemo(
    () => buyList.reduce((acc, item) => acc + item.quantity, 0),
    [buyList],
  );

  const buyQtyByProteinId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of AFFORDABLE_PROTEIN_CATALOG) {
      const targetId = item.linkedFoodId || `protein_${item.id}`;
      const match = buyList.find(
        (b) => b.foodId === targetId || b.foodId === `protein_${item.id}`,
      );
      if (match) {
        map.set(item.id, match.quantity);
      }
    }
    return map;
  }, [buyList]);

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return ALL_INDIA_CITIES;
    return ALL_INDIA_CITIES.filter(
      (c) =>
        c.city.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q),
    );
  }, [citySearch]);

  const handleSelectCity = (city: IndianCityOption) => {
    setSelectedCity(city);
    saveSelectedCityForUser(account.id, city);
    setCityPickerOpen(false);
    setCitySearch('');
    showToast(`Switched rates to ${formatCityStateDisplay(city)}`);
  };

  const registerCustomBuyFoods = (foods: FoodEncyclopediaItem[]) => {
    setCustomBuyCatalog((prev) => {
      const map = new Map<string, FoodEncyclopediaItem>();
      for (const f of prev) map.set(f.id, f);
      for (const f of foods) map.set(f.id, f);
      return Array.from(map.values());
    });
  };

  const handleAddToBuyList = (row: ResolvedProteinRow) => {
    const buyFood = proteinItemToBuyListFood(row.item, FOOD_ENCYCLOPEDIA_ITEMS);
    registerCustomBuyFoods([buyFood]);
    const updated = addFoodToBuyList(account.id, buyFood);
    setBuyList(updated);
    onBuyListUpdated?.();
    showToast(`Added ${row.item.name} to Smart Buy List`);
  };

  const handleAddSingleCityFoodToBuy = (food: FoodEncyclopediaItem) => {
    registerCustomBuyFoods([food]);
    const updated = addFoodToBuyList(account.id, food);
    setBuyList(updated);
    onBuyListUpdated?.();
    showToast(`Added ${food.foodName} to Smart Buy List`);
  };

  const handleAddFullMonthlyBasket = (plan: MonthlyBudgetBasketPlan) => {
    const entries = plan.items.map(budgetItemToBuyListEntry);
    registerCustomBuyFoods(entries.map((e) => e.food));
    const updated = addMultipleFoodsToBuyList(account.id, entries);
    setBuyList(updated);
    onBuyListUpdated?.();
    showToast(`Added ${entries.length} monthly essentials to Smart Buy List`);
    setBuyDrawerOpen(true);
  };

  const handleRefreshCityGroceryIntel = async () => {
    setRefreshingCityIntel(true);
    setCityIntelError(null);
    try {
      const result = await refreshLiveCityGroceryIntelligence(selectedCity);
      setCityGroceryIntel(result.intelligence);
      setCityIntelSources(result.sources);
      showToast(`Updated ${selectedCity.city} local grocery & mandi intel`);
    } catch (err) {
      setCityIntelError(
        err instanceof Error
          ? err.message
          : 'Could not refresh live city grocery intel right now.',
      );
    } finally {
      setRefreshingCityIntel(false);
    }
  };

  const openPriceEditor = (row: ResolvedProteinRow) => {
    setToastMessage(null);
    setEditingRow(row);
    setPriceInputUnit('per_100');
    setPriceInputValue(String(row.pricePer100Inr));
    setPriceInputError(null);
  };

  const convertedPreviewPer100 = useMemo(() => {
    const parsed = Number(priceInputValue);
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    return convertSubmittedPriceToPer100(parsed, priceInputUnit);
  }, [priceInputValue, priceInputUnit]);

  const handleSubmitLocalPrice = async () => {
    if (!editingRow) return;
    if (convertedPreviewPer100 === null) {
      setPriceInputError('Please enter a valid price in ₹ greater than 0.');
      return;
    }

    setSavingPrice(true);
    setPriceInputError(null);
    try {
      const result = await submitCommunityLocalPrice({
        city: selectedCity,
        itemId: editingRow.item.id,
        submittedPricePer100Inr: convertedPreviewPer100,
        userId: account.id,
      });
      setCityOverrides(result.updatedMap);
      setEditingRow(null);
      showToast(
        `Updated ${editingRow.item.name} to ${formatInrPrice(result.record.pricePer100Inr)} / ${
          editingRow.item.unitKind === 'ml' ? '100ml' : '100g'
        } in ${selectedCity.city}`,
      );
    } catch {
      setPriceInputError('Could not save price right now. Please try again.');
    } finally {
      setSavingPrice(false);
    }
  };

  const handleRefreshMarketRates = async () => {
    setRefreshingRates(true);
    setMarketError(null);
    try {
      const result = await refreshCityMarketRates(selectedCity, account.id);
      setCityOverrides(result.updatedMap);
      const timeLabel = new Date(result.updatedAtIso).toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      });
      setMarketBanner({
        note:
          result.note ||
          `Updated ${result.updatedCount} retail & mandi rates for ${formatCityStateDisplay(
            selectedCity,
          )}.`,
        grounded: result.grounded,
        sources: result.sources,
        updatedAtLabel: timeLabel,
      });
      showToast(
        `Refreshed ${result.updatedCount} live rates for ${selectedCity.city}`,
      );
    } catch (err) {
      setMarketError(
        err instanceof Error
          ? err.message
          : 'Could not refresh live market rates right now.',
      );
    } finally {
      setRefreshingRates(false);
    }
  };

  const topValueRow = rows.find((r) => r.isBestValue) ?? rows[0];

  const unitOptionsForEditing: Array<{ id: PriceInputUnit; label: string }> =
    editingRow?.item.unitKind === 'ml'
      ? [
          { id: 'per_100', label: 'Per 100ml' },
          { id: 'per_500', label: 'Per 500ml' },
          { id: 'per_1000', label: 'Per 1 Litre' },
        ]
      : editingRow?.item.isEgg
        ? [
            { id: 'per_100', label: 'Per 2 Eggs (100g)' },
            { id: 'per_dozen', label: 'Per Dozen (12)' },
          ]
        : [
            { id: 'per_100', label: 'Per 100g' },
            { id: 'per_500', label: 'Per 500g' },
            { id: 'per_1000', label: 'Per 1 kg' },
          ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#ECEEF2]/95 flex justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="affordable-protein-title"
      data-testid="affordable-protein-modal"
    >
      <div className="w-full max-w-[430px] h-full bg-[#F8F9FA] flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-[#E5E7EB]">
        {/* TOP STICKY WHITE HEADER */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 pt-4 pb-3 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onClose}
                data-testid="protein-close-btn"
                aria-label="Close Affordable Protein & Price Intelligence"
                className="w-8 h-8 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1
                  id="affordable-protein-title"
                  className="font-display font-extrabold text-[15.5px] tracking-[-0.015em] text-[#111827] leading-tight whitespace-nowrap"
                >
                  Affordable Protein &amp; Price ₹
                </h1>
                <p className="text-[11px] font-medium text-[#6B7280] leading-tight mt-0.5">
                  ICMR-NIN Verified · Per 100g / 100ml
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="protein-buy-list-btn"
              onClick={() => setBuyDrawerOpen(true)}
              className="h-8 px-2.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Buy List ({totalBuyCount})</span>
            </button>
          </div>

          {/* City/State Selector Pill & Quick Refresh */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="protein-city-selector-btn"
              onClick={() => setCityPickerOpen(true)}
              className="h-8 px-3 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:border-[#111827] text-[#111827] text-[12px] font-semibold inline-flex items-center gap-1.5 min-w-0 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
              <span className="truncate">{formatCityStateDisplay(selectedCity)}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
            </button>

            <button
              type="button"
              data-testid="protein-refresh-rates-btn"
              onClick={() => void handleRefreshMarketRates()}
              disabled={refreshingRates}
              className="h-8 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] disabled:opacity-60 text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              {refreshingRates ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{refreshingRates ? 'Refreshing...' : 'Refresh Market Rates'}</span>
            </button>
          </div>

          {/* 3-Tab Price & Grocery Intelligence Hub Switcher */}
          <div
            role="tablist"
            aria-label="Price and Grocery Intelligence sections"
            className="grid grid-cols-3 gap-1.5 pt-0.5"
          >
            {(
              [
                { id: 'protein', label: 'Protein ₹' },
                { id: 'city_grocery', label: 'City Grocery' },
                { id: 'budget_planner', label: 'Budget Planner' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`price-hub-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-8 px-2 rounded-full text-[11.5px] font-bold border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#111827] text-white border-[#111827]'
                      : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* SCROLLABLE BODY */}
        <main className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 pb-10">
          {activeTab === 'city_grocery' ? (
            <CityGroceryDashboardView
              selectedCity={selectedCity}
              intelligence={cityGroceryIntel}
              topProteinRows={resolveAndSortProteinLeaderboard(
                AFFORDABLE_PROTEIN_CATALOG,
                cityOverrides,
                { sortBy: 'best_value', includeEggs },
              )}
              refreshing={refreshingCityIntel}
              sources={cityIntelSources}
              error={cityIntelError}
              onSelectCity={handleSelectCity}
              onOpenAllCities={() => setCityPickerOpen(true)}
              onRefreshIntel={() => void handleRefreshCityGroceryIntel()}
              onAddFoodToBuy={handleAddSingleCityFoodToBuy}
              onAddProteinRowToBuy={handleAddToBuyList}
            />
          ) : activeTab === 'budget_planner' ? (
            <MonthlyBudgetPlannerView
              key={`${selectedCity.label}_${cityGroceryIntel.updatedAtIso ?? 'base'}`}
              selectedCity={selectedCity}
              cityOverrides={cityOverrides}
              groceryIntel={cityGroceryIntel}
              defaultDietPreference={account.onboarding.dietPreference}
              onAddFullBasketToBuyList={handleAddFullMonthlyBasket}
            />
          ) : (
            <>
          {/* Top Value Highlight Card */}
          {topValueRow && (
            <section
              aria-label="Best value protein highlight"
              className="rounded-[22px] bg-white border border-[#E5E7EB] p-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#059669]">
                    #1 Value in {selectedCity.city}
                  </p>
                  <p className="font-display font-bold text-[14.5px] text-[#111827] truncate">
                    {topValueRow.item.name} · {formatInrPrice(topValueRow.pricePer100Inr)}
                  </p>
                  <p className="text-[11.5px] text-[#6B7280] truncate">
                    {topValueRow.item.proteinPer100.toFixed(1)}g protein per {topValueRow.item.unitLabel}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[12px] font-extrabold whitespace-nowrap shrink-0">
                {topValueRow.proteinPer10Inr.toFixed(1)}g / ₹10
              </span>
            </section>
          )}

          {/* Grounded Market Rates Result Banner */}
          {marketBanner && (
            <section
              data-testid="protein-market-banner"
              className="rounded-[22px] bg-white border border-[#A7F3D0] p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#047857]">
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {marketBanner.grounded
                      ? `Google-Grounded Market Rates · ${marketBanner.updatedAtLabel}`
                      : `Market Rate Estimate · ${marketBanner.updatedAtLabel}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMarketBanner(null)}
                  aria-label="Dismiss market rate notice"
                  className="text-[#9CA3AF] hover:text-[#111827]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[12px] text-[#374151] leading-snug">{marketBanner.note}</p>
              {marketBanner.sources.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {marketBanner.sources.map((src, idx) => (
                    <a
                      key={`${src.uri}_${idx}`}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-semibold text-[#111827] hover:border-[#111827]"
                    >
                      <span className="truncate max-w-[140px]">{src.title}</span>
                      <ExternalLink className="w-2.5 h-2.5 shrink-0 text-[#6B7280]" />
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}

          {marketError && (
            <div className="rounded-[18px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-[12px] font-medium text-[#B91C1C]">
              {marketError}
            </div>
          )}

          {/* Sort, View & Egg Filter Controls */}
          <section className="rounded-[22px] bg-white border border-[#E5E7EB] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#6B7280]">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#111827]" />
                Sort Leaderboard
              </span>

              <div className="flex items-center gap-1.5">
                {/* Eggs Toggle */}
                <button
                  type="button"
                  data-testid="protein-toggle-eggs"
                  onClick={() => setIncludeEggs((prev) => !prev)}
                  className={`h-7 px-2.5 rounded-full text-[11px] font-semibold border transition-colors ${
                    includeEggs
                      ? 'bg-[#111827] text-white border-[#111827]'
                      : 'bg-[#F8F9FA] text-[#4B5563] border-[#E5E7EB] hover:border-[#9CA3AF]'
                  }`}
                >
                  {includeEggs ? 'Eggs: On' : 'Include Eggs'}
                </button>

                {/* Cards / Table Switch */}
                <div className="inline-flex rounded-full bg-[#F8F9FA] border border-[#E5E7EB] p-0.5">
                  <button
                    type="button"
                    data-testid="protein-view-cards"
                    onClick={() => setViewMode('cards')}
                    aria-label="Card view"
                    className={`w-7 h-6 rounded-full flex items-center justify-center transition-colors ${
                      viewMode === 'cards'
                        ? 'bg-[#111827] text-white'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-testid="protein-view-table"
                    onClick={() => setViewMode('table')}
                    aria-label="Table view"
                    className={`w-7 h-6 rounded-full flex items-center justify-center transition-colors ${
                      viewMode === 'table'
                        ? 'bg-[#111827] text-white'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'best_value', label: 'Best per ₹10' },
                  { id: 'lowest_price', label: 'Lowest Price' },
                  { id: 'highest_protein', label: 'Highest Protein' },
                ] as const
              ).map((opt) => {
                const active = sortBy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`protein-sort-${opt.id}`}
                    onClick={() => setSortBy(opt.id)}
                    className={`h-8 px-2 rounded-xl text-[11.5px] font-bold border transition-colors ${
                      active
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* LEADERBOARD CARDS VIEW */}
          {viewMode === 'cards' ? (
            <section
              aria-label="Affordable protein leaderboard cards"
              className="space-y-2.5"
            >
              {rows.map((row, idx) => {
                const qtyInCart = buyQtyByProteinId.get(row.item.id) ?? 0;
                return (
                  <article
                    key={row.item.id}
                    data-testid={`protein-card-${row.item.id}`}
                    className="rounded-[22px] bg-white border border-[#E5E7EB] p-3.5 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <ProteinFoodThumb item={row.item} />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-start gap-1.5">
                              <span className="text-[11px] font-extrabold text-[#9CA3AF] mt-0.5 shrink-0">
                                #{idx + 1}
                              </span>
                              <span className="mt-0.5 shrink-0">
                                <FssaiSquareDot isVeg={row.item.isVeg} />
                              </span>
                              <h2 className="font-display font-bold text-[14px] text-[#111827] leading-snug">
                                {row.item.name}
                              </h2>
                            </div>
                            <p className="text-[11.5px] text-[#6B7280] mt-0.5 truncate">
                              {row.item.regionalName} · {row.item.unitLabel}
                            </p>
                          </div>

                          {row.isBestValue && (
                            <span
                              data-testid="protein-best-value-badge"
                              className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-[10.5px] font-extrabold shrink-0"
                            >
                              Best Value
                            </span>
                          )}
                        </div>

                        {/* Macro + Price + Protein per ₹10 Metric Chips */}
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          <span className="px-2 py-1 rounded-lg bg-[#FEF2F2] text-[#B91C1C] text-[11.5px] font-bold">
                            {row.item.proteinPer100.toFixed(1)}g Protein
                          </span>
                          <span
                            data-testid={`protein-price-${row.item.id}`}
                            className="px-2 py-1 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] text-[11.5px] font-bold"
                          >
                            ~{formatInrPrice(row.pricePer100Inr)}
                          </span>
                          <span
                            data-testid={`protein-per-10-${row.item.id}`}
                            className="px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[11.5px] font-extrabold"
                          >
                            ~{row.proteinPer10Inr.toFixed(1)}g / ₹10
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Price Origin & Action Bar */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F3F4F6]">
                      <div className="min-w-0 flex items-center gap-1.5 text-[11px] font-medium text-[#6B7280]">
                        {row.priceSource === 'community' ? (
                          <>
                            <Users className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                            <span
                              data-testid={`protein-source-${row.item.id}`}
                              className="truncate text-[#047857] font-semibold"
                            >
                              Community Verified Price · {row.contributorCount}{' '}
                              {row.contributorCount === 1 ? 'update' : 'updates'}
                            </span>
                          </>
                        ) : row.priceSource === 'market_ai' ? (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                            <span
                              data-testid={`protein-source-${row.item.id}`}
                              className="truncate text-[#047857] font-semibold"
                            >
                              Source: Live Google Search + Gemini · {selectedCity.city}
                            </span>
                          </>
                        ) : (
                          <span className="truncate">Source: ICMR-NIN Base</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-testid={`protein-update-price-btn-${row.item.id}`}
                          onClick={() => openPriceEditor(row)}
                          className="h-8 px-2.5 rounded-full bg-[#F8F9FA] hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[#111827] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          <PencilLine className="w-3 h-3 text-[#6B7280]" />
                          <span>Update Local Price ₹</span>
                        </button>

                        <button
                          type="button"
                          data-testid={`protein-buy-btn-${row.item.id}`}
                          onClick={() => handleAddToBuyList(row)}
                          className={`h-8 px-3 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1 transition-colors ${
                            qtyInCart > 0
                              ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]'
                              : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                          }`}
                        >
                          {qtyInCart > 0 ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>+ Buy ({qtyInCart})</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3 h-3" />
                              <span>Buy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            /* COMPACT COMPARISON TABLE VIEW */
            <section
              aria-label="Affordable protein comparison table"
              data-testid="protein-comparison-table"
              className="rounded-[22px] bg-white border border-[#E5E7EB] overflow-hidden"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-[10.5px] font-bold uppercase tracking-wider text-[#6B7280]">
                      <th className="py-2.5 pl-3 pr-2">Food (100g/ml)</th>
                      <th className="py-2.5 px-2 text-right">Protein</th>
                      <th className="py-2.5 px-2 text-right">Price</th>
                      <th className="py-2.5 px-2 text-right">Per ₹10</th>
                      <th className="py-2.5 pl-1 pr-3 text-right">Buy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6] text-[12px]">
                    {rows.map((row) => {
                      const qtyInCart = buyQtyByProteinId.get(row.item.id) ?? 0;
                      return (
                        <tr key={row.item.id} className="hover:bg-[#F8F9FA]/70">
                          <td className="py-2.5 pl-3 pr-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <FssaiSquareDot isVeg={row.item.isVeg} />
                              <div className="min-w-0">
                                <p className="font-bold text-[#111827] leading-tight truncate max-w-[125px]">
                                  {row.item.name}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => openPriceEditor(row)}
                                  className="text-[10px] font-semibold text-[#6B7280] underline decoration-dotted hover:text-[#111827]"
                                >
                                  Edit local ₹
                                </button>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-right font-bold text-[#B91C1C] whitespace-nowrap">
                            {row.item.proteinPer100.toFixed(1)}g
                          </td>
                          <td className="py-2.5 px-2 text-right font-bold text-[#111827] whitespace-nowrap">
                            ~{formatInrPrice(row.pricePer100Inr)}
                          </td>
                          <td className="py-2.5 px-2 text-right whitespace-nowrap">
                            <span className="inline-block px-2 py-0.5 rounded-lg bg-[#ECFDF5] text-[#047857] text-[11px] font-extrabold">
                              {row.proteinPer10Inr.toFixed(1)}g
                            </span>
                          </td>
                          <td className="py-2.5 pl-1 pr-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleAddToBuyList(row)}
                              className="h-7 px-2.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[10.5px] font-bold whitespace-nowrap inline-flex items-center justify-center"
                            >
                              {qtyInCart > 0 ? `+${qtyInCart}` : '+ Buy'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Helpful Educational Footer */}
          <p className="text-[11px] text-[#6B7280] text-center px-2 leading-relaxed">
            Protein values follow ICMR-NIN Indian Food Composition Tables (IFCT). Prices are
            indicative local mandi/retail estimates — update any item with your shop price to
            help neighbors in {selectedCity.city}.
          </p>
            </>
          )}
        </main>

        {/* TOAST FEEDBACK (Bottom-positioned and hidden when sheets/drawers are open) */}
        {toastMessage && !editingRow && !cityPickerOpen && !buyDrawerOpen && (
          <div className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] max-w-[380px] px-4 py-2 rounded-full bg-[#111827] text-white text-[12px] font-semibold shadow-xl whitespace-nowrap">
            {toastMessage}
          </div>
        )}

        {/* LOCAL PRICE UPDATER BOTTOM SHEET */}
        {editingRow && (
          <div
            className="fixed inset-0 z-[55] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Update Local Shop Price"
            data-testid="protein-price-editor-sheet"
          >
            <div className="w-full max-w-[430px] bg-white rounded-t-[28px] sm:rounded-[28px] border border-[#E5E7EB] p-5 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#059669]">
                    Crowdsourced Price · {selectedCity.city}
                  </p>
                  <h2 className="font-display font-extrabold text-[17px] text-[#111827] mt-0.5">
                    Update {editingRow.item.name} Price
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  aria-label="Close price editor"
                  className="w-8 h-8 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center text-[#111827]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Unit Picker */}
              <div className="space-y-1.5">
                <label className="text-[11.5px] font-bold text-[#374151]">
                  Select pack / mandi weight you bought
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {unitOptionsForEditing.map((opt) => {
                    const active = priceInputUnit === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`price-unit-${opt.id}`}
                        onClick={() => setPriceInputUnit(opt.id)}
                        className={`h-9 px-2 rounded-xl text-[11.5px] font-bold border transition-colors ${
                          active
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="local-price-input"
                  className="text-[11.5px] font-bold text-[#374151]"
                >
                  Enter local shop / mandi price (INR)
                </label>
                <div className="relative">
                  <IndianRupee className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="local-price-input"
                    data-testid="protein-price-input"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="0.5"
                    value={priceInputValue}
                    onChange={(e) => {
                      setPriceInputValue(e.target.value);
                      setPriceInputError(null);
                    }}
                    placeholder="e.g. 380 for 1kg"
                    className="w-full h-11 pl-10 pr-4 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] text-[15px] font-bold text-[#111827] focus:outline-none focus:border-[#111827] focus:bg-white"
                  />
                </div>
              </div>

              {/* Live Auto-Conversion Preview */}
              {convertedPreviewPer100 !== null && (
                <div
                  data-testid="protein-price-preview"
                  className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3 flex items-center justify-between gap-2"
                >
                  <div className="text-[12px] text-[#065F46]">
                    <p className="font-bold">
                      Auto-converted: {formatInrPrice(convertedPreviewPer100)} /{' '}
                      {editingRow.item.unitKind === 'ml' ? '100ml' : '100g'}
                    </p>
                    <p className="text-[11px] text-[#047857]">
                      Saves to {selectedCity.city} community average
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-white border border-[#A7F3D0] text-[#047857] text-[12px] font-extrabold shrink-0">
                    {computeProteinPer10Inr(
                      editingRow.item.proteinPer100,
                      convertedPreviewPer100,
                    ).toFixed(1)}
                    g / ₹10
                  </span>
                </div>
              )}

              {priceInputError && (
                <p className="text-[12px] font-semibold text-[#B91C1C]">{priceInputError}</p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="flex-1 h-11 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] text-[13px] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-testid="protein-save-price-btn"
                  disabled={savingPrice || convertedPreviewPer100 === null}
                  onClick={() => void handleSubmitLocalPrice()}
                  className="flex-1 h-11 rounded-full bg-[#111827] hover:bg-[#1F2937] disabled:opacity-50 text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5"
                >
                  {savingPrice ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Save City Price</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ALL-INDIA CITY & STATE PICKER */}
        {cityPickerOpen && (
          <div
            className="fixed inset-0 z-[55] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Select Indian City"
            data-testid="protein-city-picker-sheet"
          >
            <div className="w-full max-w-[430px] max-h-[82vh] bg-white rounded-t-[28px] sm:rounded-[28px] border border-[#E5E7EB] flex flex-col overflow-hidden shadow-2xl">
              <div className="px-4 pt-4 pb-3 border-b border-[#E5E7EB] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-extrabold text-[16px] text-[#111827]">
                    Select Your City / State
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCityPickerOpen(false)}
                    aria-label="Close city picker"
                    className="w-8 h-8 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center text-[#111827]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick Jump Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {FEATURED_CITIES.map((cityName) => {
                    const match = ALL_INDIA_CITIES.find((c) => c.city === cityName);
                    if (!match) return null;
                    const active = selectedCity.label === match.label;
                    return (
                      <button
                        key={match.label}
                        type="button"
                        data-testid={`protein-quick-city-${cityName.toLowerCase().replace(/\s+/g, '_')}`}
                        onClick={() => handleSelectCity(match)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                          active
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:border-[#111827]'
                        }`}
                      >
                        {match.city}
                      </button>
                    );
                  })}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    placeholder="Search any Indian city or state..."
                    className="w-full h-10 pl-10 pr-4 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[13px] text-[#111827] focus:outline-none focus:border-[#111827]"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {filteredCities.map((city) => {
                  const isSelected = city.label === selectedCity.label;
                  return (
                    <button
                      key={city.label}
                      type="button"
                      onClick={() => handleSelectCity(city)}
                      className={`w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between text-left transition-colors ${
                        isSelected
                          ? 'bg-[#111827] text-white'
                          : 'hover:bg-[#F8F9FA] text-[#111827]'
                      }`}
                    >
                      <div>
                        <p className="text-[13.5px] font-bold leading-tight">{city.city}</p>
                        <p
                          className={`text-[11px] ${
                            isSelected ? 'text-[#D1D5DB]' : 'text-[#6B7280]'
                          }`}
                        >
                          {city.state}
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

        {/* SMART BUY LIST MODAL */}
        {buyDrawerOpen && (
          <SmartBuyListModal
            accountId={account.id}
            buyList={buyList}
            catalog={[
              ...customBuyCatalog,
              ...AFFORDABLE_PROTEIN_CATALOG.map((item) =>
                proteinItemToBuyListFood(item, FOOD_ENCYCLOPEDIA_ITEMS),
              ),
              ...FOOD_ENCYCLOPEDIA_ITEMS,
            ]}
            selectedCity={selectedCity}
            onOpenCityPicker={() => {
              setBuyDrawerOpen(false);
              setCityPickerOpen(true);
            }}
            onUpdateQty={(foodId, delta) => {
              const updated = updateBuyListItemQuantity(account.id, foodId, delta);
              setBuyList(updated);
              onBuyListUpdated?.();
            }}
            onRemoveItem={(foodId) => {
              const updated = removeBuyListItem(account.id, foodId);
              setBuyList(updated);
              onBuyListUpdated?.();
            }}
            onClearAll={() => {
              clearBuyListForUser(account.id);
              setBuyList([]);
              onBuyListUpdated?.();
            }}
            onNotify={showToast}
            onClose={() => setBuyDrawerOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
