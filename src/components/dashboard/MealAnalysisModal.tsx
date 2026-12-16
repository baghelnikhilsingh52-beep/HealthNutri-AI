import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import type { LoggedMeal } from '../../types/nutriscan';
import { SCANNER_MEDICAL_SAFETY_NOTE } from '../../utils/bodyImpactEngine';
import {
  evaluateScannedMealPersonalRisks,
  type UserFoodRiskProfile,
} from '../../utils/foodRiskAnalyzerEngine';
import { resolveFoodTimingForScannedMeal } from '../../utils/foodTimingEngine';

interface MealAnalysisModalProps {
  meal: LoggedMeal;
  userCity: string;
  riskProfile?: UserFoodRiskProfile;
  onClose: () => void;
  onDelete: (mealId: string) => void;
}

export function MealAnalysisModal({
  meal,
  userCity,
  riskProfile,
  onClose,
  onDelete,
}: MealAnalysisModalProps) {
  const [imgError, setImgError] = useState(false);

  const mealTiming = resolveFoodTimingForScannedMeal({
    mealTitle: meal.name,
    dishNames: meal.items.map((item) => item.name),
    addedSugarG: meal.micronutrients.addedSugarG,
    sodiumMg: meal.micronutrients.sodiumMg,
    totalCalories: meal.calories,
  });

  const personalRiskBanner = riskProfile
    ? evaluateScannedMealPersonalRisks(
        {
          mealTitle: meal.name,
          dishNames:
            meal.items.length > 0 ? meal.items.map((i) => i.name) : meal.dishNames,
          calories: meal.calories,
          totalFats: meal.fats,
          sodiumMg: meal.micronutrients.sodiumMg,
          addedSugarG: meal.micronutrients.addedSugarG,
        },
        riskProfile,
      )
    : null;

  const scoreColor =
    meal.healthScore >= 8.5
      ? '#10B981'
      : meal.healthScore >= 7
        ? '#D97706'
        : '#EF4444';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="meal-analysis-title"
    >
      <div className="w-full max-w-[410px] max-h-[88vh] bg-white rounded-[28px] shadow-2xl flex flex-col overflow-hidden">
        {/* Top photo & title banner */}
        <div className="relative h-44 bg-[#F3F4F6] shrink-0 overflow-hidden">
          {meal.thumbnailUrl && !imgError ? (
            <img
              src={meal.thumbnailUrl}
              alt={meal.name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#ECFDF5] via-[#F8F9FA] to-[#FEF3C7] flex flex-col items-center justify-center gap-2 text-[#18181B]">
              <Utensils className="w-9 h-9 text-[#10B981]" />
              <span className="font-display font-bold text-[14px]">{meal.name}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close meal analysis"
            className="absolute top-3.5 right-3.5 w-10 h-10 rounded-full bg-white/92 backdrop-blur-xs text-[#111111] flex items-center justify-center shadow-sm hover:bg-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-3.5 left-4 right-4 text-white">
            <p className="text-[12px] font-medium text-white/85">
              Module 1 AI Plate Breakdown · {meal.mealType} · {meal.time}
            </p>
            <h2
              id="meal-analysis-title"
              className="font-display text-[20px] font-bold leading-tight mt-0.5 text-balance"
            >
              {meal.name}
            </h2>
          </div>
        </div>

        {/* Scrollable analysis body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Personal Allergy & Dietary Caution Banner */}
          {personalRiskBanner?.hasAlerts && (
            <div
              role="alert"
              data-testid="meal-modal-personal-risk-banner"
              className={`rounded-[20px] border-2 p-3.5 space-y-2 ${
                personalRiskBanner.severity === 'red'
                  ? 'bg-[#FEF2F2] border-[#F87171]'
                  : 'bg-[#FFFBEB] border-[#FBBF24]'
              }`}
            >
              <div className="flex items-start gap-2">
                {personalRiskBanner.severity === 'red' ? (
                  <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 space-y-1">
                  <p
                    className={`font-display font-bold text-[13.5px] leading-snug ${
                      personalRiskBanner.severity === 'red' ? 'text-[#991B1B]' : 'text-[#92400E]'
                    }`}
                  >
                    {personalRiskBanner.headline}
                  </p>
                  {personalRiskBanner.matchedAlerts.map((alert) => (
                    <p
                      key={`${alert.type}-${alert.label}`}
                      className={`text-[12px] leading-snug ${
                        personalRiskBanner.severity === 'red' ? 'text-[#7F1D1D]' : 'text-[#78350F]'
                      }`}
                    >
                      <strong>{alert.label}:</strong> {alert.reason}
                    </p>
                  ))}
                  {personalRiskBanner.saferAlternatives[0] && (
                    <p className="text-[11.5px] text-[#065F46] bg-white/90 rounded-xl px-2.5 py-1.5 border border-black/[0.05]">
                      <strong>Safer swap:</strong> {personalRiskBanner.saferAlternatives[0]}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Health Score & Total Calories */}
          <div className="flex items-center justify-between gap-3 rounded-[20px] bg-[#F7F8FA] p-4">
            <div>
              <p className="text-[12px] font-medium text-[#52525B]">Food Health Score</p>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span
                  className="font-display text-[26px] font-extrabold tabular-nums leading-none"
                  style={{ color: scoreColor }}
                >
                  {meal.healthScore.toFixed(1)}
                </span>
                <span className="text-[13px] font-semibold text-[#71717A]">/ 10</span>
              </div>
              <p className="text-[12.5px] font-semibold text-[#111111] mt-1">{meal.healthLabel}</p>
            </div>

            <div className="text-right">
              <p className="text-[12px] font-medium text-[#52525B]">Total Energy</p>
              <p className="font-display text-[24px] font-extrabold text-[#111111] tabular-nums leading-none mt-0.5 inline-flex items-center gap-1">
                <Flame className="w-4 h-4 text-[#18181B] fill-[#18181B]" />
                {meal.calories}
              </p>
              <p className="text-[12px] text-[#71717A] mt-1">kcal scanned</p>
            </div>
          </div>

          {/* Macros Trio */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            {[
              { label: 'Protein', value: `${meal.protein}g`, color: '#E05A5A' },
              { label: 'Carbs', value: `${meal.carbs}g`, color: '#D98A3A' },
              { label: 'Fats', value: `${meal.fats}g`, color: '#5B8DEF' },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl bg-[#F7F8FA] py-3 px-2">
                <p
                  className="font-display text-[18px] font-bold tabular-nums leading-none"
                  style={{ color: m.color }}
                >
                  {m.value}
                </p>
                <p className="text-[11.5px] font-medium text-[#52525B] mt-1">{m.label}</p>
              </div>
            ))}
          </div>

          {/* Detected Plate Components */}
          {meal.items.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="font-display text-[15px] font-bold text-[#111111]">
                Detected Dishes ({meal.items.length})
              </h3>
              <div className="divide-y divide-black/[0.06] rounded-[18px] border border-black/[0.06] px-3.5">
                {meal.items.map((item) => (
                  <div
                    key={item.name}
                    className="py-2.5 flex items-center justify-between gap-2 text-[13px]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#111111] truncate">{item.name}</p>
                      <p className="text-[11.5px] text-[#71717A]">{item.portion}</p>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="font-semibold text-[#111111]">{item.calories} kcal</p>
                      <p className="text-[11px] text-[#059669]">{item.protein}g protein</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Micronutrient Contribution */}
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-bold text-[#111111]">
              Micronutrient Breakdown
            </h3>
            <div className="grid grid-cols-3 gap-2 text-[12px]">
              {[
                { label: 'Fiber', val: `${meal.micronutrients.fiber}g` },
                { label: 'Calcium', val: `${meal.micronutrients.calciumMg}mg` },
                { label: 'Iron', val: `${meal.micronutrients.ironMg}mg` },
                { label: 'Potassium', val: `${meal.micronutrients.potassiumMg}mg` },
                { label: 'Sodium', val: `${meal.micronutrients.sodiumMg}mg` },
                { label: 'Added Sugar', val: `${meal.micronutrients.addedSugarG}g` },
              ].map((row) => (
                <div key={row.label} className="rounded-xl bg-[#F7F8FA] p-2.5">
                  <p className="text-[#71717A] text-[11px]">{row.label}</p>
                  <p className="font-mono font-semibold text-[#111111] tabular-nums mt-0.5">
                    {row.val}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Body Systems Supported & Potential Harm Watch-Out Alerts */}
          {(meal.bodySystemsSupported?.length || meal.potentialHarmAlerts?.length) ? (
            <div className="space-y-2.5">
              {meal.bodySystemsSupported && meal.bodySystemsSupported.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-display text-[15px] font-bold text-[#111111] flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-[#10B981]" />
                    <span>Body Systems Supported</span>
                  </h3>
                  <div className="space-y-1.5">
                    {meal.bodySystemsSupported.map((pill) => (
                      <div
                        key={pill.system}
                        className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-2.5 space-y-1"
                      >
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-bold">
                          {pill.system}
                        </span>
                        <p className="text-[12px] text-[#3F3F46] leading-snug">{pill.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {meal.potentialHarmAlerts && meal.potentialHarmAlerts.length > 0 && (
                <div className="rounded-[18px] bg-[#FFF5F5] border border-[#FECACA] p-3.5 space-y-1.5 text-[12px] text-[#7F1D1D]">
                  <p className="font-bold text-[#991B1B] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
                    <span>Potential Harm / Watch-Out Alert</span>
                  </p>
                  {meal.potentialHarmAlerts.map((alert) => (
                    <p key={`${alert.flag}-${alert.headline}`} className="leading-snug">
                      <strong>{alert.headline}:</strong> {alert.guidance}
                    </p>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-[#6B7280] flex items-start gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                <span>{SCANNER_MEDICAL_SAFETY_NOTE}</span>
              </p>
            </div>
          ) : null}

          {/* Best Time to Eat (Kab Khayein & Kab Nahi) */}
          <div
            data-testid="meal-modal-timing-card"
            className="rounded-[20px] bg-white border border-[#E5E7EB] p-3.5 space-y-2"
          >
            <h3 className="font-display text-[14px] font-bold text-[#111827] flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#10B981]" />
              <span>Best Time to Eat (Kab Khayein)</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-bold">
                <CheckCircle2 className="w-3 h-3 text-[#10B981] shrink-0" />
                <span>{mealTiming.bestTime}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[11px] font-bold">
                <AlertTriangle className="w-3 h-3 text-[#D97706] shrink-0" />
                <span>{mealTiming.avoidTime}</span>
              </span>
            </div>
            <p className="text-[12px] text-[#3F3F46] leading-snug">{mealTiming.reason}</p>
          </div>

          {/* Body Benefits & Smart Indian Tip */}
          {meal.bodyBenefits.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-display text-[15px] font-bold text-[#111111]">
                Body Benefits
              </h3>
              <ul className="space-y-1.5">
                {meal.bodyBenefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-2 text-[13px] text-[#3F3F46] leading-snug"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Balanced Nutrition Profile */}
          {(meal.strengths?.length || meal.gaps?.length || meal.wellnessNote) ? (
            <div className="space-y-2.5">
              <h3 className="font-display text-[15px] font-bold text-[#111111]">
                Balanced Nutrition Profile
              </h3>
              {meal.strengths && meal.strengths.length > 0 && (
                <div className="rounded-[18px] bg-[#ECFDF5] border border-[#A7F3D0]/80 p-3.5 text-[12.5px] text-[#065F46] space-y-1">
                  <p className="font-bold">Nutritional Strengths</p>
                  {meal.strengths.map((s) => (
                    <p key={s}>• {s}</p>
                  ))}
                </div>
              )}
              {meal.gaps && meal.gaps.length > 0 && (
                <div className="rounded-[18px] bg-[#FFFBEB] border border-[#FDE68A] p-3.5 text-[12.5px] text-[#92400E] space-y-1">
                  <p className="font-bold">Nutritional Gaps</p>
                  {meal.gaps.map((g) => (
                    <p key={g}>• {g}</p>
                  ))}
                </div>
              )}
              {meal.suitability && meal.suitability.length > 0 && (
                <div className="rounded-[18px] bg-[#F7F8FA] p-3.5 text-[12.5px] text-[#3F3F46] space-y-1">
                  <p className="font-bold text-[#111111]">Meal Suitability</p>
                  {meal.suitability.map((item) => (
                    <p key={item}>• {item}</p>
                  ))}
                </div>
              )}
              {meal.wellnessNote && (
                <div className="rounded-[18px] bg-[#F4F5F7] p-3.5 text-[12px] text-[#3F3F46] leading-relaxed">
                  <span className="font-semibold text-[#111111]">Wellness Note:</span>{' '}
                  {meal.wellnessNote}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-[18px] bg-[#ECFDF5] p-3.5 flex items-start gap-2.5 text-[13px] text-[#065F46]">
              <Sparkles className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
              <p className="leading-snug">
                <span className="font-semibold">{userCity} Smart Tip:</span> {meal.smartTip}
              </p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-black/[0.06] flex items-center gap-2.5 bg-white shrink-0">
          <button
            type="button"
            onClick={() => onDelete(meal.id)}
            aria-label={`Remove ${meal.name}`}
            className="h-12 px-4 rounded-full bg-[#FEF2F2] text-[#DC2626] font-semibold text-[13.5px] inline-flex items-center gap-1.5 hover:bg-[#FEE2E2] transition-colors shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            <span>Remove</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px] hover:bg-[#27272A] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
