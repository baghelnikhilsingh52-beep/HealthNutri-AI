import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flame,
  HeartPulse,
  Info,
  MapPin,
  Plus,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import type {
  CookingMethodOption,
  EncyclopediaRegion,
  FoodEncyclopediaItem,
  ServingSizeOption,
  VitaminCode,
} from '../../types/nutriscan';
import { buildFoodDetailBodyImpact } from '../../utils/bodyImpactEngine';
import {
  computeAdjustedNutrition,
  computeEncyclopediaHealthScore100,
  computeMineralProgressBars,
  getServingDisplayLabel,
  getSmartDefaultCookingMethod,
  getVerifiedSourceBadge,
} from '../../utils/foodEncyclopediaEngine';
import {
  evaluateEncyclopediaItemPersonalMatch,
  type UserFoodRiskProfile,
} from '../../utils/foodRiskAnalyzerEngine';
import {
  INDIVIDUAL_DIGESTION_NOTE,
  resolveFoodTimingForItem,
} from '../../utils/foodTimingEngine';
import { CATEGORY_FALLBACK_PHOTO } from './foodCategoryImages';

interface FoodDetailSheetProps {
  item: FoodEncyclopediaItem;
  buyQty: number;
  totalBuyCount: number;
  riskProfile?: UserFoodRiskProfile;
  onClose: () => void;
  onOpenBuyList: () => void;
  onLogFood: (
    item: FoodEncyclopediaItem,
    servingSize: ServingSizeOption,
    cookingMethod: CookingMethodOption,
    resolvedPhotoUrl: string,
  ) => void;
  onAddToBuyList: (item: FoodEncyclopediaItem) => void;
}

const ALL_VITAMINS: VitaminCode[] = ['A', 'B', 'C', 'D', 'E', 'K'];

const REGION_FULL_LABEL: Record<EncyclopediaRegion, string> = {
  'All India': 'Pan-India',
  MP: 'Madhya Pradesh (MP)',
  Punjab: 'Punjab',
  Rajasthan: 'Rajasthan',
  Gujarat: 'Gujarat',
  Maharashtra: 'Maharashtra',
  South: 'South India',
  Bengal: 'West Bengal',
  Bihar: 'Bihar',
  UP: 'Uttar Pradesh',
  Kashmir: 'Jammu & Kashmir',
  Northeast: 'Northeast India',
};

export function FoodDetailSheet({
  item,
  buyQty,
  totalBuyCount,
  riskProfile,
  onClose,
  onOpenBuyList,
  onLogFood,
  onAddToBuyList,
}: FoodDetailSheetProps) {
  const [servingSize, setServingSize] = useState<ServingSizeOption>('100g');
  const [cookingMethod, setCookingMethod] = useState<CookingMethodOption>(() =>
    getSmartDefaultCookingMethod(item),
  );
  const fallbackPhoto = CATEGORY_FALLBACK_PHOTO[item.category];
  const [imgSrc, setImgSrc] = useState(item.photoUrl || fallbackPhoto);
  const [justLogged, setJustLogged] = useState(false);

  // Collapsible Health Guidance cards state
  const [benefitsOpen, setBenefitsOpen] = useState(true);
  const [considerationsOpen, setConsiderationsOpen] = useState(true);
  const [allergensOpen, setAllergensOpen] = useState(false);

  // Reset controls whenever user opens a different food item
  useEffect(() => {
    setServingSize('100g');
    setCookingMethod(getSmartDefaultCookingMethod(item));
    setImgSrc(item.photoUrl || CATEGORY_FALLBACK_PHOTO[item.category]);
    setJustLogged(false);
    setBenefitsOpen(true);
    setConsiderationsOpen(true);
    setAllergensOpen(false);
  }, [item]);

  const nutrition = useMemo(
    () => computeAdjustedNutrition(item, servingSize, cookingMethod),
    [item, servingSize, cookingMethod],
  );

  const bodyImpactProfile = useMemo(
    () => buildFoodDetailBodyImpact(item, nutrition, cookingMethod),
    [item, nutrition, cookingMethod],
  );

  const foodTiming = useMemo(() => resolveFoodTimingForItem(item), [item]);

  const personalMatch = useMemo(
    () =>
      evaluateEncyclopediaItemPersonalMatch(
        item,
        riskProfile ?? {
          allergies: [],
          customAllergies: [],
          dietaryCautions: [],
          updatedAtIso: '',
        },
      ),
    [item, riskProfile],
  );

  const healthScore100 = useMemo(
    () => computeEncyclopediaHealthScore100(item, cookingMethod),
    [item, cookingMethod],
  );

  const mineralBars = useMemo(() => computeMineralProgressBars(nutrition), [nutrition]);

  const verifiedSourceLabel = useMemo(() => getVerifiedSourceBadge(item), [item]);

  const hasAllergens = useMemo(
    () => item.allergens.some((a) => a.trim().toLowerCase() !== 'none'),
    [item.allergens],
  );

  const allergenSummary = hasAllergens ? item.allergens.join(', ') : 'None';

  const healthScoreBadgeClass =
    healthScore100 >= 80
      ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
      : healthScore100 >= 65
        ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]'
        : 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]';

  const handleLogClick = () => {
    onLogFood(item, servingSize, cookingMethod, imgSrc);
    setJustLogged(true);
    setTimeout(() => setJustLogged(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#ECEEF2]/95 flex justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="food-detail-sheet-title"
      data-testid="encyclopedia-food-detail-sheet"
    >
      <div className="w-full max-w-[430px] h-full bg-[#F8F9FA] flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-[#E5E7EB]">
        {/* 1. STICKY WHITE TOP HEADER */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Food Encyclopedia"
              data-testid="detail-back-btn"
              className="w-9 h-9 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h1 className="font-display font-bold text-[17px] text-[#111827] tracking-tight whitespace-nowrap truncate">
              Food Intelligence
            </h1>
          </div>

          <button
            type="button"
            onClick={onOpenBuyList}
            data-testid="detail-buy-list-badge"
            className="h-9 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="tabular-nums">Buy List ({totalBuyCount})</span>
          </button>
        </header>

        {/* SCROLLABLE BODY */}
        <div
          className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5"
          data-testid="detail-scroll-body"
        >
          {/* HERO VISUAL IDENTITY CARD */}
          <section className="bg-white rounded-[22px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.03)] overflow-hidden">
            <div className="relative w-full h-44 bg-[#F3F4F6] overflow-hidden">
              <img
                src={imgSrc}
                alt={item.foodName}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => {
                  if (imgSrc !== fallbackPhoto) setImgSrc(fallbackPhoto);
                }}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      title={item.isVeg ? 'FSSAI Vegetarian' : 'FSSAI Non-Vegetarian'}
                      aria-label={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                      className={`w-4 h-4 rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0 ${
                        item.isVeg ? 'border-[#10B981]' : 'border-[#DC2626]'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          item.isVeg ? 'bg-[#10B981]' : 'bg-[#DC2626]'
                        }`}
                      />
                    </span>
                    <h2
                      id="food-detail-sheet-title"
                      className="font-display font-bold text-[19px] text-[#111827] leading-snug"
                    >
                      {item.foodName}
                    </h2>
                  </div>

                  <p className="text-[13.5px] font-medium text-[#6B7280] pl-6">
                    {item.regionalName}
                  </p>
                </div>

                {/* Health Score (/100) Green Pill Badge */}
                <div
                  data-testid="detail-health-score-badge"
                  className={`shrink-0 px-3 py-1.5 rounded-full border text-right ${healthScoreBadgeClass}`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide opacity-80 leading-none">
                    Health Score
                  </p>
                  <p className="font-mono font-bold text-[14px] tabular-nums leading-tight mt-0.5">
                    {healthScore100}
                    <span className="text-[11px] font-semibold opacity-75">/100</span>
                  </p>
                </div>
              </div>

              {/* Brand / Manufacturer, State / Region & Verified Source Badges */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[#F3F4F6]">
                {item.brandName && (
                  <span
                    data-testid="detail-brand-tag"
                    className="inline-flex items-center rounded-full bg-[#111827] text-white px-2.5 py-1 text-[11px] font-semibold"
                  >
                    {item.brandName}
                  </span>
                )}

                <span
                  data-testid="detail-region-tag"
                  className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] text-[#374151] px-2.5 py-1 text-[11px] font-semibold"
                >
                  <MapPin className="w-3 h-3 text-[#10B981]" />
                  <span>{REGION_FULL_LABEL[item.region]}</span>
                </span>

                <span
                  data-testid="detail-verified-source"
                  className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] text-[#065F46] px-2.5 py-1 text-[11px] font-semibold"
                >
                  <BadgeCheck className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>
                    {item.isLiveFetched
                      ? 'Source: Live Google Search + Gemini'
                      : `Source: ${verifiedSourceLabel || 'ICMR-NIN Base'}`}
                  </span>
                </span>

                <span
                  data-testid="detail-personal-match-pill"
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                    personalMatch.severity === 'red'
                      ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                      : personalMatch.severity === 'amber'
                        ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                        : 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                  }`}
                >
                  {personalMatch.severity === 'red' ? (
                    <ShieldAlert className="w-3 h-3 shrink-0" />
                  ) : personalMatch.severity === 'amber' ? (
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-3 h-3 text-[#10B981] shrink-0" />
                  )}
                  <span>{personalMatch.pillLabel}</span>
                </span>
              </div>
            </div>
          </section>

          {/* 1B. BENEFITS (GREEN) VS CONSIDERATIONS & LIMITS (AMBER) SPLIT + PERSONAL ALERT */}
          <section
            data-testid="detail-benefits-considerations-split"
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-[14.5px] text-[#111827]">
                Benefits vs Considerations
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                  personalMatch.severity === 'red'
                    ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                    : personalMatch.severity === 'amber'
                      ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                      : 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                }`}
              >
                {personalMatch.status === 'match' ? 'Profile Safe' : 'Personal Caution'}
              </span>
            </div>

            {personalMatch.status === 'caution' && personalMatch.alerts.length > 0 && (
              <div
                role="alert"
                data-testid="detail-personal-caution-box"
                className={`rounded-[16px] border p-3 space-y-1.5 ${
                  personalMatch.severity === 'red'
                    ? 'bg-[#FEF2F2] border-[#FECACA]'
                    : 'bg-[#FFFBEB] border-[#FDE68A]'
                }`}
              >
                {personalMatch.alerts.map((al) => (
                  <p
                    key={`${al.type}-${al.label}`}
                    className={`text-[12px] leading-snug ${
                      personalMatch.severity === 'red' ? 'text-[#7F1D1D]' : 'text-[#78350F]'
                    }`}
                  >
                    <strong>{al.label}:</strong> {al.reason}
                  </p>
                ))}
                {personalMatch.saferAlternative && (
                  <p className="text-[11.5px] text-[#065F46] bg-white/90 rounded-[10px] px-2.5 py-1.5 border border-black/[0.05]">
                    <strong>Safer swap:</strong> {personalMatch.saferAlternative}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              <div className="rounded-[16px] bg-[#ECFDF5]/80 border border-[#A7F3D0] p-3 space-y-1.5">
                <p className="text-[11.5px] font-bold uppercase tracking-wide text-[#065F46] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                  <span>Benefits</span>
                </p>
                <ul className="space-y-1 text-[12px] text-[#065F46] leading-snug">
                  {personalMatch.benefitsSummary.map((b) => (
                    <li key={b}>• {b}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[16px] bg-[#FFFBEB]/90 border border-[#FDE68A] p-3 space-y-1.5">
                <p className="text-[11.5px] font-bold uppercase tracking-wide text-[#92400E] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  <span>Considerations &amp; Limits</span>
                </p>
                <ul className="space-y-1 text-[12px] text-[#78350F] leading-snug">
                  {personalMatch.considerationsSummary.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 2. INTERACTIVE PREPARATION METHOD & SERVING SIZE SWITCHER */}
          <section className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3.5">
            {/* Preparation Method Segmented Pill Toggle */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold text-[#374151]">Preparation Method</p>
                <span className="text-[11px] text-[#6B7280] font-medium">
                  Live recalculation
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Preparation method"
                data-testid="detail-prep-switcher"
                className="flex items-center gap-1 p-1 rounded-full bg-[#F3F4F6] overflow-x-auto no-scrollbar"
              >
                {item.cookingMethods.map((method) => {
                  const active = cookingMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setCookingMethod(method)}
                      data-testid={`prep-opt-${method.toLowerCase().replace(/\s+/g, '-')}`}
                      className={`flex-1 min-w-fit px-2.5 h-8 rounded-full text-[11.5px] font-semibold whitespace-nowrap transition-all ${
                        active
                          ? 'bg-[#111827] text-white shadow-xs'
                          : 'text-[#4B5563] hover:text-[#111827]'
                      }`}
                    >
                      {method}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Serving Size Segmented Pill Toggle */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold text-[#374151]">Serving Size</p>
                <span className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                  {nutrition.servingDescription}
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Serving size"
                data-testid="detail-serving-switcher"
                className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#F3F4F6]"
              >
                {item.servingSizes.map((size) => {
                  const active = servingSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setServingSize(size)}
                      data-testid={`serving-opt-${size.toLowerCase().replace(/\s+/g, '-')}`}
                      className={`h-8 px-2 rounded-full text-[11px] font-semibold whitespace-nowrap truncate transition-all ${
                        active
                          ? 'bg-[#111827] text-white shadow-xs'
                          : 'text-[#4B5563] hover:text-[#111827]'
                      }`}
                    >
                      {getServingDisplayLabel(size)}
                    </button>
                  );
                })}
              </div>
            </div>

            {nutrition.prepComparisonNote && (
              <p
                data-testid="detail-prep-note"
                className="text-[11.5px] text-[#4B5563] bg-[#F8F9FA] rounded-[14px] px-3 py-2 border border-[#E5E7EB] leading-relaxed"
              >
                {nutrition.prepComparisonNote}
              </p>
            )}
          </section>

          {/* 3. COMPLETE MACRO, SUGAR & FAT SUMMARY CARD */}
          <section className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3.5">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-[11.5px] font-semibold text-[#6B7280]">Energy</p>
                <p
                  data-testid="detail-calories-value"
                  className="font-display font-extrabold text-[30px] text-[#111827] leading-none inline-flex items-baseline gap-1.5 tabular-nums mt-1"
                >
                  <Flame className="w-5 h-5 text-[#111827] fill-[#111827] self-center" />
                  <span>{nutrition.calories}</span>
                  <span className="text-[14px] font-semibold text-[#6B7280]">kcal</span>
                </p>
              </div>
              <div className="text-right">
                <p
                  data-testid="detail-serving-summary"
                  className="text-[12.5px] font-semibold text-[#111827]"
                >
                  {nutrition.servingSummaryLine}
                </p>
                <p className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                  Weight: {nutrition.grams}g
                </p>
              </div>
            </div>

            {/* 4 Rounded Pastel Mini-Cards: Protein, Carbs, Total Fat, Dietary Fiber */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[16px] bg-[#FEF2F2] border border-[#FECACA]/70 px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#B91C1C]">Protein</span>
                <span
                  data-testid="detail-protein-value"
                  className="font-mono font-bold text-[15px] text-[#991B1B] tabular-nums"
                >
                  {nutrition.protein}g
                </span>
              </div>

              <div className="rounded-[16px] bg-[#FFFBEB] border border-[#FDE68A]/80 px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#B45309]">Carbohydrates</span>
                <span
                  data-testid="detail-carbs-value"
                  className="font-mono font-bold text-[15px] text-[#92400E] tabular-nums"
                >
                  {nutrition.carbs}g
                </span>
              </div>

              <div className="rounded-[16px] bg-[#EFF6FF] border border-[#BFDBFE]/80 px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#1D4ED8]">Total Fat</span>
                <span
                  data-testid="detail-fat-value"
                  className="font-mono font-bold text-[15px] text-[#1E40AF] tabular-nums"
                >
                  {nutrition.totalFat}g
                </span>
              </div>

              <div className="rounded-[16px] bg-[#ECFDF5] border border-[#A7F3D0]/80 px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#047857]">Dietary Fiber</span>
                <span
                  data-testid="detail-fiber-value"
                  className="font-mono font-bold text-[15px] text-[#065F46] tabular-nums"
                >
                  {nutrition.fiber}g
                </span>
              </div>
            </div>

            {/* Clean 3-Column Sub-Row: Saturated Fat, Total Sugar, Added Sugar */}
            <div className="grid grid-cols-3 divide-x divide-[#E5E7EB] pt-3 border-t border-[#E5E7EB] text-center">
              <div className="px-1">
                <p className="text-[11px] font-medium text-[#6B7280]">Saturated Fat</p>
                <p
                  data-testid="detail-satfat-value"
                  className="font-mono font-bold text-[13.5px] text-[#111827] tabular-nums mt-0.5"
                >
                  {nutrition.saturatedFat}g
                </p>
              </div>
              <div className="px-1">
                <p className="text-[11px] font-medium text-[#6B7280]">Total Sugar</p>
                <p
                  data-testid="detail-totalsugar-value"
                  className="font-mono font-bold text-[13.5px] text-[#111827] tabular-nums mt-0.5"
                >
                  {nutrition.totalSugar}g
                </p>
              </div>
              <div className="px-1">
                <p className="text-[11px] font-medium text-[#6B7280]">Added Sugar</p>
                <p
                  data-testid="detail-addedsugar-value"
                  className={`font-mono font-bold text-[13.5px] tabular-nums mt-0.5 ${
                    nutrition.addedSugar > 5 ? 'text-[#B91C1C]' : 'text-[#111827]'
                  }`}
                >
                  {nutrition.addedSugar}g
                </p>
              </div>
            </div>
          </section>

          {/* 4. MICRONUTRIENTS & VITAMINS CARD */}
          <section
            data-testid="detail-micronutrients-card"
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[15px] text-[#111827]">
                Micronutrients &amp; Vitamins
              </h3>
              <span className="text-[11px] text-[#6B7280] font-medium">% Daily Value</span>
            </div>

            {/* Visual Horizontal Progress Bars for Iron, Calcium, Magnesium, Potassium, Sodium */}
            <div className="space-y-3">
              {mineralBars.map((mineral) => {
                const barFillClass =
                  mineral.key === 'iron'
                    ? 'bg-[#10B981]'
                    : mineral.key === 'sodium'
                      ? mineral.tone === 'rose'
                        ? 'bg-[#DC2626]'
                        : 'bg-[#F59E0B]'
                      : 'bg-[#111827]';
                return (
                  <div key={mineral.key} className="space-y-1">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-semibold text-[#374151]">{mineral.label}</span>
                      <span className="font-mono text-[12px] text-[#111827] font-semibold tabular-nums">
                        {mineral.value} {mineral.unit}{' '}
                        <span className="text-[#6B7280] font-normal">
                          ({mineral.percentDv}% DV)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${barFillClass}`}
                        style={{ width: `${mineral.barWidthPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Circular Vitamin Badges (A, B, C, D, E, K) */}
            <div className="pt-3.5 border-t border-[#E5E7EB] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#374151]">
                  Vitamins Present (A–K)
                </span>
                <span className="text-[11px] text-[#6B7280]">
                  <span className="text-[#065F46] font-semibold">Green: Rich</span> · Gray: Trace
                </span>
              </div>
              <div
                data-testid="detail-vitamins-row"
                className="grid grid-cols-6 gap-2"
              >
                {ALL_VITAMINS.map((vit) => {
                  const isRich = item.vitamins.includes(vit);
                  return (
                    <div
                      key={vit}
                      title={`Vitamin ${vit}: ${isRich ? 'Rich source' : 'Trace amount'}`}
                      className="flex flex-col items-center gap-1"
                    >
                      <span
                        className={`w-10 h-10 rounded-full text-[13px] font-display font-bold flex items-center justify-center border transition-colors ${
                          isRich
                            ? 'bg-[#ECFDF5] text-[#065F46] border-[#10B981]'
                            : 'bg-[#F3F4F6] text-[#9CA3AF] border-[#E5E7EB]'
                        }`}
                      >
                        {vit}
                      </span>
                      <span
                        className={`text-[10px] font-medium ${
                          isRich ? 'text-[#065F46]' : 'text-[#9CA3AF]'
                        }`}
                      >
                        {isRich ? 'Rich' : 'Trace'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 4B. BODY SYSTEMS SUPPORTED BADGES + DYNAMIC WATCH-OUT ALERT */}
          <section
            data-testid="detail-body-impact-card"
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                  <HeartPulse className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-display font-bold text-[14.5px] text-[#111827] leading-tight">
                    Body Systems Supported
                  </h3>
                  <p className="text-[11px] text-[#6B7280]">
                    Nutrient-backed support for everyday body systems
                  </p>
                </div>
              </div>
            </div>

            <div data-testid="detail-body-badges" className="flex flex-wrap gap-1.5">
              {bodyImpactProfile.supportedGoals.map((goal) => (
                <span
                  key={goal}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11.5px] font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                  <span>{goal}</span>
                </span>
              ))}
            </div>

            {bodyImpactProfile.watchOutAlert && (
              <div
                role="alert"
                data-testid="detail-watchout-alert"
                className={`rounded-[16px] border p-3 space-y-1 ${
                  bodyImpactProfile.watchOutAlert.severity === 'coral'
                    ? 'bg-[#FFF5F5] border-[#FECACA]'
                    : 'bg-[#FFFBEB] border-[#FDE68A]'
                }`}
              >
                <p
                  className={`text-[12px] font-bold flex items-center gap-1.5 ${
                    bodyImpactProfile.watchOutAlert.severity === 'coral'
                      ? 'text-[#991B1B]'
                      : 'text-[#92400E]'
                  }`}
                >
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 ${
                      bodyImpactProfile.watchOutAlert.severity === 'coral'
                        ? 'text-[#DC2626]'
                        : 'text-[#D97706]'
                    }`}
                  />
                  <span>{bodyImpactProfile.watchOutAlert.headline}</span>
                </p>
                <p
                  className={`text-[11.5px] leading-relaxed ${
                    bodyImpactProfile.watchOutAlert.severity === 'coral'
                      ? 'text-[#7F1D1D]'
                      : 'text-[#78350F]'
                  }`}
                >
                  {bodyImpactProfile.watchOutAlert.guidance}
                </p>
              </div>
            )}
          </section>

          {/* 4C. BEST TIME TO EAT (KAB KHAYEIN & KAB NAHI) */}
          <section
            data-testid="detail-food-timing-card"
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
          >
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-display font-bold text-[14.5px] text-[#111827] leading-tight">
                  Best Time to Eat (Kab Khayein)
                </h3>
                <p className="text-[11px] text-[#6B7280]">
                  Circadian digestion &amp; ICMR-NIN timing guide
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span
                data-testid="detail-timing-best-pill"
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11.5px] font-bold"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span>{foodTiming.bestTime}</span>
              </span>
              <span
                data-testid="detail-timing-avoid-pill"
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[11.5px] font-bold"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span>{foodTiming.avoidTime}</span>
              </span>
            </div>

            <p
              data-testid="detail-timing-reason"
              className="text-[12.5px] text-[#374151] leading-relaxed rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2"
            >
              {foodTiming.reason}
            </p>

            <p className="text-[10.5px] text-[#6B7280] leading-snug">
              {INDIVIDUAL_DIGESTION_NOTE}
            </p>
          </section>

          {/* 5. EXPANDABLE HEALTH GUIDANCE (3 COLLAPSIBLE WHITE CARDS) */}
          <section className="space-y-2.5 pb-4" aria-label="Health guidance">
            {/* Collapsible Card 1: How It Benefits Your Body */}
            <div className="bg-white rounded-[22px] border border-[#E5E7EB] overflow-hidden">
              <button
                type="button"
                aria-expanded={benefitsOpen}
                onClick={() => setBenefitsOpen((prev) => !prev)}
                data-testid="accordion-benefits-btn"
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#F8F9FA]/70 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14px] text-[#111827]">
                      How It Benefits Your Body
                    </p>
                    <p className="text-[11px] text-[#6B7280] truncate">
                      Nutrient-backed positive impact for daily wellness
                    </p>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#6B7280] shrink-0 transition-transform duration-200 ${
                    benefitsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {benefitsOpen && (
                <div className="px-4 pb-4 pt-1 border-t border-[#F3F4F6]">
                  <ul className="space-y-2 text-[12.5px] text-[#374151] leading-relaxed">
                    {bodyImpactProfile.howItBenefits.map((benefit) => (
                      <li key={benefit} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Collapsible Card 2: What Could Harm / Considerations */}
            <div className="bg-white rounded-[22px] border border-[#E5E7EB] overflow-hidden">
              <button
                type="button"
                aria-expanded={considerationsOpen}
                onClick={() => setConsiderationsOpen((prev) => !prev)}
                data-testid="accordion-considerations-btn"
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#F8F9FA]/70 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0">
                    <Info className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14px] text-[#111827]">
                      What Could Harm / Considerations
                    </p>
                    <p className="text-[11px] text-[#6B7280] truncate">
                      Portion limits, raw vs fried, sugar/sodium &amp; allergens
                    </p>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#6B7280] shrink-0 transition-transform duration-200 ${
                    considerationsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {considerationsOpen && (
                <div className="px-4 pb-4 pt-1 border-t border-[#F3F4F6]">
                  <ul className="space-y-2 text-[12.5px] text-[#4B5563] leading-relaxed">
                    {bodyImpactProfile.whatCouldHarmOrConsider.map((note) => (
                      <li key={note} className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Collapsible Card 3: Allergens */}
            <div className="bg-white rounded-[22px] border border-[#E5E7EB] overflow-hidden">
              <button
                type="button"
                aria-expanded={allergensOpen}
                onClick={() => setAllergensOpen((prev) => !prev)}
                data-testid="accordion-allergens-btn"
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#F8F9FA]/70 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      hasAllergens
                        ? 'bg-[#FEF2F2] text-[#B91C1C]'
                        : 'bg-[#F3F4F6] text-[#4B5563]'
                    }`}
                  >
                    <ShieldAlert className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14px] text-[#111827]">Allergens</p>
                    <p className="text-[11px] text-[#6B7280] truncate">{allergenSummary}</p>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#6B7280] shrink-0 transition-transform duration-200 ${
                    allergensOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {allergensOpen && (
                <div className="px-4 pb-4 pt-2 border-t border-[#F3F4F6] space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {item.allergens.map((allergen) => (
                      <span
                        key={allergen}
                        className={`px-3 py-1 rounded-full text-[11.5px] font-semibold border ${
                          allergen.toLowerCase() === 'none'
                            ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                            : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                        }`}
                      >
                        {allergen}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11.5px] text-[#6B7280] leading-relaxed">
                    {hasAllergens
                      ? 'Check packaged ingredient labels if you have known food sensitivities. Data referenced from ' +
                        item.source +
                        '.'
                      : 'Naturally free of common allergens (Dairy, Gluten, Peanuts, Tree Nuts, Soy). Referenced from ' +
                        item.source +
                        '.'}
                  </p>
                </div>
              )}
            </div>

            {/* Non-Medical Educational Safety Note */}
            <div
              data-testid="detail-medical-safety-note"
              className="rounded-[16px] bg-white border border-[#E5E7EB] px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-[#4B5563]"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
              <span>{bodyImpactProfile.safetyNote}</span>
            </div>
          </section>
        </div>

        {/* STICKY PURE-WHITE BOTTOM ACTION BAR */}
        <footer className="bg-white px-4 py-3 border-t border-[#E5E7EB] flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onAddToBuyList(item)}
            data-testid="detail-add-buy-btn"
            className="flex-1 h-12 px-3 rounded-full bg-white border border-[#111827] text-[#111827] hover:bg-[#F3F4F6] font-semibold text-[12.5px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>{buyQty > 0 ? `+ Add to Buy List (${buyQty})` : '+ Add to Buy List'}</span>
          </button>

          <button
            type="button"
            onClick={handleLogClick}
            data-testid="detail-log-diet-btn"
            className="flex-1 h-12 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white font-semibold text-[12.5px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          >
            {justLogged ? (
              <>
                <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                <span>Logged to Diet</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 shrink-0" />
                <span>Log to Today&apos;s Diet</span>
              </>
            )}
          </button>
        </footer>
      </div>
    </div>
  );
}
