import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFormSubmitFeedbackPayload,
  countFeedbackByRating,
  FEEDBACK_RATING_OPTIONS,
  FEEDBACK_TOPIC_OPTIONS,
  filterFeedbackByRating,
  FORMSUBMIT_ADMIN_ENDPOINT,
  resolvePlanSummaryLabel,
} from './feedbackHelpers';
import type { UserFeedbackRecord } from '../types/nutriscan';

test('Feedback options include exact Good, Better, Best, Amazing ratings and 5 topic chips', () => {
  assert.deepEqual(
    FEEDBACK_RATING_OPTIONS.map((o) => o.value),
    ['Good', 'Better', 'Best', 'Amazing'],
  );
  assert.deepEqual(FEEDBACK_TOPIC_OPTIONS, [
    'AI Food Scanner',
    'Nutrition Accuracy',
    'App Design',
    'Speed & Experience',
    'New Feature Idea',
  ]);
  assert.equal(FORMSUBMIT_ADMIN_ENDPOINT, 'https://formsubmit.co/ajax/nikhilbaghel656@gmail.com');
});

test('buildFormSubmitFeedbackPayload formats exact FormSubmit JSON schema and subject line', () => {
  const payload = buildFormSubmitFeedbackPayload({
    rating: 'Amazing',
    topics: ['AI Food Scanner', 'Nutrition Accuracy'],
    message: 'Besan Kadhi detection is spot on!',
    userName: 'Aarav Sharma',
    userEmail: 'aarav@example.com',
    userMobile: '+919876543210',
    activePlan: 'Pro',
    submittedAtIst: '13 Dec 2026, 02:30 pm',
  });

  assert.equal(payload._subject, 'HealthNutri AI Feedback: Amazing — from Aarav Sharma');
  assert.equal(payload.Rating, 'Amazing');
  assert.equal(payload.Topics, 'AI Food Scanner, Nutrition Accuracy');
  assert.equal(payload.Message, 'Besan Kadhi detection is spot on!');
  assert.equal(payload.User_Name, 'Aarav Sharma');
  assert.equal(payload.User_Email, 'aarav@example.com');
  assert.equal(payload.User_Mobile, '+919876543210');
  assert.equal(payload.Active_Plan, 'Pro');
  assert.equal(payload.Submitted_At, '13 Dec 2026, 02:30 pm');
  assert.equal(resolvePlanSummaryLabel('trial_active'), 'Trial');
  assert.equal(resolvePlanSummaryLabel('starter'), 'Starter');
  assert.equal(resolvePlanSummaryLabel('plus'), 'Plus');
  assert.equal(resolvePlanSummaryLabel('pro'), 'Pro');
  assert.equal(resolvePlanSummaryLabel('elite'), 'Elite');
  assert.equal(resolvePlanSummaryLabel('basic'), 'Basic');
});

test('filterFeedbackByRating and countFeedbackByRating accurately filter admin entries', () => {
  const sample: UserFeedbackRecord[] = [
    {
      id: 'fb_1',
      uid: 'u1',
      rating: 'Amazing',
      topics: ['App Design'],
      message: 'Love the clean UI',
      userName: 'Priya',
      userEmail: 'priya@example.com',
      userMobile: '+919811111111',
      activePlan: 'Trial',
      submittedAtIso: '2026-12-13T08:00:00Z',
      submittedAtIst: '13 Dec 2026, 01:30 pm',
      deliveryStatus: 'sent',
    },
    {
      id: 'fb_2',
      uid: 'u2',
      rating: 'Good',
      topics: ['Speed & Experience'],
      message: 'Nice app',
      userName: 'Rohan',
      userEmail: 'rohan@example.com',
      userMobile: '+919822222222',
      activePlan: 'Basic',
      submittedAtIso: '2026-12-13T09:00:00Z',
      submittedAtIst: '13 Dec 2026, 02:30 pm',
      deliveryStatus: 'queued',
    },
  ];

  assert.equal(filterFeedbackByRating(sample, 'All').length, 2);
  assert.equal(filterFeedbackByRating(sample, 'Amazing').length, 1);
  assert.equal(filterFeedbackByRating(sample, 'Best').length, 0);
  const counts = countFeedbackByRating(sample);
  assert.equal(counts.All, 2);
  assert.equal(counts.Amazing, 1);
  assert.equal(counts.Good, 1);
});
