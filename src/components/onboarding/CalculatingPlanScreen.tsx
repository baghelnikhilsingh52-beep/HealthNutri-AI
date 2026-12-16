import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import type { OnboardingData } from '../../types/nutriscan';
import { calculateNutritionTargets, DIET_LABELS } from '../../utils/nutritionEngine';
import { BrandLogo } from '../BrandLogo';

interface CalculatingPlanScreenProps {
  onboarding: OnboardingData;
  onFinished: () => void;
}

const CIRCUMFERENCE = 2 * Math.PI * 54;

export function CalculatingPlanScreen({ onboarding, onFinished }: CalculatingPlanScreenProps) {
  const [progress, setProgress] = useState(12);
  const targets = calculateNutritionTargets(onboarding);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval);
          return 100;
        }
        return Math.min(100, prev + 8);
      });
    }, 95);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (progress < 100) return;
    const timeout = window.setTimeout(() => {
      onFinished();
    }, 550);
    return () => window.clearTimeout(timeout);
  }, [progress, onFinished]);

  const offset = CIRCUMFERENCE - (progress / 100) * CIRCUMFERENCE;

  const steps = [
    {
      label: `Mifflin-St Jeor target (${targets.dailyCalories} kcal/day)`,
      done: progress >= 35,
    },
    {
      label: `${DIET_LABELS[onboarding.dietPreference]} macro split (${targets.proteinGrams}g protein)`,
      done: progress >= 68,
    },
    {
      label: `${onboarding.city} regional food & grocery profile`,
      done: progress >= 95,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col justify-between px-6 pt-8 pb-8">
      <header className="flex justify-center">
        <BrandLogo variant="header" />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center gap-7 py-6">
        <div className="relative w-36 h-36 flex items-center justify-center">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 124 124" aria-hidden="true">
            <circle
              cx="62"
              cy="62"
              r="54"
              fill="none"
              stroke="#E5E7EB"
              strokeWidth="8"
            />
            <circle
              cx="62"
              cy="62"
              r="54"
              fill="none"
              stroke="#18181B"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={offset}
              className="transition-all duration-150"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-[26px] font-bold text-[#111111] tabular-nums">
              {progress}%
            </span>
          </div>
        </div>

        <div className="space-y-2 max-w-[320px]">
          <h1 className="font-display text-[26px] leading-tight font-bold text-[#111111] text-balance">
            Calculating your personalized nutrition plan...
          </h1>
          <p className="text-[14px] text-[#5F5E62]">
            Calibrating daily calories, Indian macro ratios, and {onboarding.city} grocery intelligence.
          </p>
        </div>

        <div className="w-full rounded-[22px] bg-white border border-black/[0.06] shadow-[0_8px_24px_rgba(17,17,17,0.05)] p-5 space-y-3.5 text-left">
          {steps.map((item) => (
            <div key={item.label} className="flex items-center justify-between gap-3">
              <span
                className={`text-[14px] font-medium transition-colors ${
                  item.done ? 'text-[#111111]' : 'text-[#71717A]'
                }`}
              >
                {item.label}
              </span>
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  item.done
                    ? 'bg-[#10B981] text-white'
                    : 'bg-[#F3F4F6] text-transparent'
                }`}
              >
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
            </div>
          ))}
        </div>
      </main>

      <footer>
        <button
          type="button"
          onClick={onFinished}
          className="w-full h-14 rounded-full bg-[#18181B] text-white font-semibold text-[16px] hover:bg-[#27272A] transition-colors"
        >
          Continue to Save Profile
        </button>
      </footer>
    </div>
  );
}
