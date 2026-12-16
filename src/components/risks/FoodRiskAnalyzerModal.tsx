import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  analyzeLiveFoodRisks,
  loadLocalFoodRiskProfile,
  loadSyncedFoodRiskProfile,
  saveFoodRiskProfile,
} from '../../services/foodRiskProfileService';
import type { UserAccount } from '../../types/nutriscan';
import {
  ALLERGY_OPTIONS,
  DIETARY_CAUTION_OPTIONS,
  FOOD_RISK_EDUCATIONAL_NOTE,
  MAX_CUSTOM_ALLERGIES,
  MAX_CUSTOM_ALLERGY_LENGTH,
  buildFoodRiskMatrixItems,
  evaluateFoodAgainstUserRisks,
  filterFoodRiskMatrix,
  sanitizeCustomAllergyLabel,
  type DietaryCautionId,
  type FoodRiskAllergyId,
  type LiveFoodRiskAnalysis,
  type UserFoodRiskProfile,
} from '../../utils/foodRiskAnalyzerEngine';

interface FoodRiskAnalyzerModalProps {
  account: UserAccount;
  initialTab?: 'matrix' | 'guards';
  onClose: () => void;
  onAccountUpdated?: (updated: UserAccount) => void;
  onRiskProfileChanged?: (profile: UserFoodRiskProfile) => void;
}

const QUICK_ANALYZE_SAMPLES = [
  'Palak Paneer',
  'Mango Pickle (Aam Achar)',
  'Peanut Chikki',
  'Masala Maggi / Instant Noodles',
];

const MATRIX_FILTER_TABS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All Foods' },
  { id: 'alerts', label: 'My Alerts' },
  { id: 'core', label: 'Core 6' },
  { id: 'Vegetables (Sabzi)', label: 'Sabzi' },
  { id: 'Fruits (Phal)', label: 'Fruits' },
  { id: 'Dry Fruits & Seeds', label: 'Dry Fruits' },
  { id: 'Dairy', label: 'Dairy' },
  { id: 'Packaged & Grocery', label: 'Packaged' },
];

export function FoodRiskAnalyzerModal({
  account,
  initialTab = 'matrix',
  onClose,
  onAccountUpdated,
  onRiskProfileChanged,
}: FoodRiskAnalyzerModalProps) {
  const [activeTab, setActiveTab] = useState<'matrix' | 'guards'>(initialTab);
  const [riskProfile, setRiskProfile] = useState<UserFoodRiskProfile>(() =>
    loadLocalFoodRiskProfile(account),
  );
  const [customInput, setCustomInput] = useState('');
  const [saveNotice, setSaveNotice] = useState<string>('');
  const [savingGuards, setSavingGuards] = useState(false);

  // Live Gemini Food Risk Analyzer state
  const [analyzeQuery, setAnalyzeQuery] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [liveAnalysis, setLiveAnalysis] = useState<LiveFoodRiskAnalysis | null>(null);

  // Matrix search & filter state
  const [matrixSearch, setMatrixSearch] = useState('');
  const [matrixFilter, setMatrixFilter] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState<number>(24);

  const allMatrixItems = useMemo(() => buildFoodRiskMatrixItems(), []);

  useEffect(() => {
    let active = true;
    void loadSyncedFoodRiskProfile(account).then((synced) => {
      if (!active) return;
      setRiskProfile(synced);
      onRiskProfileChanged?.(synced);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const totalActiveGuards =
    riskProfile.allergies.length +
    riskProfile.customAllergies.length +
    riskProfile.dietaryCautions.length;

  const persistProfileChange = async (nextProfile: UserFoodRiskProfile, label: string) => {
    setRiskProfile(nextProfile);
    onRiskProfileChanged?.(nextProfile);
    setSavingGuards(true);
    try {
      const result = await saveFoodRiskProfile(account, nextProfile);
      setRiskProfile(result.savedProfile);
      onRiskProfileChanged?.(result.savedProfile);
      if (result.updatedAccount) {
        onAccountUpdated?.(result.updatedAccount);
      }
      setSaveNotice(
        result.syncedToFirestore
          ? `${label} · Synced to your profile`
          : `${label} · Saved to your profile`,
      );
    } finally {
      setSavingGuards(false);
    }
  };

  const handleToggleAllergy = (id: FoodRiskAllergyId) => {
    const exists = riskProfile.allergies.includes(id);
    const nextAllergies = exists
      ? riskProfile.allergies.filter((item) => item !== id)
      : [...riskProfile.allergies, id];
    const opt = ALLERGY_OPTIONS.find((o) => o.id === id);
    void persistProfileChange(
      { ...riskProfile, allergies: nextAllergies },
      exists ? `Removed ${opt?.shortLabel ?? id}` : `Added ${opt?.shortLabel ?? id} guard`,
    );
  };

  const handleToggleCaution = (id: DietaryCautionId) => {
    const exists = riskProfile.dietaryCautions.includes(id);
    const nextCautions = exists
      ? riskProfile.dietaryCautions.filter((item) => item !== id)
      : [...riskProfile.dietaryCautions, id];
    const opt = DIETARY_CAUTION_OPTIONS.find((o) => o.id === id);
    void persistProfileChange(
      { ...riskProfile, dietaryCautions: nextCautions },
      exists ? `Removed ${opt?.shortLabel ?? id}` : `Enabled ${opt?.shortLabel ?? id}`,
    );
  };

  const handleAddCustomAllergy = () => {
    const clean = sanitizeCustomAllergyLabel(customInput);
    if (!clean || clean.length < 2) return;
    if (riskProfile.customAllergies.length >= MAX_CUSTOM_ALLERGIES) {
      setSaveNotice(`Maximum ${MAX_CUSTOM_ALLERGIES} custom allergies reached.`);
      return;
    }
    const alreadyExists = riskProfile.customAllergies.some(
      (c) => c.toLowerCase() === clean.toLowerCase(),
    );
    if (alreadyExists) {
      setCustomInput('');
      return;
    }
    const nextCustom = [...riskProfile.customAllergies, clean];
    setCustomInput('');
    void persistProfileChange(
      { ...riskProfile, customAllergies: nextCustom },
      `Added custom guard: ${clean}`,
    );
  };

  const handleRemoveCustomAllergy = (label: string) => {
    const nextCustom = riskProfile.customAllergies.filter((c) => c !== label);
    void persistProfileChange(
      { ...riskProfile, customAllergies: nextCustom },
      `Removed ${label}`,
    );
  };

  const handleRunLiveAnalyze = async (overrideQuery?: string) => {
    const query = (overrideQuery ?? analyzeQuery).trim();
    if (!query || analyzing) return;
    if (overrideQuery) setAnalyzeQuery(overrideQuery);
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const result = await analyzeLiveFoodRisks({
        account,
        foodQuery: query,
        riskProfile,
      });
      setLiveAnalysis(result);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : 'Could not analyze food risks right now — please retry.',
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const filteredMatrix = useMemo(
    () => filterFoodRiskMatrix(allMatrixItems, matrixSearch, matrixFilter, riskProfile),
    [allMatrixItems, matrixSearch, matrixFilter, riskProfile],
  );

  const alertedMatrixCount = useMemo(() => {
    if (totalActiveGuards === 0) return 0;
    return allMatrixItems.filter(
      (item) => evaluateFoodAgainstUserRisks(item, riskProfile).length > 0,
    ).length;
  }, [allMatrixItems, riskProfile, totalActiveGuards]);

  const activeGuardSummaryLabels = useMemo(() => {
    const labels: string[] = [];
    for (const id of riskProfile.allergies) {
      const opt = ALLERGY_OPTIONS.find((o) => o.id === id);
      if (opt) labels.push(opt.shortLabel);
    }
    for (const custom of riskProfile.customAllergies) {
      labels.push(custom);
    }
    for (const id of riskProfile.dietaryCautions) {
      const opt = DIETARY_CAUTION_OPTIONS.find((o) => o.id === id);
      if (opt) labels.push(opt.shortLabel);
    }
    return labels;
  }, [riskProfile]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="food-risk-modal-title"
      data-testid="food-risk-analyzer-modal"
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
    >
      <div className="w-full max-w-[460px] h-[94vh] sm:h-[88vh] rounded-t-[26px] sm:rounded-[26px] bg-[#F8F9FA] border border-[#E5E7EB] shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Minimalist White Header */}
        <header className="bg-white border-b border-[#E5E7EB] px-4 pt-4 pb-3 shrink-0 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#059669]">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>ICMR-NIN · Personal Allergy Guard</span>
              </div>
              <h1
                id="food-risk-modal-title"
                className="font-display font-extrabold text-[17.5px] text-[#111827] leading-snug mt-0.5"
              >
                Food Risks &amp; Allergy Guard
              </h1>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Food Risks and Allergy Guard"
              className="w-8 h-8 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] flex items-center justify-center text-[#111827] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Segmented Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#F3F4F6] p-1">
            <button
              type="button"
              data-testid="risk-tab-matrix"
              onClick={() => setActiveTab('matrix')}
              className={`h-8.5 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'matrix'
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-[#059669]" />
              <span>Benefits vs Risks</span>
            </button>
            <button
              type="button"
              data-testid="risk-tab-guards"
              onClick={() => setActiveTab('guards')}
              className={`h-8.5 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'guards'
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#B45309]" />
              <span>
                Allergies &amp; Cautions{totalActiveGuards > 0 ? ` (${totalActiveGuards})` : ''}
              </span>
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
          {activeTab === 'guards' ? (
            <>
              {/* Section 1A: Personal Food Allergies Card */}
              <section
                aria-label="Personal food allergies manager"
                className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-[15px] text-[#111827]">
                      Personal Food Allergies
                    </h2>
                    <p className="text-[12px] text-[#6B7280] mt-0.5">
                      Tap any allergen to flag matching Indian foods across your analyzer.
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full shrink-0 tabular-nums">
                    {riskProfile.allergies.length + riskProfile.customAllergies.length} active
                  </span>
                </div>

                {/* 7 Core Allergy Pills */}
                <div
                  data-testid="allergy-pills-grid"
                  className="flex flex-wrap gap-2"
                >
                  {ALLERGY_OPTIONS.map((opt) => {
                    const selected = riskProfile.allergies.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={selected}
                        data-testid={`allergy-pill-${opt.id}`}
                        onClick={() => handleToggleAllergy(opt.id)}
                        className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-all inline-flex items-center gap-1.5 text-left ${
                          selected
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-white text-[#111827] border-[#E5E7EB] hover:border-[#111827]'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5 text-[#34D399] shrink-0" />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Allergy Input */}
                <div className="pt-2 border-t border-[#F3F4F6] space-y-2">
                  <label
                    htmlFor="custom-allergy-input"
                    className="block text-[11.5px] font-bold text-[#374151]"
                  >
                    Add Custom Allergy or Sensitivity
                  </label>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAddCustomAllergy();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      id="custom-allergy-input"
                      data-testid="custom-allergy-input"
                      type="text"
                      maxLength={MAX_CUSTOM_ALLERGY_LENGTH}
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="e.g. Brinjal, Mustard, Kiwi, Mushroom"
                      className="flex-1 h-9.5 px-3.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827]"
                    />
                    <button
                      type="submit"
                      data-testid="add-custom-allergy-btn"
                      disabled={!customInput.trim()}
                      className="h-9.5 px-3.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-bold inline-flex items-center gap-1 shrink-0 disabled:opacity-40 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </form>

                  {riskProfile.customAllergies.length > 0 && (
                    <div
                      data-testid="custom-allergies-list"
                      className="flex flex-wrap gap-1.5 pt-1"
                    >
                      {riskProfile.customAllergies.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-[11.5px] font-semibold"
                        >
                          <span>{item}</span>
                          <button
                            type="button"
                            aria-label={`Remove custom allergy ${item}`}
                            onClick={() => handleRemoveCustomAllergy(item)}
                            className="hover:text-[#7F1D1D] p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Section 1B: Dietary Cautions Card */}
              <section
                aria-label="Dietary cautions manager"
                className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-[15px] text-[#111827]">
                      Dietary Cautions &amp; Watchlists
                    </h2>
                    <p className="text-[12px] text-[#6B7280] mt-0.5">
                      Highlight foods high in sodium, added sugar, saturated fat, oxalates, or root veggies.
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 rounded-full shrink-0 tabular-nums">
                    {riskProfile.dietaryCautions.length} active
                  </span>
                </div>

                <div
                  data-testid="caution-pills-grid"
                  className="flex flex-wrap gap-2"
                >
                  {DIETARY_CAUTION_OPTIONS.map((opt) => {
                    const selected = riskProfile.dietaryCautions.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={selected}
                        data-testid={`caution-pill-${opt.id}`}
                        onClick={() => handleToggleCaution(opt.id)}
                        className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-all inline-flex items-center gap-1.5 text-left ${
                          selected
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-white text-[#111827] border-[#E5E7EB] hover:border-[#111827]'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Sync Confirmation + Jump to Matrix */}
              <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p
                    data-testid="guards-save-status"
                    className="text-[12px] font-semibold text-[#111827] truncate"
                  >
                    {savingGuards
                      ? 'Saving guards to your profile...'
                      : saveNotice ||
                        (totalActiveGuards > 0
                          ? `${totalActiveGuards} personal guard${totalActiveGuards > 1 ? 's' : ''} active across ${alertedMatrixCount} foods`
                          : 'No active allergies or cautions selected yet')}
                  </p>
                  <p className="text-[11px] text-[#6B7280] mt-0.5">
                    Saved securely to your account &amp; applied in Live Food Risk Analysis.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('matrix')}
                  className="h-9 px-3.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-bold shrink-0 transition-colors"
                >
                  View Matrix
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Compact Active Guards Strip on Matrix View */}
              <div
                data-testid="active-guards-summary-bar"
                className="rounded-[22px] bg-white border border-[#E5E7EB] px-3.5 py-3 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Active Allergy &amp; Caution Guard
                  </p>
                  {activeGuardSummaryLabels.length > 0 ? (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {activeGuardSummaryLabels.slice(0, 5).map((label) => (
                        <span
                          key={label}
                          className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[11px] font-semibold text-[#111827]"
                        >
                          {label}
                        </span>
                      ))}
                      {activeGuardSummaryLabels.length > 5 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[11px] font-semibold text-[#6B7280]">
                          +{activeGuardSummaryLabels.length - 5} more
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-[12px] text-[#6B7280] mt-0.5">
                      No allergies or dietary watches set — tap Manage to personalize alerts.
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  data-testid="manage-guards-btn"
                  onClick={() => setActiveTab('guards')}
                  className="h-8 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11.5px] font-bold shrink-0 transition-colors"
                >
                  Manage
                </button>
              </div>

              {/* Section 2: Live "Analyze Any Food's Risks & Limits" Card */}
              <section
                aria-label="Live AI Food Risk Analyzer"
                className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-[14.5px] text-[#111827] leading-tight">
                      Analyze Any Food&apos;s Risks &amp; Limits
                    </h2>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Evaluates any Indian dish, vegetable, fruit, or packaged food against your guards
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleRunLiveAnalyze();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    data-testid="live-risk-query-input"
                    value={analyzeQuery}
                    onChange={(e) => setAnalyzeQuery(e.target.value)}
                    placeholder="e.g. Palak Paneer, Mango Achar, Peanut Chikki..."
                    maxLength={120}
                    className="flex-1 h-10 px-3.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827]"
                  />
                  <button
                    type="submit"
                    data-testid="live-risk-analyze-btn"
                    disabled={analyzing || analyzeQuery.trim().length < 2}
                    className="h-10 px-4 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[12px] font-bold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-40 transition-colors"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Checking</span>
                      </>
                    ) : (
                      <span>Analyze</span>
                    )}
                  </button>
                </form>

                {/* Quick Sample Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  {QUICK_ANALYZE_SAMPLES.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      disabled={analyzing}
                      onClick={() => void handleRunLiveAnalyze(sample)}
                      className="h-7 px-2.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:border-[#111827] text-[11px] font-semibold text-[#374151] whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
                    >
                      {sample}
                    </button>
                  ))}
                </div>

                {/* Inline Error Alert with Retry */}
                {analyzeError && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-3 flex items-center justify-between gap-2"
                  >
                    <p className="text-[12px] text-[#991B1B] font-medium">{analyzeError}</p>
                    <button
                      type="button"
                      onClick={() => void handleRunLiveAnalyze()}
                      className="h-7 px-2.5 rounded-full bg-[#111827] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Retry</span>
                    </button>
                  </div>
                )}

                {/* Live Analysis Result Card */}
                {liveAnalysis && (
                  <div
                    data-testid="live-risk-analysis-result"
                    className="rounded-[18px] bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display font-extrabold text-[15px] text-[#111827]">
                          {liveAnalysis.foodName}
                        </h3>
                        {(liveAnalysis.regionalName || liveAnalysis.category) && (
                          <p className="text-[11.5px] text-[#6B7280]">
                            {[liveAnalysis.regionalName, liveAnalysis.category]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#E5E7EB] text-[10.5px] font-bold text-[#059669] shrink-0">
                        Live AI · ICMR-NIN
                      </span>
                    </div>

                    {/* Matched Personal Alerts Banner */}
                    {liveAnalysis.matchedPersonalAlerts.length > 0 ? (
                      <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-2.5 space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#991B1B] flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Matched Your Saved Guards</span>
                        </p>
                        {liveAnalysis.matchedPersonalAlerts.map((alert, idx) => (
                          <p key={idx} className="text-[12px] text-[#7F1D1D] leading-snug">
                            <strong className="font-bold">{alert.label}:</strong> {alert.reason}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2 text-[11.5px] font-semibold text-[#065F46] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>No direct conflict detected with your saved allergies/cautions.</span>
                      </div>
                    )}

                    {/* Side-by-Side Benefits vs Considerations */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="rounded-2xl bg-white border border-[#E5E7EB] p-3 space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#059669] flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Nutritional Benefits</span>
                        </p>
                        <ul className="space-y-1">
                          {liveAnalysis.nutritionalBenefits.map((b, i) => (
                            <li key={i} className="text-[12px] text-[#374151] leading-snug flex gap-1.5">
                              <span className="text-[#10B981] font-bold">•</span>
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-2xl bg-white border border-[#E5E7EB] p-3 space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#B45309] flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Considerations / Limits</span>
                        </p>
                        <ul className="space-y-1">
                          {liveAnalysis.healthConsiderations.map((c, i) => (
                            <li key={i} className="text-[12px] text-[#374151] leading-snug flex gap-1.5">
                              <span className="text-[#D97706] font-bold">•</span>
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Portion Tip & Safer Alternatives */}
                    <div className="rounded-2xl bg-white border border-[#E5E7EB] p-3 space-y-2">
                      <p className="text-[12px] text-[#374151] leading-snug">
                        <strong className="font-bold text-[#111827]">Portion &amp; Prep Tip:</strong>{' '}
                        {liveAnalysis.portionAndPrepTip}
                      </p>
                      {liveAnalysis.saferAlternatives.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold text-[#6B7280]">Smarter Swaps:</span>
                          {liveAnalysis.saferAlternatives.map((alt) => (
                            <span
                              key={alt}
                              className="px-2.5 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[11px] font-semibold text-[#111827]"
                            >
                              {alt}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Google Search Sources */}
                    {liveAnalysis.sources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {liveAnalysis.sources.slice(0, 3).map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#E5E7EB] text-[10.5px] font-semibold text-[#4B5563] hover:text-[#111827]"
                          >
                            <span className="truncate max-w-[140px]">{src.title}</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Section 3: Side-by-Side "Benefits vs Considerations" Analyzer Matrix */}
              <section
                aria-label="Benefits vs Considerations Food Matrix"
                className="space-y-3"
              >
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div>
                    <h2 className="font-display font-bold text-[15px] text-[#111827]">
                      Benefits vs Considerations Matrix
                    </h2>
                    <p className="text-[11.5px] text-[#6B7280]">
                      6 everyday staples + {allMatrixItems.length - 6} Indian foods from Module 2
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#6B7280] tabular-nums">
                    {filteredMatrix.length} items
                  </span>
                </div>

                {/* Search Input + Filter Pills */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      data-testid="matrix-search-input"
                      value={matrixSearch}
                      onChange={(e) => {
                        setMatrixSearch(e.target.value);
                        setVisibleCount(24);
                      }}
                      placeholder="Search Aloo, Beetroot, Almonds, Milk, Achar, Ghee, Palak..."
                      className="w-full h-10 pl-9.5 pr-4 rounded-full bg-white border border-[#E5E7EB] text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827]"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                    {MATRIX_FILTER_TABS.map((tab) => {
                      const active = matrixFilter === tab.id;
                      const label =
                        tab.id === 'alerts' && alertedMatrixCount > 0
                          ? `${tab.label} (${alertedMatrixCount})`
                          : tab.label;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          data-testid={`matrix-filter-${tab.id}`}
                          onClick={() => {
                            setMatrixFilter(tab.id);
                            setVisibleCount(24);
                          }}
                          className={`h-7.5 px-3 rounded-full text-[11.5px] font-semibold border whitespace-nowrap shrink-0 transition-all ${
                            active
                              ? 'bg-[#111827] text-white border-[#111827]'
                              : 'bg-white text-[#374151] border-[#E5E7EB] hover:border-[#111827]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Matrix Food Cards */}
                {filteredMatrix.length === 0 ? (
                  <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-5 text-center space-y-2">
                    <p className="text-[13px] font-bold text-[#111827]">
                      {matrixFilter === 'alerts' && totalActiveGuards === 0
                        ? 'No allergies or cautions enabled yet'
                        : 'No matching foods in pre-loaded list'}
                    </p>
                    <p className="text-[12px] text-[#6B7280]">
                      {matrixFilter === 'alerts' && totalActiveGuards === 0
                        ? 'Turn on allergies or dietary watches in Allergies & Cautions to filter alerts here.'
                        : 'Use "Analyze Any Food\'s Risks & Limits" above to check any dish or packaged product live.'}
                    </p>
                    {matrixSearch.trim().length >= 2 && (
                      <button
                        type="button"
                        onClick={() => void handleRunLiveAnalyze(matrixSearch.trim())}
                        className="h-9 px-4 rounded-full bg-[#111827] text-white text-[12px] font-bold"
                      >
                        Analyze &ldquo;{matrixSearch.trim()}&rdquo; Live
                      </button>
                    )}
                  </div>
                ) : (
                  <div data-testid="benefits-considerations-matrix" className="space-y-3">
                    {filteredMatrix.slice(0, visibleCount).map(({ item, alerts }) => (
                      <article
                        key={item.id}
                        data-testid={`risk-card-${item.id}`}
                        className="rounded-[22px] bg-white border border-[#E5E7EB] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="font-display font-bold text-[14.5px] text-[#111827] leading-tight">
                                {item.foodName}
                              </h3>
                              {item.isCoreExample && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10px] font-bold text-[#4B5563]">
                                  Core Guide
                                </span>
                              )}
                            </div>
                            <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                              {item.regionalName} · {item.category}
                            </p>
                          </div>
                        </div>

                        {/* Matched Personal Alert Chips */}
                        {alerts.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {alerts.map((alert, idx) => (
                              <span
                                key={`${item.id}_alert_${idx}`}
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                  alert.type === 'caution'
                                    ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                                }`}
                              >
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>{alert.label}</span>
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Side-by-Side Benefits vs Considerations */}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] p-2.5 space-y-1">
                            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#059669] flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>Benefits</span>
                            </p>
                            <ul className="space-y-1">
                              {item.benefits.map((b, i) => (
                                <li
                                  key={i}
                                  className="text-[11.5px] text-[#1F2937] leading-snug"
                                >
                                  • {b}
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] p-2.5 space-y-1">
                            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#B45309] flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>Considerations</span>
                            </p>
                            <ul className="space-y-1">
                              {item.considerations.map((c, i) => (
                                <li
                                  key={i}
                                  className="text-[11.5px] text-[#374151] leading-snug"
                                >
                                  • {c}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <p className="text-[11px] text-[#6B7280] leading-snug">
                          {item.portionTip}
                        </p>
                      </article>
                    ))}

                    {filteredMatrix.length > visibleCount && (
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => prev + 24)}
                        className="w-full h-10 rounded-full bg-white border border-[#E5E7EB] hover:border-[#111827] text-[12.5px] font-bold text-[#111827] transition-colors"
                      >
                        Show More Foods ({filteredMatrix.length - visibleCount} remaining)
                      </button>
                    )}
                  </div>
                )}
              </section>
            </>
          )}

          {/* Mandatory Calm Educational Safety Note */}
          <footer
            data-testid="food-risk-educational-note"
            className="rounded-[20px] bg-white border border-[#E5E7EB] p-3.5 flex items-start gap-2.5"
          >
            <Info className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
            <p className="text-[11.5px] text-[#4B5563] leading-relaxed">
              {FOOD_RISK_EDUCATIONAL_NOTE}
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
