import type { AppComplaintCategory, AppComplaintRecord } from '../types/nutriscan.ts';
import { FORMSUBMIT_ADMIN_ENDPOINT } from './feedbackHelpers.ts';

export const APP_COMPLAINT_CATEGORIES: AppComplaintCategory[] = [
  'Scanner Issue',
  'Payment / Plan Issue',
  'Alarm / Planner Bug',
  'Account / Login',
  'Other',
];

export const COMPLAINT_FILTER_TABS: Array<'All' | AppComplaintCategory> = [
  'All',
  ...APP_COMPLAINT_CATEGORIES,
];

export const COMPLAINT_FORMSUBMIT_ENDPOINT = FORMSUBMIT_ADMIN_ENDPOINT;

export function buildFormSubmitComplaintSubject(category: AppComplaintCategory): string {
  return `HealthNutri AI App Complaint — ${category}`;
}

export function buildFormSubmitComplaintPayload(record: AppComplaintRecord): Record<string, string> {
  return {
    _subject: buildFormSubmitComplaintSubject(record.category),
    _template: 'table',
    _captcha: 'false',
    complaint_id: record.id,
    category: record.category,
    description: record.description,
    optional_note: record.attachmentNote || 'None',
    screenshot_attached: record.screenshotName || 'None',
    user_name: record.userName,
    user_email: record.userEmail,
    user_mobile: record.userMobile,
    active_plan: record.activePlan,
    timestamp_ist: record.submittedAtIst,
  };
}

export function filterComplaintsByCategory(
  items: AppComplaintRecord[],
  filter: 'All' | AppComplaintCategory,
): AppComplaintRecord[] {
  if (filter === 'All') return items;
  return items.filter((item) => item.category === filter);
}

export function countComplaintsByCategory(
  items: AppComplaintRecord[],
): Record<'All' | AppComplaintCategory, number> {
  const counts: Record<'All' | AppComplaintCategory, number> = {
    All: items.length,
    'Scanner Issue': 0,
    'Payment / Plan Issue': 0,
    'Alarm / Planner Bug': 0,
    'Account / Login': 0,
    Other: 0,
  };
  for (const item of items) {
    counts[item.category] = (counts[item.category] ?? 0) + 1;
  }
  return counts;
}
