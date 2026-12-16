import { useState } from 'react';
import {
  BookOpen,
  Download,
  Heart,
  MapPin,
  ShieldAlert,
  Stethoscope,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import type { IndianCityOption } from '../../types/nutriscan';
import {
  buildRegisteredDietitianSearchUrl,
  HEALTHY_AGEING_QUICK_CARDS,
  SMART_FAMILY_PLATE_METHOD,
  type ClinicalDietitianHighlightStatus,
} from '../../utils/aiDailyPlannerEngine';
import { DEFAULT_CITY_OPTION } from '../../utils/foodEncyclopediaEngine';
import { NutritionLocatorMapCard } from '../maps/NutritionLocatorMapCard';

export function SmartFamilyPlateCard() {
  return (
    <section
      aria-label="Smart Family Plate Method"
      data-testid="smart-family-plate-card"
      className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <span className="w-9 h-9 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] flex items-center justify-center shrink-0">
          <Utensils className="w-4 h-4 text-[#059669]" />
        </span>
        <div className="min-w-0">
          <h3 className="font-display font-bold text-[14.5px] text-[#111827] leading-snug">
            {SMART_FAMILY_PLATE_METHOD.title}
          </h3>
          <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-relaxed">
            {SMART_FAMILY_PLATE_METHOD.subtitle}
          </p>
        </div>
      </div>

      {/* 1 Base Indian Pot Formula */}
      <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5">
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#047857]">
          One Shared Base Indian Meal
        </p>
        <p className="font-display font-bold text-[13.5px] text-[#065F46] mt-0.5">
          {SMART_FAMILY_PLATE_METHOD.baseMealFormula}
        </p>
      </div>

      {/* Portion Adjustments for Teens, Adults & Seniors */}
      <div className="space-y-2">
        {SMART_FAMILY_PLATE_METHOD.adjustments.map((adj) => (
          <div
            key={adj.id}
            className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-3 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-[13px] text-[#111827]">
                {adj.groupLabel}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white border border-[#E5E7EB] text-[10.5px] font-semibold text-[#4B5563] whitespace-nowrap shrink-0">
                {adj.ageHint}
              </span>
            </div>
            <div className="space-y-1 text-[11.5px] text-[#374151]">
              <p>
                <strong className="text-[#111827]">Roti / Rice:</strong> {adj.rotiRicePortion}
              </p>
              <p>
                <strong className="text-[#111827]">Dal &amp; Protein:</strong>{' '}
                {adj.dalProteinPortion}
              </p>
              <p>
                <strong className="text-[#111827]">Sabzi &amp; Salad:</strong>{' '}
                {adj.sabziSaladPortion}
              </p>
            </div>
            <p className="text-[11px] text-[#065F46] font-medium pt-0.5">{adj.plateTip}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function HealthyAgeingQuickEducationCards() {
  return (
    <section
      aria-label="Healthy Ageing Nutrition Science Cards"
      data-testid="healthy-ageing-quick-cards"
      className="space-y-2.5"
    >
      {HEALTHY_AGEING_QUICK_CARDS.map((card) => (
        <article
          key={card.id}
          className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-bold text-[13.5px] text-[#111827] leading-snug">
              {card.title}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[10px] font-bold whitespace-nowrap shrink-0">
              {card.badge}
            </span>
          </div>
          <p className="text-[12px] text-[#4B5563] leading-relaxed">{card.summary}</p>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {card.examples.map((ex) => (
              <span
                key={ex}
                className="px-2.5 py-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[11px] font-medium text-[#111827]"
              >
                {ex}
              </span>
            ))}
          </div>
        </article>
      ))}
    </section>
  );
}

interface FamilyAgeingEducationDrawerProps {
  initialTab?: 'ageing' | 'family';
  onClose: () => void;
}

export function FamilyAgeingEducationDrawer({
  initialTab = 'ageing',
  onClose,
}: FamilyAgeingEducationDrawerProps) {
  const [tab, setTab] = useState<'ageing' | 'family'>(initialTab);

  return (
    <div
      className="fixed inset-0 z-[68] bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="planner-edu-drawer-title"
      data-testid="planner-education-drawer"
    >
      <div className="w-full max-w-[410px] max-h-[88vh] bg-[#F8F9FA] rounded-[26px] border border-[#E5E7EB] shadow-2xl flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-4 pt-4 pb-3 bg-white border-b border-[#E5E7EB] space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <span className="w-9 h-9 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
              <div>
                <h2
                  id="planner-edu-drawer-title"
                  className="font-display font-bold text-[16px] text-[#111827] leading-tight"
                >
                  Family &amp; Healthy Ageing Guide
                </h2>
                <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                  ICMR-NIN whole-food science for every generation at home
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close nutrition education drawer"
              className="w-8 h-8 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center text-[#111827] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#F8F9FA] border border-[#E5E7EB]">
            <button
              type="button"
              data-testid="edu-drawer-tab-ageing"
              onClick={() => setTab('ageing')}
              className={`h-8 rounded-full text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                tab === 'ageing'
                  ? 'bg-[#111827] text-white'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Healthy Ageing (55+)</span>
            </button>
            <button
              type="button"
              data-testid="edu-drawer-tab-family"
              onClick={() => setTab('family')}
              className={`h-8 rounded-full text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                tab === 'family'
                  ? 'bg-[#111827] text-white'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Smart Family Plate</span>
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'ageing' ? <HealthyAgeingQuickEducationCards /> : <SmartFamilyPlateCard />}
        </div>
      </div>
    </div>
  );
}

interface ClinicalDietitianSupportCardProps {
  cityLabel: string;
  selectedCity?: IndianCityOption;
  highlightStatus: ClinicalDietitianHighlightStatus;
  onDownloadDietHabitPdf: () => void;
  onChangeCity: () => void;
}

export function ClinicalDietitianSupportCard({
  cityLabel,
  selectedCity,
  highlightStatus,
  onDownloadDietHabitPdf,
  onChangeCity,
}: ClinicalDietitianSupportCardProps) {
  const rdSearchUrl = buildRegisteredDietitianSearchUrl(cityLabel);
  const [showDietitianMap, setShowDietitianMap] = useState(false);
  const resolvedCity = selectedCity ?? DEFAULT_CITY_OPTION;

  return (
    <section
      aria-label="Registered Dietitian and Qualified Doctor support"
      data-testid="planner-rd-support-card"
      data-highlighted={highlightStatus.highlighted ? 'true' : 'false'}
      className={`rounded-[22px] bg-white p-4 space-y-3 transition-all ${
        highlightStatus.highlighted
          ? 'border-2 border-[#D97706] shadow-[0_8px_24px_rgba(217,119,6,0.10)]'
          : 'border border-[#E5E7EB]'
      }`}
    >
      {/* Automatic Clinical Highlight Pill when triggered */}
      {highlightStatus.highlighted && (
        <div
          data-testid="planner-rd-highlight-banner"
          className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 flex items-start gap-2"
        >
          <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
          <div className="text-[11.5px] text-[#78350F] leading-snug">
            <span className="font-bold">Recommended for Your Profile: </span>
            <span>{highlightStatus.reasons.join(' · ')}</span>
          </div>
        </div>
      )}

      <div className="flex items-start gap-2.5">
        <span
          className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 border ${
            highlightStatus.highlighted
              ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
              : 'bg-[#F8F9FA] border-[#E5E7EB] text-[#111827]'
          }`}
        >
          <Stethoscope className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display font-bold text-[15px] text-[#111827] leading-snug">
            Need Personalized Medical or Clinical Diet Guidance?
          </h2>
          <p className="text-[12px] text-[#4B5563] mt-1 leading-relaxed">
            <strong>HealthNutri AI provides educational daily nutrition planning</strong> based on
            ICMR-NIN whole-food references. Medical conditions (pregnancy, diabetes, BP, thyroid,
            kidney/heart care), therapeutic diets, severe allergies, or clinical deficiencies
            require a <strong>Registered Dietitian (RD)</strong> or{' '}
            <strong>Qualified Doctor</strong>.
          </p>
        </div>
      </div>

      {/* City Selector Strip for Local RD Lookup */}
      <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2 text-[11.5px]">
        <span className="inline-flex items-center gap-1.5 text-[#374151] font-medium truncate">
          <MapPin className="w-3.5 h-3.5 text-[#059669] shrink-0" />
          <span>
            Search City: <strong className="text-[#111827]">{cityLabel}</strong>
          </span>
        </span>
        <button
          type="button"
          onClick={onChangeCity}
          className="text-[11px] font-bold text-[#059669] hover:underline shrink-0"
        >
          Change City
        </button>
      </div>

      {/* Two Practical Clinical Visit Actions */}
      <div className="grid grid-cols-1 gap-2">
        <button
          type="button"
          data-testid="planner-download-rd-summary-pdf-btn"
          onClick={onDownloadDietHabitPdf}
          className="w-full h-10 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Download className="w-4 h-4 text-[#34D399]" />
          <span>Download My Diet &amp; Habit Summary (PDF)</span>
        </button>

        <a
          href={rdSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="planner-find-rd-link"
          className="w-full h-10 rounded-full bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] text-[#111827] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>Find Registered Dietitian / Doctor Near Me ↗</span>
        </a>

        <button
          type="button"
          data-testid="planner-toggle-rd-map-btn"
          onClick={() => setShowDietitianMap((prev) => !prev)}
          className="w-full h-10 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] hover:bg-[#D1FAE5] text-[#065F46] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <MapPin className="w-4 h-4 text-[#059669]" />
          <span>
            {showDietitianMap
              ? 'Hide Nearby Dietitians Map'
              : `Explore Dietitians on Google Map (${resolvedCity.city})`}
          </span>
        </button>
      </div>

      {showDietitianMap && (
        <div className="pt-1">
          <NutritionLocatorMapCard
            selectedCity={resolvedCity}
            compact
            defaultCategory="dietitian"
            lockedCategory="dietitian"
            onOpenCityPicker={onChangeCity}
          />
        </div>
      )}
    </section>
  );
}
