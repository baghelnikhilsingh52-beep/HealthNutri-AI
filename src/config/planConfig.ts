import type { PaidPlanId, PlanTier, SubscriptionState } from '../types/nutriscan';

export const ADMIN_EMAIL = 'nikhilbaghel656@gmail.com';
export const TRIAL_DURATION_DAYS = 4;

export type FeatureKey =
  | 'ai_food_scanner'
  | 'daily_macro_rings'
  | 'indian_food_search'
  | 'micronutrient_analyzer'
  | 'meal_yoga_planner'
  | 'local_grocery_intelligence'
  | 'pdf_report'
  | 'fitness_nutrition'
  | 'ai_kitchen'
  | 'unlimited_scans';

export interface PlanPricingOption {
  id: PaidPlanId;
  name: string;
  shortName: string;
  priceInr: number;
  billingCycle: 'monthly' | 'yearly';
  periodLabel: string;
  tagline: string;
  highlightBadge?: string;
  badgeTone?: 'popular' | 'flagship' | 'neutral';
  featureSummaryLabel: string;
  features: string[];
  ctaLabel: string;
}

export const PLAN_CATALOG: Record<PaidPlanId, PlanPricingOption> = {
  starter: {
    id: 'starter',
    name: 'Starter Plan',
    shortName: 'Starter',
    priceInr: 300,
    billingCycle: 'monthly',
    periodLabel: 'month',
    tagline: 'Essential Daily Nutrition & Smart Limits',
    badgeTone: 'neutral',
    featureSummaryLabel: '3 daily scans · 3 AI Qs · 1h Micronutrients · 8h Analytics',
    features: [
      '3 daily AI Food Scans · 3 daily AI Nutrition questions',
      '6 Food Encyclopedia items/day + 1 local shop contact/day',
      '3 Body Impact checks/day · 2 Meal Planner slots & alarms/day',
      '4 Habit Tracker items · 2 Groups · 2 Progress photos',
      'Daily Micronutrients active 1 hr/day · BMI/Energy/Cal 8 hrs/day',
    ],
    ctaLabel: 'Choose Starter · ₹300',
  },
  plus: {
    id: 'plus',
    name: 'Plus Plan',
    shortName: 'Plus',
    priceInr: 500,
    billingCycle: 'monthly',
    periodLabel: 'month',
    tagline: 'Balanced AI Tools, Reports & Kitchen Swaps',
    badgeTone: 'neutral',
    featureSummaryLabel: '5 daily scans · 5 AI Qs · 2 PDF reports · 3h/10h Analytics',
    features: [
      '5 daily AI Food Scans · 5 daily AI Nutrition questions',
      '9 Encyclopedia items/day + 2 local shops + 1 online grocery link/day',
      '7 Body Impact checks/day · 3 Meal slots & alarms · 2 PDF reports',
      '4 Fitness checks/day · 1 AI Kitchen recipe/day · 7 Habits · 4 Groups · 4 Photos',
      'Daily Micronutrients active 3 hrs/day · BMI/Energy/Cal 10 hrs/day',
    ],
    ctaLabel: 'Choose Plus · ₹500',
  },
  pro: {
    id: 'pro',
    name: 'Pro Plan',
    shortName: 'Pro',
    priceInr: 3000,
    billingCycle: 'yearly',
    periodLabel: 'year',
    tagline: 'Full AI Intelligence & 24/7 No-Blur Analytics',
    highlightBadge: 'Most Popular',
    badgeTone: 'popular',
    featureSummaryLabel: '15 daily scans & AI Qs · Full 7-Day Planner · 24/7 Active',
    features: [
      '15 daily AI Food Scans · 15 daily AI Nutrition questions',
      '25 Encyclopedia items/day + 5 local shops + 5 online grocery links/day',
      '20 Body Impact checks/day · Full 7-Day & Monthly Planner (6 alarms/day)',
      '10 PDF reports · 15 Fitness checks/day · 5 AI Kitchen recipes/day',
      'All 9 Habits + AI Swaps · 10 Groups · 20 Photos · 24/7 Always Active (No Blur)',
    ],
    ctaLabel: 'Choose Pro · ₹3,000',
  },
  elite: {
    id: 'elite',
    name: 'Elite Plan',
    shortName: 'Elite',
    priceInr: 4500,
    billingCycle: 'yearly',
    periodLabel: 'year',
    tagline: 'Unlimited Access Across All 13 Modules',
    highlightBadge: 'Unlimited Flagship',
    badgeTone: 'flagship',
    featureSummaryLabel: 'Unlimited Scans, Planner, AI Kitchen, Groups & 24/7 Analytics',
    features: [
      'Unlimited AI Food Scans & Unlimited AI Nutrition Assistant',
      'Unlimited A–Z Encyclopedia + Local & Online Grocery Intelligence',
      'Unlimited Body Impact (A–P) & All 10 Meal Planners + Unlimited Alarms',
      'Unlimited PDF Reports · All 10 Fitness Profiles · Unlimited AI Kitchen',
      'All 9 Habits + Food Timing Clock · Unlimited Groups & Photos · 24/7 No-Blur',
    ],
    ctaLabel: 'Choose Elite · ₹4,500',
  },
};

export const PLAN_ORDER: PaidPlanId[] = ['starter', 'plus', 'pro', 'elite'];

export interface TierPermissionRule {
  tier: PlanTier;
  displayName: string;
  dailyScanLimit: number;
  allowedFeatures: FeatureKey[];
  isRestricted: boolean;
}

export function normalizeToPaidTier(tier: PlanTier): PaidPlanId {
  if (tier === 'elite' || tier === 'trial_active') return 'elite';
  if (tier === 'pro') return 'pro';
  if (tier === 'plus') return 'plus';
  // 'starter', 'basic', and 'trial_expired' all map to Starter (₹300) baseline limits
  return 'starter';
}

export const TIER_PERMISSIONS: Record<PlanTier, TierPermissionRule> = {
  starter: {
    tier: 'starter',
    displayName: 'Starter Plan (₹300)',
    dailyScanLimit: 3,
    allowedFeatures: [
      'ai_food_scanner',
      'daily_macro_rings',
      'indian_food_search',
      'micronutrient_analyzer',
      'meal_yoga_planner',
      'local_grocery_intelligence',
    ],
    isRestricted: false,
  },
  plus: {
    tier: 'plus',
    displayName: 'Plus Plan (₹500)',
    dailyScanLimit: 5,
    allowedFeatures: [
      'ai_food_scanner',
      'daily_macro_rings',
      'indian_food_search',
      'micronutrient_analyzer',
      'meal_yoga_planner',
      'local_grocery_intelligence',
      'pdf_report',
      'fitness_nutrition',
      'ai_kitchen',
    ],
    isRestricted: false,
  },
  pro: {
    tier: 'pro',
    displayName: 'Pro Plan (₹3,000)',
    dailyScanLimit: 15,
    allowedFeatures: [
      'ai_food_scanner',
      'daily_macro_rings',
      'indian_food_search',
      'micronutrient_analyzer',
      'meal_yoga_planner',
      'local_grocery_intelligence',
      'pdf_report',
      'fitness_nutrition',
      'ai_kitchen',
    ],
    isRestricted: false,
  },
  elite: {
    tier: 'elite',
    displayName: 'Elite Plan (₹4,500)',
    dailyScanLimit: Number.POSITIVE_INFINITY,
    allowedFeatures: [
      'ai_food_scanner',
      'daily_macro_rings',
      'indian_food_search',
      'micronutrient_analyzer',
      'meal_yoga_planner',
      'local_grocery_intelligence',
      'pdf_report',
      'fitness_nutrition',
      'ai_kitchen',
      'unlimited_scans',
    ],
    isRestricted: false,
  },
  basic: {
    tier: 'basic',
    displayName: 'Starter Plan (₹300)',
    dailyScanLimit: 3,
    allowedFeatures: [
      'ai_food_scanner',
      'daily_macro_rings',
      'indian_food_search',
      'micronutrient_analyzer',
      'meal_yoga_planner',
      'local_grocery_intelligence',
    ],
    isRestricted: false,
  },
  trial_active: {
    tier: 'trial_active',
    displayName: '4-Day Elite Free Trial',
    dailyScanLimit: Number.POSITIVE_INFINITY,
    allowedFeatures: [
      'ai_food_scanner',
      'daily_macro_rings',
      'indian_food_search',
      'micronutrient_analyzer',
      'meal_yoga_planner',
      'local_grocery_intelligence',
      'pdf_report',
      'fitness_nutrition',
      'ai_kitchen',
      'unlimited_scans',
    ],
    isRestricted: false,
  },
  trial_expired: {
    tier: 'trial_expired',
    displayName: 'Trial Expired (Limited)',
    dailyScanLimit: 1,
    allowedFeatures: ['daily_macro_rings', 'indian_food_search'],
    isRestricted: true,
  },
};

export function createInitialStarterSubscription(now: Date = new Date()): SubscriptionState {
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    tier: 'starter',
    billingCycle: 'monthly',
    planLabel: 'Starter · ₹300/mo',
    pricePaidInr: 0,
    trialStartedAt: now.toISOString(),
    trialEndsAt: now.toISOString(),
    planActivatedAt: now.toISOString(),
    planExpiresAt: expiresAt.toISOString(),
    paymentMethod: 'Default Starter Tier',
    trialUsed: true,
  };
}

export function createInitialTrialSubscription(now: Date = new Date()): SubscriptionState {
  const trialEnds = new Date(now.getTime() + TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000);
  return {
    tier: 'trial_active',
    billingCycle: 'trial',
    planLabel: '4-Day Elite Free Trial',
    pricePaidInr: 0,
    trialStartedAt: now.toISOString(),
    trialEndsAt: trialEnds.toISOString(),
    planActivatedAt: now.toISOString(),
    planExpiresAt: trialEnds.toISOString(),
    trialUsed: true,
  };
}

export function createPaidSubscription(
  planId: PaidPlanId,
  cycle?: 'monthly' | 'yearly',
  paymentMethod = 'UPI',
  now: Date = new Date(),
): SubscriptionState {
  const plan = PLAN_CATALOG[planId];
  const resolvedCycle = cycle ?? plan.billingCycle;
  const price = plan.priceInr;
  const durationDays = plan.billingCycle === 'yearly' ? 365 : 30;
  const expiresAt = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
  const periodShort = plan.billingCycle === 'yearly' ? 'yr' : 'mo';

  return {
    tier: planId,
    billingCycle: resolvedCycle,
    planLabel: `${plan.shortName} · ₹${price.toLocaleString('en-IN')}/${periodShort}`,
    pricePaidInr: price,
    trialStartedAt: now.toISOString(),
    trialEndsAt: now.toISOString(),
    planActivatedAt: now.toISOString(),
    planExpiresAt: expiresAt.toISOString(),
    paymentMethod,
    trialUsed: true,
  };
}

export function canClaimFreeTrial(
  subscription: SubscriptionState,
  hasChosenPlan: boolean,
  now: Date = new Date(),
): boolean {
  const effectiveTier = resolveEffectiveTier(subscription, now);
  if (
    effectiveTier === 'trial_expired' ||
    effectiveTier === 'basic' ||
    effectiveTier === 'starter' ||
    effectiveTier === 'plus' ||
    effectiveTier === 'pro' ||
    effectiveTier === 'elite'
  ) {
    return false;
  }
  if (subscription.trialUsed === true && hasChosenPlan) {
    return false;
  }
  return true;
}

export function getRemainingTrialDays(
  subscription: SubscriptionState,
  now: Date = new Date(),
): number {
  if (subscription.tier !== 'trial_active') return 0;
  const endMs = new Date(subscription.trialEndsAt).getTime();
  const diffMs = endMs - now.getTime();
  if (Number.isNaN(diffMs) || diffMs <= 0) return 0;
  return Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
}

export function resolveEffectiveTier(
  subscription: SubscriptionState,
  now: Date = new Date(),
): PlanTier {
  if (subscription.tier === 'trial_active') {
    const endMs = new Date(subscription.trialEndsAt).getTime();
    if (!Number.isNaN(endMs) && now.getTime() >= endMs) {
      return 'trial_expired';
    }
    return 'trial_active';
  }
  if (subscription.tier === 'basic') return 'starter';
  return subscription.tier;
}

export interface FeatureAccessResult {
  allowed: boolean;
  effectiveTier: PlanTier;
  remainingScans: number | null;
  reason?: string;
}

export function checkFeatureAccess(
  subscription: SubscriptionState,
  feature: FeatureKey,
  scansUsedToday = 0,
  now: Date = new Date(),
): FeatureAccessResult {
  const effectiveTier = resolveEffectiveTier(subscription, now);
  const rule = TIER_PERMISSIONS[effectiveTier] ?? TIER_PERMISSIONS.starter;

  if (feature === 'ai_food_scanner') {
    if (effectiveTier === 'trial_expired') {
      return {
        allowed: false,
        effectiveTier,
        remainingScans: 0,
        reason: 'Your 4-day Elite free trial has ended. Choose Starter (₹300), Plus (₹500), Pro (₹3,000), or Elite (₹4,500).',
      };
    }
    if (Number.isFinite(rule.dailyScanLimit) && scansUsedToday >= rule.dailyScanLimit) {
      return {
        allowed: false,
        effectiveTier,
        remainingScans: 0,
        reason: `Daily limit of ${rule.dailyScanLimit} AI scans reached on ${rule.displayName}. Upgrade for more daily scans.`,
      };
    }
    return {
      allowed: true,
      effectiveTier,
      remainingScans: Number.isFinite(rule.dailyScanLimit)
        ? Math.max(0, rule.dailyScanLimit - scansUsedToday)
        : null,
    };
  }

  const allowed = rule.allowedFeatures.includes(feature);
  return {
    allowed,
    effectiveTier,
    remainingScans: Number.isFinite(rule.dailyScanLimit)
      ? Math.max(0, rule.dailyScanLimit - scansUsedToday)
      : null,
    reason: allowed
      ? undefined
      : effectiveTier === 'trial_expired'
        ? 'Your 4-day Elite free trial has expired. Upgrade to Starter, Plus, Pro, or Elite.'
        : `This module is unlocked starting on Plus (₹500) or Pro (₹3,000) / Elite (₹4,500).`,
  };
}

export function formatSubscriptionBadge(
  subscription: SubscriptionState,
  now: Date = new Date(),
): string {
  const effectiveTier = resolveEffectiveTier(subscription, now);
  if (effectiveTier === 'trial_active') {
    const days = getRemainingTrialDays(subscription, now);
    return `Free Trial: ${days} ${days === 1 ? 'day' : 'days'} left`;
  }
  if (effectiveTier === 'trial_expired') {
    return 'Trial Expired · Upgrade';
  }
  const normalized = normalizeToPaidTier(effectiveTier);
  const plan = PLAN_CATALOG[normalized];
  const periodShort = plan.billingCycle === 'yearly' ? 'yr' : 'mo';
  return `${plan.shortName} · ₹${plan.priceInr.toLocaleString('en-IN')}/${periodShort}`;
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
