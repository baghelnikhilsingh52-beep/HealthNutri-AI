import { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Download,
  Sparkles,
  X,
} from 'lucide-react';
import { getAllDailyIntakesForUser } from '../../services/userRegistry';
import type { UserAccount, WeeklyMealPlanState } from '../../types/nutriscan';
import {
  buildPdfReportDataset,
  downloadFoodReportPdf,
  type PdfReportRange,
} from '../../utils/pdfReportGenerator';
import { BrandLogo, loadBrandLogoDataUrl } from '../BrandLogo';

interface PdfReportModalProps {
  account: UserAccount;
  weeklyPlan: WeeklyMealPlanState;
  defaultIncludeWeeklyPlan?: boolean;
  onClose: () => void;
}

const RANGE_OPTIONS: Array<{ id: PdfReportRange; label: string; sub: string }> = [
  { id: 'today', label: 'Today', sub: 'Current day log' },
  { id: '7d', label: 'Last 7 Days', sub: 'Weekly trend' },
  { id: '30d', label: 'Last 30 Days', sub: 'Monthly report' },
];

export function PdfReportModal({
  account,
  weeklyPlan,
  defaultIncludeWeeklyPlan = true,
  onClose,
}: PdfReportModalProps) {
  const [range, setRange] = useState<PdfReportRange>('7d');
  const [includeWeeklyPlan, setIncludeWeeklyPlan] = useState(defaultIncludeWeeklyPlan);
  const [downloadedFile, setDownloadedFile] = useState<string | null>(null);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadBrandLogoDataUrl().then((url) => {
      if (active && url) setLogoDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, []);

  const allIntakes = useMemo(() => getAllDailyIntakesForUser(account.id), [account.id]);

  const previewDataset = useMemo(
    () =>
      buildPdfReportDataset(account, allIntakes, weeklyPlan, {
        range,
        includeWeeklyPlan,
      }),
    [account, allIntakes, weeklyPlan, range, includeWeeklyPlan],
  );

  const handleDownloadPdf = async () => {
    const resolvedLogo = logoDataUrl ?? (await loadBrandLogoDataUrl());
    const result = downloadFoodReportPdf(account, allIntakes, weeklyPlan, {
      range,
      includeWeeklyPlan,
      logoDataUrl: resolvedLogo,
    });
    setDownloadedFile(result.fileName);
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-report-modal-title"
    >
      <div className="w-full max-w-[400px] bg-white rounded-[28px] p-5 shadow-2xl border border-black/[0.06] space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo variant="compact" size="md" showWordmark={false} />
            <div className="min-w-0">
              <h2
                id="pdf-report-modal-title"
                className="font-display font-bold text-[18px] text-[#111111] leading-tight"
              >
                Khane Ki Report (PDF)
              </h2>
              <p className="text-[12px] text-[#71717A]">
                HealthNutri AI · Food Log &amp; Weekly Plan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PDF report modal"
            className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111111] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Date Range Selector */}
        <div className="space-y-2">
          <p className="text-[12.5px] font-bold text-[#111111]">Select Report Date Range</p>
          <div role="radiogroup" aria-label="PDF report date range" className="grid grid-cols-3 gap-2">
            {RANGE_OPTIONS.map((opt) => {
              const active = range === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setRange(opt.id);
                    setDownloadedFile(null);
                  }}
                  className={`rounded-[16px] py-2.5 px-2 text-center border transition-all ${
                    active
                      ? 'bg-[#18181B] text-white border-[#18181B] shadow-xs'
                      : 'bg-[#F8F9FA] text-[#111111] border-black/[0.08] hover:border-[#18181B]/40'
                  }`}
                >
                  <span className="block font-display font-bold text-[12.5px] leading-tight">
                    {opt.label}
                  </span>
                  <span
                    className={`block text-[10px] mt-0.5 ${
                      active ? 'text-[#34D399]' : 'text-[#71717A]'
                    }`}
                  >
                    {opt.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Include 7-Day Meal Planner Checkbox */}
        <label className="flex items-start justify-between gap-3 rounded-[18px] bg-[#F8F9FA] border border-black/[0.08] p-3.5 cursor-pointer">
          <div className="flex items-start gap-2.5 min-w-0">
            <CalendarCheck className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="block text-[13px] font-bold text-[#111111]">
                Include Upcoming 7-Day Meal Planner Schedule
              </span>
              <span className="block text-[11.5px] text-[#71717A]">
                Adds Sun–Sat dates, clock times, dishes &amp; calorie targets
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={includeWeeklyPlan}
            onChange={(e) => {
              setIncludeWeeklyPlan(e.target.checked);
              setDownloadedFile(null);
            }}
            className="w-4 h-4 mt-0.5 accent-[#059669] shrink-0"
          />
        </label>

        {/* Live Report Preview Summary */}
        <div className="rounded-[18px] bg-[#FAF9F5] border border-[#D4AF37]/30 p-3.5 space-y-2 text-[12px]">
          <div className="flex items-center justify-between">
            <span className="text-[#52525B] inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
              <span>File Name</span>
            </span>
            <span className="font-mono font-bold text-[#111111] text-[11px]">
              {previewDataset.fileName}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#52525B]">Logged Meals Included</span>
            <span className="font-mono font-bold text-[#111111] tabular-nums">
              {previewDataset.totalMealsLogged} meals ({previewDataset.averages.calories} avg kcal)
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#52525B]">7-Day Planner Schedule</span>
            <span className="font-semibold text-[#059669]">
              {includeWeeklyPlan ? `${previewDataset.plannerRows.length} timed slots` : 'Excluded'}
            </span>
          </div>
        </div>

        {downloadedFile && (
          <div
            data-testid="pdf-download-success"
            className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#065F46] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>Downloaded {downloadedFile}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleDownloadPdf}
          className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px] shadow-[0_10px_24px_rgba(24,24,27,0.2)] hover:bg-[#27272A] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4 text-[#34D399]" />
          <span>Download Food Report (PDF)</span>
        </button>
      </div>
    </div>
  );
}
