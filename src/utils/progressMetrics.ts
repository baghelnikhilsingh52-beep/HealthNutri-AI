import type { DailyIntake, WeightLogEntry } from '../types/nutriscan';

export type WeightUnit = 'kg' | 'lbs';
export type WeightTimeframe = '90D' | '6M' | '1Y' | 'ALL';
export type WeekFilterOffset = 0 | 1 | 2 | 3;

export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462262 * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs / 2.20462262) * 10) / 10;
}

export function displayWeightInUnit(weightKg: number, unit: WeightUnit): number {
  return unit === 'lbs' ? kgToLbs(weightKg) : Math.round(weightKg * 10) / 10;
}

export function formatWeight(weightKg: number, unit: WeightUnit, decimals = 1): string {
  const val = displayWeightInUnit(weightKg, unit);
  return `${val.toFixed(decimals)} ${unit}`;
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1);
}

export interface StreakWeekDot {
  label: string;
  dateKey: string;
  logged: boolean;
  isToday: boolean;
}

const SUN_TO_SAT_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
const SUN_TO_SAT_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/**
 * Builds the current Sun–Sat 7-day streak completion dots row matching the reference Progress card.
 */
export function buildSunToSatStreakWeek(
  loggedDateKeys: Set<string>,
  referenceDate: Date = new Date(),
): StreakWeekDot[] {
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const todayKey = toLocalDateKey(today);
  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay());

  return SUN_TO_SAT_INITIALS.map((label, idx) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + idx);
    const key = toLocalDateKey(d);
    return {
      label,
      dateKey: key,
      logged: loggedDateKeys.has(key),
      isToday: key === todayKey,
    };
  });
}

export interface MilestoneBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
  accentColor: string;
}

export interface BadgeEvaluationInput {
  totalMealsLogged: number;
  streakCount: number;
  highestMealScore: number;
  maxWaterGlasses: number;
  weighInCount: number;
  progressPhotoCount: number;
}

export function evaluateEarnedBadges(input: BadgeEvaluationInput): {
  badges: MilestoneBadge[];
  earnedCount: number;
} {
  const badges: MilestoneBadge[] = [
    {
      id: 'first_scan',
      title: 'First Scan',
      description: 'Log your very first Indian meal with HealthNutri AI.',
      unlocked: input.totalMealsLogged >= 1,
      progressText: input.totalMealsLogged >= 1 ? 'Unlocked' : '0 / 1 meal',
      accentColor: '#10B981',
    },
    {
      id: 'balanced_plate',
      title: 'Balanced Plate',
      description: 'Score 8.5 or higher on a logged meal Health Score.',
      unlocked: input.highestMealScore >= 8.5,
      progressText:
        input.highestMealScore >= 8.5
          ? `Best ${input.highestMealScore.toFixed(1)}/10`
          : input.highestMealScore > 0
            ? `Best ${input.highestMealScore.toFixed(1)} / 8.5`
            : 'Scan a balanced plate',
      accentColor: '#059669',
    },
    {
      id: 'three_day_streak',
      title: '3-Day Streak',
      description: 'Log meals consistently for 3 consecutive days.',
      unlocked: input.streakCount >= 3,
      progressText:
        input.streakCount >= 3 ? `${input.streakCount}-day streak` : `${input.streakCount} / 3 days`,
      accentColor: '#F59E0B',
    },
    {
      id: 'hydration_hero',
      title: 'Hydration Hero',
      description: 'Hit 8 glasses of water in a single day.',
      unlocked: input.maxWaterGlasses >= 8,
      progressText:
        input.maxWaterGlasses >= 8 ? `${input.maxWaterGlasses} glasses` : `${input.maxWaterGlasses} / 8 glasses`,
      accentColor: '#0EA5E9',
    },
    {
      id: 'first_weigh_in',
      title: 'Weigh-In Tracker',
      description: 'Record a fresh weight check-in on the Progress tab.',
      unlocked: input.weighInCount >= 2,
      progressText:
        input.weighInCount >= 2 ? `${input.weighInCount} logs` : 'Log 1st check-in',
      accentColor: '#6366F1',
    },
    {
      id: 'progress_snapshot',
      title: 'Visual Milestone',
      description: 'Save your first private progress photo locally.',
      unlocked: input.progressPhotoCount >= 1,
      progressText:
        input.progressPhotoCount >= 1 ? `${input.progressPhotoCount} saved` : '0 / 1 photo',
      accentColor: '#8B5CF6',
    },
  ];

  return {
    badges,
    earnedCount: badges.filter((b) => b.unlocked).length,
  };
}

export function sortWeightEntries(entries: WeightLogEntry[]): WeightLogEntry[] {
  return [...entries].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

export function filterWeightEntriesByTimeframe(
  entries: WeightLogEntry[],
  timeframe: WeightTimeframe,
  referenceDate: Date = new Date(),
): WeightLogEntry[] {
  const sorted = sortWeightEntries(entries);
  if (timeframe === 'ALL' || sorted.length <= 1) return sorted;

  const daysMap: Record<Exclude<WeightTimeframe, 'ALL'>, number> = {
    '90D': 90,
    '6M': 180,
    '1Y': 365,
  };
  const cutoff = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - daysMap[timeframe],
  );
  const cutoffKey = toLocalDateKey(cutoff);
  const filtered = sorted.filter((e) => e.dateKey >= cutoffKey);
  return filtered.length > 0 ? filtered : sorted.slice(-1);
}

/**
 * Computes % progress from start weight to goal weight (handles both loss and gain goals cleanly).
 */
export function computeGoalProgressPercent(
  startKg: number,
  currentKg: number,
  goalKg: number,
): number {
  const totalDelta = goalKg - startKg;
  if (Math.abs(totalDelta) < 0.05) {
    return 0;
  }
  const achieved = currentKg - startKg;
  const rawPct = (achieved / totalDelta) * 100;
  return Math.max(0, Math.min(100, Math.round(rawPct)));
}

export function getWeightMotivationMessage(
  goalPercent: number,
  entryCount: number,
): string {
  if (entryCount <= 1 || goalPercent <= 0) {
    return "Getting started is the hardest part. You're ready for this!";
  }
  if (goalPercent >= 100) {
    return "You reached your goal weight! Keep nourishing your daily routine.";
  }
  if (goalPercent >= 70) {
    return `You're ${goalPercent}% of the way to your goal — incredible consistency!`;
  }
  if (goalPercent >= 30) {
    return `Steady momentum at ${goalPercent}% of goal. Small daily wins compound.`;
  }
  return `You're ${goalPercent}% closer to your target — every check-in counts!`;
}

export interface WeightChangeRow {
  label: string;
  days: number | null;
  deltaKg: number;
  direction: 'none' | 'down' | 'up';
}

const CHANGE_WINDOWS: Array<{ label: string; days: number | null }> = [
  { label: '3 day', days: 3 },
  { label: '7 day', days: 7 },
  { label: '14 day', days: 14 },
  { label: '30 day', days: 30 },
  { label: '90 day', days: 90 },
  { label: 'All Time', days: null },
];

export function computeWeightChanges(
  entries: WeightLogEntry[],
  fallbackWeightKg: number,
  referenceDate: Date = new Date(),
): WeightChangeRow[] {
  const sorted = sortWeightEntries(entries);
  const latestWeight = sorted.length > 0 ? sorted[sorted.length - 1].weightKg : fallbackWeightKg;
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  return CHANGE_WINDOWS.map(({ label, days }) => {
    if (sorted.length < 2) {
      return { label, days, deltaKg: 0, direction: 'none' };
    }

    let baseline: WeightLogEntry | undefined;
    if (days === null) {
      baseline = sorted[0];
    } else {
      const targetDate = new Date(today);
      targetDate.setDate(today.getDate() - days);
      const targetKey = toLocalDateKey(targetDate);

      // Find the entry at or just before targetKey; if none before, use earliest entry inside window
      const beforeOrEqual = sorted.filter((e) => e.dateKey <= targetKey);
      if (beforeOrEqual.length > 0) {
        baseline = beforeOrEqual[beforeOrEqual.length - 1];
      } else {
        const insideWindow = sorted.filter((e) => e.dateKey >= targetKey);
        baseline = insideWindow.length > 1 ? insideWindow[0] : undefined;
      }
    }

    if (!baseline) {
      return { label, days, deltaKg: 0, direction: 'none' };
    }

    const delta = Math.round((latestWeight - baseline.weightKg) * 10) / 10;
    if (Math.abs(delta) < 0.05) {
      return { label, days, deltaKg: 0, direction: 'none' };
    }
    return {
      label,
      days,
      deltaKg: delta,
      direction: delta < 0 ? 'down' : 'up',
    };
  });
}

export function computeNextWeighInLabel(
  entries: WeightLogEntry[],
  referenceDate: Date = new Date(),
): string {
  const sorted = sortWeightEntries(entries);
  if (sorted.length === 0) return 'Next weigh-in: 7d';
  const latest = parseDateKey(sorted[sorted.length - 1].dateKey);
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const elapsedDays = Math.max(
    0,
    Math.floor((today.getTime() - latest.getTime()) / (24 * 60 * 60 * 1000)),
  );
  const remaining = Math.max(0, 7 - elapsedDays);
  return remaining === 0 ? 'Weigh-in due today' : `Next weigh-in: ${remaining}d`;
}

export interface DailyChartPoint {
  dayShort: string;
  dateKey: string;
  calories: number;
  proteinKcal: number;
  carbsKcal: number;
  fatsKcal: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  burnedKcal: number;
}

export interface WeeklyNutritionSeries {
  days: DailyChartPoint[];
  dailyAverageCalories: number;
  totalConsumed: number;
  totalBurned: number;
  netEnergy: number;
  loggedDaysCount: number;
}

/**
 * Builds Sun–Sat data for the requested week offset (0 = This wk, 1 = Last wk, 2 = 2 wk ago, 3 = 3 wk ago).
 */
export function buildWeeklyNutritionSeries(
  dailyMap: Record<string, DailyIntake>,
  weekOffset: WeekFilterOffset,
  referenceDate: Date = new Date(),
): WeeklyNutritionSeries {
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay() - weekOffset * 7);

  const days: DailyChartPoint[] = SUN_TO_SAT_SHORT.map((dayShort, idx) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + idx);
    const dateKey = toLocalDateKey(d);
    const entry = dailyMap[dateKey];

    const calories = Math.round(entry?.calories ?? 0);
    const proteinG = Math.round(entry?.protein ?? 0);
    const carbsG = Math.round(entry?.carbs ?? 0);
    const fatsG = Math.round(entry?.fats ?? 0);

    const rawProteinKcal = proteinG * 4;
    const rawCarbsKcal = carbsG * 4;
    const rawFatsKcal = fatsG * 9;
    const macroSum = rawProteinKcal + rawCarbsKcal + rawFatsKcal;
    const scale = macroSum > 0 && calories > 0 ? calories / macroSum : 1;

    return {
      dayShort,
      dateKey,
      calories,
      proteinKcal: Math.round(rawProteinKcal * scale),
      carbsKcal: Math.round(rawCarbsKcal * scale),
      fatsKcal: Math.round(rawFatsKcal * scale),
      proteinG,
      carbsG,
      fatsG,
      burnedKcal: Math.round(entry?.burnedCalories ?? 0),
    };
  });

  const loggedDays = days.filter((d) => d.calories > 0);
  const totalConsumed = days.reduce((s, d) => s + d.calories, 0);
  const totalBurned = days.reduce((s, d) => s + d.burnedKcal, 0);
  const dailyAverageCalories =
    loggedDays.length > 0 ? Math.round(totalConsumed / loggedDays.length) : 0;

  return {
    days,
    dailyAverageCalories,
    totalConsumed,
    totalBurned,
    netEnergy: totalConsumed - totalBurned,
    loggedDaysCount: loggedDays.length,
  };
}

export interface ExpenditureChangeRow {
  label: string;
  deltaKcal: number;
  direction: 'none' | 'up' | 'down';
}

export function computeExpenditureChanges(
  dailyMap: Record<string, DailyIntake>,
  referenceDate: Date = new Date(),
): ExpenditureChangeRow[] {
  const entries = Object.values(dailyMap)
    .filter((d) => (d.burnedCalories ?? 0) > 0)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  return CHANGE_WINDOWS.map(({ label, days }) => {
    if (entries.length < 2) {
      return { label, deltaKcal: 0, direction: 'none' };
    }

    if (days === null) {
      const first = entries[0].burnedCalories ?? 0;
      const latest = entries[entries.length - 1].burnedCalories ?? 0;
      const delta = Math.round((latest - first) * 10) / 10;
      return {
        label,
        deltaKcal: delta,
        direction: Math.abs(delta) < 1 ? 'none' : delta > 0 ? 'up' : 'down',
      };
    }

    const recentStart = new Date(today);
    recentStart.setDate(today.getDate() - days + 1);
    const prevStart = new Date(today);
    prevStart.setDate(today.getDate() - days * 2 + 1);

    const recentKey = toLocalDateKey(recentStart);
    const prevKey = toLocalDateKey(prevStart);

    const recent = entries.filter((e) => e.dateKey >= recentKey);
    const previous = entries.filter((e) => e.dateKey >= prevKey && e.dateKey < recentKey);

    if (recent.length === 0 || previous.length === 0) {
      return { label, deltaKcal: 0, direction: 'none' };
    }

    const recentAvg =
      recent.reduce((s, e) => s + (e.burnedCalories ?? 0), 0) / recent.length;
    const prevAvg =
      previous.reduce((s, e) => s + (e.burnedCalories ?? 0), 0) / previous.length;
    const delta = Math.round((recentAvg - prevAvg) * 10) / 10;

    return {
      label,
      deltaKcal: delta,
      direction: Math.abs(delta) < 1 ? 'none' : delta > 0 ? 'up' : 'down',
    };
  });
}

export interface LiveBmiResult {
  bmi: number;
  status: 'Underweight' | 'Healthy' | 'Overweight' | 'Obese';
  markerPercent: number; // 2..98 aligned piecewise across the 4 visual spectrum zones
  badgeBg: string;
  badgeText: string;
}

/**
 * Calculates live BMI to 2 decimal places and maps the vertical marker accurately
 * across the 4 equal visual color bands (Underweight 0-25%, Healthy 25-50%, Overweight 50-75%, Obese 75-100%).
 */
export function calculateLiveBmi(weightKg: number, heightCm: number): LiveBmiResult {
  const safeHeightM = Math.max(1.0, heightCm / 100);
  const bmi = Math.round((weightKg / (safeHeightM * safeHeightM)) * 100) / 100;

  let status: LiveBmiResult['status'] = 'Healthy';
  let badgeBg = '#22C55E';
  const badgeText = '#FFFFFF';
  let markerPercent = 35;

  if (bmi < 18.5) {
    status = 'Underweight';
    badgeBg = '#0EA5E9';
    const ratio = Math.max(0, Math.min(1, (bmi - 14) / (18.5 - 14)));
    markerPercent = 2 + ratio * 23;
  } else if (bmi < 25) {
    status = 'Healthy';
    badgeBg = '#22C55E';
    const ratio = Math.max(0, Math.min(1, (bmi - 18.5) / (25 - 18.5)));
    markerPercent = 25 + ratio * 25;
  } else if (bmi < 30) {
    status = 'Overweight';
    badgeBg = '#F59E0B';
    const ratio = Math.max(0, Math.min(1, (bmi - 25) / (30 - 25)));
    markerPercent = 50 + ratio * 25;
  } else {
    status = 'Obese';
    badgeBg = '#EF4444';
    const ratio = Math.max(0, Math.min(1, (bmi - 30) / (40 - 30)));
    markerPercent = 75 + ratio * 23;
  }

  return {
    bmi,
    status,
    markerPercent: Math.round(markerPercent * 10) / 10,
    badgeBg,
    badgeText,
  };
}
