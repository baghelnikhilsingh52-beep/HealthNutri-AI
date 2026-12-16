import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAgeFromDob,
  calculateBmi,
  calculateNutritionTargets,
  classifyBmi,
  cmToFeetInches,
  DEFAULT_ONBOARDING_DATA,
  feetInchesToCm,
  kgToLbs,
  lbsToKg,
} from './nutritionEngine';

test('unit conversions convert cleanly between metric and imperial', () => {
  assert.equal(kgToLbs(70), 154);
  assert.equal(lbsToKg(154), 70);
  const imperial = cmToFeetInches(175);
  assert.equal(imperial.feet, 5);
  assert.equal(imperial.inches, 9);
  assert.equal(feetInchesToCm(5, 9), 175);
});

test('DOB age calculation computes exact age before and after birthday', () => {
  const ref = new Date(2026, 5, 10); // June 10, 2026
  assert.equal(calculateAgeFromDob({ month: 'Jun', day: 15, year: 1998 }, ref), 27);
  assert.equal(calculateAgeFromDob({ month: 'Jun', day: 5, year: 1998 }, ref), 28);
});

test('Mifflin-St Jeor targets vary accurately across sex, goal, and activity', () => {
  const ref = new Date(2026, 11, 12);
  const maleLose = calculateNutritionTargets(
    {
      ...DEFAULT_ONBOARDING_DATA,
      sex: 'male',
      heightCm: 175,
      currentWeightKg: 82,
      targetWeightKg: 72,
      activityLevel: 'moderately_active',
      mainGoal: 'lose_weight',
      weeklyPace: 'steady',
      dob: { month: 'Jan', day: 10, year: 1996 },
    },
    ref,
  );

  const maleGain = calculateNutritionTargets(
    {
      ...DEFAULT_ONBOARDING_DATA,
      sex: 'male',
      heightCm: 175,
      currentWeightKg: 62,
      targetWeightKg: 70,
      activityLevel: 'very_active',
      mainGoal: 'gain_muscle',
      weeklyPace: 'steady',
      dob: { month: 'Jan', day: 10, year: 1996 },
    },
    ref,
  );

  assert.equal(maleLose.age, 30);
  assert.equal(maleLose.bmi, 26.8);
  assert.equal(maleLose.bmiStatus, 'Overweight');
  assert.ok(maleLose.dailyCalories < maleLose.tdee, 'Weight loss target must be below TDEE');
  assert.ok(maleGain.dailyCalories > maleGain.tdee, 'Muscle gain target must exceed TDEE');
  assert.ok(maleGain.proteinGrams > 120, 'Muscle gain should set high protein target');
});

test('BMI classification covers all categories', () => {
  assert.equal(classifyBmi(calculateBmi(50, 175)), 'Underweight');
  assert.equal(classifyBmi(calculateBmi(68, 175)), 'Healthy');
  assert.equal(classifyBmi(calculateBmi(82, 175)), 'Overweight');
  assert.equal(classifyBmi(calculateBmi(100, 175)), 'Obese');
});
