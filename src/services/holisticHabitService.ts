import {
  toggleHolisticHabit,
  type HolisticHabitId,
} from '../utils/holisticSyncEngine';

const HOLISTIC_CHECKIN_KEY_PREFIX = 'nutriscan_holistic_habits_v1_';

function storageKey(userId: string, dateKey: string): string {
  return `${HOLISTIC_CHECKIN_KEY_PREFIX}${userId}_${dateKey}`;
}

export function getHolisticCheckInsForDate(
  userId: string,
  dateKey: string,
): HolisticHabitId[] {
  try {
    const raw = localStorage.getItem(storageKey(userId, dateKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HolisticHabitId[]) : [];
  } catch {
    return [];
  }
}

export function toggleHolisticCheckInForDate(
  userId: string,
  dateKey: string,
  habitId: HolisticHabitId,
): HolisticHabitId[] {
  const current = getHolisticCheckInsForDate(userId, dateKey);
  const next = toggleHolisticHabit(current, habitId);
  try {
    localStorage.setItem(storageKey(userId, dateKey), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
