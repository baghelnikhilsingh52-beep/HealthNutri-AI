import {
  Check,
  ExternalLink,
  Heart,
  Info,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import type { AiSpecializedPlannerInsight } from '../../services/mealPlannerService';
import type { IndianCityOption } from '../../types/nutriscan';
import type {
  FamilyThaliBlueprint,
  HealthyAgeingEducationGuide,
  MonthlyWeekBlueprint,
  PlannerGroceryItem,
  PlannerGrocerySummary,
  SpecializedPlannerModeMeta,
} from '../../utils/aiDailyPlannerEngine';
import {
  HealthyAgeingQuickEducationCards,
  SmartFamilyPlateCard,
} from './PlannerEducationAndSupport';

interface LiveAiModeInsightCardProps {
  mode: SpecializedPlannerModeMeta;
  insight: AiSpecializedPlannerInsight | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export function LiveAiModeInsightCard({
  mode,
  insight,
  loading,
  error,
  onRefresh,
}: LiveAiModeInsightCardProps) {
  return (
    <section
      aria-label="Live Gemini AI mode insights"
      data-testid="planner-ai-insight-card"
      className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Sparkles className="w-4 h-4 text-[#059669] shrink-0" />
            <h3 className="font-display font-bold text-[14px] text-[#111827]">
              AI Science Guide · {mode.shortLabel}
            </h3>
            {insight?.grounded && (
              <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[10px] font-bold">
                Google-Grounded
              </span>
            )}
          </div>
          <p className="text-[11.5px] text-[#6B7280] mt-0.5">
            Tailored to your age group, wake-up routine, diet &amp; allergy guard.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          data-testid="planner-refresh-ai-mode-btn"
          onClick={onRefresh}
          className="h-8 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60 transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Loading…</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-3 h-3" />
              <span>{insight ? 'Refresh AI' : 'Ask Gemini AI'}</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <p className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[11.5px] text-[#991B1B]">
          {error}
        </p>
      )}

      {insight ? (
        <div className="space-y-3 pt-1 border-t border-[#F3F4F6]">
          <p className="text-[13px] font-bold text-[#111827] leading-snug">{insight.headline}</p>

          {insight.guidanceBullets.length > 0 && (
            <ul className="space-y-1.5">
              {insight.guidanceBullets.map((bullet, idx) => (
                <li
                  key={idx}
                  className="text-[12px] text-[#374151] leading-relaxed flex items-start gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669] shrink-0 mt-1.5" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          {insight.sampleMeals.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                AI Sample Routine Ideas
              </p>
              <div className="space-y-1.5">
                {insight.sampleMeals.map((m, idx) => (
                  <div
                    key={`${m.slotLabel}_${idx}`}
                    className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-[#111827]">{m.slotLabel}</span>
                      <span className="font-mono text-[#6B7280]">{m.timeLabel}</span>
                    </div>
                    <p className="text-[12.5px] font-semibold text-[#111827]">{m.dishName}</p>
                    <p className="text-[11px] text-[#6B7280]">{m.nutritionNote}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {insight.groceryTips.length > 0 && (
            <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] p-2.5 space-y-1">
              <p className="text-[11px] font-bold text-[#111827]">Smart Kitchen &amp; Grocery Notes</p>
              {insight.groceryTips.map((tip, idx) => (
                <p key={idx} className="text-[11.5px] text-[#4B5563]">
                  • {tip}
                </p>
              ))}
            </div>
          )}

          {insight.sources.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {insight.sources.map((src) => (
                <a
                  key={src.uri}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-medium text-[#374151] hover:text-[#111827]"
                >
                  <ExternalLink className="w-2.5 h-2.5" />
                  <span className="truncate max-w-[160px]">{src.title}</span>
                </a>
              ))}
            </div>
          )}

          <p className="text-[11px] text-[#6B7280] leading-relaxed">{insight.educationalNote}</p>
        </div>
      ) : (
        <p className="text-[12px] text-[#4B5563] leading-relaxed">
          {mode.recommendedNote} Tap <strong>Ask Gemini AI</strong> anytime for live Google-grounded
          nutrition guidance calibrated to your routine.
        </p>
      )}
    </section>
  );
}

interface MonthlyFoodPlannerPanelProps {
  weeks: MonthlyWeekBlueprint[];
  onApplyWeek: (week: MonthlyWeekBlueprint) => void;
  onSendPlanIngredientsToBuyList: () => void;
}

export function MonthlyFoodPlannerPanel({
  weeks,
  onApplyWeek,
  onSendPlanIngredientsToBuyList,
}: MonthlyFoodPlannerPanelProps) {
  return (
    <section
      aria-label="4-week rotating monthly Indian food blueprint"
      data-testid="planner-monthly-panel"
      className="space-y-3"
    >
      <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-2.5">
        <div className="space-y-1">
          <h2 className="font-display font-bold text-[15.5px] text-[#111827]">
            Monthly Food Planner (4 Rotating Weeks)
          </h2>
          <p className="text-[12px] text-[#6B7280] leading-relaxed">
            Rotate Indian whole grains, dals, and seasonal sabzis week-by-week to avoid boredom and
            cover wider iron, calcium, B-vitamins &amp; fiber naturally.
          </p>
        </div>

        <button
          type="button"
          data-testid="send-plan-ingredients-monthly-btn"
          onClick={onSendPlanIngredientsToBuyList}
          className="w-full h-10 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-[#34D399]" />
          <span>Send Plan Ingredients to Smart Buy List</span>
        </button>
      </div>

      {weeks.map((week) => (
        <article
          key={week.weekNumber}
          data-testid={`planner-monthly-week-${week.weekNumber}`}
          className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-bold text-[#111827]">
                Week {week.weekNumber} of 4
              </span>
              <h3 className="font-display font-bold text-[14.5px] text-[#111827] mt-1">
                {week.themeTitle}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-1.5 text-[12px]">
            <div className="rounded-xl bg-[#F8F9FA] px-3 py-2">
              <span className="font-bold text-[#111827]">Grains: </span>
              <span className="text-[#4B5563]">{week.grainFocus}</span>
            </div>
            <div className="rounded-xl bg-[#F8F9FA] px-3 py-2">
              <span className="font-bold text-[#111827]">Dal &amp; Protein: </span>
              <span className="text-[#4B5563]">{week.dalProteinFocus}</span>
            </div>
            <div className="rounded-xl bg-[#F8F9FA] px-3 py-2">
              <span className="font-bold text-[#111827]">Seasonal Focus: </span>
              <span className="text-[#4B5563]">{week.seasonalHighlight}</span>
            </div>
          </div>

          <div className="space-y-1 text-[11.5px] text-[#374151] pt-1 border-t border-[#F3F4F6]">
            <p>
              <strong className="text-[#111827]">Breakfast:</strong> {week.sampleBreakfast}
            </p>
            <p>
              <strong className="text-[#111827]">Lunch:</strong> {week.sampleLunch}
            </p>
            <p>
              <strong className="text-[#111827]">Dinner:</strong> {week.sampleDinner}
            </p>
          </div>

          <button
            type="button"
            data-testid={`apply-monthly-week-${week.weekNumber}`}
            onClick={() => onApplyWeek(week)}
            className="w-full h-10 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12.5px] font-semibold transition-colors"
          >
            Apply Week {week.weekNumber} to 7-Day Plan
          </button>
        </article>
      ))}
    </section>
  );
}

interface GroceryPlannerPanelProps {
  summary: PlannerGrocerySummary;
  timeframe: 'weekly' | 'monthly';
  selectedCity: IndianCityOption;
  buyListCount: number;
  addedIds: Set<string>;
  onChangeTimeframe: (next: 'weekly' | 'monthly') => void;
  onOpenCityPicker: () => void;
  onAddSingleItem: (item: PlannerGroceryItem) => void;
  onAddAllToBuyList: () => void;
  onOpenSmartBuyList: () => void;
}

export function GroceryPlannerPanel({
  summary,
  timeframe,
  selectedCity,
  buyListCount,
  addedIds,
  onChangeTimeframe,
  onOpenCityPicker,
  onAddSingleItem,
  onAddAllToBuyList,
  onOpenSmartBuyList,
}: GroceryPlannerPanelProps) {
  const categories = Array.from(new Set(summary.items.map((i) => i.category)));

  return (
    <section
      aria-label="Grocery planner synced with Smart Buy List and city prices"
      data-testid="planner-grocery-panel"
      className="space-y-3"
    >
      {/* Top Controls & City Budget Card */}
      <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-[15.5px] text-[#111827]">
              Smart Grocery Planner
            </h2>
            <p className="text-[11.5px] text-[#6B7280]">
              Auto-calculated from your diet, allergies &amp; local city retail rates
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCityPicker}
            data-testid="planner-grocery-city-btn"
            className="px-2.5 py-1.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[11px] font-semibold text-[#111827] inline-flex items-center gap-1 shrink-0 hover:bg-[#F3F4F6]"
          >
            <MapPin className="w-3 h-3 text-[#059669]" />
            <span>{selectedCity.label}</span>
          </button>
        </div>

        {/* Segmented Weekly / Monthly Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB]">
          <button
            type="button"
            data-testid="planner-grocery-weekly-btn"
            onClick={() => onChangeTimeframe('weekly')}
            className={`h-8 rounded-full text-[12px] font-semibold transition-all ${
              timeframe === 'weekly'
                ? 'bg-[#111827] text-white shadow-2xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            Weekly (7 Days)
          </button>
          <button
            type="button"
            data-testid="planner-grocery-monthly-btn"
            onClick={() => onChangeTimeframe('monthly')}
            className={`h-8 rounded-full text-[12px] font-semibold transition-all ${
              timeframe === 'monthly'
                ? 'bg-[#111827] text-white shadow-2xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            Monthly (30 Days)
          </button>
        </div>

        {/* Estimated Budget Summary */}
        <div className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] px-3.5 py-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold text-[#6B7280]">
              Estimated {timeframe === 'weekly' ? '7-Day' : '30-Day'} Local Budget ({summary.cityLabel})
            </p>
            <p
              data-testid="planner-grocery-budget-total"
              className="font-display font-extrabold text-[22px] text-[#111827] tabular-nums leading-tight mt-0.5"
            >
              ₹{summary.totalEstimatedInr.toLocaleString('en-IN')}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-bold whitespace-nowrap shrink-0">
            {summary.items.length} essentials
          </span>
        </div>

        {/* Primary Smart Buy List Actions */}
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            data-testid="planner-grocery-add-all-btn"
            onClick={onAddAllToBuyList}
            className="w-full h-10 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-[#34D399]" />
            <span>Add All {summary.items.length} Items to Smart Buy List</span>
          </button>

          <button
            type="button"
            data-testid="planner-open-buy-list-btn"
            onClick={onOpenSmartBuyList}
            className="w-full h-9 rounded-full bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] text-[#111827] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>Open Smart Buy List &amp; Local Shops ({buyListCount})</span>
          </button>
        </div>
      </div>

      {/* Categorized Grocery Items */}
      {categories.map((category) => {
        const catItems = summary.items.filter((i) => i.category === category);
        return (
          <div
            key={category}
            className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-2.5"
          >
            <h3 className="font-display font-bold text-[13.5px] text-[#111827]">{category}</h3>
            <div className="divide-y divide-[#F3F4F6]">
              {catItems.map((item) => {
                const isAdded = addedIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#111827] leading-snug">
                        {item.name}
                      </p>
                      <p className="text-[11.5px] text-[#6B7280] font-mono tabular-nums mt-0.5">
                        {item.quantityLabel} · {item.unitRateNote} ·{' '}
                        <strong className="text-[#111827]">₹{item.estimatedInr}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddSingleItem(item)}
                      className={`h-8 px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors ${
                        isAdded
                          ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46]'
                          : 'bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] hover:bg-[#111827] hover:text-white'
                      }`}
                    >
                      {isAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                      <span>{isAdded ? 'Added' : 'Buy'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}

interface FamilyMealPlannerPanelProps {
  blueprints: FamilyThaliBlueprint[];
  onApplyFamilyPlan: () => void;
  onSendPlanIngredientsToBuyList: () => void;
}

export function FamilyMealPlannerPanel({
  blueprints,
  onApplyFamilyPlan,
  onSendPlanIngredientsToBuyList,
}: FamilyMealPlannerPanelProps) {
  return (
    <section
      aria-label="Family meal planner for kids, adults, and elders"
      data-testid="planner-family-panel"
      className="space-y-3"
    >
      <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <span className="w-9 h-9 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-display font-bold text-[15.5px] text-[#111827]">
              Family Meal Planner (One Kitchen, All Ages)
            </h2>
            <p className="text-[12px] text-[#6B7280] leading-relaxed mt-0.5">
              Shared Indian home-cooked thali ideas that serve kids, working adults, and elders
              from one base pot with simple plate-level adjustments.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            data-testid="planner-apply-family-btn"
            onClick={onApplyFamilyPlan}
            className="w-full h-10 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12.5px] font-semibold transition-colors"
          >
            Apply Family Whole-Food Plan to 7 Days
          </button>

          <button
            type="button"
            data-testid="send-plan-ingredients-family-btn"
            onClick={onSendPlanIngredientsToBuyList}
            className="w-full h-9 rounded-full bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] text-[#111827] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#059669]" />
            <span>Send Plan Ingredients to Smart Buy List</span>
          </button>
        </div>
      </div>

      {/* Smart Family Plate Method Science Card */}
      <SmartFamilyPlateCard />

      {blueprints.map((card) => (
        <article
          key={card.id}
          className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
        >
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-bold text-[#111827]">
              {card.mealSlot}
            </span>
            <h3 className="font-display font-bold text-[14.5px] text-[#111827] mt-1.5 leading-snug">
              {card.sharedBaseDish}
            </h3>
            <p className="text-[11.5px] text-[#6B7280]">{card.hindiSubtitle}</p>
          </div>

          <div className="space-y-2 text-[12px]">
            <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2">
              <span className="font-bold text-[#111827]">Kids &amp; Teens: </span>
              <span className="text-[#374151]">{card.kidsAdaptation}</span>
            </div>
            <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2">
              <span className="font-bold text-[#111827]">Working Adults: </span>
              <span className="text-[#374151]">{card.adultsAdaptation}</span>
            </div>
            <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2">
              <span className="font-bold text-[#111827]">Elders (55+): </span>
              <span className="text-[#374151]">{card.eldersAdaptation}</span>
            </div>
          </div>

          <p className="text-[11.5px] text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl px-3 py-2">
            {card.sharedNutritionNote}
          </p>
        </article>
      ))}
    </section>
  );
}

interface HealthyAgeingEducationPanelProps {
  guide: HealthyAgeingEducationGuide;
  onApplyAgeingPlan: () => void;
}

export function HealthyAgeingEducationPanel({
  guide,
  onApplyAgeingPlan,
}: HealthyAgeingEducationPanelProps) {
  return (
    <section
      aria-label="Healthy Ageing 55+ Meal Education"
      data-testid="planner-ageing-panel"
      className="space-y-3"
    >
      <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <span className="w-9 h-9 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
            <Heart className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-display font-bold text-[15.5px] text-[#111827]">
              {guide.headline}
            </h2>
            <p className="text-[12px] text-[#6B7280] leading-relaxed mt-0.5">{guide.subheadline}</p>
          </div>
        </div>

        <button
          type="button"
          data-testid="planner-apply-ageing-btn"
          onClick={onApplyAgeingPlan}
          className="w-full h-10 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12.5px] font-semibold transition-colors"
        >
          Apply Healthy Ageing (55+) Plan to 7 Days
        </button>
      </div>

      {/* Healthy Ageing Science Quick Cards (Soft foods, Muscle loss, Calcium/Vit D, Hydration, Low Salt/Sugar) */}
      <HealthyAgeingQuickEducationCards />

      {/* 4 Core Pillars */}
      {guide.pillars.map((pillar) => (
        <article
          key={pillar.id}
          className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-2.5"
        >
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display font-bold text-[14px] text-[#111827]">{pillar.title}</h3>
              <p className="text-[12px] text-[#4B5563] mt-0.5">{pillar.whyItMatters}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {pillar.indianWholeFoods.map((food) => (
              <span
                key={food}
                className="px-2.5 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[11px] font-medium text-[#111827]"
              >
                {food}
              </span>
            ))}
          </div>

          <p className="text-[11.5px] text-[#374151] bg-[#F8F9FA] rounded-xl px-3 py-2">
            <strong className="text-[#111827]">Daily Habit:</strong> {pillar.dailyHabitTip}
          </p>
        </article>
      ))}

      {/* Gentle 6-Slot Sample Day */}
      <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-2.5">
        <h3 className="font-display font-bold text-[14px] text-[#111827]">
          Sample Gentle Day for 55+ Adults
        </h3>
        <div className="divide-y divide-[#F3F4F6]">
          {guide.sampleGentleDay.map((row) => (
            <div key={row.slotTitle} className="py-2 first:pt-0 last:pb-0 space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#111827]">{row.slotTitle}</span>
                <span className="font-mono text-[#6B7280]">{row.timeLabel}</span>
              </div>
              <p className="text-[12.5px] text-[#374151]">{row.meal}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Prominent Educational Non-Medical Disclaimer */}
      <div className="rounded-[22px] bg-[#FFFBEB] border border-[#FDE68A] p-3.5 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
        <p className="text-[11.5px] text-[#78350F] leading-relaxed">{guide.educationalNote}</p>
      </div>
    </section>
  );
}
