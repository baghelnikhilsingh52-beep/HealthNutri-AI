import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bike,
  Check,
  Clock,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Flower2,
  Footprints,
  HeartPulse,
  Leaf,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Smile,
  Sun,
  Trophy,
  Utensils,
  Waves,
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
import {
  getSavedFitnessActivityForUser,
  saveFitnessActivityForUser,
} from '../../services/fitnessActivityService';
import type {
  BuyListItem,
  IndianCityOption,
  UserAccount,
} from '../../types/nutriscan';
import { mergeEncyclopediaCatalog } from '../../utils/encyclopediaLookupHelpers';
import {
  ANTI_SUPPLEMENT_POLICY,
  buildMergedFitnessBuyCatalog,
  computeActivityHydrationTarget,
  EVERYDAY_NATURAL_HEALTH_PILLARS,
  filterItemsForDiet,
  FITNESS_ACTIVITY_PROFILES,
  FITNESS_DISCLAIMER_TEXT,
  getFitnessActivityById,
  resolveFitnessBuyFood,
  type ActivityMacroRole,
  type FitnessActivityId,
  type NaturalWellnessPillar,
} from '../../utils/fitnessNutritionEngine';
import { ALL_INDIA_CITIES } from '../../utils/foodEncyclopediaEngine';
import { DIET_LABELS } from '../../utils/nutritionEngine';
import { SmartBuyListModal } from '../encyclopedia/SmartBuyListModal';
import { useUsageQuota } from '../../contexts/UsageQuotaContext';

interface FitnessNutritionModalProps {
  account: UserAccount;
  onClose: () => void;
  onActivityChanged?: (activityId: FitnessActivityId) => void;
}

function ActivityProfileIcon({
  id,
  className = 'w-4 h-4',
}: {
  id: FitnessActivityId;
  className?: string;
}) {
  switch (id) {
    case 'no_regular_exercise':
      return <Coffee className={className} />;
    case 'yoga':
      return <Flower2 className={className} />;
    case 'walking':
      return <Footprints className={className} />;
    case 'running':
      return <Flame className={className} />;
    case 'gym':
      return <Dumbbell className={className} />;
    case 'strength_training':
      return <Activity className={className} />;
    case 'sports':
      return <Trophy className={className} />;
    case 'cycling':
      return <Bike className={className} />;
    case 'swimming':
      return <Waves className={className} />;
    case 'general_fitness':
      return <HeartPulse className={className} />;
  }
}

function WellnessPillarIcon({
  iconKey,
  className = 'w-4 h-4',
}: {
  iconKey: NaturalWellnessPillar['iconKey'];
  className?: string;
}) {
  switch (iconKey) {
    case 'vegetables':
      return <Leaf className={className} />;
    case 'meditation':
      return <Wind className={className} />;
    case 'sleep':
      return <Moon className={className} />;
    case 'nature':
      return <Sun className={className} />;
    case 'smile':
      return <Smile className={className} />;
  }
}

const MACRO_SURFACE: Record<
  ActivityMacroRole['accent'],
  { box: string; label: string }
> = {
  amber: {
    box: 'bg-[#FFFBEB]/75 border-[#FDE68A]',
    label: 'text-[#92400E]',
  },
  rose: {
    box: 'bg-[#FEF2F2]/75 border-[#FECACA]',
    label: 'text-[#991B1B]',
  },
  emerald: {
    box: 'bg-[#ECFDF5]/70 border-[#A7F3D0]',
    label: 'text-[#065F46]',
  },
};

export function FitnessNutritionModal({
  account,
  onClose,
  onActivityChanged,
}: FitnessNutritionModalProps) {
  const { getQuota, tryConsumeCounter } = useUsageQuota();
  const fitnessQuota = getQuota('fitnessChecksUsed');
  const [selectedActivityId, setSelectedActivityId] = useState<FitnessActivityId>(() =>
    getSavedFitnessActivityForUser(account.id, account.onboarding),
  );
  const [buyList, setBuyList] = useState<BuyListItem[]>(() => getBuyListForUser(account.id));
  const [buyListOpen, setBuyListOpen] = useState(false);

  const [selectedCity, setSelectedCity] = useState<IndianCityOption>(() =>
    getSelectedCityForUser(account.id),
  );
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const assistantSectionRef = useRef<HTMLDivElement | null>(null);

  const activeProfile = useMemo(
    () => getFitnessActivityById(selectedActivityId),
    [selectedActivityId],
  );

  const mergedBuyCatalog = useMemo(() => {
    const base = mergeEncyclopediaCatalog(
      FOOD_ENCYCLOPEDIA_ITEMS,
      getLocalCachedEncyclopediaFoods(),
    );
    return buildMergedFitnessBuyCatalog(base);
  }, []);

  const dietPref = account.onboarding.dietPreference;

  const preActivityOptions = useMemo(
    () => filterItemsForDiet(activeProfile.preActivityOptions, dietPref),
    [activeProfile, dietPref],
  );

  const postActivityMeals = useMemo(
    () => filterItemsForDiet(activeProfile.postActivityMeals, dietPref),
    [activeProfile, dietPref],
  );

  const hydrationDrinks = useMemo(
    () => filterItemsForDiet(activeProfile.hydrationDrinks, dietPref),
    [activeProfile, dietPref],
  );

  const hydrationTarget = useMemo(
    () => computeActivityHydrationTarget(account.onboarding.currentWeightKg, activeProfile),
    [account.onboarding.currentWeightKg, activeProfile],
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

  useEffect(() => {
    onActivityChanged?.(selectedActivityId);
  }, [selectedActivityId, onActivityChanged]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleSelectActivity = (id: FitnessActivityId) => {
    if (id === selectedActivityId) return;
    tryConsumeCounter('fitnessChecksUsed', 'Fitness & Activity Check', () => {
      setSelectedActivityId(id);
      saveFitnessActivityForUser(account.id, id);
      onActivityChanged?.(id);
    });
  };

  const handleQuickBuy = (foodId: string, fallbackName: string) => {
    const resolved = resolveFitnessBuyFood(foodId, mergedBuyCatalog);
    if (!resolved) {
      showToast(`Could not locate ${fallbackName}`);
      return;
    }
    const updated = addFoodToBuyList(account.id, resolved);
    setBuyList(updated);
    showToast(`Added ${resolved.foodName} to Buy List`);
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
      aria-labelledby="fitness-nutrition-modal-title"
      data-testid="fitness-nutrition-modal"
    >
      <div className="w-full max-w-[430px] h-full bg-[#F8F9FA] flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-[#E5E7EB]">
        {/* STICKY PURE-WHITE TOP BAR */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Fitness & Activity Nutrition"
              data-testid="fitness-back-btn"
              className="w-9 h-9 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h1
              id="fitness-nutrition-modal-title"
              className="font-display font-bold text-[17px] text-[#111827] tracking-tight whitespace-nowrap truncate"
            >
              Fitness &amp; Activity
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setBuyListOpen(true)}
            data-testid="fitness-buy-list-btn"
            className="h-9 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="tabular-nums">Buy List ({totalBuyCount})</span>
          </button>
        </header>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-10 space-y-4">
          {/* 1. 10 INTERACTIVE ACTIVITY PROFILES SELECTOR */}
          <section
            aria-label="Select your activity profile"
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <h2 className="font-display font-bold text-[15.5px] text-[#111827]">
                  Choose Your Activity Profile
                </h2>
                <p className="text-[12px] text-[#6B7280]">
                  10 Indian fitness profiles · Tailored to {DIET_LABELS[dietPref]}
                </p>
              </div>
              <span
                data-testid="fitness-quota-pill"
                className="px-2.5 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-semibold text-[#374151] tabular-nums shrink-0"
              >
                {fitnessQuota.badgeText}
              </span>
            </div>

            <div
              className="grid grid-cols-2 gap-2"
              data-testid="fitness-activity-grid"
            >
              {FITNESS_ACTIVITY_PROFILES.map((profile) => {
                const isActive = profile.id === activeProfile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    aria-pressed={isActive}
                    data-testid={`fitness-activity-${profile.id}`}
                    onClick={() => handleSelectActivity(profile.id)}
                    className={`min-h-[46px] px-3 py-2 rounded-[16px] border text-left flex items-center gap-2 transition-all active:scale-[0.98] ${
                      isActive
                        ? 'bg-[#111827] border-[#111827] text-white shadow-xs'
                        : 'bg-[#F8F9FA] border-[#E5E7EB] text-[#111827] hover:border-[#9CA3AF]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-[10px] flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-white/15 text-[#34D399]'
                          : 'bg-white border border-[#E5E7EB] text-[#111827]'
                      }`}
                    >
                      <ActivityProfileIcon id={profile.id} className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[12px] font-semibold leading-tight truncate">
                      {profile.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ACTIVE ACTIVITY PERSONALIZED OVERVIEW */}
          <section
            ref={assistantSectionRef}
            data-testid="fitness-active-overview"
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
          >
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-[16px] bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] flex items-center justify-center shrink-0">
                <ActivityProfileIcon id={activeProfile.id} className="w-5 h-5" />
              </span>
              <div className="min-w-0 space-y-0.5">
                <h2 className="font-display font-bold text-[17px] text-[#111827] leading-snug">
                  {activeProfile.assistantTitle}
                </h2>
                <p className="text-[12.5px] text-[#374151] leading-relaxed">
                  {activeProfile.focusSummary}
                </p>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#F3F4F6] space-y-1 text-[12px]">
              <p className="font-semibold text-[#111827]">{activeProfile.plateRatioLabel}</p>
              <p className="text-[#6B7280] tabular-nums">
                Daily Water Guide: <strong className="text-[#111827]">{hydrationTarget.totalLiters} L</strong> ({hydrationTarget.glassesCount} glasses) · Whole-Food Indian Plan
              </p>
            </div>
          </section>

          {/* 2. DEDICATED ACTIVITY NUTRITION ASSISTANT — 4 STRUCTURED WHITE CARDS */}
          <div className="space-y-3.5" data-testid="fitness-assistant-cards">
            {/* CARD 1: PRE-ACTIVITY FOOD OPTIONS */}
            <section
              data-testid="fitness-card-pre"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-[14px] bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-[15px] text-[#111827] leading-tight">
                      Pre-Activity Food Options
                    </h3>
                    <p className="text-[11.5px] font-medium text-[#6B7280] mt-0.5">
                      {activeProfile.preActivityTiming}
                    </p>
                  </div>
                </div>
              </div>

              <p className="text-[12.5px] text-[#374151] leading-relaxed">
                {activeProfile.preActivityNote}
              </p>

              <div className="divide-y divide-[#F3F4F6]">
                {preActivityOptions.map((item) => {
                  const qty = buyQtyMap.get(item.foodId) ?? 0;
                  return (
                    <div
                      key={`${activeProfile.id}-pre-${item.foodId}-${item.label}`}
                      className="py-2.5 first:pt-1 last:pb-0 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-semibold text-[13.5px] text-[#111827] leading-snug">
                          {item.label}
                        </p>
                        <p className="text-[11.5px] text-[#047857] font-medium">
                          {item.portionHint}
                        </p>
                        <p className="text-[12px] text-[#6B7280] leading-snug">
                          {item.whyItHelps}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickBuy(item.foodId, item.label)}
                        data-testid={`fitness-pre-buy-${item.foodId}`}
                        aria-label={`Add ${item.label} to Smart Buy List`}
                        className={`h-9 px-3 rounded-full text-[11.5px] font-semibold shrink-0 whitespace-nowrap transition-colors ${
                          qty > 0
                            ? 'bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/50'
                            : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                        }`}
                      >
                        {qty > 0 ? `Added (${qty})` : '+ Buy'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* CARD 2: POST-ACTIVITY RECOVERY MEALS */}
            <section
              data-testid="fitness-card-post"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-[14px] bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] flex items-center justify-center shrink-0">
                  <Utensils className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-[15px] text-[#111827] leading-tight">
                    Post-Activity Recovery Meals
                  </h3>
                  <p className="text-[11.5px] font-medium text-[#6B7280] mt-0.5">
                    {activeProfile.postActivityTiming}
                  </p>
                </div>
              </div>

              <p className="text-[12.5px] text-[#374151] leading-relaxed">
                {activeProfile.postActivityNote}
              </p>

              <div className="divide-y divide-[#F3F4F6]">
                {postActivityMeals.map((meal) => {
                  const qty = buyQtyMap.get(meal.foodId) ?? 0;
                  return (
                    <div
                      key={`${activeProfile.id}-post-${meal.foodId}-${meal.label}`}
                      className="py-2.5 first:pt-1 last:pb-0 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-semibold text-[13.5px] text-[#111827] leading-snug">
                          {meal.label}
                        </p>
                        <p className="text-[11.5px] text-[#047857] font-medium">
                          {meal.portionHint}
                        </p>
                        <p className="text-[12px] text-[#6B7280] leading-snug">
                          {meal.whyItHelps}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickBuy(meal.foodId, meal.label)}
                        data-testid={`fitness-post-buy-${meal.foodId}`}
                        aria-label={`Add ${meal.label} to Smart Buy List`}
                        className={`h-9 px-3 rounded-full text-[11.5px] font-semibold shrink-0 whitespace-nowrap transition-colors ${
                          qty > 0
                            ? 'bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/50'
                            : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                        }`}
                      >
                        {qty > 0 ? `Added (${qty})` : '+ Buy'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* CARD 3: ROLE OF CARBOHYDRATES, PROTEIN & FIBER */}
            <section
              data-testid="fitness-card-macros"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
            >
              <div className="space-y-0.5">
                <h3 className="font-display font-bold text-[15px] text-[#111827]">
                  Role of Carbohydrates, Protein &amp; Fiber
                </h3>
                <p className="text-[11.5px] text-[#6B7280]">
                  How natural nutrients fuel, repair, and support digestion for {activeProfile.name}
                </p>
              </div>

              <div className="space-y-2.5">
                {activeProfile.macroRoles.map((role) => {
                  const tone = MACRO_SURFACE[role.accent];
                  return (
                    <div
                      key={role.nutrient}
                      className={`rounded-[16px] border p-3 space-y-1 ${tone.box}`}
                    >
                      <p className={`text-[12px] font-bold ${tone.label}`}>
                        {role.nutrient} · {role.roleHeadline}
                      </p>
                      <p className="text-[12.5px] text-[#1F2937] leading-relaxed">
                        {role.explanation}
                      </p>
                      <p className="text-[11.5px] text-[#4B5563] pt-0.5">
                        <strong className="text-[#111827]">Whole Foods:</strong>{' '}
                        {role.indianWholeFoods}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* CARD 4: HYDRATION & NATURAL ELECTROLYTES */}
            <section
              data-testid="fitness-card-hydration"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-[14px] bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <Droplets className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-[15px] text-[#111827] leading-tight">
                      Hydration &amp; Natural Electrolytes
                    </h3>
                    <p className="text-[11.5px] text-[#6B7280] tabular-nums mt-0.5">
                      Goal: {hydrationTarget.totalLiters} L/day · ~{hydrationTarget.glassesCount} glasses
                    </p>
                  </div>
                </div>
              </div>

              <p className="text-[12.5px] text-[#374151] leading-relaxed">
                {activeProfile.hydrationSummary}
              </p>

              <div className="divide-y divide-[#F3F4F6]">
                {hydrationDrinks.map((drink) => {
                  const qty = buyQtyMap.get(drink.foodId) ?? 0;
                  return (
                    <div
                      key={`${activeProfile.id}-drink-${drink.foodId}`}
                      className="py-2.5 first:pt-1 last:pb-0 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-semibold text-[13.5px] text-[#111827] leading-snug">
                          {drink.name}
                        </p>
                        <p className="text-[11.5px] text-[#1D4ED8] font-medium">
                          {drink.regionalName} · {drink.timing}
                        </p>
                        <p className="text-[12px] text-[#6B7280] leading-snug">
                          {drink.benefit}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickBuy(drink.foodId, drink.name)}
                        data-testid={`fitness-hydration-buy-${drink.foodId}`}
                        aria-label={`Add ${drink.name} to Smart Buy List`}
                        className={`h-9 px-3 rounded-full text-[11.5px] font-semibold shrink-0 whitespace-nowrap transition-colors ${
                          qty > 0
                            ? 'bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/50'
                            : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                        }`}
                      >
                        {qty > 0 ? `Added (${qty})` : '+ Buy'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 3. STRICT NATURAL FOOD & ANTI-SUPPLEMENT RULE CARD */}
          <section
            data-testid="fitness-anti-supplement-card"
            className="bg-white rounded-[22px] border border-[#A7F3D0] p-4 space-y-2.5"
          >
            <div className="flex items-start gap-2.5">
              <span className="w-9 h-9 rounded-[14px] bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-[15px] text-[#111827] leading-snug">
                  {ANTI_SUPPLEMENT_POLICY.title}
                </h3>
                <p className="text-[12px] text-[#065F46] font-medium mt-0.5">
                  Whole Indian kitchen foods over synthetic powders
                </p>
              </div>
            </div>

            <p className="text-[12.5px] text-[#374151] leading-relaxed">
              {ANTI_SUPPLEMENT_POLICY.summary}
            </p>

            <ul className="space-y-1.5 pt-1 text-[12px] text-[#374151]">
              {ANTI_SUPPLEMENT_POLICY.pillars.map((point) => (
                <li key={point} className="flex items-start gap-2 leading-relaxed">
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0 mt-1.5"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <p className="text-[12px] text-[#111827] bg-[#F8F9FA] border border-[#E5E7EB] rounded-[14px] px-3 py-2.5 leading-relaxed">
              <strong>{activeProfile.name} Note:</strong> {activeProfile.naturalFoodReminder}
            </p>
          </section>

          {/* 4. HOLISTIC LIFESTYLE & STRESS-FREE WELLNESS CARD ("Everyday Natural Health Pillars") */}
          <section
            data-testid="fitness-wellness-pillars-card"
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
          >
            <div className="space-y-0.5">
              <h3 className="font-display font-bold text-[16px] text-[#111827]">
                Everyday Natural Health Pillars
              </h3>
              <p className="text-[12px] text-[#6B7280]">
                5 holistic, stress-free habits that work alongside nutrition for mind-body balance
              </p>
            </div>

            <div className="divide-y divide-[#F3F4F6]">
              {EVERYDAY_NATURAL_HEALTH_PILLARS.map((pillar) => (
                <div
                  key={pillar.id}
                  data-testid={`wellness-pillar-${pillar.id}`}
                  className="py-3 first:pt-1 last:pb-0 flex items-start gap-3"
                >
                  <span className="w-9 h-9 rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] text-[#047857] flex items-center justify-center shrink-0 mt-0.5">
                    <WellnessPillarIcon iconKey={pillar.iconKey} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <h4 className="font-display font-bold text-[13.5px] text-[#111827] leading-snug">
                      {pillar.title}
                    </h4>
                    <p className="text-[11.5px] font-medium text-[#047857]">
                      {pillar.subtitle}
                    </p>
                    <p className="text-[12px] text-[#4B5563] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* CLEAR NON-MEDICAL FOOTER */}
          <footer
            data-testid="fitness-disclaimer-footer"
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-3.5 text-[11.5px] text-[#4B5563] leading-relaxed"
          >
            <p>{FITNESS_DISCLAIMER_TEXT}</p>
          </footer>
        </div>

        {/* Non-blocking Toast (bottom-anchored & hidden when sub-modals are open) */}
        {toastMessage && !buyListOpen && !cityPickerOpen && (
          <div
            role="status"
            className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-[95] px-4 py-2.5 rounded-full bg-[#111827] text-white text-[12px] font-semibold shadow-xl flex items-center gap-2 max-w-[360px]"
          >
            <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </div>
        )}

        {/* Linked Smart Buy List Modal (receives merged catalog so combined macros always compute accurately) */}
        {buyListOpen && (
          <SmartBuyListModal
            accountId={account.id}
            buyList={buyList}
            catalog={mergedBuyCatalog}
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
            aria-labelledby="fitness-city-picker-title"
          >
            <div className="w-full max-w-[390px] max-h-[80vh] bg-white rounded-[24px] border border-[#E5E7EB] shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 pt-4 pb-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
                <div>
                  <h2
                    id="fitness-city-picker-title"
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
                  placeholder="Search Gwalior, Bhopal, Indore, Delhi, Mumbai..."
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
