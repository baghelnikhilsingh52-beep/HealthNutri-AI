import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cloud,
  CloudOff,
  Crown,
  Database,
  Download,
  Dumbbell,
  FileText,
  Flag,
  FlaskConical,
  Globe,
  History,
  Info,
  LogOut,
  Mail,
  Megaphone,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Send,
  Server,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  User,
  UserMinus,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  formatSubscriptionBadge,
  normalizeToPaidTier,
  PLAN_CATALOG,
  PLAN_ORDER,
  resolveEffectiveTier,
} from '../../config/planConfig';
import {
  buildAdminMailtoLink,
  buildLeadsCsv,
  getConfiguredWebhookUrl,
  saveWebhookUrl,
} from '../../services/leadNotifier';
import {
  listLocalAppComplaints,
  loadMergedAdminComplaints,
} from '../../services/complaintService';
import {
  listLocalFeedbackRecords,
  loadMergedAdminFeedback,
} from '../../services/feedbackService';
import { onAuthStateChanged } from 'firebase/auth';
import { FOOD_ENCYCLOPEDIA_ITEMS } from '../../data/foodEncyclopediaData';
import { getLocalCachedEncyclopediaFoods } from '../../services/encyclopediaCacheService';
import {
  auth,
  fetchAdminLeadsFromFirestore,
  probeFirestoreStatus,
} from '../../services/firebase';
import {
  getDateKey,
  getUserTrackingPreferences,
  getWeightLogsForUser,
  isFounderAdmin,
  listRegisteredLeads,
  logWeightForUser,
  saveFeatureRequestForUser,
  saveRegisteredLeads,
  saveUserTrackingPreferences,
  updateAccountNutritionTargets,
  updateAccountOnboardingFields,
  type UserTrackingPreferences,
} from '../../services/userRegistry';
import type {
  AppComplaintCategory,
  AppComplaintRecord,
  DailyIntake,
  DietPreference,
  FeedbackRating,
  FoodAllergy,
  PaidPlanId,
  RegisteredLeadRecord,
  UserAccount,
  UserFeedbackRecord,
  UserUsageRecord,
} from '../../types/nutriscan';
import {
  getAnalyticsWindowStatus,
  getMicronutrientsWindowStatus,
} from '../../utils/usageLimitsEngine';
import {
  COMPLAINT_FILTER_TABS,
  countComplaintsByCategory,
  filterComplaintsByCategory,
} from '../../utils/complaintHelpers';
import {
  countFeedbackByRating,
  filterFeedbackByRating,
  RATING_FILTER_TABS,
} from '../../utils/feedbackHelpers';
import { DIET_LABELS, GOAL_LABELS } from '../../utils/nutritionEngine';
import type { LegalTab } from '../../utils/legalContent';
import { BrandLogo } from '../BrandLogo';
import { LegalDocumentsModal } from '../legal/LegalDocumentsModal';

interface ProfileViewProps {
  account: UserAccount;
  todayIntake: DailyIntake;
  dailyUsage: UserUsageRecord;
  usageWindowNowMs: number;
  feedbackRevision?: number;
  complaintRevision?: number;
  onAccountUpdated: (updated: UserAccount) => void;
  onOpenScanner: () => void;
  onOpenFeedback: () => void;
  onOpenComplaint: () => void;
  onOpenPdfReport: () => void;
  activeFitnessActivityName?: string;
  onOpenFitnessNutrition?: () => void;
  activeFoodRiskGuardsCount?: number;
  onOpenFoodRisks?: () => void;
  onOpenPricing: () => void;
  onSwitchAdminPlan: (planId: PaidPlanId) => Promise<void>;
  onSimulateTimerBlur: () => void;
  onResetUsageTimers: () => void;
  onToggleTrialExpiry: () => Promise<void>;
  onLogout: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

const DIET_CHOICES: DietPreference[] = [
  'vegetarian',
  'eggetarian',
  'non_vegetarian',
  'jain',
  'vegan',
  'standard',
];

const ALLERGY_CHOICES: Array<{ id: FoodAllergy; label: string }> = [
  { id: 'none', label: 'No Allergies' },
  { id: 'dairy', label: 'Dairy' },
  { id: 'peanuts', label: 'Peanuts' },
  { id: 'tree_nuts', label: 'Tree Nuts' },
  { id: 'egg', label: 'Egg' },
  { id: 'gluten', label: 'Gluten' },
  { id: 'soy', label: 'Soy' },
];

function CalorieSummaryRing({
  caloriesLeft,
  progress,
  size = 112,
}: {
  caloriesLeft: number;
  progress: number;
  size?: number;
}) {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, progress));
  const offset = c - clamped * c;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#ECEEF2"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#18181B"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-[24px] font-extrabold text-[#111111] tabular-nums leading-none">
          {caloriesLeft}
        </span>
        <span className="text-[11px] font-medium text-[#71717A] mt-1">Calories left</span>
      </div>
    </div>
  );
}

type ProfileModalType =
  | null
  | 'personal'
  | 'preferences'
  | 'goals'
  | 'weight'
  | 'reminders'
  | 'weight_history'
  | 'ring_colors'
  | 'feature_request'
  | 'support'
  | 'pdf_report'
  | 'delete_confirm';

export function ProfileView({
  account,
  todayIntake,
  dailyUsage,
  usageWindowNowMs,
  feedbackRevision = 0,
  complaintRevision = 0,
  onAccountUpdated,
  onOpenScanner,
  onOpenFeedback,
  onOpenComplaint,
  onOpenPdfReport,
  activeFitnessActivityName,
  onOpenFitnessNutrition,
  activeFoodRiskGuardsCount = 0,
  onOpenFoodRisks,
  onOpenPricing,
  onSwitchAdminPlan,
  onSimulateTimerBlur,
  onResetUsageTimers,
  onToggleTrialExpiry,
  onLogout,
  onDeleteAccount,
}: ProfileViewProps) {
  const adminUnlocked = isFounderAdmin(account);
  const [subTab, setSubTab] = useState<'account' | 'admin'>('account');
  const [adminSectionTab, setAdminSectionTab] = useState<'leads' | 'feedback' | 'complaints'>('leads');
  const [activeModal, setActiveModal] = useState<ProfileModalType>(null);
  const [legalModalTab, setLegalModalTab] = useState<LegalTab | null>(null);

  // Tracking preferences & toggles
  const [trackingPrefs, setTrackingPrefs] = useState<UserTrackingPreferences>(() =>
    getUserTrackingPreferences(account.id),
  );

  // Form states for Profile editors
  const [nameInput, setNameInput] = useState(account.fullName);
  const [heightInput, setHeightInput] = useState(String(account.onboarding.heightCm));
  const [birthYearInput, setBirthYearInput] = useState(String(account.onboarding.dob.year));
  const [cityInput, setCityInput] = useState(account.onboarding.city);
  const [stateInput, setStateInput] = useState(account.onboarding.state);

  const [dietInput, setDietInput] = useState<DietPreference>(account.onboarding.dietPreference);
  const [allergiesInput, setAllergiesInput] = useState<FoodAllergy[]>(account.onboarding.allergies);

  const [calGoalInput, setCalGoalInput] = useState(String(account.targets.dailyCalories));
  const [proGoalInput, setProGoalInput] = useState(String(account.targets.proteinGrams));
  const [carbGoalInput, setCarbGoalInput] = useState(String(account.targets.carbsGrams));
  const [fatGoalInput, setFatGoalInput] = useState(String(account.targets.fatsGrams));

  const [curWeightInput, setCurWeightInput] = useState(String(account.onboarding.currentWeightKg));
  const [goalWeightInput, setGoalWeightInput] = useState(String(account.onboarding.targetWeightKg));

  const [featureTitle, setFeatureTitle] = useState('');
  const [featureDetails, setFeatureDetails] = useState('');
  const [featureSubmitted, setFeatureSubmitted] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Admin Leads, Feedback & App Complaints state
  const [leads, setLeads] = useState<RegisteredLeadRecord[]>(() => listRegisteredLeads());
  const [feedbackItems, setFeedbackItems] = useState<UserFeedbackRecord[]>(() =>
    listLocalFeedbackRecords(),
  );
  const [feedbackRatingFilter, setFeedbackRatingFilter] = useState<'All' | FeedbackRating>('All');
  const [complaintItems, setComplaintItems] = useState<AppComplaintRecord[]>(() =>
    listLocalAppComplaints(),
  );
  const [complaintFilter, setComplaintFilter] = useState<'All' | AppComplaintCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [webhookInput, setWebhookInput] = useState(() => getConfiguredWebhookUrl());
  const [webhookMsg, setWebhookMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [emailSentNote, setEmailSentNote] = useState('');
  const [togglingTrial, setTogglingTrial] = useState(false);
  const [switchingPlanId, setSwitchingPlanId] = useState<PaidPlanId | null>(null);
  const [cloudSynced, setCloudSynced] = useState<boolean>(() =>
    Boolean(auth.currentUser?.emailVerified),
  );
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [diagnosticsLoading, setDiagnosticsLoading] = useState(false);
  const [diagnosticsState, setDiagnosticsState] = useState<{
    geminiConfigured: boolean;
    visionModel: string;
    coachModel: string;
    searchGroundingEnabled: boolean;
    firestoreLabel: string;
    firestoreConnected: boolean;
    starterFoodsCount: number;
    liveCachedCount: number;
    checkedAtLabel: string;
  } | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setCloudSynced(Boolean(firebaseUser?.emailVerified));
    });
    return () => unsub();
  }, []);

  const runDiagnosticsCheck = async () => {
    setDiagnosticsLoading(true);
    try {
      const [diagRes, fsProbe] = await Promise.all([
        fetch('/api/diagnostics')
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        probeFirestoreStatus().catch(() => ({
          connected: false,
          signedIn: false,
          verified: false,
          label: 'Local Device Mode',
        })),
      ]);
      const liveCachedCount = getLocalCachedEncyclopediaFoods().length;
      setDiagnosticsState({
        geminiConfigured: Boolean(diagRes?.geminiConfigured),
        visionModel:
          typeof diagRes?.visionModel === 'string' ? diagRes.visionModel : 'gemini-2.5-flash',
        coachModel:
          typeof diagRes?.coachModel === 'string' ? diagRes.coachModel : 'gemini-2.5-flash',
        searchGroundingEnabled: Boolean(diagRes?.searchGroundingEnabled),
        firestoreLabel: fsProbe.label,
        firestoreConnected: fsProbe.connected,
        starterFoodsCount: FOOD_ENCYCLOPEDIA_ITEMS.length,
        liveCachedCount,
        checkedAtLabel: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    } finally {
      setDiagnosticsLoading(false);
    }
  };

  const effectiveTier = resolveEffectiveTier(account.subscription);
  const activePaidTier = normalizeToPaidTier(effectiveTier);
  const microWindowStatus = getMicronutrientsWindowStatus(
    dailyUsage,
    effectiveTier,
    usageWindowNowMs,
  );
  const analyticsWindowStatus = getAnalyticsWindowStatus(
    dailyUsage,
    effectiveTier,
    usageWindowNowMs,
  );
  const isHindi = account.onboarding.language === 'HI';

  // Live remaining calories & macros from today's logged meals
  const caloriesLeft = Math.max(0, Math.round(account.targets.dailyCalories - todayIntake.calories));
  const proteinLeft = Math.max(0, Math.round(account.targets.proteinGrams - todayIntake.protein));
  const carbsLeft = Math.max(0, Math.round(account.targets.carbsGrams - todayIntake.carbs));
  const fatsLeft = Math.max(0, Math.round(account.targets.fatsGrams - todayIntake.fats));
  const calorieProgress = todayIntake.calories / Math.max(1, account.targets.dailyCalories);

  const weightHistory = useMemo(
    () =>
      getWeightLogsForUser(account.id, account.onboarding.currentWeightKg, account.createdAt)
        .slice()
        .reverse(),
    [account.id, account.onboarding.currentWeightKg, account.createdAt, activeModal],
  );

  useEffect(() => {
    if (!adminUnlocked) return;
    setLeads(listRegisteredLeads());
    setFeedbackItems(listLocalFeedbackRecords());
    setComplaintItems(listLocalAppComplaints());
    void fetchAdminLeadsFromFirestore()
      .then((remoteLeads) => {
        if (!remoteLeads.length) return;
        const local = listRegisteredLeads();
        const byEmail = new Map<string, RegisteredLeadRecord>();
        for (const l of [...remoteLeads, ...local]) {
          byEmail.set(l.email.toLowerCase(), l);
        }
        const merged = Array.from(byEmail.values());
        setLeads(merged);
        saveRegisteredLeads(merged);
      })
      .catch(() => {});
    void loadMergedAdminFeedback()
      .then((mergedFb) => {
        setFeedbackItems(mergedFb);
      })
      .catch(() => {});
    void loadMergedAdminComplaints()
      .then((mergedCmp) => {
        setComplaintItems(mergedCmp);
      })
      .catch(() => {});
  }, [adminUnlocked, account.subscription.tier, feedbackRevision, complaintRevision]);

  const kpis = useMemo(() => {
    const total = leads.length;
    const starterAndTrials = leads.filter(
      (l) =>
        l.planTier === 'starter' ||
        l.planTier === 'basic' ||
        l.planTier === 'trial_active' ||
        l.planTier === 'trial_expired',
    ).length;
    const plus = leads.filter((l) => l.planTier === 'plus').length;
    const proAndElite = leads.filter(
      (l) => l.planTier === 'pro' || l.planTier === 'elite',
    ).length;
    return { total, starterAndTrials, plus, proAndElite };
  }, [leads]);

  const feedbackCounts = useMemo(() => countFeedbackByRating(feedbackItems), [feedbackItems]);
  const filteredFeedback = useMemo(
    () => filterFeedbackByRating(feedbackItems, feedbackRatingFilter),
    [feedbackItems, feedbackRatingFilter],
  );

  const complaintCounts = useMemo(() => countComplaintsByCategory(complaintItems), [complaintItems]);
  const filteredComplaints = useMemo(
    () => filterComplaintsByCategory(complaintItems, complaintFilter),
    [complaintItems, complaintFilter],
  );

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter(
      (l) =>
        l.fullName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.mobileNumber.toLowerCase().includes(q) ||
        l.cityLocation.toLowerCase().includes(q) ||
        l.selectedPlan.toLowerCase().includes(q),
    );
  }, [leads, searchQuery]);

  // Handlers
  const openPersonalModal = () => {
    setNameInput(account.fullName);
    setHeightInput(String(account.onboarding.heightCm));
    setBirthYearInput(String(account.onboarding.dob.year));
    setCityInput(account.onboarding.city);
    setStateInput(account.onboarding.state);
    setActiveModal('personal');
  };

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Math.max(120, Math.min(230, parseInt(heightInput, 10) || account.onboarding.heightCm));
    const yr = Math.max(1940, Math.min(2012, parseInt(birthYearInput, 10) || account.onboarding.dob.year));
    const updated = updateAccountOnboardingFields(account.id, {
      fullName: nameInput,
      onboarding: {
        heightCm: h,
        city: cityInput.trim() || account.onboarding.city,
        state: stateInput.trim() || account.onboarding.state,
        dob: { ...account.onboarding.dob, year: yr },
      },
    });
    if (updated) onAccountUpdated(updated);
    setActiveModal(null);
  };

  const openPreferencesModal = () => {
    setDietInput(account.onboarding.dietPreference);
    setAllergiesInput(account.onboarding.allergies);
    setActiveModal('preferences');
  };

  const toggleAllergyChoice = (choice: FoodAllergy) => {
    if (choice === 'none') {
      setAllergiesInput(['none']);
      return;
    }
    setAllergiesInput((prev) => {
      const withoutNone = prev.filter((a) => a !== 'none');
      if (withoutNone.includes(choice)) {
        const next = withoutNone.filter((a) => a !== choice);
        return next.length > 0 ? next : ['none'];
      }
      return [...withoutNone, choice];
    });
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updateAccountOnboardingFields(account.id, {
      onboarding: {
        dietPreference: dietInput,
        allergies: allergiesInput,
      },
    });
    if (updated) onAccountUpdated(updated);
    setActiveModal(null);
  };

  const handleToggleLanguage = (lang: 'EN' | 'HI') => {
    if (account.onboarding.language === lang) return;
    const updated = updateAccountOnboardingFields(account.id, {
      onboarding: { language: lang },
    });
    if (updated) onAccountUpdated(updated);
  };

  const handleToggleTrackingPref = (key: keyof UserTrackingPreferences) => {
    const next = { ...trackingPrefs, [key]: !trackingPrefs[key] };
    setTrackingPrefs(next);
    saveUserTrackingPreferences(account.id, next);
  };

  const openGoalsModal = () => {
    setCalGoalInput(String(account.targets.dailyCalories));
    setProGoalInput(String(account.targets.proteinGrams));
    setCarbGoalInput(String(account.targets.carbsGrams));
    setFatGoalInput(String(account.targets.fatsGrams));
    setActiveModal('goals');
  };

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updateAccountNutritionTargets(account.id, {
      dailyCalories: parseInt(calGoalInput, 10) || account.targets.dailyCalories,
      proteinGrams: parseInt(proGoalInput, 10) || account.targets.proteinGrams,
      carbsGrams: parseInt(carbGoalInput, 10) || account.targets.carbsGrams,
      fatsGrams: parseInt(fatGoalInput, 10) || account.targets.fatsGrams,
    });
    if (updated) onAccountUpdated(updated);
    setActiveModal(null);
  };

  const openWeightModal = () => {
    setCurWeightInput(String(account.onboarding.currentWeightKg));
    setGoalWeightInput(String(account.onboarding.targetWeightKg));
    setActiveModal('weight');
  };

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const cur = parseFloat(curWeightInput);
    const goal = parseFloat(goalWeightInput);
    if (!Number.isFinite(cur) || cur <= 0) return;
    const { account: updated } = logWeightForUser(
      account.id,
      getDateKey(new Date()),
      cur,
      Number.isFinite(goal) && goal > 0 ? goal : undefined,
    );
    if (updated) onAccountUpdated(updated);
    setActiveModal(null);
  };

  const handleSubmitFeatureRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!featureTitle.trim()) return;
    saveFeatureRequestForUser(account.id, account.email, featureTitle, featureDetails);
    setFeatureTitle('');
    setFeatureDetails('');
    setFeatureSubmitted(true);
  };

  const handleDownloadSummaryReport = () => {
    const lines = [
      'HEALTHNUTRI AI — NUTRITION & WEIGHT PROGRESS REPORT',
      `Generated: ${new Date().toLocaleString('en-IN')}`,
      `Member: ${account.fullName} (${account.email})`,
      `Location: ${account.onboarding.city}, ${account.onboarding.state}`,
      `Diet Preference: ${DIET_LABELS[account.onboarding.dietPreference]}`,
      `Primary Goal: ${GOAL_LABELS[account.onboarding.mainGoal]}`,
      '',
      'DAILY TARGETS & TODAY SNAPSHOT',
      `Daily Target: ${account.targets.dailyCalories} kcal | Protein ${account.targets.proteinGrams}g | Carbs ${account.targets.carbsGrams}g | Fats ${account.targets.fatsGrams}g`,
      `Logged Today: ${todayIntake.calories} kcal | Protein ${todayIntake.protein}g | Carbs ${todayIntake.carbs}g | Fats ${todayIntake.fats}g`,
      `Remaining Today: ${caloriesLeft} kcal | Protein ${proteinLeft}g | Carbs ${carbsLeft}g | Fats ${fatsLeft}g`,
      `Hydration Today: ${todayIntake.waterGlasses} glasses`,
      '',
      'BODY METRICS',
      `Height: ${account.onboarding.heightCm} cm`,
      `Current Weight: ${account.onboarding.currentWeightKg} kg`,
      `Goal Weight: ${account.onboarding.targetWeightKg} kg`,
      `Live BMI: ${account.targets.bmi} (${account.targets.bmiStatus})`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `healthnutri-summary-${getDateKey(new Date())}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Admin handlers
  const handleSaveWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveWebhookUrl(webhookInput);
    if (!res.ok) {
      setWebhookMsg({ type: 'err', text: res.error ?? 'Invalid webhook URL.' });
      return;
    }
    setWebhookMsg({
      type: 'ok',
      text: webhookInput.trim()
        ? 'Webhook saved! Future signups will dispatch silently to nikhilbaghel656@gmail.com.'
        : 'Webhook cleared. Signups will queue locally until configured.',
    });
  };

  const handleDownloadCsv = () => {
    const csv = buildLeadsCsv(filteredLeads);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `healthnutri-registered-users-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleEmailLeadsToFounder = async () => {
    setEmailSentNote('');
    const configuredUrl = getConfiguredWebhookUrl();
    if (configuredUrl && leads.length > 0) {
      try {
        const res = await fetch(configuredUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            recipient_admin: ADMIN_EMAIL,
            report_type: 'manual_leads_export',
            total_users: leads.length,
            users: leads,
          }),
        });
        if (res.ok) {
          setEmailSentNote(`Dispatched ${leads.length} user records via webhook to ${ADMIN_EMAIL}.`);
          return;
        }
      } catch {
        // Fall through to mailto fallback
      }
    }

    const mailtoUrl = buildAdminMailtoLink(leads);
    const link = document.createElement('a');
    link.href = mailtoUrl;
    link.click();
    setEmailSentNote(`Prepared email report for ${ADMIN_EMAIL} (${leads.length} records).`);
  };

  const handleTrialToggle = async () => {
    setTogglingTrial(true);
    try {
      await onToggleTrialExpiry();
    } finally {
      setTogglingTrial(false);
    }
  };

  return (
    <div className="space-y-5 pb-36">
      {/* Brand Profile Header */}
      <header
        data-testid="profile-brand-header"
        className="rounded-[22px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.045)] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3"
      >
        <BrandLogo variant="header" size="sm" />
        <div className="text-right min-w-0">
          <p className="font-display font-bold text-[13px] text-[#111827] truncate">
            {account.fullName}
          </p>
          <p className="text-[11px] font-semibold text-[#059669] truncate">
            {formatSubscriptionBadge(account.subscription)}
          </p>
        </div>
      </header>

      {/* Admin Sub-Tab Switcher (ONLY unlocked for nikhilbaghel656@gmail.com) */}
      {adminUnlocked && (
        <div className="grid grid-cols-2 p-1 rounded-full bg-[#ECEEF2] border border-black/[0.06]">
          <button
            type="button"
            onClick={() => setSubTab('account')}
            className={`h-10 rounded-full text-[13px] font-semibold transition-all inline-flex items-center justify-center gap-1.5 ${
              subTab === 'account'
                ? 'bg-white text-[#111111] shadow-xs'
                : 'text-[#5F5E62] hover:text-[#111111]'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>{isHindi ? 'मेरी प्रोफ़ाइल' : 'My Profile'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('admin')}
            className={`h-10 rounded-full text-[13px] font-semibold transition-all inline-flex items-center justify-center gap-1.5 ${
              subTab === 'admin'
                ? 'bg-[#18181B] text-white shadow-xs'
                : 'text-[#5F5E62] hover:text-[#111111]'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-[#34D399]" />
            <span>Admin Leads &amp; Alerts</span>
          </button>
        </div>
      )}

      {subTab === 'account' ? (
        <>
          {/* 1. TOP 2 SUMMARY CARDS (Matching Reference Profile Screenshots without right-edge clipping) */}
          <section
            aria-label="Daily remaining nutrition summary"
            className="grid grid-cols-[0.88fr_1.12fr] gap-2.5"
          >
            {/* Left Card: Calories left ring + dark "+ Log your food" pill */}
            <div className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.055)] border border-black/[0.04] p-3.5 flex flex-col items-center justify-between gap-2.5 min-w-0">
              <CalorieSummaryRing caloriesLeft={caloriesLeft} progress={calorieProgress} size={94} />
              <button
                type="button"
                onClick={onOpenScanner}
                className="w-full h-9 px-2.5 rounded-full bg-[#18181B] text-white text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#27272A] active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <span className="w-4 h-4 rounded-full bg-white text-[#18181B] flex items-center justify-center shrink-0">
                  <Plus className="w-3 h-3 stroke-[2.8]" />
                </span>
                <span>{isHindi ? 'भोजन लॉग करें' : 'Log your food'}</span>
              </button>
            </div>

            {/* Right Card: Calories left ring + Remaining Protein / Carbs / Fats */}
            <div className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.055)] border border-black/[0.04] p-3.5 flex items-center justify-between gap-2 min-w-0">
              <CalorieSummaryRing caloriesLeft={caloriesLeft} progress={calorieProgress} size={82} />

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-6 h-6 rounded-full bg-[#FEF2F2] text-[#E05A5A] text-[10.5px] font-bold flex items-center justify-center shrink-0">
                    P
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[13px] text-[#111111] tabular-nums leading-none">
                      {proteinLeft}g
                    </p>
                    <p className="text-[10.5px] text-[#71717A] leading-tight mt-0.5 whitespace-nowrap">
                      Protein left
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="w-6 h-6 rounded-full bg-[#FFF7ED] text-[#D98A3A] text-[10.5px] font-bold flex items-center justify-center shrink-0">
                    C
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[13px] text-[#111111] tabular-nums leading-none">
                      {carbsLeft}g
                    </p>
                    <p className="text-[10.5px] text-[#71717A] leading-tight mt-0.5 whitespace-nowrap">
                      Carbs left
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="w-6 h-6 rounded-full bg-[#EFF6FF] text-[#5B8DEF] text-[10.5px] font-bold flex items-center justify-center shrink-0">
                    F
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[13px] text-[#111111] tabular-nums leading-none">
                      {fatsLeft}g
                    </p>
                    <p className="text-[10.5px] text-[#71717A] leading-tight mt-0.5 whitespace-nowrap">
                      Fats left
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 1B. FOUNDER ADMIN QUICK-SWITCH PREVIEW & USAGE SIMULATOR (Exclusive to nikhilbaghel656@gmail.com) */}
          {adminUnlocked && (
            <section
              data-testid="founder-admin-plan-switcher"
              aria-label="Founder Admin Plan Preview"
              className="rounded-[22px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.045)] border border-[#E5E7EB] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Crown className="w-4 h-4 text-[#D97706] shrink-0" />
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-[14.5px] text-[#111827]">
                      Founder Plan Preview
                    </h2>
                    <p className="text-[11px] text-[#6B7280] truncate">
                      1-tap switch plans &amp; test daily timed blur
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[10.5px] font-bold shrink-0">
                  {formatSubscriptionBadge(account.subscription)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {PLAN_ORDER.map((planId) => {
                  const plan = PLAN_CATALOG[planId];
                  const isActive = activePaidTier === planId && effectiveTier !== 'trial_expired';
                  const isBusy = switchingPlanId === planId;
                  return (
                    <button
                      key={planId}
                      type="button"
                      disabled={switchingPlanId !== null}
                      data-testid={`admin-switch-${planId}`}
                      onClick={async () => {
                        setSwitchingPlanId(planId);
                        try {
                          await onSwitchAdminPlan(planId);
                        } finally {
                          setSwitchingPlanId(null);
                        }
                      }}
                      className={`h-10 px-3 rounded-[14px] border text-[12px] font-semibold transition-all flex items-center justify-between gap-1 ${
                        isActive
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-[#F8F9FA] text-[#111827] border-[#E5E7EB] hover:border-[#111827]'
                      }`}
                    >
                      <span>{plan.shortName}</span>
                      <span className="font-mono text-[11px] opacity-85">
                        {isBusy ? '...' : `₹${plan.priceInr.toLocaleString('en-IN')}`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  data-testid="admin-simulate-blur-btn"
                  onClick={onSimulateTimerBlur}
                  className="h-9 px-3 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#FEF3C7]"
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Simulate Timer Blur</span>
                </button>
                <button
                  type="button"
                  data-testid="admin-reset-usage-btn"
                  onClick={onResetUsageTimers}
                  className="h-9 px-3 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#ECEEF2]"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Reset Today Usage</span>
                </button>
              </div>

              <div className="rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-[#4B5563]">
                <span>Micronutrients: <strong className="text-[#111827]">{microWindowStatus.badgeText}</strong></span>
                <span>Analytics: <strong className="text-[#111827]">{analyticsWindowStatus.badgeText}</strong></span>
              </div>
            </section>
          )}

          {/* 2. ACCOUNT CARD */}
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="text-[14px] font-bold text-[#71717A]">
                {isHindi ? 'खाता' : 'Account'}
              </h2>
              <span
                data-testid="profile-cloud-sync-pill"
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                  cloudSynced
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                    : 'bg-white border-[#E5E7EB] text-[#6B7280]'
                }`}
              >
                {cloudSynced ? (
                  <Cloud className="w-3 h-3 text-[#10B981]" />
                ) : (
                  <CloudOff className="w-3 h-3 text-[#9CA3AF]" />
                )}
                <span>{cloudSynced ? 'Cloud Synced' : 'Local Device Mode — Sign in to Sync'}</span>
              </span>
            </div>
            <div className="rounded-[24px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.045)] border border-black/[0.04] divide-y divide-black/[0.06] overflow-hidden">
              <button
                type="button"
                onClick={openPersonalModal}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <User className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <div className="min-w-0">
                    <span className="block font-semibold text-[14.5px] text-[#111111]">
                      Personal details
                    </span>
                    <span className="block text-[12px] text-[#71717A] truncate">
                      {account.fullName} · {account.targets.age}y · {account.onboarding.heightCm} cm ·{' '}
                      {account.onboarding.city}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={openPreferencesModal}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <SlidersHorizontal className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <div className="min-w-0">
                    <span className="block font-semibold text-[14.5px] text-[#111111]">
                      Preferences
                    </span>
                    <span className="block text-[12px] text-[#71717A] truncate">
                      {DIET_LABELS[account.onboarding.dietPreference]} ·{' '}
                      {account.onboarding.allergies.includes('none')
                        ? 'No allergies'
                        : account.onboarding.allergies.join(', ')}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Globe className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <span className="font-semibold text-[14.5px] text-[#111111]">Language</span>
                </div>
                <div
                  role="group"
                  aria-label="App language"
                  className="inline-flex rounded-full bg-[#F4F5F7] p-0.5 border border-black/[0.05]"
                >
                  {(
                    [
                      { id: 'EN', label: 'English' },
                      { id: 'HI', label: 'हिन्दी' },
                    ] as const
                  ).map((lang) => {
                    const active = account.onboarding.language === lang.id;
                    return (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => handleToggleLanguage(lang.id)}
                        aria-pressed={active}
                        className={`h-7 px-3 rounded-full text-[12px] font-semibold transition-all ${
                          active
                            ? 'bg-[#18181B] text-white shadow-2xs'
                            : 'text-[#52525B] hover:text-[#111111]'
                        }`}
                      >
                        {lang.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 3. GOALS & TRACKING CARD */}
          <section className="space-y-2">
            <h2 className="text-[14px] font-bold text-[#71717A] px-1">
              {isHindi ? 'लक्ष्य और ट्रैकिंग' : 'Goals & Tracking'}
            </h2>
            <div className="rounded-[24px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.045)] border border-black/[0.04] divide-y divide-black/[0.06] overflow-hidden">
              {/* Activity & Step Sync Toggle */}
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Activity className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <div>
                    <span className="block font-semibold text-[14.5px] text-[#111111]">
                      Activity &amp; Step Sync
                    </span>
                    <span className="block text-[11.5px] text-[#71717A]">
                      {trackingPrefs.activityStepSync
                        ? 'Synced with daily calorie burn'
                        : 'Paused'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={trackingPrefs.activityStepSync}
                  aria-label="Toggle Activity & Step Sync"
                  onClick={() => handleToggleTrackingPref('activityStepSync')}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                    trackingPrefs.activityStepSync ? 'bg-[#10B981]' : 'bg-[#D4D4D8]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      trackingPrefs.activityStepSync ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={openGoalsModal}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Target className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <div className="min-w-0">
                    <span className="block font-semibold text-[14.5px] text-[#111111]">
                      Edit Nutrition Goals
                    </span>
                    <span className="block text-[12px] font-mono text-[#71717A] tabular-nums">
                      {account.targets.dailyCalories} kcal · P {account.targets.proteinGrams}g · C{' '}
                      {account.targets.carbsGrams}g · F {account.targets.fatsGrams}g
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              {onOpenFitnessNutrition && (
                <button
                  type="button"
                  data-testid="profile-fitness-nutrition-btn"
                  onClick={onOpenFitnessNutrition}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Dumbbell className="w-[19px] h-[19px] text-[#10B981] shrink-0" />
                    <div className="min-w-0">
                      <span className="block font-semibold text-[14.5px] text-[#111111]">
                        Fitness &amp; Activity Nutrition
                      </span>
                      <span className="block text-[12px] text-[#71717A] truncate">
                        Active: {activeFitnessActivityName || 'General Fitness'} · 10 whole-food profiles
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                </button>
              )}

              {onOpenFoodRisks && (
                <button
                  type="button"
                  data-testid="profile-food-risks-card"
                  onClick={onOpenFoodRisks}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ShieldCheck className="w-[19px] h-[19px] text-[#B45309] shrink-0" />
                    <div className="min-w-0">
                      <span className="block font-semibold text-[14.5px] text-[#111111]">
                        Food Risks &amp; Allergy Guard
                      </span>
                      <span className="block text-[12px] text-[#71717A] truncate">
                        {activeFoodRiskGuardsCount > 0
                          ? `${activeFoodRiskGuardsCount} personal allergy/caution guards active`
                          : 'Manage allergies, dietary cautions & Benefits vs Risks'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                </button>
              )}

              <button
                type="button"
                onClick={openWeightModal}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Scale className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <div className="min-w-0">
                    <span className="block font-semibold text-[14.5px] text-[#111111]">
                      Goal &amp; current weight
                    </span>
                    <span className="block text-[12px] font-mono text-[#71717A] tabular-nums">
                      Current {account.onboarding.currentWeightKg} kg → Goal{' '}
                      {account.onboarding.targetWeightKg} kg
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('reminders')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3">
                  <Bell className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <span className="font-semibold text-[14.5px] text-[#111111]">
                    Tracking Reminders
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenPricing}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Crown className="w-[19px] h-[19px] text-[#D97706] shrink-0" />
                  <div className="min-w-0">
                    <span className="block font-semibold text-[14.5px] text-[#111111]">
                      Manage / Upgrade Plan
                    </span>
                    <span className="block text-[12px] font-semibold text-[#059669] truncate">
                      {formatSubscriptionBadge(account.subscription)}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('weight_history')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3">
                  <History className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <span className="font-semibold text-[14.5px] text-[#111111]">Weight history</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('ring_colors')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3">
                  <Info className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <span className="font-semibold text-[14.5px] text-[#111111]">
                    Ring Colors Explained
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              {/* Preserved Trial Expiry Testing Mode Helper */}
              <button
                type="button"
                disabled={togglingTrial}
                onClick={handleTrialToggle}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <FlaskConical className="w-[18px] h-[18px] text-[#10B981] shrink-0" />
                  <span className="font-medium text-[13.5px] text-[#52525B]">
                    {effectiveTier === 'trial_expired'
                      ? 'Test Mode: Reset 4-Day Elite Trial'
                      : 'Test Mode: Simulate 4-Day Trial Expiry'}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>
            </div>
          </section>

          {/* 4. SUPPORT & LEGAL CARD (Exact match to reference screenshot + Rate & Share Feedback) */}
          <section className="space-y-2">
            <h2 className="text-[14px] font-bold text-[#71717A] px-1">Support &amp; Legal</h2>
            <div className="rounded-[24px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.045)] border border-black/[0.04] divide-y divide-black/[0.06] overflow-hidden">
              <button
                type="button"
                onClick={onOpenFeedback}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF9F5] transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Star className="w-[19px] h-[19px] text-[#D97706] fill-[#F59E0B] shrink-0" />
                  <div className="min-w-0">
                    <span className="block font-semibold text-[14.5px] text-[#111111]">
                      Rate &amp; Share Feedback
                    </span>
                    <span className="block text-[11.5px] text-[#059669] font-medium">
                      Good · Better · Best · Amazing
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setFeatureSubmitted(false);
                  setActiveModal('feature_request');
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3">
                  <Megaphone className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <span className="font-semibold text-[14.5px] text-[#111111]">
                    Request a Feature
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('support')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3">
                  <Mail className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <span className="font-semibold text-[14.5px] text-[#111111]">Support Email</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenPdfReport}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3">
                  <Download className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <span className="font-semibold text-[14.5px] text-[#111111]">
                    Export PDF Summary Report
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenComplaint}
                data-testid="profile-report-complaint-btn"
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FEF2F2]/60 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Flag className="w-[19px] h-[19px] text-[#DC2626] shrink-0" />
                  <div className="min-w-0">
                    <span className="block font-semibold text-[14.5px] text-[#111111]">
                      Report an App Complaint / Issue
                    </span>
                    <span className="block text-[11.5px] text-[#71717A] truncate">
                      Scanner, Payment, Alarm or Login support
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setLegalModalTab('disclaimer')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FFFBEB]/60 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AlertTriangle className="w-[19px] h-[19px] text-[#D97706] shrink-0" />
                  <div className="min-w-0">
                    <span className="block font-semibold text-[14.5px] text-[#111111]">
                      Medical &amp; Wellness Disclaimer
                    </span>
                    <span className="block text-[11.5px] text-[#71717A] truncate">
                      Daily nutrition companion · Not medical advice or cure
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setLegalModalTab('terms')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <span className="font-semibold text-[14.5px] text-[#111111]">
                    Terms and Conditions
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setLegalModalTab('privacy')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                  <span className="font-semibold text-[14.5px] text-[#111111]">
                    Privacy Policy
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>
            </div>
          </section>

          {/* 5. ACCOUNT ACTIONS CARD */}
          <section className="space-y-2">
            <h2 className="text-[14px] font-bold text-[#71717A] px-1">Account Actions</h2>
            <div className="rounded-[24px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.045)] border border-black/[0.04] divide-y divide-black/[0.06] overflow-hidden">
              <button
                type="button"
                onClick={onLogout}
                className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-[#FAFAFB] text-left"
              >
                <LogOut className="w-[19px] h-[19px] text-[#18181B] shrink-0" />
                <span className="font-semibold text-[14.5px] text-[#111111]">Logout</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('delete_confirm')}
                className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-[#FEF2F2] text-left text-[#DC2626]"
              >
                <UserMinus className="w-[19px] h-[19px] shrink-0" />
                <span className="font-semibold text-[14.5px]">Delete Account</span>
              </button>
            </div>
          </section>

          {/* 6. COLLAPSIBLE SYSTEM & AI DIAGNOSTICS CARD */}
          <section className="rounded-[22px] bg-white border border-[#E5E7EB] overflow-hidden">
            <button
              type="button"
              data-testid="profile-diagnostics-toggle"
              aria-expanded={diagnosticsOpen}
              onClick={() => {
                const next = !diagnosticsOpen;
                setDiagnosticsOpen(next);
                if (next && !diagnosticsState) {
                  void runDiagnosticsCheck();
                }
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFAFB] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Server className="w-[18px] h-[18px] text-[#111827] shrink-0" />
                <div className="min-w-0">
                  <span className="block font-semibold text-[14px] text-[#111827]">
                    System &amp; AI Diagnostics
                  </span>
                  <span className="block text-[11.5px] text-[#6B7280] truncate">
                    Live verification for Gemini Vision, Search Grounding &amp; Cloud Sync
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#6B7280] shrink-0 transition-transform ${
                  diagnosticsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {diagnosticsOpen && (
              <div
                data-testid="profile-diagnostics-panel"
                className="px-4 pb-4 pt-2 border-t border-[#E5E7EB] space-y-2.5 text-[12px]"
              >
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2">
                    <span className="text-[#4B5563] font-medium">Gemini API Key</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        diagnosticsState?.geminiConfigured
                          ? 'bg-[#ECFDF5] text-[#065F46]'
                          : 'bg-[#FEF2F2] text-[#B91C1C]'
                      }`}
                    >
                      {diagnosticsLoading && !diagnosticsState
                        ? 'Checking...'
                        : diagnosticsState?.geminiConfigured
                          ? `Configured (${diagnosticsState.visionModel})`
                          : 'Not Configured'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2">
                    <span className="text-[#4B5563] font-medium">Google Search Grounding</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        diagnosticsState?.searchGroundingEnabled
                          ? 'bg-[#ECFDF5] text-[#065F46]'
                          : 'bg-[#FFFBEB] text-[#B45309]'
                      }`}
                    >
                      {diagnosticsLoading && !diagnosticsState
                        ? 'Checking...'
                        : diagnosticsState?.searchGroundingEnabled
                          ? 'Available'
                          : 'Unavailable'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2">
                    <span className="text-[#4B5563] font-medium">Firebase Auth &amp; Firestore</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        diagnosticsState?.firestoreConnected && cloudSynced
                          ? 'bg-[#ECFDF5] text-[#065F46]'
                          : 'bg-white border border-[#E5E7EB] text-[#374151]'
                      }`}
                    >
                      {diagnosticsLoading && !diagnosticsState
                        ? 'Probing...'
                        : diagnosticsState?.firestoreLabel ?? 'Local Device Mode'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2">
                    <span className="text-[#4B5563] font-medium flex items-center gap-1.5 shrink-0">
                      <Database className="w-3.5 h-3.5 text-[#6B7280]" />
                      <span>Cached Foods</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#111827] tabular-nums whitespace-nowrap">
                      {(diagnosticsState?.starterFoodsCount ?? FOOD_ENCYCLOPEDIA_ITEMS.length)} starter ·{' '}
                      {diagnosticsState?.liveCachedCount ?? getLocalCachedEncyclopediaFoods().length}{' '}
                      cached
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#6B7280]">
                    {diagnosticsState?.checkedAtLabel
                      ? `Last checked at ${diagnosticsState.checkedAtLabel}`
                      : 'Runs live server & Firestore probe'}
                  </span>
                  <button
                    type="button"
                    disabled={diagnosticsLoading}
                    onClick={() => void runDiagnosticsCheck()}
                    className="h-8 px-3 rounded-full bg-[#111827] text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#1F2937] disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${diagnosticsLoading ? 'animate-spin' : ''}`} />
                    <span>{diagnosticsLoading ? 'Checking...' : 'Refresh Checks'}</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Subtle App Version Label */}
          <p className="text-center text-[11.5px] font-mono font-semibold tracking-wider text-[#71717A] pt-1">
            v1.0.0
          </p>
        </>
      ) : (
        /* FOUNDER ADMIN LEADS, FEEDBACK & APP COMPLAINTS DASHBOARD (Exclusive to nikhilbaghel656@gmail.com) */
        <div className="space-y-4">
          {/* Admin Panel Section Tabs */}
          <div
            role="tablist"
            aria-label="Admin dashboard sections"
            className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#ECEEF2] border border-black/[0.06]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={adminSectionTab === 'leads'}
              onClick={() => setAdminSectionTab('leads')}
              className={`h-9 rounded-xl text-[11.5px] font-bold transition-all ${
                adminSectionTab === 'leads'
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#5F5E62] hover:text-[#111111]'
              }`}
            >
              Leads ({kpis.total})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={adminSectionTab === 'feedback'}
              onClick={() => setAdminSectionTab('feedback')}
              className={`h-9 rounded-xl text-[11.5px] font-bold transition-all ${
                adminSectionTab === 'feedback'
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#5F5E62] hover:text-[#111111]'
              }`}
            >
              Feedback ({feedbackCounts.All})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={adminSectionTab === 'complaints'}
              onClick={() => setAdminSectionTab('complaints')}
              data-testid="admin-app-complaints-tab"
              className={`h-9 rounded-xl text-[11.5px] font-bold transition-all ${
                adminSectionTab === 'complaints'
                  ? 'bg-[#18181B] text-white shadow-xs'
                  : 'text-[#5F5E62] hover:text-[#111111]'
              }`}
            >
              App Complaints ({complaintCounts.All})
            </button>
          </div>

          {adminSectionTab === 'leads' && (
            <>
              <section className="grid grid-cols-2 gap-3">
            <div className="rounded-[20px] bg-white border border-black/[0.06] p-4 shadow-xs">
              <span className="text-[12px] text-[#5F5E62]">Total Registered</span>
              <p className="font-display text-[26px] font-bold text-[#111111] tabular-nums mt-0.5">
                {kpis.total}
              </p>
            </div>
            <div className="rounded-[20px] bg-white border border-black/[0.06] p-4 shadow-xs">
              <span className="text-[12px] text-[#5F5E62]">Starter &amp; Trials</span>
              <p className="font-display text-[26px] font-bold text-[#10B981] tabular-nums mt-0.5">
                {kpis.starterAndTrials}
              </p>
            </div>
            <div className="rounded-[20px] bg-white border border-black/[0.06] p-4 shadow-xs">
              <span className="text-[12px] text-[#5F5E62]">Plus Users (₹500)</span>
              <p className="font-display text-[26px] font-bold text-[#111111] tabular-nums mt-0.5">
                {kpis.plus}
              </p>
            </div>
            <div className="rounded-[20px] bg-white border border-black/[0.06] p-4 shadow-xs">
              <span className="text-[12px] text-[#5F5E62]">Pro &amp; Elite Users</span>
              <p className="font-display text-[26px] font-bold text-[#D97706] tabular-nums mt-0.5">
                {kpis.proAndElite}
              </p>
            </div>
          </section>

          <section className="rounded-[22px] bg-white border border-black/[0.06] p-4 space-y-3 shadow-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#10B981]" />
              <h2 className="font-display text-[15px] font-bold text-[#111111]">
                Founder Alert Actions
              </h2>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleEmailLeadsToFounder}
                className="w-full h-11 rounded-full bg-[#18181B] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#27272A]"
              >
                <Mail className="w-4 h-4" />
                <span>Email Details to {ADMIN_EMAIL}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="w-full h-11 rounded-full bg-[#F3F4F6] text-[#111111] text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#E5E7EB]"
              >
                <Download className="w-4 h-4" />
                <span>Download All Users (CSV)</span>
              </button>
            </div>

            {emailSentNote && (
              <p className="text-[12px] font-medium text-[#065F46] bg-[#ECFDF5] rounded-xl p-2.5 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#10B981]" />
                <span>{emailSentNote}</span>
              </p>
            )}
          </section>

          <section className="rounded-[22px] bg-white border border-black/[0.06] p-4 space-y-3 shadow-xs">
            <div className="space-y-0.5">
              <h2 className="font-display text-[15px] font-bold text-[#111111]">
                Automated Silent Email Webhook
              </h2>
              <p className="text-[12px] text-[#5F5E62]">
                Paste a Formspree or Google Apps Script HTTPS URL to forward every new signup directly to {ADMIN_EMAIL}.
              </p>
            </div>
            <form onSubmit={handleSaveWebhook} className="space-y-2.5">
              <input
                id="webhook-url-input"
                type="url"
                value={webhookInput}
                onChange={(e) => setWebhookInput(e.target.value)}
                placeholder="https://formspree.io/f/your-id"
                className="w-full h-11 px-3.5 rounded-xl border border-black/[0.12] text-[13px] focus:outline-none focus:border-[#18181B]"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-full bg-[#10B981] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#059669]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Save Webhook Endpoint</span>
              </button>
            </form>
            {webhookMsg && (
              <p
                className={`text-[12px] font-medium rounded-xl p-2.5 ${
                  webhookMsg.type === 'ok'
                    ? 'bg-[#ECFDF5] text-[#065F46]'
                    : 'bg-[#FEF2F2] text-[#991B1B]'
                }`}
              >
                {webhookMsg.text}
              </p>
            )}
          </section>

          <section className="rounded-[22px] bg-white border border-black/[0.06] p-4 space-y-3 shadow-xs">
            <h2 className="font-display text-[15px] font-bold text-[#111111]">
              Registered Users ({filteredLeads.length})
            </h2>
            <div className="relative">
              <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-lead-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, +91 mobile, email, city..."
                className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-[#F8F9FA] border border-black/[0.08] text-[13px] focus:outline-none focus:border-[#18181B]"
              />
            </div>

            <div className="divide-y divide-black/[0.06] max-h-[320px] overflow-y-auto">
              {filteredLeads.map((lead) => (
                <div key={lead.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[14px] text-[#111111] truncate">
                      {lead.fullName}
                    </span>
                    <span className="text-[11px] font-semibold text-[#059669] shrink-0">
                      {lead.selectedPlan}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#5F5E62] flex flex-wrap gap-x-2 gap-y-0.5">
                    <span className="font-mono">{lead.mobileNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{lead.email}</span>
                  </div>
                  <div className="text-[11px] text-[#71717A] flex items-center justify-between">
                    <span>{lead.cityLocation}</span>
                    <span className="font-mono tabular-nums">{lead.registeredAtIst}</span>
                  </div>
                </div>
              ))}
              {filteredLeads.length === 0 && (
                <p className="py-6 text-center text-[13px] text-[#5F5E62]">
                  No registered users match your search.
                </p>
              )}
            </div>
          </section>
            </>
          )}

          {/* ADMIN USER FEEDBACK SECTION (Exclusive to nikhilbaghel656@gmail.com) */}
          {adminSectionTab === 'feedback' && (
          <section
            data-testid="admin-user-feedback-section"
            className="rounded-[22px] bg-white border border-[#D4AF37]/35 p-4 space-y-3 shadow-xs"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-[#D97706] fill-[#F59E0B] shrink-0" />
                <h2 className="font-display text-[15px] font-bold text-[#111111]">
                  User Feedback ({feedbackCounts.All})
                </h2>
              </div>
              <p className="text-[11px] font-mono text-[#059669] font-semibold pl-6">
                Auto-routed to {ADMIN_EMAIL}
              </p>
            </div>

            {/* Rating Filter Tabs: All, Amazing, Best, Better, Good */}
            <div
              role="tablist"
              aria-label="Filter user feedback by rating"
              className="flex flex-wrap items-center gap-1.5"
            >
              {RATING_FILTER_TABS.map((tab) => {
                const active = feedbackRatingFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFeedbackRatingFilter(tab)}
                    className={`h-7 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all ${
                      active
                        ? 'bg-[#061812] text-white border border-[#D4AF37]/50'
                        : 'bg-[#F4F5F7] text-[#52525B] hover:text-[#111111]'
                    }`}
                  >
                    {tab} ({feedbackCounts[tab]})
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-black/[0.06] max-h-[340px] overflow-y-auto">
              {filteredFeedback.map((fb) => (
                <div key={fb.id} className="py-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[13.5px] text-[#111111] truncate">
                      {fb.userName}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FEF9E7] border border-[#D4AF37]/40 text-[#8A6D1C] text-[11px] font-bold shrink-0">
                      {fb.rating}
                    </span>
                  </div>

                  {fb.topics.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {fb.topics.map((topic) => (
                        <span
                          key={topic}
                          className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#065F46] text-[10.5px] font-semibold"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  )}

                  {fb.message && (
                    <p className="text-[12.5px] text-[#3F3F46] leading-relaxed">{fb.message}</p>
                  )}

                  <div className="text-[11px] text-[#71717A] flex flex-wrap items-center justify-between gap-1 pt-0.5">
                    <span className="truncate">
                      {fb.userEmail}
                      {fb.userMobile ? ` · ${fb.userMobile}` : ''}
                    </span>
                    <span className="font-mono text-[10.5px] shrink-0">
                      {fb.activePlan} · {fb.submittedAtIst}
                    </span>
                  </div>
                </div>
              ))}
              {filteredFeedback.length === 0 && (
                <p className="py-6 text-center text-[13px] text-[#5F5E62]">
                  No user feedback submitted for this filter yet.
                </p>
              )}
            </div>
          </section>
          )}

          {/* ADMIN APP COMPLAINTS SECTION (Exclusive to nikhilbaghel656@gmail.com) */}
          {adminSectionTab === 'complaints' && (
            <section
              data-testid="admin-app-complaints-section"
              className="rounded-[22px] bg-white border border-[#FECACA] p-4 space-y-3 shadow-xs"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Flag className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <h2 className="font-display text-[15px] font-bold text-[#111111]">
                    App Complaints ({complaintCounts.All})
                  </h2>
                </div>
                <p className="text-[11px] font-mono text-[#DC2626] font-semibold pl-6">
                  Auto-routed via FormSubmit to {ADMIN_EMAIL}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Filter app complaints by category"
                className="flex flex-wrap items-center gap-1.5"
              >
                {COMPLAINT_FILTER_TABS.map((tab) => {
                  const active = complaintFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setComplaintFilter(tab)}
                      className={`h-7 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all ${
                        active
                          ? 'bg-[#18181B] text-white'
                          : 'bg-[#F4F5F7] text-[#52525B] hover:text-[#111111]'
                      }`}
                    >
                      {tab} ({complaintCounts[tab]})
                    </button>
                  );
                })}
              </div>

              <div className="divide-y divide-black/[0.06] max-h-[380px] overflow-y-auto">
                {filteredComplaints.map((cmp) => (
                  <div key={cmp.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[13.5px] text-[#111111] truncate">
                        {cmp.userName}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[10.5px] font-bold shrink-0">
                        {cmp.category}
                      </span>
                    </div>

                    <p className="text-[12.5px] text-[#3F3F46] leading-relaxed">
                      {cmp.description}
                    </p>

                    {(cmp.attachmentNote || cmp.screenshotName) && (
                      <div className="flex flex-wrap gap-1.5 text-[11px] text-[#52525B]">
                        {cmp.screenshotName && (
                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#065F46] font-semibold">
                            📎 {cmp.screenshotName}
                          </span>
                        )}
                        {cmp.attachmentNote && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F4F5F7] text-[#3F3F46]">
                            Note: {cmp.attachmentNote}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="text-[11px] text-[#71717A] flex flex-wrap items-center justify-between gap-1 pt-0.5">
                      <span className="truncate">
                        {cmp.userEmail}
                        {cmp.userMobile ? ` · ${cmp.userMobile}` : ''}
                      </span>
                      <span className="font-mono text-[10.5px] shrink-0">
                        {cmp.activePlan} · {cmp.submittedAtIst}
                      </span>
                    </div>
                  </div>
                ))}
                {filteredComplaints.length === 0 && (
                  <p className="py-6 text-center text-[13px] text-[#5F5E62]">
                    No app complaints reported in this category yet.
                  </p>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== PROFILE MODALS ==================== */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[390px] bg-white rounded-[28px] p-6 shadow-2xl space-y-4 max-h-[84vh] overflow-y-auto">
            {activeModal === 'personal' && (
              <form onSubmit={handleSavePersonal} className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#111111]">Personal details</h2>
                  <button type="button" onClick={() => setActiveModal(null)} aria-label="Close" className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#3F3F46]">Full Name</span>
                  <input type="text" required value={nameInput} onChange={(e) => setNameInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 text-[14px]" />
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#3F3F46]">Height (cm)</span>
                    <input type="number" min={120} max={230} value={heightInput} onChange={(e) => setHeightInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 font-mono text-[14px]" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#3F3F46]">Birth Year</span>
                    <input type="number" min={1940} max={2012} value={birthYearInput} onChange={(e) => setBirthYearInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 font-mono text-[14px]" />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#3F3F46]">City</span>
                    <input type="text" value={cityInput} onChange={(e) => setCityInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 text-[14px]" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#3F3F46]">State</span>
                    <input type="text" value={stateInput} onChange={(e) => setStateInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 text-[14px]" />
                  </label>
                </div>
                <button type="submit" className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px]">
                  Save Details
                </button>
              </form>
            )}

            {activeModal === 'preferences' && (
              <form onSubmit={handleSavePreferences} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#111111]">Food Preferences</h2>
                  <button type="button" onClick={() => setActiveModal(null)} aria-label="Close" className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  <span className="text-[12px] font-semibold text-[#3F3F46]">Diet Type</span>
                  <div className="grid grid-cols-2 gap-2">
                    {DIET_CHOICES.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDietInput(d)}
                        className={`h-10 rounded-xl text-[13px] font-semibold border transition-all ${
                          dietInput === d
                            ? 'bg-[#18181B] text-white border-[#18181B]'
                            : 'bg-[#F7F8FA] text-[#3F3F46] border-black/[0.06]'
                        }`}
                      >
                        {DIET_LABELS[d]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <span className="text-[12px] font-semibold text-[#3F3F46]">Food Allergies</span>
                  <div className="flex flex-wrap gap-2">
                    {ALLERGY_CHOICES.map((al) => {
                      const active = allergiesInput.includes(al.id);
                      return (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() => toggleAllergyChoice(al.id)}
                          className={`h-8 px-3 rounded-full text-[12px] font-semibold border ${
                            active
                              ? 'bg-[#ECFDF5] border-[#10B981] text-[#065F46]'
                              : 'bg-[#F7F8FA] border-black/[0.06] text-[#52525B]'
                          }`}
                        >
                          {al.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button type="submit" className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px]">
                  Save Preferences
                </button>
              </form>
            )}

            {activeModal === 'goals' && (
              <form onSubmit={handleSaveGoals} className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#111111]">Edit Nutrition Goals</h2>
                  <button type="button" onClick={() => setActiveModal(null)} aria-label="Close" className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#3F3F46]">Daily Calories</span>
                    <input type="number" min={1000} max={5000} value={calGoalInput} onChange={(e) => setCalGoalInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 font-mono font-bold text-[15px]" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#E05A5A]">Protein (g)</span>
                    <input type="number" min={30} max={350} value={proGoalInput} onChange={(e) => setProGoalInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 font-mono font-bold text-[15px]" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#D98A3A]">Carbs (g)</span>
                    <input type="number" min={40} max={600} value={carbGoalInput} onChange={(e) => setCarbGoalInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 font-mono font-bold text-[15px]" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#5B8DEF]">Fats (g)</span>
                    <input type="number" min={20} max={200} value={fatGoalInput} onChange={(e) => setFatGoalInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 font-mono font-bold text-[15px]" />
                  </label>
                </div>
                <button type="submit" className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px]">
                  Update Targets
                </button>
                {onOpenFitnessNutrition && (
                  <button
                    type="button"
                    data-testid="goals-modal-fitness-btn"
                    onClick={() => {
                      setActiveModal(null);
                      onOpenFitnessNutrition();
                    }}
                    className="w-full h-11 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:border-[#111827] text-[#111827] font-semibold text-[13px] inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Dumbbell className="w-4 h-4 text-[#10B981]" />
                    <span>
                      Fitness &amp; Activity Nutrition ({activeFitnessActivityName || 'General Fitness'})
                    </span>
                  </button>
                )}
              </form>
            )}

            {activeModal === 'weight' && (
              <form onSubmit={handleSaveWeight} className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#111111]">Goal &amp; Current Weight</h2>
                  <button type="button" onClick={() => setActiveModal(null)} aria-label="Close" className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#3F3F46]">Current (kg)</span>
                    <input type="number" step="0.1" min={25} max={250} value={curWeightInput} onChange={(e) => setCurWeightInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 font-mono font-bold text-[15px]" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#059669]">Goal (kg)</span>
                    <input type="number" step="0.1" min={30} max={220} value={goalWeightInput} onChange={(e) => setGoalWeightInput(e.target.value)} className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 font-mono font-bold text-[15px]" />
                  </label>
                </div>
                <button type="submit" className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px]">
                  Sync Weight &amp; BMI
                </button>
              </form>
            )}

            {activeModal === 'reminders' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#111111]">Tracking Reminders</h2>
                  <button type="button" onClick={() => setActiveModal(null)} aria-label="Close" className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {(
                  [
                    { key: 'breakfastReminder', label: 'Breakfast Check-in', time: '8:30 AM' },
                    { key: 'lunchReminder', label: 'Lunch Plate Scan', time: '1:30 PM' },
                    { key: 'dinnerReminder', label: 'Dinner Meal Log', time: '8:00 PM' },
                    { key: 'waterReminder', label: 'Hydration Nudge', time: 'Every 3 hrs' },
                  ] as const
                ).map((item) => (
                  <div key={item.key} className="flex items-center justify-between py-2 border-b border-black/[0.05] last:border-0">
                    <div>
                      <p className="font-semibold text-[14px] text-[#111111]">{item.label}</p>
                      <p className="text-[12px] text-[#71717A]">{item.time}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={trackingPrefs[item.key]}
                      onClick={() => handleToggleTrackingPref(item.key)}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                        trackingPrefs[item.key] ? 'bg-[#10B981]' : 'bg-[#D4D4D8]'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          trackingPrefs[item.key] ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                ))}
                <button type="button" onClick={() => setActiveModal(null)} className="w-full h-11 rounded-full bg-[#18181B] text-white font-semibold text-[14px]">
                  Done
                </button>
              </div>
            )}

            {activeModal === 'weight_history' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#111111]">Weight History</h2>
                  <button type="button" onClick={() => setActiveModal(null)} aria-label="Close" className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="divide-y divide-black/[0.06] max-h-[260px] overflow-y-auto">
                  {weightHistory.map((entry) => (
                    <div key={entry.id} className="py-2.5 flex items-center justify-between text-[13.5px]">
                      <span className="text-[#52525B] font-mono">{entry.dateKey}</span>
                      <span className="font-display font-bold text-[#111111] tabular-nums">
                        {entry.weightKg.toFixed(1)} kg
                      </span>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={openWeightModal} className="w-full h-11 rounded-full bg-[#18181B] text-white font-semibold text-[14px]">
                  + Log New Weight
                </button>
              </div>
            )}

            {activeModal === 'ring_colors' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#111111]">Ring Colors Explained</h2>
                  <button type="button" onClick={() => setActiveModal(null)} aria-label="Close" className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2.5 text-[13px]">
                  {[
                    { color: '#18181B', name: 'Calories Ring', desc: 'Tracks daily energy intake against your personalized calorie target.' },
                    { color: '#E05A5A', name: 'Protein Ring', desc: 'Tracks daily protein for lean muscle maintenance and satiety.' },
                    { color: '#D98A3A', name: 'Carbs Ring', desc: 'Tracks complex carbs from rotis, dal, rice, and seasonal produce.' },
                    { color: '#5B8DEF', name: 'Fats Ring', desc: 'Tracks healthy dietary fats and cooking oil / ghee balance.' },
                    { color: '#10B981', name: 'Food Health Score', desc: 'Reflects overall nutrient density, fiber, and balanced portions.' },
                  ].map((item) => (
                    <div key={item.name} className="flex items-start gap-3 rounded-2xl bg-[#F7F8FA] p-3">
                      <span className="w-3.5 h-3.5 rounded-full shrink-0 mt-1" style={{ backgroundColor: item.color }} />
                      <div>
                        <p className="font-bold text-[#111111]">{item.name}</p>
                        <p className="text-[#52525B] text-[12px] leading-snug">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeModal === 'feature_request' && (
              <form onSubmit={handleSubmitFeatureRequest} className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#111111]">Request a Feature</h2>
                  <button type="button" onClick={() => setActiveModal(null)} aria-label="Close" className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {featureSubmitted ? (
                  <div className="rounded-2xl bg-[#ECFDF5] p-4 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-[#10B981] mx-auto" />
                    <p className="font-display font-bold text-[#065F46]">Thank you! Request saved.</p>
                    <p className="text-[12.5px] text-[#047857]">Our HealthNutri AI product team reviews every user suggestion.</p>
                  </div>
                ) : (
                  <>
                    <input type="text" required value={featureTitle} onChange={(e) => setFeatureTitle(e.target.value)} placeholder="Feature title (e.g. Regional Thali Planner)" className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 text-[14px]" />
                    <textarea rows={3} value={featureDetails} onChange={(e) => setFeatureDetails(e.target.value)} placeholder="Describe how this would help your daily nutrition..." className="w-full rounded-2xl bg-[#F7F8FA] border border-black/[0.08] p-3.5 text-[13.5px] resize-none" />
                    <button type="submit" className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px]">
                      Submit Suggestion
                    </button>
                  </>
                )}
              </form>
            )}

            {activeModal === 'support' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#111111]">Support Email</h2>
                  <button type="button" onClick={() => setActiveModal(null)} aria-label="Close" className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[13.5px] text-[#52525B] leading-relaxed">
                  Need help with Indian meal accuracy, billing, or your account? Reach our team directly:
                </p>
                <div className="rounded-2xl bg-[#F7F8FA] p-4 font-mono text-[13.5px] font-semibold text-[#111111]">
                  {ADMIN_EMAIL}
                </div>
                <a
                  href={`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent('HealthNutri AI Support Request')}`}
                  className="w-full h-11 rounded-full bg-[#18181B] text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2"
                >
                  <Mail className="w-4 h-4" />
                  <span>Open Email App</span>
                </a>
              </div>
            )}

            {activeModal === 'pdf_report' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#111111]">
                    Summary Report (PDF / Print)
                  </h2>
                  <button type="button" onClick={() => setActiveModal(null)} aria-label="Close" className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="rounded-2xl bg-[#F7F8FA] border border-black/[0.06] p-4 space-y-2 text-[13px]">
                  <p className="font-display font-bold text-[15px] text-[#111111]">{account.fullName}</p>
                  <p className="text-[#52525B]">{account.onboarding.city}, {account.onboarding.state} · {DIET_LABELS[account.onboarding.dietPreference]}</p>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-black/[0.06] font-mono text-[12px]">
                    <div>Target: <strong>{account.targets.dailyCalories} kcal</strong></div>
                    <div>Logged: <strong>{todayIntake.calories} kcal</strong></div>
                    <div>Weight: <strong>{account.onboarding.currentWeightKg} kg</strong></div>
                    <div>BMI: <strong>{account.targets.bmi}</strong></div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-11 rounded-full bg-[#18181B] text-white font-semibold text-[13.5px] inline-flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print / Save PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSummaryReport}
                    className="h-11 rounded-full bg-[#F3F4F6] text-[#111111] font-semibold text-[13.5px] inline-flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download File</span>
                  </button>
                </div>
              </div>
            )}

            {activeModal === 'delete_confirm' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[19px] font-bold text-[#DC2626]">
                    Delete Account &amp; Data?
                  </h2>
                  <button
                    type="button"
                    disabled={deletingAccount}
                    onClick={() => setActiveModal(null)}
                    aria-label="Close"
                    className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[13.5px] text-[#52525B] leading-relaxed">
                  This permanently deletes your HealthNutri AI login account, cloud profile, daily
                  meal logs, 7-day meal plans &amp; alarms, feedback records, weigh-ins, and saved
                  progress photos. This action cannot be undone.
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={deletingAccount}
                    onClick={() => setActiveModal(null)}
                    className="h-11 rounded-full bg-[#F3F4F6] text-[#111111] font-semibold text-[14px] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deletingAccount}
                    onClick={async () => {
                      setDeletingAccount(true);
                      try {
                        await onDeleteAccount();
                        setActiveModal(null);
                      } finally {
                        setDeletingAccount(false);
                      }
                    }}
                    className="h-11 rounded-full bg-[#DC2626] text-white font-semibold text-[14px] disabled:opacity-60"
                  >
                    {deletingAccount ? 'Deleting...' : 'Delete Forever'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {legalModalTab && (
        <LegalDocumentsModal
          initialTab={legalModalTab}
          initialLanguage={account.onboarding.language}
          onClose={() => setLegalModalTab(null)}
        />
      )}
    </div>
  );
}
