import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSmartIcmrCoachFallback,
  buildSmartIcmrFixFallback,
  buildSmartIcmrVisionFallback,
} from './icmrSmartFallbackEngine';
import { getIstDateKey } from './usageLimitsEngine';

test('buildSmartIcmrCoachFallback returns rich ICMR-NIN comparison, safety notes, and Buy chips without throwing', () => {
  const vegAnswer = buildSmartIcmrCoachFallback({
    message: 'Compare paneer vs soya chunks protein per 100g',
    profile: {
      dietPreference: 'vegetarian',
      city: 'Bhopal, Madhya Pradesh',
      mainGoal: 'build_muscle',
      activeActivityName: 'Gym Strength',
      allergies: ['dairy_lactose'],
      dietaryCautions: ['high_sodium'],
      todayHabits: {
        waterGlasses: 4,
        teaCups: 2,
        teaWithSugar: true,
        addedSugarTsp: 2,
        vegetablesKatori: 1,
        fruitsServings: 1,
        biscuitsCount: 2,
        namkeenKatori: 0,
      },
    },
  });

  assert.equal(vegAnswer.grounded, false);
  assert.equal(vegAnswer.model, 'icmr-nin-smart-coach');
  assert.ok(vegAnswer.reply.includes('|'));
  assert.ok(vegAnswer.reply.includes('[[BUY:'));
  assert.ok(vegAnswer.reply.includes('Dairy Caution Guard'));
  assert.ok(Array.isArray(vegAnswer.sources));

  const hindiAnswer = buildSmartIcmrCoachFallback({
    message: 'सफेद ब्रेड और आटा रोटी में फाइबर कितना है?',
    profile: {
      dietPreference: 'vegetarian',
    },
  });
  assert.ok(hindiAnswer.reply.includes('ICMR-NIN'));
  assert.ok(hindiAnswer.reply.includes('[[BUY:'));
});

test('buildSmartIcmrVisionFallback and buildSmartIcmrFixFallback return calibrated diet-aware meals', () => {
  const veganPlate = buildSmartIcmrVisionFallback({
    dietPreference: 'vegan',
    scanMode: 'scan_food',
  });
  assert.equal(veganPlate.model, 'icmr-nin-calibrated');
  assert.ok(veganPlate.items.length >= 3);
  assert.ok(veganPlate.bodySystemsSupported.length >= 2);
  assert.ok(
    veganPlate.items.every((item) => !/curd|paneer|egg|chicken|ghee/i.test(item.name)),
  );

  const labelScan = buildSmartIcmrVisionFallback({
    dietPreference: 'vegetarian',
    scanMode: 'food_label',
  });
  assert.ok(labelScan.items.length >= 1);

  const fixed = buildSmartIcmrFixFallback({
    currentItems: veganPlate.items,
    correctionPrompt: 'Cooked in ghee, only 2 rotis',
  });
  assert.equal(fixed.model, 'icmr-nin-calibrated');
  assert.ok(fixed.items.length >= 1);
  assert.ok(fixed.appliedSummary.length > 0);
});

test('getIstDateKey rolls over cleanly at midnight IST (18:30 UTC)', () => {
  // 2026-12-15 18:29 UTC === 2026-12-15 23:59 IST
  const beforeIstMidnight = new Date('2026-12-15T18:29:00.000Z');
  // 2026-12-15 18:30 UTC === 2026-12-16 00:00 IST
  const atIstMidnight = new Date('2026-12-15T18:30:00.000Z');

  assert.equal(getIstDateKey(beforeIstMidnight), '2026-12-15');
  assert.equal(getIstDateKey(atIstMidnight), '2026-12-16');
});
