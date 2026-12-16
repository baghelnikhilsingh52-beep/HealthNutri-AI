import { useState } from 'react';
import {
  CheckCircle2,
  IndianRupee,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import type { DietPreference, IndianCityOption } from '../../types/nutriscan';
import type { CityGroceryPriceOverride } from '../../utils/affordableProteinEngine';
import {
  FAMILY_SIZE_META,
  generateMonthlyBudgetBasket,
  mapDietPreferenceToBudgetDiet,
  type BasketPillar,
  type BudgetDietMode,
  type BudgetFamilySize,
  type CityGroceryIntelligence,
  type MonthlyBudgetBasketPlan,
} from '../../utils/cityGroceryBudgetEngine';

interface MonthlyBudgetPlannerViewProps {
  selectedCity: IndianCityOption;
  cityOverrides: Record<string, CityGroceryPriceOverride>;
  groceryIntel: CityGroceryIntelligence;
  defaultDietPreference?: DietPreference;
  onAddFullBasketToBuyList: (plan: MonthlyBudgetBasketPlan) => void;
}

const BUDGET_PRESETS = [2500, 4000, 6000, 9000];

const PILLAR_BADGE: Record<BasketPillar, { label: string; cls: string }> = {
  protein: { label: 'Protein', cls: 'bg-[#FEF2F2] text-[#B91C1C]' },
  dairy: { label: 'Dairy', cls: 'bg-[#EFF6FF] text-[#1D4ED8]' },
  grains: { label: 'Grains', cls: 'bg-[#FFFBEB] text-[#B45309]' },
  vegetables: { label: 'Sabzi', cls: 'bg-[#ECFDF5] text-[#047857]' },
  fruits: { label: 'Fruits', cls: 'bg-[#FFF7ED] text-[#C2410C]' },
};

export function MonthlyBudgetPlannerView({
  selectedCity,
  cityOverrides,
  groceryIntel,
  defaultDietPreference,
  onAddFullBasketToBuyList,
}: MonthlyBudgetPlannerViewProps) {
  const [budgetInr, setBudgetInr] = useState<number>(4000);
  const [budgetInputText, setBudgetInputText] = useState<string>('4000');
  const [familySize, setFamilySize] = useState<BudgetFamilySize>('1');
  const [dietMode, setDietMode] = useState<BudgetDietMode>(() =>
    mapDietPreferenceToBudgetDiet(defaultDietPreference),
  );
  const [generatedPlan, setGeneratedPlan] = useState<MonthlyBudgetBasketPlan>(() =>
    generateMonthlyBudgetBasket({
      city: selectedCity,
      budgetInr: 4000,
      familySize: '1',
      dietMode: mapDietPreferenceToBudgetDiet(defaultDietPreference),
      cityPriceOverrides: cityOverrides,
      groceryIntel,
    }),
  );
  const [basketAdded, setBasketAdded] = useState(false);

  const handleBudgetChange = (val: number) => {
    const clamped = Math.max(1500, Math.min(25000, Math.round(val)));
    setBudgetInr(clamped);
    setBudgetInputText(String(clamped));
    setBasketAdded(false);
  };

  const handleGenerate = () => {
    const numeric = Number(budgetInputText);
    const effectiveBudget =
      Number.isFinite(numeric) && numeric >= 1200 ? Math.min(25000, Math.round(numeric)) : budgetInr;
    setBudgetInr(effectiveBudget);
    setBudgetInputText(String(effectiveBudget));

    const plan = generateMonthlyBudgetBasket({
      city: selectedCity,
      budgetInr: effectiveBudget,
      familySize,
      dietMode,
      cityPriceOverrides: cityOverrides,
      groceryIntel,
    });
    setGeneratedPlan(plan);
    setBasketAdded(false);
  };

  const handleAddFullBasket = () => {
    onAddFullBasketToBuyList(generatedPlan);
    setBasketAdded(true);
  };

  return (
    <div className="space-y-3" data-testid="monthly-budget-planner">
      {/* INTERACTIVE INPUT CARD */}
      <section className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display font-extrabold text-[15px] text-[#111827]">
                Monthly Grocery Budget Planner
              </h2>
              <p className="text-[11.5px] text-[#6B7280]">
                Using live {selectedCity.city} rates · Maximizes Protein, Fiber, Iron &amp; Calcium
              </p>
            </div>
          </div>
        </div>

        {/* Budget Input + Quick Presets + Slider */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="monthly-budget-input"
              className="text-[12px] font-bold text-[#374151]"
            >
              Monthly Grocery Budget
            </label>
            <span className="font-display font-extrabold text-[18px] text-[#111827]">
              ₹{budgetInr.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {BUDGET_PRESETS.map((preset) => {
              const active = budgetInr === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  data-testid={`budget-preset-${preset}`}
                  onClick={() => handleBudgetChange(preset)}
                  className={`h-8 rounded-xl text-[11.5px] font-bold border transition-colors ${
                    active
                      ? 'bg-[#111827] text-white border-[#111827]'
                      : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:border-[#111827]'
                  }`}
                >
                  ₹{preset.toLocaleString('en-IN')}
                </button>
              );
            })}
          </div>

          <input
            type="range"
            min={1500}
            max={15000}
            step={250}
            value={Math.min(15000, Math.max(1500, budgetInr))}
            onChange={(e) => handleBudgetChange(Number(e.target.value))}
            aria-label="Monthly grocery budget slider"
            className="w-full accent-[#111827] cursor-pointer"
          />

          <div className="relative">
            <IndianRupee className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="monthly-budget-input"
              data-testid="budget-amount-input"
              type="number"
              inputMode="numeric"
              min={1200}
              max={25000}
              step={100}
              value={budgetInputText}
              onChange={(e) => {
                setBudgetInputText(e.target.value);
                const parsed = Number(e.target.value);
                if (Number.isFinite(parsed) && parsed >= 1200) {
                  setBudgetInr(Math.min(25000, Math.round(parsed)));
                }
              }}
              placeholder="Custom monthly budget in ₹"
              className="w-full h-10 pl-9 pr-3 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] text-[13.5px] font-bold text-[#111827] focus:outline-none focus:border-[#111827] focus:bg-white"
            />
          </div>
        </div>

        {/* Family Size Selector */}
        <div className="space-y-1.5">
          <p className="text-[12px] font-bold text-[#374151] inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#6B7280]" />
            Family Size
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {(['1', '2_3', '4_plus'] as const).map((sz) => {
              const active = familySize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  data-testid={`budget-family-${sz}`}
                  onClick={() => {
                    setFamilySize(sz);
                    setBasketAdded(false);
                  }}
                  className={`h-9 px-2 rounded-xl text-[11.5px] font-bold border transition-colors ${
                    active
                      ? 'bg-[#111827] text-white border-[#111827]'
                      : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                  }`}
                >
                  {FAMILY_SIZE_META[sz].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Diet Preference Selector */}
        <div className="space-y-1.5">
          <p className="text-[12px] font-bold text-[#374151]">Diet Preference</p>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'veg', label: 'Veg' },
                { id: 'egg', label: 'Egg' },
                { id: 'non_veg', label: 'Non-Veg' },
              ] as const
            ).map((opt) => {
              const active = dietMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`budget-diet-${opt.id}`}
                  onClick={() => {
                    setDietMode(opt.id);
                    setBasketAdded(false);
                  }}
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

        <button
          type="button"
          data-testid="budget-generate-btn"
          onClick={handleGenerate}
          className="w-full h-11 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Sparkles className="w-4 h-4 text-[#10B981]" />
          <span>Generate Budget Nutrition Basket</span>
        </button>
      </section>

      {/* GENERATED NUTRITION BASKET SUMMARY CARD */}
      <section
        data-testid="budget-basket-result"
        className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#059669]">
              Optimized Monthly Basket · {generatedPlan.cityLabel}
            </p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span
                data-testid="budget-total-cost"
                className="font-display font-extrabold text-[22px] text-[#111827]"
              >
                ₹{generatedPlan.totalMonthlyCostInr.toLocaleString('en-IN')}
              </span>
              <span className="text-[11.5px] font-semibold text-[#6B7280]">
                / ₹{generatedPlan.budgetInr.toLocaleString('en-IN')} budget
              </span>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[11px] font-extrabold shrink-0">
            ₹{generatedPlan.remainingBudgetInr.toLocaleString('en-IN')} saved
          </span>
        </div>

        {/* Daily Per-Person Nutrient Outcomes */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA]/60 px-3 py-2.5">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#B91C1C]">
              Avg Daily Protein / Person
            </p>
            <p
              data-testid="budget-daily-protein"
              className="font-display font-extrabold text-[18px] text-[#991B1B] mt-0.5"
            >
              {generatedPlan.avgDailyProteinPerPersonG.toFixed(1)}g / day
            </p>
          </div>

          <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0]/70 px-3 py-2.5 space-y-1">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#047857]">
              Daily Fiber · Iron · Calcium
            </p>
            <p className="text-[12px] font-extrabold text-[#065F46]">
              {generatedPlan.avgDailyFiberPerPersonG.toFixed(0)}g Fiber ·{' '}
              {generatedPlan.avgDailyIronPerPersonMg.toFixed(1)}mg Iron
            </p>
            <p className="text-[11px] font-bold text-[#047857]">
              {generatedPlan.avgDailyCalciumPerPersonMg}mg Calcium / day
            </p>
          </div>
        </div>

        <p className="text-[11.5px] text-[#4B5563] leading-snug">
          {generatedPlan.optimizationNote}
        </p>

        {/* 1-TAP ADD FULL MONTHLY BASKET TO SMART BUY LIST */}
        <button
          type="button"
          data-testid="budget-add-full-basket-btn"
          onClick={handleAddFullBasket}
          className={`w-full h-11 rounded-full text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-colors ${
            basketAdded
              ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]'
              : 'bg-[#111827] hover:bg-[#1F2937] text-white'
          }`}
        >
          {basketAdded ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Added {generatedPlan.items.length} Items · Open Buy List</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-4 h-4" />
              <span>Add Full Monthly Basket to Smart Buy List</span>
            </>
          )}
        </button>
      </section>

      {/* ITEM-BY-ITEM MONTHLY BREAKDOWN */}
      <section
        aria-label="Monthly grocery item breakdown"
        className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-[14px] text-[#111827]">
            Monthly Basket Breakdown ({generatedPlan.items.length} Essentials)
          </h3>
          <span className="text-[11px] font-semibold text-[#6B7280]">
            {generatedPlan.familySizeLabel}
          </span>
        </div>

        <div className="divide-y divide-[#F3F4F6]">
          {generatedPlan.items.map((item) => {
            const pillarStyle = PILLAR_BADGE[item.pillar];
            return (
              <div
                key={item.id}
                data-testid={`budget-item-${item.id}`}
                className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 ${
                        item.isVeg ? 'border-[#10B981]' : 'border-[#DC2626]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          item.isVeg ? 'bg-[#10B981]' : 'bg-[#DC2626]'
                        }`}
                      />
                    </span>
                    <p className="text-[13px] font-bold text-[#111827] truncate">
                      {item.name}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${pillarStyle.cls}`}
                    >
                      {pillarStyle.label}
                    </span>
                    <span className="text-[11px] font-semibold text-[#374151]">
                      {item.quantityLabel}
                    </span>
                    <span className="text-[10.5px] text-[#6B7280]">
                      ({item.unitPriceLabel})
                    </span>
                    {item.dailyProteinPerPersonG >= 1 && (
                      <span className="text-[10.5px] font-bold text-[#047857]">
                        +{item.dailyProteinPerPersonG.toFixed(1)}g P/day
                      </span>
                    )}
                  </div>
                </div>

                <span className="font-display font-extrabold text-[13.5px] text-[#111827] whitespace-nowrap shrink-0">
                  ₹{item.monthlyCostInr.toLocaleString('en-IN')}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
