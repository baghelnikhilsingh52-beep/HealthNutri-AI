import { useState } from 'react';
import {
  AlertTriangle,
  Apple,
  CheckCircle2,
  Clock,
  Coffee,
  Droplets,
  ExternalLink,
  Info,
  Leaf,
  Loader2,
  Moon,
  Search,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Wheat,
} from 'lucide-react';
import { askLiveFoodTiming } from '../../services/foodTimingService';
import type { DietPreference } from '../../types/nutriscan';
import {
  ASK_FOOD_TIMING_PROMPTS,
  DAILY_FOOD_CLOCK_SLOTS,
  FOOD_GROUP_TIMING_GUIDES,
  INDIVIDUAL_DIGESTION_NOTE,
  type FoodClockSlotId,
  type FoodGroupTimingGuide,
  type FoodTimingQaResult,
} from '../../utils/foodTimingEngine';

interface FoodTimingGuidePanelProps {
  userId: string;
  dietPreference?: DietPreference;
  testIdPrefix?: string;
}

function SlotIcon({ id, active }: { id: FoodClockSlotId; active: boolean }) {
  const cls = `w-3.5 h-3.5 shrink-0 ${active ? 'text-[#10B981]' : 'text-[#6B7280]'}`;
  switch (id) {
    case 'early_morning':
      return <Sunrise className={cls} />;
    case 'breakfast':
    case 'mid_morning':
    case 'lunch':
      return <Sun className={cls} />;
    case 'evening_snack':
      return <Sunset className={cls} />;
    case 'dinner':
    case 'late_night_avoid':
      return <Moon className={cls} />;
    default:
      return <Clock className={cls} />;
  }
}

function GroupIcon({ id }: { id: FoodGroupTimingGuide['id'] }) {
  switch (id) {
    case 'fruits':
      return <Apple className="w-4 h-4 text-[#059669]" />;
    case 'vegetables_salads':
      return <Leaf className="w-4 h-4 text-[#15803D]" />;
    case 'dairy':
      return <Droplets className="w-4 h-4 text-[#1D4ED8]" />;
    case 'tea_coffee':
      return <Coffee className="w-4 h-4 text-[#B45309]" />;
    case 'dry_fruits_grains_snacks':
      return <Wheat className="w-4 h-4 text-[#6D28D9]" />;
  }
}

export function FoodTimingGuidePanel({
  userId,
  dietPreference,
  testIdPrefix = 'timing',
}: FoodTimingGuidePanelProps) {
  const [activeSlotId, setActiveSlotId] = useState<FoodClockSlotId>('lunch');
  const [question, setQuestion] = useState('');
  const [loadingQa, setLoadingQa] = useState(false);
  const [qaResult, setQaResult] = useState<FoodTimingQaResult | null>(null);
  const [qaNotice, setQaNotice] = useState<string | null>(null);

  const activeSlot =
    DAILY_FOOD_CLOCK_SLOTS.find((s) => s.id === activeSlotId) ?? DAILY_FOOD_CLOCK_SLOTS[0];

  const handleAsk = async (promptOverride?: string) => {
    const q = (promptOverride ?? question).trim();
    if (q.length < 3) return;
    if (promptOverride) setQuestion(promptOverride);

    setLoadingQa(true);
    setQaNotice(null);
    const { result, error } = await askLiveFoodTiming({
      userId,
      question: q,
      dietPreference,
    });
    setQaResult(result);
    if (error) setQaNotice(error);
    setLoadingQa(false);
  };

  return (
    <div
      data-testid={`${testIdPrefix}-food-clock-panel`}
      className="space-y-4 pb-6"
    >
      {/* 1. LIVE "ASK FOOD TIMING" GOOGLE-GROUNDED SEARCH CARD */}
      <section
        data-testid="ask-food-timing-card"
        className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#10B981] shrink-0" />
              <h2 className="font-display font-bold text-[15px] text-[#111827] leading-tight">
                Ask Food Timing (Kab Khayein &amp; Kab Nahi)
              </h2>
            </div>
            <p className="text-[11.5px] text-[#6B7280]">
              Live Google-grounded circadian &amp; ICMR-NIN timing answers
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAsk();
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Can I eat curd or banana at night?"
              aria-label="Ask a food timing question"
              data-testid="ask-food-timing-input"
              maxLength={180}
              className="w-full h-10 pl-9 pr-3 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827]"
            />
          </div>
          <button
            type="submit"
            disabled={loadingQa || question.trim().length < 3}
            data-testid="ask-food-timing-submit"
            className="h-10 px-4 rounded-full bg-[#111827] hover:bg-[#1F2937] disabled:opacity-50 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            {loadingQa ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Checking</span>
              </>
            ) : (
              <span>Ask</span>
            )}
          </button>
        </form>

        {/* Quick-Tap Prompt Suggestions */}
        <div className="flex flex-wrap gap-1.5">
          {ASK_FOOD_TIMING_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loadingQa}
              onClick={() => void handleAsk(prompt)}
              data-testid={`ask-timing-chip-${prompt.slice(0, 16).replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`}
              className="px-2.5 py-1 rounded-full bg-[#F8F9FA] hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[11px] font-medium text-[#374151] text-left transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        {qaNotice && (
          <div className="rounded-[14px] bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 text-[11.5px] text-[#92400E]">
            {qaNotice}
          </div>
        )}

        {/* Live Q&A Result Box */}
        {qaResult && (
          <div
            data-testid="ask-food-timing-result"
            className="rounded-[18px] bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-bold text-[#111827] leading-snug">
                {qaResult.question}
              </p>
              <span className="text-[10px] font-semibold text-[#059669] shrink-0">
                {qaResult.isAiGenerated
                  ? qaResult.grounded
                    ? 'Google Grounded'
                    : 'Gemini + ICMR-NIN'
                  : 'ICMR-NIN Guide'}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-bold">
                <CheckCircle2 className="w-3 h-3 text-[#10B981] shrink-0" />
                <span>{qaResult.bestTime}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[11px] font-bold">
                <AlertTriangle className="w-3 h-3 text-[#D97706] shrink-0" />
                <span>{qaResult.avoidTime}</span>
              </span>
            </div>

            <p className="text-[12.5px] text-[#1F2937] leading-relaxed">
              {qaResult.directAnswer}
            </p>

            <p className="text-[11.5px] text-[#4B5563] leading-snug">
              <strong className="text-[#111827]">Why:</strong> {qaResult.scienceReason}
            </p>

            {qaResult.indianTips.length > 0 && (
              <ul className="space-y-1 pt-0.5">
                {qaResult.indianTips.map((tip, i) => (
                  <li
                    key={`tip-${i}`}
                    className="text-[11.5px] text-[#374151] flex items-start gap-1.5"
                  >
                    <span className="text-[#10B981] font-bold">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            )}

            {qaResult.sources.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {qaResult.sources.map((src, idx) => (
                  <a
                    key={`qa-src-${idx}`}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E5E7EB] text-[10.5px] font-medium text-[#374151] hover:border-[#111827] max-w-[190px]"
                  >
                    <span className="truncate">{src.title}</span>
                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                  </a>
                ))}
              </div>
            )}

            <p className="text-[10.5px] text-[#6B7280] leading-snug pt-2 border-t border-[#E5E7EB] flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#6B7280] shrink-0 mt-0.5" />
              <span>{qaResult.individualNote}</span>
            </p>
          </div>
        )}
      </section>

      {/* 2. INTERACTIVE 7-SLOT DAILY FOOD CLOCK */}
      <section
        data-testid="daily-food-clock"
        className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-[12px] bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display font-bold text-[15px] text-[#111827] leading-tight">
                Best Time to Eat (Daily Food Clock)
              </h2>
              <p className="text-[11px] text-[#6B7280]">
                Tap any time slot to see what fits &amp; what to avoid
              </p>
            </div>
          </div>
        </div>

        {/* 7 Time Slot Pills */}
        <div
          role="tablist"
          aria-label="Daily food clock time slots"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {DAILY_FOOD_CLOCK_SLOTS.map((slot) => {
            const active = slot.id === activeSlot.id;
            return (
              <button
                key={slot.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`clock-slot-${slot.id}`}
                onClick={() => setActiveSlotId(slot.id)}
                className={`h-9 px-3 rounded-full text-[11.5px] font-semibold border inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                  active
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                }`}
              >
                <SlotIcon id={slot.id} active={active} />
                <span>{slot.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Active Time Slot Detail Card */}
        <div
          data-testid="active-clock-slot-card"
          className="rounded-[18px] bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-[14.5px] text-[#111827]">
                {activeSlot.title}
              </h3>
              <p className="text-[11.5px] text-[#6B7280]">{activeSlot.hindiSubtitle}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white border border-[#E5E7EB] font-mono text-[11px] font-bold text-[#111827] shrink-0">
              {activeSlot.timeWindow}
            </span>
          </div>

          <div className="space-y-2">
            <div className="rounded-[14px] bg-[#ECFDF5] border border-[#A7F3D0] p-3 space-y-1.5">
              <p className="text-[11px] font-bold text-[#065F46] uppercase tracking-wider flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Best Foods for This Slot</span>
              </p>
              <ul className="space-y-1">
                {activeSlot.bestFoods.map((food, idx) => (
                  <li
                    key={`best-${idx}`}
                    className="text-[12px] text-[#064E3B] leading-snug flex items-start gap-1.5"
                  >
                    <span className="font-bold">•</span>
                    <span>{food}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[14px] bg-[#FFFBEB] border border-[#FDE68A] p-3 space-y-1.5">
              <p className="text-[11px] font-bold text-[#92400E] uppercase tracking-wider flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                <span>Avoid / Limit in This Slot</span>
              </p>
              <ul className="space-y-1">
                {activeSlot.avoidFoods.map((food, idx) => (
                  <li
                    key={`avoid-${idx}`}
                    className="text-[12px] text-[#78350F] leading-snug flex items-start gap-1.5"
                  >
                    <span className="font-bold">•</span>
                    <span>{food}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-[11.5px] text-[#4B5563] leading-relaxed">
            <strong className="text-[#111827]">Circadian Science:</strong>{' '}
            {activeSlot.scienceReason}
          </p>
        </div>
      </section>

      {/* 3. 5 DEDICATED FOOD-GROUP TIMING GUIDES */}
      <section
        data-testid="food-group-timing-list"
        className="space-y-3"
        aria-label="Food group timing guides"
      >
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display font-bold text-[15px] text-[#111827]">
            Kab Khayein &amp; Kab Nahi · By Food Group
          </h2>
          <span className="text-[11px] font-semibold text-[#10B981]">ICMR-NIN</span>
        </div>

        {FOOD_GROUP_TIMING_GUIDES.map((group) => (
          <article
            key={group.id}
            data-testid={`food-group-timing-${group.id}`}
            className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-2.5"
          >
            <div className="flex items-start gap-2.5">
              <span className="w-9 h-9 rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center shrink-0">
                <GroupIcon id={group.id} />
              </span>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-[14.5px] text-[#111827] leading-snug">
                  {group.title}{' '}
                  <span className="text-[12px] font-medium text-[#6B7280]">
                    · {group.hindiLabel}
                  </span>
                </h3>
                <p className="text-[11.5px] text-[#6B7280] leading-snug mt-0.5">
                  {group.examples}
                </p>
              </div>
            </div>

            {/* Best (Green) & Avoid (Amber) Grounded Pills */}
            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-bold">
                <CheckCircle2 className="w-3 h-3 text-[#10B981] shrink-0" />
                <span>{group.bestTimePill}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[11px] font-bold">
                <AlertTriangle className="w-3 h-3 text-[#D97706] shrink-0" />
                <span>{group.avoidTimePill}</span>
              </span>
            </div>

            <p className="text-[12.5px] text-[#1F2937] leading-relaxed">{group.guidance}</p>
            <p className="text-[11.5px] text-[#6B7280] leading-snug">
              <strong className="text-[#374151]">Why:</strong> {group.scienceReason}
            </p>
          </article>
        ))}

        <div className="rounded-[18px] bg-white border border-[#E5E7EB] px-3.5 py-2.5 text-[11px] text-[#6B7280] leading-snug flex items-start gap-2">
          <Info className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
          <span>{INDIVIDUAL_DIGESTION_NOTE}</span>
        </div>
      </section>
    </div>
  );
}
