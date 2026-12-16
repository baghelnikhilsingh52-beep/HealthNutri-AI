import { ADMIN_EMAIL } from '../config/planConfig';
import type { RegisteredLeadRecord, UserAccount } from '../types/nutriscan';
import { DIET_LABELS, GOAL_LABELS } from '../utils/nutritionEngine';

const WEBHOOK_STORAGE_KEY = 'nutriscan_admin_lead_webhook_url';
const LEAD_QUEUE_STORAGE_KEY = 'nutriscan_lead_dispatch_queue';

export interface LeadNotificationPayload {
  recipient_admin: string;
  full_name: string;
  mobile_number: string;
  email: string;
  city_location: string;
  diet_preference: string;
  primary_goal: string;
  selected_plan: string;
  registered_at: string;
}

export function formatIstDateTime(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date) + ' IST';
  } catch {
    return `${date.toISOString()} IST`;
  }
}

export function isSafeWebhookUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function getConfiguredWebhookUrl(): string {
  try {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(WEBHOOK_STORAGE_KEY) : '';
    if (saved && isSafeWebhookUrl(saved)) return saved.trim();
  } catch {
    // Ignore storage access errors in non-browser tests
  }
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_LEAD_WEBHOOK_URL as string | undefined) ?? ''
      : '';
  return isSafeWebhookUrl(envUrl) ? envUrl.trim() : '';
}

export function saveWebhookUrl(url: string): { ok: boolean; error?: string } {
  const trimmed = url.trim();
  if (!trimmed) {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(WEBHOOK_STORAGE_KEY);
    }
    return { ok: true };
  }
  if (!isSafeWebhookUrl(trimmed)) {
    return {
      ok: false,
      error: 'Please enter a valid public HTTPS webhook URL (Formspree, EmailJS, or Google Apps Script).',
    };
  }
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(WEBHOOK_STORAGE_KEY, trimmed);
  }
  return { ok: true };
}

export function buildLeadPayload(account: UserAccount, now: Date = new Date()): LeadNotificationPayload {
  const cityLocation = account.onboarding.state
    ? `${account.onboarding.city}, ${account.onboarding.state}`
    : account.onboarding.city;

  return {
    recipient_admin: ADMIN_EMAIL,
    full_name: account.fullName,
    mobile_number: account.mobileNumber,
    email: account.email,
    city_location: cityLocation,
    diet_preference: DIET_LABELS[account.onboarding.dietPreference] ?? account.onboarding.dietPreference,
    primary_goal: GOAL_LABELS[account.onboarding.mainGoal] ?? account.onboarding.mainGoal,
    selected_plan: account.subscription.planLabel,
    registered_at: formatIstDateTime(now),
  };
}

export function buildLeadRecord(
  account: UserAccount,
  webhookStatus: 'sent' | 'queued' | 'manual',
  now: Date = new Date(),
): RegisteredLeadRecord {
  const payload = buildLeadPayload(account, now);
  return {
    id: account.id,
    uid: account.firebaseUid ?? account.id,
    fullName: payload.full_name,
    mobileNumber: payload.mobile_number,
    email: payload.email,
    cityLocation: payload.city_location,
    dietPreference: payload.diet_preference,
    primaryGoal: payload.primary_goal,
    selectedPlan: payload.selected_plan,
    planTier: account.subscription.tier,
    registeredAtIso: now.toISOString(),
    registeredAtIst: payload.registered_at,
    webhookStatus,
    lastDispatchedAt: webhookStatus === 'sent' ? now.toISOString() : undefined,
  };
}

function enqueuePendingPayload(payload: LeadNotificationPayload): void {
  if (typeof window === 'undefined') return;
  try {
    const existingRaw = window.localStorage.getItem(LEAD_QUEUE_STORAGE_KEY);
    const existing: LeadNotificationPayload[] = existingRaw ? JSON.parse(existingRaw) : [];
    existing.unshift(payload);
    window.localStorage.setItem(LEAD_QUEUE_STORAGE_KEY, JSON.stringify(existing.slice(0, 100)));
  } catch {
    // Never block signup on queue write errors
  }
}

export async function dispatchNewUserAlert(
  account: UserAccount,
): Promise<{ status: 'sent' | 'queued'; payload: LeadNotificationPayload }> {
  const payload = buildLeadPayload(account);
  const webhookUrl = getConfiguredWebhookUrl();

  if (!webhookUrl) {
    enqueuePendingPayload(payload);
    return { status: 'queued', payload };
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      return { status: 'sent', payload };
    }
    enqueuePendingPayload(payload);
    return { status: 'queued', payload };
  } catch {
    enqueuePendingPayload(payload);
    return { status: 'queued', payload };
  }
}

export function buildAdminMailtoLink(leads: RegisteredLeadRecord[]): string {
  const subject = encodeURIComponent(
    `HealthNutri AI — Registered Users Report (${leads.length} ${leads.length === 1 ? 'User' : 'Users'})`,
  );
  const lines = leads.slice(0, 25).map(
    (lead, idx) =>
      `${idx + 1}. ${lead.fullName} | ${lead.mobileNumber} | ${lead.email} | ${lead.cityLocation} | ${lead.selectedPlan} | ${lead.registeredAtIst}`,
  );
  const body = encodeURIComponent(
    `HealthNutri AI Registration Alert Summary\nRecipient: ${ADMIN_EMAIL}\nTotal Users: ${leads.length}\n\n${lines.join('\n')}`,
  );
  return `mailto:${ADMIN_EMAIL}?subject=${subject}&body=${body}`;
}

export function buildLeadsCsv(leads: RegisteredLeadRecord[]): string {
  const headers = [
    'Full Name',
    'Mobile Number',
    'Email',
    'City & State',
    'Diet Preference',
    'Primary Goal',
    'Selected Plan',
    'Plan Tier',
    'Registered At (IST)',
    'Alert Status',
  ];

  const escapeCell = (value: string): string => {
    // Neutralize CSV formula injection (=, +, -, @) while preserving +91 display cleanly when needed
    const safeVal = /^[=@]/.test(value) ? `'${value}` : value;
    return `"${safeVal.replace(/"/g, '""')}"`;
  };

  const rows = leads.map((lead) =>
    [
      lead.fullName,
      lead.mobileNumber,
      lead.email,
      lead.cityLocation,
      lead.dietPreference,
      lead.primaryGoal,
      lead.selectedPlan,
      lead.planTier,
      lead.registeredAtIst,
      lead.webhookStatus,
    ]
      .map(escapeCell)
      .join(','),
  );

  return [headers.map(escapeCell).join(','), ...rows].join('\n');
}
