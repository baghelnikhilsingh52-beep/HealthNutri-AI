import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  BellOff,
  BookOpen,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Droplets,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  MapPin,
  Moon,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Utensils,
  X,
} from 'lucide-react';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../../data/foodEncyclopediaData';
import {
  getLocalCityGroceryPrices,
  hydrateCityGroceryPrices,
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
import { loadLocalFoodRiskProfile } from '../../services/foodRiskProfileService';
import {
  connectGoogleWorkspace,
  getWorkspaceConnectionState,
  listUpcomingGoogleCalendarEvents,
  syncMealSlotsToGoogleCalendar,
  type GoogleCalendarEventItem,
} from '../../services/googleWorkspaceService';
import {
  getPlannerRoutineProfile,
  requestAiSpecializedPlannerMode,
  requestAiWeeklyMealPlan,
  savePlannerRoutineProfile,
  type AiSpecializedPlannerInsight,
} from '../../services/mealPlannerService';
import type {
  BuyListItem,
  FoodEncyclopediaItem,
  IndianCityOption,
  LoggedMeal,
  MealSlotId,
  PlannedMealSlot,
  UserAccount,
  WeeklyMealPlanState,
} from '../../types/nutriscan';
import type { CityGroceryPriceOverride } from '../../utils/affordableProteinEngine';
import {
  applyRoutineTimingsToWeeklyPlan,
  buildFamilySharedThaliGuide,
  buildHealthyAgeingEducationGuide,
  buildMonthlyFourWeekBlueprint,
  buildPlannerGrocerySummary,
  buildSpecializedWeeklyPlan,
  calculateFlexibleDailyTimings,
  extractPlanIngredientsForBuyList,
  getSwapMealAlternatives,
  PLANNER_AGE_GROUPS,
  ROUTINE_PRESETS,
  ROUTINE_TIMING_DISCLAIMER,
  shouldHighlightClinicalDietitianCard,
  SPECIALIZED_PLANNER_MODES,
  type MonthlyWeekBlueprint,
  type PlannerAgeGroupId,
  type PlannerGroceryItem,
  type PlannerRoutineProfile,
  type RoutinePresetId,
  type SpecializedPlannerModeId,
} from '../../utils/aiDailyPlannerEngine';
import { downloadDietAndHabitSummaryPdf } from '../../utils/dietitianSummaryPdf';
import { loadBrandLogoDataUrl } from '../BrandLogo';
import {
  getFitnessActivityById,
  type FitnessActivityId,
} from '../../utils/fitnessNutritionEngine';
import { ALL_INDIA_CITIES } from '../../utils/foodEncyclopediaEngine';
import {
  ALLERGY_OPTIONS,
  DIETARY_CAUTION_OPTIONS,
  type UserFoodRiskProfile,
} from '../../utils/foodRiskAnalyzerEngine';
import {
  buildActivityHydrationReminder,
  buildActivityTailoredWeeklyPlan,
} from '../../utils/holisticSyncEngine';
import { ICMR_INDIAN_FOOD_CATALOG } from '../../utils/icmrNutritionEngine';
import { requestMealNotificationPermission } from '../../utils/mealAlarmAudio';
import {
  buildSunToSatPlannerStrip,
  copyDayScheduleToAllDays,
  DAY_FULL_LABELS,
  formatLocalDateKey,
  formatTime12h,
  generateWeeklyAlarmsIcs,
  getDayOfWeekKeyFromDateKey,
  getSlotsForDate,
  plannedSlotToLoggedMeal,
  updateSlotForDay,
} from '../../utils/mealPlannerEngine';
import { sanitizePlainText } from '../../utils/securityGuards';
import { SmartBuyListModal } from '../encyclopedia/SmartBuyListModal';
import { CATEGORY_FALLBACK_PHOTO } from '../encyclopedia/foodCategoryImages';
import {
  FamilyMealPlannerPanel,
  GroceryPlannerPanel,
  HealthyAgeingEducationPanel,
  LiveAiModeInsightCard,
  MonthlyFoodPlannerPanel,
} from './SpecializedModePanels';
import {
  ClinicalDietitianSupportCard,
  FamilyAgeingEducationDrawer,
} from './PlannerEducationAndSupport';
import { useUsageQuota } from '../../contexts/UsageQuotaContext';
import {
  canAccessPlannerMode,
  getPlannerMaxAlarmsForTier,
} from '../../utils/usageLimitsEngine';

interface MealPlannerModalProps {
  account: UserAccount;
  plan: WeeklyMealPlanState;
  initialDateKey: string;
  activeActivityId?: FitnessActivityId;
  riskProfile?: UserFoodRiskProfile;
  onChangeActivityMode?: () => void;
  onPlanChange: (nextPlan: WeeklyMealPlanState) => void;
  onMarkEaten: (dateKey: string, meal: Omit<LoggedMeal, 'id'>) => void;
  onTestAlarmNow: (slot: PlannedMealSlot, dateKey: string) => void;
  onOpenPdfReport: () => void;
  onClose: () => void;
}

const DAILY_SLOT_DISPLAY_TITLES: Record<MealSlotId, string> = {
  early_morning: 'Morning Hydration',
  breakfast: 'Breakfast',
  mid_morning: 'Optional Mid-Morning Snack',
  lunch: 'Lunch',
  evening_snack: 'Evening Snack',
  dinner: 'Dinner',
};

function findEncyclopediaFoodForGrocery(item: PlannerGroceryItem): FoodEncyclopediaItem {
  const q = item.buyQuery.trim().toLowerCase();
  const match =
    FOOD_ENCYCLOPEDIA_ITEMS.find(
      (f) =>
        f.foodName.toLowerCase() === q ||
        f.foodName.toLowerCase().includes(q) ||
        f.regionalName.toLowerCase().includes(q),
    ) ?? null;

  if (match) return match;

  const fallbackCategory =
    item.category === 'Grains & Atta'
      ? ('Grains & Roti' as const)
      : item.category === 'Dal & Pulses'
        ? ('Dal & Pulses' as const)
        : item.category === 'Dairy & Protein'
          ? ('Dairy' as const)
          : item.category === 'Fresh Vegetables'
            ? ('Vegetables (Sabzi)' as const)
            : item.category === 'Seasonal Fruits'
              ? ('Fruits (Phal)' as const)
              : ('Dry Fruits & Seeds' as const);

  return {
    id: `planner_grocery_${item.id}`,
    foodName: item.name,
    regionalName: item.buyQuery,
    searchAliases: [item.buyQuery.toLowerCase()],
    category: fallbackCategory,
    region: 'All India',
    isVeg: !/egg|chicken|fish/i.test(item.name),
    brandName: null,
    photoUrl: CATEGORY_FALLBACK_PHOTO[fallbackCategory],
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    bowlGrams: 150,
    pieceGrams: 100,
    pieceLabel: item.quantityLabel,
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    defaultCookingMethod: 'Cooked',
    calories: 180,
    protein: 8,
    carbs: 28,
    totalFat: 4,
    saturatedFat: 0.8,
    fiber: 4,
    totalSugar: 2,
    addedSugar: 0,
    calcium: 45,
    iron: 2.2,
    magnesium: 38,
    potassium: 240,
    sodium: 18,
    vitamins: ['B', 'C'],
    foodBenefits: ['Supports balanced home-cooked Indian nutrition'],
    considerations: ['Store fresh and adjust portions to your household size'],
    allergens: [],
    source: 'ICMR-NIN Indian Food Composition Tables',
  };
}

export function MealPlannerModal({
  account,
  plan,
  initialDateKey,
  activeActivityId = 'general_fitness',
  riskProfile,
  onChangeActivityMode,
  onPlanChange,
  onMarkEaten,
  onTestAlarmNow,
  onOpenPdfReport,
  onClose,
}: MealPlannerModalProps) {
  const { effectiveTier, getQuota, tryConsumeCounter, showUpgradePrompt } = useUsageQuota();
  const maxAlarms = getPlannerMaxAlarmsForTier(effectiveTier);
  const mealSlotsQuota = getQuota('mealSlotsUsed');
  const activeRiskProfile = useMemo(
    () => riskProfile ?? loadLocalFoodRiskProfile(account),
    [riskProfile, account],
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [activeMode, setActiveMode] = useState<SpecializedPlannerModeId>('daily');
  const [routineProfile, setRoutineProfile] = useState<PlannerRoutineProfile>(() =>
    getPlannerRoutineProfile(account.id, account.targets.age),
  );
  const [routineEditorOpen, setRoutineEditorOpen] = useState(true);
  const [editingWindDown, setEditingWindDown] = useState(false);
  const [windDownDraft, setWindDownDraft] = useState(routineProfile.nightWindDownNote);

  const [selectedDateKey, setSelectedDateKey] = useState(
    initialDateKey || formatLocalDateKey(new Date()),
  );
  const [editingSlot, setEditingSlot] = useState<PlannedMealSlot | null>(null);
  const [openSwapSlotId, setOpenSwapSlotId] = useState<MealSlotId | null>(null);
  const [dishInput, setDishInput] = useState('');
  const [portionInput, setPortionInput] = useState('');
  const [timeInput, setTimeInput] = useState('08:30');
  const [calInput, setCalInput] = useState('320');
  const [proInput, setProInput] = useState('12');
  const [carbInput, setCarbInput] = useState('42');
  const [fatInput, setFatInput] = useState('9');
  const [alarmInput, setAlarmInput] = useState(true);

  const [aiPlanning, setAiPlanning] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loggedSlotsToday, setLoggedSlotsToday] = useState<Set<string>>(() => new Set());

  // Live Gemini Mode Insights cache per mode
  const [modeInsights, setModeInsights] = useState<
    Partial<Record<SpecializedPlannerModeId, AiSpecializedPlannerInsight>>
  >({});
  const [modeInsightLoading, setModeInsightLoading] = useState(false);
  const [modeInsightError, setModeInsightError] = useState<string | null>(null);

  // Grocery Planner + Smart Buy List + City Sync State
  const [groceryTimeframe, setGroceryTimeframe] = useState<'weekly' | 'monthly'>('weekly');
  const [selectedCity, setSelectedCity] = useState<IndianCityOption>(() =>
    getSelectedCityForUser(account.id),
  );
  const [communityPrices, setCommunityPrices] = useState<
    Record<string, CityGroceryPriceOverride>
  >(() => getLocalCityGroceryPrices(getSelectedCityForUser(account.id)));
  const [buyList, setBuyList] = useState<BuyListItem[]>(() => getBuyListForUser(account.id));
  const [addedGroceryIds, setAddedGroceryIds] = useState<Set<string>>(() => new Set());
  const [smartBuyListOpen, setSmartBuyListOpen] = useState(false);
  const [eduDrawerOpen, setEduDrawerOpen] = useState(false);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');

  // Google Calendar Workspace Integration State
  const [gcalModalOpen, setGcalModalOpen] = useState(false);
  const [gcalConnected, setGcalConnected] = useState(
    () => getWorkspaceConnectionState().connected,
  );
  const [gcalEmail, setGcalEmail] = useState(() => getWorkspaceConnectionState().email);
  const [gcalConnecting, setGcalConnecting] = useState(false);
  const [gcalSyncing, setGcalSyncing] = useState(false);
  const [gcalConfirmOpen, setGcalConfirmOpen] = useState(false);
  const [gcalEvents, setGcalEvents] = useState<GoogleCalendarEventItem[]>([]);
  const [gcalLoadingEvents, setGcalLoadingEvents] = useState(false);
  const [gcalNotice, setGcalNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    setCommunityPrices(getLocalCityGroceryPrices(selectedCity));
    void hydrateCityGroceryPrices(selectedCity)
      .then((prices) => {
        if (active) setCommunityPrices(prices);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedCity]);

  const activeModeMeta = useMemo(
    () =>
      SPECIALIZED_PLANNER_MODES.find((m) => m.id === activeMode) ?? SPECIALIZED_PLANNER_MODES[0],
    [activeMode],
  );

  const activeAgeMeta = useMemo(
    () =>
      PLANNER_AGE_GROUPS.find((g) => g.id === routineProfile.ageGroup) ?? PLANNER_AGE_GROUPS[1],
    [routineProfile.ageGroup],
  );

  const flexibleTimings = useMemo(
    () => calculateFlexibleDailyTimings(routineProfile.wakeTime24, routineProfile.sleepTime24),
    [routineProfile.wakeTime24, routineProfile.sleepTime24],
  );

  const dateStrip = useMemo(
    () => buildSunToSatPlannerStrip(selectedDateKey, new Date()),
    [selectedDateKey],
  );
  const selectedDayKey = useMemo(
    () => getDayOfWeekKeyFromDateKey(selectedDateKey),
    [selectedDateKey],
  );
  const selectedDaySlots = useMemo(
    () => getSlotsForDate(plan, selectedDateKey),
    [plan, selectedDateKey],
  );

  const dayTotals = useMemo(() => {
    return selectedDaySlots.reduce(
      (acc, slot) => ({
        calories: acc.calories + slot.calories,
        protein: Math.round((acc.protein + slot.protein) * 10) / 10,
        carbs: Math.round((acc.carbs + slot.carbs) * 10) / 10,
        fats: Math.round((acc.fats + slot.fats) * 10) / 10,
        activeAlarms: acc.activeAlarms + (slot.alarmEnabled ? 1 : 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0, activeAlarms: 0 },
    );
  }, [selectedDaySlots]);

  const activeAllergyLabels = useMemo(() => {
    const std = activeRiskProfile.allergies
      .map((id) => ALLERGY_OPTIONS.find((o) => o.id === id)?.shortLabel ?? id)
      .filter(Boolean);
    return [...std, ...activeRiskProfile.customAllergies];
  }, [activeRiskProfile]);

  const activeCautionLabels = useMemo(
    () =>
      activeRiskProfile.dietaryCautions
        .map((id) => DIETARY_CAUTION_OPTIONS.find((o) => o.id === id)?.shortLabel ?? id)
        .filter(Boolean),
    [activeRiskProfile],
  );

  const monthlyWeeks = useMemo(
    () =>
      buildMonthlyFourWeekBlueprint(
        account.onboarding.dietPreference,
        routineProfile.ageGroup,
        activeRiskProfile,
      ),
    [account.onboarding.dietPreference, routineProfile.ageGroup, activeRiskProfile],
  );

  const familyThaliCards = useMemo(
    () => buildFamilySharedThaliGuide(account.onboarding.dietPreference, activeRiskProfile),
    [account.onboarding.dietPreference, activeRiskProfile],
  );

  const healthyAgeingGuide = useMemo(
    () => buildHealthyAgeingEducationGuide(account.onboarding.dietPreference, activeRiskProfile),
    [account.onboarding.dietPreference, activeRiskProfile],
  );

  const grocerySummary = useMemo(
    () =>
      buildPlannerGrocerySummary({
        timeframe: groceryTimeframe,
        dietPreference: account.onboarding.dietPreference,
        city: selectedCity,
        communityPrices,
        riskProfile: activeRiskProfile,
      }),
    [
      groceryTimeframe,
      account.onboarding.dietPreference,
      selectedCity,
      communityPrices,
      activeRiskProfile,
    ],
  );

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return ALL_INDIA_CITIES.slice(0, 24);
    return ALL_INDIA_CITIES.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q),
    ).slice(0, 24);
  }, [cityQuery]);

  const activeActivityProfile = useMemo(
    () => getFitnessActivityById(activeActivityId),
    [activeActivityId],
  );
  const activeHydrationReminder = useMemo(
    () =>
      buildActivityHydrationReminder(activeActivityId, account.onboarding.currentWeightKg),
    [activeActivityId, account.onboarding.currentWeightKg],
  );

  // Persist & apply flexible routine changes immediately
  const commitRoutineUpdate = (
    nextProfile: PlannerRoutineProfile,
    shouldApplyTimings: boolean,
    feedbackText?: string,
  ) => {
    const saved = savePlannerRoutineProfile(account.id, nextProfile);
    setRoutineProfile(saved);
    if (shouldApplyTimings) {
      const updatedPlan = applyRoutineTimingsToWeeklyPlan(plan, saved);
      onPlanChange(updatedPlan);
    }
    if (feedbackText) {
      setBanner({ type: 'ok', text: feedbackText });
    }
  };

  const handleSelectAgeGroup = (ageGroup: PlannerAgeGroupId) => {
    const label = PLANNER_AGE_GROUPS.find((g) => g.id === ageGroup)?.label ?? ageGroup;
    commitRoutineUpdate(
      { ...routineProfile, ageGroup },
      false,
      ageGroup === 'senior_55_plus'
        ? `Age profile set to ${label} — bone calcium, gentle protein & low-sodium focus enabled.`
        : `Age profile updated to ${label}.`,
    );
  };

  const handleSelectRoutinePreset = (presetId: Exclude<RoutinePresetId, 'custom'>) => {
    const preset = ROUTINE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    commitRoutineUpdate(
      {
        ...routineProfile,
        routinePreset: preset.id,
        wakeTime24: preset.wakeTime24,
        sleepTime24: preset.sleepTime24,
      },
      true,
      `Applied ${preset.label} timings (${formatTime12h(preset.wakeTime24)} wake → ${formatTime12h(preset.sleepTime24)} sleep). Adjust any slot anytime!`,
    );
  };

  const handleCustomTimeChange = (field: 'wakeTime24' | 'sleepTime24', value: string) => {
    if (!/^\d{2}:\d{2}$/.test(value)) return;
    const next: PlannerRoutineProfile = {
      ...routineProfile,
      routinePreset: 'custom',
      [field]: value,
    };
    commitRoutineUpdate(
      next,
      true,
      `Recalculated flexible daily timings for ${formatTime12h(next.wakeTime24)} wake & ${formatTime12h(next.sleepTime24)} sleep.`,
    );
  };

  const handleSaveWindDownNote = () => {
    const clean =
      sanitizePlainText(windDownDraft, 160) ||
      'Light 10-min indoor walk, warm saunf/chamomile sip, dim screens & gentle digestion pause.';
    commitRoutineUpdate({ ...routineProfile, nightWindDownNote: clean }, false);
    setWindDownDraft(clean);
    setEditingWindDown(false);
    setBanner({ type: 'ok', text: 'Updated Night Relaxation & Digestion Wind-Down cue.' });
  };

  const handleApplySpecializedPlan = (modeId: SpecializedPlannerModeId, customLabel?: string) => {
    const built = buildSpecializedWeeklyPlan({
      modeId,
      dietPreference: account.onboarding.dietPreference,
      routine: routineProfile,
      existingPlan: plan,
      riskProfile: activeRiskProfile,
    });
    onPlanChange(built.plan);
    setBanner({
      type: 'ok',
      text: customLabel ? `${customLabel}: ${built.summary}` : built.summary,
    });
  };

  const handleApplyMonthlyWeek = (week: MonthlyWeekBlueprint) => {
    handleApplySpecializedPlan(week.applyModeId, `Week ${week.weekNumber} Applied`);
    setActiveMode('weekly');
  };

  const handleInstantSwapMeal = (slot: PlannedMealSlot) => {
    const options = getSwapMealAlternatives({
      slotId: slot.slotId,
      currentDish: slot.dishName,
      modeId: activeMode,
      dietPreference: account.onboarding.dietPreference,
      riskProfile: activeRiskProfile,
    });
    if (options.length === 0) return;
    const pick = options[0];
    const updated: PlannedMealSlot = {
      ...slot,
      dishName: pick.dishName,
      portionNote: pick.portionNote,
      calories: pick.calories,
      protein: pick.protein,
      carbs: pick.carbs,
      fats: pick.fats,
      fiber: pick.fiber,
    };
    const nextPlan = updateSlotForDay(plan, selectedDayKey, updated, selectedDateKey);
    onPlanChange(nextPlan);
    setOpenSwapSlotId(slot.slotId);
    setBanner({
      type: 'ok',
      text: `Swapped ${slot.slotLabel} to "${pick.dishName}" (${pick.calories} kcal · P ${pick.protein}g).`,
    });
  };

  const handlePickSpecificSwap = (
    slot: PlannedMealSlot,
    pick: ReturnType<typeof getSwapMealAlternatives>[number],
  ) => {
    const updated: PlannedMealSlot = {
      ...slot,
      dishName: pick.dishName,
      portionNote: pick.portionNote,
      calories: pick.calories,
      protein: pick.protein,
      carbs: pick.carbs,
      fats: pick.fats,
      fiber: pick.fiber,
    };
    const nextPlan = updateSlotForDay(plan, selectedDayKey, updated, selectedDateKey);
    onPlanChange(nextPlan);
    setOpenSwapSlotId(null);
    setBanner({
      type: 'ok',
      text: `Updated ${slot.slotLabel} to "${pick.dishName}" (${pick.calories} kcal).`,
    });
  };

  const handleRefreshModeAiInsight = async () => {
    setModeInsightError(null);
    setModeInsightLoading(true);
    try {
      const insight = await requestAiSpecializedPlannerMode({
        modeId: activeMode,
        modeLabel: activeModeMeta.label,
        ageGroup: routineProfile.ageGroup,
        wakeTime24: routineProfile.wakeTime24,
        sleepTime24: routineProfile.sleepTime24,
        dietPreference: account.onboarding.dietPreference,
        cityLabel: selectedCity.label,
        dailyCalories: account.targets.dailyCalories,
        proteinGrams: account.targets.proteinGrams,
        allergies: activeRiskProfile.allergies,
        customAllergies: activeRiskProfile.customAllergies,
        dietaryCautions: activeRiskProfile.dietaryCautions,
      });
      setModeInsights((prev) => ({ ...prev, [activeMode]: insight }));
    } catch (err) {
      setModeInsightError(
        err instanceof Error ? err.message : 'Unable to fetch Gemini insights right now.',
      );
    } finally {
      setModeInsightLoading(false);
    }
  };

  const handleAddSingleGroceryItem = (item: PlannerGroceryItem) => {
    const food = findEncyclopediaFoodForGrocery(item);
    const updated = addFoodToBuyList(account.id, food);
    setBuyList(updated);
    setAddedGroceryIds((prev) => new Set(prev).add(item.id));
    setBanner({
      type: 'ok',
      text: `Added "${item.name}" (${item.quantityLabel}) to your Smart Buy List!`,
    });
  };

  const handleAddAllGroceriesToBuyList = () => {
    const entries = grocerySummary.items.map((item) => ({
      food: findEncyclopediaFoodForGrocery(item),
      unitNote: `${item.quantityLabel} (~₹${item.estimatedInr})`,
    }));
    const updated = addMultipleFoodsToBuyList(account.id, entries);
    setBuyList(updated);
    setAddedGroceryIds(new Set(grocerySummary.items.map((i) => i.id)));
    setBanner({
      type: 'ok',
      text: `Added all ${entries.length} ${groceryTimeframe} essentials (~₹${grocerySummary.totalEstimatedInr.toLocaleString('en-IN')}) to your Smart Buy List!`,
    });
  };

  const handleSendPlanIngredientsToBuyList = (scopeMode: SpecializedPlannerModeId) => {
    const ingredients = extractPlanIngredientsForBuyList({
      plan,
      selectedDateKey,
      modeId: scopeMode,
      dietPreference: account.onboarding.dietPreference,
      riskProfile: activeRiskProfile,
      monthWeeks: monthlyWeeks,
      familyCards: familyThaliCards,
    });
    const entries = ingredients.map((item) => ({
      food: findEncyclopediaFoodForGrocery(item),
      unitNote: `${item.quantityLabel} (${item.unitRateNote})`,
    }));
    const updated = addMultipleFoodsToBuyList(account.id, entries);
    setBuyList(updated);
    const scopeLabel =
      scopeMode === 'daily'
        ? 'Daily'
        : scopeMode === 'monthly'
          ? '4-Week Monthly'
          : scopeMode === 'family'
            ? 'Family'
            : '7-Day Weekly';
    setBanner({
      type: 'ok',
      text: `Sent ${entries.length} ${scopeLabel} plan ingredients to your Smart Buy List (${updated.length} items ready)!`,
    });
  };

  const clinicalHighlightStatus = useMemo(
    () =>
      shouldHighlightClinicalDietitianCard({
        activeMode,
        ageGroup: routineProfile.ageGroup,
        riskProfile: activeRiskProfile,
        contextNotes: `${account.onboarding.nutritionSupport} ${account.onboarding.mainGoal} ${routineProfile.nightWindDownNote}`,
      }),
    [
      activeMode,
      routineProfile.ageGroup,
      routineProfile.nightWindDownNote,
      activeRiskProfile,
      account.onboarding.nutritionSupport,
      account.onboarding.mainGoal,
    ],
  );

  const handleDownloadDietHabitSummaryPdf = () => {
    tryConsumeCounter('reportsUsed', 'Food & Diet PDF Report', () => {
      void (async () => {
        try {
          const logoDataUrl = await loadBrandLogoDataUrl();
          const fileName = downloadDietAndHabitSummaryPdf({
            account,
            routineProfile,
            timings: flexibleTimings,
            riskProfile: activeRiskProfile,
            plan,
            selectedDateKey,
            cityLabel: selectedCity.label,
            activeModeLabel: activeModeMeta.label,
            logoDataUrl,
          });
          setBanner({
            type: 'ok',
            text: `Downloaded 1-page "${fileName}" — ready to share with your Registered Dietitian or Doctor!`,
          });
        } catch {
          setBanner({
            type: 'err',
            text: 'Could not generate the 1-page PDF summary right now. Please try again.',
          });
        }
      })();
    });
  };

  const openSlotEditor = (slot: PlannedMealSlot) => {
    setEditingSlot(slot);
    setDishInput(slot.dishName);
    setPortionInput(slot.portionNote);
    setTimeInput(slot.time24);
    setCalInput(String(slot.calories));
    setProInput(String(slot.protein));
    setCarbInput(String(slot.carbs));
    setFatInput(String(slot.fats));
    setAlarmInput(slot.alarmEnabled);
  };

  const handleSaveSlotEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;
    if (!editingSlot.alarmEnabled && alarmInput && Number.isFinite(maxAlarms) && dayTotals.activeAlarms >= maxAlarms) {
      showUpgradePrompt(
        'Meal Alarms Limit Reached',
        `Your current plan allows up to ${maxAlarms} active meal alarms/day. Upgrade to Plus (3), Pro (6), or Elite (Unlimited) for more meal reminders.`,
      );
      return;
    }
    if (alarmInput) {
      void requestMealNotificationPermission();
    }
    const updated: PlannedMealSlot = {
      ...editingSlot,
      dishName: sanitizePlainText(dishInput, 100) || editingSlot.dishName,
      portionNote: sanitizePlainText(portionInput, 120) || '1 standard serving',
      time24: timeInput,
      calories: Math.max(0, Math.min(2500, parseInt(calInput, 10) || editingSlot.calories)),
      protein: Math.max(0, Math.min(200, parseFloat(proInput) || editingSlot.protein)),
      carbs: Math.max(0, Math.min(400, parseFloat(carbInput) || editingSlot.carbs)),
      fats: Math.max(0, Math.min(180, parseFloat(fatInput) || editingSlot.fats)),
      alarmEnabled: alarmInput,
    };
    const nextPlan = updateSlotForDay(plan, selectedDayKey, updated, selectedDateKey);
    onPlanChange(nextPlan);
    setEditingSlot(null);
    setBanner({
      type: 'ok',
      text: `Saved ${updated.slotLabel} (${formatTime12h(updated.time24)}) for ${DAY_FULL_LABELS[selectedDayKey]}.`,
    });
  };

  const handleToggleSlotAlarm = (slot: PlannedMealSlot) => {
    const nextEnabled = !slot.alarmEnabled;
    if (nextEnabled && Number.isFinite(maxAlarms) && dayTotals.activeAlarms >= maxAlarms) {
      showUpgradePrompt(
        'Meal Alarms Limit Reached',
        `Your current plan allows up to ${maxAlarms} active meal alarms/day. Upgrade to Plus (3), Pro (6), or Elite (Unlimited) for more meal reminders.`,
      );
      return;
    }
    if (nextEnabled) {
      void requestMealNotificationPermission();
    }
    const nextPlan = updateSlotForDay(
      plan,
      selectedDayKey,
      { ...slot, alarmEnabled: nextEnabled },
      selectedDateKey,
    );
    onPlanChange(nextPlan);
    setBanner({
      type: 'ok',
      text: nextEnabled
        ? `Voice/Chime Alarm ON for ${DAY_FULL_LABELS[selectedDayKey]} ${slot.slotLabel} at ${formatTime12h(slot.time24)}.`
        : `Alarm turned OFF for ${DAY_FULL_LABELS[selectedDayKey]} ${slot.slotLabel}.`,
    });
  };

  const handleCopyScheduleAllDays = () => {
    const nextPlan = copyDayScheduleToAllDays(plan, selectedDayKey, false);
    onPlanChange(nextPlan);
    setBanner({
      type: 'ok',
      text: `Copied ${DAY_FULL_LABELS[selectedDayKey]}'s exact meal times & alarms to all 7 days (Sun–Sat).`,
    });
  };

  const handleApplyActivityWholeFoodPlan = () => {
    const { plan: tailored, summary } = buildActivityTailoredWeeklyPlan(
      activeActivityId,
      account.onboarding.dietPreference,
      plan,
    );
    const timed = applyRoutineTimingsToWeeklyPlan(tailored, routineProfile);
    onPlanChange(timed);
    setBanner({ type: 'ok', text: summary });
  };

  const handleAutoPlanWeek = async () => {
    setBanner(null);
    setAiPlanning(true);
    try {
      const { plan: aiPlan, summary } = await requestAiWeeklyMealPlan({
        dietPreference: account.onboarding.dietPreference,
        mainGoal: account.onboarding.mainGoal,
        targets: account.targets,
        existingPlan: plan,
        activeActivityName: activeActivityProfile.name,
        activeActivityFocus: activeActivityProfile.focusSummary,
        hydrationReminder: activeHydrationReminder,
        ageGroup: routineProfile.ageGroup,
        wakeTime24: routineProfile.wakeTime24,
        sleepTime24: routineProfile.sleepTime24,
        plannerMode: activeMode,
        allergies: activeRiskProfile.allergies,
        customAllergies: activeRiskProfile.customAllergies,
        dietaryCautions: activeRiskProfile.dietaryCautions,
        slotTimings: flexibleTimings.slotTimes,
      });
      onPlanChange(aiPlan);
      setBanner({ type: 'ok', text: summary });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'AI weekly planning failed. Please retry.',
      });
    } finally {
      setAiPlanning(false);
    }
  };

  const handleMarkSlotEaten = (slot: PlannedMealSlot) => {
    tryConsumeCounter(
      'mealSlotsUsed',
      'Meal Planner Slots',
      () => {
        const logged = plannedSlotToLoggedMeal(slot);
        onMarkEaten(selectedDateKey, logged);
        const key = `${selectedDateKey}_${slot.slotId}`;
        setLoggedSlotsToday((prev) => new Set(prev).add(key));
        setBanner({
          type: 'ok',
          text: `Logged "${slot.dishName}" (+${slot.calories} kcal) to ${selectedDateKey} Daily Log!`,
        });
      },
      0,
    );
  };

  const handleDownloadIcs = () => {
    const icsContent = generateWeeklyAlarmsIcs(plan, account.fullName, new Date());
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HealthNutri_Meal_Alarms_Sun_Sat.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBanner({
      type: 'ok',
      text: 'Downloaded Sun–Sat recurring Phone Calendar (.ics) with 10-min & exact-time reminders!',
    });
  };

  const handlePickCatalogDish = (dish: (typeof ICMR_INDIAN_FOOD_CATALOG)[number]) => {
    setDishInput(dish.name);
    setPortionInput(`1 medium ${dish.unitLabel} (${dish.baseGrams}g)`);
    setCalInput(String(dish.baseNutrients.calories));
    setProInput(String(dish.baseNutrients.protein));
    setCarbInput(String(dish.baseNutrients.carbs));
    setFatInput(String(dish.baseNutrients.fats));
  };

  const loadUpcomingCalendarEvents = async () => {
    setGcalLoadingEvents(true);
    try {
      const items = await listUpcomingGoogleCalendarEvents(6);
      setGcalEvents(items);
    } catch (err) {
      setGcalNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load Google Calendar events.',
      });
    } finally {
      setGcalLoadingEvents(false);
    }
  };

  const handleOpenGoogleCalendarModal = () => {
    const state = getWorkspaceConnectionState();
    setGcalConnected(state.connected);
    setGcalEmail(state.email);
    setGcalNotice(null);
    setGcalConfirmOpen(false);
    setGcalModalOpen(true);
    if (state.connected) {
      void loadUpcomingCalendarEvents();
    }
  };

  const handleConnectGoogleCalendar = async () => {
    setGcalConnecting(true);
    setGcalNotice(null);
    try {
      const conn = await connectGoogleWorkspace();
      setGcalConnected(true);
      setGcalEmail(conn.email);
      await loadUpcomingCalendarEvents();
    } catch (err) {
      setGcalNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Google Calendar sign-in was cancelled.',
      });
    } finally {
      setGcalConnecting(false);
    }
  };

  const slotsToSyncToGcal = useMemo(() => {
    const enabled = selectedDaySlots.filter((s) => s.alarmEnabled);
    return enabled.length > 0 ? enabled : selectedDaySlots;
  }, [selectedDaySlots]);

  const handleConfirmSyncGoogleCalendar = async () => {
    setGcalSyncing(true);
    setGcalNotice(null);
    try {
      const result = await syncMealSlotsToGoogleCalendar({
        dateKey: selectedDateKey,
        slots: slotsToSyncToGcal,
        userName: account.fullName,
      });
      setGcalConfirmOpen(false);
      if (result.createdCount > 0) {
        setGcalNotice({
          type: 'ok',
          text: `Synced ${result.createdCount} meal reminder event${result.createdCount === 1 ? '' : 's'} to Google Calendar for ${selectedDateKey}!`,
        });
        await loadUpcomingCalendarEvents();
      } else {
        setGcalNotice({
          type: 'err',
          text: 'Could not add meal events to Google Calendar. Please reconnect and retry.',
        });
      }
    } catch (err) {
      setGcalConfirmOpen(false);
      setGcalNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Google Calendar sync failed.',
      });
    } finally {
      setGcalSyncing(false);
    }
  };

  const sampleTestSlot =
    selectedDaySlots.find((s) => s.slotId === 'lunch') ?? selectedDaySlots[0];

  const isDietConflictOnNonVeg =
    activeMode === 'non_vegetarian' && account.onboarding.dietPreference !== 'non_vegetarian';

  const renderSlotCard = (slot: PlannedMealSlot) => {
    const isMarkedEaten = loggedSlotsToday.has(`${selectedDateKey}_${slot.slotId}`);
    const displayLabel =
      activeMode === 'daily' ? DAILY_SLOT_DISPLAY_TITLES[slot.slotId] : slot.slotLabel;
    const isSwapOpen = openSwapSlotId === slot.slotId;
    const swapOptions = isSwapOpen
      ? getSwapMealAlternatives({
          slotId: slot.slotId,
          currentDish: slot.dishName,
          modeId: activeMode,
          dietPreference: account.onboarding.dietPreference,
          riskProfile: activeRiskProfile,
        })
      : [];

    return (
      <article
        key={slot.slotId}
        data-testid={`planner-slot-${slot.slotId}`}
        className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
      >
        {/* Top Row: Time Badge + Slot Title + Voice/Chime Alarm ON/OFF Switch */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              data-testid={`planner-slot-time-${slot.slotId}`}
              className="px-2.5 py-1 rounded-full bg-[#111827] text-white font-mono text-[11.5px] font-bold inline-flex items-center gap-1 shrink-0 tabular-nums"
            >
              <Clock className="w-3 h-3 text-[#34D399]" />
              {formatTime12h(slot.time24)}
            </span>
            <h2 className="font-display font-bold text-[14px] text-[#111827] truncate">
              {displayLabel}
            </h2>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={slot.alarmEnabled}
            aria-label={`Toggle ${displayLabel} alarm at ${formatTime12h(slot.time24)}`}
            onClick={() => handleToggleSlotAlarm(slot)}
            className={`inline-flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-full border transition-all shrink-0 ${
              slot.alarmEnabled
                ? 'bg-[#ECFDF5] border-[#10B981]/40 text-[#065F46]'
                : 'bg-[#F8F9FA] border-[#E5E7EB] text-[#6B7280]'
            }`}
          >
            {slot.alarmEnabled ? (
              <Bell className="w-3.5 h-3.5 text-[#059669]" />
            ) : (
              <BellOff className="w-3.5 h-3.5 text-[#9CA3AF]" />
            )}
            <span className="text-[10.5px] font-bold">{slot.alarmEnabled ? 'ON' : 'OFF'}</span>
            <span
              className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                slot.alarmEnabled ? 'bg-[#10B981]' : 'bg-[#D1D5DB]'
              }`}
            >
              <span
                className={`w-3 h-3 rounded-full bg-white shadow-2xs transition-transform ${
                  slot.alarmEnabled ? 'translate-x-3' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Planned Dish & Macros */}
        <div className="rounded-2xl bg-[#F8F9FA] border border-[#F3F4F6] px-3.5 py-2.5 space-y-1">
          <p
            data-testid={`planner-slot-dish-${slot.slotId}`}
            className="font-semibold text-[14px] text-[#111827] leading-snug"
          >
            {slot.dishName}
          </p>
          <p className="text-[12px] text-[#6B7280]">{slot.portionNote}</p>
          <div className="flex items-center gap-3 pt-1 text-[11.5px] font-mono tabular-nums text-[#4B5563]">
            <span className="font-bold text-[#111827]">{slot.calories} kcal</span>
            <span>P {slot.protein}g</span>
            <span>C {slot.carbs}g</span>
            <span>F {slot.fats}g</span>
          </div>
        </div>

        {/* Action Buttons: Edit Time / Swap Meal / Mark Eaten */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => openSlotEditor(slot)}
            className="h-9 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
          >
            <Pencil className="w-3 h-3" />
            <span>Edit Time</span>
          </button>

          <button
            type="button"
            data-testid={`swap-meal-btn-${slot.slotId}`}
            onClick={() => handleInstantSwapMeal(slot)}
            className="h-9 rounded-full bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] text-[#111827] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
          >
            <ArrowLeftRight className="w-3 h-3 text-[#059669]" />
            <span>Swap Meal</span>
          </button>

          <button
            type="button"
            onClick={() => handleMarkSlotEaten(slot)}
            className={`h-9 rounded-full text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 transition-all ${
              isMarkedEaten
                ? 'bg-[#ECFDF5] border border-[#10B981] text-[#065F46]'
                : 'bg-[#111827] text-white hover:bg-[#1F2937]'
            }`}
          >
            <Check className="w-3 h-3" />
            <span>{isMarkedEaten ? 'Logged' : 'Mark Eaten'}</span>
          </button>
        </div>

        {/* Optional Quick-Swap Alternatives Tray */}
        {isSwapOpen && swapOptions.length > 0 && (
          <div className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#111827]">
                More Allergy-Safe Indian Swaps
              </span>
              <button
                type="button"
                onClick={() => setOpenSwapSlotId(null)}
                className="text-[11px] font-semibold text-[#6B7280] hover:text-[#111827]"
              >
                Close
              </button>
            </div>
            <div className="space-y-1.5">
              {swapOptions.slice(0, 3).map((alt) => (
                <button
                  key={alt.dishName}
                  type="button"
                  onClick={() => handlePickSpecificSwap(slot, alt)}
                  className="w-full text-left rounded-xl bg-white border border-[#E5E7EB] hover:border-[#111827] px-3 py-2 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-[#111827] truncate">
                      {alt.dishName}
                    </p>
                    <p className="text-[10.5px] text-[#6B7280] font-mono">
                      {alt.calories} kcal · P {alt.protein}g
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#059669] shrink-0">Use</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#ECEEF2]/95 flex justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="meal-planner-title"
    >
      <div className="w-full max-w-[430px] h-full bg-[#F8F9FA] flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-[#E5E7EB]">
        {/* Header */}
        <header className="px-4 pt-5 pb-3 bg-white border-b border-[#E5E7EB] shrink-0 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1
                id="meal-planner-title"
                className="font-display font-extrabold text-[18.5px] text-[#111827] leading-tight"
              >
                AI Daily Food &amp; Nutrition Planner
              </h1>
              <p className="text-[11.5px] text-[#6B7280]">
                10 Indian whole-food modes · Flexible timings · Voice alarms
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close meal planner"
              className="w-9 h-9 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center text-[#111827] shrink-0 hover:bg-[#F3F4F6]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Preserved Instant Test Alarm + PDF + .ics + Google Calendar Action Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="planner-test-alarm-btn"
              onClick={() => sampleTestSlot && onTestAlarmNow(sampleTestSlot, selectedDateKey)}
              className="h-8 px-3 rounded-full bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#92400E] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap hover:bg-[#FDE68A] transition-colors"
            >
              <span>Test Alarm Now 🔔</span>
            </button>

            <button
              type="button"
              data-testid="planner-download-pdf-btn"
              onClick={onOpenPdfReport}
              className="h-8 px-3 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap hover:bg-[#D1FAE5] transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#059669]" />
              <span>Download Weekly Plan PDF</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadIcs}
              className="h-8 px-3 rounded-full bg-white border border-[#E5E7EB] text-[#111827] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap hover:bg-[#F8F9FA] transition-colors"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-[#059669]" />
              <span>Phone Calendar (.ics)</span>
            </button>

            <button
              type="button"
              onClick={handleOpenGoogleCalendarModal}
              data-testid="sync-google-calendar-btn"
              className="h-8 px-3 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-[#DBEAFE] transition-colors"
            >
              <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Google Calendar</span>
            </button>

            <button
              type="button"
              onClick={() => setEduDrawerOpen(true)}
              data-testid="planner-open-edu-drawer-btn"
              className="h-8 px-3 rounded-full bg-white border border-[#E5E7EB] text-[#111827] text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-[#F8F9FA] transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#059669]" />
              <span>Family &amp; Ageing Guide</span>
            </button>
          </div>

          {/* Top Horizontal 10-Mode Pill Selector */}
          <nav
            aria-label="10 specialized nutrition planner modes"
            data-testid="planner-mode-bar"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
          >
            {SPECIALIZED_PLANNER_MODES.map((mode) => {
              const selected = activeMode === mode.id;
              const access = canAccessPlannerMode(effectiveTier, mode.id);
              return (
                <button
                  key={mode.id}
                  type="button"
                  data-testid={`planner-mode-${mode.id}`}
                  aria-pressed={selected}
                  onClick={() => {
                    if (!access.allowed) {
                      showUpgradePrompt(
                        mode.label,
                        access.reason ?? 'Upgrade to Pro or Elite to unlock this planner mode.',
                      );
                      return;
                    }
                    setActiveMode(mode.id);
                    setModeInsightError(null);
                    setRoutineEditorOpen(mode.id === 'daily');
                    if (scrollContainerRef.current) {
                      scrollContainerRef.current.scrollTop = 0;
                    }
                  }}
                  className={`h-8 px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 border transition-all inline-flex items-center gap-1 ${
                    selected
                      ? 'bg-[#111827] text-white border-[#111827] shadow-2xs'
                      : access.allowed
                        ? 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:bg-white hover:text-[#111827]'
                        : 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]'
                  }`}
                >
                  {!access.allowed && <Lock className="w-3 h-3 text-[#9CA3AF] shrink-0" />}
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Scrollable Content */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 pb-12"
        >
          {/* Feedback Banner */}
          {banner && (
            <div
              role="status"
              data-testid="planner-status-banner"
              className={`rounded-[18px] px-3.5 py-2.5 text-[12px] font-medium flex items-start justify-between gap-2 ${
                banner.type === 'ok'
                  ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46]'
                  : 'bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]'
              }`}
            >
              <span className="inline-flex items-start gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{banner.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                aria-label="Dismiss message"
                className="opacity-70 hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Personalized Profile & Flexible Routine Setup Card */}
          <section
            aria-label="Personalized profile and flexible routine setup"
            data-testid="planner-routine-setup-card"
            className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
          >
            <button
              type="button"
              onClick={() => setRoutineEditorOpen((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-display font-bold text-[14px] text-[#111827]">
                    My Routine &amp; Profile
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-semibold text-[#374151]">
                    {activeAgeMeta.shortLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-mono font-semibold text-[#111827]">
                    {formatTime12h(routineProfile.wakeTime24)} –{' '}
                    {formatTime12h(routineProfile.sleepTime24)}
                  </span>
                </div>
                <p className="text-[11px] text-[#6B7280] mt-0.5 truncate">
                  Diet: {account.onboarding.dietPreference.replace('_', '-')} ·{' '}
                  {activeAllergyLabels.length > 0
                    ? `Allergy Guard: ${activeAllergyLabels.join(', ')}`
                    : 'Allergy Guard Active'}
                </p>
              </div>
              <span className="w-7 h-7 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] shrink-0">
                {routineEditorOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>

            {routineEditorOpen && (
              <div className="space-y-3 pt-2 border-t border-[#F3F4F6]">
                {/* Age Group Selector */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Age Group
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PLANNER_AGE_GROUPS.map((opt) => {
                      const active = routineProfile.ageGroup === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`planner-age-${opt.id}`}
                          onClick={() => handleSelectAgeGroup(opt.id)}
                          className={`px-2.5 py-2 rounded-2xl border text-left transition-all ${
                            active
                              ? 'bg-[#111827] text-white border-[#111827]'
                              : 'bg-[#F8F9FA] text-[#111827] border-[#E5E7EB] hover:bg-white'
                          }`}
                        >
                          <p className="text-[11.5px] font-bold leading-tight">{opt.label}</p>
                          <p
                            className={`text-[10px] mt-0.5 leading-snug ${
                              active ? 'text-[#D1D5DB]' : 'text-[#6B7280]'
                            }`}
                          >
                            {opt.nutritionFocus}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Wake-Up Routine Presets */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Daily Wake-Up &amp; Routine Preset
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ROUTINE_PRESETS.map((preset) => {
                      const active = routineProfile.routinePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`planner-preset-${preset.id}`}
                          onClick={() => handleSelectRoutinePreset(preset.id)}
                          className={`h-8 px-3 rounded-full text-[11.5px] font-semibold border transition-colors ${
                            active
                              ? 'bg-[#111827] text-white border-[#111827]'
                              : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:bg-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Editable Wake & Sleep Time */}
                <div className="grid grid-cols-2 gap-2">
                  <label className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2 flex flex-col gap-0.5">
                    <span className="text-[10.5px] font-bold text-[#6B7280]">Wake-Up Time</span>
                    <input
                      type="time"
                      data-testid="planner-wake-time-input"
                      value={routineProfile.wakeTime24}
                      onChange={(e) => handleCustomTimeChange('wakeTime24', e.target.value)}
                      className="bg-transparent font-mono font-bold text-[13px] text-[#111827] focus:outline-none"
                    />
                  </label>

                  <label className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2 flex flex-col gap-0.5">
                    <span className="text-[10.5px] font-bold text-[#6B7280]">Sleep Time</span>
                    <input
                      type="time"
                      data-testid="planner-sleep-time-input"
                      value={routineProfile.sleepTime24}
                      onChange={(e) => handleCustomTimeChange('sleepTime24', e.target.value)}
                      className="bg-transparent font-mono font-bold text-[13px] text-[#111827] focus:outline-none"
                    />
                  </label>
                </div>

                {/* Synced Diet & Module 9 Allergy Guard Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[10.5px] font-bold inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Diet: {account.onboarding.dietPreference.replace('_', ' ')}
                  </span>
                  {activeAllergyLabels.map((lbl) => (
                    <span
                      key={lbl}
                      className="px-2.5 py-1 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-[10.5px] font-semibold"
                    >
                      Avoid: {lbl}
                    </span>
                  ))}
                  {activeCautionLabels.map((lbl) => (
                    <span
                      key={lbl}
                      className="px-2.5 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[10.5px] font-semibold"
                    >
                      Watch: {lbl}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Mandatory Flexible Timings Note Banner */}
          <div
            data-testid="planner-sample-timings-note"
            className="rounded-[18px] bg-white border border-[#E5E7EB] px-3.5 py-2.5 flex items-start gap-2 text-[11.5px] text-[#4B5563]"
          >
            <Info className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
            <span>{ROUTINE_TIMING_DISCLAIMER}</span>
          </div>

          {/* ================= MODE-SPECIFIC VIEWS ================= */}

          {/* 1. MONTHLY FOOD PLANNER */}
          {activeMode === 'monthly' && (
            <>
              <MonthlyFoodPlannerPanel
                weeks={monthlyWeeks}
                onApplyWeek={handleApplyMonthlyWeek}
                onSendPlanIngredientsToBuyList={() => handleSendPlanIngredientsToBuyList('monthly')}
              />
              <LiveAiModeInsightCard
                mode={activeModeMeta}
                insight={modeInsights[activeMode] ?? null}
                loading={modeInsightLoading}
                error={modeInsightError}
                onRefresh={() => void handleRefreshModeAiInsight()}
              />
            </>
          )}

          {/* 2. GROCERY PLANNER */}
          {activeMode === 'grocery' && (
            <>
              <GroceryPlannerPanel
                summary={grocerySummary}
                timeframe={groceryTimeframe}
                selectedCity={selectedCity}
                buyListCount={buyList.length}
                addedIds={addedGroceryIds}
                onChangeTimeframe={setGroceryTimeframe}
                onOpenCityPicker={() => setCityPickerOpen(true)}
                onAddSingleItem={handleAddSingleGroceryItem}
                onAddAllToBuyList={handleAddAllGroceriesToBuyList}
                onOpenSmartBuyList={() => setSmartBuyListOpen(true)}
              />
              <LiveAiModeInsightCard
                mode={activeModeMeta}
                insight={modeInsights[activeMode] ?? null}
                loading={modeInsightLoading}
                error={modeInsightError}
                onRefresh={() => void handleRefreshModeAiInsight()}
              />
            </>
          )}

          {/* 3. FAMILY MEAL PLANNER */}
          {activeMode === 'family' && (
            <>
              <FamilyMealPlannerPanel
                blueprints={familyThaliCards}
                onApplyFamilyPlan={() => {
                  handleApplySpecializedPlan('family');
                  setActiveMode('daily');
                }}
                onSendPlanIngredientsToBuyList={() => handleSendPlanIngredientsToBuyList('family')}
              />
              <LiveAiModeInsightCard
                mode={activeModeMeta}
                insight={modeInsights[activeMode] ?? null}
                loading={modeInsightLoading}
                error={modeInsightError}
                onRefresh={() => void handleRefreshModeAiInsight()}
              />
            </>
          )}

          {/* 4. HEALTHY AGEING MEAL EDUCATION (55+) */}
          {activeMode === 'healthy_ageing' && (
            <>
              <HealthyAgeingEducationPanel
                guide={healthyAgeingGuide}
                onApplyAgeingPlan={() => {
                  handleApplySpecializedPlan('healthy_ageing');
                  setActiveMode('daily');
                }}
              />
              <LiveAiModeInsightCard
                mode={activeModeMeta}
                insight={modeInsights[activeMode] ?? null}
                loading={modeInsightLoading}
                error={modeInsightError}
                onRefresh={() => void handleRefreshModeAiInsight()}
              />
            </>
          )}

          {/* 5. DAILY MEAL PLANNER (8-Step Flexible Routine Flow) */}
          {activeMode === 'daily' && (
            <>
              {/* Compact Day Summary Strip + 1-Tap Send Ingredients to Smart Buy List */}
              <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                      {DAY_FULL_LABELS[selectedDayKey]} · {selectedDateKey}
                    </p>
                    <p className="font-mono font-bold text-[12.5px] text-[#111827] tabular-nums mt-0.5">
                      {dayTotals.calories} kcal · P {Math.round(dayTotals.protein)}g · C{' '}
                      {Math.round(dayTotals.carbs)}g · F {Math.round(dayTotals.fats)}g
                    </p>
                  </div>
                  <span
                    data-testid="planner-alarms-quota-pill"
                    className="px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-bold inline-flex items-center gap-1 shrink-0 tabular-nums"
                  >
                    <Bell className="w-3 h-3" />
                    {dayTotals.activeAlarms}/{Number.isFinite(maxAlarms) ? maxAlarms : '∞'} · {mealSlotsQuota.badgeText}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="send-plan-ingredients-daily-btn"
                    onClick={() => handleSendPlanIngredientsToBuyList('daily')}
                    className="flex-1 h-9 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-[#34D399]" />
                    <span>Send Plan Ingredients to Smart Buy List</span>
                  </button>
                  {buyList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSmartBuyListOpen(true)}
                      className="h-9 px-3 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] text-[11.5px] font-semibold shrink-0 hover:bg-white"
                    >
                      List ({buyList.length})
                    </button>
                  )}
                </div>
              </div>

              {/* Step 1 Anchor: Wake-Up Card */}
              <article
                data-testid="planner-wakeup-card"
                className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] flex items-center justify-center shrink-0">
                    <Sun className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[12px] text-[#111827]">
                        {formatTime12h(flexibleTimings.wakeUp24)}
                      </span>
                      <h2 className="font-display font-bold text-[14px] text-[#111827]">
                        Wake-Up &amp; Gentle Start
                      </h2>
                    </div>
                    <p className="text-[12px] text-[#6B7280] mt-0.5">
                      Stretch, open daylight, and prepare for morning hydration within 15–20 mins.
                    </p>
                  </div>
                </div>
              </article>

              {/* Steps 2–7: All 6 Editable Meal Slots */}
              <section aria-label="Flexible daily meal slots" className="space-y-3">
                {selectedDaySlots.map(renderSlotCard)}
              </section>

              {/* Step 8 Anchor: Night Relaxation & Digestion Wind-Down Card */}
              <article
                data-testid="planner-night-winddown-card"
                className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] flex items-center justify-center shrink-0">
                      <Moon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-[12px] text-[#111827]">
                          {formatTime12h(flexibleTimings.nightWindDown24)} → Sleep{' '}
                          {formatTime12h(flexibleTimings.sleep24)}
                        </span>
                      </div>
                      <h2 className="font-display font-bold text-[14px] text-[#111827] mt-0.5">
                        Night Relaxation &amp; Digestion Wind-Down
                      </h2>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWindDownDraft(routineProfile.nightWindDownNote);
                      setEditingWindDown((prev) => !prev);
                    }}
                    className="text-[11.5px] font-semibold text-[#059669] hover:underline shrink-0"
                  >
                    {editingWindDown ? 'Cancel' : 'Edit'}
                  </button>
                </div>

                {editingWindDown ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      maxLength={160}
                      value={windDownDraft}
                      onChange={(e) => setWindDownDraft(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-[12.5px] text-[#111827]"
                    />
                    <button
                      type="button"
                      onClick={handleSaveWindDownNote}
                      className="h-8 px-4 rounded-full bg-[#111827] text-white text-[11.5px] font-semibold"
                    >
                      Save Wind-Down Cue
                    </button>
                  </div>
                ) : (
                  <p className="text-[12px] text-[#4B5563] leading-relaxed">
                    {routineProfile.nightWindDownNote}
                  </p>
                )}
              </article>

              <LiveAiModeInsightCard
                mode={activeModeMeta}
                insight={modeInsights[activeMode] ?? null}
                loading={modeInsightLoading}
                error={modeInsightError}
                onRefresh={() => void handleRefreshModeAiInsight()}
              />
            </>
          )}

          {/* 6. WEEKLY + SPECIALIZED MENU MODES (Yoga, Gym, Veg, Non-Veg) */}
          {(activeMode === 'weekly' ||
            activeMode === 'yoga' ||
            activeMode === 'gym' ||
            activeMode === 'vegetarian' ||
            activeMode === 'non_vegetarian') && (
            <>
              {/* Specialized Mode Spotlight Card (for Yoga / Gym / Veg / Non-Veg) */}
              {activeMode !== 'weekly' && (
                <section
                  data-testid="planner-mode-spotlight"
                  className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
                >
                  <div>
                    <h2 className="font-display font-bold text-[15.5px] text-[#111827]">
                      {activeModeMeta.label}
                    </h2>
                    <p className="text-[12px] text-[#6B7280] mt-0.5 leading-relaxed">
                      {activeModeMeta.tagline}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {activeModeMeta.highlightPills.map((pill) => (
                      <span
                        key={pill}
                        className="px-2.5 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[11px] font-semibold text-[#111827]"
                      >
                        {pill}
                      </span>
                    ))}
                  </div>

                  {isDietConflictOnNonVeg && (
                    <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 text-[11.5px] text-[#92400E]">
                      Your saved profile is <strong>{account.onboarding.dietPreference}</strong>.
                      Applying this plan will respect your saved diet preference and allergy guard
                      unless you update your diet in Profile.
                    </div>
                  )}

                  <button
                    type="button"
                    data-testid="planner-apply-mode-btn"
                    onClick={() => handleApplySpecializedPlan(activeMode)}
                    className="w-full h-10 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12.5px] font-semibold transition-colors"
                  >
                    Apply {activeModeMeta.label} (7 Days · Flexible Timings)
                  </button>
                </section>
              )}

              {/* Date Picker + 7-Day Horizontal Date & Day Selector (Sun–Sat) */}
              <section className="rounded-[22px] bg-white border border-[#E5E7EB] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#111827]">
                    <Calendar className="w-4 h-4 text-[#059669]" />
                    <span>{DAY_FULL_LABELS[selectedDayKey]} Schedule</span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[11.5px] font-semibold text-[#374151] cursor-pointer">
                    <span>Pick Date:</span>
                    <input
                      type="date"
                      aria-label="Pick calendar date for meal plan"
                      value={selectedDateKey}
                      onChange={(e) => {
                        if (e.target.value) setSelectedDateKey(e.target.value);
                      }}
                      className="bg-transparent text-[11.5px] font-mono text-[#111827] focus:outline-none cursor-pointer"
                    />
                  </label>
                </div>

                <div
                  role="tablist"
                  aria-label="7-day meal planner date selector"
                  className="grid grid-cols-7 gap-1"
                >
                  {dateStrip.map((chip) => {
                    const active = chip.dateKey === selectedDateKey;
                    return (
                      <button
                        key={chip.dateKey}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedDateKey(chip.dateKey)}
                        className={`rounded-[16px] py-2 px-0.5 flex flex-col items-center justify-center transition-all ${
                          active
                            ? 'bg-[#111827] text-white shadow-sm'
                            : 'bg-[#F8F9FA] text-[#374151] hover:bg-[#ECEEF2]'
                        }`}
                      >
                        <span className="text-[10px] font-semibold leading-none">
                          {chip.dayShort}
                        </span>
                        <span className="font-display font-extrabold text-[13.5px] mt-1 leading-none tabular-nums">
                          {chip.dayNum}
                        </span>
                        <span
                          className={`text-[9px] mt-0.5 leading-none ${
                            active ? 'text-[#34D399]' : 'text-[#6B7280]'
                          }`}
                        >
                          {chip.monthShort}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[#F3F4F6] flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-semibold text-[#111827] tabular-nums truncate">
                    {dayTotals.calories} kcal · P {Math.round(dayTotals.protein)}g · C{' '}
                    {Math.round(dayTotals.carbs)}g · F {Math.round(dayTotals.fats)}g
                  </span>
                  <span className="text-[#059669] font-semibold inline-flex items-center gap-1 shrink-0 tabular-nums">
                    <Bell className="w-3 h-3" />
                    {dayTotals.activeAlarms}/{Number.isFinite(maxAlarms) ? maxAlarms : 6} alarms
                  </span>
                </div>
              </section>

              {/* Active Activity Profile & Hydration Card (Synced from Module 5) */}
              {activeMode === 'weekly' && (
                <section
                  aria-label="Active fitness mode and hydration guide"
                  data-testid="planner-active-mode-card"
                  className="rounded-[22px] bg-white border border-[#E5E7EB] p-3.5 space-y-2.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0 mt-0.5">
                      <Activity className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-bold text-[13.5px] text-[#111827]">
                          Active Mode: {activeActivityProfile.name}
                        </span>
                        {onChangeActivityMode && (
                          <button
                            type="button"
                            onClick={onChangeActivityMode}
                            className="text-[11.5px] font-semibold text-[#059669] underline underline-offset-2"
                          >
                            Change
                          </button>
                        )}
                      </div>
                      <p className="text-[11.5px] text-[#4B5563] mt-0.5 flex items-start gap-1">
                        <Droplets className="w-3.5 h-3.5 text-[#0284C7] shrink-0 mt-0.5" />
                        <span>{activeHydrationReminder}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="planner-apply-activity-menu-btn"
                    onClick={handleApplyActivityWholeFoodPlan}
                    className="w-full h-9 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Apply {activeActivityProfile.shortName} Whole-Food Plan (7 Days)</span>
                  </button>
                </section>
              )}

              {/* AI Auto-Plan + Copy Schedule Action Row */}
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={aiPlanning}
                  onClick={handleAutoPlanWeek}
                  className="w-full h-11 rounded-full bg-[#111827] text-white font-semibold text-[13px] hover:bg-[#1F2937] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {aiPlanning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#34D399]" />
                      <span>Planning 7-Day Indian Menu with AI...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-[#34D399]" />
                      <span>Auto-Plan My Week with Gemini AI</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopyScheduleAllDays}
                  className="w-full h-10 rounded-full bg-white border border-[#E5E7EB] text-[#111827] font-semibold text-[12px] hover:bg-[#F8F9FA] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5 text-[#059669]" />
                  <span>Copy Schedule to All Days (Sun–Sat)</span>
                </button>

                <button
                  type="button"
                  data-testid="send-plan-ingredients-weekly-btn"
                  onClick={() => handleSendPlanIngredientsToBuyList('weekly')}
                  className="w-full h-10 rounded-full bg-white border border-[#E5E7EB] text-[#111827] font-semibold text-[12px] hover:bg-[#F8F9FA] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#059669]" />
                  <span>Send Plan Ingredients to Smart Buy List</span>
                </button>
              </div>

              {/* 6 Time-Scheduled Meal Cards */}
              <section aria-label="Time-scheduled meals" className="space-y-3">
                {selectedDaySlots.map(renderSlotCard)}
              </section>

              <LiveAiModeInsightCard
                mode={activeModeMeta}
                insight={modeInsights[activeMode] ?? null}
                loading={modeInsightLoading}
                error={modeInsightError}
                onRefresh={() => void handleRefreshModeAiInsight()}
              />
            </>
          )}

          {/* PART 2: DEDICATED REGISTERED DIETITIAN & QUALIFIED DOCTOR SUPPORT CARD */}
          <ClinicalDietitianSupportCard
            cityLabel={selectedCity.label}
            selectedCity={selectedCity}
            highlightStatus={clinicalHighlightStatus}
            onDownloadDietHabitPdf={handleDownloadDietHabitSummaryPdf}
            onChangeCity={() => setCityPickerOpen(true)}
          />
        </div>

        {/* QUICK EDUCATION DRAWER (Family Plate Method & Healthy Ageing Nutrition) */}
        {eduDrawerOpen && (
          <FamilyAgeingEducationDrawer
            initialTab={activeMode === 'family' ? 'family' : 'ageing'}
            onClose={() => setEduDrawerOpen(false)}
          />
        )}

        {/* Add / Edit Meal Slot Sheet Modal */}
        {editingSlot && (
          <div
            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-slot-title"
          >
            <div className="w-full max-w-[396px] bg-white rounded-[26px] p-5 shadow-2xl space-y-4 max-h-[86vh] overflow-y-auto">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3
                    id="edit-slot-title"
                    className="font-display font-bold text-[17px] text-[#111827]"
                  >
                    Edit {editingSlot.slotLabel}
                  </h3>
                  <p className="text-[12px] text-[#6B7280]">
                    {DAY_FULL_LABELS[selectedDayKey]} · Customize dish, exact time &amp; alarm
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  aria-label="Close meal editor"
                  className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111827]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Indian Food Database Quick Picks */}
              <div className="space-y-1.5">
                <p className="text-[12px] font-bold text-[#4B5563] flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-[#059669]" />
                  <span>Quick-Pick from Indian Food Database</span>
                </p>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {ICMR_INDIAN_FOOD_CATALOG.slice(0, 10).map((dish) => (
                    <button
                      key={dish.name}
                      type="button"
                      onClick={() => handlePickCatalogDish(dish)}
                      className="px-3 py-1.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[11.5px] font-semibold text-[#111827] whitespace-nowrap shrink-0 hover:bg-[#ECFDF5] hover:border-[#10B981]/50 transition-colors"
                    >
                      <Plus className="w-3 h-3 inline mr-1 text-[#059669]" />
                      {dish.name} ({dish.baseNutrients.calories} kcal)
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSaveSlotEdit} className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="slot-dish-input" className="text-[12px] font-bold text-[#111827]">
                    Dish Name / Meal Combo
                  </label>
                  <input
                    id="slot-dish-input"
                    type="text"
                    required
                    maxLength={120}
                    value={dishInput}
                    onChange={(e) => setDishInput(e.target.value)}
                    placeholder="e.g. 2 Roti + 1 Katori Besan Kadhi + Cucumber Salad"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-[13.5px] text-[#111827] focus:outline-none focus:border-[#111827]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="slot-time-input"
                      className="text-[12px] font-bold text-[#111827]"
                    >
                      Exact Clock Time
                    </label>
                    <input
                      id="slot-time-input"
                      type="time"
                      required
                      value={timeInput}
                      onChange={(e) => setTimeInput(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-[13.5px] font-mono text-[#111827] focus:outline-none focus:border-[#111827]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="slot-portion-input"
                      className="text-[12px] font-bold text-[#111827]"
                    >
                      Portion Size
                    </label>
                    <input
                      id="slot-portion-input"
                      type="text"
                      maxLength={80}
                      value={portionInput}
                      onChange={(e) => setPortionInput(e.target.value)}
                      placeholder="e.g. 2 rotis + 1 katori"
                      className="w-full h-11 px-3 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-[13px] text-[#111827] focus:outline-none focus:border-[#111827]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="slot-cal-input" className="text-[11px] font-bold text-[#4B5563]">
                      Calories
                    </label>
                    <input
                      id="slot-cal-input"
                      type="number"
                      min={0}
                      max={2500}
                      value={calInput}
                      onChange={(e) => setCalInput(e.target.value)}
                      className="w-full h-10 px-2.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-[13px] font-mono text-[#111827]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="slot-pro-input" className="text-[11px] font-bold text-[#4B5563]">
                      Protein (g)
                    </label>
                    <input
                      id="slot-pro-input"
                      type="number"
                      min={0}
                      max={200}
                      step="0.5"
                      value={proInput}
                      onChange={(e) => setProInput(e.target.value)}
                      className="w-full h-10 px-2.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-[13px] font-mono text-[#111827]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="slot-carb-input" className="text-[11px] font-bold text-[#4B5563]">
                      Carbs (g)
                    </label>
                    <input
                      id="slot-carb-input"
                      type="number"
                      min={0}
                      max={350}
                      step="0.5"
                      value={carbInput}
                      onChange={(e) => setCarbInput(e.target.value)}
                      className="w-full h-10 px-2.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-[13px] font-mono text-[#111827]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="slot-fat-input" className="text-[11px] font-bold text-[#4B5563]">
                      Fats (g)
                    </label>
                    <input
                      id="slot-fat-input"
                      type="number"
                      min={0}
                      max={180}
                      step="0.5"
                      value={fatInput}
                      onChange={(e) => setFatInput(e.target.value)}
                      className="w-full h-10 px-2.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-[13px] font-mono text-[#111827]"
                    />
                  </div>
                </div>

                {/* Meal Reminder Bell Toggle */}
                <label className="flex items-center justify-between gap-3 rounded-2xl bg-[#ECFDF5]/70 border border-[#A7F3D0] px-3.5 py-2.5 cursor-pointer">
                  <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#065F46]">
                    <Bell className="w-4 h-4 text-[#059669]" />
                    <span>Ring Meal Alarm &amp; Voice Alert at {formatTime12h(timeInput)}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={alarmInput}
                    onChange={(e) => setAlarmInput(e.target.checked)}
                    className="w-4 h-4 accent-[#059669]"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full h-12 rounded-full bg-[#111827] text-white font-semibold text-[14.5px] hover:bg-[#1F2937] transition-colors"
                >
                  Save Meal &amp; Alarm
                </button>
              </form>
            </div>
          </div>
        )}

        {/* CITY PICKER MODAL FOR GROCERY PLANNER */}
        {cityPickerOpen && (
          <div
            className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Choose Indian city for grocery rates"
          >
            <div className="w-full max-w-[390px] bg-white rounded-[26px] p-5 shadow-2xl space-y-3 max-h-[80vh] flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-[16px] text-[#111827]">
                  Select Indian City
                </h3>
                <button
                  type="button"
                  onClick={() => setCityPickerOpen(false)}
                  aria-label="Close city picker"
                  className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111827]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Search Bhopal, Indore, Delhi, Mumbai..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-[13px] text-[#111827] focus:outline-none focus:border-[#111827]"
                />
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#F3F4F6]">
                {filteredCities.map((c) => {
                  const active = c.label === selectedCity.label;
                  return (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => {
                        setSelectedCity(c);
                        saveSelectedCityForUser(account.id, c);
                        setCityPickerOpen(false);
                        setCityQuery('');
                      }}
                      className="w-full py-2.5 px-1 flex items-center justify-between text-left hover:bg-[#F8F9FA] rounded-lg"
                    >
                      <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#111827]">
                        <MapPin className="w-3.5 h-3.5 text-[#059669]" />
                        {c.label}
                      </span>
                      {active && <Check className="w-4 h-4 text-[#059669]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SMART BUY LIST MODAL (Synced from Grocery Planner) */}
        {smartBuyListOpen && (
          <SmartBuyListModal
            accountId={account.id}
            buyList={buyList}
            catalog={FOOD_ENCYCLOPEDIA_ITEMS}
            selectedCity={selectedCity}
            riskProfile={activeRiskProfile}
            onClose={() => setSmartBuyListOpen(false)}
            onOpenCityPicker={() => setCityPickerOpen(true)}
            onUpdateQty={(foodId, delta) => {
              setBuyList(updateBuyListItemQuantity(account.id, foodId, delta));
            }}
            onRemoveItem={(foodId) => {
              setBuyList(removeBuyListItem(account.id, foodId));
            }}
            onClearAll={() => {
              setBuyList(clearBuyListForUser(account.id));
              setAddedGroceryIds(new Set());
            }}
            onNotify={(msg) => setBanner({ type: 'ok', text: msg })}
          />
        )}

        {/* GOOGLE CALENDAR SYNC & UPCOMING EVENTS MODAL (With Explicit Confirmation) */}
        {gcalModalOpen && (
          <div
            className="fixed inset-0 z-[65] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gcal-sync-modal-title"
            data-testid="google-calendar-sync-modal"
          >
            <div className="w-full max-w-[390px] max-h-[85vh] bg-white rounded-[26px] p-5 shadow-2xl overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                    Google Workspace · Calendar
                  </p>
                  <h2
                    id="gcal-sync-modal-title"
                    className="font-display text-[18px] font-bold text-[#111827] mt-0.5"
                  >
                    Sync Meals to Google Calendar
                  </h2>
                  {gcalConnected && gcalEmail && (
                    <p className="text-[11.5px] text-[#059669] font-medium mt-0.5">
                      Connected: {gcalEmail}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGcalModalOpen(false);
                    setGcalConfirmOpen(false);
                  }}
                  aria-label="Close Google Calendar sync dialog"
                  className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111827] shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!gcalConnected ? (
                <div className="space-y-3">
                  <p className="text-[12.5px] text-[#4B5563] leading-relaxed">
                    Connect your Google account to add your scheduled meal alarms directly to your
                    primary Google Calendar (with 10-minute popup reminders) and view upcoming meal
                    events.
                  </p>
                  <button
                    type="button"
                    disabled={gcalConnecting}
                    onClick={() => void handleConnectGoogleCalendar()}
                    className="w-full h-11 rounded-full bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] text-[#111827] font-semibold text-[13.5px] inline-flex items-center justify-center gap-2.5 shadow-2xs disabled:opacity-60"
                  >
                    <svg viewBox="0 0 48 48" className="w-4 h-4 shrink-0" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                    <span>{gcalConnecting ? 'Connecting...' : 'Sign in with Google'}</span>
                  </button>
                </div>
              ) : gcalConfirmOpen ? (
                <div className="space-y-3.5">
                  <div className="rounded-2xl bg-[#FFFBEB] border border-[#F59E0B]/50 p-3.5 space-y-2 text-[12.5px] text-[#78350F]">
                    <p className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                      <span>
                        Create {slotsToSyncToGcal.length} event
                        {slotsToSyncToGcal.length === 1 ? '' : 's'} in Google Calendar?
                      </span>
                    </p>
                    <p className="text-[12px]">
                      Date: <strong>{selectedDateKey}</strong> ({DAY_FULL_LABELS[selectedDayKey]})
                    </p>
                    <ul className="space-y-1 text-[11.5px] max-h-[140px] overflow-y-auto">
                      {slotsToSyncToGcal.map((s) => (
                        <li key={s.slotId} className="truncate">
                          • {formatTime12h(s.time24)} — {s.slotLabel}: {s.dishName}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={gcalSyncing}
                      onClick={() => setGcalConfirmOpen(false)}
                      className="h-11 rounded-full bg-[#F3F4F6] text-[#111827] font-semibold text-[13.5px]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={gcalSyncing}
                      onClick={() => void handleConfirmSyncGoogleCalendar()}
                      className="h-11 rounded-full bg-[#111827] text-white font-semibold text-[13.5px] disabled:opacity-60"
                    >
                      {gcalSyncing ? 'Syncing...' : 'Confirm & Sync'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 space-y-2">
                    <p className="text-[12.5px] font-bold text-[#111827]">
                      Selected Schedule: {DAY_FULL_LABELS[selectedDayKey]} ({selectedDateKey})
                    </p>
                    <p className="text-[12px] text-[#4B5563]">
                      Ready to add <strong>{slotsToSyncToGcal.length}</strong> meal reminder
                      {slotsToSyncToGcal.length === 1 ? '' : 's'} with 10-min &amp; exact-time
                      alerts.
                    </p>
                    <button
                      type="button"
                      onClick={() => setGcalConfirmOpen(true)}
                      className="w-full h-11 rounded-full bg-[#111827] text-white font-semibold text-[13.5px] inline-flex items-center justify-center gap-2 hover:bg-[#1F2937]"
                    >
                      <CalendarPlus className="w-4 h-4 text-[#34D399]" />
                      <span>Review &amp; Sync {slotsToSyncToGcal.length} Meals</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[12.5px] font-bold text-[#111827]">
                        Upcoming Google Calendar Events
                      </h3>
                      <button
                        type="button"
                        onClick={() => void loadUpcomingCalendarEvents()}
                        className="text-[11.5px] font-semibold text-[#2563EB] hover:underline"
                      >
                        Refresh
                      </button>
                    </div>
                    {gcalLoadingEvents ? (
                      <div className="py-3 flex items-center gap-2 text-[12px] text-[#4B5563]">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
                        <span>Loading upcoming events...</span>
                      </div>
                    ) : gcalEvents.length > 0 ? (
                      <div className="divide-y divide-[#F3F4F6] rounded-2xl border border-[#E5E7EB] px-3">
                        {gcalEvents.map((ev) => (
                          <div key={ev.id} className="py-2 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-semibold text-[#111827] truncate">
                                {ev.summary}
                              </p>
                              <p className="text-[11px] font-mono text-[#6B7280]">
                                {ev.startLabel}
                              </p>
                            </div>
                            {ev.htmlLink && (
                              <a
                                href={ev.htmlLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open ${ev.summary} in Google Calendar`}
                                className="text-[#2563EB] shrink-0"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[12px] text-[#6B7280]">
                        No upcoming events found on your primary Google Calendar.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {gcalNotice && (
                <p
                  className={`rounded-xl p-2.5 text-[12px] font-medium ${
                    gcalNotice.type === 'ok'
                      ? 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]'
                      : 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]'
                  }`}
                >
                  {gcalNotice.text}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
