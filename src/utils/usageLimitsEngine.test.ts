import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canAccessPlannerMode,
  canStepHabitCounter,
  countActiveHabitsInLog,
  createEmptyUsageRecord,
  evaluateTimedWindow,
  formatCounterQuotaLabel,
  formatRemainingDurationShort,
  getAnalyticsWindowStatus,
  getCounterRemaining,
  getMicronutrientsWindowStatus,
  getPlannerMaxAlarmsForTier,
  getUsageLimitsForTier,
  PLAN_COMPARISON_ROWS,
  TIER_USAGE_LIMITS,
} from './usageLimitsEngine';

test('TIER_USAGE_LIMITS enforces exact 4-tier quotas across Starter, Plus, Pro, and Elite', () => {
  assert.equal(TIER_USAGE_LIMITS.starter.scansUsed, 3);
  assert.equal(TIER_USAGE_LIMITS.starter.aiQuestionsUsed, 3);
  assert.equal(TIER_USAGE_LIMITS.starter.encyclopediaItemsOpened, 6);
  assert.equal(TIER_USAGE_LIMITS.starter.localShopsUsed, 1);
  assert.equal(TIER_USAGE_LIMITS.starter.onlineShopsUsed, 0);
  assert.equal(TIER_USAGE_LIMITS.starter.bodyChecksUsed, 3);
  assert.equal(TIER_USAGE_LIMITS.starter.mealSlotsUsed, 2);
  assert.equal(TIER_USAGE_LIMITS.starter.reportsUsed, 0);
  assert.equal(TIER_USAGE_LIMITS.starter.fitnessChecksUsed, 0);
  assert.equal(TIER_USAGE_LIMITS.starter.aiKitchenUsed, 0);
  assert.equal(TIER_USAGE_LIMITS.starter.habitsSelectedCount, 4);
  assert.equal(TIER_USAGE_LIMITS.starter.groupsJoinedCount, 2);
  assert.equal(TIER_USAGE_LIMITS.starter.progressPhotosCount, 2);
  assert.equal(TIER_USAGE_LIMITS.starter.micronutrientsActiveMinutes, 60);
  assert.equal(TIER_USAGE_LIMITS.starter.analyticsActiveMinutes, 480);

  assert.equal(TIER_USAGE_LIMITS.plus.scansUsed, 5);
  assert.equal(TIER_USAGE_LIMITS.plus.aiQuestionsUsed, 5);
  assert.equal(TIER_USAGE_LIMITS.plus.encyclopediaItemsOpened, 9);
  assert.equal(TIER_USAGE_LIMITS.plus.localShopsUsed, 2);
  assert.equal(TIER_USAGE_LIMITS.plus.onlineShopsUsed, 1);
  assert.equal(TIER_USAGE_LIMITS.plus.reportsUsed, 2);
  assert.equal(TIER_USAGE_LIMITS.plus.fitnessChecksUsed, 4);
  assert.equal(TIER_USAGE_LIMITS.plus.aiKitchenUsed, 1);
  assert.equal(TIER_USAGE_LIMITS.plus.micronutrientsActiveMinutes, 180);
  assert.equal(TIER_USAGE_LIMITS.plus.analyticsActiveMinutes, 600);

  assert.equal(TIER_USAGE_LIMITS.pro.scansUsed, 15);
  assert.equal(TIER_USAGE_LIMITS.pro.aiQuestionsUsed, 15);
  assert.equal(TIER_USAGE_LIMITS.pro.reportsUsed, 10);
  assert.equal(TIER_USAGE_LIMITS.pro.micronutrientsActiveMinutes, Number.POSITIVE_INFINITY);
  assert.equal(TIER_USAGE_LIMITS.pro.analyticsActiveMinutes, Number.POSITIVE_INFINITY);

  assert.equal(TIER_USAGE_LIMITS.elite.scansUsed, Number.POSITIVE_INFINITY);
  assert.equal(TIER_USAGE_LIMITS.elite.groupsJoinedCount, Number.POSITIVE_INFINITY);
  assert.equal(TIER_USAGE_LIMITS.elite.progressPhotosCount, Number.POSITIVE_INFINITY);
});

test('getCounterRemaining and formatCounterQuotaLabel report remaining quota and unlimited cleanly', () => {
  const usage = createEmptyUsageRecord('usr_1', '2026-12-15', '2026-12-15T10:00:00.000Z');
  usage.scansUsed = 2;
  usage.reportsUsed = 0;

  const scanRem = getCounterRemaining(usage, 'starter', 'scansUsed');
  assert.equal(scanRem.used, 2);
  assert.equal(scanRem.limit, 3);
  assert.equal(scanRem.remaining, 1);
  assert.equal(scanRem.isReached, false);
  assert.equal(scanRem.badgeText, '1/3 left');
  assert.equal(formatCounterQuotaLabel(usage, 'starter', 'scansUsed', 'scans'), '1/3 scans left today');

  usage.scansUsed = 3;
  const scanFull = getCounterRemaining(usage, 'starter', 'scansUsed');
  assert.equal(scanFull.isReached, true);
  assert.equal(scanFull.remaining, 0);

  assert.equal(
    formatCounterQuotaLabel(usage, 'starter', 'reportsUsed', 'PDF reports'),
    'Locked · Upgrade for PDF reports',
  );

  const eliteScan = getCounterRemaining(usage, 'elite', 'scansUsed');
  assert.equal(eliteScan.isUnlimited, true);
  assert.equal(eliteScan.isReached, false);
  assert.equal(eliteScan.badgeText, 'Unlimited');
  assert.equal(formatCounterQuotaLabel(usage, 'elite', 'scansUsed', 'scans'), 'Unlimited scans');
});

test('evaluateTimedWindow handles pre-open, active countdown, expiry blur, and 24/7 Pro/Elite', () => {
  const startIso = '2026-12-15T10:00:00.000Z';
  const startMs = new Date(startIso).getTime();

  // Before opening
  const preOpen = evaluateTimedWindow(null, 60, startMs);
  assert.equal(preOpen.isStarted, false);
  assert.equal(preOpen.isBlurred, false);
  assert.equal(preOpen.badgeText, 'Active: 1h/day');

  // 12 minutes after opening on Starter Micronutrients (60m window -> 48m left)
  const midStarter = evaluateTimedWindow(startIso, 60, startMs + 12 * 60_000);
  assert.equal(midStarter.isStarted, true);
  assert.equal(midStarter.isBlurred, false);
  assert.equal(midStarter.remainingMinutes, 48);
  assert.equal(midStarter.badgeText, 'Active: 48m left today');

  // 61 minutes after opening on Starter Micronutrients -> expired & blurred
  const expiredStarter = evaluateTimedWindow(startIso, 60, startMs + 61 * 60_000);
  assert.equal(expiredStarter.isExpired, true);
  assert.equal(expiredStarter.isBlurred, true);
  assert.equal(expiredStarter.badgeText, 'Daily time ended');

  // Analytics 8h window on Starter (480m -> 480m - 65m = 415m -> 6h 55m)
  assert.equal(formatRemainingDurationShort(415), '6h 55m');
  const usage = createEmptyUsageRecord('usr_1', '2026-12-15', startIso);
  usage.micronutrientsFirstOpenedAt = startIso;
  usage.analyticsFirstOpenedAt = startIso;

  const microPlus = getMicronutrientsWindowStatus(usage, 'plus', startMs + 185 * 60_000);
  assert.equal(microPlus.isBlurred, true); // Plus 3 hrs = 180m

  const analyticsPlus = getAnalyticsWindowStatus(usage, 'plus', startMs + 120 * 60_000);
  assert.equal(analyticsPlus.isBlurred, false); // Plus 10 hrs = 600m -> 8h left
  assert.equal(analyticsPlus.badgeText, 'Active: 8h left today');

  // Pro and Elite are 24/7 no blur even 12 hours later
  const microPro = getMicronutrientsWindowStatus(usage, 'pro', startMs + 720 * 60_000);
  assert.equal(microPro.isUnlimited, true);
  assert.equal(microPro.isBlurred, false);
  assert.equal(microPro.badgeText, '24/7 Active');

  const analyticsElite = getAnalyticsWindowStatus(usage, 'elite', startMs + 720 * 60_000);
  assert.equal(analyticsElite.isBlurred, false);
  assert.equal(analyticsElite.badgeText, '24/7 Active');
});

test('getUsageLimitsForTier maps legacy basic/trial_expired to starter, trial_active to elite, and PLAN_COMPARISON_ROWS has all 13 modules', () => {
  assert.equal(getUsageLimitsForTier('basic').tierId, 'starter');
  assert.equal(getUsageLimitsForTier('trial_expired').tierId, 'starter');
  assert.equal(getUsageLimitsForTier('trial_active').tierId, 'elite');
  assert.equal(PLAN_COMPARISON_ROWS.length, 13);
});

test('canAccessPlannerMode and getPlannerMaxAlarmsForTier enforce 4-tier Meal Planner & Alarms rules', () => {
  assert.equal(getPlannerMaxAlarmsForTier('starter'), 2);
  assert.equal(getPlannerMaxAlarmsForTier('plus'), 3);
  assert.equal(getPlannerMaxAlarmsForTier('pro'), 6);
  assert.equal(getPlannerMaxAlarmsForTier('elite'), Number.POSITIVE_INFINITY);
  assert.equal(getPlannerMaxAlarmsForTier('trial_expired'), 0);

  // Starter & Plus allow only daily
  assert.equal(canAccessPlannerMode('starter', 'daily').allowed, true);
  assert.equal(canAccessPlannerMode('starter', 'weekly').allowed, false);
  assert.equal(canAccessPlannerMode('starter', 'weekly').requiredTier, 'pro');
  assert.equal(canAccessPlannerMode('plus', 'monthly').allowed, false);
  assert.equal(canAccessPlannerMode('plus', 'yoga').allowed, false);
  assert.equal(canAccessPlannerMode('plus', 'yoga').requiredTier, 'elite');

  // Pro unlocks Weekly & Monthly, locks specialized modes (Family/Yoga/Gym/etc.) for Elite
  assert.equal(canAccessPlannerMode('pro', 'weekly').allowed, true);
  assert.equal(canAccessPlannerMode('pro', 'monthly').allowed, true);
  assert.equal(canAccessPlannerMode('pro', 'family').allowed, false);
  assert.equal(canAccessPlannerMode('pro', 'family').requiredTier, 'elite');

  // Elite unlocks all 10 modes
  assert.equal(canAccessPlannerMode('elite', 'family').allowed, true);
  assert.equal(canAccessPlannerMode('elite', 'healthy_ageing').allowed, true);
  assert.equal(canAccessPlannerMode('elite', 'grocery').allowed, true);
});

test('canStepHabitCounter enforces 4/7/9 distinct habits per day and allows decrementing anytime', () => {
  assert.equal(canStepHabitCounter(4, 0, 1, 'starter').allowed, false);
  assert.equal(canStepHabitCounter(4, 2, 1, 'starter').allowed, true); // Already tracked habit can still increment
  assert.equal(canStepHabitCounter(4, 1, -1, 'starter').allowed, true);
  assert.equal(canStepHabitCounter(6, 0, 1, 'plus').allowed, true);
  assert.equal(canStepHabitCounter(7, 0, 1, 'plus').allowed, false);
  assert.equal(canStepHabitCounter(8, 0, 1, 'pro').allowed, true);
  assert.equal(canStepHabitCounter(8, 0, 1, 'elite').allowed, true);

  assert.equal(
    countActiveHabitsInLog({
      teaCups: 2,
      addedSugarTsp: 0,
      coffeeCups: 1,
      biscuitsCount: 0,
      namkeenKatori: 0,
      packagedJunkPackets: 0,
      waterGlasses: 4,
      fruitsServings: 1,
      vegetablesKatori: 0,
    }),
    4,
  );
});

