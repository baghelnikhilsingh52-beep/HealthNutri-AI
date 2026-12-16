import { useMemo, useState } from 'react';
import {
  Activity,
  Apple,
  ArrowLeft,
  Bike,
  BookOpen,
  BriefcaseMedical,
  Check,
  Coffee,
  Cookie,
  CupSoda,
  Dumbbell,
  Egg,
  Fish,
  Flame,
  Footprints,
  Globe,
  Heart,
  Home,
  Leaf,
  MapPin,
  Milk,
  Nut,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Stethoscope,
  Trophy,
  User,
  Users,
  Utensils,
  Waves,
  Wheat,
} from 'lucide-react';
import type {
  ActivityLevel,
  BiologicalSex,
  CookAtHome,
  DailyFoodHabit,
  DietPreference,
  DiscoverySource,
  ExerciseActivity,
  FoodAllergy,
  MealsPerDay,
  NutritionGoal,
  NutritionSupport,
  OnboardingData,
  WeightPace,
} from '../../types/nutriscan';
import {
  calculateAgeFromDob,
  cmToFeetInches,
  feetInchesToCm,
  kgToLbs,
  lbsToKg,
} from '../../utils/nutritionEngine';
import { BrandLogo, HealthNutriSvgMark } from '../BrandLogo';
import { WheelPicker } from '../WheelPicker';
import { OptionCard } from './OptionCard';

interface OnboardingFlowProps {
  data: OnboardingData;
  onChange: (next: OnboardingData) => void;
  onComplete: () => void;
  onOpenSignIn: () => void;
}

const TOTAL_STEPS = 16;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const YEARS = Array.from({ length: 73 }, (_, i) => 2012 - i);
const HEIGHT_CM_VALUES = Array.from({ length: 71 }, (_, i) => 140 + i);
const WEIGHT_KG_VALUES = Array.from({ length: 126 }, (_, i) => 35 + i);
const WEIGHT_LBS_VALUES = Array.from({ length: 276 }, (_, i) => 77 + i);
const FEET_VALUES = [4, 5, 6, 7];
const INCHES_VALUES = Array.from({ length: 12 }, (_, i) => i);

const INDIAN_CITY_DIRECTORY: Array<{ city: string; state: string; featured?: boolean }> = [
  { city: 'Bhopal', state: 'Madhya Pradesh', featured: true },
  { city: 'Indore', state: 'Madhya Pradesh', featured: true },
  { city: 'Delhi', state: 'Delhi NCR', featured: true },
  { city: 'Mumbai', state: 'Maharashtra', featured: true },
  { city: 'Bangalore', state: 'Karnataka', featured: true },
  { city: 'Pune', state: 'Maharashtra', featured: true },
  { city: 'Jaipur', state: 'Rajasthan', featured: true },
  { city: 'Hyderabad', state: 'Telangana', featured: true },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Lucknow', state: 'Uttar Pradesh' },
  { city: 'Chandigarh', state: 'Punjab' },
  { city: 'Surat', state: 'Gujarat' },
  { city: 'Nagpur', state: 'Maharashtra' },
  { city: 'Kochi', state: 'Kerala' },
  { city: 'Patna', state: 'Bihar' },
  { city: 'Dehradun', state: 'Uttarakhand' },
  { city: 'Noida', state: 'Uttar Pradesh' },
  { city: 'Gurugram', state: 'Haryana' },
];

export function OnboardingFlow({
  data,
  onChange,
  onComplete,
  onOpenSignIn,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<number>(1);
  const [citySearch, setCitySearch] = useState<string>('');
  const [customCityMode, setCustomCityMode] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string>('');
  const [thaliImgError, setThaliImgError] = useState(false);
  const [superfoodImgError, setSuperfoodImgError] = useState(false);

  const patch = <K extends keyof OnboardingData>(key: K, value: OnboardingData[K]) => {
    onChange({ ...data, [key]: value });
  };

  const progressPercent = step === 1 ? 0 : Math.round(((step - 1) / (TOTAL_STEPS - 1)) * 100);

  const goBack = () => {
    setLocationError('');
    setStep((prev) => Math.max(1, prev - 1));
  };

  const goNext = () => {
    if (step === 16) {
      if (!data.city.trim() || !data.state.trim()) {
        setLocationError('Please select or enter your city and state to personalize local food suggestions.');
        return;
      }
      setLocationError('');
      onComplete();
      return;
    }
    setStep((prev) => Math.min(TOTAL_STEPS, prev + 1));
  };

  const computedAge = useMemo(() => calculateAgeFromDob(data.dob), [data.dob]);
  const heightImperial = useMemo(() => cmToFeetInches(data.heightCm), [data.heightCm]);

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return INDIAN_CITY_DIRECTORY.slice(0, 12);
    return INDIAN_CITY_DIRECTORY.filter(
      (entry) =>
        entry.city.toLowerCase().includes(q) || entry.state.toLowerCase().includes(q),
    );
  }, [citySearch]);

  // Screen 01: Welcome
  if (step === 1) {
    return (
      <div className="min-h-screen flex flex-col justify-between px-6 pt-6 pb-8">
        {/* Minimal top bar: SVG mark + language switcher */}
        <header className="flex items-center justify-between">
          <BrandLogo variant="svg" showWordmark={false} />
          <button
            type="button"
            onClick={() => patch('language', data.language === 'EN' ? 'HI' : 'EN')}
            aria-label="Toggle display language"
            className="h-9 px-3.5 rounded-full bg-white border border-black/[0.08] shadow-xs text-[13px] font-semibold text-[#111111] inline-flex items-center gap-1.5 hover:bg-[#F3F4F6] transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-[#10B981]" />
            <span>{data.language}</span>
          </button>
        </header>

        {/* Hero Block */}
        <section className="flex-1 flex flex-col items-center justify-center py-6 gap-6">
          {/* Official Brand Logo Centered Above Headline */}
          <BrandLogo variant="hero" showWordmark />

          {/* Circular Plate Hero Visual Card */}
          <div className="w-full rounded-[24px] bg-white border border-black/[0.06] shadow-[0_12px_36px_rgba(17,17,17,0.06)] p-5 flex flex-col items-center gap-4">
            <div className="relative w-44 h-44 rounded-full bg-[#F8F9FA] border border-black/[0.07] overflow-hidden shadow-inner flex items-center justify-center">
              {!thaliImgError ? (
                <img
                  src="/src/assets/images/indian_thali_hero_1797136124504.jpg"
                  alt="Balanced Indian home-style thali analyzed by HealthNutri AI"
                  referrerPolicy="no-referrer"
                  onError={() => setThaliImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-[#5F5E62]">
                  <HealthNutriSvgMark className="w-14 h-14" />
                  <span className="text-xs font-medium">Home-Style Indian Thali</span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-2.5 rounded-full border-2 border-dashed border-[#10B981]/45 pointer-events-none"
              />
            </div>

            <div className="w-full flex items-center justify-between pt-3 border-t border-black/[0.06] text-[13px]">
              <span className="font-semibold text-[#111111]">
                Indian Thali · Plate Scan
              </span>
              <span className="font-mono font-semibold text-[#10B981] tabular-nums">
                540 kcal · 18g P
              </span>
            </div>
          </div>

          <div className="text-center space-y-2.5 px-1">
            <h1 className="font-display text-[30px] leading-[1.15] font-bold tracking-tight text-[#111111] text-balance">
              Your food, understood better
            </h1>
            <p className="text-[15px] leading-relaxed text-[#5F5E62] text-pretty">
              Built for Indian kitchens. Discover calories, protein, micronutrients, and local grocery intelligence tailored to your daily thali.
            </p>
          </div>
        </section>

        {/* Bottom CTA & Sign In */}
        <footer className="flex flex-col items-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => setStep(2)}
            className="w-full h-14 rounded-full bg-[#18181B] text-white font-semibold text-[16px] shadow-[0_10px_24px_rgba(24,24,27,0.18)] hover:bg-[#27272A] active:scale-[0.99] transition-all"
          >
            Get Started
          </button>
          <p className="text-[14px] text-[#5F5E62]">
            Already have an account?{' '}
            <button
              type="button"
              onClick={onOpenSignIn}
              className="font-semibold text-[#111111] underline underline-offset-4 hover:text-[#10B981] transition-colors"
            >
              Sign In
            </button>
          </p>
        </footer>
      </div>
    );
  }

  // Toggle helper for multi-select with optional mutually exclusive "none"
  const toggleMulti = <T extends string>(
    current: T[],
    item: T,
    exclusiveValue?: T,
  ): T[] => {
    if (exclusiveValue && item === exclusiveValue) {
      return [exclusiveValue];
    }
    const withoutExclusive = exclusiveValue
      ? current.filter((v) => v !== exclusiveValue)
      : [...current];

    if (withoutExclusive.includes(item)) {
      const next = withoutExclusive.filter((v) => v !== item);
      if (next.length === 0 && exclusiveValue) return [exclusiveValue];
      return next.length > 0 ? next : current;
    }
    return [...withoutExclusive, item];
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation & Progress Bar */}
      <header className="sticky top-0 z-30 bg-[#F8F9FA]/92 backdrop-blur-md px-5 pt-5 pb-3.5 flex items-center gap-3.5">
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className="w-11 h-11 rounded-full bg-white border border-black/[0.08] shadow-xs text-[#111111] flex items-center justify-center shrink-0 hover:bg-[#F3F4F6] transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex-1 flex flex-col gap-1">
          <div
            className="w-full h-1.5 rounded-full bg-[#E5E7EB] overflow-hidden"
            role="progressbar"
            aria-label="Onboarding progress"
            aria-valuenow={step}
            aria-valuemin={1}
            aria-valuemax={TOTAL_STEPS}
          >
            <div
              className="h-full bg-[#18181B] rounded-full transition-all duration-300"
              style={{ width: `${Math.max(7, progressPercent)}%` }}
            />
          </div>
        </div>

        <span className="font-mono text-[12px] font-semibold text-[#5F5E62] tabular-nums shrink-0">
          {String(step).padStart(2, '0')}/{TOTAL_STEPS}
        </span>
      </header>

      {/* Main Scrollable Step Content */}
      <main className="flex-1 px-6 pt-3 pb-32 flex flex-col">
        {/* STEP 02: Biological Sex */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                Choose your sex
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Used strictly for scientific Mifflin-St Jeor resting metabolism calculations.
              </p>
            </div>
            <div className="space-y-3" role="radiogroup" aria-label="Biological sex">
              {(
                [
                  { id: 'male', title: 'Male', icon: <User className="w-5 h-5" /> },
                  { id: 'female', title: 'Female', icon: <User className="w-5 h-5" /> },
                  { id: 'other', title: 'Other', icon: <Users className="w-5 h-5" /> },
                  {
                    id: 'prefer_not_to_say',
                    title: 'Prefer not to say',
                    icon: <ShieldCheck className="w-5 h-5" />,
                  },
                ] as Array<{ id: BiologicalSex; title: string; icon: React.ReactNode }>
              ).map((opt) => (
                <OptionCard
                  key={opt.id}
                  title={opt.title}
                  icon={opt.icon}
                  selected={data.sex === opt.id}
                  onClick={() => patch('sex', opt.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 03: Activity Level */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                How active are you during the week?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Helps set accurate daily calorie and protein targets for your lifestyle.
              </p>
            </div>
            <div className="space-y-3" role="radiogroup" aria-label="Activity level">
              {(
                [
                  {
                    id: 'sedentary',
                    title: 'Sedentary',
                    desc: 'Desk job, mostly sitting with minimal formal exercise.',
                    icon: <Home className="w-5 h-5" />,
                  },
                  {
                    id: 'lightly_active',
                    title: 'Lightly Active',
                    desc: 'Daily walking, household movement, or 1–2 light sessions.',
                    icon: <Footprints className="w-5 h-5" />,
                  },
                  {
                    id: 'moderately_active',
                    title: 'Moderately Active',
                    desc: 'Regular workouts, yoga, or brisk exercise 3–5 days a week.',
                    icon: <Activity className="w-5 h-5" />,
                  },
                  {
                    id: 'very_active',
                    title: 'Very Active',
                    desc: 'Intense gym strength training, sports, or active daily work.',
                    icon: <Dumbbell className="w-5 h-5" />,
                  },
                ] as Array<{
                  id: ActivityLevel;
                  title: string;
                  desc: string;
                  icon: React.ReactNode;
                }>
              ).map((opt) => (
                <OptionCard
                  key={opt.id}
                  title={opt.title}
                  description={opt.desc}
                  icon={opt.icon}
                  selected={data.activityLevel === opt.id}
                  onClick={() => patch('activityLevel', opt.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 04: Discovery Source */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                Where did you hear about us?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Let us know how you discovered HealthNutri AI.
              </p>
            </div>
            <div className="space-y-2.5" role="radiogroup" aria-label="Discovery source">
              {(
                [
                  { id: 'instagram', title: 'Instagram', icon: <Sparkles className="w-4 h-4" /> },
                  { id: 'facebook', title: 'Facebook', icon: <Users className="w-4 h-4" /> },
                  { id: 'youtube', title: 'YouTube', icon: <Flame className="w-4 h-4" /> },
                  { id: 'google', title: 'Google', icon: <Search className="w-4 h-4" /> },
                  { id: 'friend_family', title: 'Friend or family', icon: <Heart className="w-4 h-4" /> },
                  { id: 'play_store', title: 'Play Store', icon: <Package className="w-4 h-4" /> },
                  { id: 'other', title: 'Other', icon: <Globe className="w-4 h-4" /> },
                ] as Array<{ id: DiscoverySource; title: string; icon: React.ReactNode }>
              ).map((opt) => (
                <OptionCard
                  key={opt.id}
                  title={opt.title}
                  icon={opt.icon}
                  compact
                  selected={data.discoverySource === opt.id}
                  onClick={() => patch('discoverySource', opt.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 05: Target Weight & Healthy Weekly Pace */}
        {step === 5 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                What is your goal weight?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Set a realistic milestone and pick a sustainable weekly pace.
              </p>
            </div>

            {/* Unit Toggle */}
            <div className="flex justify-center">
              <div className="inline-flex rounded-full bg-white border border-black/[0.08] p-1 shadow-xs">
                {(['kg', 'lbs'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => patch('targetWeightUnit', unit)}
                    className={`px-6 py-2 rounded-full text-[14px] font-semibold transition-colors ${
                      data.targetWeightUnit === unit
                        ? 'bg-[#18181B] text-white'
                        : 'text-[#5F5E62] hover:text-[#111111]'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Goal Weight Card + Slider */}
            <div className="rounded-[24px] bg-white border border-black/[0.06] shadow-[0_8px_24px_rgba(17,17,17,0.05)] p-5 space-y-4">
              <div className="text-center">
                <p className="text-[12px] font-medium text-[#5F5E62]">Target Weight</p>
                <div className="mt-1 flex items-baseline justify-center gap-1.5">
                  <span className="font-display text-[40px] font-bold text-[#111111] tabular-nums leading-none">
                    {data.targetWeightUnit === 'kg'
                      ? data.targetWeightKg
                      : kgToLbs(data.targetWeightKg)}
                  </span>
                  <span className="text-[16px] font-semibold text-[#5F5E62]">
                    {data.targetWeightUnit}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="target-weight-slider" className="sr-only">
                  Goal weight slider
                </label>
                <input
                  id="target-weight-slider"
                  type="range"
                  min={data.targetWeightUnit === 'kg' ? 35 : 77}
                  max={data.targetWeightUnit === 'kg' ? 150 : 330}
                  value={
                    data.targetWeightUnit === 'kg'
                      ? data.targetWeightKg
                      : kgToLbs(data.targetWeightKg)
                  }
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    patch(
                      'targetWeightKg',
                      data.targetWeightUnit === 'kg' ? num : lbsToKg(num),
                    );
                  }}
                  className="w-full accent-[#18181B] h-2 bg-[#E5E7EB] rounded-full cursor-pointer"
                />
                <div className="flex justify-between text-[12px] font-mono text-[#71717A] tabular-nums">
                  <span>{data.targetWeightUnit === 'kg' ? '35 kg' : '77 lbs'}</span>
                  <span>{data.targetWeightUnit === 'kg' ? '90 kg' : '198 lbs'}</span>
                  <span>{data.targetWeightUnit === 'kg' ? '150 kg' : '330 lbs'}</span>
                </div>
              </div>
            </div>

            {/* Healthy Weekly Pace Selector */}
            <div className="space-y-2.5">
              <p className="text-[14px] font-semibold text-[#111111]">
                Healthy weekly pace
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'gentle', label: 'Gentle', rate: '0.25 kg/wk' },
                    { id: 'steady', label: 'Steady', rate: '0.5 kg/wk' },
                    { id: 'ambitious', label: 'Active', rate: '0.75 kg/wk' },
                  ] as Array<{ id: WeightPace; label: string; rate: string }>
                ).map((p) => {
                  const active = data.weeklyPace === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => patch('weeklyPace', p.id)}
                      className={`rounded-[18px] px-3 py-3 text-center transition-all ${
                        active
                          ? 'bg-[#18181B] text-white shadow-md'
                          : 'bg-white border border-black/[0.08] text-[#111111] hover:border-black/20'
                      }`}
                    >
                      <span className="block text-[14px] font-semibold">{p.label}</span>
                      <span
                        className={`block text-[11px] font-mono mt-0.5 tabular-nums ${
                          active ? 'text-white/75' : 'text-[#5F5E62]'
                        }`}
                      >
                        {p.rate}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Indian Superfoods Wellness Banner */}
            <div className="rounded-[20px] bg-white border border-black/[0.06] overflow-hidden flex items-center gap-3.5 p-3">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#F3F4F6] shrink-0 flex items-center justify-center">
                {!superfoodImgError ? (
                  <img
                    src="/src/assets/images/indian_superfoods_wellness_1797136117682.jpg"
                    alt="Indian superfoods wellness illustration"
                    referrerPolicy="no-referrer"
                    onError={() => setSuperfoodImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <HealthNutriSvgMark className="w-9 h-9" />
                )}
              </div>
              <p className="text-[13px] leading-snug text-[#5F5E62]">
                <span className="font-semibold text-[#111111]">Smart Indian balance:</span>{' '}
                Sustainable pace protects energy and muscle while enjoying home-cooked meals.
              </p>
            </div>
          </div>
        )}

        {/* STEP 06: Height Wheel Picker */}
        {step === 6 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                What is your height?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Used with your weight to calculate BMI and daily energy targets.
              </p>
            </div>

            <div className="flex justify-center">
              <div className="inline-flex rounded-full bg-white border border-black/[0.08] p-1 shadow-xs">
                {(['cm', 'ft'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => patch('heightUnit', unit)}
                    className={`px-6 py-2 rounded-full text-[14px] font-semibold transition-colors ${
                      data.heightUnit === unit
                        ? 'bg-[#18181B] text-white'
                        : 'text-[#5F5E62] hover:text-[#111111]'
                    }`}
                  >
                    {unit === 'cm' ? 'cm' : 'ft / in'}
                  </button>
                ))}
              </div>
            </div>

            {data.heightUnit === 'cm' ? (
              <WheelPicker
                items={HEIGHT_CM_VALUES}
                value={data.heightCm}
                onChange={(val) => patch('heightCm', val)}
                formatItem={(v) => `${v} cm`}
                label="Select height in centimeters"
              />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <WheelPicker
                  items={FEET_VALUES}
                  value={heightImperial.feet}
                  onChange={(ft) =>
                    patch('heightCm', feetInchesToCm(ft, heightImperial.inches))
                  }
                  formatItem={(v) => `${v} ft`}
                  label="Select feet"
                />
                <WheelPicker
                  items={INCHES_VALUES}
                  value={heightImperial.inches}
                  onChange={(inch) =>
                    patch('heightCm', feetInchesToCm(heightImperial.feet, inch))
                  }
                  formatItem={(v) => `${v} in`}
                  label="Select inches"
                />
              </div>
            )}

            <p className="text-center text-[13px] font-mono text-[#5F5E62] tabular-nums">
              Selected: {data.heightCm} cm ({heightImperial.feet}&apos;{heightImperial.inches}&quot;)
            </p>
          </div>
        )}

        {/* STEP 07: Current Weight Wheel Picker */}
        {step === 7 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                What is your weight?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Your current weight anchors your daily protein and calorie plan.
              </p>
            </div>

            <div className="flex justify-center">
              <div className="inline-flex rounded-full bg-white border border-black/[0.08] p-1 shadow-xs">
                {(['kg', 'lbs'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => patch('currentWeightUnit', unit)}
                    className={`px-6 py-2 rounded-full text-[14px] font-semibold transition-colors ${
                      data.currentWeightUnit === unit
                        ? 'bg-[#18181B] text-white'
                        : 'text-[#5F5E62] hover:text-[#111111]'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            </div>

            {data.currentWeightUnit === 'kg' ? (
              <WheelPicker
                items={WEIGHT_KG_VALUES}
                value={data.currentWeightKg}
                onChange={(val) => patch('currentWeightKg', val)}
                formatItem={(v) => `${v} kg`}
                label="Select weight in kilograms"
              />
            ) : (
              <WheelPicker
                items={WEIGHT_LBS_VALUES}
                value={kgToLbs(data.currentWeightKg)}
                onChange={(lbs) => patch('currentWeightKg', lbsToKg(lbs))}
                formatItem={(v) => `${v} lbs`}
                label="Select weight in pounds"
              />
            )}

            <p className="text-center text-[13px] font-mono text-[#5F5E62] tabular-nums">
              Selected: {data.currentWeightKg} kg ({kgToLbs(data.currentWeightKg)} lbs)
            </p>
          </div>
        )}

        {/* STEP 08: Date of Birth (3-Column Wheel Picker) */}
        {step === 8 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                When were you born?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Automatically computes your age for life-stage appropriate nutrition math.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[12px] font-semibold text-[#5F5E62]">
              <span>Month</span>
              <span>Day</span>
              <span>Year</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <WheelPicker
                items={MONTHS}
                value={data.dob.month}
                onChange={(month) => patch('dob', { ...data.dob, month })}
                label="Birth month"
                compact
              />
              <WheelPicker
                items={DAYS}
                value={data.dob.day}
                onChange={(day) => patch('dob', { ...data.dob, day })}
                label="Birth day"
                compact
              />
              <WheelPicker
                items={YEARS}
                value={data.dob.year}
                onChange={(year) => patch('dob', { ...data.dob, year })}
                label="Birth year"
                compact
              />
            </div>

            <div className="rounded-[18px] bg-white border border-black/[0.06] px-4 py-3 flex items-center justify-between">
              <span className="text-[14px] text-[#5F5E62]">Calculated Age</span>
              <span className="font-display font-bold text-[17px] text-[#111111] tabular-nums">
                {computedAge} years
              </span>
            </div>
          </div>
        )}

        {/* STEP 09: Professional Guidance */}
        {step === 9 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                Do you currently work with a nutrition professional?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                We can adapt your daily summaries to complement expert coaching.
              </p>
            </div>

            <div className="space-y-3" role="radiogroup" aria-label="Professional guidance">
              {(
                [
                  {
                    id: 'dietitian',
                    title: 'Yes, a dietitian / nutritionist',
                    desc: 'Align daily tracking with your clinical or dietitian plan.',
                    icon: <Stethoscope className="w-5 h-5" />,
                  },
                  {
                    id: 'trainer',
                    title: 'Yes, a personal trainer',
                    desc: 'Focus on workout fueling, macros, and recovery.',
                    icon: <Dumbbell className="w-5 h-5" />,
                  },
                  {
                    id: 'not_currently',
                    title: 'Not currently',
                    desc: 'Let HealthNutri AI guide your everyday Indian nutrition.',
                    icon: <BriefcaseMedical className="w-5 h-5" />,
                  },
                ] as Array<{
                  id: NutritionSupport;
                  title: string;
                  desc: string;
                  icon: React.ReactNode;
                }>
              ).map((opt) => (
                <OptionCard
                  key={opt.id}
                  title={opt.title}
                  description={opt.desc}
                  icon={opt.icon}
                  selected={data.nutritionSupport === opt.id}
                  onClick={() => patch('nutritionSupport', opt.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 10: Indian-Adapted Dietary Preference */}
        {step === 10 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                What type of diet do you follow?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Tailors protein sources and Indian meal swaps to your kitchen.
              </p>
            </div>

            <div className="space-y-2.5" role="radiogroup" aria-label="Dietary preference">
              {(
                [
                  { id: 'standard', title: 'Standard', icon: <Utensils className="w-4 h-4" /> },
                  { id: 'vegetarian', title: 'Vegetarian', icon: <Leaf className="w-4 h-4" /> },
                  { id: 'eggetarian', title: 'Eggetarian', icon: <Egg className="w-4 h-4" /> },
                  { id: 'non_vegetarian', title: 'Non-Vegetarian', icon: <Flame className="w-4 h-4" /> },
                  { id: 'vegan', title: 'Vegan', icon: <Sprout className="w-4 h-4" /> },
                  { id: 'jain', title: 'Jain', icon: <Sparkles className="w-4 h-4" /> },
                  { id: 'pescatarian', title: 'Pescatarian', icon: <Fish className="w-4 h-4" /> },
                  { id: 'other', title: 'Other', icon: <Apple className="w-4 h-4" /> },
                ] as Array<{ id: DietPreference; title: string; icon: React.ReactNode }>
              ).map((opt) => (
                <OptionCard
                  key={opt.id}
                  title={opt.title}
                  icon={opt.icon}
                  compact
                  selected={data.dietPreference === opt.id}
                  onClick={() => patch('dietPreference', opt.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 11: Food Allergies (Multi-select with mutually exclusive "No known food allergies") */}
        {step === 11 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                Do you have any food allergies?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Select all that apply so meal suggestions stay safe for you.
              </p>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    id: 'none',
                    title: 'No known food allergies',
                    icon: <ShieldCheck className="w-4 h-4" />,
                  },
                  { id: 'dairy', title: 'Milk / Dairy', icon: <Milk className="w-4 h-4" /> },
                  { id: 'peanuts', title: 'Peanuts', icon: <Nut className="w-4 h-4" /> },
                  { id: 'tree_nuts', title: 'Tree Nuts', icon: <Nut className="w-4 h-4" /> },
                  { id: 'egg', title: 'Egg', icon: <Egg className="w-4 h-4" /> },
                  { id: 'gluten', title: 'Wheat / Gluten', icon: <Wheat className="w-4 h-4" /> },
                  { id: 'soy', title: 'Soy', icon: <Sprout className="w-4 h-4" /> },
                  { id: 'fish', title: 'Fish', icon: <Fish className="w-4 h-4" /> },
                  { id: 'shellfish', title: 'Shellfish', icon: <Waves className="w-4 h-4" /> },
                ] as Array<{ id: FoodAllergy; title: string; icon: React.ReactNode }>
              ).map((opt) => (
                <OptionCard
                  key={opt.id}
                  title={opt.title}
                  icon={opt.icon}
                  multi
                  compact
                  selected={data.allergies.includes(opt.id)}
                  onClick={() =>
                    patch('allergies', toggleMulti(data.allergies, opt.id, 'none'))
                  }
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 12: Main Nutrition Goal */}
        {step === 12 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                What would you like to achieve?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Choose your primary goal to calibrate calorie &amp; macro ratios.
              </p>
            </div>

            <div className="space-y-2.5" role="radiogroup" aria-label="Main nutrition goal">
              {(
                [
                  {
                    id: 'maintain_wellness',
                    title: 'Maintain general wellness',
                    icon: <Heart className="w-4 h-4" />,
                  },
                  {
                    id: 'improve_nutrition',
                    title: 'Improve overall nutrition',
                    icon: <Sparkles className="w-4 h-4" />,
                  },
                  { id: 'lose_weight', title: 'Lose weight', icon: <Flame className="w-4 h-4" /> },
                  {
                    id: 'gain_muscle',
                    title: 'Gain muscle & weight',
                    icon: <Dumbbell className="w-4 h-4" />,
                  },
                  { id: 'gut_health', title: 'Support gut health', icon: <Leaf className="w-4 h-4" /> },
                  {
                    id: 'healthy_habits',
                    title: 'Build healthy eating habits',
                    icon: <Apple className="w-4 h-4" />,
                  },
                  {
                    id: 'learn_indian_foods',
                    title: 'Learn about Indian foods',
                    icon: <BookOpen className="w-4 h-4" />,
                  },
                ] as Array<{ id: NutritionGoal; title: string; icon: React.ReactNode }>
              ).map((opt) => (
                <OptionCard
                  key={opt.id}
                  title={opt.title}
                  icon={opt.icon}
                  compact
                  selected={data.mainGoal === opt.id}
                  onClick={() => patch('mainGoal', opt.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 13: Exercise Profile */}
        {step === 13 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                What activities do you usually do?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Pick all regular workouts so we tune recovery and hydration notes.
              </p>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  { id: 'yoga', title: 'Yoga', icon: <Sprout className="w-4 h-4" /> },
                  { id: 'walking', title: 'Walking', icon: <Footprints className="w-4 h-4" /> },
                  { id: 'running', title: 'Running', icon: <Activity className="w-4 h-4" /> },
                  { id: 'gym', title: 'Gym / Strength Training', icon: <Dumbbell className="w-4 h-4" /> },
                  { id: 'cycling', title: 'Cycling', icon: <Bike className="w-4 h-4" /> },
                  { id: 'swimming', title: 'Swimming', icon: <Waves className="w-4 h-4" /> },
                  { id: 'sports', title: 'Sports', icon: <Trophy className="w-4 h-4" /> },
                  { id: 'none', title: 'No regular exercise', icon: <Home className="w-4 h-4" /> },
                ] as Array<{ id: ExerciseActivity; title: string; icon: React.ReactNode }>
              ).map((opt) => (
                <OptionCard
                  key={opt.id}
                  title={opt.title}
                  icon={opt.icon}
                  multi
                  compact
                  selected={data.exercises.includes(opt.id)}
                  onClick={() =>
                    patch('exercises', toggleMulti(data.exercises, opt.id, 'none'))
                  }
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 14: Daily Food Habits */}
        {step === 14 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                Tell us about your daily food habits
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Select the habits that best describe your typical weekday.
              </p>
            </div>

            <div className="space-y-3">
              {(
                [
                  {
                    id: 'tea_coffee',
                    title: 'Regular tea or coffee',
                    icon: <Coffee className="w-5 h-5" />,
                  },
                  {
                    id: 'home_cooked',
                    title: 'Mostly home-cooked meals',
                    icon: <Utensils className="w-5 h-5" />,
                  },
                  {
                    id: 'fruits_vegetables',
                    title: 'Fruits and vegetables daily',
                    icon: <Apple className="w-5 h-5" />,
                  },
                  {
                    id: 'packaged_snacks',
                    title: 'Eat packaged snacks',
                    icon: <Cookie className="w-5 h-5" />,
                  },
                  {
                    id: 'sweets_sugary_drinks',
                    title: 'Regular sweets or sugary drinks',
                    icon: <CupSoda className="w-5 h-5" />,
                  },
                ] as Array<{ id: DailyFoodHabit; title: string; icon: React.ReactNode }>
              ).map((opt) => (
                <OptionCard
                  key={opt.id}
                  title={opt.title}
                  icon={opt.icon}
                  multi
                  selected={data.foodHabits.includes(opt.id)}
                  onClick={() =>
                    patch('foodHabits', toggleMulti(data.foodHabits, opt.id))
                  }
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 15: Meal Routine (Two sections on one screen) */}
        {step === 15 && (
          <div className="space-y-7">
            <section className="space-y-3.5">
              <h1 className="font-display text-[24px] leading-tight font-bold text-[#111111] text-balance">
                How many meals do you usually eat daily?
              </h1>
              <div className="space-y-2.5" role="radiogroup" aria-label="Meals per day">
                {(
                  [
                    { id: '2', title: '2 meals' },
                    { id: '3', title: '3 meals' },
                    { id: '4_plus', title: '4+ meals' },
                  ] as Array<{ id: MealsPerDay; title: string }>
                ).map((opt) => (
                  <OptionCard
                    key={opt.id}
                    title={opt.title}
                    compact
                    selected={data.mealsPerDay === opt.id}
                    onClick={() => patch('mealsPerDay', opt.id)}
                  />
                ))}
              </div>
            </section>

            <section className="space-y-3.5">
              <h2 className="font-display text-[22px] leading-tight font-bold text-[#111111] text-balance">
                Do you usually cook at home?
              </h2>
              <div className="space-y-2.5" role="radiogroup" aria-label="Cook at home">
                {(
                  [
                    { id: 'yes', title: 'Yes' },
                    { id: 'sometimes', title: 'Sometimes' },
                    { id: 'no', title: 'No' },
                  ] as Array<{ id: CookAtHome; title: string }>
                ).map((opt) => (
                  <OptionCard
                    key={opt.id}
                    title={opt.title}
                    compact
                    selected={data.cookAtHome === opt.id}
                    onClick={() => patch('cookAtHome', opt.id)}
                  />
                ))}
              </div>
            </section>
          </div>
        )}

        {/* STEP 16: Grocery & Regional Indian Location */}
        {step === 16 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
                Where do you live?
              </h1>
              <p className="text-[15px] text-[#5F5E62]">
                Powers regional Indian food recognition and affordable local grocery pricing.
              </p>
            </div>

            {/* Search input */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="city-search-input" className="sr-only">
                Search Indian city or state
              </label>
              <input
                id="city-search-input"
                type="text"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder="Search Indian city or state..."
                className="w-full h-13 pl-11 pr-4 rounded-[18px] bg-white border border-black/[0.09] text-[15px] text-[#111111] placeholder:text-[#71717A] focus:outline-none focus:border-[#18181B]"
              />
            </div>

            {/* Quick City Selector Chips */}
            <div className="space-y-2">
              <p className="text-[12px] font-semibold text-[#5F5E62]">Popular Indian Cities</p>
              <div className="flex flex-wrap gap-2">
                {INDIAN_CITY_DIRECTORY.filter((c) => c.featured).map((item) => {
                  const active = !customCityMode && data.city === item.city;
                  return (
                    <button
                      key={item.city}
                      type="button"
                      onClick={() => {
                        setCustomCityMode(false);
                        setLocationError('');
                        onChange({ ...data, city: item.city, state: item.state });
                      }}
                      className={`px-3.5 py-2 rounded-full text-[13px] font-semibold transition-all inline-flex items-center gap-1.5 ${
                        active
                          ? 'bg-[#18181B] text-white shadow-sm'
                          : 'bg-white border border-black/[0.08] text-[#111111] hover:border-black/25'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                      <span>{item.city}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setCustomCityMode(true)}
                  className={`px-3.5 py-2 rounded-full text-[13px] font-semibold transition-all ${
                    customCityMode
                      ? 'bg-[#18181B] text-white shadow-sm'
                      : 'bg-white border border-black/[0.08] text-[#111111] hover:border-black/25'
                  }`}
                >
                  Other
                </button>
              </div>
            </div>

            {/* Searchable City List OR Custom Input */}
            {customCityMode ? (
              <div className="rounded-[20px] bg-white border border-black/[0.08] p-4 space-y-3.5">
                <div className="space-y-1.5">
                  <label htmlFor="custom-city" className="block text-[13px] font-semibold text-[#111111]">
                    City
                  </label>
                  <input
                    id="custom-city"
                    type="text"
                    value={data.city}
                    onChange={(e) => patch('city', e.target.value)}
                    placeholder="e.g. Ujjain, Nashik, Vadodara"
                    className="w-full h-12 px-3.5 rounded-xl border border-black/[0.1] text-[15px] focus:outline-none focus:border-[#18181B]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="custom-state" className="block text-[13px] font-semibold text-[#111111]">
                    State
                  </label>
                  <input
                    id="custom-state"
                    type="text"
                    value={data.state}
                    onChange={(e) => patch('state', e.target.value)}
                    placeholder="e.g. Madhya Pradesh"
                    className="w-full h-12 px-3.5 rounded-xl border border-black/[0.1] text-[15px] focus:outline-none focus:border-[#18181B]"
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-[20px] bg-white border border-black/[0.06] divide-y divide-black/[0.05] overflow-hidden max-h-[240px] overflow-y-auto">
                {filteredCities.map((entry) => {
                  const selected = data.city === entry.city;
                  return (
                    <button
                      key={`${entry.city}-${entry.state}`}
                      type="button"
                      onClick={() => {
                        setLocationError('');
                        onChange({ ...data, city: entry.city, state: entry.state });
                      }}
                      className={`w-full px-4 py-3 flex items-center justify-between text-left transition-colors ${
                        selected ? 'bg-[#F3F4F6]' : 'hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <MapPin
                          className={`w-4 h-4 shrink-0 ${
                            selected ? 'text-[#10B981]' : 'text-[#71717A]'
                          }`}
                        />
                        <div>
                          <span className="block text-[14px] font-semibold text-[#111111]">
                            {entry.city}
                          </span>
                          <span className="block text-[12px] text-[#5F5E62]">{entry.state}</span>
                        </div>
                      </div>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-[#18181B] text-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[2.8]" />
                        </span>
                      )}
                    </button>
                  );
                })}
                {filteredCities.length === 0 && (
                  <div className="p-4 text-center space-y-2">
                    <p className="text-[13px] text-[#5F5E62]">No matching city found.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomCityMode(true);
                        onChange({ ...data, city: citySearch.trim(), state: '' });
                      }}
                      className="text-[13px] font-semibold text-[#10B981] underline"
                    >
                      Enter &ldquo;{citySearch.trim()}&rdquo; manually
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Selected Location Confirmation */}
            <div className="rounded-[18px] bg-[#18181B]/[0.04] px-4 py-3 flex items-center justify-between text-[13px]">
              <span className="text-[#5F5E62]">Active region</span>
              <span className="font-semibold text-[#111111]">
                {data.city || '—'}
                {data.state ? `, ${data.state}` : ''}
              </span>
            </div>

            {locationError && (
              <p role="alert" className="text-[13px] font-medium text-[#DC2626]">
                {locationError}
              </p>
            )}
          </div>
        )}
      </main>

      {/* Sticky Bottom Continue CTA */}
      <footer className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-gradient-to-t from-[#F8F9FA] via-[#F8F9FA]/95 to-transparent px-6 pt-4 pb-6 z-30">
        <button
          type="button"
          onClick={goNext}
          className="w-full h-14 rounded-full bg-[#18181B] text-white font-semibold text-[16px] shadow-[0_10px_24px_rgba(24,24,27,0.18)] hover:bg-[#27272A] active:scale-[0.99] transition-all"
        >
          {step === TOTAL_STEPS ? 'Calculate My Plan' : 'Continue'}
        </button>
      </footer>
    </div>
  );
}
