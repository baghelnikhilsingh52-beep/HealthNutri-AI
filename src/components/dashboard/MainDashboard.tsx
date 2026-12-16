import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarClock,
  Camera,
  CheckCircle2,
  ChefHat,
  ChevronRight,
  Cloud,
  CloudOff,
  Crown,
  CupSoda,
  Download,
  Dumbbell,
  FileText,
  Flame,
  HeartPulse,
  Home,
  IndianRupee,
  MapPin,
  Plus,
  ShieldAlert,
  Sparkles,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  checkFeatureAccess,
  formatSubscriptionBadge,
  resolveEffectiveTier,
  type FeatureKey,
} from '../../config/planConfig';
import {
  isFeedbackPromptDismissed,
  markFeedbackPromptDismissed,
} from '../../services/feedbackService';
import {
  getSavedFitnessActivityForUser,
} from '../../services/fitnessActivityService';
import { loadLocalFoodRiskProfile } from '../../services/foodRiskProfileService';
import {
  getHabitLogForDate,
} from '../../services/habitTrackerService';
import {
  getHolisticCheckInsForDate,
  toggleHolisticCheckInForDate,
} from '../../services/holisticHabitService';
import {
  getWeeklyMealPlanForUser,
  hydrateWeeklyMealPlanFromCloud,
  saveWeeklyMealPlanForUser,
} from '../../services/mealPlannerService';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../services/firebase';
import {
  adjustManualSugarForUser,
  deleteMealForUser,
  getDailyIntake,
  getLoggedDateKeysForUser,
  hydrateCloudMealLogsForUser,
  logMealForUser,
  updateWaterGlassesForUser,
} from '../../services/userRegistry';
import {
  ensureAnalyticsWindowStarted,
  ensureMicronutrientsWindowStarted,
  formatLocalDateKey as getIstUsageDateKey,
  getDailyUsageRecord,
  hydrateDailyUsageFromCloud,
  recordModuleUsage,
  resetTodayUsageForTesting,
  setModuleUsageCount,
  simulateExpiredTimersForTesting,
} from '../../services/userUsageService';
import type {
  DailyIntake,
  DashboardTab,
  FeedbackRating,
  LoggedMeal,
  PaidPlanId,
  PlannedMealSlot,
  TriggeredMealAlarm,
  UsageCounterKey,
  UserAccount,
  UserUsageRecord,
  WeeklyMealPlanState,
} from '../../types/nutriscan';
import { getCounterRemaining } from '../../utils/usageLimitsEngine';
import {
  buildTueToMonWeek,
  computeStreakCount,
} from '../../utils/dashboardMetrics';
import { FEEDBACK_RATING_OPTIONS } from '../../utils/feedbackHelpers';
import {
  showMealBrowserNotification,
  speakMealAlarmAnnouncement,
  startMealAlarmSound,
  stopMealAlarmSound,
  stopMealAlarmVoice,
} from '../../utils/mealAlarmAudio';
import {
  checkDueMealAlarm,
  formatLocalDateKey,
  formatTime12h,
  getDayOfWeekKeyFromDateKey,
  getSlotsForDate,
  plannedSlotToLoggedMeal,
  type SnoozedAlarmRecord,
} from '../../utils/mealPlannerEngine';
import { UsageQuotaProvider } from '../../contexts/UsageQuotaContext';
import { BrandLogo } from '../BrandLogo';
import { BodyNutritionModal } from '../body/BodyNutritionModal';
import { Module2AiCoachModal } from '../coach/Module2AiCoachModal';
import { AppComplaintModal } from '../complaints/AppComplaintModal';
import { FoodEncyclopediaModal } from '../encyclopedia/FoodEncyclopediaModal';
import { FeedbackModal } from '../feedback/FeedbackModal';
import { FitnessNutritionModal } from '../fitness/FitnessNutritionModal';
import { HomeHolisticCheckInCard } from '../fitness/HomeHolisticCheckInCard';
import { ChaiSnacksHabitModal } from '../habits/ChaiSnacksHabitModal';
import { AiKitchenAssistantModal } from '../kitchen/AiKitchenAssistantModal';
import { NutritionMapModal } from '../maps/NutritionMapModal';
import { MealAlarmOverlay } from '../planner/MealAlarmOverlay';
import { MealPlannerModal } from '../planner/MealPlannerModal';
import { AffordableProteinModal } from '../protein/AffordableProteinModal';
import { FoodRiskAnalyzerModal } from '../risks/FoodRiskAnalyzerModal';
import { getFitnessActivityById, type FitnessActivityId } from '../../utils/fitnessNutritionEngine';
import { type UserFoodRiskProfile } from '../../utils/foodRiskAnalyzerEngine';
import { GRAMS_PER_SUGAR_TSP, type DailyHabitLog } from '../../utils/habitTrackerEngine';
import type { HolisticHabitId } from '../../utils/holisticSyncEngine';
import { PdfReportModal } from '../reports/PdfReportModal';
import { Module1FoodScanner } from '../scanner/Module1FoodScanner';
import { GroupsView } from './GroupsView';
import { HeroCardsCarousel } from './HeroCardsCarousel';
import { MealAnalysisModal } from './MealAnalysisModal';
import { ProfileView } from './ProfileView';
import { ProgressView } from './ProgressView';

interface MainDashboardProps {
  account: UserAccount;
  onAccountUpdated: (updated: UserAccount) => void;
  onOpenPricing: () => void;
  onSwitchAdminPlan: (planId: PaidPlanId) => Promise<void>;
  onToggleTrialExpiry: () => Promise<void>;
  onLogout: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

function MealThumb({
  src,
  alt,
  sizeClass = 'w-16 h-16 rounded-[16px]',
}: {
  src?: string;
  alt: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} bg-gradient-to-br from-[#ECFDF5] to-[#FEF3C7] flex items-center justify-center shrink-0 text-[#059669]`}
      >
        <Utensils className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} object-cover shrink-0 bg-[#F3F4F6]`}
    />
  );
}

export function MainDashboard({
  account,
  onAccountUpdated,
  onOpenPricing,
  onSwitchAdminPlan,
  onToggleTrialExpiry,
  onLogout,
  onDeleteAccount,
}: MainDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('home');
  const [dataRevision, setDataRevision] = useState(0);
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getIstUsageDateKey(today), [today]);

  // 7-day Tue -> Mon horizontal calendar strip matching reference screenshot
  const weekDays = useMemo(() => buildTueToMonWeek(today), [today]);

  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [intake, setIntake] = useState<DailyIntake>(() =>
    getDailyIntake(account.id, todayKey),
  );
  const [loggedDateKeys, setLoggedDateKeys] = useState<Set<string>>(() =>
    getLoggedDateKeysForUser(account.id),
  );
  const [dailyUsage, setDailyUsage] = useState<UserUsageRecord>(() =>
    getDailyUsageRecord(account.id, todayKey),
  );
  const [usageWindowNowMs, setUsageWindowNowMs] = useState<number>(() => Date.now());
  const [cloudSynced, setCloudSynced] = useState<boolean>(() =>
    Boolean(auth.currentUser?.emailVerified),
  );

  // Interactive modals & sheets
  const [scannerSheetOpen, setScannerSheetOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [mealPlannerOpen, setMealPlannerOpen] = useState(false);
  const [aiCoachOpen, setAiCoachOpen] = useState(false);
  const [aiCoachInitialQuestion, setAiCoachInitialQuestion] = useState<string | null>(null);
  const [encyclopediaOpen, setEncyclopediaOpen] = useState(false);
  const [bodyNutritionOpen, setBodyNutritionOpen] = useState(false);
  const [affordableProteinOpen, setAffordableProteinOpen] = useState(false);
  const [fitnessNutritionOpen, setFitnessNutritionOpen] = useState(false);
  const [habitTrackerOpen, setHabitTrackerOpen] = useState(false);
  const [aiKitchenOpen, setAiKitchenOpen] = useState(false);
  const [foodRisksOpen, setFoodRisksOpen] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [foodRisksInitialTab, setFoodRisksInitialTab] = useState<'matrix' | 'guards'>('matrix');
  const [foodRiskProfile, setFoodRiskProfile] = useState<UserFoodRiskProfile>(() =>
    loadLocalFoodRiskProfile(account),
  );
  const [todayHabitLog, setTodayHabitLog] = useState<DailyHabitLog>(() =>
    getHabitLogForDate(account.id, todayKey),
  );
  const [activeFitnessActivityId, setActiveFitnessActivityId] = useState<FitnessActivityId>(() =>
    getSavedFitnessActivityForUser(account.id, account.onboarding),
  );
  const [holisticHabits, setHolisticHabits] = useState<HolisticHabitId[]>(() =>
    getHolisticCheckInsForDate(account.id, todayKey),
  );
  const [complaintModalOpen, setComplaintModalOpen] = useState(false);
  const [complaintRevision, setComplaintRevision] = useState(0);
  const [pdfReportOpen, setPdfReportOpen] = useState(false);
  const [pdfDefaultIncludePlan, setPdfDefaultIncludePlan] = useState(true);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [feedbackInitialRating, setFeedbackInitialRating] = useState<FeedbackRating | null>(null);
  const [feedbackPromptHidden, setFeedbackPromptHidden] = useState<boolean>(() =>
    isFeedbackPromptDismissed(account.id),
  );
  const [feedbackRevision, setFeedbackRevision] = useState(0);
  const [streakSheetOpen, setStreakSheetOpen] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<LoggedMeal | null>(null);
  const [upgradePrompt, setUpgradePrompt] = useState<{ title: string; reason: string } | null>(
    null,
  );

  // 7-Day Meal Planner & Live Ringing Alarm State
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyMealPlanState>(() =>
    getWeeklyMealPlanForUser(account.id, account.onboarding.dietPreference),
  );
  const [activeAlarm, setActiveAlarm] = useState<TriggeredMealAlarm | null>(null);
  const dismissedAlarmsRef = useRef<Set<string>>(new Set());
  const snoozedAlarmsRef = useRef<SnoozedAlarmRecord[]>([]);
  const activeAlarmRef = useRef<TriggeredMealAlarm | null>(null);
  activeAlarmRef.current = activeAlarm;

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setCloudSynced(Boolean(firebaseUser?.emailVerified));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void hydrateCloudMealLogsForUser(account.id).then((changed) => {
      if (!cancelled && changed) {
        setIntake(getDailyIntake(account.id, selectedDateKey));
        setLoggedDateKeys(getLoggedDateKeysForUser(account.id));
        setDataRevision((r) => r + 1);
      }
    });
    void hydrateWeeklyMealPlanFromCloud(account.id, account.onboarding.dietPreference).then(
      (hydrated) => {
        if (!cancelled) setWeeklyPlan(hydrated);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [account.id, account.onboarding.dietPreference, selectedDateKey]);

  useEffect(() => {
    let cancelled = false;
    setDailyUsage(getDailyUsageRecord(account.id, todayKey));
    void hydrateDailyUsageFromCloud(account.id, todayKey).then((hydrated) => {
      if (!cancelled) setDailyUsage(hydrated);
    });
    const timer = window.setInterval(() => {
      setUsageWindowNowMs(Date.now());
    }, 15_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [account.id, todayKey]);

  const triggerRingingAlarm = useCallback((alarm: TriggeredMealAlarm) => {
    setActiveAlarm(alarm);
    startMealAlarmSound();
    speakMealAlarmAnnouncement(alarm.slot.slotLabel, alarm.slot.dishName);
    showMealBrowserNotification(
      alarm.slot.slotLabel,
      alarm.slot.dishName,
      alarm.triggeredAtLabel,
    );
  }, []);

  const stopActiveAlarmAudio = useCallback(() => {
    stopMealAlarmSound();
    stopMealAlarmVoice();
  }, []);

  // Background 1-second real-time clock watcher comparing current Sun–Sat & HH:MM against active meal alarms
  useEffect(() => {
    const timer = setInterval(() => {
      if (activeAlarmRef.current) return;
      const due = checkDueMealAlarm(
        weeklyPlan,
        new Date(),
        dismissedAlarmsRef.current,
        snoozedAlarmsRef.current,
      );
      if (due) {
        snoozedAlarmsRef.current = snoozedAlarmsRef.current.filter(
          (s) => s.alarmKey !== due.alarmKey,
        );
        triggerRingingAlarm(due);
      }
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [weeklyPlan, triggerRingingAlarm]);

  useEffect(() => {
    return () => {
      stopMealAlarmSound();
      stopMealAlarmVoice();
    };
  }, []);

  const initials =
    account.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('') || 'NS';

  const effectiveTier = resolveEffectiveTier(account.subscription);
  const planBadgeText = formatSubscriptionBadge(account.subscription);
  const streakCount = useMemo(
    () => computeStreakCount(loggedDateKeys, today),
    [loggedDateKeys, today],
  );

  const refreshLoggedDates = () => {
    setLoggedDateKeys(getLoggedDateKeysForUser(account.id));
    setDataRevision((r) => r + 1);
  };

  const handleSelectDate = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    setIntake(getDailyIntake(account.id, dateKey));
    setHolisticHabits(getHolisticCheckInsForDate(account.id, dateKey));
    setTodayHabitLog(getHabitLogForDate(account.id, dateKey));
  };

  const handleToggleHolisticHabit = (habitId: HolisticHabitId) => {
    const next = toggleHolisticCheckInForDate(account.id, selectedDateKey, habitId);
    setHolisticHabits(next);
  };

  const handleRecordUsage = useCallback(
    (key: UsageCounterKey, amount = 1) => {
      const updated = recordModuleUsage(account.id, key, amount, todayKey);
      setDailyUsage(updated);
    },
    [account.id, todayKey],
  );

  const handleSetUsageCount = useCallback(
    (key: UsageCounterKey, count: number) => {
      const updated = setModuleUsageCount(account.id, key, count, todayKey);
      setDailyUsage((prev) => (prev[key] === updated[key] ? prev : updated));
    },
    [account.id, todayKey],
  );

  const handleMicronutrientsViewed = useCallback(() => {
    const updated = ensureMicronutrientsWindowStarted(account.id, todayKey);
    setDailyUsage((prev) =>
      prev.micronutrientsFirstOpenedAt === updated.micronutrientsFirstOpenedAt ? prev : updated,
    );
  }, [account.id, todayKey]);

  const handleAnalyticsViewed = useCallback(() => {
    const updated = ensureAnalyticsWindowStarted(account.id, todayKey);
    setDailyUsage((prev) =>
      prev.analyticsFirstOpenedAt === updated.analyticsFirstOpenedAt ? prev : updated,
    );
  }, [account.id, todayKey]);

  const handleSimulateTimerBlur = useCallback(() => {
    const updated = simulateExpiredTimersForTesting(account.id, todayKey);
    setDailyUsage(updated);
    setUsageWindowNowMs(Date.now());
  }, [account.id, todayKey]);

  const handleResetUsageTimers = useCallback(() => {
    const updated = resetTodayUsageForTesting(account.id, todayKey);
    setDailyUsage(updated);
    setUsageWindowNowMs(Date.now());
  }, [account.id, todayKey]);

  const handleProgressPhotoCountChanged = useCallback(
    (count: number) => {
      handleSetUsageCount('progressPhotosCount', count);
    },
    [handleSetUsageCount],
  );

  const handleGroupsCountChanged = useCallback(
    (count: number) => {
      handleSetUsageCount('groupsJoinedCount', count);
    },
    [handleSetUsageCount],
  );

  const showUpgradePrompt = useCallback((title: string, reason: string) => {
    setUpgradePrompt({ title, reason });
  }, []);

  const tryOpenFeature = (feature: FeatureKey, featureTitle: string, onAllowed: () => void) => {
    const scansCount = dailyUsage.scansUsed;
    const access = checkFeatureAccess(account.subscription, feature, scansCount);
    if (!access.allowed) {
      setUpgradePrompt({
        title: featureTitle,
        reason:
          access.reason ??
          'Upgrade to Plus (₹500), Pro (₹3,000), or Elite (₹4,500) to unlock higher daily limits.',
      });
      return;
    }
    onAllowed();
  };

  const tryConsumeCounter = useCallback(
    (
      key: UsageCounterKey,
      featureTitle: string,
      onAllowed: () => void,
      incrementBy = 1,
    ) => {
      if (effectiveTier === 'trial_expired') {
        setUpgradePrompt({
          title: featureTitle,
          reason:
            'Your 4-day Elite free trial has ended. Choose Starter (₹300), Plus (₹500), Pro (₹3,000), or Elite (₹4,500).',
        });
        return;
      }
      const quota = getCounterRemaining(dailyUsage, effectiveTier, key);
      if (quota.limit === 0) {
        setUpgradePrompt({
          title: featureTitle,
          reason: `${featureTitle} is included starting on Plus (₹500/mo), Pro (₹3,000/yr), and Elite (₹4,500/yr).`,
        });
        return;
      }
      if (quota.isReached) {
        setUpgradePrompt({
          title: `${featureTitle} Limit Reached`,
          reason: `You have used all ${quota.limit} on your current plan today. Upgrade to Plus, Pro, or Elite for higher or unlimited access.`,
        });
        return;
      }
      if (incrementBy > 0) {
        handleRecordUsage(key, incrementBy);
      }
      onAllowed();
    },
    [dailyUsage, effectiveTier, handleRecordUsage],
  );

  const handleSaveScannedMeal = (meal: Omit<LoggedMeal, 'id'>) => {
    const next = logMealForUser(account.id, selectedDateKey, meal, false);
    setIntake(next);
    refreshLoggedDates();
    setScannerSheetOpen(false);
  };

  const handleDeleteMeal = (mealId: string) => {
    const next = deleteMealForUser(account.id, selectedDateKey, mealId);
    setIntake(next);
    refreshLoggedDates();
    setSelectedMeal(null);
  };

  const handleAddWaterGlass = () => {
    const next = updateWaterGlassesForUser(account.id, selectedDateKey, 1);
    setIntake(next);
    setDataRevision((r) => r + 1);
  };

  const handleRemoveWaterGlass = () => {
    const next = updateWaterGlassesForUser(account.id, selectedDateKey, -1);
    setIntake(next);
    setDataRevision((r) => r + 1);
  };

  const handleAdjustSugar = (deltaGrams: number) => {
    const next = adjustManualSugarForUser(account.id, selectedDateKey, deltaGrams);
    setIntake(next);
    setDataRevision((r) => r + 1);
  };

  const openScanner = () => {
    setQuickMenuOpen(false);
    tryOpenFeature('ai_food_scanner', 'AI Food Scanner', () => setScannerSheetOpen(true));
  };

  const openAiCoachWithQuota = (initialQuestion: string | null = null) => {
    setQuickMenuOpen(false);
    if (initialQuestion?.trim()) {
      tryConsumeCounter(
        'aiQuestionsUsed',
        'Personal AI Nutrition Assistant',
        () => {
          setAiCoachInitialQuestion(initialQuestion);
          setAiCoachOpen(true);
        },
        0,
      );
      return;
    }
    if (effectiveTier === 'trial_expired') {
      showUpgradePrompt(
        'Personal AI Nutrition Assistant',
        'Your 4-day Elite free trial has ended. Choose Starter (₹300), Plus (₹500), Pro (₹3,000), or Elite (₹4,500).',
      );
      return;
    }
    setAiCoachInitialQuestion(null);
    setAiCoachOpen(true);
  };

  const openEncyclopediaWithQuota = () => {
    setQuickMenuOpen(false);
    if (effectiveTier === 'trial_expired') {
      showUpgradePrompt(
        'Food Encyclopedia (A–Z)',
        'Your 4-day Elite free trial has ended. Choose Starter (₹300), Plus (₹500), Pro (₹3,000), or Elite (₹4,500).',
      );
      return;
    }
    setEncyclopediaOpen(true);
  };

  const openBodyImpactWithQuota = () => {
    setQuickMenuOpen(false);
    if (effectiveTier === 'trial_expired') {
      showUpgradePrompt(
        'Body Impact (A–P)',
        'Your 4-day Elite free trial has ended. Choose Starter (₹300), Plus (₹500), Pro (₹3,000), or Elite (₹4,500).',
      );
      return;
    }
    setBodyNutritionOpen(true);
  };

  const openAffordableProteinWithQuota = () => {
    setQuickMenuOpen(false);
    if (effectiveTier === 'trial_expired') {
      showUpgradePrompt(
        'Affordable Protein & Price ₹',
        'Your 4-day Elite free trial has ended. Choose Starter (₹300), Plus (₹500), Pro (₹3,000), or Elite (₹4,500).',
      );
      return;
    }
    setAffordableProteinOpen(true);
  };

  const openFitnessWithQuota = () => {
    setQuickMenuOpen(false);
    tryConsumeCounter(
      'fitnessChecksUsed',
      'Fitness & Activity Nutrition',
      () => {
        setFitnessNutritionOpen(true);
      },
      0,
    );
  };

  const openAiKitchenWithQuota = () => {
    setQuickMenuOpen(false);
    tryConsumeCounter(
      'aiKitchenUsed',
      'AI Kitchen & Smart Grocery',
      () => {
        setAiKitchenOpen(true);
      },
      0,
    );
  };

  const openPdfReportWithQuota = (includePlan = true) => {
    setQuickMenuOpen(false);
    tryConsumeCounter('reportsUsed', 'Food Report (PDF)', () => {
      setPdfDefaultIncludePlan(includePlan);
      setPdfReportOpen(true);
    });
  };

  const handleWeeklyPlanChange = (nextPlan: WeeklyMealPlanState) => {
    const saved = saveWeeklyMealPlanForUser(account.id, nextPlan);
    setWeeklyPlan(saved);
  };

  const handleLogPlannedMeal = (dateKey: string, meal: Omit<LoggedMeal, 'id'>) => {
    const next = logMealForUser(account.id, dateKey, meal, false);
    if (dateKey === selectedDateKey) {
      setIntake(next);
    }
    handleRecordUsage('mealSlotsUsed', 1);
    refreshLoggedDates();
  };

  const handleLogEncyclopediaMeal = (meal: Omit<LoggedMeal, 'id'>) => {
    const next = logMealForUser(account.id, selectedDateKey, meal, false);
    setIntake(next);
    refreshLoggedDates();
  };

  const handleTestAlarmNow = (slot: PlannedMealSlot, dateKey: string) => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    triggerRingingAlarm({
      alarmKey: `test_${Date.now()}`,
      dateKey,
      dayKey: getDayOfWeekKeyFromDateKey(dateKey),
      slot,
      triggeredAtLabel: formatTime12h(hhmm),
      isTest: true,
    });
  };

  const handleAlarmMarkEaten = () => {
    if (!activeAlarm) return;
    stopActiveAlarmAudio();
    dismissedAlarmsRef.current.add(activeAlarm.alarmKey);
    const todayKey = formatLocalDateKey(new Date());
    const logged = plannedSlotToLoggedMeal(activeAlarm.slot, activeAlarm.triggeredAtLabel);
    handleLogPlannedMeal(todayKey, logged);
    setActiveAlarm(null);
  };

  const handleAlarmSnooze = () => {
    if (!activeAlarm) return;
    stopActiveAlarmAudio();
    const snoozeKey = `${activeAlarm.alarmKey}_snooze_${Date.now()}`;
    dismissedAlarmsRef.current.add(activeAlarm.alarmKey);
    snoozedAlarmsRef.current = [
      ...snoozedAlarmsRef.current,
      {
        alarmKey: snoozeKey,
        triggerAtMs: Date.now() + 10 * 60 * 1000,
        dayKey: activeAlarm.dayKey,
        dateKey: activeAlarm.dateKey,
        slot: activeAlarm.slot,
      },
    ];
    setActiveAlarm(null);
  };

  const handleAlarmDismiss = () => {
    if (!activeAlarm) return;
    stopActiveAlarmAudio();
    dismissedAlarmsRef.current.add(activeAlarm.alarmKey);
    setActiveAlarm(null);
  };

  const openFeedbackWithRating = (rating: FeedbackRating | null = null) => {
    setFeedbackInitialRating(rating);
    setFeedbackModalOpen(true);
  };

  const handleDismissFeedbackPrompt = () => {
    markFeedbackPromptDismissed(account.id);
    setFeedbackPromptHidden(true);
  };

  const loggedThisWeekCount = weekDays.filter((d) => loggedDateKeys.has(d.dateKey)).length;
  const hasAtLeastOneLoggedMeal = loggedDateKeys.size > 0 || intake.mealsLogged.length > 0;

  const todayPlannerSlots = useMemo(
    () => getSlotsForDate(weeklyPlan, selectedDateKey),
    [weeklyPlan, selectedDateKey],
  );
  const activeAlarmsCount = useMemo(
    () => todayPlannerSlots.filter((s) => s.alarmEnabled).length,
    [todayPlannerSlots],
  );
  const nextScheduledSlot = useMemo(() => {
    const now = new Date();
    const curHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return (
      todayPlannerSlots.find((s) => s.time24 >= curHHMM) ??
      todayPlannerSlots[0] ??
      null
    );
  }, [todayPlannerSlots]);

  const quotaContextValue = useMemo(
    () => ({
      dailyUsage,
      effectiveTier,
      tryConsumeCounter,
      recordUsageCounter: handleRecordUsage,
      showUpgradePrompt,
      setUsageCount: handleSetUsageCount,
      openPricing: onOpenPricing,
    }),
    [
      dailyUsage,
      effectiveTier,
      tryConsumeCounter,
      handleRecordUsage,
      showUpgradePrompt,
      handleSetUsageCount,
      onOpenPricing,
    ],
  );

  return (
    <UsageQuotaProvider value={quotaContextValue}>
    <div className="min-h-screen flex flex-col">
      {/* Top Header — Brand logo + HealthNutri AI on left, interactive Streak flame pill on right (Home tab) */}
      {activeTab === 'home' && (
        <header className="sticky top-0 z-30 bg-[#F7F8FA]/80 backdrop-blur-md px-4 sm:px-5 pt-5 pb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo variant="header" size="sm" showWordmark={false} />
            <span className="font-display font-extrabold text-[19px] sm:text-[22px] tracking-tight text-[#111111] whitespace-nowrap leading-none truncate">
              HealthNutri <span className="text-[#10B981]">AI</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span
              data-testid="home-cloud-sync-pill"
              title={
                cloudSynced
                  ? 'Meal logs, habits & plans synced to Firebase Firestore'
                  : 'Saving locally on this device · Sign in with verified account to sync across devices'
              }
              className={`h-7 sm:h-8 px-2 sm:px-2.5 rounded-full border inline-flex items-center gap-1 text-[10px] sm:text-[10.5px] font-semibold whitespace-nowrap ${
                cloudSynced
                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                  : 'bg-white border-[#E5E7EB] text-[#6B7280]'
              }`}
            >
              {cloudSynced ? (
                <Cloud className="w-3 h-3 text-[#10B981] shrink-0" />
              ) : (
                <CloudOff className="w-3 h-3 text-[#9CA3AF] shrink-0" />
              )}
              <span className="sm:hidden">{cloudSynced ? 'Synced' : 'Local'}</span>
              <span className="hidden sm:inline">
                {cloudSynced ? 'Cloud Synced' : 'Local Mode'}
              </span>
            </span>

            {/* Interactive Streak Flame Pill */}
            <button
              type="button"
              onClick={() => setStreakSheetOpen(true)}
              aria-label={`Daily streak: ${streakCount} days. Tap for streak and plan details`}
              className="h-8 sm:h-9 px-3 sm:px-3.5 rounded-full bg-white shadow-[0_4px_14px_rgba(17,17,17,0.06)] border border-black/[0.04] inline-flex items-center gap-1.5 shrink-0 hover:shadow-[0_6px_18px_rgba(17,17,17,0.09)] active:scale-[0.97] transition-all"
            >
              <Flame className="w-[16px] h-[16px] sm:w-[17px] sm:h-[17px] text-[#F59E0B] fill-[#F59E0B]" />
              <span className="font-display font-bold text-[14px] sm:text-[14.5px] text-[#111111] tabular-nums leading-none">
                {streakCount}
              </span>
            </button>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main className={`flex-1 px-5 ${activeTab === 'home' ? 'pt-1' : 'pt-5'}`}>
        {activeTab === 'home' && (
          <div className="space-y-4 pb-32">
            {/* Trial Expired Banner (Non-intrusive, preserves planConfig.ts gating) */}
            {effectiveTier === 'trial_expired' && (
              <div className="rounded-[20px] bg-[#FEF2F2] border border-[#FECACA] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <BrandLogo variant="compact" size="sm" showWordmark={false} />
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#991B1B]">Free Trial Ended</p>
                    <p className="text-[12px] text-[#7F1D1D]">
                      Choose Starter (₹300), Plus (₹500), Pro (₹3,000), or Elite (₹4,500).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="px-3.5 py-2 rounded-full bg-[#18181B] text-white text-[12px] font-semibold shrink-0"
                >
                  Upgrade
                </button>
              </div>
            )}

            {/* 7-Day Horizontal Calendar Strip (Tue -> Mon) */}
            <section
              aria-label="Weekly calendar selector"
              className="grid grid-cols-7 gap-1 items-center pt-1"
            >
              {weekDays.map((day) => {
                const isSelected = day.dateKey === selectedDateKey;
                const isLogged = loggedDateKeys.has(day.dateKey);

                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => handleSelectDate(day.dateKey)}
                    aria-pressed={isSelected}
                    aria-label={`${day.dayShort} ${day.dayNumPadded}${
                      day.isToday ? ', today' : ''
                    }${isLogged ? ', meals logged' : ', no meals logged'}`}
                    className={`flex flex-col items-center justify-center py-2 px-1 rounded-[20px] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]/30 ${
                      isSelected
                        ? 'bg-white shadow-[0_6px_18px_rgba(17,17,17,0.06)]'
                        : 'bg-transparent hover:bg-white/50'
                    }`}
                  >
                    <span
                      className={`text-[12px] leading-none mb-2 ${
                        isSelected
                          ? 'font-bold text-[#111111]'
                          : day.isFuture
                            ? 'font-medium text-[#A1A1AA]'
                            : 'font-medium text-[#3F3F46]'
                      }`}
                    >
                      {day.dayShort}
                    </span>
                    <span
                      className={`w-[38px] h-[38px] rounded-full flex items-center justify-center font-display text-[14px] tabular-nums transition-all ${
                        isSelected
                          ? 'border-[2.2px] border-[#18181B] text-[#111111] font-bold bg-white'
                          : isLogged
                            ? 'border-[2px] border-[#10B981] bg-[#ECFDF5]/70 text-[#065F46] font-bold'
                            : day.isFuture
                              ? 'border-[1.6px] border-[#D4D4D8] text-[#A1A1AA] font-semibold'
                              : 'border-[1.8px] border-dashed border-[#71717A] text-[#18181B] font-semibold'
                      }`}
                    >
                      {day.dayNumPadded}
                    </span>
                  </button>
                );
              })}
            </section>

            {/* Module 5 (Part 2 of 2): Compact Active Profile & Daily Holistic Check-In Widget */}
            <HomeHolisticCheckInCard
              activeActivityId={activeFitnessActivityId}
              completedHabits={holisticHabits}
              onToggleHabit={handleToggleHolisticHabit}
              onChangeActivityMode={openFitnessWithQuota}
            />

            {/* Prominent AI Daily Food & Nutrition Planner Card right next to the 7-day calendar strip */}
            <section aria-label="AI Daily Food and Nutrition Planner quick access">
              <button
                type="button"
                data-testid="home-meal-planner-card"
                onClick={() => setMealPlannerOpen(true)}
                className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                    <CalendarClock className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-[14.5px] text-[#111827] truncate">
                        AI Daily Food &amp; Nutrition Planner
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0">
                        <Bell className="w-2.5 h-2.5" />
                        {activeAlarmsCount} alarms
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#374151] text-[10px] font-semibold tabular-nums shrink-0">
                        {getCounterRemaining(dailyUsage, effectiveTier, 'mealSlotsUsed').badgeText}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                      {nextScheduledSlot
                        ? `Next: ${formatTime12h(nextScheduledSlot.time24)} · ${nextScheduledSlot.dishName}`
                        : '10 Indian meal modes · Flexible routine & voice alarms'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
              </button>
            </section>

            {/* Module 2: Google-Grounded AI Health, Lifestyle & Food Coach Quick-Access Card */}
            <section aria-label="AI Health and Food Coach quick access">
              <button
                type="button"
                data-testid="home-ai-coach-card"
                onClick={() => openAiCoachWithQuota(null)}
                className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-black/[0.045] px-4 py-3 flex items-center justify-between gap-3 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#061812] border border-[#D4AF37]/45 text-[#34D399] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-[14.5px] text-[#111827] truncate">
                        Personal AI Nutrition Assistant
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#374151] text-[10px] font-semibold tabular-nums shrink-0">
                        {getCounterRemaining(dailyUsage, effectiveTier, 'aiQuestionsUsed').badgeText}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                      Food science cards, roti fiber tables, cooking pairings &amp; + Buy chips
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>
            </section>

            {/* Module 2 (Part 1 of 4): India's Complete Food Intelligence Encyclopedia (A–Z) */}
            <section aria-label="Food Encyclopedia quick access">
              <button
                type="button"
                data-testid="home-food-encyclopedia-card"
                onClick={openEncyclopediaWithQuota}
                className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-[14.5px] text-[#111827]">
                        Food Encyclopedia (A–Z)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#374151] text-[10px] font-semibold tabular-nums shrink-0">
                        {getCounterRemaining(dailyUsage, effectiveTier, 'encyclopediaItemsOpened').badgeText}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                      8 categories · Common &amp; rare sabzi, fruits, brands &amp; state foods
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>
            </section>

            {/* Module 3 (Part 1 of 2): Body Nutrition Intelligence System (A–H) */}
            <section aria-label="Body Nutrition Intelligence quick access">
              <button
                type="button"
                data-testid="home-body-impact-card"
                onClick={openBodyImpactWithQuota}
                className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] flex items-center justify-center shrink-0">
                    <HeartPulse className="w-5 h-5 text-[#10B981]" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-[14.5px] text-[#111827]">
                        Body Impact (A–H)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#374151] text-[10px] font-semibold tabular-nums shrink-0">
                        {getCounterRemaining(dailyUsage, effectiveTier, 'bodyChecksUsed').badgeText}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                      Skin, Hair, Liver, Heart, Bone, Digestion, Brain &amp; Muscle
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>
            </section>

            {/* Module 4 (Part 1 of 2): Affordable Protein & Grocery Price Intelligence */}
            <section aria-label="Affordable Protein and Grocery Price Intelligence quick access">
              <button
                type="button"
                data-testid="home-affordable-protein-card"
                onClick={openAffordableProteinWithQuota}
                className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] flex items-center justify-center shrink-0">
                    <IndianRupee className="w-5 h-5 text-[#10B981]" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-[14.5px] text-[#111827]">
                        Affordable Protein &amp; Price ₹
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#374151] text-[10px] font-semibold tabular-nums shrink-0">
                        {getCounterRemaining(dailyUsage, effectiveTier, 'localShopsUsed').badgeText} shops
                      </span>
                    </div>
                    <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                      Protein per ₹10 · City dairy/mandi rates &amp; monthly budget planner
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>
            </section>

            {/* Module 5 (Part 1 of 2): Food, Fitness & Exercise Nutrition */}
            <section aria-label="Fitness and Activity Nutrition quick access">
              {(() => {
                const fitQuota = getCounterRemaining(dailyUsage, effectiveTier, 'fitnessChecksUsed');
                return (
                  <button
                    type="button"
                    data-testid="home-fitness-nutrition-card"
                    onClick={openFitnessWithQuota}
                    className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] text-[#111827] flex items-center justify-center shrink-0">
                        <Dumbbell className="w-5 h-5 text-[#10B981]" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display font-bold text-[14.5px] text-[#111827]">
                            Fitness &amp; Activity Nutrition
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums shrink-0 ${
                              fitQuota.limit === 0
                                ? 'bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]'
                                : 'bg-[#F8F9FA] border border-[#E5E7EB] text-[#374151]'
                            }`}
                          >
                            {fitQuota.limit === 0 ? 'Plus+' : fitQuota.badgeText}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                          {getFitnessActivityById(activeFitnessActivityId).shortName} · Pre/post whole foods, hydration &amp; wellness
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                  </button>
                );
              })()}
            </section>

            {/* Module 7 (Part 1 of 2): Chai, Snacks & Daily Food Habit Tracker */}
            <section aria-label="Chai, Snacks and Daily Food Habit Tracker quick access">
              <button
                type="button"
                data-testid="home-habit-tracker-card"
                onClick={() => setHabitTrackerOpen(true)}
                className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] flex items-center justify-center shrink-0">
                    <CupSoda className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-[14.5px] text-[#111827] truncate">
                        Chai, Snacks &amp; Habit Tracker
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#374151] text-[10px] font-semibold tabular-nums shrink-0">
                        {(() => {
                          const hq = getCounterRemaining(dailyUsage, effectiveTier, 'habitsSelectedCount');
                          return hq.isUnlimited ? 'All 9 · Unlimited' : `${hq.limit} items`;
                        })()}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#6B7280] truncate mt-0.5 tabular-nums">
                      {todayHabitLog.teaCups > 0 ||
                      todayHabitLog.addedSugarTsp > 0 ||
                      todayHabitLog.biscuitsCount > 0 ||
                      todayHabitLog.waterGlasses > 0
                        ? `${todayHabitLog.teaCups} chai · ${todayHabitLog.addedSugarTsp * GRAMS_PER_SUGAR_TSP}g sugar · ${todayHabitLog.biscuitsCount} biscuits · ${todayHabitLog.waterGlasses} water`
                        : 'Track chai, sugar, biscuits, namkeen, water & smart Indian swaps'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>
            </section>

            {/* Module 8 (Part 1 of 2): Smart Grocery Intelligence & AI Kitchen Assistant */}
            <section aria-label="AI Kitchen and Smart Grocery quick access">
              {(() => {
                const kitchenQuota = getCounterRemaining(dailyUsage, effectiveTier, 'aiKitchenUsed');
                return (
                  <button
                    type="button"
                    data-testid="home-ai-kitchen-card"
                    onClick={openAiKitchenWithQuota}
                    className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                        <ChefHat className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display font-bold text-[14.5px] text-[#111827] truncate">
                            AI Kitchen &amp; Smart Grocery
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums shrink-0 ${
                              kitchenQuota.limit === 0
                                ? 'bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]'
                                : 'bg-[#F8F9FA] border border-[#E5E7EB] text-[#374151]'
                            }`}
                          >
                            {kitchenQuota.limit === 0 ? 'Plus+' : kitchenQuota.badgeText}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                          Pantry recipes, swaps, ₹ grocery planner, seasonal picks &amp; food compare
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                  </button>
                );
              })()}
            </section>

            {/* Module 9 (Part 1 of 2): Food Risk & Health Consideration Analyzer */}
            <section aria-label="Food Risks and Allergy Guard quick access">
              <button
                type="button"
                data-testid="home-food-risks-card"
                onClick={() => {
                  setFoodRisksInitialTab('matrix');
                  setFoodRisksOpen(true);
                }}
                className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-[14.5px] text-[#111827] truncate">
                        Food Risks &amp; Allergy Guard
                      </span>
                      <span className="text-[10.5px] font-bold text-[#059669] shrink-0 tabular-nums">
                        {foodRiskProfile.allergies.length +
                          foodRiskProfile.customAllergies.length +
                          foodRiskProfile.dietaryCautions.length >
                        0
                          ? `${
                              foodRiskProfile.allergies.length +
                              foodRiskProfile.customAllergies.length +
                              foodRiskProfile.dietaryCautions.length
                            } Guards`
                          : 'ICMR-NIN'}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                      Personal allergies, dietary cautions &amp; Benefits vs Risks analyzer
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>
            </section>

            {/* Interactive Google Maps: Nearby Healthy Food Stores & Dietitians */}
            <section aria-label="Healthy Stores and Dietitian Map quick access">
              <button
                type="button"
                data-testid="home-nutrition-map-card"
                onClick={() => setMapModalOpen(true)}
                className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-[14.5px] text-[#111827] truncate">
                        Healthy Stores &amp; Dietitian Map
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#059669] text-[10px] font-bold shrink-0">
                        Google Maps
                      </span>
                    </div>
                    <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                      Live kirana, sabzi mandi, dairy booths &amp; Registered Dietitians near you
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
              </button>
            </section>

            {/* 3-Slide Swipeable Hero Cards (Macros / Micronutrients / Hydration & Sugar) */}
            <HeroCardsCarousel
              intake={intake}
              targets={account.targets}
              dailyUsage={dailyUsage}
              effectiveTier={effectiveTier}
              usageWindowNowMs={usageWindowNowMs}
              onMicronutrientsViewed={handleMicronutrientsViewed}
              onOpenPricing={onOpenPricing}
              onAddWaterGlass={handleAddWaterGlass}
              onRemoveWaterGlass={handleRemoveWaterGlass}
              onAdjustSugar={handleAdjustSugar}
            />

            {/* Smart Non-Intrusive Feedback Prompt Card (Shown after >= 1 saved meal) */}
            {hasAtLeastOneLoggedMeal && !feedbackPromptHidden && (
              <section
                aria-label="Quick experience feedback"
                data-testid="home-feedback-prompt-card"
                className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-[#D4AF37]/30 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14.5px] text-[#111111] leading-snug">
                      Enjoying HealthNutri AI? Share quick feedback
                    </p>
                    <p className="text-[11.5px] text-[#71717A] mt-0.5">
                      Tap a rating to send a note directly to our founder team
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDismissFeedbackPrompt}
                    aria-label="Dismiss feedback prompt"
                    className="w-7 h-7 rounded-full bg-[#F4F5F7] text-[#71717A] hover:text-[#111111] flex items-center justify-center shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {FEEDBACK_RATING_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => openFeedbackWithRating(opt.value)}
                      className="h-9 rounded-full bg-[#F8F9FA] hover:bg-[#061812] hover:text-white border border-black/[0.08] hover:border-[#D4AF37] text-[11.5px] font-bold text-[#111111] inline-flex items-center justify-center gap-1 transition-all"
                    >
                      <span aria-hidden="true">{opt.emoji}</span>
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Recently Uploaded Section + Download Food Report (PDF) Pill */}
            <section aria-label="Recently uploaded meals" className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                {(() => {
                  const reportQuota = getCounterRemaining(dailyUsage, effectiveTier, 'reportsUsed');
                  return (
                    <button
                      type="button"
                      onClick={() => openPdfReportWithQuota(true)}
                      className="h-9 px-3.5 rounded-full bg-white shadow-[0_4px_14px_rgba(17,17,17,0.06)] border border-black/[0.07] text-[#111111] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#F4F5F7] active:scale-[0.98] transition-all"
                    >
                      <Download className="w-3.5 h-3.5 text-[#059669]" />
                      <span>Download Food Report (PDF)</span>
                      <span className="text-[10.5px] font-semibold text-[#6B7280] tabular-nums">
                        {reportQuota.limit === 0 ? '· Plus+' : `· ${reportQuota.badgeText}`}
                      </span>
                    </button>
                  );
                })()}
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-[19px] font-bold text-[#111111]">
                  Recently uploaded
                </h2>
                {intake.mealsLogged.length > 0 && (
                  <span className="text-[12.5px] font-medium text-[#71717A] tabular-nums">
                    {intake.mealsLogged.length}{' '}
                    {intake.mealsLogged.length === 1 ? 'meal' : 'meals'}
                  </span>
                )}
              </div>

              {intake.mealsLogged.length === 0 ? (
                /* Clean Empty State matching the reference stacked preview card */
                <button
                  type="button"
                  onClick={openScanner}
                  className="w-full text-left rounded-[26px] bg-[#EFEFF4]/85 border border-black/[0.04] p-4 space-y-3 hover:bg-[#EAEBF1] transition-colors group"
                >
                  {/* Layered white preview card */}
                  <div className="relative">
                    <div
                      aria-hidden="true"
                      className="mx-3 h-3 rounded-b-[18px] bg-white/70 absolute -bottom-2 left-0 right-0 shadow-xs"
                    />
                    <div className="relative rounded-[20px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.05)] p-3.5 flex items-center gap-3.5">
                      <MealThumb
                        src="/src/assets/images/indian_thali_hero_1797136124504.jpg"
                        alt="Sample Indian meal preview"
                        sizeClass="w-15 h-15 rounded-full"
                      />
                      <div className="flex-1 space-y-2.5 min-w-0">
                        <div className="h-3 w-4/5 rounded-full bg-[#E5E7EB]" />
                        <div className="h-2.5 w-3/5 rounded-full bg-[#ECEEF2]" />
                      </div>
                    </div>
                  </div>

                  <p className="text-center text-[13px] font-medium text-[#52525B] pt-1 group-hover:text-[#111111] transition-colors">
                    Tap <span className="font-bold text-[#111111]">+</span> to upload your first
                    meal of the day
                  </p>
                </button>
              ) : (
                /* Populated Scanned Meals List */
                <div className="space-y-3">
                  {intake.mealsLogged.map((meal) => {
                    const scoreGood = meal.healthScore >= 8.5;
                    return (
                      <button
                        key={meal.id}
                        type="button"
                        onClick={() => setSelectedMeal(meal)}
                        className="w-full text-left rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.05)] border border-black/[0.04] p-3.5 flex items-center gap-3.5 hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] active:scale-[0.99] transition-all"
                      >
                        <MealThumb
                          src={meal.thumbnailUrl}
                          alt={meal.name}
                          sizeClass="w-[68px] h-[68px] rounded-[16px]"
                        />

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-display font-bold text-[15px] text-[#111111] truncate leading-tight">
                                {meal.name}
                              </p>
                              <p className="text-[12px] text-[#71717A] truncate mt-0.5">
                                {meal.dishNames.slice(0, 3).join(' · ')}
                              </p>
                            </div>
                            <span className="text-[11px] font-mono text-[#71717A] shrink-0 tabular-nums">
                              {meal.time}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <span className="font-display font-bold text-[14px] text-[#111111] inline-flex items-center gap-1 tabular-nums">
                              <Flame className="w-3.5 h-3.5 text-[#18181B] fill-[#18181B]" />
                              {meal.calories} kcal
                            </span>

                            {/* Food Health Score indicator */}
                            <span
                              className={`text-[11.5px] font-semibold inline-flex items-center gap-1 tabular-nums shrink-0 ${
                                scoreGood ? 'text-[#059669]' : 'text-[#B45309]'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Score {meal.healthScore.toFixed(1)}/10
                            </span>
                          </div>

                          {/* Macro breakdown row */}
                          <div className="flex items-center gap-3 text-[11.5px] font-mono tabular-nums text-[#52525B]">
                            <span>
                              <strong className="text-[#E05A5A]">P</strong> {meal.protein}g
                            </span>
                            <span>
                              <strong className="text-[#D98A3A]">C</strong> {meal.carbs}g
                            </span>
                            <span>
                              <strong className="text-[#5B8DEF]">F</strong> {meal.fats}g
                            </span>
                          </div>
                        </div>

                        <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'progress' && (
          <ProgressView
            account={account}
            streakCount={streakCount}
            loggedDateKeys={loggedDateKeys}
            selectedDateKey={selectedDateKey}
            dataRevision={dataRevision}
            dailyUsage={dailyUsage}
            effectiveTier={effectiveTier}
            usageWindowNowMs={usageWindowNowMs}
            onAnalyticsViewed={handleAnalyticsViewed}
            onOpenPricing={onOpenPricing}
            onProgressPhotoCountChanged={handleProgressPhotoCountChanged}
            onAccountUpdated={onAccountUpdated}
          />
        )}

        {activeTab === 'groups' && (
          <GroupsView
            account={account}
            dailyUsage={dailyUsage}
            effectiveTier={effectiveTier}
            onOpenPricing={onOpenPricing}
            onGroupsCountChanged={handleGroupsCountChanged}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            account={account}
            todayIntake={intake}
            dailyUsage={dailyUsage}
            usageWindowNowMs={usageWindowNowMs}
            feedbackRevision={feedbackRevision}
            complaintRevision={complaintRevision}
            onAccountUpdated={onAccountUpdated}
            onOpenScanner={openScanner}
            onOpenFeedback={() => openFeedbackWithRating(null)}
            onOpenComplaint={() => setComplaintModalOpen(true)}
            onOpenPdfReport={() => openPdfReportWithQuota(true)}
            activeFitnessActivityName={getFitnessActivityById(activeFitnessActivityId).name}
            onOpenFitnessNutrition={openFitnessWithQuota}
            activeFoodRiskGuardsCount={
              foodRiskProfile.allergies.length +
              foodRiskProfile.customAllergies.length +
              foodRiskProfile.dietaryCautions.length
            }
            onOpenFoodRisks={() => {
              setFoodRisksInitialTab('guards');
              setFoodRisksOpen(true);
            }}
            onOpenPricing={onOpenPricing}
            onSwitchAdminPlan={onSwitchAdminPlan}
            onSimulateTimerBlur={handleSimulateTimerBlur}
            onResetUsageTimers={handleResetUsageTimers}
            onToggleTrialExpiry={onToggleTrialExpiry}
            onLogout={onLogout}
            onDeleteAccount={onDeleteAccount}
          />
        )}
      </main>

      {/* FLOATING BOTTOM NAVIGATION BAR + LARGE DARK CIRCULAR '+' ACTION BUTTON */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-full max-w-[430px] px-4 z-40 pointer-events-none">
        <div className="flex items-center justify-between gap-3 pointer-events-auto">
          <nav
            aria-label="Primary navigation"
            className="flex-1 h-[64px] rounded-full bg-white/95 backdrop-blur-md border border-black/[0.05] shadow-[0_12px_34px_rgba(17,17,17,0.10)] px-1.5 grid grid-cols-4 items-center"
          >
            {(
              [
                { id: 'home', label: 'Home', icon: <Home className="w-[21px] h-[21px]" /> },
                {
                  id: 'progress',
                  label: 'Progress',
                  icon: <BarChart3 className="w-[21px] h-[21px]" />,
                },
                { id: 'groups', label: 'Groups', icon: <Users className="w-[21px] h-[21px]" /> },
                {
                  id: 'profile',
                  label: 'Profile',
                  icon: (
                    <span className="w-6 h-6 rounded-full bg-[#38A8C8] text-white text-[10px] font-bold flex items-center justify-center">
                      {initials}
                    </span>
                  ),
                },
              ] as Array<{ id: DashboardTab; label: string; icon: React.ReactNode }>
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center h-[50px] rounded-full transition-colors ${
                    active
                      ? 'bg-[#F1F2F6] text-[#111111]'
                      : 'text-[#71717A] hover:text-[#111111]'
                  }`}
                >
                  {tab.icon}
                  <span
                    className={`text-[10.5px] mt-1 leading-none ${
                      active ? 'font-bold text-[#111111]' : 'font-medium'
                    }`}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Dark Circular '+' Floating Quick-Action Trigger */}
          <button
            type="button"
            aria-label="Open quick actions menu"
            aria-expanded={quickMenuOpen}
            onClick={() => setQuickMenuOpen((prev) => !prev)}
            className="w-[62px] h-[62px] rounded-full bg-[#18181B] text-white shadow-[0_12px_28px_rgba(24,24,27,0.28)] flex items-center justify-center hover:bg-[#27272A] active:scale-95 transition-all shrink-0"
          >
            <Plus
              className={`w-7 h-7 stroke-[2.2] transition-transform duration-200 ${
                quickMenuOpen ? 'rotate-45' : 'rotate-0'
              }`}
            />
          </button>
        </div>

        {/* Floating Quick-Action Popover Menu (AI Food Scanner + Meal Planner + PDF Report) */}
        {quickMenuOpen && (
          <div
            role="menu"
            aria-label="Quick actions"
            className="pointer-events-auto absolute right-4 bottom-[74px] w-[248px] rounded-[24px] bg-white border border-black/[0.08] shadow-[0_18px_48px_rgba(17,17,17,0.18)] p-2 space-y-1"
          >
            <button
              type="button"
              role="menuitem"
              onClick={openScanner}
              className="w-full px-3.5 py-2.5 rounded-[16px] hover:bg-[#F4F5F7] flex items-center gap-3 text-left transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-[#18181B] text-white flex items-center justify-center shrink-0">
                <Camera className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="block font-display font-bold text-[13.5px] text-[#111111]">
                  AI Food Scanner
                </span>
                <span className="block text-[11px] text-[#71717A]">
                  Snap photo &amp; analyze macros
                </span>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => openAiCoachWithQuota(null)}
              className="w-full px-3.5 py-2.5 rounded-[16px] hover:bg-[#ECFDF5] flex items-center gap-3 text-left transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-[#061812] text-[#34D399] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="block font-display font-bold text-[13.5px] text-[#111827]">
                  Personal AI Nutrition Assistant
                </span>
                <span className="block text-[11px] text-[#6B7280]">
                  Hindi, Hinglish &amp; English food science + tables
                </span>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={openEncyclopediaWithQuota}
              className="w-full px-3.5 py-2.5 rounded-[16px] hover:bg-[#F8F9FA] flex items-center gap-3 text-left transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-[#111827] text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="block font-display font-bold text-[13.5px] text-[#111827]">
                  Food Encyclopedia (A–Z)
                </span>
                <span className="block text-[11px] text-[#6B7280]">
                  ICMR-NIN Indian Food &amp; Grocery Database + Live AI
                </span>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={openBodyImpactWithQuota}
              className="w-full px-3.5 py-2.5 rounded-[16px] hover:bg-[#F8F9FA] flex items-center gap-3 text-left transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <HeartPulse className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="block font-display font-bold text-[13.5px] text-[#111827]">
                  Body Impact (A–H)
                </span>
                <span className="block text-[11px] text-[#6B7280]">
                  8 body systems &amp; nutrient guide
                </span>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setQuickMenuOpen(false);
                setMealPlannerOpen(true);
              }}
              className="w-full px-3.5 py-2.5 rounded-[16px] hover:bg-[#ECFDF5] flex items-center gap-3 text-left transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <CalendarClock className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="block font-display font-bold text-[13.5px] text-[#111111]">
                  Meal Planner &amp; Alarms
                </span>
                <span className="block text-[11px] text-[#71717A]">
                  Sun–Sat diet schedule &amp; voice
                </span>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setQuickMenuOpen(false);
                setMapModalOpen(true);
              }}
              className="w-full px-3.5 py-2.5 rounded-[16px] hover:bg-[#ECFDF5] flex items-center gap-3 text-left transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="block font-display font-bold text-[13.5px] text-[#111827]">
                  Healthy Stores &amp; RD Map
                </span>
                <span className="block text-[11px] text-[#6B7280]">
                  Google Maps grocery &amp; clinic finder
                </span>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => openPdfReportWithQuota(true)}
              className="w-full px-3.5 py-2.5 rounded-[16px] hover:bg-[#FEF9E7] flex items-center gap-3 text-left transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="block font-display font-bold text-[13.5px] text-[#111111]">
                  Food Report (PDF)
                </span>
                <span className="block text-[11px] text-[#71717A]">
                  Download Khane Ki Report
                </span>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* STREAK & PLAN DETAILS SHEET (Opened via Top-Right Flame Pill) */}
      {streakSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="streak-sheet-title"
        >
          <div className="w-full max-w-[390px] bg-white rounded-[26px] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-full bg-[#FEF3C7] flex items-center justify-center">
                  <Flame className="w-5 h-5 text-[#F59E0B] fill-[#F59E0B]" />
                </span>
                <div>
                  <h2 id="streak-sheet-title" className="font-display text-[19px] font-bold text-[#111111]">
                    {streakCount}-Day Logging Streak
                  </h2>
                  <p className="text-[12.5px] text-[#71717A]">
                    {loggedThisWeekCount} of 7 days logged this week
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStreakSheetOpen(false)}
                aria-label="Close streak details"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F7F8FA] p-4 space-y-2 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-[#52525B]">Personalized for</span>
                <span className="font-semibold text-[#111111]">
                  {account.fullName} · {account.onboarding.city}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#52525B]">Current Plan</span>
                <span className="font-semibold text-[#059669]">{planBadgeText}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#52525B]">Daily Target</span>
                <span className="font-mono font-semibold text-[#111111] tabular-nums">
                  {account.targets.dailyCalories} kcal · {account.targets.proteinGrams}g P
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setStreakSheetOpen(false);
                  onOpenPricing();
                }}
                className="flex-1 h-11 rounded-full bg-[#F3F4F6] text-[#111111] font-semibold text-[13.5px] hover:bg-[#E5E7EB] transition-colors"
              >
                Manage Plan
              </button>
              <button
                type="button"
                onClick={() => {
                  setStreakSheetOpen(false);
                  openScanner();
                }}
                className="flex-1 h-11 rounded-full bg-[#18181B] text-white font-semibold text-[13.5px] hover:bg-[#27272A] transition-colors"
              >
                Log a Meal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 1: AI FOOD SCANNER & FOOD BENEFITS ANALYZER (3-SCREEN FLOW) */}
      {scannerSheetOpen && (
        <Module1FoodScanner
          selectedDateKey={selectedDateKey}
          userGoal={account.onboarding.mainGoal}
          dietPreference={account.onboarding.dietPreference}
          targets={account.targets}
          riskProfile={foodRiskProfile}
          onClose={() => setScannerSheetOpen(false)}
          onSaveMeal={handleSaveScannedMeal}
        />
      )}

      {/* AI DAILY FOOD & NUTRITION PLANNER (10 MODES + FLEXIBLE ROUTINE + ALARMS) */}
      {mealPlannerOpen && (
        <MealPlannerModal
          account={account}
          plan={weeklyPlan}
          initialDateKey={selectedDateKey}
          activeActivityId={activeFitnessActivityId}
          riskProfile={foodRiskProfile}
          onChangeActivityMode={() => {
            setMealPlannerOpen(false);
            openFitnessWithQuota();
          }}
          onPlanChange={handleWeeklyPlanChange}
          onMarkEaten={handleLogPlannedMeal}
          onTestAlarmNow={handleTestAlarmNow}
          onOpenPdfReport={() => openPdfReportWithQuota(true)}
          onClose={() => setMealPlannerOpen(false)}
        />
      )}

      {/* DOWNLOADABLE PDF FOOD & NUTRITION REPORT MODAL ("Khane Ki Report PDF") */}
      {pdfReportOpen && (
        <PdfReportModal
          account={account}
          weeklyPlan={weeklyPlan}
          defaultIncludeWeeklyPlan={pdfDefaultIncludePlan}
          onClose={() => setPdfReportOpen(false)}
        />
      )}

      {/* USER FEEDBACK & EXPERIENCE RATING MODAL (Good / Better / Best / Amazing) */}
      {feedbackModalOpen && (
        <FeedbackModal
          account={account}
          initialRating={feedbackInitialRating}
          onClose={() => setFeedbackModalOpen(false)}
          onSubmitted={() => {
            setFeedbackRevision((r) => r + 1);
            markFeedbackPromptDismissed(account.id);
            setFeedbackPromptHidden(true);
          }}
        />
      )}

      {/* MODULE 2: GOOGLE-GROUNDED AI HEALTH, LIFESTYLE & FOOD COACH */}
      {aiCoachOpen && (
        <Module2AiCoachModal
          account={account}
          activeActivityId={activeFitnessActivityId}
          initialQuestion={aiCoachInitialQuestion}
          riskProfile={foodRiskProfile}
          onOpenComplaint={() => setComplaintModalOpen(true)}
          onOpenEncyclopedia={() => {
            setAiCoachOpen(false);
            setAiCoachInitialQuestion(null);
            openEncyclopediaWithQuota();
          }}
          onOpenBodyImpact={() => {
            setAiCoachOpen(false);
            setAiCoachInitialQuestion(null);
            openBodyImpactWithQuota();
          }}
          onOpenFitnessNutrition={() => {
            setAiCoachOpen(false);
            setAiCoachInitialQuestion(null);
            openFitnessWithQuota();
          }}
          onClose={() => {
            setAiCoachOpen(false);
            setAiCoachInitialQuestion(null);
          }}
        />
      )}

      {/* MODULE 2 (PART 1 OF 4): INDIA'S COMPLETE FOOD INTELLIGENCE ENCYCLOPEDIA (A–Z) */}
      {encyclopediaOpen && (
        <FoodEncyclopediaModal
          account={account}
          activeActivityId={activeFitnessActivityId}
          riskProfile={foodRiskProfile}
          onClose={() => setEncyclopediaOpen(false)}
          onLogMeal={handleLogEncyclopediaMeal}
          onOpenAffordableProtein={() => {
            setEncyclopediaOpen(false);
            openAffordableProteinWithQuota();
          }}
        />
      )}

      {/* MODULE 3 (PART 1 OF 2): BODY NUTRITION INTELLIGENCE SYSTEM (A–H) */}
      {bodyNutritionOpen && (
        <BodyNutritionModal
          account={account}
          onClose={() => setBodyNutritionOpen(false)}
          onLogMeal={handleLogEncyclopediaMeal}
          onAskAiEducator={(question) => {
            setBodyNutritionOpen(false);
            openAiCoachWithQuota(question);
          }}
        />
      )}

      {/* MODULE 4 (PART 1 OF 2): AFFORDABLE PROTEIN & GROCERY PRICE INTELLIGENCE */}
      {affordableProteinOpen && (
        <AffordableProteinModal
          account={account}
          onClose={() => setAffordableProteinOpen(false)}
        />
      )}

      {/* MODULE 5 (PART 1 OF 2): FOOD, FITNESS & EXERCISE NUTRITION */}
      {fitnessNutritionOpen && (
        <FitnessNutritionModal
          account={account}
          onActivityChanged={setActiveFitnessActivityId}
          onClose={() => setFitnessNutritionOpen(false)}
        />
      )}

      {/* MODULE 7 (PART 1 OF 2): CHAI, SNACKS & DAILY FOOD HABIT TRACKER */}
      {habitTrackerOpen && (
        <ChaiSnacksHabitModal
          account={account}
          initialDateKey={selectedDateKey}
          onHabitLogChanged={(updated) => {
            if (updated.dateKey === selectedDateKey) {
              setTodayHabitLog(updated);
              const activeHabitsCount = [
                updated.teaCups > 0,
                updated.addedSugarTsp > 0,
                updated.coffeeCups > 0,
                updated.biscuitsCount > 0,
                updated.namkeenKatori > 0,
                updated.packagedJunkPackets > 0,
                updated.waterGlasses > 0,
                updated.fruitsServings > 0,
                updated.vegetablesKatori > 0,
              ].filter(Boolean).length;
              handleSetUsageCount('habitsSelectedCount', activeHabitsCount);
            }
          }}
          onClose={() => setHabitTrackerOpen(false)}
        />
      )}

      {/* MODULE 8 (PART 1 OF 2): SMART GROCERY INTELLIGENCE & AI KITCHEN ASSISTANT */}
      {aiKitchenOpen && (
        <AiKitchenAssistantModal
          account={account}
          activeActivityId={activeFitnessActivityId}
          selectedDateKey={selectedDateKey}
          weeklyPlan={weeklyPlan}
          riskProfile={foodRiskProfile}
          onWeeklyPlanChange={handleWeeklyPlanChange}
          onClose={() => setAiKitchenOpen(false)}
        />
      )}

      {/* MODULE 9 (PART 1 OF 2): FOOD RISK & HEALTH CONSIDERATION ANALYZER */}
      {foodRisksOpen && (
        <FoodRiskAnalyzerModal
          account={account}
          initialTab={foodRisksInitialTab}
          onAccountUpdated={onAccountUpdated}
          onRiskProfileChanged={setFoodRiskProfile}
          onClose={() => setFoodRisksOpen(false)}
        />
      )}

      {/* INTERACTIVE GOOGLE MAPS: NEARBY HEALTHY STORES & REGISTERED DIETITIANS */}
      {mapModalOpen && (
        <NutritionMapModal
          account={account}
          onClose={() => setMapModalOpen(false)}
        />
      )}

      {/* DIRECT APP COMPLAINT & ISSUE REPORTING MODAL (nikhilbaghel656@gmail.com) */}
      {complaintModalOpen && (
        <AppComplaintModal
          account={account}
          onClose={() => setComplaintModalOpen(false)}
          onSubmitted={() => {
            setComplaintRevision((r) => r + 1);
          }}
        />
      )}

      {/* LIVE RINGING FULL-SCREEN MEAL ALARM OVERLAY */}
      {activeAlarm && (
        <MealAlarmOverlay
          alarm={activeAlarm}
          onMarkEatenAndLog={handleAlarmMarkEaten}
          onSnoozeTenMin={handleAlarmSnooze}
          onDismiss={handleAlarmDismiss}
        />
      )}

      {/* MODULE 1 FULL MEAL ANALYSIS MODAL */}
      {selectedMeal && (
        <MealAnalysisModal
          meal={selectedMeal}
          userCity={account.onboarding.city}
          riskProfile={foodRiskProfile}
          onClose={() => setSelectedMeal(null)}
          onDelete={handleDeleteMeal}
        />
      )}

      {/* NON-INTRUSIVE UPGRADE PROMPT MODAL (Shown when trial_expired or gated action tapped) */}
      {upgradePrompt && (
        <div
          className="fixed inset-0 z-[110] bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-modal-title"
          data-testid="upgrade-gate-modal"
        >
          <div className="w-full max-w-[390px] bg-white rounded-[22px] border border-[#E5E7EB] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <BrandLogo variant="compact" size="md" showWordmark={false} />
                <span className="inline-flex items-center gap-1 rounded-[10px] bg-[#FEF3C7] text-[#B45309] px-2.5 py-1 text-[11px] font-bold">
                  <Crown className="w-3.5 h-3.5" />
                  <span>Upgrade</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setUpgradePrompt(null)}
                aria-label="Close upgrade prompt"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <h2
                id="upgrade-modal-title"
                className="font-display text-[21px] font-bold text-[#111827]"
              >
                Unlock {upgradePrompt.title}
              </h2>
              <p className="text-[14px] text-[#5F5E62] leading-relaxed">{upgradePrompt.reason}</p>
            </div>

            <div className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 text-[12.5px] text-[#111827] space-y-1">
              <p className="font-semibold">Starter: ₹300/mo · Plus: ₹500/mo</p>
              <p className="font-semibold text-[#059669]">Pro: ₹3,000/yr · Elite: ₹4,500/yr (Unlimited)</p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setUpgradePrompt(null);
                  onOpenPricing();
                }}
                data-testid="upgrade-modal-view-plans-btn"
                className="w-full h-12 rounded-full bg-[#111827] text-white font-semibold text-[15px] inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 text-[#34D399]" />
                <span>View Plans (₹300–₹4,500)</span>
              </button>
              <button
                type="button"
                onClick={() => setUpgradePrompt(null)}
                data-testid="upgrade-modal-dismiss-btn"
                className="w-full h-11 rounded-full text-[#5F5E62] font-semibold text-[14px] hover:text-[#111111]"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </UsageQuotaProvider>
  );
}
