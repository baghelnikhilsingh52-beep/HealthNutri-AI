import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_COACH_STARTER_CHIPS,
  buildAiCoachSystemInstruction,
  extractGroundingSources,
} from './aiCoachHelpers';

test('AI Coach exposes all 5 required lifestyle & food starter chips', () => {
  const labels = AI_COACH_STARTER_CHIPS.map((c) => c.label);
  assert.deepEqual(labels, [
    'Liver & Detox Foods',
    'Skin Glow Diet',
    'Meditation & Focus Food',
    'Running Energy',
    'Healthy Aging Diet',
  ]);
});

test('buildAiCoachSystemInstruction personalizes profile, ICMR-NIN, Hinglish/EN, and medical safety', () => {
  const instruction = buildAiCoachSystemInstruction({
    dietPreference: 'vegetarian',
    age: 64,
    weightKg: 72,
    mainGoal: 'maintain_wellness',
    allergies: ['peanuts'],
    language: 'HI',
    dailyCalories: 1750,
    proteinGrams: 78,
    city: 'Bhopal',
  });

  assert.match(instruction, /ICMR-NIN/);
  assert.match(instruction, /vegetarian/i);
  assert.match(instruction, /64 years/);
  assert.match(instruction, /72 kg/);
  assert.match(instruction, /peanuts/i);
  assert.match(instruction, /Hinglish/i);
  assert.match(instruction, /not medical treatment/i);
  assert.match(instruction, /senior citizens/i);
});

test('extractGroundingSources keeps only valid unique HTTPS links and caps at 5', () => {
  const chunks = [
    { web: { uri: 'https://nin.res.in/dietaryguidelines', title: 'ICMR-NIN Guidelines' } },
    { web: { uri: 'https://nin.res.in/dietaryguidelines', title: 'Duplicate' } },
    { web: { uri: 'javascript:alert(1)', title: 'Bad XSS' } },
    { web: { uri: 'http://insecure.example.com', title: 'HTTP Rejected' } },
    { web: { uri: 'https://www.who.int/nutrition', title: 'WHO Nutrition' } },
  ];

  const sources = extractGroundingSources(chunks);
  assert.equal(sources.length, 2);
  assert.equal(sources[0].uri, 'https://nin.res.in/dietaryguidelines');
  assert.equal(sources[0].title, 'ICMR-NIN Guidelines');
  assert.equal(sources[1].uri, 'https://www.who.int/nutrition');
});
