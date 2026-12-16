import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_COMPLAINT_CATEGORIES,
  buildFormSubmitComplaintPayload,
  buildFormSubmitComplaintSubject,
  COMPLAINT_FORMSUBMIT_ENDPOINT,
  countComplaintsByCategory,
  filterComplaintsByCategory,
} from './complaintHelpers';
import type { AppComplaintRecord } from '../types/nutriscan';

const SAMPLE_COMPLAINTS: AppComplaintRecord[] = [
  {
    id: 'cmp_1',
    uid: 'u1',
    category: 'Scanner Issue',
    description: 'Camera preview froze after switching from rear lens.',
    attachmentNote: 'Android Chrome 130',
    screenshotName: 'scanner-bug.png',
    userName: 'Aarav Sharma',
    userEmail: 'aarav@example.com',
    userMobile: '+919876543210',
    activePlan: 'Pro',
    submittedAtIso: '2026-12-13T08:00:00.000Z',
    submittedAtIst: '13 Dec 2026, 01:30 PM IST',
    deliveryStatus: 'sent',
  },
  {
    id: 'cmp_2',
    uid: 'u2',
    category: 'Alarm / Planner Bug',
    description: 'Lunch reminder rang 1 minute late.',
    userName: 'Meera Patel',
    userEmail: 'meera@example.com',
    userMobile: '+919811122233',
    activePlan: 'Trial',
    submittedAtIso: '2026-12-13T09:00:00.000Z',
    submittedAtIst: '13 Dec 2026, 02:30 PM IST',
    deliveryStatus: 'queued',
  },
];

test('complaint categories include all 5 required categories', () => {
  assert.deepEqual(APP_COMPLAINT_CATEGORIES, [
    'Scanner Issue',
    'Payment / Plan Issue',
    'Alarm / Planner Bug',
    'Account / Login',
    'Other',
  ]);
  assert.equal(COMPLAINT_FORMSUBMIT_ENDPOINT, 'https://formsubmit.co/ajax/nikhilbaghel656@gmail.com');
});

test('FormSubmit complaint payload formats exact subject and attaches full user context', () => {
  const payload = buildFormSubmitComplaintPayload(SAMPLE_COMPLAINTS[0]);
  assert.equal(payload._subject, 'HealthNutri AI App Complaint — Scanner Issue');
  assert.equal(
    buildFormSubmitComplaintSubject('Payment / Plan Issue'),
    'HealthNutri AI App Complaint — Payment / Plan Issue',
  );
  assert.equal(payload.user_name, 'Aarav Sharma');
  assert.equal(payload.user_email, 'aarav@example.com');
  assert.equal(payload.user_mobile, '+919876543210');
  assert.equal(payload.active_plan, 'Pro');
  assert.equal(payload.screenshot_attached, 'scanner-bug.png');
  assert.equal(payload.timestamp_ist, '13 Dec 2026, 01:30 PM IST');
});

test('complaint filtering and counting work accurately for Admin Panel', () => {
  const counts = countComplaintsByCategory(SAMPLE_COMPLAINTS);
  assert.equal(counts.All, 2);
  assert.equal(counts['Scanner Issue'], 1);
  assert.equal(counts['Alarm / Planner Bug'], 1);
  assert.equal(counts.Other, 0);

  const onlyScanner = filterComplaintsByCategory(SAMPLE_COMPLAINTS, 'Scanner Issue');
  assert.equal(onlyScanner.length, 1);
  assert.equal(onlyScanner[0].id, 'cmp_1');
});
