import {
  fetchAdminComplaintsFromFirestore,
  saveAppComplaintToFirestore,
} from './firebase';
import type {
  AppComplaintCategory,
  AppComplaintRecord,
  UserAccount,
} from '../types/nutriscan';
import {
  buildFormSubmitComplaintPayload,
  COMPLAINT_FORMSUBMIT_ENDPOINT,
} from '../utils/complaintHelpers';
import { formatIstTimestamp, resolvePlanSummaryLabel } from '../utils/feedbackHelpers';
import { MAX_AI_PROMPT_CHARS, sanitizePlainText } from '../utils/securityGuards';

const COMPLAINTS_STORAGE_KEY = 'nutriscan_app_complaints_v1';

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

export function listLocalAppComplaints(): AppComplaintRecord[] {
  return readStorage<AppComplaintRecord[]>(COMPLAINTS_STORAGE_KEY, []);
}

export function saveLocalAppComplaints(records: AppComplaintRecord[]): void {
  writeStorage(COMPLAINTS_STORAGE_KEY, records.slice(0, 150));
}

export function upsertLocalAppComplaint(record: AppComplaintRecord): AppComplaintRecord[] {
  const existing = listLocalAppComplaints();
  const idx = existing.findIndex((r) => r.id === record.id);
  const next = [...existing];
  if (idx >= 0) {
    next[idx] = record;
  } else {
    next.unshift(record);
  }
  saveLocalAppComplaints(next);
  return next;
}

export async function submitAppComplaint(input: {
  account: UserAccount;
  category: AppComplaintCategory;
  description: string;
  attachmentNote?: string;
  screenshotName?: string;
  screenshotDataUrl?: string;
}): Promise<AppComplaintRecord> {
  const now = new Date();
  const activePlan = resolvePlanSummaryLabel(input.account.subscription.tier);
  const submittedAtIst = formatIstTimestamp(now);
  const id = `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const baseRecord: AppComplaintRecord = {
    id,
    uid: input.account.firebaseUid ?? input.account.id,
    category: input.category,
    description: sanitizePlainText(input.description, MAX_AI_PROMPT_CHARS),
    attachmentNote: sanitizePlainText(input.attachmentNote, 300) || undefined,
    screenshotName: sanitizePlainText(input.screenshotName, 120) || undefined,
    screenshotDataUrl: input.screenshotDataUrl,
    userName: sanitizePlainText(input.account.fullName, 120) || 'HealthNutri Member',
    userEmail: input.account.email.trim().toLowerCase().slice(0, 180),
    userMobile: input.account.mobileNumber.trim().slice(0, 20),
    activePlan,
    submittedAtIso: now.toISOString(),
    submittedAtIst,
    deliveryStatus: 'queued',
  };

  // Persist locally first so zero complaints are lost offline
  upsertLocalAppComplaint(baseRecord);

  // Dispatch async POST directly to https://formsubmit.co/ajax/nikhilbaghel656@gmail.com
  let deliveryStatus: 'sent' | 'queued' = 'queued';
  try {
    const payload = buildFormSubmitComplaintPayload(baseRecord);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(COMPLAINT_FORMSUBMIT_ENDPOINT, {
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
    deliveryStatus = 'queued';
  }

  const finalRecord: AppComplaintRecord = {
    ...baseRecord,
    deliveryStatus,
  };

  upsertLocalAppComplaint(finalRecord);

  // Persist lightweight metadata to Firestore `app_complaints` when authenticated
  void saveAppComplaintToFirestore(finalRecord).catch(() => {});

  return finalRecord;
}

export async function loadMergedAdminComplaints(): Promise<AppComplaintRecord[]> {
  const local = listLocalAppComplaints();
  try {
    const remote = await fetchAdminComplaintsFromFirestore();
    if (!remote.length) return local;
    const byId = new Map<string, AppComplaintRecord>();
    for (const item of [...remote, ...local]) {
      byId.set(item.id, item);
    }
    const merged = Array.from(byId.values()).sort((a, b) =>
      b.submittedAtIso.localeCompare(a.submittedAtIso),
    );
    saveLocalAppComplaints(merged);
    return merged;
  } catch {
    return local;
  }
}
