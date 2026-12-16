import type {
  DayMealSchedule,
  DayOfWeekKey,
  DietPreference,
  LoggedMeal,
  MealSlotId,
  PlannedMealSlot,
  TriggeredMealAlarm,
  WeeklyMealPlanState,
} from '../types/nutriscan';

export const ORDERED_DAY_KEYS: DayOfWeekKey[] = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
];

export const DAY_FULL_LABELS: Record<DayOfWeekKey, string> = {
  sun: 'Sunday',
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
};

export const DAY_SHORT_LABELS: Record<DayOfWeekKey, string> = {
  sun: 'Sun',
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
};

export const DAY_ICS_BYDAY: Record<DayOfWeekKey, string> = {
  sun: 'SU',
  mon: 'MO',
  tue: 'TU',
  wed: 'WE',
  thu: 'TH',
  fri: 'FR',
  sat: 'SA',
};

export interface MealSlotMeta {
  slotId: MealSlotId;
  slotLabel: string;
  defaultTime24: string;
  loggedMealType: LoggedMeal['mealType'];
}

export const MEAL_SLOT_DEFINITIONS: MealSlotMeta[] = [
  {
    slotId: 'early_morning',
    slotLabel: 'Early Morning',
    defaultTime24: '07:00',
    loggedMealType: 'Breakfast',
  },
  {
    slotId: 'breakfast',
    slotLabel: 'Breakfast',
    defaultTime24: '08:30',
    loggedMealType: 'Breakfast',
  },
  {
    slotId: 'mid_morning',
    slotLabel: 'Mid-Morning Snack',
    defaultTime24: '11:30',
    loggedMealType: 'Snack',
  },
  {
    slotId: 'lunch',
    slotLabel: 'Lunch',
    defaultTime24: '13:30',
    loggedMealType: 'Lunch',
  },
  {
    slotId: 'evening_snack',
    slotLabel: 'Evening Snack',
    defaultTime24: '17:30',
    loggedMealType: 'Snack',
  },
  {
    slotId: 'dinner',
    slotLabel: 'Dinner',
    defaultTime24: '20:30',
    loggedMealType: 'Dinner',
  },
];

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKeyLocal(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

export function getDayOfWeekKeyFromDate(date: Date): DayOfWeekKey {
  return ORDERED_DAY_KEYS[date.getDay()] ?? 'sun';
}

export function getDayOfWeekKeyFromDateKey(dateKey: string): DayOfWeekKey {
  return getDayOfWeekKeyFromDate(parseDateKeyLocal(dateKey));
}

export function normalizeTime24(input: string, fallback = '08:30'): string {
  const trimmed = (input || '').trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!match) return fallback;
  const hh = Math.max(0, Math.min(23, parseInt(match[1], 10)));
  const mm = Math.max(0, Math.min(59, parseInt(match[2], 10)));
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatTime12h(time24: string): string {
  const norm = normalizeTime24(time24);
  const [hhStr, mmStr] = norm.split(':');
  const hh = parseInt(hhStr, 10);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(hour12).padStart(2, '0')}:${mmStr} ${suffix}`;
}

export interface PlannerDateChip {
  dateKey: string;
  dayKey: DayOfWeekKey;
  dayShort: string;
  dayFull: string;
  dateLabel: string; // e.g. "Sun, 14 Dec"
  dayNum: string;
  monthShort: string;
  isToday: boolean;
}

const MONTH_SHORTS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Builds a 7-day Sunday -> Saturday horizontal date strip containing `anchorDateKey`.
 */
export function buildSunToSatPlannerStrip(
  anchorDateKey: string,
  todayDate: Date = new Date(),
): PlannerDateChip[] {
  const anchor = parseDateKeyLocal(anchorDateKey);
  const startOfWeek = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay()); // Sunday = 0

  const todayKey = formatLocalDateKey(todayDate);
  const chips: PlannerDateChip[] = [];

  for (let i = 0; i < 7; i++) {
    const dt = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate() + i);
    const dateKey = formatLocalDateKey(dt);
    const dayKey = ORDERED_DAY_KEYS[dt.getDay()];
    const dayShort = DAY_SHORT_LABELS[dayKey];
    const dayNum = String(dt.getDate());
    const monthShort = MONTH_SHORTS[dt.getMonth()] ?? 'Jan';

    chips.push({
      dateKey,
      dayKey,
      dayShort,
      dayFull: DAY_FULL_LABELS[dayKey],
      dateLabel: `${dayShort}, ${dayNum} ${monthShort}`,
      dayNum,
      monthShort,
      isToday: dateKey === todayKey,
    });
  }

  return chips;
}

type MealTemplate = Omit<PlannedMealSlot, 'slotId' | 'slotLabel' | 'time24' | 'alarmEnabled'>;

const VEG_TEMPLATES: Record<MealSlotId, MealTemplate[]> = {
  early_morning: [
    { dishName: 'Warm Jeera Water + 5 Soaked Almonds', portionNote: '1 glass + 5 almonds', calories: 58, protein: 2.0, carbs: 2.5, fats: 4.5, fiber: 1.4 },
    { dishName: 'Warm Lemon Water + 4 Walnuts', portionNote: '1 glass + 4 halves', calories: 64, protein: 1.8, carbs: 2.2, fats: 5.5, fiber: 1.0 },
    { dishName: 'Methi Seed Water + 5 Soaked Almonds', portionNote: '1 glass + 5 almonds', calories: 60, protein: 2.2, carbs: 3.0, fats: 4.5, fiber: 1.6 },
  ],
  breakfast: [
    { dishName: 'Vegetable Poha with Roasted Peanuts', portionNote: '1.5 katori (180g)', calories: 295, protein: 7.4, carbs: 46.0, fats: 8.8, fiber: 4.2 },
    { dishName: '2 Moong Dal Chilla + Mint Chutney', portionNote: '2 medium chillas', calories: 280, protein: 14.5, carbs: 34.0, fats: 8.2, fiber: 5.6 },
    { dishName: 'Vegetable Dalia Upma + Curd', portionNote: '1 bowl + 1/2 katori dahi', calories: 270, protein: 9.2, carbs: 42.0, fats: 6.4, fiber: 5.8 },
    { dishName: '2 Besan Chilla with Grated Paneer', portionNote: '2 chillas (160g)', calories: 315, protein: 16.2, carbs: 28.0, fats: 13.8, fiber: 4.8 },
    { dishName: 'Oats Vegetable Khichdi + Curd', portionNote: '1 bowl (220g)', calories: 290, protein: 11.4, carbs: 44.0, fats: 6.5, fiber: 6.2 },
    { dishName: '2 Stuffed Paneer Roti (Low Oil) + Dahi', portionNote: '2 rotis + 1/2 katori curd', calories: 350, protein: 15.8, carbs: 43.0, fats: 11.2, fiber: 5.4 },
    { dishName: 'Idli Sambar with Coconut Chutney', portionNote: '3 idlis + 1 katori sambar', calories: 310, protein: 10.6, carbs: 54.0, fats: 5.4, fiber: 5.0 },
  ],
  mid_morning: [
    { dishName: 'Fresh Seasonal Fruit Bowl (Papaya + Apple)', portionNote: '1 medium bowl (150g)', calories: 92, protein: 1.2, carbs: 22.0, fats: 0.4, fiber: 3.8 },
    { dishName: 'Roasted Makhana + Chaas (Buttermilk)', portionNote: '1 cup makhana + 1 glass', calories: 135, protein: 4.8, carbs: 20.5, fats: 3.2, fiber: 2.2 },
    { dishName: 'Guava + Sprouted Moong Chaat', portionNote: '1 small bowl (120g)', calories: 118, protein: 5.6, carbs: 21.0, fats: 0.8, fiber: 5.4 },
  ],
  lunch: [
    { dishName: '2 Tawa Roti + Besan Kadhi Pakora + Cucumber Salad', portionNote: '2 rotis + 1 katori kadhi + salad', calories: 445, protein: 15.4, carbs: 65.1, fats: 12.2, fiber: 10.5 },
    { dishName: '2 Whole Wheat Roti + Moong Dal + Bhindi Sabzi + Curd', portionNote: '2 rotis + 1 katori dal + sabzi + dahi', calories: 510, protein: 19.6, carbs: 74.0, fats: 13.4, fiber: 13.8 },
    { dishName: 'Rajma Chawal + Kachumber Salad + Curd', portionNote: '1 katori rajma + 1 bowl rice + dahi', calories: 525, protein: 18.2, carbs: 84.0, fats: 10.6, fiber: 11.4 },
    { dishName: '2 Roti + Palak Paneer (Home-Style) + Salad', portionNote: '2 rotis + 1 katori palak paneer', calories: 495, protein: 21.8, carbs: 52.0, fats: 19.2, fiber: 9.8 },
    { dishName: '2 Roti + Chana Dal + Lauki Sabzi + Curd', portionNote: '2 rotis + 1 katori dal + sabzi + dahi', calories: 475, protein: 18.4, carbs: 71.0, fats: 11.0, fiber: 12.6 },
    { dishName: '2 Roti + Chole Masala + Onion-Tomato Salad', portionNote: '2 rotis + 1 katori chole + salad', calories: 485, protein: 17.6, carbs: 76.0, fats: 11.4, fiber: 12.4 },
    { dishName: '2 Jowar Roti + Mix Veg + Toor Dal + Dahi', portionNote: '2 rotis + 1 katori dal + sabzi', calories: 490, protein: 17.5, carbs: 74.5, fats: 11.8, fiber: 12.8 },
  ],
  evening_snack: [
    { dishName: 'Roasted Chana + Ginger Chai (Less Sugar)', portionNote: '35g chana + 1 cup chai', calories: 165, protein: 8.2, carbs: 24.5, fats: 3.4, fiber: 5.0 },
    { dishName: 'Sprouts Chaat with Lemon & Coriander', portionNote: '1 katori (100g)', calories: 132, protein: 8.8, carbs: 21.0, fats: 1.2, fiber: 5.8 },
    { dishName: 'Green Tea + 2 Multigrain Khakhra', portionNote: '1 cup + 2 khakhra', calories: 145, protein: 4.2, carbs: 22.0, fats: 4.0, fiber: 3.2 },
  ],
  dinner: [
    { dishName: '2 Phulka Roti + Lauki Chana Sabzi + Plain Curd', portionNote: '2 rotis + 1 katori sabzi + dahi', calories: 395, protein: 14.2, carbs: 61.0, fats: 8.8, fiber: 9.6 },
    { dishName: 'Moong Dal Khichdi + Roasted Papad + Salad', portionNote: '1.5 katori khichdi + salad', calories: 380, protein: 14.8, carbs: 62.0, fats: 7.4, fiber: 8.2 },
    { dishName: 'Grilled Paneer Tikka + 1 Tawa Roti + Mint Chutney', portionNote: '100g paneer + 1 roti', calories: 410, protein: 22.4, carbs: 28.0, fats: 21.5, fiber: 4.6 },
    { dishName: '2 Roti + Mixed Dal Tadka + Stir-Fried Beans', portionNote: '2 rotis + 1 katori dal + beans', calories: 420, protein: 17.2, carbs: 64.0, fats: 9.2, fiber: 11.4 },
    { dishName: 'Vegetable Dalia Bowl + Curd', portionNote: '1 large bowl + 1/2 katori curd', calories: 355, protein: 12.0, carbs: 58.0, fats: 6.8, fiber: 8.6 },
    { dishName: '2 Roti + Matar Mushroom (Low Oil) + Salad', portionNote: '2 rotis + 1 katori sabzi', calories: 385, protein: 13.6, carbs: 56.0, fats: 9.6, fiber: 9.4 },
    { dishName: '2 Roti + Masoor Dal + Cabbage Matar Sabzi', portionNote: '2 rotis + 1 katori dal + sabzi', calories: 405, protein: 16.5, carbs: 63.0, fats: 8.2, fiber: 10.8 },
  ],
};

function adaptMealForDiet(template: MealTemplate, diet: DietPreference, slotId: MealSlotId): MealTemplate {
  if (diet === 'eggetarian' && slotId === 'breakfast') {
    return {
      dishName: '2 Boiled Eggs + 2 Multigrain Toast / Vegetable Omelette',
      portionNote: '2 eggs + 2 slices',
      calories: 310,
      protein: 19.2,
      carbs: 28.0,
      fats: 12.4,
      fiber: 4.0,
    };
  }
  if (diet === 'non_vegetarian' && slotId === 'dinner') {
    return {
      dishName: 'Home-Style Chicken Curry (Low Oil) + 2 Tawa Roti + Salad',
      portionNote: '150g chicken curry + 2 rotis',
      calories: 470,
      protein: 32.5,
      carbs: 44.0,
      fats: 15.8,
      fiber: 6.8,
    };
  }
  if (diet === 'jain') {
    return {
      ...template,
      dishName: template.dishName
        .replace(/Onion-Tomato/gi, 'Cucumber-Tomato')
        .replace(/Aloo/gi, 'Raw Banana')
        .replace(/Ginger/gi, 'Elaichi'),
    };
  }
  if (diet === 'vegan') {
    return {
      ...template,
      dishName: template.dishName
        .replace(/Paneer/gi, 'Tofu')
        .replace(/Plain Curd|Curd|Dahi|Chaas \(Buttermilk\)/gi, 'Lemon Mint Water'),
    };
  }
  return template;
}

export function createDefaultWeeklyMealPlan(
  dietPreference: DietPreference = 'vegetarian',
): WeeklyMealPlanState {
  const days = {} as Record<DayOfWeekKey, DayMealSchedule>;

  ORDERED_DAY_KEYS.forEach((dayKey, dayIdx) => {
    const slots: PlannedMealSlot[] = MEAL_SLOT_DEFINITIONS.map((def) => {
      const pool = VEG_TEMPLATES[def.slotId];
      const baseTemplate = pool[dayIdx % pool.length];
      const adapted = adaptMealForDiet(baseTemplate, dietPreference, def.slotId);
      return {
        slotId: def.slotId,
        slotLabel: def.slotLabel,
        time24: def.defaultTime24,
        dishName: adapted.dishName,
        portionNote: adapted.portionNote,
        calories: adapted.calories,
        protein: adapted.protein,
        carbs: adapted.carbs,
        fats: adapted.fats,
        fiber: adapted.fiber,
        alarmEnabled: def.slotId === 'breakfast' || def.slotId === 'lunch' || def.slotId === 'dinner',
      };
    });
    days[dayKey] = { dayKey, slots };
  });

  return {
    days,
    dateOverrides: {},
    updatedAt: new Date().toISOString(),
  };
}

export function getSlotsForDate(plan: WeeklyMealPlanState, dateKey: string): PlannedMealSlot[] {
  const override = plan.dateOverrides?.[dateKey];
  if (Array.isArray(override) && override.length > 0) {
    return override;
  }
  const dayKey = getDayOfWeekKeyFromDateKey(dateKey);
  return plan.days[dayKey]?.slots ?? createDefaultWeeklyMealPlan().days[dayKey].slots;
}

export function updateSlotForDay(
  plan: WeeklyMealPlanState,
  dayKey: DayOfWeekKey,
  updatedSlot: PlannedMealSlot,
  specificDateKey?: string,
): WeeklyMealPlanState {
  const safeSlot: PlannedMealSlot = {
    ...updatedSlot,
    time24: normalizeTime24(updatedSlot.time24),
    dishName: updatedSlot.dishName.trim().slice(0, 120) || 'Home-Cooked Indian Meal',
    portionNote: updatedSlot.portionNote.trim().slice(0, 80) || '1 standard serving',
    calories: Math.max(0, Math.min(2500, Math.round(updatedSlot.calories))),
    protein: Math.max(0, Math.min(200, Math.round(updatedSlot.protein * 10) / 10)),
    carbs: Math.max(0, Math.min(350, Math.round(updatedSlot.carbs * 10) / 10)),
    fats: Math.max(0, Math.min(180, Math.round(updatedSlot.fats * 10) / 10)),
    fiber: Math.max(0, Math.min(80, Math.round(updatedSlot.fiber * 10) / 10)),
  };

  const currentDaySlots = plan.days[dayKey]?.slots ?? [];
  const nextDaySlots = currentDaySlots.map((slot) =>
    slot.slotId === safeSlot.slotId ? safeSlot : slot,
  );

  const nextOverrides = { ...(plan.dateOverrides ?? {}) };
  if (specificDateKey && Array.isArray(nextOverrides[specificDateKey])) {
    nextOverrides[specificDateKey] = nextOverrides[specificDateKey].map((slot) =>
      slot.slotId === safeSlot.slotId ? safeSlot : slot,
    );
  }

  return {
    ...plan,
    days: {
      ...plan.days,
      [dayKey]: {
        dayKey,
        slots: nextDaySlots,
      },
    },
    dateOverrides: nextOverrides,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Copies the exact clock times & alarm ON/OFF switches from `sourceDayKey` to ALL 7 days (Sun–Sat),
 * preserving each day's individual meal variety unless `alsoCopyDishes` is true.
 */
export function copyDayScheduleToAllDays(
  plan: WeeklyMealPlanState,
  sourceDayKey: DayOfWeekKey,
  alsoCopyDishes = false,
): WeeklyMealPlanState {
  const sourceSlots = plan.days[sourceDayKey]?.slots;
  if (!sourceSlots || sourceSlots.length === 0) return plan;

  const sourceById = new Map(sourceSlots.map((s) => [s.slotId, s]));
  const nextDays = { ...plan.days };

  for (const dayKey of ORDERED_DAY_KEYS) {
    const existingSlots = plan.days[dayKey]?.slots ?? sourceSlots;
    nextDays[dayKey] = {
      dayKey,
      slots: existingSlots.map((slot) => {
        const ref = sourceById.get(slot.slotId);
        if (!ref) return slot;
        return alsoCopyDishes
          ? { ...ref }
          : {
              ...slot,
              time24: ref.time24,
              alarmEnabled: ref.alarmEnabled,
            };
      }),
    };
  }

  return {
    ...plan,
    days: nextDays,
    updatedAt: new Date().toISOString(),
  };
}

export function plannedSlotToLoggedMeal(
  slot: PlannedMealSlot,
  timeOverride?: string,
): Omit<LoggedMeal, 'id'> {
  const meta = MEAL_SLOT_DEFINITIONS.find((m) => m.slotId === slot.slotId);
  const mealType: LoggedMeal['mealType'] = meta?.loggedMealType ?? 'Lunch';
  const dishNames = slot.dishName
    .split(/\+|,/)
    .map((s) => s.trim())
    .filter(Boolean);

  const healthScore =
    slot.protein >= 16 && slot.fiber >= 6
      ? 9.1
      : slot.protein >= 10
        ? 8.5
        : 8.0;

  return {
    name: slot.dishName,
    dishNames: dishNames.length > 0 ? dishNames : [slot.dishName],
    mealType,
    calories: Math.round(slot.calories),
    protein: Math.round(slot.protein * 10) / 10,
    carbs: Math.round(slot.carbs * 10) / 10,
    fats: Math.round(slot.fats * 10) / 10,
    micronutrients: {
      fiber: Math.round(slot.fiber * 10) / 10,
      calciumMg: Math.round(Math.max(40, slot.protein * 8)),
      ironMg: Math.round(Math.max(1.2, slot.fiber * 0.45) * 10) / 10,
      potassiumMg: Math.round(Math.max(180, slot.calories * 0.9)),
      sodiumMg: Math.round(Math.max(120, slot.calories * 0.72)),
      addedSugarG: slot.slotId === 'evening_snack' ? 4 : 2,
    },
    healthScore,
    healthLabel: healthScore >= 8.8 ? 'Very Nutritious' : 'Balanced Meal',
    time: timeOverride ?? formatTime12h(slot.time24),
    items: [
      {
        name: slot.dishName,
        portion: slot.portionNote || '1 planned serving',
        calories: Math.round(slot.calories),
        protein: Math.round(slot.protein * 10) / 10,
      },
    ],
    bodyBenefits: [
      `Planned ${slot.slotLabel} schedule supports steady energy and timely metabolism.`,
      `${Math.round(slot.protein)}g protein and ${Math.round(slot.fiber)}g fiber aid satiety and gut balance.`,
    ],
    smartTip: 'Logged from your 7-Day Meal Planner. Drink a glass of water 20 minutes before meals.',
  };
}

export interface SnoozedAlarmRecord {
  alarmKey: string;
  triggerAtMs: number;
  dayKey: DayOfWeekKey;
  dateKey: string;
  slot: PlannedMealSlot;
}

/**
 * Pure real-time alarm evaluator: checks both snoozed alarms and active Sun–Sat meal slots
 * matching the current day & HH:MM clock.
 */
export function checkDueMealAlarm(
  plan: WeeklyMealPlanState,
  now: Date,
  dismissedAlarmKeys: Set<string>,
  snoozedAlarms: SnoozedAlarmRecord[],
): TriggeredMealAlarm | null {
  const nowMs = now.getTime();
  const dateKey = formatLocalDateKey(now);
  const dayKey = getDayOfWeekKeyFromDate(now);
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  // 1. Check expired snoozes first
  for (const snooze of snoozedAlarms) {
    if (nowMs >= snooze.triggerAtMs && !dismissedAlarmKeys.has(snooze.alarmKey)) {
      return {
        alarmKey: snooze.alarmKey,
        dateKey: snooze.dateKey,
        dayKey: snooze.dayKey,
        slot: snooze.slot,
        triggeredAtLabel: formatTime12h(currentHHMM),
      };
    }
  }

  // 2. Check active meal slots for today
  const slots = getSlotsForDate(plan, dateKey);
  for (const slot of slots) {
    if (!slot.alarmEnabled) continue;
    const slotHHMM = normalizeTime24(slot.time24);
    if (slotHHMM !== currentHHMM) continue;
    const alarmKey = `${dateKey}_${slot.slotId}_${slotHHMM}`;
    if (dismissedAlarmKeys.has(alarmKey)) continue;

    return {
      alarmKey,
      dateKey,
      dayKey,
      slot,
      triggeredAtLabel: formatTime12h(slotHHMM),
    };
  }

  return null;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsLocalDateTime(date: Date, time24: string): string {
  const [hh, mm] = normalizeTime24(time24).split(':');
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}00`;
}

/**
 * Generates a recurring Sunday–Saturday RFC 5545 .ics calendar file with both:
 *  - 10-minute-before reminder (TRIGGER:-PT10M)
 *  - Exact meal time alert (TRIGGER:PT0M)
 */
export function generateWeeklyAlarmsIcs(
  plan: WeeklyMealPlanState,
  userName: string,
  referenceDate: Date = new Date(),
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HealthNutri AI//7-Day Meal Planner Alarms//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`HealthNutri AI Meal Alarms — ${userName}`)}`,
  ];

  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const startOfWeek = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - referenceDate.getDay(),
  );

  ORDERED_DAY_KEYS.forEach((dayKey, dayOffset) => {
    const slots = plan.days[dayKey]?.slots ?? [];
    const dayDate = new Date(
      startOfWeek.getFullYear(),
      startOfWeek.getMonth(),
      startOfWeek.getDate() + dayOffset,
    );
    const byDay = DAY_ICS_BYDAY[dayKey];

    slots.forEach((slot) => {
      if (!slot.alarmEnabled) return;
      const dtStart = formatIcsLocalDateTime(dayDate, slot.time24);
      const [hhNum, mmNum] = normalizeTime24(slot.time24).split(':').map((n) => parseInt(n, 10));
      const endDate = new Date(
        dayDate.getFullYear(),
        dayDate.getMonth(),
        dayDate.getDate(),
        hhNum,
        mmNum + 30,
      );
      const dtEnd = `${endDate.getFullYear()}${String(endDate.getMonth() + 1).padStart(2, '0')}${String(
        endDate.getDate(),
      ).padStart(2, '0')}T${String(endDate.getHours()).padStart(2, '0')}${String(
        endDate.getMinutes(),
      ).padStart(2, '0')}00`;

      const summary = `${slot.slotLabel}: ${slot.dishName}`;
      const description = `Khana khane ka time ho gaya! ${slot.slotLabel} (${formatTime12h(
        slot.time24,
      )}) — ${slot.dishName} (${slot.portionNote}, ${slot.calories} kcal, P ${slot.protein}g / C ${
        slot.carbs
      }g / F ${slot.fats}g). Planned in HealthNutri AI.`;

      lines.push(
        'BEGIN:VEVENT',
        `UID:healthnutri-${dayKey}-${slot.slotId}@healthnutri.ai`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
        `SUMMARY:${escapeIcsText(summary)}`,
        `DESCRIPTION:${escapeIcsText(description)}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcsText(`10 min before ${slot.slotLabel}: ${slot.dishName}`)}`,
        'TRIGGER:-PT10M',
        'END:VALARM',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcsText(`Khana khane ka time ho gaya! ${slot.slotLabel}: ${slot.dishName}`)}`,
        'TRIGGER:PT0M',
        'END:VALARM',
        'END:VEVENT',
      );
    });
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function sanitizeAiWeeklyPlan(
  raw: unknown,
  existingPlan: WeeklyMealPlanState,
): WeeklyMealPlanState {
  if (!raw || typeof raw !== 'object') return existingPlan;
  const obj = raw as { days?: unknown };
  const rawDays = Array.isArray(obj.days) ? obj.days : [];
  if (rawDays.length === 0) return existingPlan;

  const nextDays: Record<DayOfWeekKey, DayMealSchedule> = { ...existingPlan.days };

  for (const rawDay of rawDays) {
    if (!rawDay || typeof rawDay !== 'object') continue;
    const dObj = rawDay as { dayKey?: unknown; slots?: unknown };
    const dayKey = String(dObj.dayKey ?? '').toLowerCase() as DayOfWeekKey;
    if (!ORDERED_DAY_KEYS.includes(dayKey)) continue;
    if (!Array.isArray(dObj.slots)) continue;

    const existingSlotsById = new Map(
      (existingPlan.days[dayKey]?.slots ?? []).map((s) => [s.slotId, s]),
    );
    const incomingById = new Map<MealSlotId, Record<string, unknown>>();
    for (const s of dObj.slots) {
      if (s && typeof s === 'object') {
        const sObj = s as Record<string, unknown>;
        const sid = String(sObj.slotId ?? '') as MealSlotId;
        incomingById.set(sid, sObj);
      }
    }

    const mergedSlots: PlannedMealSlot[] = MEAL_SLOT_DEFINITIONS.map((def) => {
      const existing = existingSlotsById.get(def.slotId);
      const inc = incomingById.get(def.slotId);
      if (!inc) {
        return (
          existing ?? {
            slotId: def.slotId,
            slotLabel: def.slotLabel,
            time24: def.defaultTime24,
            dishName: 'Balanced Indian Home Meal',
            portionNote: '1 standard serving',
            calories: 320,
            protein: 12,
            carbs: 44,
            fats: 9,
            fiber: 6,
            alarmEnabled: true,
          }
        );
      }
      const num = (v: unknown, min: number, max: number, fb: number) => {
        const n = typeof v === 'number' && Number.isFinite(v) ? v : fb;
        return Math.max(min, Math.min(max, n));
      };
      return {
        slotId: def.slotId,
        slotLabel: def.slotLabel,
        time24: normalizeTime24(
          typeof inc.time24 === 'string' ? inc.time24 : existing?.time24 ?? def.defaultTime24,
          def.defaultTime24,
        ),
        dishName:
          String(inc.dishName ?? existing?.dishName ?? 'Indian Home Meal')
            .trim()
            .slice(0, 120) || 'Indian Home Meal',
        portionNote:
          String(inc.portionNote ?? existing?.portionNote ?? '1 standard serving')
            .trim()
            .slice(0, 80) || '1 standard serving',
        calories: Math.round(num(inc.calories, 20, 1800, existing?.calories ?? 300)),
        protein: Math.round(num(inc.protein, 0, 150, existing?.protein ?? 12) * 10) / 10,
        carbs: Math.round(num(inc.carbs, 0, 260, existing?.carbs ?? 40) * 10) / 10,
        fats: Math.round(num(inc.fats, 0, 120, existing?.fats ?? 9) * 10) / 10,
        fiber: Math.round(num(inc.fiber, 0, 60, existing?.fiber ?? 5) * 10) / 10,
        alarmEnabled: existing?.alarmEnabled ?? true,
      };
    });

    nextDays[dayKey] = {
      dayKey,
      slots: mergedSlots,
    };
  }

  return {
    ...existingPlan,
    days: nextDays,
    updatedAt: new Date().toISOString(),
  };
}
