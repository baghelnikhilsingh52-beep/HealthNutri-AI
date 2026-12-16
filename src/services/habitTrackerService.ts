import type { DietPreference } from '../types/nutriscan';
import {
  buildLocalHabitPatternAnalysis,
  clampHabitCounter,
  createEmptyDailyHabitLog,
  normalizeAiHabitSwapsResponse,
  type DailyHabitLog,
  type HabitPatternAnalysisResult,
  type SevenDayHabitSummary,
} from '../utils/habitTrackerEngine';
import {
  loadRecentHabitLogsFromFirestore,
  saveHabitLogToFirestore,
} from './firebase';

const STORAGE_KEY = 'nutriscan_habit_logs_v1';

type HabitLogStore = Record<string, Record<string, DailyHabitLog>>;

const pendingCloudTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPastDateKeys(endDateKey: string, count = 7): string[] {
  const [y, m, d] = endDateKey.split('-').map((n) => Number(n));
  const base =
    Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)
      ? new Date(y, m - 1, d)
      : new Date();
  const keys: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    keys.push(getLocalDateKey(dt));
  }
  return keys;
}

function readStore(): HabitLogStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as HabitLogStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store: HabitLogStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}

function sanitizeStoredLog(dateKey: string, raw: Partial<DailyHabitLog> | undefined): DailyHabitLog {
  if (!raw || typeof raw !== 'object') return createEmptyDailyHabitLog(dateKey);
  return {
    dateKey,
    teaCups: clampHabitCounter('teaCups', Number(raw.teaCups ?? 0)),
    teaWithSugar: typeof raw.teaWithSugar === 'boolean' ? raw.teaWithSugar : true,
    addedSugarTsp: clampHabitCounter('addedSugarTsp', Number(raw.addedSugarTsp ?? 0)),
    coffeeCups: clampHabitCounter('coffeeCups', Number(raw.coffeeCups ?? 0)),
    biscuitsCount: clampHabitCounter('biscuitsCount', Number(raw.biscuitsCount ?? 0)),
    namkeenKatori: clampHabitCounter('namkeenKatori', Number(raw.namkeenKatori ?? 0)),
    packagedJunkPackets: clampHabitCounter(
      'packagedJunkPackets',
      Number(raw.packagedJunkPackets ?? 0),
    ),
    waterGlasses: clampHabitCounter('waterGlasses', Number(raw.waterGlasses ?? 0)),
    fruitsServings: clampHabitCounter('fruitsServings', Number(raw.fruitsServings ?? 0)),
    vegetablesKatori: clampHabitCounter('vegetablesKatori', Number(raw.vegetablesKatori ?? 0)),
    updatedAt:
      typeof raw.updatedAt === 'string' && raw.updatedAt.length >= 10
        ? raw.updatedAt
        : new Date().toISOString(),
  };
}

export function getHabitLogForDate(userId: string, dateKey: string): DailyHabitLog {
  const safeUser = userId || 'guest';
  const store = readStore();
  return sanitizeStoredLog(dateKey, store[safeUser]?.[dateKey]);
}

export function getLast7DaysHabitLogs(userId: string, endDateKey: string): DailyHabitLog[] {
  const safeUser = userId || 'guest';
  const store = readStore();
  const userLogs = store[safeUser] ?? {};
  const keys = getPastDateKeys(endDateKey, 7);
  const result: DailyHabitLog[] = [];
  for (const key of keys) {
    if (userLogs[key]) {
      result.push(sanitizeStoredLog(key, userLogs[key]));
    }
  }
  return result;
}

export function saveHabitLogForDate(
  userId: string,
  log: DailyHabitLog,
  options?: { immediateCloud?: boolean },
): DailyHabitLog {
  const safeUser = userId || 'guest';
  const sanitized = sanitizeStoredLog(log.dateKey, {
    ...log,
    updatedAt: new Date().toISOString(),
  });

  const store = readStore();
  if (!store[safeUser]) store[safeUser] = {};
  store[safeUser][sanitized.dateKey] = sanitized;

  // Keep only the latest 30 dates per user locally to prevent storage bloat
  const allDates = Object.keys(store[safeUser]).sort((a, b) => b.localeCompare(a));
  if (allDates.length > 30) {
    for (const oldDate of allDates.slice(30)) {
      delete store[safeUser][oldDate];
    }
  }
  writeStore(store);

  // Debounce Firestore sync to protect write quota on rapid + / - taps
  const timerKey = `${safeUser}_${sanitized.dateKey}`;
  const prevTimer = pendingCloudTimers.get(timerKey);
  if (prevTimer) {
    clearTimeout(prevTimer);
  }

  if (options?.immediateCloud) {
    pendingCloudTimers.delete(timerKey);
    void saveHabitLogToFirestore(sanitized);
  } else {
    const timer = setTimeout(() => {
      pendingCloudTimers.delete(timerKey);
      void saveHabitLogToFirestore(sanitized);
    }, 1100);
    pendingCloudTimers.set(timerKey, timer);
  }

  return sanitized;
}

export async function hydrateHabitLogsFromCloud(
  userId: string,
  endDateKey: string,
): Promise<{ todayLog: DailyHabitLog; recentLogs: DailyHabitLog[] }> {
  const safeUser = userId || 'guest';
  const cloudLogs = await loadRecentHabitLogsFromFirestore(14);

  if (cloudLogs.length > 0) {
    const store = readStore();
    if (!store[safeUser]) store[safeUser] = {};
    for (const remote of cloudLogs) {
      const local = store[safeUser][remote.dateKey];
      if (!local || remote.updatedAt > local.updatedAt) {
        store[safeUser][remote.dateKey] = sanitizeStoredLog(remote.dateKey, remote);
      }
    }
    writeStore(store);
  }

  return {
    todayLog: getHabitLogForDate(safeUser, endDateKey),
    recentLogs: getLast7DaysHabitLogs(safeUser, endDateKey),
  };
}

export interface RequestAiHabitSwapsInput {
  userId: string;
  todayLog: DailyHabitLog;
  sevenDaySummary: SevenDayHabitSummary;
  dietPreference?: DietPreference;
  cityLabel?: string;
  waterGoalGlasses?: number;
}

export async function requestAiHabitSwaps(
  input: RequestAiHabitSwapsInput,
): Promise<{
  analysis: HabitPatternAnalysisResult;
  error?: string;
}> {
  const fallback = buildLocalHabitPatternAnalysis(
    input.todayLog,
    [input.todayLog],
    {
      dietPreference: input.dietPreference,
      waterGoalGlasses: input.waterGoalGlasses,
    },
  );

  try {
    const res = await fetch('/api/habit-swaps', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-nutriscan-user': input.userId || 'guest',
      },
      body: JSON.stringify({
        todayLog: input.todayLog,
        sevenDaySummary: {
          ...input.sevenDaySummary,
          daysLogged: input.sevenDaySummary.daysTracked,
        },
        dietPreference: input.dietPreference ?? 'veg',
        cityLabel: input.cityLabel ?? 'Gwalior, Madhya Pradesh',
        waterGoalGlasses: input.waterGoalGlasses ?? 8,
      }),
    });

    const data = (await res.json().catch(() => null)) as {
      patternHeadline?: unknown;
      patternInsights?: unknown;
      swaps?: unknown;
      sources?: Array<{ title?: string; uri?: string }>;
      grounded?: boolean;
      error?: string;
    } | null;

    if (!res.ok || !data) {
      return {
        analysis: fallback,
        error:
          data?.error ||
          'Live AI habit analysis is temporarily unavailable. Showing ICMR-NIN calibrated swaps.',
      };
    }

    const sources = Array.isArray(data.sources)
      ? data.sources
          .filter(
            (s): s is { title: string; uri: string } =>
              Boolean(s && typeof s.uri === 'string' && /^https?:\/\//i.test(s.uri)),
          )
          .slice(0, 4)
      : [];

    const normalized = normalizeAiHabitSwapsResponse(
      {
        patternHeadline: data.patternHeadline,
        patternInsights: data.patternInsights,
        swaps: data.swaps,
      },
      fallback,
      sources,
      Boolean(data.grounded),
    );

    return { analysis: normalized };
  } catch {
    return {
      analysis: fallback,
      error: 'Could not connect to AI Habit Analyzer right now. Showing ICMR-NIN swaps.',
    };
  }
}
