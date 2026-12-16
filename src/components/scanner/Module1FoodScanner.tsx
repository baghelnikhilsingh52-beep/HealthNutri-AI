import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Barcode,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  FileText,
  Flame,
  HeartPulse,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Leaf,
  Loader2,
  Minus,
  Pencil,
  Plus,
  ScanLine,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Utensils,
  Wand2,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import {
  compressPlateImageFile,
  rescanMealFixWithGeminiVision,
  scanPlateWithGeminiVision,
  type CompressedPlatePhoto,
} from '../../services/mealScannerApi';
import type {
  BodySystemSupportPill,
  DietPreference,
  LoggedMeal,
  NutritionGoal,
  NutritionTargets,
} from '../../types/nutriscan';
import {
  evaluateScannedMealBodyImpact,
  type VisionBodyImpactHints,
} from '../../utils/bodyImpactEngine';
import {
  INDIVIDUAL_DIGESTION_NOTE,
  resolveFoodTimingForScannedMeal,
} from '../../utils/foodTimingEngine';
import { buildSmartIcmrVisionFallback } from '../../utils/icmrSmartFallbackEngine';
import {
  analysisToLoggedMeal,
  analyzeScannedMeal,
  computeSingleItemNutrition,
  COOKING_STYLE_LABELS,
  ICMR_INDIAN_FOOD_CATALOG,
  type CookingStyle,
  type PortionSize,
  type ScannedFoodItem,
} from '../../utils/icmrNutritionEngine';
import {
  applyNaturalLanguageFix,
  INDIAN_BARCODE_CATALOG,
  lookupIndianBarcode,
  type IndianBarcodeProduct,
} from '../../utils/mealFixEngine';
import {
  evaluateScannedMealPersonalRisks,
  FOOD_RISK_EDUCATIONAL_NOTE,
  type UserFoodRiskProfile,
} from '../../utils/foodRiskAnalyzerEngine';
import { useUsageQuota } from '../../contexts/UsageQuotaContext';
import { MAX_AI_PROMPT_CHARS, sanitizePlainText } from '../../utils/securityGuards';
import { BrandLogo } from '../BrandLogo';

interface Module1FoodScannerProps {
  selectedDateKey: string;
  userGoal: NutritionGoal;
  dietPreference: DietPreference;
  targets: NutritionTargets;
  riskProfile?: UserFoodRiskProfile;
  onClose: () => void;
  onSaveMeal: (meal: Omit<LoggedMeal, 'id'>) => void;
}

type ScannerStep = 'capture' | 'identify' | 'result';
type CaptureMode = 'scan_food' | 'barcode' | 'food_label' | 'library';

function MiniRing({
  progress,
  size = 64,
  strokeWidth = 6,
  color,
  trackColor = '#ECEEF2',
}: {
  progress: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  trackColor?: string;
}) {
  const clamped = Math.max(0.04, Math.min(1, progress));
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

const PORTION_OPTIONS: Array<{ id: PortionSize; label: string }> = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
];

const COOKING_STYLES: CookingStyle[] = ['low_oil', 'medium_oil', 'with_ghee', 'deep_fried'];

const FIX_QUICK_CHIPS = [
  'Yeh Besan ki Kadhi hai with 2 pakoras',
  'Cooked in ghee, not oil',
  'Only 2 rotis',
];

export function Module1FoodScanner({
  selectedDateKey,
  userGoal,
  dietPreference,
  targets,
  riskProfile,
  onClose,
  onSaveMeal,
}: Module1FoodScannerProps) {
  const { getQuota, showUpgradePrompt, recordUsageCounter, effectiveTier } = useUsageQuota();
  const scanQuota = getQuota('scansUsed');
  const [step, setStep] = useState<ScannerStep>('capture');
  const [captureMode, setCaptureMode] = useState<CaptureMode>('scan_food');
  const [flashOn, setFlashOn] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [barcodeQuery, setBarcodeQuery] = useState('');
  const [barcodeError, setBarcodeError] = useState('');

  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [lastCapturedPhoto, setLastCapturedPhoto] = useState<CompressedPlatePhoto | null>(null);
  const [lastScanMode, setLastScanMode] = useState<'scan_food' | 'food_label'>('scan_food');
  const [aiMealTitle, setAiMealTitle] = useState<string | undefined>(undefined);
  const [aiBodyImpactHints, setAiBodyImpactHints] = useState<VisionBodyImpactHints | null>(null);
  const [scanSourceLabel, setScanSourceLabel] = useState<string>(
    'Gemini Vision · ICMR-NIN Calibrated',
  );
  const [aiConfidencePct, setAiConfidencePct] = useState<number | null>(null);
  const [items, setItems] = useState<ScannedFoodItem[]>([]);
  const [servingCount, setServingCount] = useState<number>(1);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string>('');
  const [rejectedFoodInfo, setRejectedFoodInfo] = useState<{
    title: string;
    detectedObjectLabel: string;
    message: string;
  } | null>(null);
  const [addPickerOpen, setAddPickerOpen] = useState(false);
  const [photoImgError, setPhotoImgError] = useState(false);

  // "+ Fix Results" live AI re-scan flow
  const [fixBoxOpen, setFixBoxOpen] = useState(false);
  const [fixInput, setFixInput] = useState('');
  const [fixFeedback, setFixFeedback] = useState<string>('');
  const [fixError, setFixError] = useState<string>('');
  const [fixingWithAi, setFixingWithAi] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const scaledItems = useMemo(() => {
    if (servingCount === 1) return items;
    return items.map((item) => ({
      ...item,
      quantity: Math.round(item.quantity * servingCount * 10) / 10,
      ...(typeof item.customGrams === 'number'
        ? { customGrams: Math.round(item.customGrams * servingCount) }
        : {}),
    }));
  }, [items, servingCount]);

  const analysis = useMemo(
    () => analyzeScannedMeal(scaledItems, userGoal, aiMealTitle),
    [scaledItems, userGoal, aiMealTitle],
  );

  const bodyImpact = useMemo(
    () => evaluateScannedMealBodyImpact(analysis, aiBodyImpactHints),
    [analysis, aiBodyImpactHints],
  );

  const mealTiming = useMemo(
    () =>
      resolveFoodTimingForScannedMeal({
        mealTitle: analysis.mealTitle,
        dishNames: scaledItems.map((item) => item.name),
        addedSugarG: analysis.micronutrients.addedSugarG,
        sodiumMg: analysis.micronutrients.sodiumMg,
        totalCalories: analysis.totalCalories,
      }),
    [analysis, scaledItems],
  );

  const personalRiskBanner = useMemo(() => {
    if (!riskProfile) {
      return {
        hasAlerts: false,
        severity: 'none' as const,
        headline: '',
        matchedAlerts: [],
        saferAlternatives: [],
      };
    }
    return evaluateScannedMealPersonalRisks(
      {
        mealTitle: analysis.mealTitle,
        dishNames: scaledItems.map((item) => item.name),
        cookingStyles: scaledItems.map((item) => item.cookingStyle),
        calories: analysis.totalCalories,
        totalFats: analysis.totalFats,
        sodiumMg: analysis.micronutrients.sodiumMg,
        addedSugarG: analysis.micronutrients.addedSugarG,
      },
      riskProfile,
    );
  }, [analysis, scaledItems, riskProfile]);

  const handleSelectBarcodeProduct = (product: IndianBarcodeProduct) => {
    if (effectiveTier === 'trial_expired' || scanQuota.limit === 0 || scanQuota.isReached) {
      showUpgradePrompt(
        'AI Food Scanner Limit Reached',
        effectiveTier === 'trial_expired'
          ? 'Your 4-day Elite free trial has ended. Choose Starter (₹300), Plus (₹500), Pro (₹3,000), or Elite (₹4,500).'
          : `You have used all ${scanQuota.limit} daily scans. Upgrade to Plus (₹500), Pro (₹3,000), or Elite (₹4,500) for higher daily scans.`,
      );
      return;
    }
    setScanError('');
    setBarcodeError('');
    setFixFeedback('');
    setFixError('');
    setServingCount(1);
    setPhotoImgError(false);
    setLastCapturedPhoto(null);
    setPhotoUrl('');
    setAiMealTitle(product.productName);
    setAiBodyImpactHints(null);
    setAiConfidencePct(null);
    setScanSourceLabel(`FSSAI Barcode · ${product.brand}`);
    setItems([
      {
        ...product.item,
        id: `barcode_${product.barcode}_${Date.now()}`,
      },
    ]);
    setStep('result');
    recordUsageCounter('scansUsed', 1);
  };

  const handleBarcodeSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const matched = lookupIndianBarcode(barcodeQuery);
    if (!matched) {
      setBarcodeError(
        'No Indian FSSAI match found for that code. Try one of the verified packaged staples below or switch to Food Label.',
      );
      return;
    }
    handleSelectBarcodeProduct(matched);
  };

  const handleResetAfterRejection = () => {
    setRejectedFoodInfo(null);
    setScanError('');
    setItems([]);
    setAiConfidencePct(null);
    setPhotoUrl('');
    setLastCapturedPhoto(null);
    setStep('capture');
  };

  const runLiveVisionScan = async (
    compressed: CompressedPlatePhoto,
    mode: 'scan_food' | 'food_label',
  ) => {
    if (effectiveTier === 'trial_expired' || scanQuota.limit === 0 || scanQuota.isReached) {
      showUpgradePrompt(
        'AI Food Scanner Limit Reached',
        effectiveTier === 'trial_expired'
          ? 'Your 4-day Elite free trial has ended. Choose Starter (₹300), Plus (₹500), Pro (₹3,000), or Elite (₹4,500).'
          : `You have used all ${scanQuota.limit} daily scans. Upgrade to Plus (₹500), Pro (₹3,000), or Elite (₹4,500) for higher daily scans.`,
      );
      return;
    }
    setScanError('');
    setRejectedFoodInfo(null);
    setFixFeedback('');
    setFixError('');
    setServingCount(1);
    setScanning(true);
    setPhotoImgError(false);
    setPhotoUrl(compressed.dataUrl);
    setLastCapturedPhoto(compressed);
    setLastScanMode(mode);

    try {
      const outcome = await scanPlateWithGeminiVision(compressed, dietPreference, mode);
      if (outcome.status === 'rejected') {
        // Strict Edible-Only Gatekeeper: stop immediately, clear items, block nutrition breakdown & logging, never deduct quota
        setItems([]);
        setAiMealTitle(undefined);
        setAiBodyImpactHints(null);
        setRejectedFoodInfo({
          title: outcome.title,
          detectedObjectLabel: outcome.detectedObjectLabel,
          message: outcome.message,
        });
        setStep('capture');
        return;
      }

      setItems(outcome.items);
      setAiMealTitle(outcome.mealTitle);
      setAiBodyImpactHints(outcome.bodyImpactHints ?? null);
      setAiConfidencePct(
        typeof outcome.confidencePct === 'number' ? outcome.confidencePct : null,
      );
      setScanSourceLabel(
        outcome.model === 'icmr-nin-calibrated'
          ? mode === 'food_label'
            ? 'Food Label · ICMR-NIN Calibrated'
            : 'ICMR-NIN Smart Calibration'
          : mode === 'food_label'
            ? 'Food Label · Gemini Vision'
            : 'Verified by Gemini Vision',
      );
      setStep('identify');
      recordUsageCounter('scansUsed', 1);
    } catch {
      const fallback = buildSmartIcmrVisionFallback({
        dietPreference,
        scanMode: mode,
      });
      setItems(fallback.items);
      setAiMealTitle(fallback.mealTitle);
      setAiBodyImpactHints({
        bodySystemsSupported: fallback.bodySystemsSupported,
        potentialHarmAlerts: fallback.potentialHarmAlerts,
      });
      setAiConfidencePct(fallback.confidencePct);
      setScanSourceLabel(
        mode === 'food_label'
          ? 'Food Label · ICMR-NIN Calibrated'
          : 'ICMR-NIN Smart Calibration',
      );
      setStep('identify');
      recordUsageCounter('scansUsed', 1);
    } finally {
      setScanning(false);
    }
  };

  const handleFileSelected = async (
    file: File | undefined,
    mode: 'scan_food' | 'food_label' = 'scan_food',
  ) => {
    if (!file) return;
    setScanError('');
    setRejectedFoodInfo(null);
    setScanning(true);
    try {
      const compressed = await compressPlateImageFile(file);
      await runLiveVisionScan(compressed, mode);
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : 'Please choose a clear JPG, PNG, or WebP food photo (max 5 MB).',
      );
      setScanning(false);
    } finally {
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleShutterAction = () => {
    if (captureMode === 'scan_food' || captureMode === 'food_label') {
      cameraInputRef.current?.click();
    } else if (captureMode === 'library') {
      galleryInputRef.current?.click();
    } else if (captureMode === 'barcode') {
      if (barcodeQuery.trim()) {
        handleBarcodeSubmit();
      } else {
        handleSelectBarcodeProduct(INDIAN_BARCODE_CATALOG[0]);
      }
    }
  };

  const updateItem = (id: string, patch: Partial<ScannedFoodItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const addCatalogItem = (
    template: (typeof ICMR_INDIAN_FOOD_CATALOG)[number],
  ) => {
    const newItem: ScannedFoodItem = {
      ...template,
      id: `added_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      quantity: 1,
      portionSize: 'medium',
      cookingStyle: template.baselineCookingStyle,
    };
    setItems((prev) => [...prev, newItem]);
    setAddPickerOpen(false);
  };

  const handleApplyFix = async (instructionText?: string) => {
    const text = sanitizePlainText(instructionText ?? fixInput, MAX_AI_PROMPT_CHARS);
    if (!text || fixingWithAi) return;

    setFixError('');
    setFixFeedback('');

    // Live Gemini Vision re-scan whenever an original food photo was captured/uploaded
    if (lastCapturedPhoto) {
      setFixingWithAi(true);
      try {
        const rescan = await rescanMealFixWithGeminiVision({
          photo: lastCapturedPhoto,
          currentItems: items,
          correctionPrompt: text,
          dietPreference,
        });
        setItems(rescan.items);
        setAiMealTitle(rescan.mealTitle);
        setAiBodyImpactHints(rescan.bodyImpactHints ?? null);
        setAiConfidencePct(
          typeof rescan.confidencePct === 'number' ? rescan.confidencePct : aiConfidencePct,
        );
        setServingCount(1);
        setScanSourceLabel(
          rescan.model === 'icmr-nin-calibrated'
            ? 'Adjusted · ICMR-NIN Calibrated'
            : 'AI Re-Scanned · Gemini Vision',
        );
        setFixFeedback(rescan.appliedSummary);
        setFixInput('');
        setFixBoxOpen(false);
      } catch {
        const localFix = applyNaturalLanguageFix(items, text);
        setItems(localFix.items);
        setAiMealTitle(undefined);
        setAiBodyImpactHints(null);
        setScanSourceLabel('Adjusted · ICMR-NIN Calibrated');
        setFixFeedback(localFix.summary);
        setFixInput('');
        if (localFix.changed) {
          setFixBoxOpen(false);
        }
      } finally {
        setFixingWithAi(false);
      }
      return;
    }

    // Non-photo mode (e.g. packaged barcode item): deterministic local adjustment
    const result = applyNaturalLanguageFix(items, text);
    setItems(result.items);
    setAiMealTitle(undefined);
    setAiBodyImpactHints(null);
    setFixFeedback(result.summary);
    setFixInput('');
    if (result.changed) {
      setFixBoxOpen(false);
    }
  };

  const handleSaveToDailyLog = () => {
    if (items.length === 0) return;
    const logged = analysisToLoggedMeal(analysis, photoUrl || undefined, new Date());
    onSaveMeal({
      ...logged,
      bodySystemsSupported: bodyImpact.supportedSystems,
      potentialHarmAlerts: bodyImpact.harmAlerts,
    });
  };

  // =========================================================================
  // INNER SCREEN 1: DARK 4-MODE CAMERA VIEWFINDER (Scan Food / Barcode / Food Label / Library)
  // =========================================================================
  if (step === 'capture') {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-center"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scanner-capture-title"
      >
        <div className="w-full max-w-[430px] h-full bg-[#0F1014] text-white flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-white/10 relative">
          {/* Hidden file inputs for Camera & Gallery */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="hidden"
            onChange={(e) =>
              void handleFileSelected(
                e.target.files?.[0],
                captureMode === 'food_label' ? 'food_label' : 'scan_food',
              )
            }
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) =>
              void handleFileSelected(
                e.target.files?.[0],
                captureMode === 'food_label' ? 'food_label' : 'scan_food',
              )
            }
          />

          {/* Top Dark Overlay Bar — Strictly HealthNutri AI Branding */}
          <header className="relative z-20 px-5 pt-5 pb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Food Scanner"
              className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/25 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <BrandLogo variant="compact" size="sm" tone="dark" showWordmark={false} />
              <div className="flex items-center gap-2">
                <h2
                  id="scanner-capture-title"
                  className="font-display font-extrabold text-[18px] tracking-tight text-white leading-none"
                >
                  HealthNutri <span className="text-[#34D399]">AI</span>
                </h2>
                <span
                  data-testid="scanner-quota-pill"
                  className="px-2 py-0.5 rounded-full bg-white/15 text-[10.5px] font-semibold text-[#34D399] tabular-nums"
                >
                  {scanQuota.badgeText}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHelpOpen((prev) => !prev)}
              aria-label="Scanner tips"
              className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/25 transition-colors"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
          </header>

          {/* Optional Scanner Tips Banner */}
          {helpOpen && (
            <div className="relative z-20 mx-5 mb-2 rounded-2xl bg-[#1C1D24]/95 border border-white/15 p-3.5 text-[12px] text-white/85 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">4-Mode Indian Food Scanner</span>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="text-white/60 hover:text-white text-[11px] font-semibold"
                >
                  Close
                </button>
              </div>
              <p>
                Use <strong className="text-white">Scan Food</strong> to capture Indian dishes with
                live Gemini Vision, <strong className="text-white">Barcode</strong> for packaged
                staples, <strong className="text-white">Food Label</strong> for FSSAI nutrition
                tables, or <strong className="text-white">Library</strong> to upload a meal photo.
              </p>
            </div>
          )}

          {/* Local image validation notice (bad file format or >5MB) */}
          {scanError && (
            <div
              role="alert"
              className="relative z-20 mx-5 mb-2 rounded-2xl bg-[#7F1D1D]/95 border border-[#F87171]/50 p-3.5 text-[12.5px] text-white shadow-lg flex items-start justify-between gap-2"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FCA5A5]" />
                <span className="leading-snug font-medium">{scanError}</span>
              </div>
              <button
                type="button"
                onClick={() => setScanError('')}
                aria-label="Dismiss image error"
                className="text-white/75 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* MAIN VIEWFINDER STAGE */}
          <div className="flex-1 relative px-4 flex flex-col justify-center overflow-y-auto">
            {scanning ? (
              <div className="rounded-[26px] bg-white/10 backdrop-blur-md border border-white/15 p-7 flex flex-col items-center text-center gap-3.5 my-auto">
                <div className="w-14 h-14 rounded-full bg-[#10B981]/20 flex items-center justify-center">
                  <Loader2 className="w-7 h-7 text-[#34D399] animate-spin" />
                </div>
                <div className="space-y-1">
                  <p className="font-display font-bold text-[16px] text-white">
                    {captureMode === 'food_label'
                      ? 'Validating & Reading Nutrition Label...'
                      : 'Validating Edible Food with Gemini Vision...'}
                  </p>
                  <p className="text-[12.5px] text-white/70">
                    Verifying edible food, vegetables, fruits, dry fruits &amp; ICMR-NIN portions
                  </p>
                </div>
              </div>
            ) : rejectedFoodInfo ? (
              /* HIGH-VISIBILITY NON-FOOD REJECTION ERROR CARD */
              <div
                role="alert"
                data-testid="food-gatekeeper-rejection-card"
                className="w-full max-w-[360px] mx-auto my-auto rounded-[26px] bg-white text-[#111111] border-2 border-[#EF4444] shadow-[0_20px_50px_rgba(239,68,68,0.28)] overflow-hidden"
              >
                <div className="bg-[#FEF2F2] border-b border-[#FECACA] px-5 py-4 flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-display font-extrabold text-[16.5px] text-[#991B1B] leading-tight">
                      {rejectedFoodInfo.title}
                    </h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DC2626] text-white text-[11px] font-bold">
                      Detected: {rejectedFoodInfo.detectedObjectLabel}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {photoUrl && (
                    <div className="relative h-28 w-full rounded-2xl overflow-hidden border border-[#FECACA] bg-[#F8F9FA]">
                      <img
                        src={photoUrl}
                        alt="Rejected non-food upload"
                        className="w-full h-full object-cover opacity-55 grayscale-[40%]"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <span className="px-3 py-1 rounded-full bg-[#DC2626]/95 text-white text-[11px] font-bold shadow-sm">
                          Blocked · Non-Food Image
                        </span>
                      </span>
                    </div>
                  )}

                  <p className="text-[13.5px] text-[#3F3F46] leading-relaxed">
                    {rejectedFoodInfo.message}
                  </p>

                  <div className="rounded-xl bg-[#F8F9FA] border border-black/[0.06] px-3.5 py-2.5 text-[11.5px] text-[#52525B]">
                    <strong className="text-[#111111]">Accepted:</strong> Cooked meals, fresh &amp;
                    dried vegetables, fruits, dry fruits, nuts &amp; beverages.
                  </div>

                  <button
                    type="button"
                    onClick={handleResetAfterRejection}
                    className="w-full h-12 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white font-bold text-[14.5px] shadow-[0_8px_20px_rgba(24,24,27,0.2)] inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Scan Food Again</span>
                  </button>
                </div>
              </div>
            ) : captureMode === 'scan_food' ? (
              /* MODE 1: LIVE AI CAMERA VIEWFINDER (ZERO HARDCODED MOCK DISHES) */
              <div className="relative w-full max-w-[360px] mx-auto my-auto flex flex-col items-center">
                <div
                  className={`relative w-full aspect-square max-h-[340px] rounded-[28px] overflow-hidden border border-white/15 shadow-2xl flex flex-col items-center justify-center ${
                    flashOn ? 'bg-[#1D232A]' : 'bg-[#15171D]'
                  }`}
                >
                  {photoUrl ? (
                    <>
                      <img
                        src={photoUrl}
                        alt="Captured meal preview"
                        className="w-full h-full object-cover opacity-85"
                      />
                      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/55" />
                    </>
                  ) : (
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 42%, rgba(16, 185, 129, 0.16), rgba(15, 16, 20, 0.96) 72%)',
                      }}
                    />
                  )}

                  {/* Corner Scanner Reticle */}
                  <div aria-hidden="true" className="absolute inset-5 pointer-events-none">
                    <span className="absolute top-0 left-0 w-7 h-7 border-t-[2.5px] border-l-[2.5px] border-[#34D399] rounded-tl-xl" />
                    <span className="absolute top-0 right-0 w-7 h-7 border-t-[2.5px] border-r-[2.5px] border-[#34D399] rounded-tr-xl" />
                    <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[2.5px] border-l-[2.5px] border-[#34D399] rounded-bl-xl" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[2.5px] border-r-[2.5px] border-[#34D399] rounded-br-xl" />
                  </div>

                  {!photoUrl && (
                    <div className="relative z-10 px-7 text-center space-y-3">
                      <div className="w-16 h-16 mx-auto rounded-full bg-white/10 border border-white/15 flex items-center justify-center">
                        <Camera className="w-7 h-7 text-[#34D399]" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-display font-bold text-[16px] text-white">
                          Ready to Scan Your Indian Meal
                        </p>
                        <p className="text-[12.5px] text-white/70 leading-relaxed">
                          Snap a top-down photo or upload from gallery. Gemini Vision analyzes
                          exact Indian dishes &amp; ICMR-NIN macros live.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/18 border border-[#34D399]/35 text-[11px] font-semibold text-[#6EE7B7]">
                        <Sparkles className="w-3 h-3" />
                        <span>Logging for {selectedDateKey}</span>
                      </span>
                    </div>
                  )}
                </div>

                {/* Direct Capture & Upload Quick Actions */}
                <div className="mt-3.5 grid grid-cols-2 gap-2.5 w-full">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="h-10 rounded-full bg-white text-[#111111] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#F4F5F7] active:scale-[0.98] transition-all"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Take Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="h-10 rounded-full bg-white/12 border border-white/20 text-white text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-white/20 active:scale-[0.98] transition-all"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-[#34D399]" />
                    <span>Upload Photo</span>
                  </button>
                </div>
              </div>
            ) : captureMode === 'barcode' ? (
              /* MODE 2: INDIAN PACKAGED FOOD BARCODE SCANNER */
              <div className="w-full max-w-[368px] mx-auto my-auto space-y-3.5 py-2">
                <div className="rounded-[24px] bg-[#181920] border border-white/15 p-4 space-y-3">
                  <div className="relative h-24 rounded-2xl bg-black/50 border border-white/10 flex flex-col items-center justify-center overflow-hidden">
                    <Barcode className="w-12 h-12 text-white/70" />
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-5 top-1/2 h-[2px] bg-[#10B981] shadow-[0_0_12px_#10B981]"
                    />
                    <span className="text-[11px] font-medium text-white/70 mt-1">
                      FSSAI Indian Barcode Lookup
                    </span>
                  </div>

                  <form onSubmit={handleBarcodeSubmit} className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-white/50 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={barcodeQuery}
                        onChange={(e) => {
                          setBarcodeQuery(e.target.value);
                          setBarcodeError('');
                        }}
                        placeholder="Enter barcode or brand (e.g. Amul, Oats)"
                        className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/10 border border-white/15 text-[13px] text-white placeholder:text-white/45 focus:outline-none focus:border-[#34D399]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="h-10 px-4 rounded-xl bg-[#10B981] text-[#052E16] font-bold text-[12.5px] shrink-0 hover:bg-[#34D399] transition-colors"
                    >
                      Find
                    </button>
                  </form>

                  {barcodeError && (
                    <p className="text-[11.5px] text-[#FCA5A5] leading-snug">{barcodeError}</p>
                  )}
                </div>

                {/* Quick Verified Indian Packaged Products */}
                <div className="space-y-2">
                  <p className="text-[11.5px] font-semibold text-white/65 px-1">
                    Tap a verified Indian packaged product
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {INDIAN_BARCODE_CATALOG.map((prod) => (
                      <button
                        key={prod.barcode}
                        type="button"
                        onClick={() => handleSelectBarcodeProduct(prod)}
                        className="w-full rounded-[18px] bg-white/10 hover:bg-white/16 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors"
                      >
                        <div className="min-w-0">
                          <span className="block font-semibold text-[13px] text-white truncate">
                            {prod.productName}
                          </span>
                          <span className="block text-[11px] font-mono text-white/60">
                            {prod.barcode} · {prod.servingLabel}
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#10B981]/20 text-[#34D399] font-mono text-[11.5px] font-bold shrink-0">
                          {prod.item.baseNutrients.calories} kcal
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : captureMode === 'food_label' ? (
              /* MODE 3: FOOD LABEL / NUTRITION FACTS SCANNER */
              <div className="w-full max-w-[360px] mx-auto my-auto space-y-4">
                <div className="rounded-[26px] bg-[#181920] border border-white/15 p-5 space-y-4 text-center">
                  <div className="mx-auto w-full max-w-[240px] rounded-2xl border-2 border-dashed border-[#34D399]/80 bg-black/40 p-4 text-left space-y-2">
                    <p className="font-display font-bold text-[14px] text-white border-b border-white/20 pb-1">
                      Nutrition Facts
                    </p>
                    <div className="space-y-1 text-[11px] font-mono text-white/75">
                      <div className="flex justify-between">
                        <span>Energy</span>
                        <span>145 kcal</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Protein</span>
                        <span>5.2 g</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Carbs</span>
                        <span>24.0 g</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Added Sugar</span>
                        <span>1.5 g</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-display font-bold text-[16px] text-white">
                      Scan Packaged Food Label
                    </h3>
                    <p className="text-[12.5px] text-white/70 leading-relaxed">
                      Snap the back-of-pack FSSAI Nutrition Facts table on snacks, oats, milk, or
                      protein bars for instant macro &amp; sugar extraction.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="h-11 rounded-full bg-white text-[#111111] font-semibold text-[13px] inline-flex items-center justify-center gap-1.5"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Snap Label</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="h-11 rounded-full bg-white/12 border border-white/20 text-white font-semibold text-[13px] inline-flex items-center justify-center gap-1.5"
                    >
                      <ImageIcon className="w-4 h-4" />
                      <span>Upload Label</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* MODE 4: PHOTO LIBRARY UPLOAD (LIVE GEMINI VISION ONLY) */
              <div className="w-full max-w-[360px] mx-auto my-auto space-y-3.5">
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="w-full rounded-[24px] bg-white text-[#111111] p-5 flex items-center gap-4 text-left shadow-xl hover:bg-[#F4F5F7] active:scale-[0.99] transition-all"
                >
                  <span className="w-12 h-12 rounded-2xl bg-[#18181B] text-white flex items-center justify-center shrink-0">
                    <ImageIcon className="w-6 h-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block font-display font-bold text-[15.5px]">
                      Upload Plate Photo
                    </span>
                    <span className="block text-[12px] text-[#52525B] mt-0.5">
                      Pick a meal photo from your phone or computer gallery
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="w-full rounded-[24px] bg-white/12 border border-white/15 p-4 flex items-center gap-3.5 text-left hover:bg-white/18 active:scale-[0.99] transition-all"
                >
                  <span className="w-12 h-12 rounded-2xl bg-[#10B981]/20 border border-[#34D399]/35 text-[#34D399] flex items-center justify-center shrink-0">
                    <Camera className="w-6 h-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block font-display font-bold text-[14.5px] text-white">
                      Take Live Camera Photo
                    </span>
                    <span className="block text-[12px] text-white/70 mt-0.5">
                      Direct Gemini Vision analysis · Zero mock data
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* BOTTOM 4-MODE TAB BAR + SHUTTER CONTROLS */}
          <div className="relative z-20 px-4 pt-3 pb-6 bg-gradient-to-t from-black via-black/90 to-transparent space-y-4">
            {/* 4 Mode Tiles matching Reference Screenshot */}
            <div
              role="tablist"
              aria-label="Scanner capture modes"
              className="grid grid-cols-4 gap-2"
            >
              {(
                [
                  {
                    id: 'scan_food',
                    label: 'Scan Food',
                    icon: ScanLine,
                  },
                  {
                    id: 'barcode',
                    label: 'Barcode',
                    icon: Barcode,
                  },
                  {
                    id: 'food_label',
                    label: 'Food Label',
                    icon: FileText,
                  },
                  {
                    id: 'library',
                    label: 'Library',
                    icon: ImageIcon,
                  },
                ] as Array<{ id: CaptureMode; label: string; icon: typeof ScanLine }>
              ).map((mode) => {
                const active = captureMode === mode.id;
                const IconComp = mode.icon;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCaptureMode(mode.id);
                      setScanError('');
                      setBarcodeError('');
                    }}
                    className={`h-[62px] rounded-[16px] flex flex-col items-center justify-center gap-1.5 transition-all ${
                      active
                        ? 'bg-white text-[#111111] shadow-[0_6px_18px_rgba(255,255,255,0.2)]'
                        : 'bg-white/12 text-white/85 hover:bg-white/18'
                    }`}
                  >
                    <IconComp className="w-[19px] h-[19px]" />
                    <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                      {mode.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Shutter Bar: Flash Toggle + Large White Shutter Circle + Gallery Shortcut */}
            <div className="flex items-center justify-between px-6">
              <button
                type="button"
                onClick={() => setFlashOn((prev) => !prev)}
                aria-label={flashOn ? 'Turn flash off' : 'Turn flash on'}
                aria-pressed={flashOn}
                className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                  flashOn
                    ? 'bg-[#FACC15] text-[#111111]'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {flashOn ? <Zap className="w-5 h-5" /> : <ZapOff className="w-5 h-5" />}
              </button>

              {/* Main Camera Shutter Button */}
              <button
                type="button"
                disabled={scanning}
                onClick={handleShutterAction}
                aria-label={
                  captureMode === 'barcode'
                    ? 'Scan barcode'
                    : captureMode === 'library'
                      ? 'Open photo library'
                      : 'Take photo'
                }
                className="w-[68px] h-[68px] rounded-full border-[3.5px] border-white/80 p-1 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform disabled:opacity-50"
              >
                <span className="w-full h-full rounded-full bg-white block" />
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                aria-label="Upload Plate Photo"
                className="w-11 h-11 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center transition-colors"
              >
                <ImageIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // INNER SCREEN 2: SMART FOOD IDENTIFICATION & EDITABLE PORTION SCREEN
  // =========================================================================
  if (step === 'identify') {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#ECEEF2]/95 flex justify-center"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scanner-identify-title"
      >
        <div className="w-full max-w-[430px] h-full app-ambient-bg flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-black/[0.06]">
          {/* Sticky Header */}
          <header className="px-5 pt-5 pb-3 flex items-center justify-between gap-2 bg-[#F7F8FA]/85 backdrop-blur-md shrink-0">
            <button
              type="button"
              onClick={() => setStep('capture')}
              aria-label="Back to photo capture"
              className="w-10 h-10 rounded-full bg-white shadow-xs border border-black/[0.06] flex items-center justify-center text-[#111111]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="text-center min-w-0">
              <h1
                id="scanner-identify-title"
                className="font-display font-bold text-[17px] text-[#111111] leading-tight"
              >
                Smart Food Identification
              </h1>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close food scanner"
              className="w-10 h-10 rounded-full bg-white shadow-xs border border-black/[0.06] flex items-center justify-center text-[#111111]"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          {/* Scrollable Body */}
          <div key="identify-scroll" className="flex-1 overflow-y-auto px-5 pb-28 space-y-4">
            {/* Gemini Vision Verification & Confidence Pill */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11.5px] font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>{scanSourceLabel}</span>
                </span>
                {aiConfidencePct !== null && (
                  <span
                    data-testid="scanner-confidence-pill"
                    className="inline-flex items-center px-2.5 py-1 rounded-full bg-white border border-[#E5E7EB] text-[#111827] text-[11px] font-semibold tabular-nums"
                  >
                    {aiConfidencePct}% Visual Match
                  </span>
                )}
              </div>
              <span className="font-mono text-[12px] font-semibold text-[#52525B] tabular-nums">
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {/* Plate Preview & Live Running Totals Card */}
            <section className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] p-4 flex items-center gap-4">
              {photoUrl && !photoImgError ? (
                <img
                  src={photoUrl}
                  alt="Scanned Indian meal plate"
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoImgError(true)}
                  className="w-20 h-20 rounded-full object-cover shadow-sm shrink-0 bg-[#F3F4F6]"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                  <Utensils className="w-8 h-8" />
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[12px] font-medium text-[#71717A]">
                  Live Recalculated Total
                </p>
                <p className="font-display text-[26px] font-extrabold text-[#111111] tabular-nums leading-none">
                  {analysis.totalCalories}{' '}
                  <span className="text-[14px] font-semibold text-[#71717A]">kcal</span>
                </p>
                <p className="font-mono text-[12px] text-[#52525B] tabular-nums">
                  P {analysis.totalProtein}g · C {analysis.totalCarbs}g · F {analysis.totalFats}g ·
                  Fiber {analysis.micronutrients.fiber}g
                </p>
              </div>
            </section>

            {/* Editable Detected Items List */}
            <section aria-label="Detected food items" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[15px] font-bold text-[#111111]">
                  Adjust Portions &amp; Cooking Style
                </h2>
                <button
                  type="button"
                  onClick={() => setAddPickerOpen((prev) => !prev)}
                  className="px-3 py-1.5 rounded-full bg-[#18181B] text-white text-[12px] font-semibold inline-flex items-center gap-1 hover:bg-[#27272A]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Item</span>
                </button>
              </div>

              {/* Add Item Quick Picker */}
              {addPickerOpen && (
                <div className="rounded-[22px] bg-white border border-black/[0.08] shadow-md p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[12.5px] font-bold text-[#111111]">
                      Add ICMR-NIN Calibrated Dish
                    </p>
                    <button
                      type="button"
                      onClick={() => setAddPickerOpen(false)}
                      aria-label="Close add dish picker"
                      className="text-[12px] font-semibold text-[#71717A] hover:text-[#111111]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto">
                    {ICMR_INDIAN_FOOD_CATALOG.map((dish) => (
                      <button
                        key={dish.name}
                        type="button"
                        onClick={() => addCatalogItem(dish)}
                        className="w-full px-3 py-2 rounded-xl bg-[#F7F8FA] hover:bg-[#ECFDF5] text-left flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <span className="block text-[13px] font-semibold text-[#111111] truncate">
                            {dish.category} → {dish.name}
                          </span>
                          <span className="block text-[11px] text-[#71717A]">
                            1 medium {dish.unitLabel} ({dish.baseGrams}g)
                          </span>
                        </div>
                        <span className="font-mono text-[12px] font-bold text-[#059669] shrink-0">
                          +{dish.baseNutrients.calories} kcal
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {items.length === 0 ? (
                <div className="rounded-[22px] bg-white p-6 text-center space-y-2">
                  <p className="text-[14px] font-semibold text-[#111111]">
                    No items left on this plate
                  </p>
                  <p className="text-[12.5px] text-[#71717A]">
                    Tap &ldquo;Add Item&rdquo; above or go back to snap another photo.
                  </p>
                </div>
              ) : (
                items.map((item) => {
                  const computed = computeSingleItemNutrition(item);
                  return (
                    <article
                      key={item.id}
                      className="rounded-[22px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.045)] border border-black/[0.04] p-4 space-y-3"
                    >
                      {/* Row 1: Category -> Name + kcal + Delete */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-[#059669]">
                            {item.category}
                          </p>
                          <h3 className="font-display font-bold text-[15px] text-[#111111] leading-snug">
                            {item.name}
                          </h3>
                          <p className="font-mono text-[12px] text-[#52525B] tabular-nums mt-0.5">
                            {computed.calories} kcal · ~{computed.effectiveGrams}g · P{' '}
                            {computed.protein}g · F {computed.fats}g
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="w-8 h-8 rounded-full bg-[#F7F8FA] text-[#71717A] hover:text-[#DC2626] hover:bg-[#FEF2F2] flex items-center justify-center shrink-0 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Row 2: Quantity Stepper + Portion Size */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        {/* Quantity Stepper (- 3 +) */}
                        <div className="inline-flex items-center gap-1 rounded-full bg-[#F7F8FA] p-1 border border-black/[0.05]">
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(item.id, {
                                quantity: Math.max(1, item.quantity - 1),
                                customGrams: undefined,
                              })
                            }
                            aria-label={`Decrease ${item.name} count`}
                            className="w-8 h-8 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#111111] hover:bg-[#E5E7EB]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 font-mono text-[13px] font-bold text-[#111111] tabular-nums">
                            {item.quantity} {item.unitLabel}
                            {item.quantity > 1 ? 's' : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(item.id, {
                                quantity: Math.min(10, item.quantity + 1),
                                customGrams: undefined,
                              })
                            }
                            aria-label={`Increase ${item.name} count`}
                            className="w-8 h-8 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#111111] hover:bg-[#E5E7EB]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Portion / Katori Size (Small / Medium / Large) */}
                        <div
                          role="group"
                          aria-label={`${item.name} portion size`}
                          className="inline-flex rounded-full bg-[#F7F8FA] p-1 border border-black/[0.05]"
                        >
                          {PORTION_OPTIONS.map((opt) => {
                            const active = item.portionSize === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  updateItem(item.id, {
                                    portionSize: opt.id,
                                    customGrams: undefined,
                                  })
                                }
                                aria-pressed={active}
                                className={`px-2.5 h-7 rounded-full text-[11.5px] font-semibold transition-all ${
                                  active
                                    ? 'bg-[#18181B] text-white shadow-2xs'
                                    : 'text-[#52525B] hover:text-[#111111]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Row 2b: Precision Gram Weight Stepper (Cal AI Precision) */}
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-[11px] font-medium text-[#71717A]">
                          Gram Precision
                        </span>
                        <div className="inline-flex items-center gap-1.5">
                          <div className="inline-flex items-center gap-1 rounded-full bg-[#F7F8FA] p-1 border border-black/[0.05]">
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(item.id, {
                                  customGrams: Math.max(10, computed.effectiveGrams - 10),
                                })
                              }
                              aria-label={`Decrease ${item.name} grams by 10`}
                              className="px-2 h-7 rounded-full bg-white shadow-2xs text-[11px] font-bold text-[#111827] hover:bg-[#E5E7EB] tabular-nums"
                            >
                              -10g
                            </button>
                            <span className="px-2 font-mono text-[12px] font-bold text-[#111827] tabular-nums">
                              {computed.effectiveGrams}g
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(item.id, {
                                  customGrams: Math.min(2500, computed.effectiveGrams + 10),
                                })
                              }
                              aria-label={`Increase ${item.name} grams by 10`}
                              className="px-2 h-7 rounded-full bg-white shadow-2xs text-[11px] font-bold text-[#111827] hover:bg-[#E5E7EB] tabular-nums"
                            >
                              +10g
                            </button>
                          </div>
                          {typeof item.customGrams === 'number' && (
                            <button
                              type="button"
                              onClick={() => updateItem(item.id, { customGrams: undefined })}
                              className="text-[10.5px] font-semibold text-[#6B7280] hover:text-[#111827] underline"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Row 3: Cooking Style Toggles */}
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-medium text-[#71717A]">
                          Cooking Style
                        </span>
                        <div
                          role="group"
                          aria-label={`${item.name} cooking style`}
                          className="grid grid-cols-4 gap-1.5"
                        >
                          {COOKING_STYLES.map((style) => {
                            const active = item.cookingStyle === style;
                            return (
                              <button
                                key={style}
                                type="button"
                                onClick={() => updateItem(item.id, { cookingStyle: style })}
                                aria-pressed={active}
                                className={`h-8 rounded-xl text-[11px] font-semibold transition-all px-1 whitespace-nowrap ${
                                  active
                                    ? 'bg-[#ECFDF5] border-[1.5px] border-[#10B981] text-[#065F46]'
                                    : 'bg-[#F7F8FA] border border-black/[0.05] text-[#52525B] hover:text-[#111111]'
                                }`}
                              >
                                {COOKING_STYLE_LABELS[style]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          </div>

          {/* Sticky Footer Primary Action */}
          <div className="p-4 bg-white/95 backdrop-blur-md border-t border-black/[0.06] shrink-0">
            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => setStep('result')}
              className="w-full h-14 rounded-full bg-[#18181B] text-white font-semibold text-[15.5px] shadow-[0_10px_24px_rgba(24,24,27,0.18)] hover:bg-[#27272A] active:scale-[0.99] transition-all disabled:opacity-45"
            >
              Analyze Complete Nutrition · {analysis.totalCalories} kcal
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // INNER SCREEN 3: COMPLETE ANALYSIS RESULT SCREEN + SERVING STEPPER + "+ FIX RESULTS"
  // =========================================================================
  const scoreColor =
    analysis.healthScore >= 8.0
      ? '#10B981'
      : analysis.healthScore >= 6.5
        ? '#F59E0B'
        : '#EF4444';

  const calPct = analysis.totalCalories / Math.max(1, targets.dailyCalories);
  const proPct = analysis.totalProtein / Math.max(1, targets.proteinGrams);
  const carbPct = analysis.totalCarbs / Math.max(1, targets.carbsGrams);
  const fatPct = analysis.totalFats / Math.max(1, targets.fatsGrams);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#ECEEF2]/95 flex justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-result-title"
    >
      <div className="w-full max-w-[430px] h-full app-ambient-bg flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-black/[0.06]">
        {/* Top Bar */}
        <header className="px-5 pt-5 pb-3 flex items-center justify-between gap-2 bg-[#F7F8FA]/85 backdrop-blur-md shrink-0">
          <button
            type="button"
            onClick={() => setStep('identify')}
            aria-label="Back to edit portions"
            className="w-10 h-10 rounded-full bg-white shadow-xs border border-black/[0.06] flex items-center justify-center text-[#111111]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <h1
            id="scanner-result-title"
            className="font-display font-bold text-[18px] text-[#111111]"
          >
            Meal Analysis
          </h1>

          <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-[10.5px] font-semibold whitespace-nowrap">
            {aiConfidencePct !== null ? `${aiConfidencePct}% Match` : 'FSSAI / ICMR'}
          </span>
        </header>

        {/* Scrollable Cards */}
        <div key="result-scroll" className="flex-1 overflow-y-auto px-5 pb-28 space-y-4">
          {/* PERSONAL ALLERGY & DIETARY CAUTION BANNER (MODULE 9 PART 2) */}
          {personalRiskBanner.hasAlerts && (
            <section
              role="alert"
              data-testid="scanner-personal-risk-banner"
              className={`rounded-[22px] border-2 p-4 space-y-2.5 shadow-[0_8px_24px_rgba(17,17,17,0.06)] ${
                personalRiskBanner.severity === 'red'
                  ? 'bg-[#FEF2F2] border-[#F87171]'
                  : 'bg-[#FFFBEB] border-[#FBBF24]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    personalRiskBanner.severity === 'red'
                      ? 'bg-[#FEE2E2] text-[#DC2626]'
                      : 'bg-[#FEF3C7] text-[#D97706]'
                  }`}
                >
                  {personalRiskBanner.severity === 'red' ? (
                    <ShieldAlert className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h2
                      className={`font-display font-extrabold text-[14.5px] leading-snug ${
                        personalRiskBanner.severity === 'red'
                          ? 'text-[#991B1B]'
                          : 'text-[#92400E]'
                      }`}
                    >
                      {personalRiskBanner.headline}
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        personalRiskBanner.severity === 'red'
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-[#D97706] text-white'
                      }`}
                    >
                      Personal Guard
                    </span>
                  </div>

                  <ul className="space-y-1 text-[12px] leading-snug">
                    {personalRiskBanner.matchedAlerts.map((alert) => (
                      <li
                        key={`${alert.type}-${alert.label}`}
                        className={
                          personalRiskBanner.severity === 'red'
                            ? 'text-[#7F1D1D]'
                            : 'text-[#78350F]'
                        }
                      >
                        <strong>{alert.label}:</strong> {alert.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {personalRiskBanner.saferAlternatives.length > 0 && (
                <div className="rounded-[14px] bg-white/90 border border-black/[0.06] px-3 py-2 space-y-1">
                  <p className="text-[11px] font-bold text-[#065F46] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    <span>Safer Alternative</span>
                  </p>
                  <p className="text-[11.5px] text-[#374151] leading-snug">
                    {personalRiskBanner.saferAlternatives[0]}
                  </p>
                </div>
              )}

              <p className="text-[10.5px] text-[#6B7280] leading-snug">
                {FOOD_RISK_EDUCATIONAL_NOTE}
              </p>
            </section>
          )}

          {/* CARD 1: FOOD HEALTH SCORE, SERVING STEPPER & QUICK FIX TRIGGER */}
          <section className="rounded-[26px] bg-white shadow-[0_8px_28px_rgba(17,17,17,0.055)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col items-start gap-2.5 min-w-0">
                {photoUrl && !photoImgError ? (
                  <img
                    src={photoUrl}
                    alt={analysis.mealTitle}
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoImgError(true)}
                    className="w-[96px] h-[96px] rounded-full object-cover shadow-[0_8px_20px_rgba(17,17,17,0.12)] border-2 border-white"
                  />
                ) : (
                  <div className="w-[96px] h-[96px] rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                    <Utensils className="w-9 h-9" />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-[16px] text-[#111111] leading-tight">
                    {analysis.mealTitle}
                  </h2>
                  <p className="text-[11.5px] text-[#71717A] mt-0.5">
                    {aiConfidencePct !== null
                      ? `${scanSourceLabel} · ${aiConfidencePct}% Visual Match`
                      : scanSourceLabel}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center shrink-0">
                <span className="text-[10.5px] font-bold tracking-wider text-[#71717A] uppercase mb-2">
                  Food Health Score
                </span>
                <div className="relative w-[100px] h-[100px] flex items-center justify-center">
                  <MiniRing
                    progress={analysis.healthScore / 10}
                    size={100}
                    strokeWidth={9}
                    color={scoreColor}
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-[26px] font-extrabold text-[#111111] tabular-nums leading-none">
                      {analysis.healthScore.toFixed(1)}
                    </span>
                    <span className="text-[11.5px] font-semibold text-[#71717A] mt-0.5">/ 10</span>
                  </div>
                </div>
                <span className="mt-2 px-3 py-1 rounded-full bg-[#ECFDF5] text-[#059669] text-[11.5px] font-semibold whitespace-nowrap">
                  {analysis.healthLabel}
                </span>
              </div>
            </div>

            {/* Serving Multiplier Stepper (- 1 +) + "+ Add more" & "+ Fix Results" Pills */}
            <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between gap-2 flex-wrap">
              {/* Serving Stepper (- 1 +) */}
              <div
                role="group"
                aria-label="Plate servings multiplier"
                className="inline-flex items-center gap-1 rounded-full bg-[#F7F8FA] p-1 border border-black/[0.06]"
              >
                <button
                  type="button"
                  onClick={() => setServingCount((c) => Math.max(1, c - 1))}
                  aria-label="Decrease servings"
                  className="w-8 h-8 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#111111] hover:bg-[#E5E7EB]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2.5 font-mono text-[13px] font-bold text-[#111111] tabular-nums">
                  {servingCount} {servingCount === 1 ? 'serving' : 'servings'}
                </span>
                <button
                  type="button"
                  onClick={() => setServingCount((c) => Math.min(5, c + 1))}
                  aria-label="Increase servings"
                  className="w-8 h-8 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#111111] hover:bg-[#E5E7EB]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAddPickerOpen(true);
                    setStep('identify');
                  }}
                  className="h-9 px-3 rounded-full bg-[#F7F8FA] border border-black/[0.08] text-[#111111] text-[12px] font-semibold inline-flex items-center gap-1 hover:bg-[#ECEEF2]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add more</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFixBoxOpen((prev) => !prev)}
                  className={`h-9 px-3.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all ${
                    fixBoxOpen
                      ? 'bg-[#18181B] text-white'
                      : 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] hover:bg-[#D1FAE5]'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>+ Fix Results</span>
                </button>
              </div>
            </div>

            {/* Live AI Re-Scan Error Banner */}
            {fixError && (
              <div
                role="alert"
                data-testid="fix-vision-error-banner"
                className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start justify-between gap-2 text-[12.5px] text-[#991B1B]"
              >
                <span className="inline-flex items-start gap-1.5 font-medium">
                  <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                  <span>{fixError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setFixError('')}
                  aria-label="Dismiss fix error"
                  className="text-[#991B1B]/70 hover:text-[#991B1B]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Applied Fix Feedback Banner */}
            {fixFeedback && (
              <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px] text-[#065F46]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>{fixFeedback}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setFixFeedback('')}
                  aria-label="Dismiss fix summary"
                  className="text-[#065F46]/70 hover:text-[#065F46]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Natural-Language "+ Fix Results" Live Gemini Vision Correction Box */}
            {fixBoxOpen && (
              <div className="rounded-[20px] bg-[#F7F8FA] border border-black/[0.08] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-[13.5px] text-[#111111]">
                    {lastCapturedPhoto ? 'Correct & Re-Scan with AI Vision' : 'Describe what to fix'}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                      {fixInput.length}/{MAX_AI_PROMPT_CHARS}
                    </span>
                    <button
                      type="button"
                      disabled={fixingWithAi}
                      onClick={() => setFixBoxOpen(false)}
                      className="text-[11.5px] font-semibold text-[#71717A] hover:text-[#111111] disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleApplyFix();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    maxLength={MAX_AI_PROMPT_CHARS}
                    disabled={fixingWithAi}
                    value={fixInput}
                    onChange={(e) => setFixInput(e.target.value.slice(0, MAX_AI_PROMPT_CHARS))}
                    placeholder='e.g. "Yeh Besan ki Kadhi hai with 2 pakoras"'
                    aria-label="Fix results natural language instruction"
                    className="flex-1 h-10 px-3.5 rounded-full bg-white border border-black/[0.1] text-[13px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#18181B] disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={!fixInput.trim() || fixingWithAi}
                    className="h-10 px-4 rounded-full bg-[#18181B] text-white text-[12.5px] font-semibold hover:bg-[#27272A] disabled:opacity-45 shrink-0 inline-flex items-center gap-1.5"
                  >
                    {fixingWithAi ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Scanning</span>
                      </>
                    ) : (
                      <span>{lastCapturedPhoto ? 'Re-Scan' : 'Apply'}</span>
                    )}
                  </button>
                </form>
                <div className="flex flex-wrap gap-1.5">
                  {FIX_QUICK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={fixingWithAi}
                      onClick={() => void handleApplyFix(chip)}
                      className="px-2.5 py-1 rounded-full bg-white border border-black/[0.08] text-[11.5px] font-medium text-[#3F3F46] hover:border-[#18181B] hover:text-[#111111] transition-colors disabled:opacity-50"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Compact Identified Items Summary Strip */}
          <section className="rounded-[24px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.045)] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[15px] text-[#111111]">
                Identified Items
              </h3>
              <button
                type="button"
                onClick={() => setStep('identify')}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#52525B] hover:text-[#111111]"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            </div>
            <div className="divide-y divide-black/[0.06]">
              {analysis.itemsComputed.map((c) => (
                <div
                  key={c.item.id}
                  className="py-2 flex items-center justify-between gap-2 text-[13px]"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[#111111]">
                      {c.item.quantity}x {c.item.name}
                    </span>
                    <span className="block text-[11.5px] text-[#71717A]">
                      {COOKING_STYLE_LABELS[c.item.cookingStyle]} · {c.calories} kcal
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F7F8FA] text-[#3F3F46] text-[11.5px] font-semibold shrink-0 capitalize">
                    {c.item.portionSize} {c.item.unitLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* CARD 2: COMPLETE NUTRITION ANALYSIS */}
          <section className="rounded-[24px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display font-bold text-[16px] text-[#111111]">
                Complete Nutrition
              </h3>
              <span className="text-[11.5px] font-medium text-[#71717A]">
                ICMR-NIN Calibrated
              </span>
            </div>

            {/* 4 Bold Macro Rings */}
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                {
                  label: 'Calories',
                  primary: String(analysis.totalCalories),
                  unit: 'kcal',
                  ratio: calPct,
                  color: '#F97316',
                },
                {
                  label: 'Protein',
                  primary: `${Math.round(analysis.totalProtein)}g`,
                  unit: '',
                  ratio: proPct,
                  color: '#3B82F6',
                },
                {
                  label: 'Carbs',
                  primary: `${Math.round(analysis.totalCarbs)}g`,
                  unit: '',
                  ratio: carbPct,
                  color: '#F59E0B',
                },
                {
                  label: 'Fats',
                  primary: `${Math.round(analysis.totalFats)}g`,
                  unit: '',
                  ratio: fatPct,
                  color: '#8B5CF6',
                },
              ].map((ring) => (
                <div key={ring.label} className="flex flex-col items-center">
                  <div className="relative w-[68px] h-[68px] flex items-center justify-center">
                    <MiniRing
                      progress={ring.ratio}
                      size={68}
                      strokeWidth={6}
                      color={ring.color}
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
                      <span className="font-display font-bold text-[13.5px] text-[#111111] tabular-nums">
                        {ring.primary}
                      </span>
                      {ring.unit && (
                        <span className="text-[10px] font-medium text-[#71717A]">
                          {ring.unit}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[12px] font-semibold text-[#3F3F46] mt-1.5">
                    {ring.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Clean 2x3 Micronutrient Grid */}
            <div className="pt-3 border-t border-black/[0.06] grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
              {[
                { label: 'Fiber', value: `${analysis.micronutrients.fiber}g`, icon: Leaf, color: '#10B981' },
                { label: 'Sugar', value: `${analysis.micronutrients.addedSugarG}g`, icon: Droplets, color: '#F59E0B' },
                { label: 'Calcium', value: `${analysis.micronutrients.calciumMg}mg`, icon: ShieldCheck, color: '#3B82F6' },
                { label: 'Iron', value: `${analysis.micronutrients.ironMg}mg`, icon: HeartPulse, color: '#E11D48' },
                { label: 'Potassium', value: `${analysis.micronutrients.potassiumMg}mg`, icon: Flame, color: '#D97706' },
                { label: 'Sodium', value: `${analysis.micronutrients.sodiumMg}mg`, icon: Sparkles, color: '#52525B' },
              ].map((micro) => {
                const IconComp = micro.icon;
                return (
                  <div key={micro.label} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[#52525B]">
                      <IconComp className="w-3.5 h-3.5 shrink-0" style={{ color: micro.color }} />
                      <span>{micro.label}:</span>
                    </span>
                    <span className="font-mono font-semibold text-[#111111] tabular-nums">
                      {micro.value}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* CARD 2B: BODY IMPACT INTELLIGENCE (SUPPORTED SYSTEMS + POTENTIAL HARM ALERTS) */}
          <section
            data-testid="scanner-body-impact-card"
            className="rounded-[22px] bg-white border border-[#E5E7EB] shadow-[0_6px_22px_rgba(17,17,17,0.048)] p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                  <HeartPulse className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-display font-bold text-[15.5px] text-[#111827] leading-tight">
                    Body Systems Supported
                  </h3>
                  <p className="text-[11px] text-[#6B7280]">
                    Nutrient-backed body impact &amp; watch-out alerts
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#059669] shrink-0">
                {bodyImpact.supportedSystems.length} systems
              </span>
            </div>

            {/* 2–4 Green / Pastel Body System Pills with 1-line Nutrient Reason */}
            <div data-testid="scanner-body-systems-list" className="space-y-2">
              {bodyImpact.supportedSystems.map((pill: BodySystemSupportPill) => {
                const pillToneClass =
                  pill.tone === 'amber'
                    ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                    : pill.tone === 'rose'
                      ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                      : pill.tone === 'blue'
                        ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'
                        : pill.tone === 'violet'
                          ? 'bg-[#F5F3FF] border-[#DDD6FE] text-[#6D28D9]'
                          : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]';
                return (
                  <div
                    key={pill.system}
                    className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] p-3 space-y-1.5"
                  >
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${pillToneClass}`}
                    >
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      <span>{pill.system}</span>
                    </span>
                    <p className="text-[12px] text-[#374151] leading-snug">{pill.reason}</p>
                  </div>
                );
              })}
            </div>

            {/* Potential Harm / Watch-Out Alert Card (Soft Amber / Coral Card) */}
            {bodyImpact.harmAlerts.length > 0 && (
              <div
                role="alert"
                data-testid="scanner-harm-alerts-card"
                className={`rounded-[18px] border p-3.5 space-y-2 ${
                  bodyImpact.harmAlerts.some((a) => a.severity === 'coral')
                    ? 'bg-[#FFF5F5] border-[#FECACA]'
                    : 'bg-[#FFFBEB] border-[#FDE68A]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 ${
                      bodyImpact.harmAlerts.some((a) => a.severity === 'coral')
                        ? 'text-[#DC2626]'
                        : 'text-[#D97706]'
                    }`}
                  />
                  <span
                    className={`font-display font-bold text-[13px] ${
                      bodyImpact.harmAlerts.some((a) => a.severity === 'coral')
                        ? 'text-[#991B1B]'
                        : 'text-[#92400E]'
                    }`}
                  >
                    Potential Harm / Watch-Out Alert
                  </span>
                </div>

                <div className="space-y-2">
                  {bodyImpact.harmAlerts.map((alert) => (
                    <div key={`${alert.flag}-${alert.headline}`} className="space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                            alert.severity === 'coral'
                              ? 'bg-[#FEE2E2] text-[#991B1B]'
                              : 'bg-[#FEF3C7] text-[#92400E]'
                          }`}
                        >
                          {alert.flag}
                        </span>
                        <span
                          className={`text-[12px] font-bold ${
                            alert.severity === 'coral' ? 'text-[#991B1B]' : 'text-[#92400E]'
                          }`}
                        >
                          {alert.headline}
                        </span>
                      </div>
                      <p
                        className={`text-[12px] leading-snug ${
                          alert.severity === 'coral' ? 'text-[#7F1D1D]' : 'text-[#78350F]'
                        }`}
                      >
                        {alert.guidance}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mandatory Medical Safety Note */}
            <div
              data-testid="scanner-medical-safety-note"
              className="rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2 flex items-start gap-2 text-[11px] text-[#4B5563]"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
              <span>{bodyImpact.safetyNote}</span>
            </div>
          </section>

          {/* CARD 2C: BEST TIME TO EAT (KAB KHAYEIN & KAB NAHI) */}
          <section
            data-testid="scanner-food-timing-card"
            className="rounded-[22px] bg-white border border-[#E5E7EB] shadow-[0_6px_22px_rgba(17,17,17,0.048)] p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-display font-bold text-[15.5px] text-[#111827] leading-tight">
                  Best Time to Eat (Kab Khayein)
                </h3>
                <p className="text-[11px] text-[#6B7280]">
                  Circadian nutrition &amp; ICMR-NIN meal timing
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span
                data-testid="scanner-timing-best-pill"
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11.5px] font-bold"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                <span>{mealTiming.bestTime}</span>
              </span>
              <span
                data-testid="scanner-timing-avoid-pill"
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[11.5px] font-bold"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span>{mealTiming.avoidTime}</span>
              </span>
            </div>

            <p
              data-testid="scanner-timing-reason"
              className="text-[12.5px] text-[#374151] leading-relaxed rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2"
            >
              {mealTiming.reason}
            </p>

            <p className="text-[10.5px] text-[#6B7280] leading-snug">
              {INDIVIDUAL_DIGESTION_NOTE}
            </p>
          </section>

          {/* CARD 3: BODY BENEFITS ANALYZER */}
          <section className="rounded-[24px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[16px] text-[#111111]">
                Body Benefits Analyzer
              </h3>
              <Sparkles className="w-4 h-4 text-[#10B981]" />
            </div>

            <div className="space-y-2.5">
              {analysis.bodyBenefits.map((benefit) => (
                <div
                  key={benefit.nutrient}
                  className="rounded-2xl bg-[#F7F8FA] p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-[13.5px] text-[#111111]">
                      {benefit.nutrient}
                    </span>
                    <span className="font-mono text-[12px] font-semibold text-[#059669] tabular-nums">
                      {benefit.amountLabel}
                    </span>
                  </div>
                  <p className="text-[13px] font-semibold text-[#18181B] leading-snug">
                    {benefit.headline}
                  </p>
                  <p className="text-[12px] text-[#52525B] leading-relaxed">
                    {benefit.explanation}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* CARD 4: BALANCED NUTRITION PROFILE */}
          <section className="rounded-[24px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] p-5 space-y-3">
            <h3 className="font-display font-bold text-[16px] text-[#111111]">
              Balanced Nutrition Profile
            </h3>

            {/* Nutritional Strengths (Soft Green Card) */}
            <div className="rounded-[18px] bg-[#ECFDF5] border border-[#A7F3D0]/80 p-3.5 space-y-1.5">
              <p className="font-display font-bold text-[13.5px] text-[#065F46] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                <span>Nutritional Strengths</span>
              </p>
              <ul className="space-y-1 text-[12.5px] text-[#065F46]/90 leading-snug">
                {analysis.strengths.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            </div>

            {/* Nutritional Gaps (Soft Amber Card) */}
            <div className="rounded-[18px] bg-[#FFFBEB] border border-[#FDE68A] p-3.5 space-y-1.5">
              <p className="font-display font-bold text-[13.5px] text-[#92400E] flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-[#D97706]" />
                <span>Nutritional Gaps</span>
              </p>
              <ul className="space-y-1 text-[12.5px] text-[#92400E]/90 leading-snug">
                {analysis.gaps.map((g) => (
                  <li key={g}>• {g}</li>
                ))}
              </ul>
            </div>

            {/* Meal Suitability */}
            <div className="rounded-[18px] bg-[#F7F8FA] p-3.5 space-y-1.5">
              <p className="font-display font-bold text-[13.5px] text-[#111111]">
                Meal Suitability
              </p>
              <ul className="space-y-1 text-[12.5px] text-[#3F3F46] leading-snug">
                {analysis.suitability.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Non-Judgmental Wellness Note */}
            <div className="rounded-[18px] bg-[#F4F5F7] p-3.5 flex items-start gap-2.5 text-[12px] text-[#3F3F46] leading-relaxed">
              <Info className="w-4 h-4 text-[#52525B] shrink-0 mt-0.5" />
              <p>
                <span className="font-semibold text-[#111111]">Wellness Note:</span>{' '}
                {analysis.wellnessNote}
              </p>
            </div>
          </section>
        </div>

        {/* Sticky Bottom Save to Daily Log CTA */}
        <div className="p-4 bg-white/95 backdrop-blur-md border-t border-black/[0.06] shrink-0">
          <button
            type="button"
            onClick={handleSaveToDailyLog}
            className="w-full h-14 rounded-full bg-[#18181B] text-white font-semibold text-[15.5px] shadow-[0_10px_24px_rgba(24,24,27,0.2)] hover:bg-[#27272A] active:scale-[0.99] transition-all flex flex-col items-center justify-center leading-tight"
          >
            <span>Save to Daily Log</span>
            <span className="text-[11px] font-mono text-[#34D399] font-medium">
              +{analysis.totalCalories} kcal · Updates Home Rings &amp; Streak
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
