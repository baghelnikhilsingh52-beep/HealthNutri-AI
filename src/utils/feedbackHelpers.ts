import { ADMIN_EMAIL } from '../config/planConfig';
import type { FeedbackRating, FeedbackTopic, UserFeedbackRecord } from '../types/nutriscan';

export const FORMSUBMIT_ADMIN_ENDPOINT = `https://formsubmit.co/ajax/${ADMIN_EMAIL}`;

export interface RatingOptionMeta {
  value: FeedbackRating;
  emoji: string;
  label: string;
  sublabel: string;
}

export const FEEDBACK_RATING_OPTIONS: RatingOptionMeta[] = [
  { value: 'Good', emoji: '👍', label: 'Good', sublabel: 'Helpful & reliable' },
  { value: 'Better', emoji: '✨', label: 'Better', sublabel: 'Great daily flow' },
  { value: 'Best', emoji: '🌟', label: 'Best', sublabel: 'Love using it' },
  { value: 'Amazing', emoji: '🏆', label: 'Amazing', sublabel: 'Truly standout!' },
];

export const FEEDBACK_TOPIC_OPTIONS: FeedbackTopic[] = [
  'AI Food Scanner',
  'Nutrition Accuracy',
  'App Design',
  'Speed & Experience',
  'New Feature Idea',
];

export const RATING_FILTER_TABS: Array<'All' | FeedbackRating> = [
  'All',
  'Amazing',
  'Best',
  'Better',
  'Good',
];

export function formatIstTimestamp(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function resolvePlanSummaryLabel(
  tier: string,
): 'Starter' | 'Plus' | 'Pro' | 'Elite' | 'Basic' | 'Trial' {
  if (tier === 'elite') return 'Elite';
  if (tier === 'pro') return 'Pro';
  if (tier === 'plus') return 'Plus';
  if (tier === 'starter') return 'Starter';
  if (tier === 'basic') return 'Basic';
  return 'Trial';
}

export interface FormSubmitFeedbackPayload {
  _subject: string;
  Rating: FeedbackRating;
  Topics: string;
  Message: string;
  User_Name: string;
  User_Email: string;
  User_Mobile: string;
  Active_Plan: string;
  Submitted_At: string;
}

export function buildFormSubmitFeedbackPayload(
  record: Pick<
    UserFeedbackRecord,
    'rating' | 'topics' | 'message' | 'userName' | 'userEmail' | 'userMobile' | 'activePlan' | 'submittedAtIst'
  >,
): FormSubmitFeedbackPayload {
  const safeName = record.userName.trim() || 'HealthNutri Member';
  return {
    _subject: `HealthNutri AI Feedback: ${record.rating} — from ${safeName}`,
    Rating: record.rating,
    Topics: record.topics.length > 0 ? record.topics.join(', ') : 'General Experience',
    Message: record.message.trim() || '(No additional message provided)',
    User_Name: safeName,
    User_Email: record.userEmail.trim() || 'Not provided',
    User_Mobile: record.userMobile.trim() || 'Not provided',
    Active_Plan: record.activePlan,
    Submitted_At: record.submittedAtIst,
  };
}

export function filterFeedbackByRating(
  entries: UserFeedbackRecord[],
  filter: 'All' | FeedbackRating,
): UserFeedbackRecord[] {
  if (filter === 'All') return entries;
  return entries.filter((entry) => entry.rating === filter);
}

export function countFeedbackByRating(
  entries: UserFeedbackRecord[],
): Record<'All' | FeedbackRating, number> {
  const counts: Record<'All' | FeedbackRating, number> = {
    All: entries.length,
    Amazing: 0,
    Best: 0,
    Better: 0,
    Good: 0,
  };
  for (const e of entries) {
    if (e.rating in counts) {
      counts[e.rating] += 1;
    }
  }
  return counts;
}
