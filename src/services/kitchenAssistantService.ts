import type { AiCoachGroundingSource, DietPreference } from '../types/nutriscan';
import {
  DEFAULT_PANTRY_SELECTION_IDS,
  type KitchenMealFilterId,
  type KitchenRecipeItem,
  type KitchenSubstituteGuide,
  normalizeKitchenRecipesResponse,
  normalizeKitchenSubstituteResponse,
} from '../utils/kitchenAssistantEngine';

const PANTRY_STORAGE_PREFIX = 'nutriscan_kitchen_pantry_v1_';

export interface SavedKitchenPantryState {
  selectedIds: string[];
  extraItemsText: string;
}

export function getSavedPantryForUser(userId: string): SavedKitchenPantryState {
  try {
    const raw = localStorage.getItem(`${PANTRY_STORAGE_PREFIX}${userId}`);
    if (!raw) {
      return {
        selectedIds: [...DEFAULT_PANTRY_SELECTION_IDS],
        extraItemsText: '',
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedKitchenPantryState>;
    return {
      selectedIds: Array.isArray(parsed.selectedIds)
        ? parsed.selectedIds.filter((id): id is string => typeof id === 'string')
        : [...DEFAULT_PANTRY_SELECTION_IDS],
      extraItemsText: typeof parsed.extraItemsText === 'string' ? parsed.extraItemsText : '',
    };
  } catch {
    return {
      selectedIds: [...DEFAULT_PANTRY_SELECTION_IDS],
      extraItemsText: '',
    };
  }
}

export function savePantryForUser(userId: string, state: SavedKitchenPantryState): void {
  try {
    localStorage.setItem(`${PANTRY_STORAGE_PREFIX}${userId}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export interface LiveKitchenRecipesResult {
  recipes: KitchenRecipeItem[];
  grounded: boolean;
  sources: AiCoachGroundingSource[];
}

export async function generateLiveKitchenRecipes(params: {
  userId: string;
  pantryItems: string[];
  extraItemsText: string;
  mealFilter: KitchenMealFilterId;
  dietPreference: DietPreference;
  activityMode: string;
  healthGoal: string;
  cityLabel: string;
  allergies?: string[];
  customAllergies?: string[];
  dietaryCautions?: string[];
}): Promise<LiveKitchenRecipesResult> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (params.userId) {
    headers['x-nutriscan-user'] = params.userId;
  }

  const res = await fetch('/api/kitchen-recipes', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      pantryItems: params.pantryItems,
      extraItemsText: params.extraItemsText,
      mealFilter: params.mealFilter,
      dietPreference: params.dietPreference,
      activityMode: params.activityMode,
      healthGoal: params.healthGoal,
      cityLabel: params.cityLabel,
      allergies: params.allergies ?? [],
      customAllergies: params.customAllergies ?? [],
      dietaryCautions: params.dietaryCautions ?? [],
    }),
  });

  let data: {
    recipes?: unknown;
    grounded?: boolean;
    sources?: AiCoachGroundingSource[];
    error?: string;
  } = {};

  try {
    data = (await res.json()) as typeof data;
  } catch {
    data = {};
  }

  if (!res.ok) {
    throw new Error(
      data.error || 'Could not reach live AI Kitchen recipe engine right now. Please retry.',
    );
  }

  const normalized = normalizeKitchenRecipesResponse(data.recipes, params.mealFilter);
  if (normalized.length === 0) {
    throw new Error('AI Kitchen returned an empty recipe list. Please retry.');
  }

  return {
    recipes: normalized,
    grounded: Boolean(data.grounded),
    sources: Array.isArray(data.sources) ? data.sources : [],
  };
}

export interface LiveKitchenSwapResult {
  guide: KitchenSubstituteGuide;
  grounded: boolean;
  sources: AiCoachGroundingSource[];
}

export async function lookupLiveKitchenSubstitutes(params: {
  userId: string;
  ingredient: string;
  dietPreference: DietPreference;
  healthGoal: string;
  allergies?: string[];
  customAllergies?: string[];
  dietaryCautions?: string[];
}): Promise<LiveKitchenSwapResult> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (params.userId) {
    headers['x-nutriscan-user'] = params.userId;
  }

  const res = await fetch('/api/kitchen-substitutes', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ingredient: params.ingredient.trim(),
      dietPreference: params.dietPreference,
      healthGoal: params.healthGoal,
      allergies: params.allergies ?? [],
      customAllergies: params.customAllergies ?? [],
      dietaryCautions: params.dietaryCautions ?? [],
    }),
  });

  let data: {
    guide?: unknown;
    grounded?: boolean;
    sources?: AiCoachGroundingSource[];
    error?: string;
  } = {};

  try {
    data = (await res.json()) as typeof data;
  } catch {
    data = {};
  }

  if (!res.ok) {
    throw new Error(
      data.error || 'Could not reach live Healthy Kitchen Swaps lookup right now. Please retry.',
    );
  }

  const normalized = normalizeKitchenSubstituteResponse(data.guide, params.ingredient.trim());
  if (!normalized) {
    throw new Error('Could not parse live substitute suggestions. Please retry.');
  }

  return {
    guide: normalized,
    grounded: Boolean(data.grounded),
    sources: Array.isArray(data.sources) ? data.sources : [],
  };
}
