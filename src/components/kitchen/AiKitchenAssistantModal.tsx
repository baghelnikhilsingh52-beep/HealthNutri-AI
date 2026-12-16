import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Apple,
  ArrowLeft,
  ArrowLeftRight,
  CalendarPlus,
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Egg,
  ExternalLink,
  Flame,
  Globe,
  IndianRupee,
  Leaf,
  Loader2,
  MapPin,
  Nut,
  Play,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Soup,
  Sparkles,
  Sprout,
  Sun,
  Utensils,
  Wheat,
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
import {
  generateLiveKitchenRecipes,
  getSavedPantryForUser,
  lookupLiveKitchenSubstitutes,
  savePantryForUser,
} from '../../services/kitchenAssistantService';
import { loadLocalFoodRiskProfile } from '../../services/foodRiskProfileService';
import type {
  AiCoachGroundingSource,
  BuyListItem,
  DayOfWeekKey,
  FoodEncyclopediaItem,
  IndianCityOption,
  MealSlotId,
  UserAccount,
  WeeklyMealPlanState,
} from '../../types/nutriscan';
import type { CityGroceryPriceOverride } from '../../utils/affordableProteinEngine';
import { QUICK_CITY_CHIPS } from '../../utils/cityGroceryBudgetEngine';
import {
  getFitnessActivityById,
  type FitnessActivityId,
} from '../../utils/fitnessNutritionEngine';
import { ALL_INDIA_CITIES } from '../../utils/foodEncyclopediaEngine';
import {
  evaluateKitchenTextAgainstRiskProfile,
  formatRiskProfilePromptContext,
  type UserFoodRiskProfile,
} from '../../utils/foodRiskAnalyzerEngine';
import {
  DEFAULT_PANTRY_SELECTION_IDS,
  HEALTHY_KITCHEN_SWAPS_CATALOG,
  KITCHEN_MEAL_FILTERS,
  PANTRY_GROUPS,
  type KitchenMealFilterId,
  type KitchenRecipeItem,
  type KitchenSubstituteAlternative,
  type KitchenSubstituteGuide,
  type PantryIngredientOption,
  applyKitchenRecipeToWeeklyPlan,
  findLocalKitchenSwap,
  getVisiblePantryIngredients,
  matchPantryRecipes,
  resolveIngredientToBuyListEntry,
} from '../../utils/kitchenAssistantEngine';
import {
  DAY_FULL_LABELS,
  DAY_SHORT_LABELS,
  MEAL_SLOT_DEFINITIONS,
  ORDERED_DAY_KEYS,
  getDayOfWeekKeyFromDateKey,
} from '../../utils/mealPlannerEngine';
import { SmartBuyListModal } from '../encyclopedia/SmartBuyListModal';
import { FoodComparisonPanel } from './FoodComparisonPanel';
import { SeasonalFoodsPanel } from './SeasonalFoodsPanel';
import { SmartGroceryPlannerPanel } from './SmartGroceryPlannerPanel';
import { useUsageQuota } from '../../contexts/UsageQuotaContext';

interface AiKitchenAssistantModalProps {
  account: UserAccount;
  activeActivityId: FitnessActivityId;
  selectedDateKey: string;
  weeklyPlan: WeeklyMealPlanState;
  riskProfile?: UserFoodRiskProfile;
  onWeeklyPlanChange: (nextPlan: WeeklyMealPlanState) => void;
  onClose: () => void;
}

function PantryChipIcon({ iconKey, active }: { iconKey: PantryIngredientOption['iconKey']; active: boolean }) {
  const color = active ? 'text-[#34D399]' : 'text-[#059669]';
  switch (iconKey) {
    case 'wheat':
    case 'rice':
    case 'poha':
    case 'oats':
    case 'besan':
    case 'millets':
      return <Wheat className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FDE68A]' : 'text-[#B45309]'}`} />;
    case 'dal':
    case 'soya':
      return <Soup className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FCA5A5]' : 'text-[#B91C1C]'}`} />;
    case 'paneer':
    case 'milk':
    case 'curd':
      return <Droplets className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#93C5FD]' : 'text-[#1D4ED8]'}`} />;
    case 'sprouts':
      return <Sprout className={`w-3.5 h-3.5 shrink-0 ${color}`} />;
    case 'eggs':
      return <Egg className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FDE68A]' : 'text-[#B45309]'}`} />;
    case 'greens':
    case 'gourd':
    case 'tomato_onion':
    case 'root':
    case 'potato':
      return <Leaf className={`w-3.5 h-3.5 shrink-0 ${color}`} />;
    case 'banana':
    case 'fruit':
      return <Apple className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FCA5A5]' : 'text-[#DC2626]'}`} />;
    case 'dry_fruits':
      return <Nut className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FDE68A]' : 'text-[#92400E]'}`} />;
    case 'dry_veg':
      return <Sprout className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FDE68A]' : 'text-[#B45309]'}`} />;
    case 'spice':
      return <Flame className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FCA5A5]' : 'text-[#DC2626]'}`} />;
    default:
      return <Utensils className={`w-3.5 h-3.5 shrink-0 ${color}`} />;
  }
}

const GOAL_LABELS: Record<string, string> = {
  lose_weight: 'Healthy Weight Loss',
  gain_muscle: 'Lean Muscle & Strength',
  maintain: 'Balanced Daily Energy',
  eat_healthier: 'Clean Indian Home Nutrition',
};

const DIET_LABELS: Record<string, string> = {
  vegetarian: 'Vegetarian',
  eggetarian: 'Eggetarian',
  non_vegetarian: 'Non-Veg',
  vegan: 'Vegan',
};

export function AiKitchenAssistantModal({
  account,
  activeActivityId,
  selectedDateKey,
  weeklyPlan,
  riskProfile,
  onWeeklyPlanChange,
  onClose,
}: AiKitchenAssistantModalProps) {
  const { getQuota, tryConsumeCounter } = useUsageQuota();
  const kitchenQuota = getQuota('aiKitchenUsed');
  const activeRiskProfile = useMemo(
    () => riskProfile ?? loadLocalFoodRiskProfile(account),
    [riskProfile, account],
  );
  const riskContext = useMemo(
    () => formatRiskProfilePromptContext(activeRiskProfile),
    [activeRiskProfile],
  );
  const [activeTab, setActiveTab] = useState<
    'pantry' | 'swaps' | 'planner' | 'seasonal' | 'compare'
  >('pantry');

  const [selectedCity, setSelectedCity] = useState<IndianCityOption>(() =>
    getSelectedCityForUser(account.id),
  );
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [communityPrices, setCommunityPrices] = useState<Record<string, CityGroceryPriceOverride>>(
    () => getLocalCityGroceryPrices(getSelectedCityForUser(account.id)),
  );

  useEffect(() => {
    let active = true;
    setCommunityPrices(getLocalCityGroceryPrices(selectedCity));
    void hydrateCityGroceryPrices(selectedCity)
      .then((merged) => {
        if (active) setCommunityPrices(merged);
      })
      .catch(() => {
        // Keep local cache silently if Firestore is unreachable
      });
    return () => {
      active = false;
    };
  }, [selectedCity]);

  const handleSelectCity = (city: IndianCityOption) => {
    setSelectedCity(city);
    saveSelectedCityForUser(account.id, city);
    setCityPickerOpen(false);
    setCitySearch('');
    showToast(`Synced city prices & shops to ${city.city}, ${city.state}`);
  };

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return ALL_INDIA_CITIES.slice(0, 32);
    return ALL_INDIA_CITIES.filter(
      (c) =>
        c.city.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q),
    ).slice(0, 32);
  }, [citySearch]);

  const activeActivity = useMemo(
    () => getFitnessActivityById(activeActivityId),
    [activeActivityId],
  );
  const visiblePantryItems = useMemo(
    () => getVisiblePantryIngredients(account.onboarding.dietPreference),
    [account.onboarding.dietPreference],
  );

  // Pantry selection persisted per user
  const initialPantry = useMemo(() => getSavedPantryForUser(account.id), [account.id]);
  const [selectedPantryIds, setSelectedPantryIds] = useState<string[]>(initialPantry.selectedIds);
  const [extraItemsText, setExtraItemsText] = useState<string>(initialPantry.extraItemsText);
  const [mealFilter, setMealFilter] = useState<KitchenMealFilterId>('all');

  // Buy List live sync
  const [buyList, setBuyList] = useState<BuyListItem[]>(() => getBuyListForUser(account.id));
  const [buyDrawerOpen, setBuyDrawerOpen] = useState(false);

  // Live Gemini Recipes state
  const [liveRecipes, setLiveRecipes] = useState<KitchenRecipeItem[] | null>(null);
  const [recipesLoading, setRecipesLoading] = useState(false);
  const [recipesError, setRecipesError] = useState<string | null>(null);
  const [recipesNotice, setRecipesNotice] = useState<string | null>(null);
  const [recipesGrounded, setRecipesGrounded] = useState(false);
  const [recipesSources, setRecipesSources] = useState<AiCoachGroundingSource[]>([]);

  // Recipe card interactive states
  const [expandedRecipeIds, setExpandedRecipeIds] = useState<Record<string, boolean>>({});
  const [addedMissingRecipeIds, setAddedMissingRecipeIds] = useState<Record<string, boolean>>({});
  const [plannerPickerRecipeId, setPlannerPickerRecipeId] = useState<string | null>(null);
  const [plannerDayKey, setPlannerDayKey] = useState<DayOfWeekKey>(() =>
    getDayOfWeekKeyFromDateKey(selectedDateKey),
  );
  const [plannerSlotId, setPlannerSlotId] = useState<MealSlotId>('lunch');
  const [savedPlannerLabels, setSavedPlannerLabels] = useState<Record<string, string>>({});

  // Healthy Kitchen Swaps tab state
  const [selectedSwapId, setSelectedSwapId] = useState<string>(HEALTHY_KITCHEN_SWAPS_CATALOG[0].id);
  const [swapQuery, setSwapQuery] = useState('');
  const [liveSwapGuide, setLiveSwapGuide] = useState<KitchenSubstituteGuide | null>(null);
  const [swapLoading, setSwapLoading] = useState(false);
  const [swapError, setSwapError] = useState<string | null>(null);
  const [swapGrounded, setSwapGrounded] = useState(false);
  const [swapSources, setSwapSources] = useState<AiCoachGroundingSource[]>([]);
  const [addedSubstituteKeys, setAddedSubstituteKeys] = useState<Record<string, boolean>>({});

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const totalBuyCount = useMemo(
    () => buyList.reduce((acc, item) => acc + item.quantity, 0),
    [buyList],
  );

  const computeSmartFallbackRecipes = () => {
    const matched = matchPantryRecipes({
      selectedPantryIds,
      extraItemsText,
      mealFilter,
      dietPreference: account.onboarding.dietPreference,
      limit: 6,
    });
    if (riskContext.totalGuards === 0) return matched.slice(0, 6);
    const scored = matched.map((recipe) => {
      const alerts = evaluateKitchenTextAgainstRiskProfile(
        [
          recipe.titleEnglish,
          recipe.titleHindi,
          ...recipe.usedIngredients,
          ...recipe.missingIngredients,
        ],
        activeRiskProfile,
      );
      return { recipe, alertCount: alerts.length };
    });
    scored.sort((a, b) => a.alertCount - b.alertCount);
    return scored.slice(0, 6).map((s) => s.recipe);
  };

  const baselineRecipes = useMemo(
    () => computeSmartFallbackRecipes(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      selectedPantryIds,
      extraItemsText,
      mealFilter,
      account.onboarding.dietPreference,
      riskContext.totalGuards,
      activeRiskProfile,
    ],
  );

  const displayedRecipes = liveRecipes ?? baselineRecipes;

  const activeSwapGuide = useMemo(() => {
    if (liveSwapGuide) return liveSwapGuide;
    return (
      HEALTHY_KITCHEN_SWAPS_CATALOG.find((g) => g.id === selectedSwapId) ??
      HEALTHY_KITCHEN_SWAPS_CATALOG[0]
    );
  }, [liveSwapGuide, selectedSwapId]);

  const togglePantryItem = (id: string) => {
    setSelectedPantryIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      savePantryForUser(account.id, { selectedIds: next, extraItemsText });
      return next;
    });
    if (liveRecipes) setLiveRecipes(null);
  };

  const handleExtraTextChange = (nextText: string) => {
    setExtraItemsText(nextText);
    savePantryForUser(account.id, { selectedIds: selectedPantryIds, extraItemsText: nextText });
  };

  const handleGenerateLiveRecipes = () => {
    const selectedLabels = visiblePantryItems
      .filter((item) => selectedPantryIds.includes(item.id))
      .map((item) => item.label);

    if (selectedLabels.length === 0 && extraItemsText.trim().length < 2) {
      setRecipesError('Please select at least one ingredient in your kitchen or type an extra item.');
      return;
    }

    tryConsumeCounter('aiKitchenUsed', 'AI Kitchen Assistant', () => {
      void (async () => {
        setRecipesLoading(true);
        setRecipesError(null);
        setRecipesNotice(null);
        setRecipesSources([]);
        setRecipesGrounded(false);

        try {
          const result = await generateLiveKitchenRecipes({
            userId: account.id,
            pantryItems: selectedLabels,
            extraItemsText: extraItemsText.trim(),
            mealFilter,
            dietPreference: account.onboarding.dietPreference,
            activityMode: activeActivity.name,
            healthGoal: GOAL_LABELS[account.onboarding.mainGoal] ?? 'Balanced Daily Nutrition',
            cityLabel: selectedCity.label,
            allergies: riskContext.allergyLabels,
            customAllergies: riskContext.customAllergies,
            dietaryCautions: riskContext.cautionLabels,
          });

          setLiveRecipes(result.recipes);
          setRecipesGrounded(result.grounded);
          setRecipesSources(result.sources);
          if (result.recipes[0]) {
            setExpandedRecipeIds({ [result.recipes[0].id]: true });
          }
          showToast(`Created ${result.recipes.length} personalized Indian meal combinations`);
        } catch {
          const smartLocal = computeSmartFallbackRecipes();
          setLiveRecipes(smartLocal);
          setRecipesGrounded(false);
          setRecipesSources([]);
          setRecipesNotice(
            `Showing ${smartLocal.length} matched step-by-step Indian recipes from our 30+ Smart Recipe Engine.`,
          );
          if (smartLocal[0]) {
            setExpandedRecipeIds({ [smartLocal[0].id]: true });
          }
          showToast(`Created ${smartLocal.length} Indian meal combinations for your kitchen`);
        } finally {
          setRecipesLoading(false);
        }
      })();
    });
  };

  const handleAddMissingToBuyList = (recipe: KitchenRecipeItem) => {
    if (recipe.missingIngredients.length === 0) return;
    const entries = recipe.missingIngredients.map((missing) =>
      resolveIngredientToBuyListEntry(missing, FOOD_ENCYCLOPEDIA_ITEMS),
    );
    const updated = addMultipleFoodsToBuyList(account.id, entries);
    setBuyList(updated);
    setAddedMissingRecipeIds((prev) => ({ ...prev, [recipe.id]: true }));
    showToast(
      `Added ${entries.length} missing ${entries.length === 1 ? 'item' : 'items'} to Buy List`,
    );
  };

  const handleOpenPlannerPicker = (recipe: KitchenRecipeItem) => {
    if (plannerPickerRecipeId === recipe.id) {
      setPlannerPickerRecipeId(null);
      return;
    }
    setPlannerPickerRecipeId(recipe.id);
    setPlannerDayKey(getDayOfWeekKeyFromDateKey(selectedDateKey));
    setPlannerSlotId(recipe.suggestedSlotId || 'lunch');
  };

  const handleConfirmSaveToPlanner = (recipe: KitchenRecipeItem) => {
    const nextPlan = applyKitchenRecipeToWeeklyPlan(
      weeklyPlan,
      recipe,
      plannerDayKey,
      plannerSlotId,
    );
    onWeeklyPlanChange(nextPlan);
    const slotLabel =
      MEAL_SLOT_DEFINITIONS.find((s) => s.slotId === plannerSlotId)?.slotLabel ?? 'Meal';
    const summaryLabel = `${DAY_SHORT_LABELS[plannerDayKey]} · ${slotLabel}`;
    setSavedPlannerLabels((prev) => ({ ...prev, [recipe.id]: summaryLabel }));
    setPlannerPickerRecipeId(null);
    showToast(`Saved to 7-Day Planner (${DAY_FULL_LABELS[plannerDayKey]} · ${slotLabel})`);
  };

  const handleSelectQuickSwap = (guideId: string) => {
    setSelectedSwapId(guideId);
    setLiveSwapGuide(null);
    setSwapError(null);
    setSwapGrounded(false);
    setSwapSources([]);
  };

  const handleFindSwapSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = swapQuery.trim();
    if (cleaned.length < 2) return;

    const localMatch = findLocalKitchenSwap(cleaned);
    if (localMatch && !liveSwapGuide) {
      setSelectedSwapId(localMatch.id);
      setLiveSwapGuide(null);
      setSwapError(null);
    }

    setSwapLoading(true);
    setSwapError(null);
    setSwapSources([]);
    setSwapGrounded(false);

    try {
      const result = await lookupLiveKitchenSubstitutes({
        userId: account.id,
        ingredient: cleaned,
        dietPreference: account.onboarding.dietPreference,
        healthGoal: GOAL_LABELS[account.onboarding.mainGoal] ?? 'Balanced Daily Nutrition',
        allergies: riskContext.allergyLabels,
        customAllergies: riskContext.customAllergies,
        dietaryCautions: riskContext.cautionLabels,
      });
      setLiveSwapGuide(result.guide);
      setSwapGrounded(result.grounded);
      setSwapSources(result.sources);
      showToast(`Found Google-grounded Indian swaps for ${result.guide.originalIngredient}`);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to reach live Healthy Kitchen Swaps lookup right now.';
      setSwapError(message);
    } finally {
      setSwapLoading(false);
    }
  };

  const handleBuySubstitute = (alt: KitchenSubstituteAlternative) => {
    const resolved = resolveIngredientToBuyListEntry(
      alt.buyQuery || alt.name,
      FOOD_ENCYCLOPEDIA_ITEMS,
    );
    const updated = addFoodToBuyList(account.id, resolved.food);
    setBuyList(updated);
    const key = `${activeSwapGuide.id}_${alt.name}`;
    setAddedSubstituteKeys((prev) => ({ ...prev, [key]: true }));
    showToast(`Added ${resolved.food.foodName} to Buy List`);
  };

  const pantryGroupCount = (groupId: PantryIngredientOption['group']) =>
    visiblePantryItems.filter(
      (item) => item.group === groupId && selectedPantryIds.includes(item.id),
    ).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#ECEEF2]/95 flex justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-kitchen-title"
      data-testid="ai-kitchen-modal"
    >
      <div className="w-full max-w-[430px] h-full bg-[#F8F9FA] flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-[#E5E7EB]">
        {/* STICKY WHITE HEADER */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 pt-4 pb-3 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI Kitchen Assistant"
                className="w-9 h-9 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1
                  id="ai-kitchen-title"
                  className="font-display font-extrabold text-[17.5px] text-[#111827] leading-tight truncate"
                >
                  AI Kitchen &amp; Grocery
                </h1>
                <p className="text-[11px] font-medium text-[#6B7280] truncate">
                  {DIET_LABELS[account.onboarding.dietPreference] ?? 'Vegetarian'} · Mode:{' '}
                  {activeActivity.shortName} · {selectedCity.city}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                data-testid="kitchen-quota-pill"
                className="px-2 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-semibold text-[#374151] tabular-nums whitespace-nowrap"
              >
                {kitchenQuota.badgeText}
              </span>
              <button
                type="button"
                data-testid="kitchen-buy-list-btn"
                onClick={() => setBuyDrawerOpen(true)}
                className="h-9 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Buy List ({totalBuyCount})</span>
              </button>
            </div>
          </div>

          {/* 5-SECTION CLEAN 2-ROW TAB NAVIGATION */}
          <div
            role="tablist"
            aria-label="AI Kitchen & Smart Grocery sections"
            className="space-y-1.5"
          >
            <div className="grid grid-cols-2 gap-1.5 bg-[#F8F9FA] p-1 rounded-[14px] border border-[#E5E7EB]">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'pantry'}
                data-testid="kitchen-tab-pantry"
                onClick={() => setActiveTab('pantry')}
                className={`h-8 px-2 rounded-[10px] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap truncate ${
                  activeTab === 'pantry'
                    ? 'bg-[#111827] text-white'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                <ChefHat className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span className="truncate">What&rsquo;s in My Kitchen?</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'swaps'}
                data-testid="kitchen-tab-swaps"
                onClick={() => setActiveTab('swaps')}
                className={`h-8 px-2 rounded-[10px] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap truncate ${
                  activeTab === 'swaps'
                    ? 'bg-[#111827] text-white'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span className="truncate">Healthy Swaps</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 bg-[#F8F9FA] p-1 rounded-[14px] border border-[#E5E7EB]">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'planner'}
                data-testid="kitchen-tab-planner"
                onClick={() => setActiveTab('planner')}
                className={`h-8 px-1.5 rounded-[10px] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap truncate ${
                  activeTab === 'planner'
                    ? 'bg-[#111827] text-white'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                <IndianRupee className="w-3 h-3 text-[#10B981] shrink-0" />
                <span className="truncate">Grocery Plan</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'seasonal'}
                data-testid="kitchen-tab-seasonal"
                onClick={() => setActiveTab('seasonal')}
                className={`h-8 px-1.5 rounded-[10px] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap truncate ${
                  activeTab === 'seasonal'
                    ? 'bg-[#111827] text-white'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                <Sun className="w-3 h-3 text-[#10B981] shrink-0" />
                <span className="truncate">Seasonal</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'compare'}
                data-testid="kitchen-tab-compare"
                onClick={() => setActiveTab('compare')}
                className={`h-8 px-1.5 rounded-[10px] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap truncate ${
                  activeTab === 'compare'
                    ? 'bg-[#111827] text-white'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                <Scale className="w-3 h-3 text-[#10B981] shrink-0" />
                <span className="truncate">Compare</span>
              </button>
            </div>
          </div>
        </header>

        {/* MAIN SCROLLABLE CONTENT */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
          {/* Active Allergy & Dietary Guard Banner (Auto-Synced with Module 9) */}
          {riskContext.totalGuards > 0 && (
            <div
              data-testid="kitchen-risk-guards-banner"
              className="rounded-[18px] bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 flex items-start gap-2.5"
            >
              <ShieldAlert className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-bold text-[#92400E] leading-snug">
                  Allergy &amp; Caution Guard Synced ({riskContext.totalGuards} active)
                </p>
                <p className="text-[11px] text-[#78350F] leading-snug mt-0.5">
                  AI recipes &amp; swaps automatically respect: {riskContext.summaryLine}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'pantry' ? (
            <>
              {/* 1. INTERACTIVE PANTRY SELECTOR CARD */}
              <section
                aria-label="What is in my kitchen pantry selector"
                className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-[15px] text-[#111827]">
                      Select Ingredients at Home
                    </h2>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Tap everything currently in your kitchen ({selectedPantryIds.length} selected)
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPantryIds([...DEFAULT_PANTRY_SELECTION_IDS]);
                        savePantryForUser(account.id, {
                          selectedIds: [...DEFAULT_PANTRY_SELECTION_IDS],
                          extraItemsText,
                        });
                        setLiveRecipes(null);
                      }}
                      className="text-[11px] font-semibold text-[#6B7280] hover:text-[#111827]"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {/* 9 Grouped Ingredient Chip Grids */}
                <div className="space-y-3">
                  {PANTRY_GROUPS.map((group) => {
                    const items = visiblePantryItems.filter((item) => item.group === group.id);
                    const count = pantryGroupCount(group.id);
                    return (
                      <div key={group.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11.5px] font-bold text-[#111827]">
                            {group.title}
                          </span>
                          {count > 0 && (
                            <span className="text-[10.5px] font-semibold text-[#059669]">
                              {count} selected
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {items.map((item) => {
                            const active = selectedPantryIds.includes(item.id);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                aria-pressed={active}
                                data-testid={`pantry-chip-${item.id}`}
                                onClick={() => togglePantryItem(item.id)}
                                className={`h-8 px-3 rounded-full text-[11.5px] font-semibold border inline-flex items-center gap-1.5 transition-all ${
                                  active
                                    ? 'bg-[#111827] text-white border-[#111827]'
                                    : 'bg-[#F8F9FA] text-[#111827] border-[#E5E7EB] hover:border-[#9CA3AF]'
                                }`}
                              >
                                <PantryChipIcon iconKey={item.iconKey} active={active} />
                                <span>{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Free-text Hinglish Input */}
                <div className="space-y-1.5 pt-1">
                  <label
                    htmlFor="kitchen-extra-items-input"
                    className="block text-[11.5px] font-bold text-[#111827]"
                  >
                    Extra Items / Leftovers at Home (English or Hinglish)
                  </label>
                  <input
                    id="kitchen-extra-items-input"
                    data-testid="kitchen-extra-items-input"
                    type="text"
                    value={extraItemsText}
                    onChange={(e) => handleExtraTextChange(e.target.value)}
                    placeholder="Add extra items at home, e.g., methi, bacha hua chawal, dahi..."
                    className="w-full h-10 px-3.5 rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827] focus:bg-white transition-colors"
                  />
                </div>

                {/* Meal-Type Filter Pills */}
                <div className="space-y-1.5">
                  <span className="block text-[11.5px] font-bold text-[#111827]">
                    Meal Goal / Timing Filter
                  </span>
                  <div
                    className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                    role="group"
                    aria-label="Meal type filter"
                    data-testid="kitchen-meal-filters"
                  >
                    {KITCHEN_MEAL_FILTERS.map((opt) => {
                      const active = mealFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          data-testid={`kitchen-meal-filter-${opt.id}`}
                          onClick={() => {
                            setMealFilter(opt.id);
                            if (liveRecipes) setLiveRecipes(null);
                          }}
                          className={`h-8 px-3 rounded-full text-[11.5px] font-semibold shrink-0 border transition-all ${
                            active
                              ? 'bg-[#111827] text-white border-[#111827]'
                              : 'bg-white text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary CTA: Create Meal Combinations & Recipes */}
                <button
                  type="button"
                  disabled={recipesLoading}
                  data-testid="kitchen-generate-recipes-btn"
                  onClick={() => void handleGenerateLiveRecipes()}
                  className="w-full h-11 px-4 rounded-full bg-[#111827] hover:bg-[#1F2937] disabled:opacity-60 text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {recipesLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#34D399]" />
                      <span>Creating Indian Recipes with Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-[#34D399]" />
                      <span>Create Meal Combinations &amp; Recipes</span>
                    </>
                  )}
                </button>
              </section>

              {/* LIVE AI LOADING CARD */}
              {recipesLoading && (
                <section
                  role="status"
                  aria-live="polite"
                  data-testid="kitchen-recipes-loading"
                  className="bg-white rounded-[22px] border border-[#10B981]/50 p-4 space-y-2.5"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center shrink-0">
                      <Loader2 className="w-4 h-4 animate-spin" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-bold text-[13.5px] text-[#111827]">
                        Crafting 4 Indian Meal Combos for your kitchen...
                      </p>
                      <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                        Calibrating ICMR-NIN macros, step-by-step Kaise Banayein recipes &amp;{' '}
                        {activeActivity.shortName} nutrition via Google Search grounding.
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* HONEST LIVE AI ERROR NOTICE (WITH RETRY) */}
              {recipesError && !recipesLoading && (
                <section
                  role="alert"
                  data-testid="kitchen-recipes-error"
                  className="bg-white rounded-[22px] border border-[#FECACA] p-3.5 space-y-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-bold text-[#991B1B]">{recipesError}</p>
                      <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                        You can retry live AI generation or cook from the ICMR-NIN matched pantry
                        combos below.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleGenerateLiveRecipes()}
                    className="h-8 px-3.5 rounded-full bg-[#111827] text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Live AI Recipes</span>
                  </button>
                </section>
              )}

              {/* SEAMLESS OFFLINE / SMART ENGINE INFO NOTICE */}
              {recipesNotice && !recipesLoading && (
                <div
                  role="status"
                  data-testid="kitchen-recipes-notice"
                  className="bg-white rounded-[18px] border border-[#E5E7EB] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <p className="text-[11.5px] font-medium text-[#374151]">{recipesNotice}</p>
                  <button
                    type="button"
                    onClick={() => void handleGenerateLiveRecipes()}
                    className="h-7 px-2.5 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111827] text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Refresh</span>
                  </button>
                </div>
              )}

              {/* 2. GENERATED / MATCHED 4-6 INDIAN MEAL COMBINATION CARDS */}
              <section aria-label="Recommended Indian meal combinations" className="space-y-3 pb-6">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <h2 className="font-display font-bold text-[15px] text-[#111827]">
                    {displayedRecipes.length} Indian Meal Combinations
                  </h2>
                  <span
                    data-testid="kitchen-recipes-source-badge"
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 ${
                      liveRecipes && recipesGrounded
                        ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                        : 'bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB]'
                    }`}
                  >
                    {liveRecipes && liveRecipes.some((r) => r.isLiveAi) ? (
                      <>
                        <Globe className="w-3 h-3" />
                        <span>
                          {recipesGrounded
                            ? 'Source: Live Google Search + Gemini'
                            : 'Source: ICMR-NIN Base + Gemini'}
                        </span>
                      </>
                    ) : (
                      <span>Source: Smart Recipe Engine (ICMR-NIN)</span>
                    )}
                  </span>
                </div>

                <div className="space-y-3" data-testid="kitchen-recipe-list">
                  {displayedRecipes.map((recipe, idx) => {
                    const isExpanded =
                      expandedRecipeIds[recipe.id] !== undefined
                        ? expandedRecipeIds[recipe.id]
                        : idx === 0;
                    const missingAdded = Boolean(addedMissingRecipeIds[recipe.id]);
                    const savedSlotSummary = savedPlannerLabels[recipe.id];
                    const isPickerOpen = plannerPickerRecipeId === recipe.id;
                    const recipeRiskAlerts =
                      riskContext.totalGuards > 0
                        ? evaluateKitchenTextAgainstRiskProfile(
                            [
                              recipe.titleEnglish,
                              recipe.titleHindi,
                              ...recipe.usedIngredients,
                              ...recipe.missingIngredients,
                            ],
                            activeRiskProfile,
                          )
                        : [];
                    const hasAllergyAlert = recipeRiskAlerts.some(
                      (a) => a.type === 'allergy' || a.type === 'custom_allergy',
                    );

                    return (
                      <article
                        key={recipe.id}
                        data-testid={`kitchen-recipe-card-${idx}`}
                        className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
                      >
                        {/* Dish Photo + Title + Badges */}
                        <div className="flex items-start gap-3">
                          <img
                            src={recipe.photoUrl}
                            alt={recipe.titleEnglish}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="w-16 h-16 rounded-[14px] object-cover border border-[#E5E7EB] shrink-0 bg-[#F3F4F6]"
                          />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[10.5px] font-bold">
                                {recipe.cookingStyle}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#374151] text-[10.5px] font-semibold inline-flex items-center gap-1">
                                <Clock className="w-3 h-3 text-[#6B7280]" />
                                <span>{recipe.prepCookTime}</span>
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[10.5px] font-semibold">
                                {recipe.bestTimeToEat}
                              </span>
                              {riskContext.totalGuards > 0 && (
                                <span
                                  data-testid={`kitchen-recipe-risk-badge-${idx}`}
                                  className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 border ${
                                    recipeRiskAlerts.length === 0
                                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                                      : hasAllergyAlert
                                        ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                                        : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                                  }`}
                                >
                                  {recipeRiskAlerts.length === 0 ? (
                                    <>
                                      <ShieldCheck className="w-3 h-3 shrink-0" />
                                      <span>Profile Safe</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShieldAlert className="w-3 h-3 shrink-0" />
                                      <span>
                                        Caution: {recipeRiskAlerts[0].label}
                                      </span>
                                    </>
                                  )}
                                </span>
                              )}
                            </div>

                            <h3 className="font-display font-bold text-[15px] text-[#111827] leading-snug">
                              {recipe.titleEnglish}
                            </h3>
                            <p className="text-[12px] font-medium text-[#6B7280]">
                              {recipe.titleHindi}
                            </p>
                          </div>
                        </div>

                        {/* Full Nutrition Pills (kcal, P, C, F, Fiber, Sugar) */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F3F4F6] text-[#111827] font-mono text-[11px] font-bold tabular-nums inline-flex items-center gap-1">
                            <Flame className="w-3 h-3 text-[#111827]" />
                            {recipe.calories} kcal
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C] font-mono text-[11px] font-bold tabular-nums">
                            {recipe.protein}g P
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] font-mono text-[11px] font-bold tabular-nums">
                            {recipe.carbs}g C
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-mono text-[11px] font-bold tabular-nums">
                            {recipe.fat}g F
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] font-mono text-[11px] font-bold tabular-nums">
                            {recipe.fiber}g Fiber
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#4B5563] font-mono text-[11px] font-semibold tabular-nums">
                            {recipe.sugar}g Sugar
                          </span>
                        </div>

                        {/* Body Systems Supported */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10.5px] font-bold text-[#6B7280]">Supports:</span>
                          {recipe.bodySystems.map((sys) => (
                            <span
                              key={sys}
                              className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[10.5px] font-bold"
                            >
                              {sys}
                            </span>
                          ))}
                        </div>

                        {/* Ingredients Used (Green) vs Missing (Amber + 1-Tap Buy List Button) */}
                        <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] p-3 space-y-2">
                          <div className="space-y-1">
                            <p className="text-[11px] font-bold text-[#065F46]">
                              In Your Kitchen ({recipe.usedIngredients.length})
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {recipe.usedIngredients.map((ing) => (
                                <span
                                  key={ing}
                                  className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[10.5px] font-semibold"
                                >
                                  ✓ {ing}
                                </span>
                              ))}
                            </div>
                          </div>

                          {recipe.missingIngredients.length > 0 && (
                            <div className="pt-1.5 border-t border-[#E5E7EB] space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[11px] font-bold text-[#92400E]">
                                  Missing ({recipe.missingIngredients.length})
                                </p>
                                <button
                                  type="button"
                                  data-testid={`kitchen-add-missing-btn-${idx}`}
                                  onClick={() => handleAddMissingToBuyList(recipe)}
                                  className={`h-7 px-2.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors ${
                                    missingAdded
                                      ? 'bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/40'
                                      : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                                  }`}
                                >
                                  {missingAdded ? (
                                    <>
                                      <Check className="w-3 h-3" />
                                      <span>Added to Buy List</span>
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="w-3 h-3" />
                                      <span>Add Missing to Buy List</span>
                                    </>
                                  )}
                                </button>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {recipe.missingIngredients.map((missing) => (
                                  <span
                                    key={missing}
                                    className="px-2 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[10.5px] font-semibold"
                                  >
                                    {missing}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Expandable Step-by-Step "Kaise Banayein" Recipe */}
                        <div className="border-t border-[#E5E7EB]/80 pt-2.5 space-y-2">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            data-testid={`kitchen-toggle-steps-${idx}`}
                            onClick={() =>
                              setExpandedRecipeIds((prev) => ({
                                ...prev,
                                [recipe.id]: !isExpanded,
                              }))
                            }
                            className="w-full flex items-center justify-between text-left text-[12px] font-bold text-[#111827]"
                          >
                            <span>Kaise Banayein ({recipe.steps.length} Easy Steps)</span>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-[#6B7280]" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#6B7280]" />
                            )}
                          </button>

                          {isExpanded && (
                            <ol className="space-y-1.5 text-[12px] text-[#374151] leading-relaxed">
                              {recipe.steps.map((step, sIdx) => (
                                <li key={sIdx} className="flex items-start gap-2">
                                  <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-[10.5px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                    {sIdx + 1}
                                  </span>
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ol>
                          )}

                          <p className="text-[11px] text-[#6B7280] leading-snug">
                            {recipe.nutritionNote}
                          </p>
                        </div>

                        {/* Watch on YouTube + Save to 7-Day Meal Planner */}
                        <div className="pt-2 border-t border-[#E5E7EB]/80 space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <a
                              href={recipe.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid={`kitchen-youtube-btn-${idx}`}
                              className="h-9 px-3.5 rounded-full bg-white border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Play className="w-3.5 h-3.5 text-[#DC2626] fill-[#DC2626]" />
                              <span>Watch on YouTube</span>
                              <ExternalLink className="w-3 h-3 text-[#6B7280]" />
                            </a>
                            <button
                              type="button"
                              data-testid={`kitchen-save-planner-btn-${idx}`}
                              onClick={() => handleOpenPlannerPicker(recipe)}
                              className={`h-9 px-3.5 rounded-full text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                                savedSlotSummary
                                  ? 'bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/40'
                                  : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                              }`}
                            >
                              {savedSlotSummary ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span className="truncate">Saved ({savedSlotSummary})</span>
                                </>
                              ) : (
                                <>
                                  <CalendarPlus className="w-3.5 h-3.5 text-[#34D399]" />
                                  <span className="truncate">Save to 7-Day Planner</span>
                                </>
                              )}
                            </button>
                          </div>

                          {isPickerOpen && (
                            <div
                              data-testid={`kitchen-planner-picker-${idx}`}
                              className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] p-3 space-y-2.5"
                            >
                              <div className="space-y-1">
                                <span className="text-[11px] font-bold text-[#374151]">
                                  Choose Day
                                </span>
                                <div className="grid grid-cols-7 gap-1">
                                  {ORDERED_DAY_KEYS.map((dKey) => (
                                    <button
                                      key={dKey}
                                      type="button"
                                      onClick={() => setPlannerDayKey(dKey)}
                                      className={`h-7 rounded-full text-[10.5px] font-bold transition-colors ${
                                        plannerDayKey === dKey
                                          ? 'bg-[#111827] text-white'
                                          : 'bg-white text-[#4B5563] border border-[#E5E7EB]'
                                      }`}
                                    >
                                      {DAY_SHORT_LABELS[dKey]}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="space-y-1">
                                <span className="text-[11px] font-bold text-[#374151]">
                                  Choose Meal Slot
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {MEAL_SLOT_DEFINITIONS.filter((s) =>
                                    ['breakfast', 'lunch', 'evening_snack', 'dinner'].includes(
                                      s.slotId,
                                    ),
                                  ).map((slot) => (
                                    <button
                                      key={slot.slotId}
                                      type="button"
                                      onClick={() => setPlannerSlotId(slot.slotId)}
                                      className={`h-7 px-2.5 rounded-full text-[10.5px] font-semibold transition-colors ${
                                        plannerSlotId === slot.slotId
                                          ? 'bg-[#111827] text-white'
                                          : 'bg-white text-[#4B5563] border border-[#E5E7EB]'
                                      }`}
                                    >
                                      {slot.slotLabel}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <button
                                type="button"
                                data-testid={`kitchen-confirm-planner-btn-${idx}`}
                                onClick={() => handleConfirmSaveToPlanner(recipe)}
                                className="w-full h-8 rounded-full bg-[#059669] hover:bg-[#047857] text-white text-[11.5px] font-bold transition-colors"
                              >
                                Confirm Save to {DAY_FULL_LABELS[plannerDayKey]}
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Live Grounding Citations (if returned by Google Search) */}
                {recipesSources.length > 0 && (
                  <div className="bg-white rounded-[22px] border border-[#E5E7EB] p-3.5 space-y-1.5">
                    <p className="text-[11px] font-bold text-[#374151]">
                      Google Search Grounded References
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {recipesSources.slice(0, 4).map((src) => (
                        <a
                          key={src.uri}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-semibold text-[#111827] hover:border-[#111827]"
                        >
                          <span className="truncate max-w-[160px]">{src.title}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </>
          ) : activeTab === 'swaps' ? (
            /* ================================================================
               TAB 2: SMART INGREDIENT SUBSTITUTION TOOL ("HEALTHY KITCHEN SWAPS")
               ================================================================ */
            <section aria-label="Healthy Kitchen Swaps" className="space-y-3.5 pb-6">
              {/* Search & Quick Ingredient Selector Card */}
              <div className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3">
                <div>
                  <h2 className="font-display font-bold text-[15px] text-[#111827]">
                    Healthy Kitchen Swaps
                  </h2>
                  <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                    Tap any common ingredient or type your own to get authentic Indian whole-food
                    substitutes with exact macro &amp; fiber differences.
                  </p>
                </div>

                {/* Custom Ingredient Search Form */}
                <form onSubmit={(e) => void handleFindSwapSubmit(e)} className="flex gap-1.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={swapQuery}
                      onChange={(e) => setSwapQuery(e.target.value)}
                      data-testid="kitchen-swap-search-input"
                      placeholder="Type Maida, White Sugar, Mayo, Butter..."
                      aria-label="Enter ingredient to find healthy Indian substitutes"
                      className="w-full h-10 pl-9 pr-3 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827] focus:bg-white transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={swapLoading || swapQuery.trim().length < 2}
                    data-testid="kitchen-swap-search-btn"
                    className="h-10 px-4 rounded-full bg-[#111827] hover:bg-[#1F2937] disabled:opacity-50 text-white text-[12px] font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    {swapLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#34D399]" />
                    )}
                    <span>Swap</span>
                  </button>
                </form>

                {/* Quick-Select Common Indian Kitchen Ingredients */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#6B7280]">
                    Common Indian Kitchen Swaps
                  </span>
                  <div
                    className="flex flex-wrap gap-1.5"
                    data-testid="kitchen-swap-quick-pills"
                  >
                    {HEALTHY_KITCHEN_SWAPS_CATALOG.map((guide) => {
                      const active = !liveSwapGuide && selectedSwapId === guide.id;
                      return (
                        <button
                          key={guide.id}
                          type="button"
                          aria-pressed={active}
                          data-testid={`swap-pill-${guide.id}`}
                          onClick={() => handleSelectQuickSwap(guide.id)}
                          className={`h-8 px-3 rounded-full text-[11.5px] font-semibold border transition-all ${
                            active
                              ? 'bg-[#111827] text-white border-[#111827]'
                              : 'bg-[#F8F9FA] text-[#111827] border-[#E5E7EB] hover:border-[#9CA3AF]'
                          }`}
                        >
                          {guide.originalIngredient.split(' (')[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Swap Loading Card */}
              {swapLoading && (
                <div
                  role="status"
                  data-testid="kitchen-swap-loading"
                  className="bg-white rounded-[22px] border border-[#10B981]/50 p-4 flex items-center gap-3"
                >
                  <Loader2 className="w-5 h-5 animate-spin text-[#059669] shrink-0" />
                  <p className="text-[12.5px] font-semibold text-[#111827]">
                    Finding Google-grounded Indian alternatives for &lsquo;{swapQuery.trim()}&rsquo;...
                  </p>
                </div>
              )}

              {/* Honest Live Swap Error */}
              {swapError && !swapLoading && (
                <div
                  role="alert"
                  data-testid="kitchen-swap-error"
                  className="bg-white rounded-[22px] border border-[#FECACA] p-3.5 space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                    <p className="text-[12px] font-semibold text-[#991B1B]">{swapError}</p>
                  </div>
                  <p className="text-[11px] text-[#6B7280]">
                    You can retry live AI lookup or explore the verified ICMR-NIN Indian swaps
                    shown below.
                  </p>
                </div>
              )}

              {/* Active Swap Comparison Card */}
              <article
                data-testid="kitchen-swap-detail-card"
                className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10.5px] font-bold uppercase tracking-wide text-[#B45309]">
                      Replace / Limit
                    </span>
                    <h3 className="font-display font-bold text-[15.5px] text-[#111827] leading-snug">
                      {activeSwapGuide.originalIngredient}
                      {activeSwapGuide.originalHindi ? ` · ${activeSwapGuide.originalHindi}` : ''}
                    </h3>
                    <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                      {activeSwapGuide.originalSummary}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] text-[10px] font-bold shrink-0">
                    {activeSwapGuide.isLiveAi
                      ? swapGrounded
                        ? 'Google Grounded'
                        : 'Gemini Live'
                      : 'ICMR-NIN Swap'}
                  </span>
                </div>

                {/* Indian Whole-Food Alternatives */}
                <div className="space-y-2.5">
                  {activeSwapGuide.alternatives.map((alt, idx) => {
                    const buyKey = `${activeSwapGuide.id}_${alt.name}`;
                    const isAdded = Boolean(addedSubstituteKeys[buyKey]);
                    const altRiskAlerts =
                      riskContext.totalGuards > 0
                        ? evaluateKitchenTextAgainstRiskProfile(
                            [alt.name, alt.hindiName, alt.whyBetter, alt.buyQuery],
                            activeRiskProfile,
                          )
                        : [];
                    const altHasRed = altRiskAlerts.some(
                      (a) => a.type === 'allergy' || a.type === 'custom_allergy',
                    );
                    return (
                      <div
                        key={alt.name}
                        data-testid={`swap-alternative-card-${idx}`}
                        className="rounded-[18px] bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="font-display font-bold text-[14px] text-[#111827] leading-snug">
                              {alt.name}
                            </h4>
                            <p className="text-[11.5px] font-medium text-[#6B7280]">
                              {alt.hindiName}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] font-mono text-[10.5px] font-bold shrink-0">
                            {alt.fiberDeltaLabel}
                          </span>
                        </div>

                        {altRiskAlerts.length > 0 && (
                          <div
                            data-testid={`swap-alt-risk-badge-${idx}`}
                            className={`rounded-[12px] px-2.5 py-1.5 border text-[11px] font-semibold flex items-center gap-1.5 ${
                              altHasRed
                                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                                : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                            }`}
                          >
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Personal Caution: {altRiskAlerts[0].label} — check before choosing
                            </span>
                          </div>
                        )}

                        {/* Macro & Fiber Delta Badges (deduplicated against header/calorie chips) */}
                        <div className="flex flex-wrap gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-white border border-[#E5E7EB] text-[#111827] font-mono text-[10.5px] font-bold">
                            {alt.caloriesDeltaLabel}
                          </span>
                          {alt.macroDiffBadges
                            .filter((badge) => {
                              const norm = badge.replace(/\s+/g, '').toLowerCase();
                              const normCal = alt.caloriesDeltaLabel.replace(/\s+/g, '').toLowerCase();
                              const normFib = alt.fiberDeltaLabel.replace(/\s+/g, '').toLowerCase();
                              return norm !== normCal && norm !== normFib;
                            })
                            .map((badge) => (
                              <span
                                key={badge}
                                className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] text-[10.5px] font-semibold"
                              >
                                {badge}
                              </span>
                            ))}
                        </div>

                        <p className="text-[12px] text-[#374151] leading-relaxed">
                          {alt.whyBetter}
                        </p>
                        <p className="text-[11.5px] text-[#4B5563] bg-white rounded-[12px] border border-[#E5E7EB] px-2.5 py-2">
                          <span className="font-bold text-[#111827]">Kitchen Tip:</span>{' '}
                          {alt.usageTip}
                        </p>

                        <button
                          type="button"
                          data-testid={`swap-buy-btn-${idx}`}
                          onClick={() => handleBuySubstitute(alt)}
                          className={`w-full h-9 px-3.5 rounded-full text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                            isAdded
                              ? 'bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/40'
                              : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Added to Buy List</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Buy Substitute</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {swapSources.length > 0 && (
                  <div className="pt-2 border-t border-[#E5E7EB] flex flex-wrap gap-1.5">
                    {swapSources.slice(0, 3).map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-semibold text-[#111827]"
                      >
                        <span className="truncate max-w-[150px]">{src.title}</span>
                        <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </article>
            </section>
          ) : activeTab === 'planner' ? (
            <section aria-label="Weekly and Monthly Smart Grocery Planner" className="pb-6">
              <SmartGroceryPlannerPanel
                selectedCity={selectedCity}
                defaultDietPreference={account.onboarding.dietPreference}
                communityPrices={communityPrices}
                onOpenCityPicker={() => setCityPickerOpen(true)}
                onAddMultipleToBuyList={(entries) => {
                  const updated = addMultipleFoodsToBuyList(account.id, entries);
                  setBuyList(updated);
                  showToast(`Added ${entries.length} grocery items to Smart Buy List`);
                }}
                onAddSingleToBuyList={(food: FoodEncyclopediaItem, unitNote?: string) => {
                  const updated = addMultipleFoodsToBuyList(account.id, [{ food, unitNote }]);
                  setBuyList(updated);
                  showToast(`Added ${food.foodName} to Buy List`);
                }}
                onOpenBuyDrawer={() => setBuyDrawerOpen(true)}
              />
            </section>
          ) : activeTab === 'seasonal' ? (
            <section aria-label="Seasonal Indian Foods" className="pb-6">
              <SeasonalFoodsPanel
                selectedCity={selectedCity}
                onOpenCityPicker={() => setCityPickerOpen(true)}
                onAddSingleToBuyList={(food: FoodEncyclopediaItem, unitNote?: string) => {
                  const updated = addMultipleFoodsToBuyList(account.id, [{ food, unitNote }]);
                  setBuyList(updated);
                  showToast(`Added ${food.foodName} to Buy List`);
                }}
              />
            </section>
          ) : (
            <section aria-label="Side-by-Side Food Comparison" className="pb-6">
              <FoodComparisonPanel
                selectedCity={selectedCity}
                communityPrices={communityPrices}
                onAddSingleToBuyList={(food: FoodEncyclopediaItem, unitNote?: string) => {
                  const updated = addMultipleFoodsToBuyList(account.id, [{ food, unitNote }]);
                  setBuyList(updated);
                  showToast(`Added ${food.foodName} to Buy List`);
                }}
              />
            </section>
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

        {/* All-India City Picker Modal (Synced with Module 4 & Buy List) */}
        {cityPickerOpen && (
          <div
            className="fixed inset-0 z-[90] bg-black/45 flex items-end sm:items-center justify-center p-3"
            role="dialog"
            aria-modal="true"
            aria-label="Select Indian City for Grocery Prices"
          >
            <div className="w-full max-w-[400px] bg-white rounded-[24px] border border-[#E5E7EB] p-4 space-y-3 shadow-2xl max-h-[80vh] flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#059669]" />
                  <h3 className="text-[15px] font-extrabold text-[#111827]">
                    Select City / State
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCityPickerOpen(false)}
                  aria-label="Close city picker"
                  className="w-8 h-8 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center text-[#111827]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Popular City Quick Chips */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CITY_CHIPS.map((chipLabel) => {
                  const matched = ALL_INDIA_CITIES.find((c) => c.label === chipLabel);
                  if (!matched) return null;
                  const active = selectedCity.label === matched.label;
                  return (
                    <button
                      key={chipLabel}
                      type="button"
                      onClick={() => handleSelectCity(matched)}
                      className={`px-2.5 py-1 rounded-[10px] text-[11px] font-bold border transition-colors ${
                        active
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:bg-white'
                      }`}
                    >
                      {matched.city}
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={citySearch}
                  onChange={(e) => setCitySearch(e.target.value)}
                  placeholder="Search Bhopal, Indore, Gwalior, Delhi, Mumbai…"
                  className="w-full pl-8 pr-3 py-2 rounded-[12px] bg-[#F8F9FA] border border-[#E5E7EB] text-[12.5px] text-[#111827] focus:outline-none focus:bg-white focus:border-[#111827]"
                />
              </div>

              <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
                {filteredCities.map((city) => {
                  const active = city.label === selectedCity.label;
                  return (
                    <button
                      key={city.label}
                      type="button"
                      onClick={() => handleSelectCity(city)}
                      className={`w-full text-left px-3 py-2 rounded-[12px] border text-[12.5px] flex items-center justify-between transition-colors ${
                        active
                          ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46] font-bold'
                          : 'bg-white border-[#F3F4F6] text-[#111827] hover:bg-[#F8F9FA]'
                      }`}
                    >
                      <span>
                        {city.city}, <span className="text-[#6B7280]">{city.state}</span>
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[#059669]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Smart Buy List Modal (Synced directly with Grocery Plan, Seasonal Picks, Recipes & Swaps) */}
        {buyDrawerOpen && (
          <SmartBuyListModal
            accountId={account.id}
            buyList={buyList}
            catalog={FOOD_ENCYCLOPEDIA_ITEMS}
            selectedCity={selectedCity}
            riskProfile={activeRiskProfile}
            onClose={() => setBuyDrawerOpen(false)}
            onOpenCityPicker={() => {
              setBuyDrawerOpen(false);
              setCityPickerOpen(true);
            }}
            onUpdateQty={(foodId, delta) =>
              setBuyList(updateBuyListItemQuantity(account.id, foodId, delta))
            }
            onRemoveItem={(foodId) => setBuyList(removeBuyListItem(account.id, foodId))}
            onClearAll={() => setBuyList(clearBuyListForUser(account.id))}
            onNotify={showToast}
          />
        )}
      </div>
    </div>
  );
}
