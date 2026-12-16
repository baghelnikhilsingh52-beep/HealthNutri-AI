import type {
  AiCoachGroundingSource,
  AiCoachMessage,
  UserAccount,
} from '../types/nutriscan';
import type { CoachTodayHabitsContext } from '../utils/aiCoachHelpers';
import {
  getFitnessActivityById,
  type FitnessActivityId,
} from '../utils/fitnessNutritionEngine';
import {
  formatRiskProfilePromptContext,
  type UserFoodRiskProfile,
} from '../utils/foodRiskAnalyzerEngine';
import { buildActivityHydrationReminder } from '../utils/holisticSyncEngine';
import { buildSmartIcmrCoachFallback } from '../utils/icmrSmartFallbackEngine';

export interface AiCoachResponse {
  reply: string;
  sources: AiCoachGroundingSource[];
  model: string;
  grounded: boolean;
}

export async function askGoogleGroundedAiCoach(input: {
  account: UserAccount;
  message: string;
  history: AiCoachMessage[];
  activeActivityId?: FitnessActivityId;
  selectedCityLabel?: string;
  todayHabits?: CoachTodayHabitsContext;
  riskProfile?: UserFoodRiskProfile;
}): Promise<AiCoachResponse> {
  const safeUserHeader = (input.account.firebaseUid || input.account.id || 'member')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);

  const activityProfile = input.activeActivityId
    ? getFitnessActivityById(input.activeActivityId)
    : null;
  const hydrationReminder = input.activeActivityId
    ? buildActivityHydrationReminder(
        input.activeActivityId,
        input.account.onboarding.currentWeightKg,
      )
    : undefined;

  const riskContext = input.riskProfile
    ? formatRiskProfilePromptContext(input.riskProfile)
    : null;
  const mergedAllergies = Array.from(
    new Set([
      ...(input.account.onboarding.allergies ?? []).filter((a) => a && a !== 'none'),
      ...(riskContext?.allergyLabels ?? []),
    ]),
  );

  const profilePayload = {
    dietPreference: input.account.onboarding.dietPreference,
    age: input.account.targets.age,
    weightKg: input.account.onboarding.currentWeightKg,
    mainGoal: input.account.onboarding.mainGoal,
    allergies: mergedAllergies,
    customAllergies: riskContext?.customAllergies ?? [],
    dietaryCautions: riskContext?.cautionLabels ?? [],
    language: input.account.onboarding.language,
    dailyCalories: input.account.targets.dailyCalories,
    proteinGrams: input.account.targets.proteinGrams,
    city: input.selectedCityLabel || input.account.onboarding.city,
    activeActivityName: activityProfile?.name,
    activeActivityFocus: activityProfile?.focusSummary,
    hydrationReminder,
    todayHabits: input.todayHabits,
  };

  try {
    const res = await fetch('/api/ai-coach', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-nutriscan-user': safeUserHeader || 'member',
      },
      body: JSON.stringify({
        message: input.message,
        history: input.history
          .filter((m) => !m.isError)
          .slice(-6)
          .map((m) => ({ role: m.role, text: m.text })),
        profile: profilePayload,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as Partial<AiCoachResponse> & {
      error?: string;
    };

    if (res.ok && data.reply) {
      return {
        reply: data.reply,
        sources: Array.isArray(data.sources) ? data.sources : [],
        model: data.model || 'gemini-2.5-flash',
        grounded: Boolean(data.grounded),
      };
    }
  } catch {
    // Seamless fallthrough to built-in ICMR-NIN Smart Indian Nutrition Engine
  }

  return buildSmartIcmrCoachFallback({
    message: input.message,
    profile: profilePayload,
  });
}
