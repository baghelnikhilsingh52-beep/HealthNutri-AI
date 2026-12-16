import { BellRing, Check, Clock, Flame, Volume2, X } from 'lucide-react';
import type { TriggeredMealAlarm } from '../../types/nutriscan';
import { DAY_FULL_LABELS } from '../../utils/mealPlannerEngine';

interface MealAlarmOverlayProps {
  alarm: TriggeredMealAlarm;
  onMarkEatenAndLog: () => void;
  onSnoozeTenMin: () => void;
  onDismiss: () => void;
}

export function MealAlarmOverlay({
  alarm,
  onMarkEatenAndLog,
  onSnoozeTenMin,
  onDismiss,
}: MealAlarmOverlayProps) {
  return (
    <div
      data-testid="meal-alarm-overlay"
      className="fixed inset-0 z-[70] bg-[#061812]/85 backdrop-blur-md flex items-center justify-center p-5"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="meal-alarm-heading"
    >
      <div className="w-full max-w-[390px] rounded-[30px] bg-white border-2 border-[#D4AF37]/50 shadow-[0_28px_80px_rgba(0,0,0,0.55)] overflow-hidden">
        {/* Ringing Emerald & Champagne Gold Header */}
        <div className="bg-gradient-to-b from-[#061812] to-[#0B2A20] px-6 pt-7 pb-6 text-center space-y-3 border-b border-[#D4AF37]/30">
          <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[#D4AF37]/25 animate-ping"
            />
            <span className="relative w-16 h-16 rounded-full bg-[#D4AF37]/20 border-2 border-[#D4AF37] flex items-center justify-center">
              <BellRing className="w-8 h-8 text-[#F5D97E] animate-bounce" />
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#D4AF37]/40 text-[#F5D97E] text-[12px] font-mono font-bold tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {alarm.triggeredAtLabel} · {DAY_FULL_LABELS[alarm.dayKey]}
            </span>
          </div>

          <h2
            id="meal-alarm-heading"
            className="font-display font-extrabold text-[22px] text-[#FAF8F2] leading-tight"
          >
            Khana Khane Ka Time Ho Gaya!
          </h2>

          <p className="text-[12.5px] text-[#A7F3D0] inline-flex items-center justify-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5" />
            <span>
              {alarm.isTest ? 'Test Meal Alarm Active' : 'Live Meal Alarm & Voice Reminder'}
            </span>
          </p>
        </div>

        {/* Planned Meal Details & 3 Action Buttons */}
        <div className="p-6 space-y-5">
          <div className="rounded-[22px] bg-[#F8F9FA] border border-black/[0.06] p-4 space-y-2 text-center">
            <span className="inline-block px-3 py-0.5 rounded-full bg-[#ECFDF5] text-[#065F46] text-[11.5px] font-bold">
              {alarm.slot.slotLabel}
            </span>
            <p className="font-display font-extrabold text-[18px] text-[#111111] leading-snug">
              {alarm.slot.dishName}
            </p>
            <p className="text-[12.5px] text-[#71717A]">{alarm.slot.portionNote}</p>
            <div className="flex items-center justify-center gap-3 pt-1 font-mono text-[12.5px] font-semibold text-[#111111] tabular-nums">
              <span className="inline-flex items-center gap-1 text-[#D97706]">
                <Flame className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                {alarm.slot.calories} kcal
              </span>
              <span className="text-[#52525B]">P {alarm.slot.protein}g</span>
              <span className="text-[#52525B]">C {alarm.slot.carbs}g</span>
              <span className="text-[#52525B]">F {alarm.slot.fats}g</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onMarkEatenAndLog}
              className="w-full h-13 rounded-full bg-[#10B981] hover:bg-[#059669] text-white font-bold text-[15px] shadow-[0_10px_24px_rgba(16,185,129,0.28)] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5 stroke-[2.6]" />
              <span>Mark Eaten &amp; Log</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onSnoozeTenMin}
                className="h-12 rounded-full bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] font-bold text-[13.5px] transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <Clock className="w-4 h-4" />
                <span>Snooze 10 Min</span>
              </button>

              <button
                type="button"
                onClick={onDismiss}
                className="h-12 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111111] font-bold text-[13.5px] transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <X className="w-4 h-4" />
                <span>Dismiss</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
