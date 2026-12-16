import type { UserAccount } from '../types/nutriscan';
import {
  createDefaultRiskProfile,
  mapRiskAllergiesToOnboarding,
  normalizeLiveFoodRiskAnalysis,
  sanitizeRiskProfile,
  type LiveFoodRiskAnalysis,
  type UserFoodRiskProfile,
} from '../utils/foodRiskAnalyzerEngine';
import {
  fetchFoodRiskProfileFromFirestore,
  syncFoodRiskProfileToFirestore,
} from './firebase';
import { updateAccountOnboardingFields } from './userRegistry';

const STORAGE_KEY_PREFIX = 'nutriscan_food_risk_profile_v1_';

export function loadLocalFoodRiskProfile(account: UserAccount): UserFoodRiskProfile {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${account.id}`);
    if (raw) {
      return sanitizeRiskProfile(JSON.parse(raw) as Partial<UserFoodRiskProfile>);
    }
  } catch {
    // Fall back to onboarding defaults
  }
  return createDefaultRiskProfile(account.onboarding.allergies, account.onboarding.dietPreference);
}

export async function loadSyncedFoodRiskProfile(account: UserAccount): Promise<UserFoodRiskProfile> {
  const local = loadLocalFoodRiskProfile(account);
  const remote = await fetchFoodRiskProfileFromFirestore();
  if (!remote) return local;

  const merged = sanitizeRiskProfile({
    allergies: (remote.allergies as UserFoodRiskProfile['allergies']) ?? local.allergies,
    customAllergies: remote.customAllergies ?? local.customAllergies,
    dietaryCautions:
      (remote.dietaryCautions as UserFoodRiskProfile['dietaryCautions']) ?? local.dietaryCautions,
    updatedAtIso: new Date().toISOString(),
  });

  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${account.id}`, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }

  return merged;
}

export async function saveFoodRiskProfile(
  account: UserAccount,
  profile: UserFoodRiskProfile,
): Promise<{
  savedProfile: UserFoodRiskProfile;
  syncedToFirestore: boolean;
  updatedAccount: UserAccount | null;
}> {
  const clean = sanitizeRiskProfile({
    ...profile,
    updatedAtIso: new Date().toISOString(),
  });

  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${account.id}`, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors
  }

  // Keep onboarding.allergies synchronized so AI Coach & Meal Planner immediately honor updates
  const syncedOnboardingAllergies = mapRiskAllergiesToOnboarding(clean.allergies);
  const updatedAccount = updateAccountOnboardingFields(account.id, {
    onboarding: { allergies: syncedOnboardingAllergies },
  });

  const syncedToFirestore = await syncFoodRiskProfileToFirestore(updatedAccount ?? account, {
    allergies: clean.allergies,
    customAllergies: clean.customAllergies,
    dietaryCautions: clean.dietaryCautions,
  });

  return {
    savedProfile: clean,
    syncedToFirestore,
    updatedAccount,
  };
}

export async function analyzeLiveFoodRisks(params: {
  account: UserAccount;
  foodQuery: string;
  riskProfile: UserFoodRiskProfile;
}): Promise<LiveFoodRiskAnalysis> {
  const res = await fetch('/api/food-risk-analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-nutriscan-user': params.account.id,
    },
    body: JSON.stringify({
      foodQuery: params.foodQuery.trim(),
      dietPreference: params.account.onboarding.dietPreference,
      allergies: params.riskProfile.allergies,
      customAllergies: params.riskProfile.customAllergies,
      dietaryCautions: params.riskProfile.dietaryCautions,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    analysis?: unknown;
    sources?: Array<{ title: string; uri: string }>;
    model?: string;
    error?: string;
  };

  if (!res.ok) {
    throw new Error(
      data.error || 'Could not analyze food risks right now — please check connection or retry.',
    );
  }

  return normalizeLiveFoodRiskAnalysis(
    data.analysis,
    params.foodQuery,
    Array.isArray(data.sources) ? data.sources : [],
    data.model,
  );
}
