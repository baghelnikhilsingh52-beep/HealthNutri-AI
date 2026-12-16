import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  Globe,
  IndianRupee,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  AiCoachGroundingSource,
  DietPreference,
  FoodEncyclopediaItem,
  IndianCityOption,
} from '../../types/nutriscan';
import type { CityGroceryPriceOverride } from '../../utils/affordableProteinEngine';
import {
  FAMILY_SIZE_META,
  mapDietPreferenceToBudgetDiet,
  type BudgetDietMode,
  type BudgetFamilySize,
} from '../../utils/cityGroceryBudgetEngine';
import {
  buildBuyListEntriesFromGroceryPlan,
  buildCitySmartGroceryPlan,
  getDefaultBudgetInr,
  type GroceryPlanDuration,
  type SmartGroceryPlanItem,
  type SmartGroceryPlanResult,
} from '../../utils/smartGroceryPlannerEngine';
import { resolveIngredientToBuyListEntry } from '../../utils/kitchenAssistantEngine';
import { requestLiveSmartGroceryPlan } from '../../services/smartGroceryService';

interface SmartGroceryPlannerPanelProps {
  selectedCity: IndianCityOption;
  defaultDietPreference: DietPreference;
  communityPrices: Record<string, CityGroceryPriceOverride>;
  onOpenCityPicker: () => void;
  onAddMultipleToBuyList: (entries: Array<{ food: FoodEncyclopediaItem; unitNote: string }>) => void;
  onAddSingleToBuyList: (food: FoodEncyclopediaItem, unitNote?: string) => void;
  onOpenBuyDrawer: () => void;
}

const HOUSEHOLD_OPTIONS: Array<{ id: BudgetFamilySize; label: string }> = [
  { id: '1', label: '1 Person' },
  { id: '2_3', label: '2–3 Members' },
  { id: '4_plus', label: '4+ Family' },
];

const DIET_OPTIONS: Array<{ id: BudgetDietMode; label: string }> = [
  { id: 'veg', label: 'Veg' },
  { id: 'egg', label: 'Egg' },
  { id: 'non_veg', label: 'Non-Veg' },
];

export function SmartGroceryPlannerPanel({
  selectedCity,
  defaultDietPreference,
  communityPrices,
  onOpenCityPicker,
  onAddMultipleToBuyList,
  onAddSingleToBuyList,
  onOpenBuyDrawer,
}: SmartGroceryPlannerPanelProps) {
  const [duration, setDuration] = useState<GroceryPlanDuration>('weekly');
  const [householdSize, setHouseholdSize] = useState<BudgetFamilySize>('2_3');
  const [dietType, setDietType] = useState<BudgetDietMode>(() =>
    mapDietPreferenceToBudgetDiet(defaultDietPreference),
  );
  const [targetBudgetInput, setTargetBudgetInput] = useState<string>(() =>
    String(getDefaultBudgetInr('weekly', '2_3')),
  );

  const [livePlan, setLivePlan] = useState<SmartGroceryPlanResult | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveGrounded, setLiveGrounded] = useState(false);
  const [liveSources, setLiveSources] = useState<AiCoachGroundingSource[]>([]);

  const [fullPlanAdded, setFullPlanAdded] = useState(false);
  const [addedItemIds, setAddedItemIds] = useState<Record<string, boolean>>({});

  const parsedTargetBudget = useMemo(() => {
    const n = Number(targetBudgetInput.replace(/[^0-9]/g, ''));
    if (!Number.isFinite(n) || n < 400) {
      return getDefaultBudgetInr(duration, householdSize);
    }
    return Math.min(100000, n);
  }, [targetBudgetInput, duration, householdSize]);

  const baselinePlan = useMemo(
    () =>
      buildCitySmartGroceryPlan({
        duration,
        city: selectedCity,
        householdSize,
        dietType,
        targetBudgetInr: parsedTargetBudget,
        communityPrices,
      }),
    [duration, selectedCity, householdSize, dietType, parsedTargetBudget, communityPrices],
  );

  const activePlan =
    livePlan &&
    livePlan.duration === duration &&
    livePlan.cityLabel === selectedCity.label &&
    livePlan.householdSize === householdSize &&
    livePlan.dietType === dietType
      ? livePlan
      : baselinePlan;

  const budgetPresets = useMemo(() => {
    const base = getDefaultBudgetInr(duration, householdSize);
    return [
      Math.round((base * 0.8) / 100) * 100,
      base,
      Math.round((base * 1.25) / 100) * 100,
    ];
  }, [duration, householdSize]);

  const handleDurationChange = (nextDuration: GroceryPlanDuration) => {
    setDuration(nextDuration);
    setTargetBudgetInput(String(getDefaultBudgetInr(nextDuration, householdSize)));
    setLivePlan(null);
    setLiveError(null);
    setFullPlanAdded(false);
  };

  const handleHouseholdChange = (nextSize: BudgetFamilySize) => {
    setHouseholdSize(nextSize);
    setTargetBudgetInput(String(getDefaultBudgetInr(duration, nextSize)));
    setLivePlan(null);
    setLiveError(null);
    setFullPlanAdded(false);
  };

  const handleDietChange = (nextDiet: BudgetDietMode) => {
    setDietType(nextDiet);
    setLivePlan(null);
    setLiveError(null);
    setFullPlanAdded(false);
  };

  const handleGenerateSmartPlan = async () => {
    setLiveLoading(true);
    setLiveError(null);
    setFullPlanAdded(false);
    try {
      const result = await requestLiveSmartGroceryPlan({
        duration,
        city: selectedCity,
        householdSize,
        householdLabel: FAMILY_SIZE_META[householdSize].label,
        dietType,
        targetBudgetInr: parsedTargetBudget,
        communityPrices,
        baselinePlan,
      });
      setLivePlan(result.plan);
      setLiveGrounded(result.grounded);
      setLiveSources(result.sources);
    } catch (err) {
      setLiveError(
        err instanceof Error
          ? err.message
          : 'Could not reach live AI Grocery Planner right now.',
      );
    } finally {
      setLiveLoading(false);
    }
  };

  const handleAddFullPlan = () => {
    const entries = buildBuyListEntriesFromGroceryPlan(activePlan);
    onAddMultipleToBuyList(entries);
    setFullPlanAdded(true);
  };

  const handleAddSingleItem = (item: SmartGroceryPlanItem) => {
    const { food } = resolveIngredientToBuyListEntry(item.buyQuery || item.name);
    onAddSingleToBuyList(
      {
        ...food,
        foodName: item.name,
        regionalName: item.hindiName || food.regionalName,
      },
      `${item.quantityLabel} (~₹${item.estimatedCostInr})`,
    );
    setAddedItemIds((prev) => ({ ...prev, [item.id]: true }));
  };

  const isUnderBudget = activePlan.budgetDifferenceInr >= 0;

  return (
    <div className="space-y-4">
      {/* Configuration Card */}
      <div className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-4">
        {/* Duration Segmented Switcher */}
        <div
          className="grid grid-cols-2 gap-1.5 bg-[#F3F4F6] p-1 rounded-[16px]"
          role="tablist"
          aria-label="Grocery plan duration"
        >
          <button
            type="button"
            role="tab"
            aria-selected={duration === 'weekly'}
            data-testid="grocery-duration-weekly"
            onClick={() => handleDurationChange('weekly')}
            className={`py-2 px-2.5 rounded-[12px] text-[12px] font-bold transition-all ${
              duration === 'weekly'
                ? 'bg-[#111827] text-white shadow-xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            Weekly Plan (7 Days)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={duration === 'monthly'}
            data-testid="grocery-duration-monthly"
            onClick={() => handleDurationChange('monthly')}
            className={`py-2 px-2.5 rounded-[12px] text-[12px] font-bold transition-all ${
              duration === 'monthly'
                ? 'bg-[#111827] text-white shadow-xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            Monthly Plan (30 Days)
          </button>
        </div>

        {/* City Row (Synced with Module 4 & Buy List) */}
        <div className="flex items-center justify-between gap-2 rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-[#059669] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#6B7280] leading-none">
                City Rates (Module 4 Sync)
              </p>
              <p className="text-[13px] font-bold text-[#111827] truncate mt-0.5">
                {selectedCity.city}, {selectedCity.state}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="grocery-change-city-btn"
            onClick={onOpenCityPicker}
            className="shrink-0 text-[11px] font-bold text-[#111827] bg-white border border-[#E5E7EB] px-3 py-1.5 rounded-[10px] hover:bg-[#F3F4F6] transition-colors"
          >
            Change City
          </button>
        </div>

        {/* Household Size */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#4B5563]" />
            Household Size
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {HOUSEHOLD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`household-${opt.id}`}
                onClick={() => handleHouseholdChange(opt.id)}
                className={`py-2 px-2 rounded-[12px] text-[12px] font-semibold border transition-all ${
                  householdSize === opt.id
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#374151] border-[#E5E7EB] hover:bg-[#F8F9FA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Diet Type */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">
            Diet Type
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {DIET_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`grocery-diet-${opt.id}`}
                onClick={() => handleDietChange(opt.id)}
                className={`py-2 px-2 rounded-[12px] text-[12px] font-semibold border transition-all ${
                  dietType === opt.id
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#374151] border-[#E5E7EB] hover:bg-[#F8F9FA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Target Budget Input */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="target-budget-inr"
              className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider"
            >
              Target Budget (₹)
            </label>
            <div className="flex items-center gap-1">
              {budgetPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setTargetBudgetInput(String(preset));
                    setLivePlan(null);
                  }}
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-[8px] border transition-colors tabular-nums ${
                    parsedTargetBudget === preset
                      ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                      : 'bg-[#F8F9FA] text-[#4B5563] border-[#E5E7EB]'
                  }`}
                >
                  ₹{preset.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>
          <div className="relative">
            <IndianRupee className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="target-budget-inr"
              data-testid="target-budget-input"
              type="number"
              min={400}
              max={100000}
              step={100}
              value={targetBudgetInput}
              onChange={(e) => {
                setTargetBudgetInput(e.target.value);
                setLivePlan(null);
              }}
              className="w-full pl-9 pr-4 py-2.5 rounded-[14px] border border-[#E5E7EB] bg-[#F8F9FA] text-[14px] font-bold text-[#111827] tabular-nums focus:outline-none focus:bg-white focus:border-[#111827]"
            />
          </div>
        </div>

        {/* Generate Live Smart Grocery Plan CTA */}
        <button
          type="button"
          data-testid="generate-smart-grocery-btn"
          disabled={liveLoading}
          onClick={() => void handleGenerateSmartPlan()}
          className="w-full py-3 px-4 rounded-[16px] bg-[#111827] text-white text-[13px] font-bold flex items-center justify-center gap-2 hover:bg-[#1F2937] disabled:opacity-60 transition-colors"
        >
          {liveLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Building {selectedCity.city} {duration === 'monthly' ? '30-Day' : '7-Day'} Plan…
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-[#34D399]" />
              Generate Smart Grocery Plan
            </>
          )}
        </button>

        {liveError && (
          <div
            role="alert"
            className="rounded-[14px] border border-[#FECACA] bg-[#FEF2F2] p-3 flex items-start justify-between gap-2"
          >
            <div className="flex items-start gap-2 text-[12px] text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{liveError}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleGenerateSmartPlan()}
              className="shrink-0 text-[11px] font-bold text-[#991B1B] bg-white border border-[#FECACA] px-2.5 py-1 rounded-[8px] flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Budget & Daily Nutrition Summary Card */}
      <div className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                {activePlan.duration === 'monthly' ? '30-Day Monthly' : '7-Day Weekly'} Estimate
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-[8px] border ${
                  activePlan.isLiveAi
                    ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                    : 'bg-[#F8F9FA] text-[#4B5563] border-[#E5E7EB]'
                }`}
              >
                {activePlan.isLiveAi
                  ? liveGrounded
                    ? 'Live AI · Search Grounded'
                    : 'Live AI · City Rates'
                  : activePlan.usedCommunityOverridesCount > 0
                    ? `City Rates + ${activePlan.usedCommunityOverridesCount} Community`
                    : 'City Retail Baseline'}
              </span>
            </div>
            <p
              data-testid="grocery-total-cost"
              className="text-[26px] font-extrabold text-[#111827] tracking-tight tabular-nums leading-tight mt-1"
            >
              ₹{activePlan.totalEstimatedCostInr.toLocaleString('en-IN')}
            </p>
          </div>
          <div
            className={`text-right px-2.5 py-1.5 rounded-[12px] border text-[11px] font-bold tabular-nums ${
              isUnderBudget
                ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
            }`}
          >
            {isUnderBudget
              ? `₹${activePlan.budgetDifferenceInr.toLocaleString('en-IN')} under target`
              : `₹${Math.abs(activePlan.budgetDifferenceInr).toLocaleString('en-IN')} over target`}
          </div>
        </div>

        {/* Daily Per-Person Protein & Fiber Metrics */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] p-2.5">
            <p className="text-[11px] font-medium text-[#6B7280]">Daily Avg Protein / Person</p>
            <p className="text-[16px] font-extrabold text-[#111827] tabular-nums mt-0.5">
              ~{activePlan.dailyAvgProteinPerPersonG}g{' '}
              <span className="text-[11px] font-semibold text-[#059669]">/ day</span>
            </p>
          </div>
          <div className="rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] p-2.5">
            <p className="text-[11px] font-medium text-[#6B7280]">Daily Avg Fiber / Person</p>
            <p className="text-[16px] font-extrabold text-[#111827] tabular-nums mt-0.5">
              ~{activePlan.dailyAvgFiberPerPersonG}g{' '}
              <span className="text-[11px] font-semibold text-[#059669]">/ day</span>
            </p>
          </div>
        </div>

        <p className="text-[12px] text-[#4B5563] leading-relaxed">
          {activePlan.optimizationNote}
        </p>

        {/* Grounding sources if live AI */}
        {activePlan.isLiveAi && liveSources.length > 0 && (
          <div className="pt-1 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold text-[#6B7280] flex items-center gap-1">
              <Globe className="w-3 h-3" /> Sources:
            </span>
            {liveSources.slice(0, 3).map((src, i) => (
              <a
                key={`${src.uri}_${i}`}
                href={src.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-medium text-[#047857] hover:underline flex items-center gap-0.5"
              >
                {src.title.slice(0, 24)}
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            ))}
          </div>
        )}

        {/* 1-Tap Add Full Plan to Smart Buy List */}
        <div className="pt-1 flex flex-col gap-2">
          <button
            type="button"
            data-testid="add-full-grocery-plan-btn"
            onClick={handleAddFullPlan}
            className={`w-full py-3 px-4 rounded-[16px] text-[13px] font-bold flex items-center justify-center gap-2 transition-all ${
              fullPlanAdded
                ? 'bg-[#059669] text-white'
                : 'bg-[#111827] text-white hover:bg-[#1F2937]'
            }`}
          >
            {fullPlanAdded ? (
              <>
                <Check className="w-4 h-4" />
                Full Plan Added to Smart Buy List
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4 text-[#34D399]" />
                Add Full Grocery Plan to Smart Buy List
              </>
            )}
          </button>

          {fullPlanAdded && (
            <button
              type="button"
              data-testid="open-buy-list-from-plan-btn"
              onClick={onOpenBuyDrawer}
              className="w-full py-2.5 px-4 rounded-[14px] bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[12px] font-bold hover:bg-[#D1FAE5] transition-colors"
            >
              Open Smart Buy List (Local Shops · Blinkit · BigBasket · Zepto · JioMart)
            </button>
          )}
        </div>
      </div>

      {/* Categorized 6-Section Shopping List */}
      <div className="space-y-3" data-testid="grocery-categories-list">
        {activePlan.categories.map((cat) => (
          <div
            key={cat.categoryId}
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#F3F4F6]">
              <h3 className="text-[13px] font-extrabold text-[#111827]">{cat.label}</h3>
              <span className="text-[12px] font-bold text-[#047857] tabular-nums">
                ₹{cat.subtotalInr.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="divide-y divide-[#F3F4F6]">
              {cat.items.map((item) => {
                const isAdded = Boolean(addedItemIds[item.id]);
                return (
                  <div
                    key={item.id}
                    className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-[#111827] leading-snug">
                        <span className="text-[#059669] tabular-nums mr-1.5">
                          {item.quantityLabel}
                        </span>
                        {item.name}
                      </p>
                      <div className="flex items-center gap-2 flex-wrap mt-0.5 text-[11px] text-[#6B7280]">
                        <span>{item.unitRateLabel}</span>
                        {item.priceSource === 'community' && (
                          <span className="text-[10px] font-semibold text-[#047857]">
                            · Community rate
                          </span>
                        )}
                        {item.note && <span className="truncate">· {item.note}</span>}
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      <span className="text-[13px] font-extrabold text-[#111827] tabular-nums">
                        ₹{item.estimatedCostInr.toLocaleString('en-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddSingleItem(item)}
                        className={`px-2.5 py-1.5 rounded-[10px] text-[11px] font-bold border transition-colors flex items-center gap-1 ${
                          isAdded
                            ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                            : 'bg-white text-[#111827] border-[#E5E7EB] hover:bg-[#F8F9FA]'
                        }`}
                      >
                        {isAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        Buy
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
