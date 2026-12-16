import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  DailyIntake,
  UserAccount,
  WeeklyMealPlanState,
} from '../types/nutriscan';
import { DIET_LABELS, GOAL_LABELS } from './nutritionEngine';
import {
  buildSunToSatPlannerStrip,
  formatLocalDateKey,
  formatTime12h,
  getSlotsForDate,
} from './mealPlannerEngine';

export type PdfReportRange = 'today' | '7d' | '30d';

export interface PdfReportOptions {
  range: PdfReportRange;
  includeWeeklyPlan: boolean;
  referenceDate?: Date;
  logoDataUrl?: string | null;
}

export interface PdfMealLogRow {
  dateKey: string;
  time: string;
  dishAndPortion: string;
  cookingStyle: string;
  calories: number;
  macrosLabel: string;
  healthScoreLabel: string;
}

export interface PdfPlannerRow {
  dateLabel: string;
  dayName: string;
  timeLabel: string;
  plannedDish: string;
  targetCalories: string;
}

export interface PdfReportDataset {
  fileName: string;
  generatedLabel: string;
  periodLabel: string;
  daysCovered: number;
  activeLoggedDays: number;
  totalMealsLogged: number;
  profile: {
    name: string;
    email: string;
    age: number;
    currentWeightKg: number;
    goalWeightKg: number;
    bmiLabel: string;
    dietLabel: string;
    goalLabel: string;
  };
  averages: {
    calories: number;
    calorieGoal: number;
    protein: number;
    carbs: number;
    fats: number;
    fiber: number;
    sugar: number;
    calciumMg: number;
    ironMg: number;
    potassiumMg: number;
    sodiumMg: number;
  };
  mealRows: PdfMealLogRow[];
  plannerRows: PdfPlannerRow[];
}

function inferCookingStyle(mealName: string, smartTip?: string): string {
  const combined = `${mealName} ${smartTip ?? ''}`.toLowerCase();
  if (/ghee|butter|makhan/.test(combined)) return 'With Ghee';
  if (/pakora|puri|samosa|fried|bhature/.test(combined)) return 'Fried / Rich';
  if (/salad|curd|dahi|phulka|tawa|steamed|boiled|sprouts|chaas/.test(combined)) {
    return 'Low Oil / Home';
  }
  return 'Home-Style Medium Oil';
}

export function getPdfReportFileName(referenceDate: Date = new Date()): string {
  return `HealthNutri_Food_Report_${formatLocalDateKey(referenceDate)}.pdf`;
}

export function buildPdfReportDataset(
  account: UserAccount,
  allDailyIntakes: Record<string, DailyIntake>,
  weeklyPlan: WeeklyMealPlanState,
  options: PdfReportOptions,
): PdfReportDataset {
  const refDate = options.referenceDate ?? new Date();
  const daysCovered = options.range === 'today' ? 1 : options.range === '7d' ? 7 : 30;
  const dateKeys: string[] = [];

  for (let i = 0; i < daysCovered; i++) {
    const dt = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - i);
    dateKeys.push(formatLocalDateKey(dt));
  }

  const startKey = dateKeys[dateKeys.length - 1];
  const endKey = dateKeys[0];
  const periodLabel =
    options.range === 'today'
      ? `Today (${endKey})`
      : options.range === '7d'
        ? `Last 7 Days (${startKey} to ${endKey})`
        : `Last 30 Days (${startKey} to ${endKey})`;

  const mealRows: PdfMealLogRow[] = [];
  let sumCalories = 0;
  let sumProtein = 0;
  let sumCarbs = 0;
  let sumFats = 0;
  let sumFiber = 0;
  let sumSugar = 0;
  let sumCalcium = 0;
  let sumIron = 0;
  let sumPotassium = 0;
  let sumSodium = 0;
  let activeLoggedDays = 0;

  for (const dateKey of dateKeys) {
    const intake = allDailyIntakes[dateKey];
    if (!intake) continue;

    const hasActivity = intake.mealsLogged.length > 0 || intake.calories > 0;
    if (hasActivity) {
      activeLoggedDays += 1;
      sumCalories += intake.calories;
      sumProtein += intake.protein;
      sumCarbs += intake.carbs;
      sumFats += intake.fats;
      sumFiber += intake.fiber;
      sumSugar += intake.addedSugarG;
      sumCalcium += intake.calciumMg;
      sumIron += intake.ironMg;
      sumPotassium += intake.potassiumMg;
      sumSodium += intake.sodiumMg;
    }

    for (const meal of intake.mealsLogged) {
      const portionText =
        meal.items && meal.items.length > 0
          ? meal.items.map((it) => `${it.name} (${it.portion})`).join(', ')
          : meal.name;
      mealRows.push({
        dateKey,
        time: meal.time || meal.mealType,
        dishAndPortion: portionText.slice(0, 120),
        cookingStyle: inferCookingStyle(meal.name, meal.smartTip),
        calories: Math.round(meal.calories),
        macrosLabel: `${Math.round(meal.protein)}g / ${Math.round(meal.carbs)}g / ${Math.round(
          meal.fats,
        )}g`,
        healthScoreLabel: `${meal.healthScore.toFixed(1)}/10`,
      });
    }
  }

  const divisor = Math.max(1, activeLoggedDays);

  const plannerRows: PdfPlannerRow[] = [];
  if (options.includeWeeklyPlan) {
    const strip = buildSunToSatPlannerStrip(formatLocalDateKey(refDate), refDate);
    for (const chip of strip) {
      const slots = getSlotsForDate(weeklyPlan, chip.dateKey);
      for (const slot of slots) {
        plannerRows.push({
          dateLabel: chip.dateKey,
          dayName: chip.dayFull,
          timeLabel: `${formatTime12h(slot.time24)} (${slot.slotLabel})`,
          plannedDish: `${slot.dishName} — ${slot.portionNote}`,
          targetCalories: `${slot.calories} kcal`,
        });
      }
    }
  }

  return {
    fileName: getPdfReportFileName(refDate),
    generatedLabel: refDate.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }),
    periodLabel,
    daysCovered,
    activeLoggedDays,
    totalMealsLogged: mealRows.length,
    profile: {
      name: account.fullName,
      email: account.email,
      age: account.targets.age,
      currentWeightKg: account.onboarding.currentWeightKg,
      goalWeightKg: account.onboarding.targetWeightKg,
      bmiLabel: `${account.targets.bmi.toFixed(1)} (${account.targets.bmiStatus})`,
      dietLabel: DIET_LABELS[account.onboarding.dietPreference] ?? account.onboarding.dietPreference,
      goalLabel: GOAL_LABELS[account.onboarding.mainGoal] ?? account.onboarding.mainGoal,
    },
    averages: {
      calories: Math.round(sumCalories / divisor),
      calorieGoal: account.targets.dailyCalories,
      protein: Math.round((sumProtein / divisor) * 10) / 10,
      carbs: Math.round((sumCarbs / divisor) * 10) / 10,
      fats: Math.round((sumFats / divisor) * 10) / 10,
      fiber: Math.round((sumFiber / divisor) * 10) / 10,
      sugar: Math.round((sumSugar / divisor) * 10) / 10,
      calciumMg: Math.round(sumCalcium / divisor),
      ironMg: Math.round((sumIron / divisor) * 10) / 10,
      potassiumMg: Math.round(sumPotassium / divisor),
      sodiumMg: Math.round(sumSodium / divisor),
    },
    mealRows,
    plannerRows,
  };
}

export function downloadFoodReportPdf(
  account: UserAccount,
  allDailyIntakes: Record<string, DailyIntake>,
  weeklyPlan: WeeklyMealPlanState,
  options: PdfReportOptions,
): PdfReportDataset {
  const dataset = buildPdfReportDataset(account, allDailyIntakes, weeklyPlan, options);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // 1. Header Banner (Deep Emerald + Champagne Gold Accent + Official Brand Logo)
  doc.setFillColor(6, 24, 18);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setFillColor(212, 175, 55);
  doc.rect(0, 81, pageWidth, 3, 'F');

  let titleStartX = 40;
  if (options.logoDataUrl) {
    try {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(40, 19, 44, 44, 9, 9, 'F');
      doc.addImage(options.logoDataUrl, 'PNG', 43, 22, 38, 38);
      titleStartX = 96;
    } catch {
      titleStartX = 40;
    }
  }

  doc.setTextColor(250, 248, 242);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('HealthNutri AI — Food & Nutrition Report', titleStartX, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(167, 243, 208);
  doc.text(`Period: ${dataset.periodLabel}   |   Generated: ${dataset.generatedLabel}`, titleStartX, 60);

  // 2. User Profile Block
  let cursorY = 104;
  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(228, 228, 231);
  doc.roundedRect(40, cursorY, pageWidth - 80, 74, 8, 8, 'FD');

  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Member Profile', 54, cursorY + 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(63, 63, 70);
  doc.text(`Name: ${dataset.profile.name} (${dataset.profile.age} yrs)`, 54, cursorY + 38);
  doc.text(
    `Weight: ${dataset.profile.currentWeightKg} kg  ->  Goal: ${dataset.profile.goalWeightKg} kg`,
    54,
    cursorY + 55,
  );
  doc.text(`BMI: ${dataset.profile.bmiLabel}`, 310, cursorY + 38);
  doc.text(
    `Diet: ${dataset.profile.dietLabel}  |  Goal: ${dataset.profile.goalLabel}`,
    310,
    cursorY + 55,
  );

  // 3. Nutrition Summary Box (Macros + All 6 Micronutrients)
  cursorY += 90;
  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Daily Average Nutrition Summary (ICMR-NIN Calibrated)', 40, cursorY);

  autoTable(doc, {
    startY: cursorY + 10,
    margin: { left: 40, right: 40 },
    theme: 'grid',
    headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [24, 24, 27] },
    head: [
      ['Avg Calories vs Goal', 'Protein', 'Carbs', 'Fats', 'Fiber', 'Sugar'],
    ],
    body: [
      [
        `${dataset.averages.calories} / ${dataset.averages.calorieGoal} kcal`,
        `${dataset.averages.protein} g`,
        `${dataset.averages.carbs} g`,
        `${dataset.averages.fats} g`,
        `${dataset.averages.fiber} g`,
        `${dataset.averages.sugar} g`,
      ],
    ],
  });

  const afterMacrosY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursorY + 60;

  autoTable(doc, {
    startY: afterMacrosY + 8,
    margin: { left: 40, right: 40 },
    theme: 'grid',
    headStyles: { fillColor: [24, 24, 27], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [24, 24, 27] },
    head: [['Calcium (mg)', 'Iron (mg)', 'Potassium (mg)', 'Sodium (mg)', 'Logged Days']],
    body: [
      [
        `${dataset.averages.calciumMg} mg`,
        `${dataset.averages.ironMg} mg`,
        `${dataset.averages.potassiumMg} mg`,
        `${dataset.averages.sodiumMg} mg`,
        `${dataset.activeLoggedDays} / ${dataset.daysCovered} days`,
      ],
    ],
  });

  // 4. Meal-by-Meal Food Log Table
  const afterMicrosY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ??
    afterMacrosY + 60;

  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Meal-by-Meal Food Log (${dataset.mealRows.length} meals)`, 40, afterMicrosY + 24);

  autoTable(doc, {
    startY: afterMicrosY + 34,
    margin: { left: 40, right: 40 },
    theme: 'striped',
    headStyles: { fillColor: [6, 24, 18], textColor: [250, 248, 242], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.2, textColor: [24, 24, 27] },
    head: [
      ['Date', 'Time', 'Dish Name & Portion', 'Cooking Style', 'Kcal', 'P / C / F', 'Score'],
    ],
    body:
      dataset.mealRows.length > 0
        ? dataset.mealRows.map((row) => [
            row.dateKey,
            row.time,
            row.dishAndPortion,
            row.cookingStyle,
            String(row.calories),
            row.macrosLabel,
            row.healthScoreLabel,
          ])
        : [
            [
              '-',
              '-',
              'No meals logged in this selected date range yet. Scan or mark meals from Planner!',
              '-',
              '0',
              '0g / 0g / 0g',
              '-',
            ],
          ],
  });

  // 5. 7-Day Scheduled Meal Planner Table (if checked)
  if (options.includeWeeklyPlan && dataset.plannerRows.length > 0) {
    const afterMealsY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 480;
    const startPlannerY = afterMealsY > 680 ? 50 : afterMealsY + 26;
    if (afterMealsY > 680) {
      doc.addPage();
    }

    doc.setTextColor(17, 17, 17);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Upcoming 7-Day Scheduled Meal Planner (Sunday - Saturday)', 40, startPlannerY);

    autoTable(doc, {
      startY: startPlannerY + 10,
      margin: { left: 40, right: 40 },
      theme: 'striped',
      headStyles: { fillColor: [5, 150, 105], textColor: [255, 255, 255], fontSize: 8.5 },
      bodyStyles: { fontSize: 8.2, textColor: [24, 24, 27] },
      head: [['Date', 'Day', 'Scheduled Time', 'Planned Dish', 'Target Kcal']],
      body: dataset.plannerRows.map((row) => [
        row.dateLabel,
        row.dayName,
        row.timeLabel,
        row.plannedDish,
        row.targetCalories,
      ]),
    });
  }

  // Footer page numbering
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(113, 113, 122);
    doc.text(
      `HealthNutri AI — Personalized Indian Nutrition Intelligence  |  Page ${i} of ${pageCount}`,
      40,
      doc.internal.pageSize.getHeight() - 22,
    );
  }

  doc.save(dataset.fileName);
  return dataset;
}
