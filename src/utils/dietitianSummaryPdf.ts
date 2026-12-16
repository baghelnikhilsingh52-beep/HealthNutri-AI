import { jsPDF } from 'jspdf';
import type { UserAccount, WeeklyMealPlanState } from '../types/nutriscan';
import {
  PLANNER_AGE_GROUPS,
  type FlexibleDailyTimings,
  type PlannerRoutineProfile,
} from './aiDailyPlannerEngine';
import {
  ALLERGY_OPTIONS,
  DIETARY_CAUTION_OPTIONS,
  type UserFoodRiskProfile,
} from './foodRiskAnalyzerEngine';
import {
  DAY_FULL_LABELS,
  DAY_SHORT_LABELS,
  formatTime12h,
  getDayOfWeekKeyFromDateKey,
  getSlotsForDate,
  ORDERED_DAY_KEYS,
} from './mealPlannerEngine';

function cleanAscii(text: string): string {
  return text
    .replace(/₹/g, 'Rs. ')
    .replace(/[–—]/g, '-')
    .replace(/[•·]/g, ' | ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface DietitianSummaryPdfParams {
  account: UserAccount;
  routineProfile: PlannerRoutineProfile;
  timings: FlexibleDailyTimings;
  riskProfile: UserFoodRiskProfile;
  plan: WeeklyMealPlanState;
  selectedDateKey: string;
  cityLabel: string;
  activeModeLabel: string;
  logoDataUrl?: string | null;
}

/**
 * Generates and downloads a crisp 1-page "My Diet & Habit Summary" PDF
 * tailored for sharing with a Registered Dietitian (RD) or Qualified Doctor.
 */
export function downloadDietAndHabitSummaryPdf(params: DietitianSummaryPdfParams): string {
  const {
    account,
    routineProfile,
    timings,
    riskProfile,
    plan,
    selectedDateKey,
    cityLabel,
    activeModeLabel,
  } = params;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  let y = 36;

  // Top Header Card (Minimalist Dark Charcoal Accent + Official Brand Logo)
  doc.setFillColor(17, 24, 39);
  doc.roundedRect(margin, y, contentWidth, 64, 10, 10, 'F');

  let headerTextX = margin + 16;
  if (params.logoDataUrl) {
    try {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(margin + 12, y + 12, 40, 40, 8, 8, 'F');
      doc.addImage(params.logoDataUrl, 'PNG', margin + 14, y + 14, 36, 36);
      headerTextX = margin + 64;
    } catch {
      headerTextX = margin + 16;
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.text('My Diet & Habit Summary (RD / Doctor Visit Sheet)', headerTextX, y + 25);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(209, 213, 219);
  const generatedStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  doc.text(
    cleanAscii(
      `Prepared via HealthNutri AI | ${generatedStr} | City: ${cityLabel} | Active Mode: ${activeModeLabel}`,
    ),
    headerTextX,
    y + 45,
  );
  y += 78;

  // Section 1: Personal Profile & Daily Nutrition Targets (2-column box)
  const ageGroupLabel =
    PLANNER_AGE_GROUPS.find((g) => g.id === routineProfile.ageGroup)?.label ??
    routineProfile.ageGroup;
  const colW = (contentWidth - 12) / 2;

  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(229, 231, 235);
  doc.roundedRect(margin, y, colW, 104, 8, 8, 'FD');
  doc.roundedRect(margin + colW + 12, y, colW, 104, 8, 8, 'FD');

  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('1. Personal Profile & Routine', margin + 12, y + 18);
  doc.text('2. Daily Targets & Food Habits', margin + colW + 24, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(55, 65, 81);
  const leftLines = [
    `Name: ${cleanAscii(account.fullName)}`,
    `Age / Group: ${account.targets.age} yrs (${cleanAscii(ageGroupLabel)})`,
    `Diet Preference: ${cleanAscii(account.onboarding.dietPreference.replace('_', ' '))}`,
    `Wake / Sleep: ${formatTime12h(timings.wakeUp24)} - ${formatTime12h(timings.sleep24)}`,
    `Weight / BMI: ${account.onboarding.currentWeightKg} kg | BMI ${account.targets.bmi.toFixed(1)} (${account.targets.bmiStatus})`,
  ];
  leftLines.forEach((line, i) => {
    doc.text(line, margin + 12, y + 35 + i * 13);
  });

  const rightLines = [
    `Daily Energy: ${account.targets.dailyCalories} kcal/day`,
    `Macros: P ${account.targets.proteinGrams}g | C ${account.targets.carbsGrams}g | F ${account.targets.fatsGrams}g | Fiber ${account.targets.fiberGrams}g`,
    `Primary Goal: ${cleanAscii(account.onboarding.mainGoal.replace(/_/g, ' '))}`,
    `Meals / Home Cooking: ${cleanAscii(account.onboarding.mealsPerDay.replace(/_/g, ' '))} | ${cleanAscii(account.onboarding.cookAtHome)}`,
    `Activity: ${cleanAscii(account.onboarding.exercises.join(', ') || 'General daily movement')}`,
  ];
  rightLines.forEach((line, i) => {
    const wrapped = doc.splitTextToSize(line, colW - 22) as string[];
    doc.text(wrapped[0] ?? line, margin + colW + 24, y + 35 + i * 13);
  });
  y += 116;

  // Section 3: Saved Food Allergies & Dietary Cautions (Module 9)
  const allergyNames = [
    ...riskProfile.allergies.map(
      (id) => ALLERGY_OPTIONS.find((o) => o.id === id)?.label ?? id,
    ),
    ...riskProfile.customAllergies,
  ];
  const cautionNames = riskProfile.dietaryCautions.map(
    (id) => DIETARY_CAUTION_OPTIONS.find((o) => o.id === id)?.label ?? id,
  );

  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(253, 230, 138);
  doc.roundedRect(margin, y, contentWidth, 56, 8, 8, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(120, 53, 15);
  doc.text('3. Saved Food Allergies & Dietary Cautions (Allergy Guard)', margin + 12, y + 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(146, 64, 14);
  const allergyLine = cleanAscii(
    `Allergies: ${allergyNames.length > 0 ? allergyNames.join(', ') : 'None declared'}`,
  );
  const cautionLine = cleanAscii(
    `Dietary Cautions: ${cautionNames.length > 0 ? cautionNames.join(', ') : 'None declared'}`,
  );
  doc.text((doc.splitTextToSize(allergyLine, contentWidth - 24) as string[])[0] ?? allergyLine, margin + 12, y + 32);
  doc.text((doc.splitTextToSize(cautionLine, contentWidth - 24) as string[])[0] ?? cautionLine, margin + 12, y + 46);
  y += 68;

  // Section 4: Current Daily Meal Plan (Flexible Timings)
  const selectedDayKey = getDayOfWeekKeyFromDateKey(selectedDateKey);
  const slots = getSlotsForDate(plan, selectedDateKey);

  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(
    cleanAscii(
      `4. Current Meal Plan Snapshot (${DAY_FULL_LABELS[selectedDayKey]} - ${selectedDateKey})`,
    ),
    margin,
    y + 10,
  );
  y += 18;

  // Table header
  doc.setFillColor(243, 244, 246);
  doc.rect(margin, y, contentWidth, 20, 'F');
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(55, 65, 81);
  doc.text('Time', margin + 8, y + 13);
  doc.text('Slot', margin + 62, y + 13);
  doc.text('Planned Home Dish & Portion', margin + 148, y + 13);
  doc.text('Kcal / Pro', margin + contentWidth - 68, y + 13);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  slots.forEach((slot, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(250, 250, 250);
      doc.rect(margin, y, contentWidth, 24, 'F');
    }
    doc.setDrawColor(235, 237, 240);
    doc.line(margin, y + 24, margin + contentWidth, y + 24);

    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'bold');
    doc.text(formatTime12h(slot.time24), margin + 8, y + 15);
    doc.setFont('helvetica', 'normal');
    doc.text(cleanAscii(slot.slotLabel).slice(0, 18), margin + 62, y + 15);
    const dishStr = cleanAscii(`${slot.dishName} (${slot.portionNote})`);
    const trimmedDish = (doc.splitTextToSize(dishStr, contentWidth - 224) as string[])[0] ?? dishStr;
    doc.text(trimmedDish, margin + 148, y + 15);
    doc.text(`${slot.calories} kcal / ${slot.protein}g P`, margin + contentWidth - 68, y + 15);
    y += 24;
  });

  // Night Wind-Down Cue Row
  doc.setFillColor(248, 249, 250);
  doc.rect(margin, y, contentWidth, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  doc.text(formatTime12h(timings.nightWindDown24), margin + 8, y + 14);
  doc.text('Night Wind-Down', margin + 62, y + 14);
  doc.setFont('helvetica', 'normal');
  const windText = cleanAscii(routineProfile.nightWindDownNote);
  doc.text(
    (doc.splitTextToSize(windText, contentWidth - 160) as string[])[0] ?? windText,
    margin + 148,
    y + 14,
  );
  y += 34;

  // Section 5: 7-Day Rotation Overview (Compact Lunch & Dinner Summary)
  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('5. 7-Day Weekly Variety Overview (Breakfast | Lunch | Dinner)', margin, y + 8);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  ORDERED_DAY_KEYS.forEach((dayKey) => {
    const daySlots = plan.days[dayKey]?.slots ?? [];
    const bf = daySlots.find((s) => s.slotId === 'breakfast')?.dishName ?? '-';
    const ln = daySlots.find((s) => s.slotId === 'lunch')?.dishName ?? '-';
    const dn = daySlots.find((s) => s.slotId === 'dinner')?.dishName ?? '-';
    const line = cleanAscii(`${DAY_SHORT_LABELS[dayKey]}: ${bf}  |  ${ln}  |  ${dn}`);
    const singleLine = (doc.splitTextToSize(line, contentWidth - 8) as string[])[0] ?? line;
    doc.setTextColor(55, 65, 81);
    doc.text(singleLine, margin + 4, y + 10);
    y += 13.5;
  });

  // Respectful Clinical Footer Disclaimer (Bottom of Page 1)
  const footerY = Math.max(y + 14, 755);
  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(229, 231, 235);
  doc.roundedRect(margin, footerY, contentWidth, 54, 8, 8, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(17, 24, 39);
  doc.text('Educational Nutrition Summary - Not a Medical Prescription', margin + 12, footerY + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(75, 85, 99);
  const disclaimer =
    'HealthNutri AI provides educational daily nutrition planning based on ICMR-NIN whole-food references. Medical conditions (diabetes, BP, thyroid, pregnancy, kidney/heart care), clinical deficiencies, or severe allergies require personalized guidance from a Registered Dietitian (RD) or Qualified Doctor.';
  const discLines = doc.splitTextToSize(disclaimer, contentWidth - 24) as string[];
  discLines.slice(0, 3).forEach((line, idx) => {
    doc.text(line, margin + 12, footerY + 28 + idx * 10);
  });

  const safeFileName = `HealthNutri_Diet_Habit_Summary_${account.fullName
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .slice(0, 28)}.pdf`;
  doc.save(safeFileName);
  return safeFileName;
}
