import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Apple,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Coffee,
  Cookie,
  CupSoda,
  Droplets,
  ExternalLink,
  Flame,
  Loader2,
  MapPin,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Salad,
  ShoppingBag,
  Sparkles,
  Utensils,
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
  getHabitLogForDate,
  getLast7DaysHabitLogs,
  getLocalDateKey,
  hydrateHabitLogsFromCloud,
  requestAiHabitSwaps,
  saveHabitLogForDate,
} from '../../services/habitTrackerService';
import type {
  BuyListItem,
  IndianCityOption,
  UserAccount,
} from '../../types/nutriscan';
import { mergeEncyclopediaCatalog } from '../../utils/encyclopediaLookupHelpers';
import { ALL_INDIA_CITIES } from '../../utils/foodEncyclopediaEngine';
import {
  buildLocalHabitPatternAnalysis,
  buildMergedHabitBuyCatalog,
  computeHabitDailyMetrics,
  computeSevenDayHabitSummary,
  DAILY_SUGAR_BENCHMARK_GRAMS,
  DAILY_SUGAR_BENCHMARK_TSP,
  HABIT_COUNTER_BOUNDS,
  ML_PER_WATER_GLASS,
  resolveHabitSwapBuyFood,
  stepHabitCounter,
  toggleTeaSugarMode,
  type DailyHabitLog,
  type HabitCounterKey,
  type HabitPatternAnalysisResult,
} from '../../utils/habitTrackerEngine';
import { SmartBuyListModal } from '../encyclopedia/SmartBuyListModal';
import { FoodTimingGuidePanel } from './FoodTimingGuidePanel';
import { useUsageQuota } from '../../contexts/UsageQuotaContext';
import {
  canStepHabitCounter,
  countActiveHabitsInLog,
  getUsageLimitsForTier,
} from '../../utils/usageLimitsEngine';

interface ChaiSnacksHabitModalProps {
  account: UserAccount;
  initialDateKey?: string;
  onClose: () => void;
  onHabitLogChanged?: (log: DailyHabitLog) => void;
}

export function ChaiSnacksHabitModal({
  account,
  initialDateKey,
  onClose,
  onHabitLogChanged,
}: ChaiSnacksHabitModalProps) {
  const { effectiveTier, showUpgradePrompt } = useUsageQuota();
  const habitLimit = getUsageLimitsForTier(effectiveTier).habitsSelectedCount;
  const todayKey = useMemo(() => getLocalDateKey(new Date()), []);
  const [activeTab, setActiveTab] = useState<'counters' | 'timing'>('counters');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(initialDateKey || todayKey);
  const [habitLog, setHabitLog] = useState<DailyHabitLog>(() =>
    getHabitLogForDate(account.id, initialDateKey || todayKey),
  );
  const [recentLogs, setRecentLogs] = useState<DailyHabitLog[]>(() =>
    getLast7DaysHabitLogs(account.id, initialDateKey || todayKey),
  );

  // Smart Buy List & All-India City state (connected directly to Module 2)
  const [buyList, setBuyList] = useState<BuyListItem[]>(() => getBuyListForUser(account.id));
  const [selectedCity, setSelectedCity] = useState<IndianCityOption>(() =>
    getSelectedCityForUser(account.id),
  );
  const [buyListOpen, setBuyListOpen] = useState(false);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // AI Habit Pattern Analyzer state
  const [aiAnalysis, setAiAnalysis] = useState<HabitPatternAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const waterGoalGlasses = 8;

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const onHabitLogChangedRef = useRef(onHabitLogChanged);
  onHabitLogChangedRef.current = onHabitLogChanged;

  // Hydrate from Firestore habit_logs/{uid}_{date} on open or date change
  useEffect(() => {
    let active = true;
    void hydrateHabitLogsFromCloud(account.id, selectedDateKey).then(
      ({ todayLog: hydratedToday, recentLogs: hydratedRecent }) => {
        if (!active) return;
        setHabitLog(hydratedToday);
        setRecentLogs(hydratedRecent);
        if (hydratedToday.dateKey === todayKey) {
          onHabitLogChangedRef.current?.(hydratedToday);
        }
      },
    );
    return () => {
      active = false;
    };
  }, [account.id, selectedDateKey, todayKey]);

  // Reload when date changes
  const handleDateChange = (nextDateKey: string) => {
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(nextDateKey)) return;
    setSelectedDateKey(nextDateKey);
    const loaded = getHabitLogForDate(account.id, nextDateKey);
    setHabitLog(loaded);
    setRecentLogs(getLast7DaysHabitLogs(account.id, nextDateKey));
    setAiAnalysis(null);
    setAiNotice(null);
  };

  // Merge Module 2 encyclopedia catalog + supplemental habit swap items for Smart Buy List
  const mergedBuyCatalog = useMemo(() => {
    const cached = getLocalCachedEncyclopediaFoods();
    const baseMerged = mergeEncyclopediaCatalog(FOOD_ENCYCLOPEDIA_ITEMS, cached);
    return buildMergedHabitBuyCatalog(baseMerged);
  }, []);

  // Computed metrics & 7-day summary
  const metrics = useMemo(
    () => computeHabitDailyMetrics(habitLog, waterGoalGlasses),
    [habitLog, waterGoalGlasses],
  );

  const combinedLogsForWeek = useMemo(() => {
    const map = new Map<string, DailyHabitLog>();
    for (const entry of recentLogs) {
      map.set(entry.dateKey, entry);
    }
    map.set(habitLog.dateKey, habitLog);
    return Array.from(map.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [recentLogs, habitLog]);

  const sevenDaySummary = useMemo(
    () => computeSevenDayHabitSummary(combinedLogsForWeek),
    [combinedLogsForWeek],
  );

  const localAnalysis = useMemo(
    () =>
      buildLocalHabitPatternAnalysis(habitLog, combinedLogsForWeek, {
        dietPreference: account.onboarding.dietPreference,
        waterGoalGlasses,
      }),
    [habitLog, combinedLogsForWeek, account.onboarding.dietPreference, waterGoalGlasses],
  );

  const activeAnalysis = aiAnalysis ?? localAnalysis;

  const buyQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of buyList) {
      map.set(item.foodId, item.quantity);
    }
    return map;
  }, [buyList]);

  const totalBuyItemsCount = useMemo(
    () => buyList.reduce((acc, item) => acc + item.quantity, 0),
    [buyList],
  );

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return ALL_INDIA_CITIES;
    return ALL_INDIA_CITIES.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q),
    );
  }, [citySearch]);

  const commitHabitLog = (nextLog: DailyHabitLog) => {
    const saved = saveHabitLogForDate(account.id, nextLog);
    setHabitLog(saved);
    setRecentLogs(getLast7DaysHabitLogs(account.id, selectedDateKey));
    setAiAnalysis(null); // Re-sync swaps with updated counts until user re-runs AI
    if (saved.dateKey === todayKey) {
      onHabitLogChanged?.(saved);
    }
  };

  const activeHabitsCount = useMemo(() => countActiveHabitsInLog(habitLog), [habitLog]);

  const handleStep = (key: HabitCounterKey, delta: number) => {
    const check = canStepHabitCounter(
      activeHabitsCount,
      habitLog[key] ?? 0,
      delta,
      effectiveTier,
    );
    if (!check.allowed) {
      showUpgradePrompt(
        'Habit Tracker Limit Reached',
        check.reason ?? 'Upgrade your plan to track more daily habits.',
      );
      return;
    }
    commitHabitLog(stepHabitCounter(habitLog, key, delta));
  };

  const handleToggleTeaSugar = (withSugar: boolean) => {
    if (habitLog.teaWithSugar === withSugar) return;
    commitHabitLog(toggleTeaSugarMode(habitLog, withSugar));
  };

  const handleRunAiAnalysis = async () => {
    setAiLoading(true);
    setAiNotice(null);
    const { analysis, error } = await requestAiHabitSwaps({
      userId: account.id,
      todayLog: habitLog,
      sevenDaySummary,
      dietPreference: account.onboarding.dietPreference,
      cityLabel: selectedCity.label,
      waterGoalGlasses,
    });
    setAiAnalysis(analysis);
    if (error) {
      setAiNotice(error);
    }
    setAiLoading(false);
  };

  const handleQuickAddToBuyList = (foodId: string, fallbackName: string, unitNote = '1 pack') => {
    const item = resolveHabitSwapBuyFood(
      { foodId, label: fallbackName, unitNote },
      mergedBuyCatalog,
    );
    const next = addFoodToBuyList(account.id, item);
    setBuyList(next);
    showToast(`Added ${item.foodName} to Smart Buy List`);
  };

  const handleSelectCity = (city: IndianCityOption) => {
    saveSelectedCityForUser(account.id, city);
    setSelectedCity(city);
    setCityPickerOpen(false);
    setCitySearch('');
  };

  const exceedsSugarBenchmark =
    metrics.directAddedSugarGrams > DAILY_SUGAR_BENCHMARK_GRAMS;
  const sugarBarPercent = Math.min(
    100,
    Math.round((metrics.directAddedSugarGrams / DAILY_SUGAR_BENCHMARK_GRAMS) * 100),
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-[#ECEEF2] flex justify-center isolate"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-tracker-modal-title"
      data-testid="chai-snacks-habit-modal"
    >
      <div className="w-full max-w-[430px] h-full bg-[#F8F9FA] flex flex-col overflow-hidden shadow-2xl border-x border-[#E5E7EB]">
        {/* Sticky Minimalist White Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Home Dashboard"
              data-testid="habit-tracker-back-btn"
              className="w-9 h-9 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] hover:bg-[#F3F4F6] flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1
                id="habit-tracker-modal-title"
                className="font-display font-bold text-[16px] text-[#111827] leading-tight truncate"
              >
                Chai, Snacks &amp; Habits
              </h1>
              <p className="text-[11px] text-[#6B7280] truncate">
                {Number.isFinite(habitLimit)
                  ? `${activeHabitsCount}/${habitLimit} active habits · Smart Indian Swaps`
                  : '9 Daily Counters · Smart Indian Swaps'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBuyListOpen(true)}
            data-testid="habit-tracker-buylist-btn"
            className="h-9 px-3.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#10B981]" />
            <span>Buy List ({totalBuyItemsCount})</span>
          </button>
        </header>

        {/* Clean 2-Tab Switcher: Habit Counters vs Food & Sabzi Timing Guide */}
        <div className="bg-white border-b border-[#E5E7EB] px-4 py-2 shrink-0">
          <div
            role="tablist"
            aria-label="Habit tracker views"
            className="grid grid-cols-2 gap-1.5 bg-[#F8F9FA] p-1 rounded-full border border-[#E5E7EB]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'counters'}
              data-testid="habit-tab-counters"
              onClick={() => setActiveTab('counters')}
              className={`h-8 px-2.5 rounded-full text-[11.5px] font-semibold transition-colors whitespace-nowrap truncate ${
                activeTab === 'counters'
                  ? 'bg-[#111827] text-white'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              Habit Counters (9)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'timing'}
              data-testid="habit-tab-timing"
              onClick={() => setActiveTab('timing')}
              className={`h-8 px-2.5 rounded-full text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap truncate ${
                activeTab === 'timing'
                  ? 'bg-[#111827] text-white'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
              <span className="truncate">Food &amp; Sabzi Timing</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-24">
          {activeTab === 'timing' ? (
            <FoodTimingGuidePanel
              userId={account.id}
              dietPreference={account.onboarding.dietPreference}
              testIdPrefix="habit"
            />
          ) : (
            <>
          {/* Top Overview + Date & City Strip Card */}
          <section
            data-testid="habit-overview-card"
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB]">
                <input
                  type="date"
                  value={selectedDateKey}
                  max={todayKey}
                  onChange={(e) => handleDateChange(e.target.value)}
                  aria-label="Select habit log date"
                  className="bg-transparent text-[12px] font-semibold text-[#111827] focus:outline-none cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() => setCityPickerOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[11.5px] font-semibold text-[#111827] hover:border-[#111827] max-w-[175px]"
              >
                <MapPin className="w-3 h-3 text-[#10B981] shrink-0" />
                <span className="truncate">{selectedCity.label}</span>
              </button>
            </div>

            {/* 3 Pastel Live Summary Tiles */}
            <div className="grid grid-cols-3 gap-2">
              <div
                className={`rounded-[16px] border p-2.5 ${
                  exceedsSugarBenchmark
                    ? 'bg-[#FFF7ED] border-[#FDBA74]'
                    : 'bg-[#ECFDF5] border-[#A7F3D0]'
                }`}
              >
                <p className="text-[10.5px] font-semibold text-[#6B7280]">Added Sugar</p>
                <p
                  data-testid="summary-added-sugar-g"
                  className={`font-display font-bold text-[16px] tabular-nums mt-0.5 ${
                    exceedsSugarBenchmark ? 'text-[#C2410C]' : 'text-[#065F46]'
                  }`}
                >
                  {metrics.directAddedSugarGrams}g
                </p>
                <p className="text-[10px] text-[#6B7280] tabular-nums">
                  vs {DAILY_SUGAR_BENCHMARK_GRAMS}g limit
                </p>
              </div>

              <div className="rounded-[16px] bg-[#EFF6FF] border border-[#BFDBFE] p-2.5">
                <p className="text-[10.5px] font-semibold text-[#6B7280]">Hydration</p>
                <p
                  data-testid="summary-water-ml"
                  className="font-display font-bold text-[16px] text-[#1D4ED8] tabular-nums mt-0.5"
                >
                  {metrics.waterMl >= 1000
                    ? `${(metrics.waterMl / 1000).toFixed(2).replace(/\.?0+$/, '')}L`
                    : `${metrics.waterMl}ml`}
                </p>
                <p className="text-[10px] text-[#6B7280] tabular-nums">
                  {metrics.waterPercent}% of goal
                </p>
              </div>

              <div className="rounded-[16px] bg-[#F0FDF4] border border-[#BBF7D0] p-2.5">
                <p className="text-[10.5px] font-semibold text-[#6B7280]">Fruits &amp; Veg</p>
                <p
                  data-testid="summary-produce-count"
                  className="font-display font-bold text-[16px] text-[#15803D] tabular-nums mt-0.5"
                >
                  {habitLog.fruitsServings + habitLog.vegetablesKatori}
                </p>
                <p className="text-[10px] text-[#6B7280]">servings today</p>
              </div>
            </div>

            {/* 7-Day Average Snapshot Strip */}
            <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-[#4B5563]">
              <span className="font-semibold text-[#111827] shrink-0">
                7-Day Avg ({sevenDaySummary.daysTracked}d)
              </span>
              <span className="truncate tabular-nums">
                {sevenDaySummary.avgTeaCups} chai · {sevenDaySummary.avgAddedSugarGrams}g sugar ·{' '}
                {sevenDaySummary.avgBiscuits} bisc · {sevenDaySummary.avgWaterGlasses} water
              </span>
            </div>
          </section>

          {/* SECTION 1: 9 ONE-TAP DAILY HABIT COUNTERS */}
          <section aria-label="9 daily food habit counters" className="space-y-3">
            <div className="flex items-center justify-between px-1 gap-2">
              <h2 className="font-display font-bold text-[15px] text-[#111827]">
                9 Daily Habit Counters
              </h2>
              <span
                data-testid="habits-quota-pill"
                className="px-2.5 py-0.5 rounded-full bg-white border border-[#E5E7EB] text-[11px] font-semibold text-[#374151] tabular-nums"
              >
                {Number.isFinite(habitLimit)
                  ? `${activeHabitsCount}/${habitLimit} habits`
                  : 'All 9 habits'}
              </span>
            </div>

            {/* 1. TEA (CHAI) */}
            <div
              data-testid="habit-counter-teaCups"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[14px] bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] flex items-center justify-center shrink-0">
                    <CupSoda className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14.5px] text-[#111827]">
                      Tea (Chai)
                    </p>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Cups per day ·{' '}
                      {habitLog.teaCups > 0 && habitLog.teaWithSugar
                        ? `~${metrics.teaSugarEstimatedGrams}g cup sugar est.`
                        : habitLog.teaWithSugar
                          ? 'With Sugar selected'
                          : 'Less / No Sugar mode'}
                    </p>
                  </div>
                </div>

                <HabitStepper
                  counterKey="teaCups"
                  label="Tea cups"
                  value={habitLog.teaCups}
                  unit="cups"
                  onDecrement={() => handleStep('teaCups', -1)}
                  onIncrement={() => handleStep('teaCups', 1)}
                />
              </div>

              {/* Quick Toggle: With Sugar vs Less/No Sugar */}
              <div className="grid grid-cols-2 gap-1.5 bg-[#F8F9FA] p-1 rounded-full border border-[#E5E7EB]">
                <button
                  type="button"
                  data-testid="tea-sugar-yes"
                  onClick={() => handleToggleTeaSugar(true)}
                  className={`h-8 rounded-full text-[11.5px] font-semibold transition-colors ${
                    habitLog.teaWithSugar
                      ? 'bg-[#111827] text-white'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  With Sugar
                </button>
                <button
                  type="button"
                  data-testid="tea-sugar-no"
                  onClick={() => handleToggleTeaSugar(false)}
                  className={`h-8 rounded-full text-[11.5px] font-semibold transition-colors ${
                    !habitLog.teaWithSugar
                      ? 'bg-[#10B981] text-white'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  Less / No Sugar
                </button>
              </div>
            </div>

            {/* 2. ADDED SUGAR */}
            <div
              data-testid="habit-counter-addedSugarTsp"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[14px] bg-[#FFF7ED] border border-[#FDBA74] text-[#C2410C] flex items-center justify-center shrink-0">
                    <Flame className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14.5px] text-[#111827]">
                      Added Sugar
                    </p>
                    <p
                      data-testid="added-sugar-live-indicator"
                      className="text-[11.5px] text-[#6B7280] tabular-nums"
                    >
                      {habitLog.addedSugarTsp} tsp ={' '}
                      <strong className="text-[#111827]">
                        {metrics.directAddedSugarGrams}g
                      </strong>{' '}
                      (Benchmark: ~{DAILY_SUGAR_BENCHMARK_GRAMS}g / {DAILY_SUGAR_BENCHMARK_TSP} tsp)
                    </p>
                  </div>
                </div>

                <HabitStepper
                  counterKey="addedSugarTsp"
                  label="Added sugar teaspoons"
                  value={habitLog.addedSugarTsp}
                  unit="tsp"
                  onDecrement={() => handleStep('addedSugarTsp', -1)}
                  onIncrement={() => handleStep('addedSugarTsp', 1)}
                />
              </div>

              <div className="space-y-1">
                <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      exceedsSugarBenchmark ? 'bg-[#EA580C]' : 'bg-[#10B981]'
                    }`}
                    style={{ width: `${sugarBarPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span
                    className={
                      exceedsSugarBenchmark
                        ? 'font-semibold text-[#C2410C]'
                        : 'font-medium text-[#059669]'
                    }
                  >
                    {exceedsSugarBenchmark
                      ? `Above ~${DAILY_SUGAR_BENCHMARK_GRAMS}g daily moderation benchmark`
                      : `Within ~${DAILY_SUGAR_BENCHMARK_GRAMS}g daily moderation benchmark`}
                  </span>
                  <span className="text-[#6B7280] tabular-nums">
                    {metrics.directAddedSugarGrams}g / {DAILY_SUGAR_BENCHMARK_GRAMS}g
                  </span>
                </div>
              </div>
            </div>

            {/* 3. COFFEE */}
            <div
              data-testid="habit-counter-coffeeCups"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-[14px] bg-[#F5F3FF] border border-[#DDD6FE] text-[#6D28D9] flex items-center justify-center shrink-0">
                  <Coffee className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display font-bold text-[14.5px] text-[#111827]">
                    Coffee
                  </p>
                  <p className="text-[11.5px] text-[#6B7280]">
                    {habitLog.coffeeCups >= 3
                      ? 'High caffeine — avoid after 3 PM for calm sleep'
                      : 'Cups per day · 1–2 cups keeps energy steady'}
                  </p>
                </div>
              </div>

              <HabitStepper
                counterKey="coffeeCups"
                label="Coffee cups"
                value={habitLog.coffeeCups}
                unit="cups"
                onDecrement={() => handleStep('coffeeCups', -1)}
                onIncrement={() => handleStep('coffeeCups', 1)}
              />
            </div>

            {/* 4. BISCUITS */}
            <div
              data-testid="habit-counter-biscuitsCount"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[14px] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] flex items-center justify-center shrink-0">
                    <Cookie className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14.5px] text-[#111827]">
                      Biscuits
                    </p>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Hidden refined maida, palm oil &amp; sugar tracker
                    </p>
                  </div>
                </div>

                <HabitStepper
                  counterKey="biscuitsCount"
                  label="Biscuits count"
                  value={habitLog.biscuitsCount}
                  unit="pcs"
                  onDecrement={() => handleStep('biscuitsCount', -1)}
                  onIncrement={() => handleStep('biscuitsCount', 1)}
                />
              </div>

              {habitLog.biscuitsCount > 0 && (
                <div
                  data-testid="biscuits-impact-strip"
                  className="rounded-[14px] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#991B1B] font-medium tabular-nums"
                >
                  <span>Maida: ~{metrics.biscuitsMaidaGrams}g</span>
                  <span>Palm Oil: ~{metrics.biscuitsPalmOilGrams}g</span>
                  <span>Hidden Sugar: ~{metrics.biscuitSugarEstimatedGrams}g</span>
                  <span>~{metrics.biscuitsCalories} kcal</span>
                </div>
              )}
            </div>

            {/* 5. NAMKEEN / FARSAN */}
            <div
              data-testid="habit-counter-namkeenKatori"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[14px] bg-[#FEFCE8] border border-[#FEF08A] text-[#A16207] flex items-center justify-center shrink-0">
                    <Utensils className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14.5px] text-[#111827]">
                      Namkeen / Farsan
                    </p>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Katori / handfuls · Sodium &amp; fried oil watch
                    </p>
                  </div>
                </div>

                <HabitStepper
                  counterKey="namkeenKatori"
                  label="Namkeen katori"
                  value={habitLog.namkeenKatori}
                  unit="katori"
                  onDecrement={() => handleStep('namkeenKatori', -1)}
                  onIncrement={() => handleStep('namkeenKatori', 1)}
                />
              </div>

              {habitLog.namkeenKatori > 0 && (
                <div
                  data-testid="namkeen-impact-strip"
                  className="rounded-[14px] bg-[#FEFCE8] border border-[#FEF08A] px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#854D0E] font-medium tabular-nums"
                >
                  <span>Sodium: ~{metrics.namkeenSodiumMg}mg</span>
                  <span>Fried Oil: ~{metrics.namkeenFriedOilGrams}g</span>
                  <span>~{metrics.namkeenCalories} kcal</span>
                </div>
              )}
            </div>

            {/* 6. PACKAGED / JUNK FOOD */}
            <div
              data-testid="habit-counter-packagedJunkPackets"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[14px] bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] flex items-center justify-center shrink-0">
                    <Package className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14.5px] text-[#111827]">
                      Packaged / Junk Food
                    </p>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Chips, noodles, fried snacks or bakery packets
                    </p>
                  </div>
                </div>

                <HabitStepper
                  counterKey="packagedJunkPackets"
                  label="Packaged junk packets"
                  value={habitLog.packagedJunkPackets}
                  unit="pkts"
                  onDecrement={() => handleStep('packagedJunkPackets', -1)}
                  onIncrement={() => handleStep('packagedJunkPackets', 1)}
                />
              </div>

              {habitLog.packagedJunkPackets > 0 && (
                <div
                  data-testid="junk-impact-strip"
                  className="rounded-[14px] bg-[#FFF1F2] border border-[#FECDD3] px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#9F1239] font-medium tabular-nums"
                >
                  <span>Sodium: ~{metrics.junkSodiumMg}mg</span>
                  <span>Ultra-processed: ~{metrics.junkCalories} kcal</span>
                </div>
              )}
            </div>

            {/* 7. WATER (HYDRATION) */}
            <div
              data-testid="habit-counter-waterGlasses"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[14px] bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <Droplets className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14.5px] text-[#111827]">
                      Water (Hydration)
                    </p>
                    <p
                      data-testid="water-live-indicator"
                      className="text-[11.5px] text-[#6B7280] tabular-nums"
                    >
                      {habitLog.waterGlasses} glasses ({ML_PER_WATER_GLASS}ml each) ={' '}
                      <strong className="text-[#1D4ED8]">{metrics.waterMl} ml</strong>
                    </p>
                  </div>
                </div>

                <HabitStepper
                  counterKey="waterGlasses"
                  label="Water glasses"
                  value={habitLog.waterGlasses}
                  unit="glasses"
                  onDecrement={() => handleStep('waterGlasses', -1)}
                  onIncrement={() => handleStep('waterGlasses', 1)}
                />
              </div>

              <div className="space-y-1">
                <div className="h-2 w-full rounded-full bg-[#EFF6FF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2563EB] transition-all"
                    style={{ width: `${metrics.waterPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#6B7280] tabular-nums">
                  <span>
                    {metrics.waterPercent >= 100
                      ? 'Daily hydration goal reached'
                      : `${Math.max(0, waterGoalGlasses - habitLog.waterGlasses)} glasses left to reach daily goal`}
                  </span>
                  <span>
                    {metrics.waterMl} / {metrics.waterGoalMl} ml
                  </span>
                </div>
              </div>
            </div>

            {/* 8. FRUITS CONSUMPTION */}
            <div
              data-testid="habit-counter-fruitsServings"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-[14px] bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                  <Apple className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display font-bold text-[14.5px] text-[#111827]">
                    Fruits Consumption
                  </p>
                  <p className="text-[11.5px] text-[#6B7280]">
                    {habitLog.fruitsServings >= 2
                      ? 'Great! Meeting 2+ daily seasonal fruit servings'
                      : 'Bowls or whole pieces eaten today (Target: 2/day)'}
                  </p>
                </div>
              </div>

              <HabitStepper
                counterKey="fruitsServings"
                label="Fruit servings"
                value={habitLog.fruitsServings}
                unit="bowls"
                onDecrement={() => handleStep('fruitsServings', -1)}
                onIncrement={() => handleStep('fruitsServings', 1)}
              />
            </div>

            {/* 9. VEGETABLES CONSUMPTION */}
            <div
              data-testid="habit-counter-vegetablesKatori"
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-[14px] bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
                  <Salad className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display font-bold text-[14.5px] text-[#111827]">
                    Vegetables Consumption
                  </p>
                  <p className="text-[11.5px] text-[#6B7280]">
                    {habitLog.vegetablesKatori >= 3
                      ? 'Strong daily sabzi & salad fiber intake'
                      : 'Katori of cooked sabzi & raw salad (Target: 3/day)'}
                  </p>
                </div>
              </div>

              <HabitStepper
                counterKey="vegetablesKatori"
                label="Vegetable katori"
                value={habitLog.vegetablesKatori}
                unit="katori"
                onDecrement={() => handleStep('vegetablesKatori', -1)}
                onIncrement={() => handleStep('vegetablesKatori', 1)}
              />
            </div>
          </section>

          {/* SECTION 2: AI HABIT PATTERN ANALYZER & SMART INDIAN HABIT SWAPS */}
          <section
            data-testid="smart-habit-swaps-card"
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#10B981] shrink-0" />
                  <h2 className="font-display font-bold text-[15.5px] text-[#111827] leading-tight">
                    Smart Indian Habit Swaps
                  </h2>
                </div>
                <p className="text-[11.5px] text-[#6B7280]">
                  {activeAnalysis.isAiGenerated
                    ? activeAnalysis.grounded
                      ? 'Calibrated live via Gemini 2.5 Flash + Google Search'
                      : 'Calibrated live via Gemini 2.5 Flash (ICMR-NIN)'
                    : 'ICMR-NIN calibrated swaps · Tap Analyze for live AI review'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunAiAnalysis}
                disabled={aiLoading}
                data-testid="analyze-habits-ai-btn"
                className="h-9 px-3.5 rounded-full bg-[#111827] hover:bg-[#1F2937] disabled:opacity-60 text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing…</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-[#10B981]" />
                    <span>Analyze with AI</span>
                  </>
                )}
              </button>
            </div>

            {aiNotice && (
              <div className="rounded-[14px] bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 text-[11.5px] text-[#92400E]">
                {aiNotice}
              </div>
            )}

            {/* Pattern Headline & Insights */}
            <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] p-3 space-y-1.5">
              <p className="font-semibold text-[13px] text-[#111827]">
                {activeAnalysis.patternHeadline}
              </p>
              <ul className="space-y-1">
                {activeAnalysis.patternInsights.map((line, idx) => (
                  <li
                    key={`insight-${idx}`}
                    className="text-[12px] text-[#4B5563] leading-snug flex items-start gap-1.5"
                  >
                    <span className="text-[#10B981] font-bold mt-0.5">•</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Individual Smart Swaps + Direct "+ Add to Buy List" Buttons */}
            <div className="space-y-3">
              {activeAnalysis.swaps.map((swap) => (
                <article
                  key={swap.id}
                  data-testid={`habit-swap-card-${swap.id}`}
                  className="rounded-[18px] bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 space-y-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#B45309]">
                      <span>Pattern:</span>
                      <span className="text-[#111827]">{swap.triggerLabel}</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <ArrowRight className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                      <p className="font-display font-bold text-[13.5px] text-[#111827] leading-snug">
                        {swap.swapTitle}
                      </p>
                    </div>
                    <p className="text-[12px] text-[#4B5563] leading-relaxed">
                      {swap.reason}
                    </p>
                    <p className="text-[11px] font-semibold text-[#059669]">
                      {swap.nutritionBenefit}
                    </p>
                  </div>

                  {/* Direct 1-tap "+ Add to Buy List" Grocery Buttons */}
                  <div className="pt-2 border-t border-[#E5E7EB] space-y-1.5">
                    <p className="text-[10.5px] font-semibold text-[#6B7280] uppercase tracking-wider">
                      Add Swap Groceries to Buy List
                    </p>
                    <div className="space-y-1.5">
                      {swap.buyOptions.map((opt) => {
                        const qty = buyQtyMap.get(opt.foodId) ?? 0;
                        return (
                          <div
                            key={`${swap.id}-${opt.foodId}`}
                            className="bg-white rounded-[14px] border border-[#E5E7EB] px-3 py-2 flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-semibold text-[#111827] truncate">
                                {opt.label}
                              </p>
                              <p className="text-[10.5px] text-[#6B7280]">{opt.unitNote}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickAddToBuyList(opt.foodId, opt.label, opt.unitNote)
                              }
                              data-testid={`habit-swap-buy-btn-${opt.foodId}`}
                              className={`h-8 px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                                qty > 0
                                  ? 'bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/50'
                                  : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                              }`}
                            >
                              {qty > 0 ? (
                                <>
                                  <Check className="w-3 h-3 text-[#10B981]" />
                                  <span>In List ({qty})</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3 h-3" />
                                  <span>Add to Buy List</span>
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Verified Google Search Sources (when AI grounded) */}
            {activeAnalysis.sources.length > 0 && (
              <div className="pt-1 space-y-1">
                <p className="text-[10.5px] font-semibold text-[#6B7280]">
                  Verified Web Sources
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeAnalysis.sources.map((src, idx) => (
                    <a
                      key={`src-${idx}`}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-medium text-[#374151] hover:border-[#111827] max-w-[200px]"
                    >
                      <span className="truncate">{src.title}</span>
                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[11px] text-[#6B7280] leading-snug pt-1 border-t border-[#F3F4F6]">
              Educational habit guidance aligned with ICMR-NIN Dietary Guidelines for Indians. Not medical advice.
            </p>
          </section>
            </>
          )}
        </div>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[75] px-4 py-2.5 rounded-full bg-[#111827] text-white text-[12.5px] font-semibold shadow-xl flex items-center gap-2 whitespace-nowrap">
            <Check className="w-3.5 h-3.5 text-[#10B981]" />
            <span>{toast}</span>
          </div>
        )}

        {/* Module 2 Connected Smart Buy List & City Shop Finder Modal */}
        {buyListOpen && (
          <SmartBuyListModal
            accountId={account.id}
            buyList={buyList}
            catalog={mergedBuyCatalog}
            selectedCity={selectedCity}
            onClose={() => setBuyListOpen(false)}
            onOpenCityPicker={() => setCityPickerOpen(true)}
            onUpdateQty={(foodId, delta) => {
              setBuyList(updateBuyListItemQuantity(account.id, foodId, delta));
            }}
            onRemoveItem={(foodId) => {
              setBuyList(removeBuyListItem(account.id, foodId));
            }}
            onClearAll={() => {
              setBuyList(clearBuyListForUser(account.id));
            }}
            onNotify={showToast}
          />
        )}

        {/* All-India City Picker Modal */}
        {cityPickerOpen && (
          <div
            className="fixed inset-0 z-[90] bg-black/50 flex items-end sm:items-center justify-center p-3"
            role="dialog"
            aria-modal="true"
            aria-labelledby="habit-city-picker-title"
          >
            <div className="w-full max-w-[390px] max-h-[80vh] bg-white rounded-[24px] border border-[#E5E7EB] shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 pt-4 pb-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
                <div>
                  <h2
                    id="habit-city-picker-title"
                    className="font-display font-bold text-[16.5px] text-[#111827]"
                  >
                    Select Indian City &amp; State
                  </h2>
                  <p className="text-[11.5px] text-[#6B7280]">
                    All 28 States &amp; UTs · Local Shops &amp; Online Grocery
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

interface HabitStepperProps {
  counterKey: HabitCounterKey;
  label: string;
  value: number;
  unit: string;
  onDecrement: () => void;
  onIncrement: () => void;
}

function formatStepperUnit(unit: string, value: number): string {
  if (value !== 1) return unit;
  if (unit === 'cups') return 'cup';
  if (unit === 'pcs') return 'pc';
  if (unit === 'pkts') return 'pkt';
  if (unit === 'glasses') return 'glass';
  if (unit === 'bowls') return 'bowl';
  return unit;
}

function HabitStepper({
  counterKey,
  label,
  value,
  unit,
  onDecrement,
  onIncrement,
}: HabitStepperProps) {
  const bounds = HABIT_COUNTER_BOUNDS[counterKey];
  return (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={onDecrement}
        disabled={value <= bounds.min}
        aria-label={`Decrease ${label}`}
        data-testid={`habit-dec-${counterKey}`}
        className="w-8 h-8 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-35 flex items-center justify-center transition-colors"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <div className="min-w-[44px] text-center">
        <span
          data-testid={`habit-val-${counterKey}`}
          className="font-display font-bold text-[15px] text-[#111827] tabular-nums leading-none block"
        >
          {value}
        </span>
        <span className="text-[9.5px] text-[#6B7280] leading-none">
          {formatStepperUnit(unit, value)}
        </span>
      </div>
      <button
        type="button"
        onClick={onIncrement}
        disabled={value >= bounds.max}
        aria-label={`Increase ${label}`}
        data-testid={`habit-inc-${counterKey}`}
        className="w-8 h-8 rounded-full bg-[#111827] hover:bg-[#1F2937] disabled:opacity-35 text-white flex items-center justify-center transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
