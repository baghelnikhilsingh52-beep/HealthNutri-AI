import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeProgressPhotoDelta,
  evaluateFoodGateResult,
  evaluateProgressPhotoGateResult,
  FOOD_REJECTION_MESSAGE,
  FOOD_REJECTION_TITLE,
  getProgressCategoryBadge,
  INDIAN_VISION_SYSTEM_INSTRUCTION,
  PROGRESS_PHOTO_GATE_SYSTEM_INSTRUCTION,
  PROGRESS_PHOTO_REJECTION_MESSAGE,
  PROGRESS_PHOTO_REJECTION_TITLE,
} from './geminiVisionConfig';

test('Food gatekeeper accepts cooked food, fresh/dried vegetables, fruits, and dry fruits', () => {
  const acceptedSamples = [
    { isEdibleFood: true, itemCategory: 'cooked_food', detectedObjectLabel: 'Besan Kadhi Pakora' },
    { isEdibleFood: true, itemCategory: 'fresh_vegetable', detectedObjectLabel: 'Fresh Tomatoes & Spinach' },
    { isEdibleFood: true, itemCategory: 'dried_vegetable', detectedObjectLabel: 'Kasuri Methi & Dried Mushrooms' },
    { isEdibleFood: true, itemCategory: 'fresh_fruit', detectedObjectLabel: 'Fresh Pomegranate & Apple' },
    { isEdibleFood: true, itemCategory: 'dry_fruit_and_nuts', detectedObjectLabel: 'Almonds, Cashews & Anjeer' },
    { isEdibleFood: true, itemCategory: 'beverage_or_dairy', detectedObjectLabel: 'Masala Chaas & Curd' },
  ];

  for (const sample of acceptedSamples) {
    const res = evaluateFoodGateResult(sample, 'scan_food');
    assert.equal(res.accepted, true, `Expected ${sample.itemCategory} to be accepted`);
    assert.equal(res.itemCategory, sample.itemCategory);
  }
});

test('Food gatekeeper allows packaged_food_label ONLY in food_label mode', () => {
  const labelSample = {
    isEdibleFood: true,
    itemCategory: 'packaged_food_label',
    detectedObjectLabel: 'FSSAI Nutrition Facts Table',
  };

  const inLabelMode = evaluateFoodGateResult(labelSample, 'food_label');
  assert.equal(inLabelMode.accepted, true);
  assert.equal(inLabelMode.itemCategory, 'packaged_food_label');

  const inFoodMode = evaluateFoodGateResult(labelSample, 'scan_food');
  assert.equal(inFoodMode.accepted, false);
  assert.equal(inFoodMode.itemCategory, 'non_food_rejected');
  assert.equal(inFoodMode.title, FOOD_REJECTION_TITLE);
});

test('Food gatekeeper strictly rejects dresses, selfies, electronics, and objects', () => {
  const rejectedSamples = [
    { isEdibleFood: false, itemCategory: 'non_food_rejected', detectedObjectLabel: 'Clothing / Dress' },
    { isEdibleFood: false, itemCategory: 'non_food_rejected', detectedObjectLabel: 'Human Selfie / Face' },
    { isEdibleFood: false, itemCategory: 'cooked_food', detectedObjectLabel: 'Mobile Phone' },
    { isEdibleFood: true, itemCategory: 'non_food_rejected', detectedObjectLabel: 'Office Furniture' },
  ];

  for (const sample of rejectedSamples) {
    const res = evaluateFoodGateResult(sample, 'scan_food');
    assert.equal(res.accepted, false);
    assert.equal(res.itemCategory, 'non_food_rejected');
    assert.equal(res.detectedObjectLabel, sample.detectedObjectLabel);
    assert.equal(res.title, FOOD_REJECTION_TITLE);
    assert.equal(res.message, FOOD_REJECTION_MESSAGE);
  }
});

test('Progress photo gatekeeper accepts full body, physique, and face/skin closeups', () => {
  const accepted = [
    { isValidBodyOrSkinPhoto: true, photoSubject: 'full_body_physique', detectedObjectLabel: 'Full Body Mirror Photo' },
    { isValidBodyOrSkinPhoto: true, photoSubject: 'partial_body_fitness', detectedObjectLabel: 'Upper Body Fitness Shot' },
    { isValidBodyOrSkinPhoto: true, photoSubject: 'face_or_skin_closeup', detectedObjectLabel: 'Face & Skin Close-up' },
  ];

  for (const sample of accepted) {
    const res = evaluateProgressPhotoGateResult(sample);
    assert.equal(res.accepted, true);
    assert.equal(res.photoSubject, sample.photoSubject);
  }
});

test('Progress photo gatekeeper rejects food plates, empty clothes, electronics, and pets', () => {
  const rejected = [
    { isValidBodyOrSkinPhoto: false, photoSubject: 'rejected_non_body', detectedObjectLabel: 'Indian Food Plate' },
    { isValidBodyOrSkinPhoto: false, photoSubject: 'rejected_non_body', detectedObjectLabel: 'Empty Dress on Hanger' },
    { isValidBodyOrSkinPhoto: true, photoSubject: 'rejected_non_body', detectedObjectLabel: 'Laptop & Desk' },
  ];

  for (const sample of rejected) {
    const res = evaluateProgressPhotoGateResult(sample);
    assert.equal(res.accepted, false);
    assert.equal(res.photoSubject, 'rejected_non_body');
    assert.equal(res.detectedObjectLabel, sample.detectedObjectLabel);
    assert.equal(res.title, PROGRESS_PHOTO_REJECTION_TITLE);
    assert.equal(res.message, PROGRESS_PHOTO_REJECTION_MESSAGE);
  }
});

test('computeProgressPhotoDelta and getProgressCategoryBadge format weight deltas and Body/Skin tags accurately', () => {
  const loss = computeProgressPhotoDelta(74.5, 72.1, 'kg');
  assert.deepEqual(loss, { deltaValue: -2.4, formatted: '-2.4 kg', direction: 'loss' });

  const gain = computeProgressPhotoDelta(62.0, 63.8, 'kg');
  assert.deepEqual(gain, { deltaValue: 1.8, formatted: '+1.8 kg', direction: 'gain' });

  const same = computeProgressPhotoDelta(70.0, 70.0, 'kg');
  assert.deepEqual(same, { deltaValue: 0, formatted: '0.0 kg', direction: 'same' });

  assert.equal(getProgressCategoryBadge('full_body').shortBadge, 'Body');
  assert.equal(getProgressCategoryBadge('upper_body').shortBadge, 'Body');
  assert.equal(getProgressCategoryBadge('face_skin').shortBadge, 'Skin');
  assert.equal(getProgressCategoryBadge(undefined, 'face_or_skin_closeup').shortBadge, 'Skin');
});

test('System instructions explicitly cover dried vegetables, dry fruits, and body/skin boundaries', () => {
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /dried_vegetable/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /dry_fruit_and_nuts/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /kasuri methi/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /non_food_rejected/i);
  assert.match(PROGRESS_PHOTO_GATE_SYSTEM_INSTRUCTION, /full_body_physique/i);
  assert.match(PROGRESS_PHOTO_GATE_SYSTEM_INSTRUCTION, /face_or_skin_closeup/i);
  assert.match(PROGRESS_PHOTO_GATE_SYSTEM_INSTRUCTION, /rejected_non_body/i);
});
