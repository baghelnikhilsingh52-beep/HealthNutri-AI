import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_EMAIL,
  checkFeatureAccess,
  createInitialStarterSubscription,
  createInitialTrialSubscription,
  createPaidSubscription,
  formatSubscriptionBadge,
  getRemainingTrialDays,
  PLAN_CATALOG,
  PLAN_ORDER,
  resolveEffectiveTier,
} from './planConfig';
import { buildLeadsCsv, isSafeWebhookUrl } from '../services/leadNotifier';

test('4-tier INR pricing catalog matches exact Starter (300), Plus (500), Pro (3000), and Elite (4500) rules', () => {
  assert.deepEqual(PLAN_ORDER, ['starter', 'plus', 'pro', 'elite']);
  assert.equal(PLAN_CATALOG.starter.priceInr, 300);
  assert.equal(PLAN_CATALOG.starter.billingCycle, 'monthly');
  assert.equal(PLAN_CATALOG.plus.priceInr, 500);
  assert.equal(PLAN_CATALOG.plus.billingCycle, 'monthly');
  assert.equal(PLAN_CATALOG.pro.priceInr, 3000);
  assert.equal(PLAN_CATALOG.pro.billingCycle, 'yearly');
  assert.equal(PLAN_CATALOG.pro.highlightBadge, 'Most Popular');
  assert.equal(PLAN_CATALOG.elite.priceInr, 4500);
  assert.equal(PLAN_CATALOG.elite.billingCycle, 'yearly');
  assert.equal(PLAN_CATALOG.elite.highlightBadge, 'Unlimited Flagship');
});

test('Default new user Starter subscription and 4-day Elite trial behavior work cleanly', () => {
  const start = new Date('2026-12-01T10:00:00.000Z');
  const starter = createInitialStarterSubscription(start);
  assert.equal(resolveEffectiveTier(starter, start), 'starter');
  assert.equal(formatSubscriptionBadge(starter, start), 'Starter · ₹300/mo');

  const trial = createInitialTrialSubscription(start);
  const day2 = new Date('2026-12-02T10:00:00.000Z');
  assert.equal(resolveEffectiveTier(trial, day2), 'trial_active');
  assert.equal(getRemainingTrialDays(trial, day2), 3);
  assert.equal(formatSubscriptionBadge(trial, day2), 'Free Trial: 3 days left');
  assert.equal(checkFeatureAccess(trial, 'ai_food_scanner', 25, day2).allowed, true);
  assert.equal(checkFeatureAccess(trial, 'ai_kitchen', 0, day2).allowed, true);

  const day5 = new Date('2026-12-05T10:01:00.000Z');
  assert.equal(resolveEffectiveTier(trial, day5), 'trial_expired');
  const expiredScan = checkFeatureAccess(trial, 'ai_food_scanner', 0, day5);
  assert.equal(expiredScan.allowed, false);
});

test('Starter vs Plus vs Pro vs Elite feature gating enforces exact daily scan limits', () => {
  const starterSub = createPaidSubscription('starter', 'monthly', 'UPI');
  const plusSub = createPaidSubscription('plus', 'monthly', 'UPI');
  const proSub = createPaidSubscription('pro', 'yearly', 'UPI');
  const eliteSub = createPaidSubscription('elite', 'yearly', 'Card');

  assert.equal(checkFeatureAccess(starterSub, 'ai_food_scanner', 2).allowed, true);
  assert.equal(checkFeatureAccess(starterSub, 'ai_food_scanner', 3).allowed, false);
  assert.equal(checkFeatureAccess(starterSub, 'pdf_report', 0).allowed, false);
  assert.equal(checkFeatureAccess(starterSub, 'ai_kitchen', 0).allowed, false);

  assert.equal(checkFeatureAccess(plusSub, 'ai_food_scanner', 4).allowed, true);
  assert.equal(checkFeatureAccess(plusSub, 'ai_food_scanner', 5).allowed, false);
  assert.equal(checkFeatureAccess(plusSub, 'pdf_report', 0).allowed, true);
  assert.equal(checkFeatureAccess(plusSub, 'ai_kitchen', 0).allowed, true);

  assert.equal(checkFeatureAccess(proSub, 'ai_food_scanner', 14).allowed, true);
  assert.equal(checkFeatureAccess(proSub, 'ai_food_scanner', 15).allowed, false);
  assert.equal(proSub.planLabel, 'Pro · ₹3,000/yr');

  assert.equal(checkFeatureAccess(eliteSub, 'ai_food_scanner', 100).allowed, true);
  assert.equal(eliteSub.planLabel, 'Elite · ₹4,500/yr');
});

test('Lead webhook validation blocks localhost/private IPs and accepts HTTPS endpoints', () => {
  assert.equal(ADMIN_EMAIL, 'nikhilbaghel656@gmail.com');
  assert.equal(isSafeWebhookUrl('https://formspree.io/f/xyz123'), true);
  assert.equal(isSafeWebhookUrl('http://formspree.io/f/xyz123'), false);
  assert.equal(isSafeWebhookUrl('https://localhost:3000/hook'), false);
  assert.equal(isSafeWebhookUrl('https://127.0.0.1/hook'), false);
  assert.equal(isSafeWebhookUrl('https://169.254.169.254/latest/meta-data'), false);

  const csv = buildLeadsCsv([
    {
      id: '1',
      uid: 'u1',
      fullName: 'Aarav Sharma',
      mobileNumber: '+919876543210',
      email: 'aarav@example.com',
      cityLocation: 'Bhopal, Madhya Pradesh',
      dietPreference: 'Vegetarian',
      primaryGoal: 'Lose weight',
      selectedPlan: 'Starter · ₹300/mo',
      planTier: 'starter',
      registeredAtIso: '2026-12-12T10:00:00.000Z',
      registeredAtIst: '12 Dec 2026, 03:30 pm IST',
      webhookStatus: 'queued',
    },
  ]);
  assert.ok(csv.includes('Aarav Sharma'));
  assert.ok(csv.includes('+919876543210'));
});
