import type { OnboardingData } from '../types/nutriscan';
import {
  FITNESS_ACTIVITY_PROFILES,
  resolveDefaultActivityFromOnboarding,
  type FitnessActivityId,
} from '../utils/fitnessNutritionEngine';

const FITNESS_ACTIVITY_KEY_PREFIX = 'nutriscan_fitness_activity_v1_';

const VALID_IDS = new Set<FitnessActivityId>(FITNESS_ACTIVITY_PROFILES.map((p) => p.id));

export function getSavedFitnessActivityForUser(
  userId: string,
  onboarding?: Pick<OnboardingData, 'exercises' | 'activityLevel'>,
): FitnessActivityId {
  try {
    const raw = localStorage.getItem(`${FITNESS_ACTIVITY_KEY_PREFIX}${userId}`);
    if (raw && VALID_IDS.has(raw as FitnessActivityId)) {
      return raw as FitnessActivityId;
    }
  } catch {
    // Ignore storage read issues
  }
  return resolveDefaultActivityFromOnboarding(onboarding);
}

export function saveFitnessActivityForUser(
  userId: string,
  activityId: FitnessActivityId,
): FitnessActivityId {
  try {
    localStorage.setItem(`${FITNESS_ACTIVITY_KEY_PREFIX}${userId}`, activityId);
  } catch {
    // Ignore storage write issues
  }
  return activityId;
}
