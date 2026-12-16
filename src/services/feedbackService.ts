import {
  saveUserFeedbackToFirestore,
  fetchAdminFeedbackFromFirestore,
} from './firebase';
import type {
  FeedbackRating,
  FeedbackTopic,
  UserAccount,
  UserFeedbackRecord,
} from '../types/nutriscan';
import {
  buildFormSubmitFeedbackPayload,
  formatIstTimestamp,
  FORMSUBMIT_ADMIN_ENDPOINT,
  resolvePlanSummaryLabel,
} from '../utils/feedbackHelpers';
import { MAX_AI_PROMPT_CHARS, sanitizePlainText } from '../utils/securityGuards';

const FEEDBACK_STORAGE_KEY = 'nutriscan_user_feedback_v1';
const FEEDBACK_PROMPT_DISMISSED_KEY = 'nutriscan_feedback_prompt_dismissed_v1';

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function listLocalFeedbackRecords(): UserFeedbackRecord[] {
  return readStorage<UserFeedbackRecord[]>(FEEDBACK_STORAGE_KEY, []);
}

export function saveLocalFeedbackRecords(records: UserFeedbackRecord[]): void {
  writeStorage(FEEDBACK_STORAGE_KEY, records.slice(0, 200));
}

export function upsertLocalFeedbackRecord(record: UserFeedbackRecord): UserFeedbackRecord[] {
  const existing = listLocalFeedbackRecords();
  const idx = existing.findIndex((r) => r.id === record.id);
  const next = [...existing];
  if (idx >= 0) {
    next[idx] = record;
  } else {
    next.unshift(record);
  }
  saveLocalFeedbackRecords(next);
  return next;
}

export function isFeedbackPromptDismissed(userId: string): boolean {
  const map = readStorage<Record<string, boolean>>(FEEDBACK_PROMPT_DISMISSED_KEY, {});
  return Boolean(map[userId]);
}

export function markFeedbackPromptDismissed(userId: string): void {
  const map = readStorage<Record<string, boolean>>(FEEDBACK_PROMPT_DISMISSED_KEY, {});
  map[userId] = true;
  writeStorage(FEEDBACK_PROMPT_DISMISSED_KEY, map);
}

export async function submitUserFeedback(input: {
  account: UserAccount;
  rating: FeedbackRating;
  topics: FeedbackTopic[];
  message: string;
}): Promise<UserFeedbackRecord> {
  const now = new Date();
  const activePlan = resolvePlanSummaryLabel(input.account.subscription.tier);
  const submittedAtIst = formatIstTimestamp(now);
  const id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const baseRecord: UserFeedbackRecord = {
    id,
    uid: input.account.firebaseUid ?? input.account.id,
    rating: input.rating,
    topics: input.topics.slice(0, 5),
    message: sanitizePlainText(input.message, MAX_AI_PROMPT_CHARS),
    userName: sanitizePlainText(input.account.fullName, 120) || 'HealthNutri Member',
    userEmail: input.account.email.trim().toLowerCase().slice(0, 180),
    userMobile: input.account.mobileNumber.trim().slice(0, 20),
    activePlan,
    submittedAtIso: now.toISOString(),
    submittedAtIst,
    deliveryStatus: 'queued',
  };

  // Save immediately to localStorage backup so zero feedback is ever lost offline
  upsertLocalFeedbackRecord(baseRecord);

  // Dispatch background email directly to nikhilbaghel656@gmail.com via FormSubmit AJAX endpoint
  let deliveryStatus: 'sent' | 'queued' = 'queued';
  try {
    const payload = buildFormSubmitFeedbackPayload(baseRecord);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(FORMSUBMIT_ADMIN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      deliveryStatus = 'sent';
    }
  } catch {
    // Keep queued locally + in Firestore if offline or blocked
    deliveryStatus = 'queued';
  }

  const finalRecord: UserFeedbackRecord = {
    ...baseRecord,
    deliveryStatus,
  };

  upsertLocalFeedbackRecord(finalRecord);

  // Simultaneously persist in Firestore `user_feedback` collection when authenticated
  void saveUserFeedbackToFirestore(finalRecord).catch(() => {});

  return finalRecord;
}

export async function loadMergedAdminFeedback(): Promise<UserFeedbackRecord[]> {
  const local = listLocalFeedbackRecords();
  try {
    const remote = await fetchAdminFeedbackFromFirestore();
    if (!remote.length) return local;
    const byId = new Map<string, UserFeedbackRecord>();
    for (const item of [...remote, ...local]) {
      byId.set(item.id, item);
    }
    const merged = Array.from(byId.values()).sort((a, b) =>
      b.submittedAtIso.localeCompare(a.submittedAtIso),
    );
    saveLocalFeedbackRecords(merged);
    return merged;
  } catch {
    return local;
  }
}
