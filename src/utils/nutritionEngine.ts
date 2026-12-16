import type {
  ActivityLevel,
  DateOfBirth,
  DietPreference,
  NutritionGoal,
  NutritionTargets,
  OnboardingData,
  WeightPace,
} from '../types/nutriscan';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
};

export const PACE_CALORIE_DELTA: Record<WeightPace, number> = {
  gentle: 250,
  steady: 425,
  ambitious: 550,
};

export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462);
}

export function lbsToKg(lbs: number): number {
  return Math.round(lbs / 2.20462);
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { feet, inches };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54);
}

export function calculateAgeFromDob(dob: DateOfBirth, referenceDate: Date = new Date()): number {
  const monthIdx = Math.max(0, MONTHS.indexOf(dob.month));
  const birthYear = dob.year;
  const birthDay = dob.day;

  let age = referenceDate.getFullYear() - birthYear;
  const currentMonth = referenceDate.getMonth();
  const currentDay = referenceDate.getDate();

  if (currentMonth < monthIdx || (currentMonth === monthIdx && currentDay < birthDay)) {
    age -= 1;
  }

  return Math.max(13, Math.min(100, age));
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  const heightM = Math.max(1.2, heightCm / 100);
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export function classifyBmi(bmi: number): NutritionTargets['bmiStatus'] {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Healthy';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

/**
 * Scientific Mifflin-St Jeor equation + goal & Indian diet-adapted macro calculation.
 */
export function calculateNutritionTargets(
  data: OnboardingData,
  referenceDate: Date = new Date(),
): NutritionTargets {
  const age = calculateAgeFromDob(data.dob, referenceDate);
  const weightKg = Math.max(35, Math.min(200, data.currentWeightKg));
  const heightCm = Math.max(130, Math.min(220, data.heightCm));

  const baseMifflin = 10 * weightKg + 6.25 * heightCm - 5 * age;
  let sexOffset = -78; // Neutral midpoint for 'other' / 'prefer_not_to_say'
  if (data.sex === 'male') sexOffset = 5;
  else if (data.sex === 'female') sexOffset = -161;

  const bmr = Math.round(baseMifflin + sexOffset);
  const multiplier = ACTIVITY_MULTIPLIERS[data.activityLevel] ?? 1.375;
  const tdee = Math.round(bmr * multiplier);

  const paceDelta = PACE_CALORIE_DELTA[data.weeklyPace] ?? 350;
  let targetCalories = tdee;

  if (data.mainGoal === 'lose_weight') {
    targetCalories = tdee - paceDelta;
  } else if (data.mainGoal === 'gain_muscle') {
    targetCalories = tdee + Math.round(paceDelta * 0.75);
  } else if (data.targetWeightKg < weightKg - 2) {
    targetCalories = tdee - Math.round(paceDelta * 0.5);
  } else if (data.targetWeightKg > weightKg + 2) {
    targetCalories = tdee + Math.round(paceDelta * 0.5);
  }

  // Healthy calorie floor (especially protective for teens < 18)
  const safeMin = age < 18 ? 1600 : data.sex === 'female' ? 1250 : 1450;
  const dailyCalories = Math.max(safeMin, Math.min(4200, Math.round(targetCalories / 10) * 10));

  // Macro ratio tailored by goal + Indian dietary preference
  let proteinPct = 0.25;
  let fatsPct = 0.27;

  if (data.mainGoal === 'gain_muscle') {
    proteinPct = 0.30;
    fatsPct = 0.24;
  } else if (data.mainGoal === 'lose_weight') {
    proteinPct = 0.28;
    fatsPct = 0.26;
  } else if (data.mainGoal === 'gut_health') {
    proteinPct = 0.24;
    fatsPct = 0.26;
  }

  // Slightly refine carb/protein balance for purely plant/Jain diets while keeping protein ambitious
  if (data.dietPreference === 'vegan' || data.dietPreference === 'jain') {
    proteinPct = Math.max(0.22, proteinPct - 0.02);
  }

  const carbsPct = 1 - proteinPct - fatsPct;

  const proteinGrams = Math.round((dailyCalories * proteinPct) / 4);
  const carbsGrams = Math.round((dailyCalories * carbsPct) / 4);
  const fatsGrams = Math.round((dailyCalories * fatsPct) / 9);
  const fiberGrams = Math.max(25, Math.round((dailyCalories / 1000) * 14));

  const bmi = calculateBmi(weightKg, heightCm);
  const bmiStatus = classifyBmi(bmi);

  return {
    age,
    bmr,
    tdee,
    dailyCalories,
    proteinGrams,
    carbsGrams,
    fatsGrams,
    fiberGrams,
    bmi,
    bmiStatus,
  };
}

export const GOAL_LABELS: Record<NutritionGoal, string> = {
  maintain_wellness: 'Maintain general wellness',
  improve_nutrition: 'Improve overall nutrition',
  lose_weight: 'Lose weight',
  gain_muscle: 'Gain muscle & weight',
  gut_health: 'Support gut health',
  healthy_habits: 'Build healthy eating habits',
  learn_indian_foods: 'Learn about Indian foods',
};

export const DIET_LABELS: Record<DietPreference, string> = {
  standard: 'Standard',
  vegetarian: 'Vegetarian',
  eggetarian: 'Eggetarian',
  non_vegetarian: 'Non-Vegetarian',
  vegan: 'Vegan',
  jain: 'Jain',
  pescatarian: 'Pescatarian',
  other: 'Other',
};

export const DEFAULT_ONBOARDING_DATA: OnboardingData = {
  language: 'EN',
  sex: 'male',
  activityLevel: 'moderately_active',
  discoverySource: 'instagram',
  targetWeightKg: 66,
  targetWeightUnit: 'kg',
  weeklyPace: 'steady',
  heightCm: 172,
  heightUnit: 'cm',
  currentWeightKg: 72,
  currentWeightUnit: 'kg',
  dob: { month: 'Jun', day: 15, year: 1998 },
  nutritionSupport: 'not_currently',
  dietPreference: 'vegetarian',
  allergies: ['none'],
  mainGoal: 'improve_nutrition',
  exercises: ['walking', 'yoga'],
  foodHabits: ['tea_coffee', 'home_cooked', 'fruits_vegetables'],
  mealsPerDay: '3',
  cookAtHome: 'yes',
  city: 'Bhopal',
  state: 'Madhya Pradesh',
};
