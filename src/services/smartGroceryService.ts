import type { AiCoachGroundingSource, IndianCityOption } from '../types/nutriscan';
import type { CityGroceryPriceOverride } from '../utils/affordableProteinEngine';
import type { BudgetDietMode, BudgetFamilySize } from '../utils/cityGroceryBudgetEngine';
import {
  normalizeLiveGroceryPlanResponse,
  normalizeLiveSeasonalResponse,
  type GroceryPlanDuration,
  type SeasonalFoodGuideResult,
  type SmartGroceryPlanResult,
} from '../utils/smartGroceryPlannerEngine';

export interface LiveSmartGroceryPlanResponse {
  plan: SmartGroceryPlanResult;
  grounded: boolean;
  sources: AiCoachGroundingSource[];
}

export async function requestLiveSmartGroceryPlan(params: {
  duration: GroceryPlanDuration;
  city: IndianCityOption;
  householdSize: BudgetFamilySize;
  householdLabel: string;
  dietType: BudgetDietMode;
  targetBudgetInr: number;
  communityPrices: Record<string, CityGroceryPriceOverride>;
  baselinePlan: SmartGroceryPlanResult;
}): Promise<LiveSmartGroceryPlanResponse> {
  const communitySummaryEntries = Object.values(params.communityPrices)
    .slice(0, 6)
    .map((c) => `${c.itemId}: ₹${Math.round(c.pricePer100Inr)}/100g`);

  const res = await fetch('/api/smart-grocery-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      duration: params.duration,
      city: params.city.city,
      state: params.city.state,
      season: params.baselinePlan.season,
      householdSize: params.householdSize,
      householdLabel: params.householdLabel,
      dietType: params.dietType,
      targetBudgetInr: params.targetBudgetInr,
      communityRatesSummary: communitySummaryEntries.join(', '),
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    plan?: unknown;
    grounded?: boolean;
    sources?: AiCoachGroundingSource[];
    error?: string;
  };

  if (!res.ok) {
    throw new Error(
      payload.error || 'Unable to generate live AI grocery plan right now. Please retry.',
    );
  }

  return {
    plan: normalizeLiveGroceryPlanResponse(payload.plan, params.baselinePlan),
    grounded: Boolean(payload.grounded),
    sources: Array.isArray(payload.sources) ? payload.sources.slice(0, 4) : [],
  };
}

export interface LiveSeasonalFoodsResponse {
  seasonal: SeasonalFoodGuideResult;
  grounded: boolean;
  sources: AiCoachGroundingSource[];
}

export async function requestLiveSeasonalFoods(params: {
  city: IndianCityOption;
  baselineSeasonal: SeasonalFoodGuideResult;
}): Promise<LiveSeasonalFoodsResponse> {
  const res = await fetch('/api/seasonal-foods', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      city: params.city.city,
      state: params.city.state,
      season: params.baselineSeasonal.season,
      monthLabel: params.baselineSeasonal.monthLabel,
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    seasonal?: unknown;
    grounded?: boolean;
    sources?: AiCoachGroundingSource[];
    error?: string;
  };

  if (!res.ok) {
    throw new Error(
      payload.error || 'Unable to refresh live seasonal picks right now. Please retry.',
    );
  }

  return {
    seasonal: normalizeLiveSeasonalResponse(payload.seasonal, params.baselineSeasonal),
    grounded: Boolean(payload.grounded),
    sources: Array.isArray(payload.sources) ? payload.sources.slice(0, 4) : [],
  };
}
