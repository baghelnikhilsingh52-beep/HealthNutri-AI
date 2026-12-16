import type { UsageCounterKey, UserUsageRecord } from '../types/nutriscan';
import { createEmptyUsageRecord, getIstDateKey } from '../utils/usageLimitsEngine';
import {
  loadDailyUserUsageFromFirestore,
  saveDailyUserUsageToFirestore,
} from './firebase';

export const DAILY_USAGE_STORAGE_KEY = 'nutriscan_daily_usage_v1';

export { getIstDateKey };

export function formatLocalDateKey(date: Date = new Date()): string {
  return getIstDateKey(date);
}

function readAllUsageRecords(): Record<string, UserUsageRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DAILY_USAGE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, UserUsageRecord>)
      : {};
  } catch {
    return {};
  }
}

function writeAllUsageRecords(map: Record<string, UserUsageRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_USAGE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors cleanly
  }
}

function clampCounter(val: unknown): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(10000, Math.floor(n)));
}

function normalizeUsageRecord(
  uid: string,
  dateKey: string,
  raw?: Partial<UserUsageRecord> | null,
): UserUsageRecord {
  const base = createEmptyUsageRecord(uid, dateKey);
  if (!raw) return base;
  return {
    uid,
    dateKey,
    scansUsed: clampCounter(raw.scansUsed),
    aiQuestionsUsed: clampCounter(raw.aiQuestionsUsed),
    encyclopediaItemsOpened: clampCounter(raw.encyclopediaItemsOpened),
    localShopsUsed: clampCounter(raw.localShopsUsed),
    onlineShopsUsed: clampCounter(raw.onlineShopsUsed),
    bodyChecksUsed: clampCounter(raw.bodyChecksUsed),
    mealSlotsUsed: clampCounter(raw.mealSlotsUsed),
    reportsUsed: clampCounter(raw.reportsUsed),
    fitnessChecksUsed: clampCounter(raw.fitnessChecksUsed),
    aiKitchenUsed: clampCounter(raw.aiKitchenUsed),
    habitsSelectedCount: clampCounter(raw.habitsSelectedCount),
    groupsJoinedCount: clampCounter(raw.groupsJoinedCount),
    progressPhotosCount: clampCounter(raw.progressPhotosCount),
    micronutrientsFirstOpenedAt:
      typeof raw.micronutrientsFirstOpenedAt === 'string' &&
      raw.micronutrientsFirstOpenedAt.length >= 10
        ? raw.micronutrientsFirstOpenedAt.slice(0, 40)
        : null,
    analyticsFirstOpenedAt:
      typeof raw.analyticsFirstOpenedAt === 'string' &&
      raw.analyticsFirstOpenedAt.length >= 10
        ? raw.analyticsFirstOpenedAt.slice(0, 40)
        : null,
    updatedAtIso:
      typeof raw.updatedAtIso === 'string' && raw.updatedAtIso.length >= 10
        ? raw.updatedAtIso.slice(0, 40)
        : base.updatedAtIso,
  };
}

export function getDailyUsageRecord(
  uid: string,
  dateKey: string = formatLocalDateKey(),
): UserUsageRecord {
  const all = readAllUsageRecords();
  const storageKey = `${uid}_${dateKey}`;
  return normalizeUsageRecord(uid, dateKey, all[storageKey]);
}

export function saveDailyUsageRecord(
  record: UserUsageRecord,
  syncCloud = true,
): UserUsageRecord {
  const normalized = normalizeUsageRecord(record.uid, record.dateKey, {
    ...record,
    updatedAtIso: new Date().toISOString(),
  });
  const all = readAllUsageRecords();
  all[`${normalized.uid}_${normalized.dateKey}`] = normalized;
  writeAllUsageRecords(all);

  if (syncCloud) {
    void saveDailyUserUsageToFirestore(normalized).catch(() => {});
  }
  return normalized;
}

function pickEarliestIso(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  const aMs = new Date(a).getTime();
  const bMs = new Date(b).getTime();
  if (Number.isNaN(aMs)) return b;
  if (Number.isNaN(bMs)) return a;
  return aMs <= bMs ? a : b;
}

export async function hydrateDailyUsageFromCloud(
  uid: string,
  dateKey: string = formatLocalDateKey(),
): Promise<UserUsageRecord> {
  const local = getDailyUsageRecord(uid, dateKey);
  try {
    const cloud = await loadDailyUserUsageFromFirestore(dateKey);
    if (!cloud || cloud.uid !== uid) return local;
    const merged: UserUsageRecord = {
      uid,
      dateKey,
      scansUsed: Math.max(local.scansUsed, cloud.scansUsed),
      aiQuestionsUsed: Math.max(local.aiQuestionsUsed, cloud.aiQuestionsUsed),
      encyclopediaItemsOpened: Math.max(
        local.encyclopediaItemsOpened,
        cloud.encyclopediaItemsOpened,
      ),
      localShopsUsed: Math.max(local.localShopsUsed, cloud.localShopsUsed),
      onlineShopsUsed: Math.max(local.onlineShopsUsed, cloud.onlineShopsUsed),
      bodyChecksUsed: Math.max(local.bodyChecksUsed, cloud.bodyChecksUsed),
      mealSlotsUsed: Math.max(local.mealSlotsUsed, cloud.mealSlotsUsed),
      reportsUsed: Math.max(local.reportsUsed, cloud.reportsUsed),
      fitnessChecksUsed: Math.max(local.fitnessChecksUsed, cloud.fitnessChecksUsed),
      aiKitchenUsed: Math.max(local.aiKitchenUsed, cloud.aiKitchenUsed),
      habitsSelectedCount: Math.max(local.habitsSelectedCount, cloud.habitsSelectedCount),
      groupsJoinedCount: Math.max(local.groupsJoinedCount, cloud.groupsJoinedCount),
      progressPhotosCount: Math.max(local.progressPhotosCount, cloud.progressPhotosCount),
      micronutrientsFirstOpenedAt: pickEarliestIso(
        local.micronutrientsFirstOpenedAt,
        cloud.micronutrientsFirstOpenedAt,
      ),
      analyticsFirstOpenedAt: pickEarliestIso(
        local.analyticsFirstOpenedAt,
        cloud.analyticsFirstOpenedAt,
      ),
      updatedAtIso: new Date().toISOString(),
    };
    return saveDailyUsageRecord(merged, false);
  } catch {
    return local;
  }
}

export function recordModuleUsage(
  uid: string,
  key: UsageCounterKey,
  amount = 1,
  dateKey: string = formatLocalDateKey(),
): UserUsageRecord {
  const current = getDailyUsageRecord(uid, dateKey);
  const nextVal = clampCounter((current[key] ?? 0) + amount);
  return saveDailyUsageRecord({
    ...current,
    [key]: nextVal,
  });
}

export function setModuleUsageCount(
  uid: string,
  key: UsageCounterKey,
  count: number,
  dateKey: string = formatLocalDateKey(),
): UserUsageRecord {
  const current = getDailyUsageRecord(uid, dateKey);
  const nextVal = clampCounter(count);
  if (current[key] === nextVal) return current;
  return saveDailyUsageRecord({
    ...current,
    [key]: nextVal,
  });
}

export function ensureMicronutrientsWindowStarted(
  uid: string,
  dateKey: string = formatLocalDateKey(),
): UserUsageRecord {
  const current = getDailyUsageRecord(uid, dateKey);
  if (current.micronutrientsFirstOpenedAt) return current;
  return saveDailyUsageRecord({
    ...current,
    micronutrientsFirstOpenedAt: new Date().toISOString(),
  });
}

export function ensureAnalyticsWindowStarted(
  uid: string,
  dateKey: string = formatLocalDateKey(),
): UserUsageRecord {
  const current = getDailyUsageRecord(uid, dateKey);
  if (current.analyticsFirstOpenedAt) return current;
  return saveDailyUsageRecord({
    ...current,
    analyticsFirstOpenedAt: new Date().toISOString(),
  });
}

export function simulateExpiredTimersForTesting(
  uid: string,
  dateKey: string = formatLocalDateKey(),
): UserUsageRecord {
  const current = getDailyUsageRecord(uid, dateKey);
  const expiredIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  return saveDailyUsageRecord({
    ...current,
    micronutrientsFirstOpenedAt: expiredIso,
    analyticsFirstOpenedAt: expiredIso,
  });
}

export function resetTodayUsageForTesting(
  uid: string,
  dateKey: string = formatLocalDateKey(),
): UserUsageRecord {
  return saveDailyUsageRecord(createEmptyUsageRecord(uid, dateKey));
}

export function purgeUsageRecordsForUser(uid: string): void {
  const all = readAllUsageRecords();
  const prefix = `${uid}_`;
  let changed = false;
  for (const key of Object.keys(all)) {
    if (key.startsWith(prefix)) {
      delete all[key];
      changed = true;
    }
  }
  if (changed) {
    writeAllUsageRecords(all);
  }
}
