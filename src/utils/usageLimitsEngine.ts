import { normalizeToPaidTier } from '../config/planConfig';
import type {
  PaidPlanId,
  PlanTier,
  UsageCounterKey,
  UserUsageRecord,
} from '../types/nutriscan';

export interface TierUsageLimits {
  tierId: PaidPlanId;
  scansUsed: number;
  aiQuestionsUsed: number;
  encyclopediaItemsOpened: number;
  localShopsUsed: number;
  onlineShopsUsed: number;
  bodyChecksUsed: number;
  mealSlotsUsed: number;
  reportsUsed: number;
  fitnessChecksUsed: number;
  aiKitchenUsed: number;
  habitsSelectedCount: number;
  groupsJoinedCount: number;
  progressPhotosCount: number;
  micronutrientsActiveMinutes: number; // Infinity = 24/7 Always Active
  analyticsActiveMinutes: number; // BMI / Weekly Energy / Avg Calories (Infinity = 24/7)
}

export const TIER_USAGE_LIMITS: Record<PaidPlanId, TierUsageLimits> = {
  starter: {
    tierId: 'starter',
    scansUsed: 3,
    aiQuestionsUsed: 3,
    encyclopediaItemsOpened: 6,
    localShopsUsed: 1,
    onlineShopsUsed: 0,
    bodyChecksUsed: 3,
    mealSlotsUsed: 2,
    reportsUsed: 0,
    fitnessChecksUsed: 0,
    aiKitchenUsed: 0,
    habitsSelectedCount: 4,
    groupsJoinedCount: 2,
    progressPhotosCount: 2,
    micronutrientsActiveMinutes: 60, // 1 hour/day
    analyticsActiveMinutes: 480, // 8 hours/day
  },
  plus: {
    tierId: 'plus',
    scansUsed: 5,
    aiQuestionsUsed: 5,
    encyclopediaItemsOpened: 9,
    localShopsUsed: 2,
    onlineShopsUsed: 1,
    bodyChecksUsed: 7,
    mealSlotsUsed: 3,
    reportsUsed: 2,
    fitnessChecksUsed: 4,
    aiKitchenUsed: 1,
    habitsSelectedCount: 7,
    groupsJoinedCount: 4,
    progressPhotosCount: 4,
    micronutrientsActiveMinutes: 180, // 3 hours/day
    analyticsActiveMinutes: 600, // 10 hours/day
  },
  pro: {
    tierId: 'pro',
    scansUsed: 15,
    aiQuestionsUsed: 15,
    encyclopediaItemsOpened: 25,
    localShopsUsed: 5,
    onlineShopsUsed: 5,
    bodyChecksUsed: 20,
    mealSlotsUsed: 6,
    reportsUsed: 10,
    fitnessChecksUsed: 15,
    aiKitchenUsed: 5,
    habitsSelectedCount: 9,
    groupsJoinedCount: 10,
    progressPhotosCount: 20,
    micronutrientsActiveMinutes: Number.POSITIVE_INFINITY, // 24/7 Always Active
    analyticsActiveMinutes: Number.POSITIVE_INFINITY, // 24/7 Always Active
  },
  elite: {
    tierId: 'elite',
    scansUsed: Number.POSITIVE_INFINITY,
    aiQuestionsUsed: Number.POSITIVE_INFINITY,
    encyclopediaItemsOpened: Number.POSITIVE_INFINITY,
    localShopsUsed: Number.POSITIVE_INFINITY,
    onlineShopsUsed: Number.POSITIVE_INFINITY,
    bodyChecksUsed: Number.POSITIVE_INFINITY,
    mealSlotsUsed: Number.POSITIVE_INFINITY,
    reportsUsed: Number.POSITIVE_INFINITY,
    fitnessChecksUsed: Number.POSITIVE_INFINITY,
    aiKitchenUsed: Number.POSITIVE_INFINITY,
    habitsSelectedCount: Number.POSITIVE_INFINITY,
    groupsJoinedCount: Number.POSITIVE_INFINITY,
    progressPhotosCount: Number.POSITIVE_INFINITY,
    micronutrientsActiveMinutes: Number.POSITIVE_INFINITY,
    analyticsActiveMinutes: Number.POSITIVE_INFINITY,
  },
};

export function getIstDateKey(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) {
      return `${y}-${m}-${d}`;
    }
  } catch {
    // Fallback to explicit IST offset (+05:30)
  }
  const istDate = new Date(date.getTime() + 330 * 60_000);
  const y = istDate.getUTCFullYear();
  const m = String(istDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(istDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyUsageRecord(
  uid: string,
  dateKey: string,
  nowIso: string = new Date().toISOString(),
): UserUsageRecord {
  return {
    uid,
    dateKey,
    scansUsed: 0,
    aiQuestionsUsed: 0,
    encyclopediaItemsOpened: 0,
    localShopsUsed: 0,
    onlineShopsUsed: 0,
    bodyChecksUsed: 0,
    mealSlotsUsed: 0,
    reportsUsed: 0,
    fitnessChecksUsed: 0,
    aiKitchenUsed: 0,
    habitsSelectedCount: 0,
    groupsJoinedCount: 0,
    progressPhotosCount: 0,
    micronutrientsFirstOpenedAt: null,
    analyticsFirstOpenedAt: null,
    updatedAtIso: nowIso,
  };
}

export function getUsageLimitsForTier(tier: PlanTier): TierUsageLimits {
  return TIER_USAGE_LIMITS[normalizeToPaidTier(tier)];
}

export function getCounterRemaining(
  usage: UserUsageRecord,
  tier: PlanTier,
  key: UsageCounterKey,
): {
  used: number;
  limit: number;
  remaining: number;
  isUnlimited: boolean;
  isReached: boolean;
  badgeText: string;
} {
  const limits = getUsageLimitsForTier(tier);
  const used = Math.max(0, Math.floor(usage[key] ?? 0));
  const limit = limits[key];
  const isUnlimited = !Number.isFinite(limit);
  if (isUnlimited) {
    return {
      used,
      limit,
      remaining: Number.POSITIVE_INFINITY,
      isUnlimited: true,
      isReached: false,
      badgeText: 'Unlimited',
    };
  }
  const remaining = Math.max(0, limit - used);
  return {
    used,
    limit,
    remaining,
    isUnlimited: false,
    isReached: used >= limit,
    badgeText: `${remaining}/${limit} left`,
  };
}

export function formatCounterQuotaLabel(
  usage: UserUsageRecord,
  tier: PlanTier,
  key: UsageCounterKey,
  unitWord: string,
): string {
  const status = getCounterRemaining(usage, tier, key);
  if (status.isUnlimited) return `Unlimited ${unitWord}`;
  if (status.limit === 0) return `Locked · Upgrade for ${unitWord}`;
  return `${status.remaining}/${status.limit} ${unitWord} left today`;
}

export interface TimedWindowStatus {
  isUnlimited: boolean;
  isStarted: boolean;
  isExpired: boolean;
  isBlurred: boolean;
  totalMinutesAllowed: number;
  remainingMinutes: number;
  badgeText: string;
  expiresDescription: string;
}

export function formatRemainingDurationShort(totalMinutes: number): string {
  const mins = Math.max(0, Math.ceil(totalMinutes));
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
  }
  return `${mins}m`;
}

export function evaluateTimedWindow(
  firstOpenedAtIso: string | null | undefined,
  allowedMinutes: number,
  nowMs: number = Date.now(),
): TimedWindowStatus {
  if (!Number.isFinite(allowedMinutes)) {
    return {
      isUnlimited: true,
      isStarted: true,
      isExpired: false,
      isBlurred: false,
      totalMinutesAllowed: Number.POSITIVE_INFINITY,
      remainingMinutes: Number.POSITIVE_INFINITY,
      badgeText: '24/7 Active',
      expiresDescription: '24/7 Always Active (No Blur)',
    };
  }

  const windowHoursLabel =
    allowedMinutes >= 60 && allowedMinutes % 60 === 0
      ? `${allowedMinutes / 60} ${allowedMinutes === 60 ? 'hr' : 'hrs'}/day`
      : `${allowedMinutes}m/day`;

  if (!firstOpenedAtIso) {
    return {
      isUnlimited: false,
      isStarted: false,
      isExpired: false,
      isBlurred: false,
      totalMinutesAllowed: allowedMinutes,
      remainingMinutes: allowedMinutes,
      badgeText: `Active: ${formatRemainingDurationShort(allowedMinutes)}/day`,
      expiresDescription: `Active ${windowHoursLabel} from first view`,
    };
  }

  const openedMs = new Date(firstOpenedAtIso).getTime();
  if (Number.isNaN(openedMs)) {
    return {
      isUnlimited: false,
      isStarted: false,
      isExpired: false,
      isBlurred: false,
      totalMinutesAllowed: allowedMinutes,
      remainingMinutes: allowedMinutes,
      badgeText: `Active: ${formatRemainingDurationShort(allowedMinutes)}/day`,
      expiresDescription: `Active ${windowHoursLabel} from first view`,
    };
  }

  const elapsedMin = Math.max(0, (nowMs - openedMs) / 60_000);
  const remainingMinutes = Math.max(0, allowedMinutes - elapsedMin);
  const isExpired = elapsedMin >= allowedMinutes;

  if (isExpired) {
    return {
      isUnlimited: false,
      isStarted: true,
      isExpired: true,
      isBlurred: true,
      totalMinutesAllowed: allowedMinutes,
      remainingMinutes: 0,
      badgeText: 'Daily time ended',
      expiresDescription: `${windowHoursLabel} viewing window finished today`,
    };
  }

  return {
    isUnlimited: false,
    isStarted: true,
    isExpired: false,
    isBlurred: false,
    totalMinutesAllowed: allowedMinutes,
    remainingMinutes,
    badgeText: `Active: ${formatRemainingDurationShort(remainingMinutes)} left today`,
    expiresDescription: `${formatRemainingDurationShort(remainingMinutes)} remaining today`,
  };
}

export function getMicronutrientsWindowStatus(
  usage: UserUsageRecord,
  tier: PlanTier,
  nowMs: number = Date.now(),
): TimedWindowStatus {
  const limits = getUsageLimitsForTier(tier);
  return evaluateTimedWindow(
    usage.micronutrientsFirstOpenedAt,
    limits.micronutrientsActiveMinutes,
    nowMs,
  );
}

export function getAnalyticsWindowStatus(
  usage: UserUsageRecord,
  tier: PlanTier,
  nowMs: number = Date.now(),
): TimedWindowStatus {
  const limits = getUsageLimitsForTier(tier);
  return evaluateTimedWindow(
    usage.analyticsFirstOpenedAt,
    limits.analyticsActiveMinutes,
    nowMs,
  );
}

export interface PlanComparisonRow {
  feature: string;
  starter: string;
  plus: string;
  pro: string;
  elite: string;
}

export const PLAN_COMPARISON_ROWS: PlanComparisonRow[] = [
  {
    feature: 'AI Food Scans',
    starter: '3 / day',
    plus: '5 / day',
    pro: '15 / day',
    elite: 'Unlimited',
  },
  {
    feature: 'AI Nutrition Qs',
    starter: '3 / day',
    plus: '5 / day',
    pro: '15 / day',
    elite: 'Unlimited',
  },
  {
    feature: 'Food Encyclopedia',
    starter: '6 / day',
    plus: '9 / day',
    pro: '25 / day',
    elite: 'Unlimited',
  },
  {
    feature: 'Local & Online Grocery',
    starter: '1 local · 0 online',
    plus: '2 local · 1 online',
    pro: '5 local · 5 online',
    elite: 'Unlimited',
  },
  {
    feature: 'Body Impact (A–H)',
    starter: '3 / day',
    plus: '7 / day',
    pro: '20 / day',
    elite: 'Unlimited',
  },
  {
    feature: 'Meal Planner & Alarms',
    starter: '2 slots / day',
    plus: '3 slots / day',
    pro: '7-Day · 6 alarms',
    elite: 'All 10 · Unlimited',
  },
  {
    feature: 'PDF Reports',
    starter: '—',
    plus: '2 total',
    pro: '10 total',
    elite: 'Unlimited',
  },
  {
    feature: 'Fitness & Activity Checks',
    starter: '—',
    plus: '4 / day',
    pro: '15 / day',
    elite: 'All 10 Unlimited',
  },
  {
    feature: 'AI Kitchen Recipes',
    starter: '—',
    plus: '1 / day',
    pro: '5 / day',
    elite: 'Unlimited',
  },
  {
    feature: 'Habit Tracker',
    starter: '4 items',
    plus: '7 items',
    pro: 'All 9 + AI Swaps',
    elite: 'All 9 + Clock',
  },
  {
    feature: 'Groups & Progress Photos',
    starter: '2 Groups · 2 Photos',
    plus: '4 Groups · 4 Photos',
    pro: '10 Groups · 20 Photos',
    elite: 'Unlimited',
  },
  {
    feature: 'Daily Micronutrients Timer',
    starter: '1 hr / day (blur)',
    plus: '3 hrs / day (blur)',
    pro: '24/7 No Blur',
    elite: '24/7 No Blur',
  },
  {
    feature: 'BMI / Energy / Avg Calories',
    starter: '8 hrs / day (blur)',
    plus: '10 hrs / day (blur)',
    pro: '24/7 No Blur',
    elite: '24/7 No Blur',
  },
];

export function canAccessPlannerMode(
  tier: PlanTier,
  modeId: string,
): {
  allowed: boolean;
  requiredTier: 'starter' | 'pro' | 'elite';
  reason?: string;
} {
  if (tier === 'trial_expired') {
    return {
      allowed: false,
      requiredTier: 'starter',
      reason:
        'Your 4-day Elite free trial has ended. Choose Starter (₹300), Plus (₹500), Pro (₹3,000), or Elite (₹4,500) to continue using AI Meal Planner.',
    };
  }
  const paidTier = normalizeToPaidTier(tier);
  if (modeId === 'daily') {
    return { allowed: true, requiredTier: 'starter' };
  }
  if (modeId === 'weekly' || modeId === 'monthly') {
    if (paidTier === 'pro' || paidTier === 'elite') {
      return { allowed: true, requiredTier: 'pro' };
    }
    return {
      allowed: false,
      requiredTier: 'pro',
      reason:
        'Full 7-Day Weekly & 4-Week Monthly Meal Planners unlock on Pro (₹3,000/yr) and Elite (₹4,500/yr).',
    };
  }
  if (paidTier === 'elite') {
    return { allowed: true, requiredTier: 'elite' };
  }
  return {
    allowed: false,
    requiredTier: 'elite',
    reason:
      'All 10 Specialized Planners (Grocery, Yoga, Gym, Veg, Non-Veg, Family & Healthy Ageing) with unlimited slots unlock on Elite (₹4,500/yr).',
  };
}

export function getPlannerMaxAlarmsForTier(tier: PlanTier): number {
  if (tier === 'trial_expired') return 0;
  return getUsageLimitsForTier(tier).mealSlotsUsed;
}

export function canStepHabitCounter(
  currentActiveHabits: number,
  currentValue: number,
  delta: number,
  tier: PlanTier,
): { allowed: boolean; limit: number; reason?: string } {
  if (delta <= 0) {
    return { allowed: true, limit: getUsageLimitsForTier(tier).habitsSelectedCount };
  }
  if (tier === 'trial_expired') {
    return {
      allowed: false,
      limit: 0,
      reason:
        'Your 4-day Elite free trial has ended. Choose Starter (₹300) or higher to track daily Indian habits.',
    };
  }
  const limit = getUsageLimitsForTier(tier).habitsSelectedCount;
  if (currentValue === 0 && currentActiveHabits >= limit) {
    const paidTier = normalizeToPaidTier(tier);
    const upgradeHint =
      paidTier === 'starter'
        ? 'Plus (₹500) unlocks 7 habits, and Pro (₹3,000) / Elite (₹4,500) unlock all 9 habits + AI Swaps.'
        : 'Pro (₹3,000) & Elite (₹4,500) unlock all 9 daily habits + AI Swaps.';
    return {
      allowed: false,
      limit,
      reason: `Your current plan allows tracking up to ${limit} habits per day. ${upgradeHint}`,
    };
  }
  return { allowed: true, limit };
}

export function countActiveHabitsInLog(log: {
  teaCups: number;
  addedSugarTsp: number;
  coffeeCups: number;
  biscuitsCount: number;
  namkeenKatori: number;
  packagedJunkPackets: number;
  waterGlasses: number;
  fruitsServings: number;
  vegetablesKatori: number;
}): number {
  return [
    log.teaCups > 0,
    log.addedSugarTsp > 0,
    log.coffeeCups > 0,
    log.biscuitsCount > 0,
    log.namkeenKatori > 0,
    log.packagedJunkPackets > 0,
    log.waterGlasses > 0,
    log.fruitsServings > 0,
    log.vegetablesKatori > 0,
  ].filter(Boolean).length;
}

