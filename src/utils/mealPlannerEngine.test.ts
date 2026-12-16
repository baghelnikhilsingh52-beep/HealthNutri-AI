import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSunToSatPlannerStrip,
  checkDueMealAlarm,
  copyDayScheduleToAllDays,
  createDefaultWeeklyMealPlan,
  formatTime12h,
  generateWeeklyAlarmsIcs,
  ORDERED_DAY_KEYS,
  plannedSlotToLoggedMeal,
  updateSlotForDay,
} from './mealPlannerEngine';

test('buildSunToSatPlannerStrip builds exact 7-day Sun..Sat strip with date labels', () => {
  const strip = buildSunToSatPlannerStrip('2026-12-15', new Date(2026, 11, 15));
  assert.equal(strip.length, 7);
  assert.equal(strip[0].dayKey, 'sun');
  assert.equal(strip[0].dateLabel, 'Sun, 13 Dec');
  assert.equal(strip[6].dayKey, 'sat');
  assert.equal(strip[6].dateLabel, 'Sat, 19 Dec');
  assert.equal(strip[2].isToday, true);
});

test('copyDayScheduleToAllDays copies exact clock times and alarm switches across Sun-Sat', () => {
  const plan = createDefaultWeeklyMealPlan('vegetarian');
  const sundayLunch = plan.days.sun.slots.find((s) => s.slotId === 'lunch')!;
  const edited = updateSlotForDay(plan, 'sun', {
    ...sundayLunch,
    time24: '13:45',
    alarmEnabled: true,
  });

  const copied = copyDayScheduleToAllDays(edited, 'sun');
  for (const dayKey of ORDERED_DAY_KEYS) {
    const lunch = copied.days[dayKey].slots.find((s) => s.slotId === 'lunch')!;
    assert.equal(lunch.time24, '13:45');
    assert.equal(lunch.alarmEnabled, true);
  }
  assert.equal(formatTime12h('13:45'), '01:45 PM');
  assert.equal(formatTime12h('07:00'), '07:00 AM');
});

test('checkDueMealAlarm matches exact day/time and respects dismissed and snoozed alarms', () => {
  const plan = createDefaultWeeklyMealPlan('vegetarian');
  // 2026-12-13 is a Sunday
  const sundayAtLunch = new Date(2026, 11, 13, 13, 30, 5);
  const due = checkDueMealAlarm(plan, sundayAtLunch, new Set(), []);
  assert.ok(due);
  assert.equal(due.slot.slotId, 'lunch');
  assert.equal(due.triggeredAtLabel, '01:30 PM');

  // Dismissed alarm should not re-trigger
  const afterDismiss = checkDueMealAlarm(plan, sundayAtLunch, new Set([due.alarmKey]), []);
  assert.equal(afterDismiss, null);

  // Expired snooze triggers immediately
  const snoozedDue = checkDueMealAlarm(plan, new Date(2026, 11, 13, 13, 40, 0), new Set(), [
    {
      alarmKey: 'snooze_1',
      triggerAtMs: new Date(2026, 11, 13, 13, 40, 0).getTime(),
      dayKey: 'sun',
      dateKey: '2026-12-13',
      slot: due.slot,
    },
  ]);
  assert.ok(snoozedDue);
  assert.equal(snoozedDue.alarmKey, 'snooze_1');
});

test('generateWeeklyAlarmsIcs creates valid Sun-Sat recurring calendar with 10-min and exact-time VALARMs', () => {
  const plan = createDefaultWeeklyMealPlan('vegetarian');
  const ics = generateWeeklyAlarmsIcs(plan, 'Nikhil Baghel', new Date(2026, 11, 13));
  assert.ok(ics.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ics.endsWith('END:VCALENDAR'));
  assert.ok(ics.includes('RRULE:FREQ=WEEKLY;BYDAY=SU'));
  assert.ok(ics.includes('RRULE:FREQ=WEEKLY;BYDAY=SA'));
  assert.ok(ics.includes('TRIGGER:-PT10M'));
  assert.ok(ics.includes('TRIGGER:PT0M'));
  assert.ok(ics.includes('Khana khane ka time ho gaya!'));
});

test('plannedSlotToLoggedMeal converts planned meal cleanly into LoggedMeal payload', () => {
  const plan = createDefaultWeeklyMealPlan('vegetarian');
  const lunch = plan.days.sun.slots.find((s) => s.slotId === 'lunch')!;
  const logged = plannedSlotToLoggedMeal(lunch);
  assert.equal(logged.mealType, 'Lunch');
  assert.equal(logged.calories, lunch.calories);
  assert.equal(logged.protein, lunch.protein);
  assert.ok(logged.healthScore >= 8.0);
});
