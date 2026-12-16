import { useEffect, useRef, useState } from 'react';
import { Candy, Clock, Crown, Droplets, Flame, Lock, Minus, Plus } from 'lucide-react';
import type { DailyIntake, NutritionTargets, PlanTier, UserUsageRecord } from '../../types/nutriscan';
import {
  computeHydrationProgress,
  computeMicronutrientProgress,
  computeSugarStatus,
} from '../../utils/dashboardMetrics';
import { getMicronutrientsWindowStatus } from '../../utils/usageLimitsEngine';

interface HeroCardsCarouselProps {
  intake: DailyIntake;
  targets: NutritionTargets;
  dailyUsage: UserUsageRecord;
  effectiveTier: PlanTier;
  usageWindowNowMs: number;
  onMicronutrientsViewed: () => void;
  onOpenPricing: () => void;
  onAddWaterGlass: () => void;
  onRemoveWaterGlass: () => void;
  onAdjustSugar: (deltaGrams: number) => void;
}

function ProgressRing({
  progress,
  size,
  strokeWidth,
  color,
  trackColor = '#EAECEF',
}: {
  progress: number;
  size: number;
  strokeWidth: number;
  color: string;
  trackColor?: string;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - clamped * c;

  return (
    <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        className="transition-all duration-300"
      />
    </svg>
  );
}

/** Custom minimalist macro icons matching the clean visual language */
function ProteinIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
      <path
        d="M15.8 4.4c2.4 0 4.2 1.9 4.2 4.3 0 2.9-2.5 5.4-5.4 6.5l-1.4.6-2.5 2.5a1.6 1.6 0 1 1-2.3 2.2 1.6 1.6 0 1 1-2.2-2.3l2.5-2.5.6-1.4c1.1-2.9 3.6-5.4 6.5-5.4Z"
        fill="#E05A5A"
      />
      <circle cx="15.7" cy="8.7" r="1.4" fill="#FEE2E2" />
    </svg>
  );
}

function CarbsIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
      <path
        d="M12 20V5M12 16c-2.6 0-4.4-1.5-4.7-3.8 2.3.1 4.1 1.4 4.7 3.8Zm0-4.5c-2.6 0-4.4-1.5-4.7-3.8 2.3.1 4.1 1.4 4.7 3.8Zm0 4.5c2.6 0 4.4-1.5 4.7-3.8-2.3.1-4.1 1.4-4.7 3.8Zm0-4.5c2.6 0 4.4-1.5 4.7-3.8-2.3.1-4.1 1.4-4.7 3.8ZM12 5c0-1.6 1.1-2.8 2.6-3-0.2 1.6-1.1 2.7-2.6 3Z"
        stroke="#D98A3A"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#F6C88F"
      />
    </svg>
  );
}

function FatsIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
      <path
        d="M12 3.5c3.2 0 6.5 5.4 6.5 10.1A6.5 6.5 0 0 1 5.5 13.6C5.5 8.9 8.8 3.5 12 3.5Z"
        fill="#5B8DEF"
      />
      <circle cx="12" cy="14.2" r="2.7" fill="#DBEAFE" />
    </svg>
  );
}

const SLIDE_LABELS = [
  'Macros overview',
  'Daily micronutrients',
  'Hydration and sugar watch',
] as const;

export function HeroCardsCarousel({
  intake,
  targets,
  dailyUsage,
  effectiveTier,
  usageWindowNowMs,
  onMicronutrientsViewed,
  onOpenPricing,
  onAddWaterGlass,
  onRemoveWaterGlass,
  onAdjustSugar,
}: HeroCardsCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const calRatio = intake.calories / Math.max(1, targets.dailyCalories);
  const proteinRatio = intake.protein / Math.max(1, targets.proteinGrams);
  const carbsRatio = intake.carbs / Math.max(1, targets.carbsGrams);
  const fatsRatio = intake.fats / Math.max(1, targets.fatsGrams);

  const micronutrients = computeMicronutrientProgress(intake, targets);
  const hydration = computeHydrationProgress(intake.waterGlasses);
  const sugar = computeSugarStatus(intake.addedSugarG);
  const microStatus = getMicronutrientsWindowStatus(
    dailyUsage,
    effectiveTier,
    usageWindowNowMs,
  );

  useEffect(() => {
    if (activeSlide === 1) {
      onMicronutrientsViewed();
    }
  }, [activeSlide, onMicronutrientsViewed]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const handleScroll = () => {
      const width = el.clientWidth;
      if (width <= 0) return;
      const idx = Math.round(el.scrollLeft / width);
      setActiveSlide(Math.max(0, Math.min(2, idx)));
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, []);

  const goToSlide = (index: number) => {
    const clamped = Math.max(0, Math.min(2, index));
    setActiveSlide(clamped);
    const el = scrollerRef.current;
    if (el) {
      el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
    }
  };

  return (
    <section aria-label="Daily nutrition summary carousel" className="space-y-3">
      {/* Horizontal 3-slide swipeable track */}
      <div
        ref={scrollerRef}
        className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth -mx-5 px-5 gap-4"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {/* SLIDE 1: MACROS (Exact Reference Match) */}
        <div
          className="w-full shrink-0 snap-center space-y-3.5"
          aria-label="Slide 1: Calories and Macros"
        >
          {/* Main Hero Calories Card */}
          <div className="rounded-[26px] bg-white shadow-[0_8px_28px_rgba(17,17,17,0.055)] px-6 py-5 flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-baseline gap-1 flex-wrap">
                <span className="font-display text-[42px] font-extrabold text-[#111111] tracking-tight leading-none tabular-nums">
                  {intake.calories}
                </span>
                <span className="font-display text-[20px] font-semibold text-[#71717A] tabular-nums">
                  /{targets.dailyCalories}
                </span>
              </div>
              <p className="text-[14px] text-[#3F3F46] leading-snug">
                Calories <span className="font-semibold text-[#111111]">eaten</span>
              </p>
            </div>

            <div className="relative w-[96px] h-[96px] flex items-center justify-center shrink-0">
              <ProgressRing
                progress={calRatio}
                size={96}
                strokeWidth={9}
                color="#18181B"
                trackColor="#EAECEF"
              />
              <div className="absolute w-12 h-12 rounded-full bg-[#F7F8FA] flex items-center justify-center">
                <Flame className="w-5 h-5 text-[#18181B] fill-[#18181B]" />
              </div>
            </div>
          </div>

          {/* 3 Macro Cards Row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              {
                id: 'protein',
                labelLead: 'Protein',
                eaten: intake.protein,
                target: targets.proteinGrams,
                ratio: proteinRatio,
                ringColor: '#E05A5A',
                icon: <ProteinIcon />,
              },
              {
                id: 'carbs',
                labelLead: 'Carbs',
                eaten: intake.carbs,
                target: targets.carbsGrams,
                ratio: carbsRatio,
                ringColor: '#D98A3A',
                icon: <CarbsIcon />,
              },
              {
                id: 'fats',
                labelLead: 'Fats',
                eaten: intake.fats,
                target: targets.fatsGrams,
                ratio: fatsRatio,
                ringColor: '#5B8DEF',
                icon: <FatsIcon />,
              },
            ].map((macro) => (
              <article
                key={macro.id}
                className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.048)] px-3.5 py-4 flex flex-col justify-between min-h-[168px]"
              >
                <div className="space-y-0.5">
                  <p className="font-display leading-none tabular-nums">
                    <span className="text-[19px] font-bold text-[#111111]">{macro.eaten}</span>
                    <span className="text-[12.5px] font-medium text-[#71717A]">
                      /{macro.target}g
                    </span>
                  </p>
                  <p className="text-[12px] text-[#3F3F46] leading-tight pt-1">
                    {macro.labelLead}{' '}
                    <span className="font-semibold text-[#111111]">eaten</span>
                  </p>
                </div>

                <div className="relative w-[64px] h-[64px] mx-auto mt-3 flex items-center justify-center">
                  <ProgressRing
                    progress={macro.ratio}
                    size={64}
                    strokeWidth={6}
                    color={macro.ringColor}
                    trackColor="#EAECEF"
                  />
                  <div className="absolute w-9 h-9 rounded-full bg-[#F7F8FA] flex items-center justify-center">
                    {macro.icon}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* SLIDE 2: MICRONUTRIENTS (Fiber, Calcium, Iron, Potassium, Sodium) */}
        <div
          className="w-full shrink-0 snap-center"
          aria-label="Slide 2: Daily Micronutrients"
        >
          <div className="rounded-[26px] bg-white shadow-[0_8px_28px_rgba(17,17,17,0.055)] p-5 h-full flex flex-col justify-between min-h-[314px]">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display text-[17px] font-bold text-[#111111]">
                  Daily Micronutrients
                </h2>
                <p className="text-[12px] text-[#71717A]">
                  Recommended Indian daily intake targets
                </p>
              </div>
              <span
                data-testid="micronutrients-window-badge"
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 tabular-nums ${
                  microStatus.isBlurred
                    ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                    : microStatus.isUnlimited
                      ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                      : 'bg-[#F8F9FA] text-[#374151] border border-[#E5E7EB]'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" />
                <span>{microStatus.badgeText}</span>
              </span>
            </div>

            <div className="relative">
              <div
                className={`space-y-3 transition-all duration-300 ${
                  microStatus.isBlurred ? 'blur-sm pointer-events-none select-none opacity-60' : ''
                }`}
              >
                {micronutrients.map((item) => (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[13px] gap-2">
                      <span className="font-semibold text-[#111111]">{item.label}</span>
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="font-mono text-[12px] font-semibold text-[#111111]">
                          {item.current}
                          <span className="text-[#71717A] font-normal">
                            /{item.target} {item.unit}
                          </span>
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            item.status === 'High'
                              ? 'text-[#DC2626]'
                              : item.status === 'Goal met'
                                ? 'text-[#059669]'
                                : 'text-[#71717A]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EAECEF] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(item.current > 0 ? 5 : 0, item.percent)}%`,
                          backgroundColor: item.status === 'High' ? '#DC2626' : item.accentColor,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {microStatus.isBlurred && (
                <div
                  data-testid="micronutrients-blur-overlay"
                  style={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
                  className="absolute inset-0 z-10 bg-white/60 rounded-[18px] flex items-center justify-center p-2"
                >
                  <div className="w-full max-w-[285px] rounded-[20px] bg-white/95 border border-[#E5E7EB] shadow-[0_12px_30px_rgba(17,17,17,0.12)] p-4 text-center space-y-2.5">
                    <span className="w-9 h-9 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
                      <Lock className="w-4 h-4" />
                    </span>
                    <p className="font-display font-bold text-[12.5px] text-[#111827] leading-snug">
                      Daily Micronutrients window ended — Upgrade to ₹3,000 Pro or ₹4,500 Elite for 24/7 access
                    </p>
                    <button
                      type="button"
                      onClick={onOpenPricing}
                      className="w-full h-9 rounded-full bg-[#111827] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#1F2937]"
                    >
                      <Crown className="w-3.5 h-3.5 text-[#FBBF24]" />
                      <span>Upgrade to Pro / Elite</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SLIDE 3: DAILY HYDRATION & SUGAR WATCH */}
        <div
          className="w-full shrink-0 snap-center space-y-3.5"
          aria-label="Slide 3: Daily Hydration and Sugar Watch"
        >
          {/* Card 1: Interactive Water Counter */}
          <div className="rounded-[26px] bg-white shadow-[0_8px_28px_rgba(17,17,17,0.055)] p-5 flex items-center justify-between gap-4">
            <div className="space-y-2.5 min-w-0 flex-1">
              <div>
                <p className="text-[12.5px] font-medium text-[#71717A]">Daily Hydration</p>
                <div className="flex items-baseline gap-1.5 mt-0.5 tabular-nums">
                  <span className="font-display text-[32px] font-extrabold text-[#111111] leading-none">
                    {hydration.glasses}
                  </span>
                  <span className="font-display text-[15px] font-semibold text-[#71717A]">
                    / {hydration.goalGlasses} glasses
                  </span>
                </div>
                <p className="text-[12px] text-[#52525B] mt-1 tabular-nums">
                  {hydration.mlConsumed} / {hydration.mlGoal} ml · {hydration.statusText}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onAddWaterGlass}
                  className="h-10 px-4 rounded-full bg-[#18181B] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#27272A] active:scale-[0.98] transition-all whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>+1 Glass Water</span>
                </button>
                {hydration.glasses > 0 && (
                  <button
                    type="button"
                    onClick={onRemoveWaterGlass}
                    aria-label="Remove one glass of water"
                    className="w-10 h-10 rounded-full bg-[#F3F4F6] text-[#52525B] flex items-center justify-center hover:text-[#111111] transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="relative w-[84px] h-[84px] flex items-center justify-center shrink-0">
              <ProgressRing
                progress={hydration.ratio}
                size={84}
                strokeWidth={8}
                color="#0EA5E9"
                trackColor="#EAECEF"
              />
              <div className="absolute w-11 h-11 rounded-full bg-[#F0F9FF] flex items-center justify-center">
                <Droplets className="w-5 h-5 text-[#0284C7]" />
              </div>
            </div>
          </div>

          {/* Card 2: Added Sugar Watch */}
          <div className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.048)] p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-10 h-10 rounded-full bg-[#FEF2F2] text-[#E11D48] flex items-center justify-center shrink-0">
                  <Candy className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-[15px] font-bold text-[#111111]">
                    Added Sugar Watch
                  </h3>
                  <p className="text-[12px] text-[#52525B] tabular-nums">
                    {sugar.grams}g / {sugar.limitG}g daily cap ·{' '}
                    <span
                      className={`font-semibold ${
                        sugar.status === 'Limit reached'
                          ? 'text-[#DC2626]'
                          : sugar.status === 'Watch intake'
                            ? 'text-[#D97706]'
                            : 'text-[#059669]'
                      }`}
                    >
                      {sugar.status}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {intake.manualSugarG > 0 && (
                  <button
                    type="button"
                    onClick={() => onAdjustSugar(-5)}
                    aria-label="Remove 5 grams added sugar"
                    className="w-9 h-9 rounded-full bg-[#F3F4F6] text-[#52525B] flex items-center justify-center hover:text-[#111111]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onAdjustSugar(5)}
                  aria-label="Add 5 grams added sugar from chai or sweets"
                  className="h-9 px-3 rounded-full bg-[#F3F4F6] text-[#111111] text-[12px] font-semibold hover:bg-[#E5E7EB] transition-colors whitespace-nowrap"
                >
                  +5g
                </button>
              </div>
            </div>

            <div className="h-2 w-full rounded-full bg-[#EAECEF] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(sugar.grams > 0 ? 6 : 0, Math.round(sugar.ratio * 100))}%`,
                  backgroundColor:
                    sugar.status === 'Limit reached'
                      ? '#DC2626'
                      : sugar.status === 'Watch intake'
                        ? '#D97706'
                        : '#10B981',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3 Pagination Dots matching reference */}
      <div
        role="tablist"
        aria-label="Hero card slides"
        className="flex items-center justify-center gap-1"
      >
        {SLIDE_LABELS.map((label, idx) => {
          const isActive = activeSlide === idx;
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={label}
              onClick={() => goToSlide(idx)}
              className="w-7 h-7 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]/30 rounded-full"
            >
              <span
                className={`block w-2.5 h-2.5 rounded-full transition-all duration-200 ${
                  isActive
                    ? 'bg-[#18181B] scale-105'
                    : 'bg-transparent border-[1.5px] border-[#B4B6BE] hover:border-[#71717A]'
                }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
