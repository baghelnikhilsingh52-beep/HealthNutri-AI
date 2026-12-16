import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPdfReportDataset, getPdfReportFileName } from './pdfReportGenerator';
import { createDefaultWeeklyMealPlan } from './mealPlannerEngine';
import { calculateNutritionTargets, DEFAULT_ONBOARDING_DATA } from './nutritionEngine';
import { createInitialTrialSubscription } from '../config/planConfig';
import type { DailyIntake, UserAccount } from '../types/nutriscan';

function makeTestAccount(): UserAccount {
  const now = new Date(2026, 11, 13);
  return {
    id: 'usr_pdf_test',
    fullName: 'Nikhil Baghel',
    email: 'nikhilbaghel656@gmail.com',
    mobileNumber: '+919876543210',
    authProvider: 'password',
    onboarding: {
      ...DEFAULT_ONBOARDING_DATA,
      currentWeightKg: 72,
      targetWeightKg: 68,
      dietPreference: 'vegetarian',
    },
    targets: calculateNutritionTargets(DEFAULT_ONBOARDING_DATA, now),
    subscription: createInitialTrialSubscription(now),
    hasChosenPlan: true,
    streakDays: 4,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

test('getPdfReportFileName formats exact HealthNutri_Food_Report_YYYY-MM-DD.pdf', () => {
  const name = getPdfReportFileName(new Date(2026, 11, 13));
  assert.equal(name, 'HealthNutri_Food_Report_2026-12-13.pdf');
});

test('buildPdfReportDataset aggregates meal logs, micronutrients, and optional 7-day planner rows', () => {
  const account = makeTestAccount();
  const plan = createDefaultWeeklyMealPlan('vegetarian');
  const refDate = new Date(2026, 11, 13);

  const intakes: Record<string, DailyIntake> = {
    '2026-12-13': {
      dateKey: '2026-12-13',
      calories: 549,
      protein: 18.8,
      carbs: 84.8,
      fats: 12.8,
      fiber: 13.5,
      calciumMg: 183,
      ironMg: 6.5,
      potassiumMg: 825,
      sodiumMg: 593,
      addedSugarG: 7,
      manualSugarG: 0,
      waterGlasses: 6,
      scansUsed: 1,
      mealsLogged: [
        {
          id: 'm_1',
          name: 'Besan Kadhi Pakora & 3 Roti',
          dishNames: ['Besan Kadhi Pakora', 'Whole Wheat Tawa Roti', 'Cucumber Salad'],
          mealType: 'Lunch',
          calories: 549,
          protein: 18.8,
          carbs: 84.8,
          fats: 12.8,
          micronutrients: {
            fiber: 13.5,
            calciumMg: 183,
            ironMg: 6.5,
            potassiumMg: 825,
            sodiumMg: 593,
            addedSugarG: 7,
          },
          healthScore: 9.2,
          healthLabel: 'Very Nutritious',
          time: '01:30 PM',
          items: [
            { name: 'Besan Kadhi Pakora', portion: '1 katori (180g)', calories: 215, protein: 7.6 },
          ],
          bodyBenefits: ['High fiber'],
          smartTip: 'Great balance',
        },
      ],
    },
  };

  const withPlan = buildPdfReportDataset(account, intakes, plan, {
    range: '7d',
    includeWeeklyPlan: true,
    referenceDate: refDate,
  });

  assert.equal(withPlan.fileName, 'HealthNutri_Food_Report_2026-12-13.pdf');
  assert.equal(withPlan.totalMealsLogged, 1);
  assert.equal(withPlan.averages.calories, 549);
  assert.equal(withPlan.averages.calciumMg, 183);
  assert.equal(withPlan.mealRows[0].healthScoreLabel, '9.2/10');
  assert.equal(withPlan.plannerRows.length, 42); // 7 days * 6 slots

  const withoutPlan = buildPdfReportDataset(account, intakes, plan, {
    range: 'today',
    includeWeeklyPlan: false,
    referenceDate: refDate,
  });
  assert.equal(withoutPlan.plannerRows.length, 0);
  assert.equal(withoutPlan.daysCovered, 1);
});
