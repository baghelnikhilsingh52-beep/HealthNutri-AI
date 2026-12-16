import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Columns2,
  Crown,
  Dumbbell,
  Flag,
  HelpCircle,
  Lock,
  Pencil,
  Plus,
  Scale,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  addBurnedCaloriesForUser,
  addProgressPhotoForUser,
  deleteProgressPhotoForUser,
  getAllDailyIntakesForUser,
  getDateKey,
  getProgressPhotosForUser,
  getWeightLogsForUser,
  hydrateCloudProgressPhotosForUser,
  logWeightForUser,
} from '../../services/userRegistry';
import type {
  PlanTier,
  ProgressPhotoCategory,
  ProgressPhotoEntry,
  ProgressPhotoSubject,
  UserAccount,
  UserUsageRecord,
  WeightLogEntry,
} from '../../types/nutriscan';
import {
  computeProgressPhotoDelta,
  getProgressCategoryBadge,
} from '../../utils/geminiVisionConfig';
import {
  getAnalyticsWindowStatus,
  getCounterRemaining,
} from '../../utils/usageLimitsEngine';
import { ProgressPhotoUploadModal } from '../progress/ProgressPhotoUploadModal';
import {
  buildSunToSatStreakWeek,
  buildWeeklyNutritionSeries,
  calculateLiveBmi,
  computeExpenditureChanges,
  computeGoalProgressPercent,
  computeNextWeighInLabel,
  computeWeightChanges,
  displayWeightInUnit,
  evaluateEarnedBadges,
  filterWeightEntriesByTimeframe,
  formatWeight,
  getWeightMotivationMessage,
  lbsToKg,
  type WeekFilterOffset,
  type WeightTimeframe,
  type WeightUnit,
} from '../../utils/progressMetrics';
import { useUsageQuota } from '../../contexts/UsageQuotaContext';

interface ProgressViewProps {
  account: UserAccount;
  streakCount: number;
  loggedDateKeys: Set<string>;
  selectedDateKey: string;
  dataRevision: number;
  dailyUsage: UserUsageRecord;
  effectiveTier: PlanTier;
  usageWindowNowMs: number;
  onAnalyticsViewed: () => void;
  onOpenPricing: () => void;
  onProgressPhotoCountChanged: (count: number) => void;
  onAccountUpdated: (updated: UserAccount) => void;
}

const WEIGHT_TIMEFRAMES: WeightTimeframe[] = ['90D', '6M', '1Y', 'ALL'];
const WEEK_TABS: Array<{ offset: WeekFilterOffset; label: string }> = [
  { offset: 0, label: 'This wk' },
  { offset: 1, label: 'Last wk' },
  { offset: 2, label: '2 wk ago' },
  { offset: 3, label: '3 wk ago' },
];

const ALLOWED_PHOTO_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function compressProgressPhoto(file: File): Promise<string> {
  if (!ALLOWED_PHOTO_MIMES.has(file.type)) {
    throw new Error('Please choose a JPEG, PNG, or WebP photo.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Photo must be smaller than 12 MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing unavailable in this browser.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** Custom warm flame badge matching the reference "Day streak" card */
function StreakFlameGraphic({ count }: { count: number }) {
  return (
    <div className="relative w-[78px] h-[78px] flex items-center justify-center">
      <svg viewBox="0 0 88 88" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="progressFlameOuter" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id="progressFlameInner" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#FB923C" />
          </linearGradient>
        </defs>
        {/* Subtle sparkles around flame */}
        <path
          d="M17 17 L19 21 L23 23 L19 25 L17 29 L15 25 L11 23 L15 21 Z"
          fill="#FDE68A"
        />
        <path
          d="M72 12 L74 17 L79 19 L74 21 L72 26 L70 21 L65 19 L70 17 Z"
          fill="#FDBA74"
        />
        <circle cx="14" cy="40" r="2.2" fill="#F59E0B" opacity="0.65" />
        {/* Main flame silhouette */}
        <path
          d="M44 10 C47 22, 62 29, 63 46 C64 60, 55 72, 44 72 C33 72, 24 61, 25 47 C26 36, 33 30, 35 22 C37 26, 39 28, 40 28 C41 21, 41 15, 44 10 Z"
          fill="url(#progressFlameOuter)"
        />
        <path
          d="M44 27 C47 35, 55 41, 55 52 C55 61, 50 67, 44 67 C38 67, 33 61, 33 52 C33 43, 39 36, 44 27 Z"
          fill="url(#progressFlameInner)"
          opacity="0.85"
        />
      </svg>
      <span
        className="absolute top-[33px] font-display font-extrabold text-[27px] leading-none text-white tabular-nums drop-shadow-[0_2px_4px_rgba(180,83,9,0.55)]"
        style={{ WebkitTextStroke: '1px rgba(194,65,12,0.45)' }}
      >
        {count}
      </span>
    </div>
  );
}

/** Custom faceted octagonal crest matching the reference "Badges earned" card */
function BadgeCrestGraphic({ count }: { count: number }) {
  return (
    <div className="relative w-[78px] h-[78px] flex items-center justify-center">
      <svg viewBox="0 0 88 88" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="badgeCrestBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#635D85" />
            <stop offset="48%" stopColor="#3B3654" />
            <stop offset="100%" stopColor="#1F1C2E" />
          </linearGradient>
          <linearGradient id="badgeCrestRim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
        </defs>
        <polygon
          points="44,8 66,18 75,40 66,62 44,72 22,62 13,40 22,18"
          fill="url(#badgeCrestBody)"
          stroke="url(#badgeCrestRim)"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <polygon
          points="44,14 61,22 68,40 61,58 44,66 27,58 20,40 27,22"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.2"
        />
      </svg>
      <span
        className="absolute bottom-[4px] font-display font-extrabold text-[30px] leading-none text-[#111111] tabular-nums"
        style={{
          textShadow:
            '0 0 4px #FFFFFF, 0 0 4px #FFFFFF, 1.5px 1.5px 0 #FFFFFF, -1.5px -1.5px 0 #FFFFFF, 1.5px -1.5px 0 #FFFFFF, -1.5px 1.5px 0 #FFFFFF',
        }}
      >
        {count}
      </span>
    </div>
  );
}

/** Stacked mirror-selfie placeholder icon matching the reference "Progress Photos" card */
function ProgressPhotoPlaceholderIcon() {
  return (
    <div className="relative w-[84px] h-[94px] shrink-0 flex items-center justify-center" aria-hidden="true">
      <div className="absolute inset-x-1 top-1 bottom-1 rounded-[18px] border border-[#E5E7EB] bg-[#FAFAFB] rotate-[8deg]" />
      <div className="absolute inset-x-1 top-1 bottom-1 rounded-[18px] border border-[#E5E7EB] bg-white -rotate-[5deg]" />
      <div className="relative w-[68px] h-[82px] rounded-[16px] border border-[#E5E7EB] bg-white flex items-center justify-center shadow-2xs">
        <svg viewBox="0 0 48 64" className="w-10 h-14 text-[#71717A]">
          <circle cx="23" cy="17" r="5" fill="currentColor" />
          <path
            d="M15 26 C15 24, 17 23, 21 23 L26 23 L31 19 L31 15 L34 15 L34 21 C34 22.5, 33 24, 31 25 L28 28 L28 54 L24 54 L24 40 L21 40 L21 54 L17 54 L17 31 L14 38 L11 36 Z"
            fill="currentColor"
          />
          <rect x="30" y="9" width="5" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </div>
    </div>
  );
}

export function ProgressView({
  account,
  streakCount,
  loggedDateKeys,
  selectedDateKey,
  dataRevision,
  dailyUsage,
  effectiveTier,
  usageWindowNowMs,
  onAnalyticsViewed,
  onOpenPricing,
  onProgressPhotoCountChanged,
  onAccountUpdated,
}: ProgressViewProps) {
  const { showUpgradePrompt } = useUsageQuota();
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getDateKey(today), [today]);

  // Persistent Progress states
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [weightTimeframe, setWeightTimeframe] = useState<WeightTimeframe>('90D');
  const [caloriesWeekOffset, setCaloriesWeekOffset] = useState<WeekFilterOffset>(0);
  const [energyWeekOffset, setEnergyWeekOffset] = useState<WeekFilterOffset>(0);
  const [localRev, setLocalRev] = useState(0);

  const [weightEntries, setWeightEntries] = useState<WeightLogEntry[]>(() =>
    getWeightLogsForUser(account.id, account.onboarding.currentWeightKg, account.createdAt),
  );
  const [progressPhotos, setProgressPhotos] = useState<ProgressPhotoEntry[]>(() =>
    getProgressPhotosForUser(account.id),
  );

  const analyticsStatus = useMemo(
    () => getAnalyticsWindowStatus(dailyUsage, effectiveTier, usageWindowNowMs),
    [dailyUsage, effectiveTier, usageWindowNowMs],
  );

  const photoQuota = useMemo(
    () =>
      getCounterRemaining(
        { ...dailyUsage, progressPhotosCount: progressPhotos.length },
        effectiveTier,
        'progressPhotosCount',
      ),
    [dailyUsage, effectiveTier, progressPhotos.length],
  );

  useEffect(() => {
    onAnalyticsViewed();
  }, [onAnalyticsViewed]);

  useEffect(() => {
    let cancelled = false;
    void hydrateCloudProgressPhotosForUser(account.id).then((merged) => {
      if (!cancelled && merged) {
        setProgressPhotos(merged);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [account.id]);

  useEffect(() => {
    if (dailyUsage.progressPhotosCount !== progressPhotos.length) {
      onProgressPhotoCountChanged(progressPhotos.length);
    }
  }, [dailyUsage.progressPhotosCount, progressPhotos.length, onProgressPhotoCountChanged]);

  // Interactive selections & modals
  const [activeMetricFilter, setActiveMetricFilter] = useState<
    'all' | 'bmi' | 'weight' | 'calorie_intake' | 'calorie_burned'
  >('all');
  const [selectedWeightPointId, setSelectedWeightPointId] = useState<string | null>(null);
  const [selectedCalorieDayKey, setSelectedCalorieDayKey] = useState<string | null>(null);
  const [badgesModalOpen, setBadgesModalOpen] = useState(false);
  const [logWeightModalOpen, setLogWeightModalOpen] = useState(false);
  const [logBurnModalOpen, setLogBurnModalOpen] = useState(false);
  const [bmiHelpOpen, setBmiHelpOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [uploadPhotoModalOpen, setUploadPhotoModalOpen] = useState(false);
  const [beforePhotoId, setBeforePhotoId] = useState<string | null>(null);
  const [afterPhotoId, setAfterPhotoId] = useState<string | null>(null);
  const [activeCompareSlot, setActiveCompareSlot] = useState<'before' | 'after'>('after');
  const [hideWeightInCompare, setHideWeightInCompare] = useState(false);
  const [shareStatusMsg, setShareStatusMsg] = useState('');
  const [photoError, setPhotoError] = useState('');

  // Form states for Log Weight modal
  const latestWeightKg =
    weightEntries.length > 0
      ? weightEntries[weightEntries.length - 1].weightKg
      : account.onboarding.currentWeightKg;
  const startWeightKg =
    weightEntries.length > 0 ? weightEntries[0].weightKg : account.onboarding.currentWeightKg;
  const goalWeightKg = account.onboarding.targetWeightKg;

  const [weightInput, setWeightInput] = useState<string>(() =>
    String(displayWeightInUnit(latestWeightKg, 'kg')),
  );
  const [goalWeightInput, setGoalWeightInput] = useState<string>(() =>
    String(displayWeightInUnit(goalWeightKg, 'kg')),
  );
  const [weightDateInput, setWeightDateInput] = useState<string>(todayKey);
  const [burnKcalInput, setBurnKcalInput] = useState<string>('250');

  const photoInputRef = useRef<HTMLInputElement>(null);

  // Load all daily intakes for charts & badges
  const allDailyIntakes = useMemo(
    () => getAllDailyIntakesForUser(account.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account.id, dataRevision, localRev],
  );

  // 1. Streak Sun–Sat dots & Milestone Badges
  const streakWeekDots = useMemo(
    () => buildSunToSatStreakWeek(loggedDateKeys, today),
    [loggedDateKeys, today],
  );

  const badgeStats = useMemo(() => {
    const entries = Object.values(allDailyIntakes);
    let totalMealsLogged = 0;
    let highestMealScore = 0;
    let maxWaterGlasses = 0;
    for (const day of entries) {
      totalMealsLogged += day.mealsLogged.length;
      if (day.waterGlasses > maxWaterGlasses) maxWaterGlasses = day.waterGlasses;
      for (const m of day.mealsLogged) {
        if (m.healthScore > highestMealScore) highestMealScore = m.healthScore;
      }
    }
    return evaluateEarnedBadges({
      totalMealsLogged,
      streakCount,
      highestMealScore,
      maxWaterGlasses,
      weighInCount: weightEntries.length,
      progressPhotoCount: progressPhotos.length,
    });
  }, [allDailyIntakes, streakCount, weightEntries.length, progressPhotos.length]);

  // 2. Weight Progress computations
  const filteredWeightEntries = useMemo(
    () => filterWeightEntriesByTimeframe(weightEntries, weightTimeframe, today),
    [weightEntries, weightTimeframe, today],
  );

  const goalProgressPct = useMemo(
    () => computeGoalProgressPercent(startWeightKg, latestWeightKg, goalWeightKg),
    [startWeightKg, latestWeightKg, goalWeightKg],
  );

  const motivationText = useMemo(
    () => getWeightMotivationMessage(goalProgressPct, weightEntries.length),
    [goalProgressPct, weightEntries.length],
  );

  const weightChanges = useMemo(
    () => computeWeightChanges(weightEntries, latestWeightKg, today),
    [weightEntries, latestWeightKg, today],
  );

  const nextWeighInLabel = useMemo(
    () => computeNextWeighInLabel(weightEntries, today),
    [weightEntries, today],
  );

  // 3. Daily Average Calories & Weekly Energy series
  const caloriesSeries = useMemo(
    () => buildWeeklyNutritionSeries(allDailyIntakes, caloriesWeekOffset, today),
    [allDailyIntakes, caloriesWeekOffset, today],
  );

  const energySeries = useMemo(
    () => buildWeeklyNutritionSeries(allDailyIntakes, energyWeekOffset, today),
    [allDailyIntakes, energyWeekOffset, today],
  );

  const expenditureChanges = useMemo(
    () => computeExpenditureChanges(allDailyIntakes, today),
    [allDailyIntakes, today],
  );

  // 4. Live BMI
  const liveBmi = useMemo(
    () => calculateLiveBmi(latestWeightKg, account.onboarding.heightCm),
    [latestWeightKg, account.onboarding.heightCm],
  );

  // Handlers
  const openLogWeightModal = () => {
    setWeightInput(String(displayWeightInUnit(latestWeightKg, weightUnit)));
    setGoalWeightInput(String(displayWeightInUnit(goalWeightKg, weightUnit)));
    setWeightDateInput(todayKey);
    setLogWeightModalOpen(true);
  };

  const handleSaveWeightLog = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(weightInput);
    const parsedGoal = parseFloat(goalWeightInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return;

    const weightKg = weightUnit === 'lbs' ? lbsToKg(parsed) : Math.round(parsed * 10) / 10;
    const nextGoalKg =
      Number.isFinite(parsedGoal) && parsedGoal > 0
        ? weightUnit === 'lbs'
          ? lbsToKg(parsedGoal)
          : Math.round(parsedGoal * 10) / 10
        : undefined;

    const { entries, account: updatedAccount } = logWeightForUser(
      account.id,
      weightDateInput || todayKey,
      weightKg,
      nextGoalKg,
    );
    setWeightEntries(entries);
    if (updatedAccount) {
      onAccountUpdated(updatedAccount);
    }
    setLogWeightModalOpen(false);
  };

  const openUploadPhotoModal = () => {
    if (!photoQuota.isUnlimited && progressPhotos.length >= photoQuota.limit) {
      const reason = `Progress photo limit (${photoQuota.limit}) reached on your current plan. Upgrade to Plus, Pro, or Elite to store more progress photos.`;
      setCompareModalOpen(false);
      setPhotoError(reason);
      showUpgradePrompt('Progress Photos Limit Reached', reason);
      return;
    }
    setPhotoError('');
    setUploadPhotoModalOpen(true);
  };

  const handleAcceptedProgressPhoto = (payload: {
    dateKey: string;
    dataUrl: string;
    weightKg: number;
    category: ProgressPhotoCategory;
    photoSubject: ProgressPhotoSubject;
  }) => {
    setPhotoError('');
    const next = addProgressPhotoForUser(account.id, {
      dateKey: payload.dateKey,
      dataUrl: payload.dataUrl,
      weightKg: payload.weightKg,
      category: payload.category,
      photoSubject: payload.photoSubject,
    });
    setProgressPhotos(next);
    onProgressPhotoCountChanged(next.length);
    if (next.length >= 2) {
      setBeforePhotoId(next[next.length - 1].id);
      setAfterPhotoId(next[0].id);
    } else if (next.length === 1) {
      setBeforePhotoId(next[0].id);
      setAfterPhotoId(next[0].id);
    }
  };

  const openCompareModalForPhoto = (clickedPhoto?: ProgressPhotoEntry) => {
    if (progressPhotos.length === 0) return;
    // progressPhotos is newest-first; oldest is default Before, newest/clicked is After
    const oldest = progressPhotos[progressPhotos.length - 1];
    const newest = progressPhotos[0];
    if (progressPhotos.length === 1) {
      setBeforePhotoId(oldest.id);
      setAfterPhotoId(oldest.id);
    } else if (clickedPhoto && clickedPhoto.id === oldest.id) {
      setBeforePhotoId(oldest.id);
      setAfterPhotoId(newest.id);
    } else {
      setBeforePhotoId(oldest.id);
      setAfterPhotoId(clickedPhoto?.id ?? newest.id);
    }
    setActiveCompareSlot('after');
    setShareStatusMsg('');
    setCompareModalOpen(true);
  };

  const handleDeletePhoto = (photoId: string) => {
    const next = deleteProgressPhotoForUser(account.id, photoId);
    setProgressPhotos(next);
    onProgressPhotoCountChanged(next.length);
    setPhotoError('');
    if (next.length === 0) {
      setCompareModalOpen(false);
      setBeforePhotoId(null);
      setAfterPhotoId(null);
    } else {
      if (beforePhotoId === photoId) setBeforePhotoId(next[next.length - 1].id);
      if (afterPhotoId === photoId) setAfterPhotoId(next[0].id);
    }
  };

  const beforePhoto =
    progressPhotos.find((p) => p.id === beforePhotoId) ??
    progressPhotos[progressPhotos.length - 1] ??
    null;
  const afterPhoto =
    progressPhotos.find((p) => p.id === afterPhotoId) ?? progressPhotos[0] ?? null;

  const handleShareComparison = async () => {
    if (!beforePhoto || !afterPhoto) return;
    setShareStatusMsg('');
    try {
      const loadImg = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error('Could not render photo'));
          img.src = src;
        });

      const [imgBefore, imgAfter] = await Promise.all([
        loadImg(beforePhoto.dataUrl),
        loadImg(afterPhoto.dataUrl),
      ]);

      const canvas = document.createElement('canvas');
      canvas.width = 920;
      canvas.height = 680;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      // Clean white minimalist background
      ctx.fillStyle = '#F7F8FA';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Header
      ctx.fillStyle = '#111111';
      ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
      ctx.fillText('HealthNutri AI · Progress Comparison', 36, 54);

      const drawCard = (
        img: HTMLImageElement,
        x: number,
        y: number,
        w: number,
        h: number,
        tag: string,
        entry: ProgressPhotoEntry,
      ) => {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 24);
        ctx.clip();
        const imgAspect = img.width / Math.max(1, img.height);
        const boxAspect = w / h;
        let dw = w;
        let dh = h;
        let dx = x;
        let dy = y;
        if (imgAspect > boxAspect) {
          dw = h * imgAspect;
          dx = x - (dw - w) / 2;
        } else {
          dh = w / imgAspect;
          dy = y - (dh - h) / 2;
        }
        ctx.drawImage(img, dx, dy, dw, dh);

        // Bottom gradient caption bar
        const grad = ctx.createLinearGradient(0, y + h - 120, 0, y + h);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.78)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y + h - 120, w, 120);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
        ctx.fillText(`${tag} · ${formatShortDate(entry.dateKey)}`, x + 20, y + h - 46);
        if (!hideWeightInCompare && entry.weightKg) {
          ctx.fillStyle = '#34D399';
          ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
          ctx.fillText(formatWeight(entry.weightKg, weightUnit, 1), x + 20, y + h - 18);
        }
        ctx.restore();
      };

      drawCard(imgBefore, 36, 84, 412, 540, 'Before', beforePhoto);
      drawCard(imgAfter, 472, 84, 412, 540, 'After', afterPhoto);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      );
      if (!blob) throw new Error('Could not export image');

      const file = new File([blob], 'healthnutri-progress-compare.png', { type: 'image/png' });
      const navWithShare = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };
      if (navWithShare.share && navWithShare.canShare?.({ files: [file] })) {
        await navWithShare.share({
          title: 'My HealthNutri AI Progress',
          text: 'Tracking my wellness progress with HealthNutri AI.',
          files: [file],
        });
        setShareStatusMsg('Shared comparison card!');
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'healthnutri-progress-compare.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setShareStatusMsg('Saved comparison image to your device!');
      }
    } catch {
      setShareStatusMsg('Comparison card ready — saved locally.');
    }
  };

  const handleSaveBurnedCalories = (e: React.FormEvent) => {
    e.preventDefault();
    const kcal = Math.round(parseFloat(burnKcalInput));
    if (!Number.isFinite(kcal) || kcal <= 0) return;
    addBurnedCaloriesForUser(account.id, selectedDateKey || todayKey, kcal);
    setLocalRev((r) => r + 1);
    setLogBurnModalOpen(false);
  };

  // Weight Line Chart geometry
  const weightChartData = useMemo(() => {
    const values = filteredWeightEntries.map((e) => displayWeightInUnit(e.weightKg, weightUnit));
    const center = values.length > 0 ? values[values.length - 1] : displayWeightInUnit(latestWeightKg, weightUnit);
    const rawMin = values.length > 0 ? Math.min(...values) : center;
    const rawMax = values.length > 0 ? Math.max(...values) : center;
    const span = Math.max(1.0, (rawMax - rawMin) * 1.4);
    const minVal = rawMax === rawMin ? center - 0.5 : rawMin - span * 0.2;
    const maxVal = rawMax === rawMin ? center + 0.5 : rawMax + span * 0.2;
    const ticks = [0, 1, 2, 3, 4].map((i) => {
      const val = maxVal - ((maxVal - minVal) * i) / 4;
      return Math.round(val * 10) / 10;
    });

    const chartWidth = 248;
    const chartHeight = 148;
    const padTop = 10;
    const padBottom = 10;
    const usableH = chartHeight - padTop - padBottom;

    const toY = (v: number) =>
      padTop + usableH - ((v - minVal) / Math.max(0.1, maxVal - minVal)) * usableH;

    const points = filteredWeightEntries.map((entry, idx) => {
      const val = displayWeightInUnit(entry.weightKg, weightUnit);
      const x =
        filteredWeightEntries.length === 1
          ? chartWidth / 2
          : 8 + (idx / (filteredWeightEntries.length - 1)) * (chartWidth - 16);
      return {
        entry,
        val,
        x,
        y: toY(val),
      };
    });

    return { ticks, points, chartWidth, chartHeight, padTop, usableH };
  }, [filteredWeightEntries, weightUnit, latestWeightKg]);

  const activeWeightPoint =
    weightChartData.points.find((p) => p.entry.id === selectedWeightPointId) ??
    weightChartData.points[weightChartData.points.length - 1];

  // Daily Average Calories chart scaling (includes Daily Calorie Goal Line)
  const dailyGoalCalories = account.targets.dailyCalories;
  const calMaxY = useMemo(() => {
    const peak = Math.max(
      dailyGoalCalories * 1.15,
      ...caloriesSeries.days.map((d) => d.calories),
    );
    return Math.max(1600, Math.ceil(peak / 400) * 400);
  }, [caloriesSeries, dailyGoalCalories]);

  const calYTicks = [
    calMaxY,
    Math.round(calMaxY * 0.75),
    Math.round(calMaxY * 0.5),
    Math.round(calMaxY * 0.25),
    0,
  ];
  const calGoalLineTopPct = Math.max(
    4,
    Math.min(96, 100 - (dailyGoalCalories / Math.max(1, calMaxY)) * 100),
  );

  const selectedCalDay = caloriesSeries.days.find((d) => d.dateKey === selectedCalorieDayKey) ?? null;

  // Weekly Energy chart scaling (reference: 4000, 3000, 2000, 1000, 0)
  const energyMaxY = useMemo(() => {
    const peak = Math.max(
      0,
      ...energySeries.days.map((d) => Math.max(d.calories, d.burnedKcal)),
    );
    return Math.max(4000, Math.ceil(peak / 1000) * 1000);
  }, [energySeries]);

  const energyYTicks = [
    energyMaxY,
    Math.round(energyMaxY * 0.75),
    Math.round(energyMaxY * 0.5),
    Math.round(energyMaxY * 0.25),
    0,
  ];

  return (
    <div className="space-y-4 pb-32">
      {/* Page Title matching reference screenshots */}
      <div className="pt-1">
        <h1 className="font-display text-[30px] font-extrabold tracking-tight text-[#111111] leading-none">
          Progress
        </h1>
      </div>

      {/* 1. TOP 2-COLUMN STREAK & BADGES CARDS */}
      <section aria-label="Streak and badges summary" className="grid grid-cols-2 gap-3.5">
        {/* Day streak card */}
        <div className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] px-3.5 py-4 flex flex-col items-center justify-between">
          <StreakFlameGraphic count={streakCount} />
          <p className="font-display font-bold text-[15px] text-[#D97706] mt-0.5">Day streak</p>
          <div className="w-full grid grid-cols-7 gap-1 mt-3 text-center">
            {streakWeekDots.map((dot) => (
              <div key={dot.dateKey} className="flex flex-col items-center gap-1.5">
                <span
                  className={`text-[10.5px] font-semibold leading-none ${
                    dot.isToday ? 'text-[#111111]' : 'text-[#71717A]'
                  }`}
                >
                  {dot.label}
                </span>
                <span
                  aria-label={`${dot.dateKey}: ${dot.logged ? 'logged' : 'not logged'}`}
                  className={`w-[18px] h-[18px] rounded-full transition-colors ${
                    dot.logged
                      ? 'bg-[#F59E0B] shadow-[0_2px_6px_rgba(245,158,11,0.35)]'
                      : 'bg-[#D9DBE0]'
                  }`}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Badges earned card */}
        <button
          type="button"
          onClick={() => setBadgesModalOpen(true)}
          aria-label={`Badges earned: ${badgeStats.earnedCount}. Tap to view milestones`}
          className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] px-3.5 py-4 flex flex-col items-center justify-center gap-2 hover:shadow-[0_12px_28px_rgba(17,17,17,0.08)] active:scale-[0.98] transition-all"
        >
          <BadgeCrestGraphic count={badgeStats.earnedCount} />
          <div className="text-center">
            <p className="font-display font-semibold text-[14.5px] text-[#6B7280] leading-tight">
              Badges earned
            </p>
            <p className="text-[11px] font-medium text-[#9CA3AF] mt-1">
              {badgeStats.earnedCount} of {badgeStats.badges.length} unlocked
            </p>
          </div>
        </button>
      </section>

      {/* HORIZONTAL METRIC FILTER PILLS (All / BMI / Weight / Calorie Intake / Calorie Burned) */}
      <div
        role="tablist"
        aria-label="Progress metric filters"
        className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
      >
        {(
          [
            { id: 'all', label: 'All Trends' },
            { id: 'bmi', label: 'BMI' },
            { id: 'weight', label: 'Weight' },
            { id: 'calorie_intake', label: 'Calorie Intake' },
            { id: 'calorie_burned', label: 'Calorie Burned' },
          ] as const
        ).map((pill) => {
          const active = activeMetricFilter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveMetricFilter(pill.id)}
              className={`h-9 px-4 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-[#18181B] text-white shadow-xs'
                  : 'bg-white text-[#52525B] border border-black/[0.07] hover:text-[#111111]'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* 2. WEIGHT PROGRESS CHART CARD */}
      {(activeMetricFilter === 'all' || activeMetricFilter === 'weight') && (
      <section
        aria-label="Weight Progress chart"
        className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-display text-[18px] font-bold text-[#111111]">Weight Progress</h2>

          <div className="flex items-center gap-2">
            {/* % of goal pill button */}
            <button
              type="button"
              onClick={openLogWeightModal}
              aria-label="Edit goal or log weight"
              className="h-8 px-3 rounded-full bg-white border border-black/[0.09] shadow-2xs inline-flex items-center gap-1.5 text-[12px] text-[#52525B] hover:border-[#18181B] transition-colors"
            >
              <Flag className="w-3.5 h-3.5 text-[#18181B]" />
              <span className="font-bold text-[#111111] tabular-nums">{goalProgressPct}%</span>
              <span>of goal</span>
              <Pencil className="w-3 h-3 text-[#A1A1AA]" />
            </button>

            {/* kg / lbs Unit Toggle (default kg) */}
            <div
              role="group"
              aria-label="Weight unit"
              className="h-8 rounded-full bg-[#F4F5F7] p-0.5 inline-flex items-center border border-black/[0.04]"
            >
              {(['kg', 'lbs'] as const).map((unit) => {
                const active = weightUnit === unit;
                return (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setWeightUnit(unit)}
                    aria-pressed={active}
                    className={`h-7 px-2.5 rounded-full text-[11.5px] font-semibold transition-all ${
                      active
                        ? 'bg-white text-[#111111] shadow-2xs'
                        : 'text-[#71717A] hover:text-[#111111]'
                    }`}
                  >
                    {unit}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected data point pill when multiple entries exist */}
        {filteredWeightEntries.length > 1 && activeWeightPoint && (
          <div className="flex items-center justify-between text-[12px] px-3 py-1.5 rounded-xl bg-[#F7F8FA] text-[#52525B]">
            <span>{formatShortDate(activeWeightPoint.entry.dateKey)}</span>
            <span className="font-mono font-bold text-[#111111] tabular-nums">
              {activeWeightPoint.val.toFixed(1)} {weightUnit}
            </span>
          </div>
        )}

        {/* Interactive SVG Line Graph */}
        <div className="flex items-stretch gap-2 pt-1">
          {/* Y-axis ticks */}
          <div className="flex flex-col justify-between text-right pr-1 py-1 text-[13px] font-mono text-[#71717A] tabular-nums select-none shrink-0 w-[44px]">
            {weightChartData.ticks.map((tick, idx) => (
              <span key={`${tick}-${idx}`} className="leading-none">
                {tick.toFixed(1)}
              </span>
            ))}
          </div>

          {/* Chart canvas */}
          <div className="flex-1 min-w-0">
            <svg
              viewBox={`0 0 ${weightChartData.chartWidth} ${weightChartData.chartHeight}`}
              className="w-full h-[156px] overflow-visible"
              role="img"
              aria-label={`Weight trend in ${weightUnit}`}
            >
              {/* 5 horizontal dashed gridlines */}
              {[0, 1, 2, 3, 4].map((i) => {
                const y = weightChartData.padTop + (weightChartData.usableH * i) / 4;
                return (
                  <line
                    key={i}
                    x1={0}
                    y1={y}
                    x2={weightChartData.chartWidth}
                    y2={y}
                    stroke="#D4D4D8"
                    strokeWidth="1.2"
                    strokeDasharray="4 5"
                  />
                );
              })}

              {/* Baseline or Multi-point line */}
              {weightChartData.points.length === 1 ? (
                <line
                  x1={0}
                  y1={weightChartData.points[0].y}
                  x2={weightChartData.chartWidth}
                  y2={weightChartData.points[0].y}
                  stroke="#18181B"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              ) : (
                <>
                  <polyline
                    fill="none"
                    stroke="#18181B"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={weightChartData.points.map((p) => `${p.x},${p.y}`).join(' ')}
                  />
                  {weightChartData.points.map((p) => {
                    const isSelected = activeWeightPoint?.entry.id === p.entry.id;
                    return (
                      <g
                        key={p.entry.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedWeightPointId(p.entry.id)}
                      >
                        <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={isSelected ? '5' : '3.6'}
                          fill={isSelected ? '#10B981' : '#18181B'}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                      </g>
                    );
                  })}
                </>
              )}
            </svg>

            {/* Subtle X-axis dates if multiple points exist */}
            {filteredWeightEntries.length > 1 && (
              <div className="flex items-center justify-between text-[11px] text-[#71717A] mt-1 px-1 tabular-nums">
                <span>{formatShortDate(filteredWeightEntries[0].dateKey)}</span>
                <span>
                  {formatShortDate(filteredWeightEntries[filteredWeightEntries.length - 1].dateKey)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Timeframe Segmented Tabs ("90D", "6M", "1Y", "ALL") */}
        <div
          role="tablist"
          aria-label="Weight progress timeframe"
          className="grid grid-cols-4 gap-1 rounded-[16px] bg-[#F4F5F7] p-1"
        >
          {WEIGHT_TIMEFRAMES.map((tf) => {
            const active = weightTimeframe === tf;
            return (
              <button
                key={tf}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setWeightTimeframe(tf)}
                className={`h-9 rounded-[12px] text-[12.5px] font-semibold transition-all ${
                  active
                    ? 'bg-white text-[#111111] shadow-[0_2px_8px_rgba(17,17,17,0.08)]'
                    : 'text-[#52525B] hover:text-[#111111]'
                }`}
              >
                {tf}
              </button>
            );
          })}
        </div>

        {/* Motivational Soft Green Banner */}
        <div className="rounded-[14px] bg-[#ECFDF5] px-4 py-2.5 text-center">
          <p className="text-[12.5px] font-semibold text-[#15803D]">{motivationText}</p>
        </div>
      </section>
      )}

      {/* 3A. CURRENT WEIGHT CARD */}
      {(activeMetricFilter === 'all' || activeMetricFilter === 'weight') && (
      <section
        aria-label="Current Weight"
        className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] p-5 space-y-3.5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium text-[#71717A]">Current Weight</p>
            <p className="font-display text-[28px] font-extrabold text-[#111111] tabular-nums leading-tight mt-0.5">
              {formatWeight(latestWeightKg, weightUnit, 1)}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <span className="px-3 py-1 rounded-full bg-[#F3F4F6] text-[12px] font-semibold text-[#52525B] whitespace-nowrap">
              {nextWeighInLabel}
            </span>
            <button
              type="button"
              onClick={openLogWeightModal}
              className="h-8 px-3.5 rounded-full bg-[#18181B] text-white text-[12px] font-semibold inline-flex items-center gap-1 hover:bg-[#27272A] active:scale-[0.97] transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Weight</span>
            </button>
          </div>
        </div>

        {/* Start-to-Goal Progress Bar */}
        <div className="h-2.5 w-full rounded-full bg-[#ECEEF2] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#18181B] transition-all duration-500"
            style={{ width: `${Math.max(goalProgressPct, goalProgressPct > 0 ? 6 : 0)}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[12.5px]">
          <div>
            <span className="block text-[#71717A] text-[11.5px]">Start</span>
            <span className="font-semibold text-[#111111] tabular-nums">
              {formatWeight(startWeightKg, weightUnit, 1)}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[#71717A] text-[11.5px]">Goal</span>
            <span className="font-semibold text-[#111111] tabular-nums">
              {formatWeight(goalWeightKg, weightUnit, 1)}
            </span>
          </div>
        </div>
      </section>
      )}

      {/* 3B. WEIGHT CHANGES CARD */}
      {(activeMetricFilter === 'all' || activeMetricFilter === 'weight') && (
      <section
        aria-label="Weight Changes"
        className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] p-5 space-y-3.5"
      >
        <h2 className="font-display text-[18px] font-bold text-[#111111]">Weight Changes</h2>

        <div className="space-y-3">
          {weightChanges.map((row) => {
            const displayDelta =
              weightUnit === 'lbs'
                ? Math.round(row.deltaKg * 2.20462262 * 10) / 10
                : row.deltaKg;
            const formatted = `${Math.abs(displayDelta).toFixed(1)} ${weightUnit}`;
            return (
              <div
                key={row.label}
                className="grid grid-cols-[72px_1fr_auto] items-center gap-3 text-[13.5px]"
              >
                <span className="font-medium text-[#52525B]">{row.label}</span>

                <div className="flex items-center">
                  <span
                    className={`h-[3px] w-7 rounded-full ${
                      row.direction === 'down'
                        ? 'bg-[#10B981]'
                        : row.direction === 'up'
                          ? 'bg-[#F59E0B]'
                          : 'bg-[#6088F0]'
                    }`}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 tabular-nums">
                  <span className="font-bold text-[#111111]">{formatted}</span>
                  {row.direction === 'none' && (
                    <span className="inline-flex items-center gap-1 text-[#71717A] text-[13px] min-w-[86px] justify-end">
                      <ArrowRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                      <span>No change</span>
                    </span>
                  )}
                  {row.direction === 'down' && (
                    <span className="inline-flex items-center gap-1 text-[#059669] text-[13px] font-semibold min-w-[86px] justify-end">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      <span>Decreased</span>
                    </span>
                  )}
                  {row.direction === 'up' && (
                    <span className="inline-flex items-center gap-1 text-[#D97706] text-[13px] font-semibold min-w-[86px] justify-end">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>Increased</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* 4. PROGRESS PHOTOS CARD */}
      {(activeMetricFilter === 'all' || activeMetricFilter === 'weight') && (
      <section
        aria-label="Progress Photos"
        className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-[18px] font-bold text-[#111111]">Progress Photos</h2>
              <span
                data-testid="progress-photos-quota-pill"
                className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[10.5px] font-semibold text-[#374151] tabular-nums"
              >
                {photoQuota.isUnlimited
                  ? 'Unlimited'
                  : `${progressPhotos.length}/${photoQuota.limit} photos`}
              </span>
            </div>
            <p className="text-[11.5px] text-[#71717A]">Body transformation &amp; skin wellness</p>
          </div>
          {progressPhotos.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openCompareModalForPhoto()}
                className="h-8 px-3 rounded-full bg-[#18181B] text-white text-[12px] font-semibold inline-flex items-center gap-1 hover:bg-[#27272A]"
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>Compare</span>
              </button>
              <button
                type="button"
                onClick={openUploadPhotoModal}
                className="h-8 px-3 rounded-full border border-black/[0.12] bg-white text-[12px] font-semibold text-[#111111] inline-flex items-center gap-1 hover:border-[#18181B]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          )}
        </div>

        {photoError && (
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2.5 flex items-center justify-between gap-2">
            <p className="text-[12px] font-medium text-[#DC2626] leading-snug">
              {photoError}
            </p>
            <button
              type="button"
              onClick={onOpenPricing}
              className="h-7 px-3 rounded-full bg-[#111827] text-white text-[11px] font-semibold shrink-0"
            >
              Upgrade
            </button>
          </div>
        )}

        {progressPhotos.length === 0 ? (
          <div className="flex items-center gap-4">
            <ProgressPhotoPlaceholderIcon />
            <div className="flex-1 min-w-0 space-y-3">
              <p className="text-[13.5px] text-[#71717A] leading-snug">
                Track weight loss/gain physique or face &amp; skin progress privately.
              </p>
              <button
                type="button"
                onClick={openUploadPhotoModal}
                className="h-10 px-4 rounded-full bg-white border border-black/[0.14] text-[#111111] text-[13px] font-semibold inline-flex items-center gap-1.5 shadow-2xs hover:border-[#18181B] active:scale-[0.98] transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Progress Photo</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Inline Before vs After Side-by-Side Compare Summary Card when >= 2 photos exist */}
            {progressPhotos.length >= 2 && beforePhoto && afterPhoto && (() => {
              const delta = computeProgressPhotoDelta(
                beforePhoto.weightKg,
                afterPhoto.weightKg,
                weightUnit,
              );
              const beforeBadge = getProgressCategoryBadge(
                beforePhoto.category,
                beforePhoto.photoSubject,
              );
              const afterBadge = getProgressCategoryBadge(
                afterPhoto.category,
                afterPhoto.photoSubject,
              );
              return (
                <div
                  data-testid="inline-before-after-card"
                  className="rounded-[20px] bg-[#F8F9FA] border border-black/[0.06] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold text-[#111111]">
                      Before vs After Compare
                    </span>
                    {!hideWeightInCompare && delta && (
                      <span
                        data-testid="inline-weight-delta-badge"
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums ${
                          delta.direction === 'loss'
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : delta.direction === 'gain'
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : 'bg-[#ECEEF2] text-[#52525B]'
                        }`}
                      >
                        {delta.formatted}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCompareModalForPhoto()}
                    className="w-full grid grid-cols-2 gap-2 text-left"
                  >
                    {[
                      { label: 'Before', entry: beforePhoto, badge: beforeBadge.shortBadge },
                      { label: 'After', entry: afterPhoto, badge: afterBadge.shortBadge },
                    ].map(({ label, entry, badge }) => (
                      <div
                        key={label}
                        className="relative rounded-[14px] overflow-hidden aspect-[3/3.6] bg-[#18181B]"
                      >
                        <img
                          src={entry.dataUrl}
                          alt={`${label} comparison preview`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[9.5px] font-bold">
                          {label}
                        </span>
                        <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-white/90 text-[#111111] text-[9.5px] font-bold">
                          {badge}
                        </span>
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-2">
                          <span className="block text-[10px] font-semibold text-white">
                            {formatShortDate(entry.dateKey)}
                          </span>
                          {!hideWeightInCompare && entry.weightKg && (
                            <span className="block text-[10px] font-mono text-[#34D399] font-semibold">
                              {formatWeight(entry.weightKg, weightUnit, 1)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </button>
                </div>
              );
            })()}

            <div className="grid grid-cols-3 gap-2.5">
              {progressPhotos.map((photo) => {
                const badge = getProgressCategoryBadge(photo.category, photo.photoSubject);
                return (
                  <div
                    key={photo.id}
                    className="relative group rounded-[16px] overflow-hidden bg-[#F4F5F7] aspect-[3/4] border border-black/[0.06]"
                  >
                    <button
                      type="button"
                      onClick={() => openCompareModalForPhoto(photo)}
                      className="w-full h-full block"
                      aria-label={`Compare progress photo from ${photo.dateKey}`}
                    >
                      <img
                        src={photo.dataUrl}
                        alt={`Progress photo on ${photo.dateKey}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-white/90 text-[#111111] text-[9px] font-bold shadow-2xs">
                        {badge.shortBadge}
                      </span>
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2 text-left">
                        <span className="block text-[10.5px] font-semibold text-white leading-tight">
                          {formatShortDate(photo.dateKey)}
                        </span>
                        {photo.weightKg && !hideWeightInCompare && (
                          <span className="block text-[10px] font-mono text-white/85 tabular-nums">
                            {formatWeight(photo.weightKg, weightUnit, 1)}
                          </span>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(photo.id)}
                      aria-label={`Delete photo from ${photo.dateKey}`}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-[#DC2626] transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
      )}

      {/* 5A. DAILY AVERAGE CALORIES STACKED MACRO BAR CHART (Visualize Calorie Trends) */}
      {(activeMetricFilter === 'all' || activeMetricFilter === 'calorie_intake') && (
      <section
        aria-label="Daily Average Calories"
        className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-[18px] font-bold text-[#111111]">
              Daily Average Calories
            </h2>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-[28px] font-extrabold text-[#111111] tabular-nums leading-none">
                {caloriesSeries.dailyAverageCalories.toLocaleString('en-IN')}
              </span>
              <span className="text-[13.5px] font-medium text-[#71717A]">cals</span>
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span
              data-testid="analytics-calories-window-badge"
              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold inline-flex items-center gap-1 tabular-nums ${
                analyticsStatus.isBlurred
                  ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                  : analyticsStatus.isUnlimited
                    ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                    : 'bg-[#F8F9FA] text-[#374151] border border-[#E5E7EB]'
              }`}
            >
              <Clock className="w-3 h-3 shrink-0" />
              <span>{analyticsStatus.badgeText}</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] border border-black/[0.06] text-[10.5px] font-mono font-semibold text-[#3F3F46] tabular-nums whitespace-nowrap">
              Goal {dailyGoalCalories} kcal
            </span>
          </div>
        </div>

        <div className="relative">
          <div
            className={`space-y-4 transition-all duration-300 ${
              analyticsStatus.isBlurred ? 'blur-sm pointer-events-none select-none opacity-60' : ''
            }`}
          >
            {selectedCalDay && selectedCalDay.calories > 0 && (
              <div className="rounded-xl bg-[#F7F8FA] px-3 py-2 flex items-center justify-between text-[12px] tabular-nums">
                <span className="font-semibold text-[#111111]">
                  {selectedCalDay.dayShort} · {selectedCalDay.calories} kcal
                </span>
                <span className="font-mono text-[#52525B]">
                  C {selectedCalDay.carbsG}g · P {selectedCalDay.proteinG}g · F {selectedCalDay.fatsG}g
                </span>
              </div>
            )}

            {/* Stacked Macro Bar Chart (Sun -> Sat) with Daily Calorie Goal Line */}
            <div className="flex items-stretch gap-2.5 pt-1">
              <div className="flex flex-col justify-between text-right py-1 text-[12px] font-mono text-[#71717A] tabular-nums w-[38px] shrink-0 h-[156px]">
                {calYTicks.map((t, i) => (
                  <span key={`${t}-${i}`} className="leading-none">
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex-1 min-w-0">
                <div className="relative h-[156px]">
                  {/* 5 horizontal dashed gridlines */}
                  {[0, 25, 50, 75, 100].map((pct) => (
                    <div
                      key={pct}
                      aria-hidden="true"
                      className="absolute inset-x-0 border-t border-dashed border-[#E4E4E7]"
                      style={{ top: `${pct}%` }}
                    />
                  ))}

                  {/* Daily Calorie Goal Horizontal Line */}
                  <div
                    aria-label={`Daily calorie goal line at ${dailyGoalCalories} kcal`}
                    className="absolute inset-x-0 border-t-[1.8px] border-dashed border-[#18181B]/75 z-20 pointer-events-none flex justify-end"
                    style={{ top: `${calGoalLineTopPct}%` }}
                  >
                    <span className="-mt-4 px-1.5 py-0.5 rounded bg-[#18181B] text-white text-[9.5px] font-mono font-bold tabular-nums">
                      Goal {dailyGoalCalories}
                    </span>
                  </div>

                  {/* 7 Sun-Sat stacked macro columns (Carb Yellow, Protein Green, Fat Orange) */}
                  <div className="relative z-10 h-full grid grid-cols-7 gap-2 items-end px-1">
                    {caloriesSeries.days.map((day) => {
                      const totalPct = calMaxY > 0 ? Math.min(100, (day.calories / calMaxY) * 100) : 0;
                      const cPct = calMaxY > 0 ? (day.carbsKcal / calMaxY) * 100 : 0;
                      const pPct = calMaxY > 0 ? (day.proteinKcal / calMaxY) * 100 : 0;
                      const fPct = calMaxY > 0 ? (day.fatsKcal / calMaxY) * 100 : 0;
                      const isSelected = selectedCalorieDayKey === day.dateKey;

                      return (
                        <button
                          key={day.dateKey}
                          type="button"
                          onClick={() =>
                            setSelectedCalorieDayKey(isSelected ? null : day.dateKey)
                          }
                          aria-label={`${day.dayShort}: ${day.calories} calories`}
                          className="h-full flex flex-col justify-end items-center group focus:outline-none"
                        >
                          {totalPct > 0 && (
                            <div
                              className={`w-5.5 rounded-t-[8px] overflow-hidden flex flex-col-reverse transition-all ${
                                isSelected ? 'ring-2 ring-[#18181B] ring-offset-1' : ''
                              }`}
                              style={{ height: `${Math.max(8, totalPct)}%` }}
                            >
                              <div
                                style={{ height: `${(cPct / Math.max(1, totalPct)) * 100}%` }}
                                className="bg-[#FACC15]"
                              />
                              <div
                                style={{ height: `${(pPct / Math.max(1, totalPct)) * 100}%` }}
                                className="bg-[#22C55E]"
                              />
                              <div
                                style={{ height: `${(fPct / Math.max(1, totalPct)) * 100}%` }}
                                className="bg-[#FB923C]"
                              />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sun..Sat Labels */}
                <div className="grid grid-cols-7 gap-1 text-center mt-2.5 text-[12.5px] font-medium text-[#71717A]">
                  {caloriesSeries.days.map((d) => (
                    <span key={d.dateKey}>{d.dayShort}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Carb (Yellow) / Protein (Green) / Fat (Orange) Legend */}
            <div className="flex items-center justify-center gap-6 pt-1 text-[12.5px] font-semibold text-[#111111]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FACC15]" />
                <span>Carb</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                <span>Protein</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FB923C]" />
                <span>Fat</span>
              </span>
            </div>

            {/* Week Filter Tabs */}
            <div
              role="tablist"
              aria-label="Daily average calories week filter"
              className="grid grid-cols-4 gap-1 rounded-[16px] bg-[#F4F5F7] p-1"
            >
              {WEEK_TABS.map((tab) => {
                const active = caloriesWeekOffset === tab.offset;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCaloriesWeekOffset(tab.offset);
                      setSelectedCalorieDayKey(null);
                    }}
                    className={`h-9 rounded-[12px] text-[12px] font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#111111] shadow-[0_2px_8px_rgba(17,17,17,0.08)]'
                        : 'text-[#52525B] hover:text-[#111111]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {analyticsStatus.isBlurred && (
            <div
              data-testid="analytics-calories-blur-overlay"
              style={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
              className="absolute inset-0 z-30 bg-white/60 rounded-[18px] flex items-center justify-center p-2"
            >
              <div className="w-full max-w-[270px] rounded-[20px] bg-white/95 border border-[#E5E7EB] shadow-[0_12px_30px_rgba(17,17,17,0.12)] p-4 text-center space-y-2.5">
                <span className="w-9 h-9 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
                  <Lock className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-display font-bold text-[14px] text-[#111827]">
                    Daily viewing time ended
                  </p>
                  <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-snug">
                    {analyticsStatus.expiresDescription}. Upgrade to Pro or Elite for 24/7 no-blur analytics.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="w-full h-9 rounded-full bg-[#111827] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#1F2937]"
                >
                  <Crown className="w-3.5 h-3.5 text-[#FBBF24]" />
                  <span>Unlock 24/7 Analytics</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
      )}

      {/* 5B. WEEKLY ENERGY CHART CARD */}
      {(activeMetricFilter === 'all' || activeMetricFilter === 'calorie_burned') && (
      <section
        aria-label="Weekly Energy"
        className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <h2 className="font-display text-[18px] font-bold text-[#111111]">Weekly Energy</h2>
            <span
              data-testid="analytics-energy-window-badge"
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 tabular-nums ${
                analyticsStatus.isBlurred
                  ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                  : analyticsStatus.isUnlimited
                    ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                    : 'bg-[#F8F9FA] text-[#374151] border border-[#E5E7EB]'
              }`}
            >
              <Clock className="w-2.5 h-2.5 shrink-0" />
              <span>{analyticsStatus.badgeText}</span>
            </span>
          </div>
          <button
            type="button"
            disabled={analyticsStatus.isBlurred}
            onClick={() => setLogBurnModalOpen(true)}
            className="h-7 px-3 rounded-full bg-[#F4F5F7] text-[#111111] text-[11.5px] font-semibold inline-flex items-center gap-1 hover:bg-[#E5E7EB] disabled:opacity-45 shrink-0"
          >
            <Dumbbell className="w-3 h-3 text-[#10B981]" />
            <span>+ Log Burn</span>
          </button>
        </div>

        <div className="relative">
          <div
            className={`space-y-4 transition-all duration-300 ${
              analyticsStatus.isBlurred ? 'blur-sm pointer-events-none select-none opacity-60' : ''
            }`}
          >
            {/* 3-Column KPI Header: Consumed / Burned / Energy */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="block text-[12px] font-medium text-[#71717A]">Consumed</span>
                <p className="mt-0.5 flex items-baseline gap-1">
                  <span className="font-display text-[20px] font-extrabold text-[#111111] tabular-nums">
                    {energySeries.totalConsumed.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11.5px] text-[#71717A]">cals</span>
                </p>
              </div>
              <div>
                <span className="block text-[12px] font-medium text-[#71717A]">Burned</span>
                <p className="mt-0.5 flex items-baseline gap-1">
                  <span className="font-display text-[20px] font-extrabold text-[#111111] tabular-nums">
                    {energySeries.totalBurned.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11.5px] text-[#71717A]">cals</span>
                </p>
              </div>
              <div>
                <span className="block text-[12px] font-medium text-[#71717A]">Energy</span>
                <p className="mt-0.5 flex items-baseline gap-1">
                  <span className="font-display text-[20px] font-extrabold text-[#111111] tabular-nums">
                    {energySeries.netEnergy.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11.5px] text-[#71717A]">cals</span>
                </p>
              </div>
            </div>

            {/* Grouped Consumed vs Burned Chart */}
            <div className="flex items-stretch gap-2.5 pt-1">
              <div className="flex flex-col justify-between text-right py-1 text-[12.5px] font-mono text-[#71717A] tabular-nums w-[40px] shrink-0 h-[142px]">
                {energyYTicks.map((t, i) => (
                  <span key={`${t}-${i}`} className="leading-none">
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex-1 min-w-0">
                <div className="relative h-[142px]">
                  {[0, 25, 50, 75, 100].map((pct) => (
                    <div
                      key={pct}
                      aria-hidden="true"
                      className="absolute inset-x-0 border-t border-dashed border-[#D4D4D8]"
                      style={{ top: `${pct}%` }}
                    />
                  ))}

                  <div className="relative z-10 h-full grid grid-cols-7 gap-1.5 items-end px-0.5">
                    {energySeries.days.map((day) => {
                      const consumedPct = Math.min(100, (day.calories / energyMaxY) * 100);
                      const burnedPct = Math.min(100, (day.burnedKcal / energyMaxY) * 100);
                      return (
                        <div
                          key={day.dateKey}
                          className="h-full flex items-end justify-center gap-[3px]"
                          title={`${day.dayShort}: ${day.calories} consumed, ${day.burnedKcal} burned`}
                        >
                          {consumedPct > 0 && (
                            <div
                              className="w-2.5 rounded-t-[5px] bg-[#E6A26E] transition-all"
                              style={{ height: `${Math.max(5, consumedPct)}%` }}
                            />
                          )}
                          {burnedPct > 0 && (
                            <div
                              className="w-2.5 rounded-t-[5px] bg-[#5CD685] transition-all"
                              style={{ height: `${Math.max(5, burnedPct)}%` }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center mt-2.5 text-[12.5px] font-medium text-[#71717A]">
                  {energySeries.days.map((d) => (
                    <span key={d.dateKey}>{d.dayShort}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Consumed / Burned Legend */}
            <div className="flex items-center justify-center gap-7 text-[12.5px] font-medium text-[#52525B]">
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E6A26E]" />
                <span>Consumed</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5CD685]" />
                <span>Burned</span>
              </span>
            </div>

            {/* Week Filter Tabs */}
            <div
              role="tablist"
              aria-label="Weekly energy week filter"
              className="grid grid-cols-4 gap-1 rounded-[16px] bg-[#F4F5F7] p-1"
            >
              {WEEK_TABS.map((tab) => {
                const active = energyWeekOffset === tab.offset;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setEnergyWeekOffset(tab.offset)}
                    className={`h-9 rounded-[12px] text-[12px] font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#111111] shadow-[0_2px_8px_rgba(17,17,17,0.08)]'
                        : 'text-[#52525B] hover:text-[#111111]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {analyticsStatus.isBlurred && (
            <div
              data-testid="analytics-energy-blur-overlay"
              style={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
              className="absolute inset-0 z-20 bg-white/60 rounded-[18px] flex items-center justify-center p-2"
            >
              <div className="w-full max-w-[270px] rounded-[20px] bg-white/95 border border-[#E5E7EB] shadow-[0_12px_30px_rgba(17,17,17,0.12)] p-4 text-center space-y-2.5">
                <span className="w-9 h-9 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
                  <Lock className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-display font-bold text-[14px] text-[#111827]">
                    Daily viewing time ended
                  </p>
                  <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-snug">
                    {analyticsStatus.expiresDescription}. Upgrade to Pro or Elite for 24/7 no-blur access.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="w-full h-9 rounded-full bg-[#111827] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#1F2937]"
                >
                  <Crown className="w-3.5 h-3.5 text-[#FBBF24]" />
                  <span>Unlock 24/7 Analytics</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
      )}

      {/* 5C. EXPENDITURE CHANGES CARD */}
      {(activeMetricFilter === 'all' || activeMetricFilter === 'calorie_burned') && (
      <section
        aria-label="Expenditure Changes"
        className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] p-5 space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-display text-[18px] font-bold text-[#111111]">Expenditure Changes</h2>
          <span
            data-testid="analytics-expenditure-window-badge"
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 tabular-nums ${
              analyticsStatus.isBlurred
                ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                : analyticsStatus.isUnlimited
                  ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                  : 'bg-[#F8F9FA] text-[#374151] border border-[#E5E7EB]'
            }`}
          >
            <Clock className="w-2.5 h-2.5 shrink-0" />
            <span>{analyticsStatus.badgeText}</span>
          </span>
        </div>

        <div className="relative">
          <div
            className={`space-y-3 transition-all duration-300 ${
              analyticsStatus.isBlurred ? 'blur-sm pointer-events-none select-none opacity-60' : ''
            }`}
          >
            {expenditureChanges.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[72px_1fr_auto] items-center gap-3 text-[13.5px]"
              >
                <span className="font-medium text-[#52525B]">{row.label}</span>
                <div className="flex items-center">
                  <span className="h-[3px] w-7 rounded-full bg-[#E6A26E]" />
                </div>
                <div className="flex items-center justify-end gap-2 tabular-nums">
                  <span className="font-bold text-[#111111]">
                    {Math.abs(row.deltaKcal).toFixed(1)} Kcal
                  </span>
                  {row.direction === 'none' && (
                    <span className="inline-flex items-center gap-1 text-[#71717A] text-[13px] min-w-[86px] justify-end">
                      <ArrowRight className="w-3.5 h-3.5 text-[#E6A26E]" />
                      <span>No change</span>
                    </span>
                  )}
                  {row.direction === 'up' && (
                    <span className="inline-flex items-center gap-1 text-[#059669] text-[13px] font-semibold min-w-[86px] justify-end">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>Higher</span>
                    </span>
                  )}
                  {row.direction === 'down' && (
                    <span className="inline-flex items-center gap-1 text-[#D97706] text-[13px] font-semibold min-w-[86px] justify-end">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      <span>Lower</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {analyticsStatus.isBlurred && (
            <div
              data-testid="analytics-expenditure-blur-overlay"
              style={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
              className="absolute inset-0 z-10 bg-white/60 rounded-[18px] flex items-center justify-center p-1"
            >
              <div className="w-full max-w-[270px] rounded-[18px] bg-white/95 border border-[#E5E7EB] shadow-[0_10px_28px_rgba(17,17,17,0.12)] px-4 py-3 text-center space-y-2">
                <p className="font-display font-bold text-[13.5px] text-[#111827] inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#DC2626]" />
                  <span>Daily viewing time ended</span>
                </p>
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="w-full h-8 rounded-full bg-[#111827] text-white text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#1F2937]"
                >
                  <Crown className="w-3 h-3 text-[#FBBF24]" />
                  <span>Unlock 24/7 Analytics</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
      )}

      {/* 6. YOUR BMI CARD */}
      {(activeMetricFilter === 'all' || activeMetricFilter === 'bmi') && (
      <section
        aria-label="Your BMI"
        className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-[19px] font-bold text-[#111111]">Your BMI</h2>
            <span
              data-testid="analytics-bmi-window-badge"
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 tabular-nums ${
                analyticsStatus.isBlurred
                  ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                  : analyticsStatus.isUnlimited
                    ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                    : 'bg-[#F8F9FA] text-[#374151] border border-[#E5E7EB]'
              }`}
            >
              <Clock className="w-2.5 h-2.5 shrink-0" />
              <span>{analyticsStatus.badgeText}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBmiHelpOpen(true)}
            aria-label="Explain BMI calculation"
            className="w-8 h-8 rounded-full text-[#3F3F46] hover:bg-[#F3F4F6] flex items-center justify-center transition-colors"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <div
            className={`space-y-4 transition-all duration-300 ${
              analyticsStatus.isBlurred ? 'blur-sm pointer-events-none select-none opacity-60' : ''
            }`}
          >
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-display text-[32px] font-extrabold text-[#111111] tabular-nums leading-none">
                {liveBmi.bmi.toFixed(2)}
              </span>
              <span className="text-[14px] text-[#52525B]">Your weight is</span>
              <span
                className="px-3 py-1 rounded-full text-[12.5px] font-bold leading-none"
                style={{ backgroundColor: liveBmi.badgeBg, color: liveBmi.badgeText }}
              >
                {liveBmi.status}
              </span>
            </div>

            {/* Multi-color Spectrum Bar with Active Vertical Marker */}
            <div className="relative pt-2 pb-1">
              <div
                className="h-[10px] w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #0EA5E9 0%, #10B981 28%, #22C55E 48%, #FACC15 65%, #F97316 82%, #EF4444 100%)',
                }}
              />
              <div
                aria-label={`BMI marker at ${liveBmi.bmi.toFixed(2)}`}
                className="absolute top-0.5 -translate-x-1/2 w-[3.5px] h-[22px] rounded-full bg-[#18181B] shadow-xs transition-all duration-500"
                style={{ left: `${liveBmi.markerPercent}%` }}
              />
            </div>

            {/* 4-Category Spectrum Legend */}
            <div className="flex items-center justify-between gap-1 pt-0.5 text-[11px] text-[#52525B] whitespace-nowrap">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0EA5E9] shrink-0" />
                <span>Underweight</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] shrink-0" />
                <span>Healthy</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shrink-0" />
                <span>Overweight</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] shrink-0" />
                <span>Obese</span>
              </span>
            </div>
          </div>

          {analyticsStatus.isBlurred && (
            <div
              data-testid="analytics-bmi-blur-overlay"
              style={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
              className="absolute inset-0 z-10 bg-white/60 rounded-[18px] flex items-center justify-center p-1"
            >
              <div className="w-full max-w-[270px] rounded-[18px] bg-white/95 border border-[#E5E7EB] shadow-[0_10px_28px_rgba(17,17,17,0.12)] px-4 py-3 text-center space-y-2">
                <p className="font-display font-bold text-[13.5px] text-[#111827] inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#DC2626]" />
                  <span>Daily viewing time ended</span>
                </p>
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="w-full h-8 rounded-full bg-[#111827] text-white text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#1F2937]"
                >
                  <Crown className="w-3 h-3 text-[#FBBF24]" />
                  <span>Unlock 24/7 Analytics</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
      )}

      {/* MODAL 1: LOG WEIGHT & GOAL UPDATE */}
      {logWeightModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-weight-title"
        >
          <form
            onSubmit={handleSaveWeightLog}
            className="w-full max-w-[390px] bg-white rounded-[28px] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                  <Scale className="w-5 h-5" />
                </span>
                <div>
                  <h2 id="log-weight-title" className="font-display text-[19px] font-bold text-[#111111]">
                    Log Weight
                  </h2>
                  <p className="text-[12px] text-[#71717A]">Updates your trend chart &amp; BMI live</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLogWeightModalOpen(false)}
                aria-label="Close Log Weight modal"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-[12.5px] font-semibold text-[#3F3F46]">
                  Weight ({weightUnit})
                </span>
                <input
                  type="number"
                  step="0.1"
                  min={weightUnit === 'kg' ? 25 : 55}
                  max={weightUnit === 'kg' ? 250 : 550}
                  required
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full h-12 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-4 font-display font-bold text-[18px] text-[#111111] focus:outline-none focus:border-[#18181B]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#3F3F46]">Date</span>
                  <input
                    type="date"
                    value={weightDateInput}
                    max={todayKey}
                    onChange={(e) => setWeightDateInput(e.target.value)}
                    className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3 text-[13px] font-medium text-[#111111] focus:outline-none focus:border-[#18181B]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#3F3F46]">
                    Goal ({weightUnit})
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min={weightUnit === 'kg' ? 30 : 65}
                    max={weightUnit === 'kg' ? 220 : 485}
                    value={goalWeightInput}
                    onChange={(e) => setGoalWeightInput(e.target.value)}
                    className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3 font-mono font-semibold text-[14px] text-[#111111] focus:outline-none focus:border-[#18181B]"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[15px] hover:bg-[#27272A] transition-colors"
            >
              Save Weight Entry
            </button>
          </form>
        </div>
      )}

      {/* MODAL 2: MILESTONE BADGES SHEET */}
      {badgesModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="badges-modal-title"
        >
          <div className="w-full max-w-[390px] bg-white rounded-[28px] p-6 shadow-2xl space-y-4 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-full bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </span>
                <div>
                  <h2 id="badges-modal-title" className="font-display text-[19px] font-bold text-[#111111]">
                    Milestones &amp; Badges
                  </h2>
                  <p className="text-[12px] text-[#71717A]">
                    {badgeStats.earnedCount} of {badgeStats.badges.length} earned
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBadgesModalOpen(false)}
                aria-label="Close badges modal"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {badgeStats.badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`rounded-2xl p-3.5 border flex items-center gap-3 ${
                    badge.unlocked
                      ? 'bg-[#ECFDF5]/65 border-[#A7F3D0]'
                      : 'bg-[#F7F8FA] border-black/[0.05]'
                  }`}
                >
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: badge.unlocked ? `${badge.accentColor}22` : '#E5E7EB',
                      color: badge.unlocked ? badge.accentColor : '#71717A',
                    }}
                  >
                    {badge.unlocked ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-bold text-[14px] text-[#111111]">
                      {badge.title}
                    </p>
                    <p className="text-[12px] text-[#52525B] leading-snug">{badge.description}</p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                      badge.unlocked
                        ? 'bg-[#10B981] text-white'
                        : 'bg-white text-[#71717A] border border-black/[0.06]'
                    }`}
                  >
                    {badge.progressText}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: BMI EXPLANATION POPUP */}
      {bmiHelpOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bmi-help-title"
        >
          <div className="w-full max-w-[390px] bg-white rounded-[28px] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="bmi-help-title" className="font-display text-[19px] font-bold text-[#111111]">
                Understanding Your BMI
              </h2>
              <button
                type="button"
                onClick={() => setBmiHelpOpen(false)}
                aria-label="Close BMI explanation"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[13.5px] text-[#52525B] leading-relaxed">
              Body Mass Index (BMI) estimates body mass relative to height using{' '}
              <strong className="text-[#111111]">weight (kg) ÷ height (m)²</strong>. Based on your
              height ({account.onboarding.heightCm} cm) and latest weight ({latestWeightKg} kg),
              your BMI is <strong className="text-[#111111]">{liveBmi.bmi.toFixed(2)}</strong>.
            </p>

            <div className="rounded-2xl bg-[#F7F8FA] p-3.5 space-y-2 text-[13px]">
              <div className="flex justify-between">
                <span className="font-semibold text-[#0EA5E9]">Underweight</span>
                <span className="font-mono text-[#52525B]">Below 18.5</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#16A34A]">Healthy</span>
                <span className="font-mono text-[#52525B]">18.5 – 24.9</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#D97706]">Overweight</span>
                <span className="font-mono text-[#52525B]">25.0 – 29.9</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#DC2626]">Obese</span>
                <span className="font-mono text-[#52525B]">30.0 &amp; above</span>
              </div>
            </div>

            <p className="text-[12px] text-[#71717A] leading-relaxed">
              Note: BMI is a general screening guide and does not directly distinguish between lean
              muscle mass and body fat. For Indian adults, waist circumference and regular physical
              activity are also important wellness markers.
            </p>

            <button
              type="button"
              onClick={() => setBmiHelpOpen(false)}
              className="w-full h-11 rounded-full bg-[#18181B] text-white font-semibold text-[14px]"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* MODAL 4: LOG WORKOUT / BURNED CALORIES */}
      {logBurnModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-burn-title"
        >
          <form
            onSubmit={handleSaveBurnedCalories}
            className="w-full max-w-[380px] bg-white rounded-[28px] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="log-burn-title" className="font-display text-[19px] font-bold text-[#111111]">
                Log Active Burn
              </h2>
              <button
                type="button"
                onClick={() => setLogBurnModalOpen(false)}
                aria-label="Close Log Burn modal"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: '30m Walk (+150)', val: '150' },
                { label: '45m Yoga (+180)', val: '180' },
                { label: 'Gym Session (+320)', val: '320' },
                { label: '5km Run (+400)', val: '400' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setBurnKcalInput(preset.val)}
                  className="px-3 py-1.5 rounded-full bg-[#F4F5F7] text-[12px] font-semibold text-[#111111] hover:bg-[#E5E7EB]"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <label className="block space-y-1">
              <span className="text-[12.5px] font-semibold text-[#3F3F46]">
                Calories Burned (kcal)
              </span>
              <input
                type="number"
                min={10}
                max={3000}
                required
                value={burnKcalInput}
                onChange={(e) => setBurnKcalInput(e.target.value)}
                className="w-full h-12 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-4 font-display font-bold text-[18px] text-[#111111]"
              />
            </label>

            <button
              type="submit"
              className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[15px]"
            >
              Add to Weekly Energy
            </button>
          </form>
        </div>
      )}

      {/* MODAL 5: FULL-SCREEN SIDE-BY-SIDE PROGRESS PHOTO COMPARISON ("Watch the Change") */}
      {compareModalOpen && beforePhoto && afterPhoto && (
        <div
          className="fixed inset-0 z-50 bg-[#ECEEF2]/95 flex justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-photos-title"
        >
          <div className="w-full max-w-[430px] h-full app-ambient-bg flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-black/[0.06]">
            {/* Header */}
            <header className="px-5 pt-5 pb-3 flex items-center justify-between gap-2 bg-[#F7F8FA]/85 backdrop-blur-md shrink-0">
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                aria-label="Back to Progress"
                className="w-10 h-10 rounded-full bg-white shadow-xs border border-black/[0.06] flex items-center justify-center text-[#111111]"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="text-center">
                <h2
                  id="compare-photos-title"
                  className="font-display text-[18px] font-bold text-[#111111] leading-tight"
                >
                  Compare
                </h2>
                <p className="text-[11px] font-medium text-[#71717A]">Watch the Change</p>
              </div>
              <button
                type="button"
                onClick={openUploadPhotoModal}
                aria-label="Upload another progress photo"
                className="w-10 h-10 rounded-full bg-white shadow-xs border border-black/[0.06] flex items-center justify-center text-[#111111]"
              >
                <Camera className="w-4 h-4" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-4">
              {/* Automatic Weight Difference Banner */}
              {!hideWeightInCompare && (() => {
                const delta = computeProgressPhotoDelta(
                  beforePhoto.weightKg,
                  afterPhoto.weightKg,
                  weightUnit,
                );
                if (!delta) return null;
                return (
                  <div
                    data-testid="compare-weight-delta-banner"
                    className="rounded-2xl bg-white border border-black/[0.06] px-4 py-2.5 flex items-center justify-between gap-2 shadow-2xs"
                  >
                    <span className="text-[12.5px] font-semibold text-[#52525B]">
                      Weight Change (Before → After)
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[12px] font-mono font-bold tabular-nums ${
                        delta.direction === 'loss'
                          ? 'bg-[#ECFDF5] text-[#059669]'
                          : delta.direction === 'gain'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#ECEEF2] text-[#52525B]'
                      }`}
                    >
                      {delta.formatted}
                    </span>
                  </div>
                );
              })()}

              {/* Side-by-Side Before & After Cards */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                {(
                  [
                    { slot: 'before' as const, label: 'Before', entry: beforePhoto },
                    { slot: 'after' as const, label: 'After', entry: afterPhoto },
                  ]
                ).map(({ slot, label, entry }) => {
                  const isActiveSlot = activeCompareSlot === slot;
                  const catBadge = getProgressCategoryBadge(entry.category, entry.photoSubject);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setActiveCompareSlot(slot)}
                      className={`relative rounded-[22px] overflow-hidden aspect-[3/4.2] bg-[#18181B] text-left transition-all ${
                        isActiveSlot
                          ? 'ring-[2.5px] ring-[#18181B] ring-offset-2 shadow-lg'
                          : 'border border-black/[0.08] opacity-95'
                      }`}
                    >
                      <img
                        src={entry.dataUrl}
                        alt={`${label} progress photo from ${entry.dateKey}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-white text-[10.5px] font-semibold">
                        {label}
                      </span>
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/90 text-[#111111] text-[10px] font-bold">
                        {catBadge.shortBadge}
                      </span>
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3 space-y-0.5">
                        <span className="block text-[12px] font-bold text-white leading-tight">
                          {formatShortDate(entry.dateKey)}
                        </span>
                        {!hideWeightInCompare && entry.weightKg && (
                          <span className="block text-[11.5px] font-mono font-semibold text-[#34D399] tabular-nums">
                            {formatWeight(entry.weightKg, weightUnit, 1)}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* "Hide weight" Toggle Switch */}
              <div className="rounded-[20px] bg-white border border-black/[0.05] shadow-[0_6px_18px_rgba(17,17,17,0.04)] px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-display font-bold text-[14.5px] text-[#111111]">
                    Hide weight
                  </p>
                  <p className="text-[11.5px] text-[#71717A]">
                    Keep weight badges private before sharing
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hideWeightInCompare}
                  aria-label="Hide weight on comparison photos"
                  onClick={() => setHideWeightInCompare((prev) => !prev)}
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors ${
                    hideWeightInCompare ? 'bg-[#18181B]' : 'bg-[#D4D4D8]'
                  }`}
                >
                  <span
                    className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
                      hideWeightInCompare ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Scrollable Thumbnail Filmstrip */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[12px] font-semibold text-[#52525B]">
                    Selecting for{' '}
                    <strong className="text-[#111111] capitalize">{activeCompareSlot}</strong>{' '}
                    photo
                  </span>
                  <span className="text-[11.5px] text-[#71717A] tabular-nums">
                    {progressPhotos.length} {progressPhotos.length === 1 ? 'photo' : 'photos'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
                  {progressPhotos.map((photo) => {
                    const isBefore = photo.id === beforePhoto.id;
                    const isAfter = photo.id === afterPhoto.id;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => {
                          if (activeCompareSlot === 'before') {
                            setBeforePhotoId(photo.id);
                          } else {
                            setAfterPhotoId(photo.id);
                          }
                        }}
                        className={`relative w-[68px] h-[88px] rounded-[14px] overflow-hidden shrink-0 border-2 transition-all ${
                          (activeCompareSlot === 'before' && isBefore) ||
                          (activeCompareSlot === 'after' && isAfter)
                            ? 'border-[#18181B] scale-[1.03]'
                            : 'border-transparent opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={photo.dataUrl}
                          alt={`Thumbnail ${photo.dateKey}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-black/65 text-white text-[9.5px] font-semibold py-0.5 text-center">
                          {formatShortDate(photo.dateKey)}
                        </span>
                        {(isBefore || isAfter) && (
                          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#18181B] text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={openUploadPhotoModal}
                    className="w-[68px] h-[88px] rounded-[14px] border-2 border-dashed border-[#D4D4D8] bg-white flex flex-col items-center justify-center gap-1 text-[#52525B] shrink-0 hover:border-[#18181B] hover:text-[#111111]"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="text-[10px] font-semibold">Add</span>
                  </button>
                </div>
              </div>

              {shareStatusMsg && (
                <p className="text-center text-[12.5px] font-semibold text-[#059669] bg-[#ECFDF5] rounded-xl py-2 px-3">
                  {shareStatusMsg}
                </p>
              )}
            </div>

            {/* Bottom Dark Pill "Share" Button */}
            <div className="p-4 bg-white/95 backdrop-blur-md border-t border-black/[0.06] shrink-0">
              <button
                type="button"
                onClick={() => void handleShareComparison()}
                className="w-full h-13 rounded-full bg-[#18181B] text-white font-semibold text-[15px] shadow-[0_10px_24px_rgba(24,24,27,0.2)] inline-flex items-center justify-center gap-2 hover:bg-[#27272A] active:scale-[0.99] transition-all"
              >
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: ADD PROGRESS PHOTO WITH BODY & SKIN-ONLY GEMINI VISION GATEKEEPER */}
      {uploadPhotoModalOpen && (
        <ProgressPhotoUploadModal
          todayKey={todayKey}
          latestWeightKg={latestWeightKg}
          weightUnit={weightUnit}
          onClose={() => setUploadPhotoModalOpen(false)}
          onAcceptedPhoto={handleAcceptedProgressPhoto}
        />
      )}
    </div>
  );
}
