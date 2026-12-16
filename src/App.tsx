/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  AuthScreen,
  type DuplicateAuthNotice,
  type PendingOAuthProfile,
} from './components/auth/AuthScreen';
import { MainDashboard } from './components/dashboard/MainDashboard';
import { CalculatingPlanScreen } from './components/onboarding/CalculatingPlanScreen';
import { LuxuryWelcomeShowcase } from './components/onboarding/LuxuryWelcomeShowcase';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { PricingScreen } from './components/pricing/PricingScreen';
import {
  deleteAllUserDataFromFirebase,
  resolveFirebaseRedirectResult,
  signOutFirebase,
} from './services/firebase';
import {
  activatePaidPlanForAccount,
  chooseStarterPlanForAccount,
  clearActiveSession,
  deleteAccountForUser,
  ensureAutostartDemoUser,
  getSignedInAccount,
  hydrateOrFindAccountFromFirebaseUser,
  loadOnboardingDraft,
  saveOnboardingDraft,
  switchPreviewPlanTier,
  toggleSimulateTrialExpiry,
} from './services/userRegistry';
import { DUPLICATE_ACCOUNT_MESSAGE } from './utils/authFlowHelpers';
import type { AppScreen, OnboardingData, PaidPlanId, UserAccount } from './types/nutriscan';

export default function App() {
  const [onboarding, setOnboarding] = useState<OnboardingData>(() => loadOnboardingDraft());
  const [account, setAccount] = useState<UserAccount | null>(() => getSignedInAccount());
  const [authInitialMode, setAuthInitialMode] = useState<'signup' | 'signin'>('signup');
  const [pendingOAuthUser, setPendingOAuthUser] = useState<PendingOAuthProfile | null>(null);
  const [duplicateAuthNotice, setDuplicateAuthNotice] = useState<DuplicateAuthNotice | null>(null);
  const [pricingOpenedFromDashboard, setPricingOpenedFromDashboard] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const [screen, setScreen] = useState<AppScreen>(() => {
    const active = getSignedInAccount();
    if (active) {
      return active.hasChosenPlan ? 'dashboard' : 'pricing';
    }
    return 'welcome_showcase';
  });

  const autostartRanRef = useRef(false);
  const redirectCheckedRef = useRef(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Complete Google/Microsoft signInWithRedirect flows seamlessly on page load
  useEffect(() => {
    if (redirectCheckedRef.current) return;
    redirectCheckedRef.current = true;
    void resolveFirebaseRedirectResult().then(async (res) => {
      if (!res?.user) return;
      const existing = await hydrateOrFindAccountFromFirebaseUser(
        res.user,
        res.provider,
        onboarding,
      );
      if (existing) {
        if (res.mode === 'signup') {
          setPendingOAuthUser(null);
          setDuplicateAuthNotice({
            message: DUPLICATE_ACCOUNT_MESSAGE,
            prefill: existing.email || res.user.email || '',
          });
          setAuthInitialMode('signin');
          setScreen('auth');
          return;
        }
        setAccount(existing);
        setScreen(existing.hasChosenPlan ? 'dashboard' : 'pricing');
        return;
      }

      setDuplicateAuthNotice(null);
      setPendingOAuthUser({
        provider: res.provider,
        uid: res.user.uid,
        email: res.user.email ?? '',
        fullName:
          res.user.displayName ??
          (res.provider === 'microsoft' ? 'Microsoft Member' : 'Google Member'),
      });
      setAuthInitialMode('signup');
      setScreen('auth');
    });
  }, [onboarding]);

  // Support `?autostart=1` once on initial mount for rapid deterministic verification
  useEffect(() => {
    if (autostartRanRef.current) return;
    autostartRanRef.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !getSignedInAccount()) {
      void ensureAutostartDemoUser().then((demo) => {
        setAccount(demo);
        setScreen('dashboard');
      });
    }
  }, []);

  // Scroll to top when switching screens (e.g. Profile -> Pricing Trial Timeline)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [screen]);

  const handleOnboardingChange = (next: OnboardingData) => {
    setOnboarding(next);
    saveOnboardingDraft(next);
  };

  const handleAuthenticated = (authedAccount: UserAccount, isNewRegistration: boolean) => {
    setAccount(authedAccount);
    if (isNewRegistration || !authedAccount.hasChosenPlan) {
      setPricingOpenedFromDashboard(false);
      setScreen('pricing');
    } else {
      setScreen('dashboard');
    }
  };

  const handleContinueStarter = async () => {
    if (!account) return;
    const updated = await chooseStarterPlanForAccount(account.id);
    if (updated) setAccount(updated);
    setPricingOpenedFromDashboard(false);
    setScreen('dashboard');
  };

  const handleCompletePaidPlan = async (
    planId: PaidPlanId,
    cycle: 'monthly' | 'yearly',
    paymentMethod: string,
  ) => {
    if (!account) return;
    const updated = await activatePaidPlanForAccount(account.id, planId, cycle, paymentMethod);
    if (updated) setAccount(updated);
    setPricingOpenedFromDashboard(false);
    setScreen('dashboard');
  };

  const handleSwitchAdminPlan = async (planId: PaidPlanId) => {
    if (!account) return;
    const updated = await switchPreviewPlanTier(account.id, planId);
    if (updated) setAccount(updated);
  };

  const handleToggleTrialExpiry = async () => {
    if (!account) return;
    const updated = await toggleSimulateTrialExpiry(account.id);
    if (updated) setAccount(updated);
  };

  const handleLogout = async () => {
    clearActiveSession();
    try {
      await signOutFirebase();
    } catch {
      // Ignore Firebase sign-out errors if user was local password auth
    }
    if (window.location.search.includes('autostart=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('autostart');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
    setAccount(null);
    setAuthInitialMode('signin');
    setScreen('auth');
  };

  const handleDeleteAccount = async () => {
    // 1. Permanently delete Firestore profile, daily_logs, meal_plans, feedback & Firebase Auth account FIRST while auth token is active
    try {
      await deleteAllUserDataFromFirebase();
    } catch {
      try {
        await signOutFirebase();
      } catch {
        // Ignore fallback sign-out errors if user was local password auth
      }
    }

    // 2. Purge all user-scoped local storage data (meals, progress photos, weight logs, alarms, meal plans, feedback, groups)
    if (account) {
      deleteAccountForUser(account.id, account.firebaseUid);
    } else {
      clearActiveSession();
    }

    if (window.location.search.includes('autostart=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('autostart');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
    setAccount(null);
    setScreen('welcome_showcase');
  };

  const isLuxuryShowcase = screen === 'welcome_showcase';

  return (
    <>
      {gmpQuotaExceeded && (
        <div
          role="alert"
          data-testid="gmp-quota-banner"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <div
        className={`min-h-screen w-full sm:py-4 flex justify-center transition-colors duration-300 ${
          isLuxuryShowcase ? 'bg-[#030D09]' : 'bg-[#ECEEF2]'
        }`}
      >
        <div
          className={`w-full max-w-[430px] min-h-screen sm:min-h-[calc(100vh-2rem)] sm:rounded-[32px] overflow-x-hidden relative ${
            isLuxuryShowcase
              ? 'bg-[#061812] sm:shadow-[0_28px_80px_rgba(0,0,0,0.65)] sm:border sm:border-[#D4AF37]/25'
              : 'app-ambient-bg sm:shadow-[0_24px_70px_rgba(17,17,17,0.10)] sm:border sm:border-black/[0.06]'
          }`}
        >
        {screen === 'welcome_showcase' && (
          <LuxuryWelcomeShowcase
            onGetStarted={() => setScreen('onboarding')}
            onSignIn={() => {
              setAuthInitialMode('signin');
              setScreen('auth');
            }}
          />
        )}

        {screen === 'onboarding' && (
          <OnboardingFlow
            data={onboarding}
            onChange={handleOnboardingChange}
            onComplete={() => setScreen('calculating')}
            onOpenSignIn={() => {
              setAuthInitialMode('signin');
              setScreen('auth');
            }}
          />
        )}

        {screen === 'calculating' && (
          <CalculatingPlanScreen
            onboarding={onboarding}
            onFinished={() => {
              setAuthInitialMode('signup');
              setScreen('auth');
            }}
          />
        )}

        {screen === 'auth' && (
          <AuthScreen
            initialMode={authInitialMode}
            onboarding={onboarding}
            initialOAuthUser={pendingOAuthUser}
            initialDuplicateNotice={duplicateAuthNotice}
            onAuthenticated={(authedAccount, isNewRegistration) => {
              setPendingOAuthUser(null);
              setDuplicateAuthNotice(null);
              handleAuthenticated(authedAccount, isNewRegistration);
            }}
            onBackToOnboarding={() => {
              setPendingOAuthUser(null);
              setDuplicateAuthNotice(null);
              setScreen('onboarding');
            }}
            onWatchBrandStory={() => setScreen('welcome_showcase')}
          />
        )}

        {screen === 'pricing' && account && (
          <PricingScreen
            account={account}
            canGoBack={pricingOpenedFromDashboard}
            onBack={() => {
              setPricingOpenedFromDashboard(false);
              setScreen('dashboard');
            }}
            onContinueStarter={handleContinueStarter}
            onCompletePaidPlan={handleCompletePaidPlan}
          />
        )}

        {screen === 'dashboard' && account && (
          <MainDashboard
            account={account}
            onAccountUpdated={setAccount}
            onOpenPricing={() => {
              setPricingOpenedFromDashboard(true);
              setScreen('pricing');
            }}
            onSwitchAdminPlan={handleSwitchAdminPlan}
            onToggleTrialExpiry={handleToggleTrialExpiry}
            onLogout={handleLogout}
            onDeleteAccount={handleDeleteAccount}
          />
        )}
        </div>
      </div>
    </>
  );
}
