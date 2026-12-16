import { deleteUser, type User as FirebaseUser } from 'firebase/auth';
import {
  ADMIN_EMAIL,
  canClaimFreeTrial,
  createInitialStarterSubscription,
  createInitialTrialSubscription,
  createPaidSubscription,
  resolveEffectiveTier,
  TRIAL_DURATION_DAYS,
} from '../config/planConfig';
import type {
  DailyIntake,
  OnboardingData,
  PaidPlanId,
  ProgressPhotoEntry,
  RegisteredLeadRecord,
  SubscriptionState,
  UserAccount,
  WeightLogEntry,
} from '../types/nutriscan';
import {
  DUPLICATE_ACCOUNT_MESSAGE,
  isDuplicateAuthError,
  isPhoneIdentifierInput,
  mapFirebasePasswordAuthError,
  MOBILE_NOT_FOUND_MESSAGE,
  WRONG_PASSWORD_MESSAGE,
} from '../utils/authFlowHelpers';
import {
  calculateNutritionTargets,
  DEFAULT_ONBOARDING_DATA,
} from '../utils/nutritionEngine';
import { sanitizePlainText } from '../utils/securityGuards';
import { buildLeadRecord, dispatchNewUserAlert } from './leadNotifier';
import {
  checkEmailExistsInFirebaseAuth,
  createFirebaseEmailAccount,
  deleteProgressPhotoFromFirestore,
  fetchUserProfileFromFirestore,
  loadMealLogsFromFirestore,
  loadProgressPhotosFromFirestore,
  lookupPhoneIndexInFirestore,
  reservePhoneIndexInFirestore,
  saveMealLogToFirestore,
  saveProgressPhotoToFirestore,
  signInFirebaseEmailAccount,
  syncLeadToFirestore,
  syncUserProfileToFirestore,
} from './firebase';
import { getIstDateKey, purgeUsageRecordsForUser } from './userUsageService';

const REGISTRY_KEY = 'nutriscan_registered_users_v1';
const LEADS_KEY = 'nutriscan_admin_leads_v1';
const SESSION_KEY = 'nutriscan_active_session_v1';
const DRAFT_ONBOARDING_KEY = 'nutriscan_onboarding_draft_v1';
const DAILY_LOGS_KEY = 'nutriscan_daily_logs_v1';
const WEIGHT_LOGS_KEY = 'nutriscan_weight_logs_v1';
const PROGRESS_PHOTOS_KEY = 'nutriscan_progress_photos_v1';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeIndianMobile(input: string): string | null {
  const digitsOnly = input.replace(/\D/g, '');
  const tenDigits = digitsOnly.length === 12 && digitsOnly.startsWith('91')
    ? digitsOnly.slice(2)
    : digitsOnly.length === 11 && digitsOnly.startsWith('0')
      ? digitsOnly.slice(1)
      : digitsOnly;

  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    return null;
  }
  return `+91${tenDigits}`;
}

export function validateEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too short' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';
  valid: boolean;
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (password.length < 6) {
    return { score: 0, label: 'Too short', valid: false };
  }
  let score = 1;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  const clamped = Math.min(4, score) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, PasswordStrength['label']> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Strong',
    4: 'Very strong',
  };
  return { score: clamped, label: labels[clamped], valid: password.length >= 6 };
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPassword(
  password: string,
  providedSalt?: string,
): Promise<{ hash: string; salt: string }> {
  const saltBytes = providedSalt
    ? new Uint8Array(providedSalt.match(/.{1,2}/g)?.map((h) => parseInt(h, 16)) ?? [1, 2, 3, 4])
    : crypto.getRandomValues(new Uint8Array(16));
  const salt = providedSalt ?? bytesToHex(saltBytes);

  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 60000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );

  return {
    hash: bytesToHex(new Uint8Array(derivedBits)),
    salt,
  };
}

export async function verifyPassword(
  password: string,
  expectedHash: string,
  salt: string,
): Promise<boolean> {
  const { hash } = await hashPassword(password, salt);
  return hash === expectedHash;
}

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export function loadOnboardingDraft(): OnboardingData {
  const saved = readJsonStorage<Partial<OnboardingData>>(DRAFT_ONBOARDING_KEY, {});
  return { ...DEFAULT_ONBOARDING_DATA, ...saved };
}

export function saveOnboardingDraft(data: OnboardingData): void {
  writeJsonStorage(DRAFT_ONBOARDING_KEY, data);
}

export function listRegisteredAccounts(): UserAccount[] {
  return readJsonStorage<UserAccount[]>(REGISTRY_KEY, []);
}

function saveRegisteredAccounts(accounts: UserAccount[]): void {
  writeJsonStorage(REGISTRY_KEY, accounts);
}

export function listRegisteredLeads(): RegisteredLeadRecord[] {
  return readJsonStorage<RegisteredLeadRecord[]>(LEADS_KEY, []);
}

export function saveRegisteredLeads(leads: RegisteredLeadRecord[]): void {
  writeJsonStorage(LEADS_KEY, leads);
}

export function findDuplicateAccount(email: string, mobileNumber: string): UserAccount | undefined {
  const normEmail = normalizeEmail(email);
  const normMobile = normalizeIndianMobile(mobileNumber) ?? mobileNumber.trim();
  const accounts = listRegisteredAccounts();
  return accounts.find(
    (acc) =>
      normalizeEmail(acc.email) === normEmail ||
      (normMobile && acc.mobileNumber === normMobile),
  );
}

export function findAccountByIdentifier(identifier: string): UserAccount | undefined {
  const trimmed = identifier.trim();
  const normEmail = normalizeEmail(trimmed);
  const normMobile = normalizeIndianMobile(trimmed);
  const accounts = listRegisteredAccounts();

  return accounts.find(
    (acc) =>
      normalizeEmail(acc.email) === normEmail ||
      (normMobile !== null && acc.mobileNumber === normMobile),
  );
}

export interface ActiveSession {
  userId: string;
  token: string;
  signedInAt: string;
}

export function getActiveSession(): ActiveSession | null {
  return readJsonStorage<ActiveSession | null>(SESSION_KEY, null);
}

export function setActiveSession(userId: string): ActiveSession {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(24));
  const session: ActiveSession = {
    userId,
    token: bytesToHex(tokenBytes),
    signedInAt: new Date().toISOString(),
  };
  writeJsonStorage(SESSION_KEY, session);
  return session;
}

export function clearActiveSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_KEY);
}

export function getSignedInAccount(): UserAccount | null {
  const session = getActiveSession();
  if (!session) return null;
  const accounts = listRegisteredAccounts();
  const account = accounts.find((acc) => acc.id === session.userId);
  if (!account) {
    clearActiveSession();
    return null;
  }

  // Sync trial expiry status cleanly if 4 trial days elapsed
  const effectiveTier = resolveEffectiveTier(account.subscription);
  if (effectiveTier !== account.subscription.tier) {
    const updated: UserAccount = {
      ...account,
      subscription: {
        ...account.subscription,
        tier: effectiveTier,
      },
      updatedAt: new Date().toISOString(),
    };
    upsertAccount(updated);
    return updated;
  }
  return account;
}

export function isFounderAdmin(account: UserAccount | null): boolean {
  if (!account) return false;
  return normalizeEmail(account.email) === ADMIN_EMAIL;
}

function upsertAccount(account: UserAccount): void {
  const accounts = listRegisteredAccounts();
  const idx = accounts.findIndex((a) => a.id === account.id);
  if (idx >= 0) {
    accounts[idx] = account;
  } else {
    accounts.unshift(account);
  }
  saveRegisteredAccounts(accounts);
}

function upsertLead(lead: RegisteredLeadRecord): void {
  const leads = listRegisteredLeads();
  const idx = leads.findIndex((l) => l.id === lead.id);
  if (idx >= 0) {
    leads[idx] = lead;
  } else {
    leads.unshift(lead);
  }
  saveRegisteredLeads(leads);
}

export interface RegisterAccountInput {
  fullName: string;
  mobileNumber: string;
  email: string;
  password?: string;
  authProvider: 'password' | 'google' | 'microsoft' | 'phone';
  firebaseUid?: string;
  onboarding: OnboardingData;
}

export interface RegisterAccountResult {
  account?: UserAccount;
  duplicate?: UserAccount;
  duplicateMessage?: string;
  duplicatePrefill?: string;
  error?: string;
}

export async function registerNewAccount(
  input: RegisterAccountInput,
): Promise<RegisterAccountResult> {
  const fullName = input.fullName.trim();
  const normEmail = normalizeEmail(input.email);
  const normMobile = normalizeIndianMobile(input.mobileNumber);

  if (fullName.length < 2) {
    return { error: 'Please enter your full name.' };
  }
  if (!normMobile) {
    return { error: 'Please enter a valid 10-digit Indian mobile number starting with 6–9.' };
  }
  if (!validateEmailFormat(normEmail)) {
    return { error: 'Please enter a valid email address.' };
  }

  // 1. Strict Local Registry Duplicate Check (email OR mobile)
  const existingLocal = findDuplicateAccount(normEmail, normMobile);
  if (existingLocal) {
    const emailMatches = normalizeEmail(existingLocal.email) === normEmail;
    return {
      duplicate: existingLocal,
      duplicateMessage: DUPLICATE_ACCOUNT_MESSAGE,
      duplicatePrefill: emailMatches ? normEmail : normMobile,
    };
  }

  // 2. Strict Firestore phone_index Duplicate Check + Firebase Auth Email Check
  const [phoneIndexMatch, emailExistsInFirebase] = await Promise.all([
    lookupPhoneIndexInFirestore(normMobile),
    checkEmailExistsInFirebaseAuth(normEmail),
  ]);

  if (phoneIndexMatch) {
    return {
      duplicateMessage: DUPLICATE_ACCOUNT_MESSAGE,
      duplicatePrefill: phoneIndexMatch.email || normMobile,
    };
  }

  if (emailExistsInFirebase) {
    return {
      duplicateMessage: DUPLICATE_ACCOUNT_MESSAGE,
      duplicatePrefill: normEmail,
    };
  }

  let resolvedFirebaseUid = input.firebaseUid;
  let createdFreshFirebaseAuthUser: FirebaseUser | null = null;

  if (input.authProvider === 'password') {
    const pwd = input.password ?? '';
    if (pwd.length < 6) {
      return { error: 'Password must be at least 6 characters long.' };
    }

    try {
      const fbUser = await createFirebaseEmailAccount(normEmail, pwd, fullName);
      resolvedFirebaseUid = fbUser.uid;
      createdFreshFirebaseAuthUser = fbUser;
    } catch (err) {
      if (isDuplicateAuthError(err)) {
        return {
          duplicateMessage: DUPLICATE_ACCOUNT_MESSAGE,
          duplicatePrefill: normEmail,
        };
      }
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('operation-not-allowed')) {
        return {
          error:
            'Email/Password sign-up is being enabled in Firebase Console. Please use Google Sign-In for now.',
        };
      }
      if (msg.toLowerCase().includes('weak-password')) {
        return { error: 'Password kamzor hai — kam se kam 6 characters ka strong password rakhein.' };
      }
      if (msg.toLowerCase().includes('invalid-email')) {
        return { error: 'Please enter a valid email address.' };
      }
      return {
        error: 'Account create nahi ho paaya. Kripya apna Email, Mobile aur Internet check karke dobara try karein.',
      };
    }
  }

  if (resolvedFirebaseUid) {
    const reservation = await reservePhoneIndexInFirestore({
      mobileNumber: normMobile,
      uid: resolvedFirebaseUid,
      email: normEmail,
      authProvider: input.authProvider,
    });
    if (reservation.alreadyExists) {
      if (createdFreshFirebaseAuthUser) {
        try {
          await deleteUser(createdFreshFirebaseAuthUser);
        } catch {
          // Non-blocking cleanup of duplicate attempt
        }
      }
      return {
        duplicateMessage: DUPLICATE_ACCOUNT_MESSAGE,
        duplicatePrefill: reservation.existingEmail || normMobile,
      };
    }
  }

  const now = new Date();
  const targets = calculateNutritionTargets(input.onboarding, now);
  const subscription = createInitialStarterSubscription(now);

  const account: UserAccount = {
    id: resolvedFirebaseUid ?? `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    firebaseUid: resolvedFirebaseUid,
    fullName,
    email: normEmail,
    mobileNumber: normMobile,
    authProvider: input.authProvider,
    onboarding: input.onboarding,
    targets,
    subscription,
    hasChosenPlan: false,
    streakDays: 1,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  upsertAccount(account);
  setActiveSession(account.id);

  // Automated registration alert to nikhilbaghel656@gmail.com (non-blocking)
  const dispatchResult = await dispatchNewUserAlert(account);
  const lead = buildLeadRecord(account, dispatchResult.status, now);
  upsertLead(lead);

  // Sync to Firestore for authenticated Firebase users
  void syncUserProfileToFirestore(account).catch(() => {});
  void syncLeadToFirestore(account, lead).catch(() => {});

  return { account };
}

export async function hydrateOrFindAccountFromFirebaseUser(
  fbUser: {
    uid: string;
    email?: string | null;
    displayName?: string | null;
    phoneNumber?: string | null;
  },
  provider: 'password' | 'google' | 'microsoft' | 'phone',
  fallbackOnboarding: OnboardingData,
): Promise<UserAccount | null> {
  const accounts = listRegisteredAccounts();
  const normEmail = fbUser.email ? normalizeEmail(fbUser.email) : '';
  const normPhone = fbUser.phoneNumber ? normalizeIndianMobile(fbUser.phoneNumber) : null;

  let local = accounts.find(
    (acc) =>
      acc.id === fbUser.uid ||
      acc.firebaseUid === fbUser.uid ||
      (normEmail && normalizeEmail(acc.email) === normEmail) ||
      (normPhone && acc.mobileNumber === normPhone),
  );

  if (local) {
    const updated: UserAccount = {
      ...local,
      firebaseUid: local.firebaseUid ?? fbUser.uid,
      updatedAt: new Date().toISOString(),
    };
    upsertAccount(updated);
    setActiveSession(updated.id);
    return updated;
  }

  // Try hydrating cloud profile from Firestore users/{uid}
  const cloud = await fetchUserProfileFromFirestore(fbUser.uid);
  if (cloud) {
    const hydratedOnboarding: OnboardingData = {
      ...fallbackOnboarding,
      city: cloud.city || fallbackOnboarding.city,
      state: cloud.state || fallbackOnboarding.state,
      dietPreference: cloud.dietPreference || fallbackOnboarding.dietPreference,
      mainGoal: cloud.primaryGoal || fallbackOnboarding.mainGoal,
    };
    const now = new Date();
    const targets = calculateNutritionTargets(hydratedOnboarding, now);
    const hydrated: UserAccount = {
      id: fbUser.uid,
      firebaseUid: fbUser.uid,
      fullName: cloud.fullName || fbUser.displayName || 'HealthNutri Member',
      email: cloud.email || normEmail,
      mobileNumber: cloud.mobileNumber || normPhone || '',
      authProvider: provider,
      onboarding: hydratedOnboarding,
      targets: {
        ...targets,
        dailyCalories: cloud.calorieTarget || targets.dailyCalories,
        proteinGrams: cloud.proteinTarget || targets.proteinGrams,
        carbsGrams: cloud.carbsTarget || targets.carbsGrams,
        fatsGrams: cloud.fatsTarget || targets.fatsGrams,
        bmi: cloud.bmi || targets.bmi,
      },
      subscription: createInitialStarterSubscription(now),
      hasChosenPlan: true,
      streakDays: 1,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    upsertAccount(hydrated);
    setActiveSession(hydrated.id);
    return hydrated;
  }

  return null;
}

export async function resolveMobileOtpSignIn(
  fbUser: { uid: string; phoneNumber?: string | null },
  enteredMobileDigits: string,
  fallbackOnboarding: OnboardingData,
): Promise<{ account?: UserAccount; notFound?: boolean; normalizedMobile?: string }> {
  const normalizedMobile =
    (fbUser.phoneNumber ? normalizeIndianMobile(fbUser.phoneNumber) : null) ??
    normalizeIndianMobile(enteredMobileDigits);

  if (!normalizedMobile) {
    return { notFound: true };
  }

  const localByPhone = findAccountByIdentifier(normalizedMobile);
  if (localByPhone) {
    setActiveSession(localByPhone.id);
    return { account: localByPhone };
  }

  const byUid = await hydrateOrFindAccountFromFirebaseUser(fbUser, 'phone', fallbackOnboarding);
  if (byUid) {
    return { account: byUid };
  }

  const phoneIndex = await lookupPhoneIndexInFirestore(normalizedMobile);
  if (phoneIndex) {
    const existingByEmail = findAccountByIdentifier(phoneIndex.email);
    if (existingByEmail) {
      setActiveSession(existingByEmail.id);
      return { account: existingByEmail };
    }
    const now = new Date();
    const hydrated: UserAccount = {
      id: phoneIndex.uid,
      firebaseUid: phoneIndex.uid,
      fullName: 'HealthNutri Member',
      email: phoneIndex.email,
      mobileNumber: normalizedMobile,
      authProvider: phoneIndex.authProvider,
      onboarding: fallbackOnboarding,
      targets: calculateNutritionTargets(fallbackOnboarding, now),
      subscription: createInitialStarterSubscription(now),
      hasChosenPlan: true,
      streakDays: 1,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    upsertAccount(hydrated);
    setActiveSession(hydrated.id);
    return { account: hydrated };
  }

  return { notFound: true, normalizedMobile };
}

export async function signInWithCredentials(
  identifier: string,
  password: string,
  fallbackOnboarding: OnboardingData = DEFAULT_ONBOARDING_DATA,
): Promise<{ account?: UserAccount; error?: string }> {
  const trimmed = identifier.trim();
  if (!trimmed) {
    return { error: 'Kripya apna Email ya +91 Mobile Number darj karein.' };
  }
  if (!password) {
    return { error: 'Kripya apna Password darj karein.' };
  }

  const isMobileLogin = isPhoneIdentifierInput(trimmed);
  const normMobile = normalizeIndianMobile(trimmed);
  let targetEmail = '';
  let localAccount: UserAccount | undefined;
  let emailKnownToExist = false;

  if (isMobileLogin) {
    if (!normMobile) {
      return { error: MOBILE_NOT_FOUND_MESSAGE };
    }
    const [phoneIndex, localMatch] = await Promise.all([
      lookupPhoneIndexInFirestore(normMobile),
      Promise.resolve(findAccountByIdentifier(normMobile)),
    ]);
    localAccount = localMatch;
    targetEmail = phoneIndex?.email || localMatch?.email || '';
    if (!targetEmail) {
      return { error: MOBILE_NOT_FOUND_MESSAGE };
    }
    emailKnownToExist = true;
  } else {
    targetEmail = normalizeEmail(trimmed);
    if (!validateEmailFormat(targetEmail)) {
      return { error: 'Kripya sahi Email address ya 10-digit +91 Mobile Number darj karein.' };
    }
    localAccount = findAccountByIdentifier(targetEmail);
    emailKnownToExist = Boolean(localAccount);
  }

  // Strictly verify password against Firebase Auth first
  try {
    const fbUser = await signInFirebaseEmailAccount(targetEmail, password);
    const hydrated = await hydrateOrFindAccountFromFirebaseUser(
      fbUser,
      'password',
      fallbackOnboarding,
    );
    if (hydrated) {
      return { account: hydrated };
    }

    // Authenticated via Firebase Auth even on a brand-new device with missing users/{uid} doc
    const now = new Date();
    const recovered: UserAccount = {
      id: fbUser.uid,
      firebaseUid: fbUser.uid,
      fullName: fbUser.displayName || 'HealthNutri Member',
      email: normalizeEmail(fbUser.email || targetEmail),
      mobileNumber: normMobile || localAccount?.mobileNumber || '',
      authProvider: 'password',
      onboarding: fallbackOnboarding,
      targets: calculateNutritionTargets(fallbackOnboarding, now),
      subscription: createInitialStarterSubscription(now),
      hasChosenPlan: true,
      streakDays: 1,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    upsertAccount(recovered);
    setActiveSession(recovered.id);
    void syncUserProfileToFirestore(recovered).catch(() => {});
    return { account: recovered };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message.toLowerCase() : '';
    const errCode =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '').toLowerCase()
        : '';

    // Only check legacy local PBKDF2 hash if the account has NO firebaseUid (pre-Firebase local-only accounts)
    if (
      localAccount &&
      !localAccount.firebaseUid &&
      localAccount.passwordHash &&
      localAccount.passwordSalt &&
      (errCode.includes('user-not-found') || errMsg.includes('user-not-found'))
    ) {
      const validLegacy = await verifyPassword(
        password,
        localAccount.passwordHash,
        localAccount.passwordSalt,
      );
      if (!validLegacy) {
        return { error: WRONG_PASSWORD_MESSAGE };
      }
      setActiveSession(localAccount.id);
      return { account: localAccount };
    }

    if (
      localAccount &&
      (localAccount.authProvider === 'google' || localAccount.authProvider === 'microsoft') &&
      !localAccount.passwordHash
    ) {
      const providerLabel = localAccount.authProvider === 'microsoft' ? 'Microsoft' : 'Google';
      return {
        error: `Yeh account ${providerLabel} Sign-In se bana hai. "Continue with ${providerLabel}" dabayein.`,
      };
    }

    return {
      error: mapFirebasePasswordAuthError(err, {
        isMobileLogin,
        emailKnownToExist,
      }),
    };
  }
}

export async function resetAccountPassword(
  identifier: string,
  newPassword: string,
): Promise<{ account?: UserAccount; error?: string }> {
  const account = findAccountByIdentifier(identifier);
  if (!account) {
    return { error: 'No registered account matches that email or mobile number.' };
  }
  if (newPassword.length < 6) {
    return { error: 'New password must be at least 6 characters long.' };
  }

  const { hash, salt } = await hashPassword(newPassword);
  const updated: UserAccount = {
    ...account,
    passwordHash: hash,
    passwordSalt: salt,
    updatedAt: new Date().toISOString(),
  };
  upsertAccount(updated);
  setActiveSession(updated.id);
  return { account: updated };
}

export async function updateAccountSubscription(
  accountId: string,
  nextSubscription: SubscriptionState,
): Promise<UserAccount | null> {
  const accounts = listRegisteredAccounts();
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;

  const updated: UserAccount = {
    ...account,
    subscription: nextSubscription,
    hasChosenPlan: true,
    updatedAt: new Date().toISOString(),
  };
  upsertAccount(updated);

  // Keep lead record's selectedPlan & planTier synced
  const leads = listRegisteredLeads();
  const existingLead = leads.find((l) => l.id === account.id);
  const updatedLead: RegisteredLeadRecord = existingLead
    ? {
        ...existingLead,
        selectedPlan: nextSubscription.planLabel,
        planTier: nextSubscription.tier,
      }
    : buildLeadRecord(updated, 'queued');
  upsertLead(updatedLead);

  void syncUserProfileToFirestore(updated).catch(() => {});
  void syncLeadToFirestore(updated, updatedLead).catch(() => {});

  return updated;
}

export async function activateFreeTrialForAccount(accountId: string): Promise<UserAccount | null> {
  const accounts = listRegisteredAccounts();
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;
  if (!canClaimFreeTrial(account.subscription, account.hasChosenPlan, new Date())) {
    return null;
  }
  const sub = createInitialTrialSubscription(new Date());
  return updateAccountSubscription(accountId, sub);
}

export async function activatePaidPlanForAccount(
  accountId: string,
  planId: PaidPlanId,
  cycle?: 'monthly' | 'yearly',
  paymentMethod = 'UPI',
): Promise<UserAccount | null> {
  const sub = createPaidSubscription(planId, cycle, paymentMethod, new Date());
  return updateAccountSubscription(accountId, sub);
}

export async function chooseStarterPlanForAccount(
  accountId: string,
): Promise<UserAccount | null> {
  const sub = createInitialStarterSubscription(new Date());
  return updateAccountSubscription(accountId, sub);
}

export async function switchPreviewPlanTier(
  accountId: string,
  planId: PaidPlanId,
): Promise<UserAccount | null> {
  const sub =
    planId === 'starter'
      ? createInitialStarterSubscription(new Date())
      : createPaidSubscription(planId, undefined, 'Founder Preview', new Date());
  return updateAccountSubscription(accountId, sub);
}

export async function toggleSimulateTrialExpiry(accountId: string): Promise<UserAccount | null> {
  const accounts = listRegisteredAccounts();
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;

  const now = new Date();
  const isCurrentlyExpired = resolveEffectiveTier(account.subscription, now) === 'trial_expired';

  const nextSub: SubscriptionState = isCurrentlyExpired
    ? createInitialTrialSubscription(now)
    : {
        ...account.subscription,
        tier: 'trial_expired',
        billingCycle: 'trial',
        planLabel: '4-Day Elite Free Trial (Expired)',
        trialStartedAt: new Date(
          now.getTime() - (TRIAL_DURATION_DAYS + 1) * 24 * 60 * 60 * 1000,
        ).toISOString(),
        trialEndsAt: new Date(now.getTime() - 60 * 60 * 1000).toISOString(),
        planExpiresAt: new Date(now.getTime() - 60 * 60 * 1000).toISOString(),
      };

  return updateAccountSubscription(accountId, nextSub);
}

export function getDateKey(date: Date = new Date()): string {
  return getIstDateKey(date);
}

function normalizeDailyIntake(dateKey: string, raw?: Partial<DailyIntake> | null): DailyIntake {
  const meals = Array.isArray(raw?.mealsLogged)
    ? raw!.mealsLogged.map((m) => ({
        ...m,
        dishNames: Array.isArray(m.dishNames) && m.dishNames.length > 0 ? m.dishNames : [m.name],
        micronutrients: {
          fiber: m.micronutrients?.fiber ?? 6,
          calciumMg: m.micronutrients?.calciumMg ?? 120,
          ironMg: m.micronutrients?.ironMg ?? 2.5,
          potassiumMg: m.micronutrients?.potassiumMg ?? 420,
          sodiumMg: m.micronutrients?.sodiumMg ?? 380,
          addedSugarG: m.micronutrients?.addedSugarG ?? 2,
        },
        healthScore: typeof m.healthScore === 'number' ? m.healthScore : 8.2,
        healthLabel: m.healthLabel ?? 'Balanced Meal',
        items: Array.isArray(m.items) ? m.items : [],
        bodyBenefits: Array.isArray(m.bodyBenefits) ? m.bodyBenefits : [],
        smartTip:
          m.smartTip ?? 'Pair with a side of fresh kachumber or sprouts for extra micronutrients.',
      }))
    : [];

  const manualSugarG = Math.max(0, raw?.manualSugarG ?? 0);
  const mealCalories = meals.reduce((s, m) => s + (m.calories || 0), 0);
  const mealProtein = meals.reduce((s, m) => s + (m.protein || 0), 0);
  const mealCarbs = meals.reduce((s, m) => s + (m.carbs || 0), 0);
  const mealFats = meals.reduce((s, m) => s + (m.fats || 0), 0);
  const mealFiber = meals.reduce((s, m) => s + (m.micronutrients?.fiber || 0), 0);
  const mealCalcium = meals.reduce((s, m) => s + (m.micronutrients?.calciumMg || 0), 0);
  const mealIron = meals.reduce((s, m) => s + (m.micronutrients?.ironMg || 0), 0);
  const mealPotassium = meals.reduce((s, m) => s + (m.micronutrients?.potassiumMg || 0), 0);
  const mealSodium = meals.reduce((s, m) => s + (m.micronutrients?.sodiumMg || 0), 0);
  const mealSugar = meals.reduce((s, m) => s + (m.micronutrients?.addedSugarG || 0), 0);

  return {
    dateKey,
    calories: meals.length > 0 ? mealCalories : raw?.calories ?? 0,
    protein: meals.length > 0 ? mealProtein : raw?.protein ?? 0,
    carbs: meals.length > 0 ? mealCarbs : raw?.carbs ?? 0,
    fats: meals.length > 0 ? mealFats : raw?.fats ?? 0,
    fiber: Math.round((meals.length > 0 ? mealFiber : raw?.fiber ?? 0) * 10) / 10,
    calciumMg: Math.round(meals.length > 0 ? mealCalcium : raw?.calciumMg ?? 0),
    ironMg: Math.round((meals.length > 0 ? mealIron : raw?.ironMg ?? 0) * 10) / 10,
    potassiumMg: Math.round(meals.length > 0 ? mealPotassium : raw?.potassiumMg ?? 0),
    sodiumMg: Math.round(meals.length > 0 ? mealSodium : raw?.sodiumMg ?? 0),
    addedSugarG: Math.round((meals.length > 0 ? mealSugar : 0) + manualSugarG),
    manualSugarG,
    waterGlasses: Math.max(0, raw?.waterGlasses ?? 0),
    burnedCalories: Math.max(0, Math.round(raw?.burnedCalories ?? 0)),
    scansUsed: raw?.scansUsed ?? meals.length,
    mealsLogged: meals,
  };
}

export function getDailyIntake(userId: string, dateKey: string): DailyIntake {
  const all = readJsonStorage<Record<string, Partial<DailyIntake>>>(DAILY_LOGS_KEY, {});
  const key = `${userId}_${dateKey}`;
  return normalizeDailyIntake(dateKey, all[key]);
}

export function getLoggedDateKeysForUser(userId: string): Set<string> {
  const all = readJsonStorage<Record<string, Partial<DailyIntake>>>(DAILY_LOGS_KEY, {});
  const prefix = `${userId}_`;
  const result = new Set<string>();
  for (const [key, entry] of Object.entries(all)) {
    if (!key.startsWith(prefix)) continue;
    const mealsCount = Array.isArray(entry?.mealsLogged) ? entry.mealsLogged.length : 0;
    if (mealsCount > 0 || (entry?.calories ?? 0) > 0) {
      result.add(key.slice(prefix.length));
    }
  }
  return result;
}

export function logMealForUser(
  userId: string,
  dateKey: string,
  meal: Omit<DailyIntake['mealsLogged'][number], 'id'>,
  countedAsScan = true,
): DailyIntake {
  const all = readJsonStorage<Record<string, Partial<DailyIntake>>>(DAILY_LOGS_KEY, {});
  const key = `${userId}_${dateKey}`;
  const current = getDailyIntake(userId, dateKey);

  const nextMeals = [
    { ...meal, id: `meal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` },
    ...current.mealsLogged,
  ];

  const next = normalizeDailyIntake(dateKey, {
    ...current,
    scansUsed: current.scansUsed + (countedAsScan ? 1 : 0),
    mealsLogged: nextMeals,
  });

  all[key] = next;
  writeJsonStorage(DAILY_LOGS_KEY, all);
  void saveMealLogToFirestore(next).catch(() => {});
  return next;
}

export function deleteMealForUser(userId: string, dateKey: string, mealId: string): DailyIntake {
  const all = readJsonStorage<Record<string, Partial<DailyIntake>>>(DAILY_LOGS_KEY, {});
  const key = `${userId}_${dateKey}`;
  const current = getDailyIntake(userId, dateKey);
  const nextMeals = current.mealsLogged.filter((m) => m.id !== mealId);
  const next = normalizeDailyIntake(dateKey, {
    ...current,
    mealsLogged: nextMeals,
  });
  all[key] = next;
  writeJsonStorage(DAILY_LOGS_KEY, all);
  void saveMealLogToFirestore(next).catch(() => {});
  return next;
}

export function updateWaterGlassesForUser(
  userId: string,
  dateKey: string,
  delta: number,
): DailyIntake {
  const all = readJsonStorage<Record<string, Partial<DailyIntake>>>(DAILY_LOGS_KEY, {});
  const key = `${userId}_${dateKey}`;
  const current = getDailyIntake(userId, dateKey);
  const next = normalizeDailyIntake(dateKey, {
    ...current,
    waterGlasses: Math.max(0, Math.min(20, current.waterGlasses + delta)),
  });
  all[key] = next;
  writeJsonStorage(DAILY_LOGS_KEY, all);
  void saveMealLogToFirestore(next).catch(() => {});
  return next;
}

export function adjustManualSugarForUser(
  userId: string,
  dateKey: string,
  deltaGrams: number,
): DailyIntake {
  const all = readJsonStorage<Record<string, Partial<DailyIntake>>>(DAILY_LOGS_KEY, {});
  const key = `${userId}_${dateKey}`;
  const current = getDailyIntake(userId, dateKey);
  const next = normalizeDailyIntake(dateKey, {
    ...current,
    manualSugarG: Math.max(0, Math.min(120, current.manualSugarG + deltaGrams)),
  });
  all[key] = next;
  writeJsonStorage(DAILY_LOGS_KEY, all);
  void saveMealLogToFirestore(next).catch(() => {});
  return next;
}

export function addBurnedCaloriesForUser(
  userId: string,
  dateKey: string,
  deltaKcal: number,
): DailyIntake {
  const all = readJsonStorage<Record<string, Partial<DailyIntake>>>(DAILY_LOGS_KEY, {});
  const key = `${userId}_${dateKey}`;
  const current = getDailyIntake(userId, dateKey);
  const next = normalizeDailyIntake(dateKey, {
    ...current,
    burnedCalories: Math.max(0, Math.min(6000, (current.burnedCalories ?? 0) + deltaKcal)),
  });
  all[key] = next;
  writeJsonStorage(DAILY_LOGS_KEY, all);
  void saveMealLogToFirestore(next).catch(() => {});
  return next;
}

export async function hydrateCloudMealLogsForUser(userId: string): Promise<boolean> {
  const remoteMap = await loadMealLogsFromFirestore();
  const entries = Object.entries(remoteMap);
  if (entries.length === 0) return false;

  const all = readJsonStorage<Record<string, Partial<DailyIntake>>>(DAILY_LOGS_KEY, {});
  let changed = false;
  for (const [dateKey, remoteIntake] of entries) {
    const key = `${userId}_${dateKey}`;
    const localCurrent = normalizeDailyIntake(dateKey, all[key]);
    const localCount = localCurrent.mealsLogged.length;
    const remoteCount = remoteIntake.mealsLogged.length;
    if (
      remoteCount > localCount ||
      (localCount === 0 &&
        (remoteIntake.calories > localCurrent.calories ||
          remoteIntake.waterGlasses > localCurrent.waterGlasses))
    ) {
      all[key] = normalizeDailyIntake(dateKey, remoteIntake);
      changed = true;
    }
  }
  if (changed) {
    writeJsonStorage(DAILY_LOGS_KEY, all);
  }
  return changed;
}

export function getAllDailyIntakesForUser(userId: string): Record<string, DailyIntake> {
  const all = readJsonStorage<Record<string, Partial<DailyIntake>>>(DAILY_LOGS_KEY, {});
  const prefix = `${userId}_`;
  const result: Record<string, DailyIntake> = {};
  for (const [key, raw] of Object.entries(all)) {
    if (!key.startsWith(prefix)) continue;
    const dateKey = key.slice(prefix.length);
    result[dateKey] = normalizeDailyIntake(dateKey, raw);
  }
  return result;
}

export function getWeightLogsForUser(
  userId: string,
  fallbackStartKg: number,
  createdAtIso?: string,
): WeightLogEntry[] {
  const all = readJsonStorage<Record<string, WeightLogEntry[]>>(WEIGHT_LOGS_KEY, {});
  const existing = all[userId];
  if (Array.isArray(existing) && existing.length > 0) {
    return [...existing].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }
  const seedDate = createdAtIso ? new Date(createdAtIso) : new Date();
  const validDate = Number.isNaN(seedDate.getTime()) ? new Date() : seedDate;
  const seeded: WeightLogEntry[] = [
    {
      id: `wt_seed_${userId}`,
      dateKey: getDateKey(validDate),
      weightKg: Math.round(fallbackStartKg * 10) / 10,
      createdAt: validDate.toISOString(),
    },
  ];
  all[userId] = seeded;
  writeJsonStorage(WEIGHT_LOGS_KEY, all);
  return seeded;
}

export function logWeightForUser(
  userId: string,
  dateKey: string,
  weightKg: number,
  goalWeightKg?: number,
): { entries: WeightLogEntry[]; account: UserAccount | null } {
  const clampedWeight = Math.round(Math.max(25, Math.min(250, weightKg)) * 10) / 10;
  const all = readJsonStorage<Record<string, WeightLogEntry[]>>(WEIGHT_LOGS_KEY, {});
  const existing = Array.isArray(all[userId]) ? [...all[userId]] : [];
  const idx = existing.findIndex((e) => e.dateKey === dateKey);
  const nowIso = new Date().toISOString();

  if (idx >= 0) {
    const existingEntry = existing[idx];
    if (
      existingEntry.id.startsWith('wt_seed_') &&
      Math.abs(existingEntry.weightKg - clampedWeight) >= 0.05
    ) {
      const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
      const priorDate = new Date(y, (m || 1) - 1, (d || 1) - 1);
      existing[idx] = {
        ...existingEntry,
        dateKey: getDateKey(priorDate),
      };
      existing.push({
        id: `wt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        dateKey,
        weightKg: clampedWeight,
        createdAt: nowIso,
      });
    } else {
      existing[idx] = { ...existingEntry, weightKg: clampedWeight, createdAt: nowIso };
    }
  } else {
    existing.push({
      id: `wt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dateKey,
      weightKg: clampedWeight,
      createdAt: nowIso,
    });
  }

  const sorted = existing.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  all[userId] = sorted;
  writeJsonStorage(WEIGHT_LOGS_KEY, all);

  // Sync latest weight (& optional goal weight) onto account profile so BMI & targets stay live everywhere
  const accounts = listRegisteredAccounts();
  const account = accounts.find((a) => a.id === userId) ?? null;
  if (!account) return { entries: sorted, account: null };

  const latestEntry = sorted[sorted.length - 1];
  const nextOnboarding: OnboardingData = {
    ...account.onboarding,
    currentWeightKg: latestEntry.weightKg,
    ...(typeof goalWeightKg === 'number' && Number.isFinite(goalWeightKg)
      ? { targetWeightKg: Math.round(Math.max(30, Math.min(220, goalWeightKg)) * 10) / 10 }
      : {}),
  };

  const updatedAccount: UserAccount = {
    ...account,
    onboarding: nextOnboarding,
    targets: calculateNutritionTargets(nextOnboarding, new Date()),
    updatedAt: nowIso,
  };
  upsertAccount(updatedAccount);
  void syncUserProfileToFirestore(updatedAccount).catch(() => {});

  return { entries: sorted, account: updatedAccount };
}

export function getProgressPhotosForUser(userId: string): ProgressPhotoEntry[] {
  const all = readJsonStorage<Record<string, ProgressPhotoEntry[]>>(PROGRESS_PHOTOS_KEY, {});
  const existing = all[userId];
  if (!Array.isArray(existing)) return [];
  return [...existing].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addProgressPhotoForUser(
  userId: string,
  photo: Omit<ProgressPhotoEntry, 'id' | 'createdAt'>,
): ProgressPhotoEntry[] {
  const all = readJsonStorage<Record<string, ProgressPhotoEntry[]>>(PROGRESS_PHOTOS_KEY, {});
  const existing = Array.isArray(all[userId]) ? [...all[userId]] : [];
  const nextEntry: ProgressPhotoEntry = {
    ...photo,
    id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  // Keep latest 12 compressed photos locally to respect browser localStorage quota safely
  const nextList = [nextEntry, ...existing].slice(0, 12);
  all[userId] = nextList;
  writeJsonStorage(PROGRESS_PHOTOS_KEY, all);
  void saveProgressPhotoToFirestore(nextEntry).catch(() => {});
  return nextList;
}

export function deleteProgressPhotoForUser(
  userId: string,
  photoId: string,
): ProgressPhotoEntry[] {
  const all = readJsonStorage<Record<string, ProgressPhotoEntry[]>>(PROGRESS_PHOTOS_KEY, {});
  const existing = Array.isArray(all[userId]) ? all[userId] : [];
  const nextList = existing.filter((p) => p.id !== photoId);
  all[userId] = nextList;
  writeJsonStorage(PROGRESS_PHOTOS_KEY, all);
  void deleteProgressPhotoFromFirestore(photoId).catch(() => {});
  return nextList;
}

export async function hydrateCloudProgressPhotosForUser(
  userId: string,
): Promise<ProgressPhotoEntry[] | null> {
  const remotePhotos = await loadProgressPhotosFromFirestore();
  if (remotePhotos.length === 0) return null;

  const all = readJsonStorage<Record<string, ProgressPhotoEntry[]>>(PROGRESS_PHOTOS_KEY, {});
  const existing = Array.isArray(all[userId]) ? all[userId] : [];
  const seen = new Set(existing.map((p) => p.id));
  const merged = [...existing];
  let added = false;
  for (const photo of remotePhotos) {
    if (!seen.has(photo.id)) {
      merged.push(photo);
      seen.add(photo.id);
      added = true;
    }
  }
  if (!added) return null;
  const sorted = merged
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 12);
  all[userId] = sorted;
  writeJsonStorage(PROGRESS_PHOTOS_KEY, all);
  return sorted;
}

export interface UserTrackingPreferences {
  activityStepSync: boolean;
  breakfastReminder: boolean;
  lunchReminder: boolean;
  dinnerReminder: boolean;
  waterReminder: boolean;
}

const USER_SETTINGS_KEY = 'nutriscan_user_settings_v1';
const FEATURE_REQUESTS_KEY = 'nutriscan_feature_requests_v1';

const DEFAULT_TRACKING_PREFS: UserTrackingPreferences = {
  activityStepSync: true,
  breakfastReminder: true,
  lunchReminder: true,
  dinnerReminder: true,
  waterReminder: true,
};

export function getUserTrackingPreferences(userId: string): UserTrackingPreferences {
  const all = readJsonStorage<Record<string, Partial<UserTrackingPreferences>>>(
    USER_SETTINGS_KEY,
    {},
  );
  return { ...DEFAULT_TRACKING_PREFS, ...(all[userId] ?? {}) };
}

export function saveUserTrackingPreferences(
  userId: string,
  prefs: UserTrackingPreferences,
): UserTrackingPreferences {
  const all = readJsonStorage<Record<string, Partial<UserTrackingPreferences>>>(
    USER_SETTINGS_KEY,
    {},
  );
  all[userId] = prefs;
  writeJsonStorage(USER_SETTINGS_KEY, all);
  return prefs;
}

export function saveFeatureRequestForUser(
  userId: string,
  email: string,
  title: string,
  details: string,
): void {
  const all = readJsonStorage<
    Array<{ id: string; userId: string; email: string; title: string; details: string; createdAt: string }>
  >(FEATURE_REQUESTS_KEY, []);
  all.unshift({
    id: `feat_${Date.now()}`,
    userId,
    email: email.trim().toLowerCase().slice(0, 180),
    title: sanitizePlainText(title, 120),
    details: sanitizePlainText(details, 500),
    createdAt: new Date().toISOString(),
  });
  writeJsonStorage(FEATURE_REQUESTS_KEY, all.slice(0, 50));
}

export function updateAccountOnboardingFields(
  accountId: string,
  patch: {
    fullName?: string;
    onboarding?: Partial<OnboardingData>;
  },
): UserAccount | null {
  const accounts = listRegisteredAccounts();
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;

  const cleanOnboardingPatch: Partial<OnboardingData> = {
    ...(patch.onboarding ?? {}),
  };
  if (typeof cleanOnboardingPatch.city === 'string') {
    cleanOnboardingPatch.city = sanitizePlainText(cleanOnboardingPatch.city, 80) || account.onboarding.city;
  }
  if (typeof cleanOnboardingPatch.state === 'string') {
    cleanOnboardingPatch.state = sanitizePlainText(cleanOnboardingPatch.state, 80) || account.onboarding.state;
  }

  const nextOnboarding: OnboardingData = {
    ...account.onboarding,
    ...cleanOnboardingPatch,
  };

  const cleanName = sanitizePlainText(patch.fullName, 120);

  // Explicitly preserve privileged subscription, email, and provider fields (anti-tampering)
  const updated: UserAccount = {
    ...account,
    fullName: cleanName || account.fullName,
    email: account.email,
    authProvider: account.authProvider,
    subscription: account.subscription,
    onboarding: nextOnboarding,
    targets: calculateNutritionTargets(nextOnboarding, new Date()),
    updatedAt: new Date().toISOString(),
  };

  upsertAccount(updated);
  void syncUserProfileToFirestore(updated).catch(() => {});
  return updated;
}

export function updateAccountNutritionTargets(
  accountId: string,
  patch: {
    dailyCalories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatsGrams: number;
  },
): UserAccount | null {
  const accounts = listRegisteredAccounts();
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;

  const updated: UserAccount = {
    ...account,
    targets: {
      ...account.targets,
      dailyCalories: Math.max(1000, Math.min(5000, Math.round(patch.dailyCalories))),
      proteinGrams: Math.max(30, Math.min(350, Math.round(patch.proteinGrams))),
      carbsGrams: Math.max(40, Math.min(600, Math.round(patch.carbsGrams))),
      fatsGrams: Math.max(20, Math.min(200, Math.round(patch.fatsGrams))),
    },
    updatedAt: new Date().toISOString(),
  };

  upsertAccount(updated);
  void syncUserProfileToFirestore(updated).catch(() => {});
  return updated;
}

export function deleteAccountForUser(accountId: string, firebaseUid?: string): void {
  const accounts = listRegisteredAccounts().filter((a) => a.id !== accountId);
  saveRegisteredAccounts(accounts);

  const leads = listRegisteredLeads().filter(
    (l) => l.id !== accountId && l.uid !== accountId && (!firebaseUid || l.uid !== firebaseUid),
  );
  saveRegisteredLeads(leads);

  const dailyAll = readJsonStorage<Record<string, Partial<DailyIntake>>>(DAILY_LOGS_KEY, {});
  const prefix = `${accountId}_`;
  for (const key of Object.keys(dailyAll)) {
    if (key.startsWith(prefix)) delete dailyAll[key];
  }
  writeJsonStorage(DAILY_LOGS_KEY, dailyAll);

  const weightsAll = readJsonStorage<Record<string, WeightLogEntry[]>>(WEIGHT_LOGS_KEY, {});
  delete weightsAll[accountId];
  writeJsonStorage(WEIGHT_LOGS_KEY, weightsAll);

  const photosAll = readJsonStorage<Record<string, ProgressPhotoEntry[]>>(PROGRESS_PHOTOS_KEY, {});
  delete photosAll[accountId];
  writeJsonStorage(PROGRESS_PHOTOS_KEY, photosAll);

  const settingsAll = readJsonStorage<Record<string, Partial<UserTrackingPreferences>>>(
    USER_SETTINGS_KEY,
    {},
  );
  delete settingsAll[accountId];
  writeJsonStorage(USER_SETTINGS_KEY, settingsAll);

  const featureReqs = readJsonStorage<Array<{ userId: string }>>(FEATURE_REQUESTS_KEY, []).filter(
    (item) => item.userId !== accountId,
  );
  writeJsonStorage(FEATURE_REQUESTS_KEY, featureReqs);

  // Purge 7-day meal plans & alarms for this user
  const mealPlansAll = readJsonStorage<Record<string, unknown>>('nutriscan_weekly_meal_plan_v1', {});
  delete mealPlansAll[accountId];
  writeJsonStorage('nutriscan_weekly_meal_plan_v1', mealPlansAll);

  // Purge user feedback & prompt dismissal state for this user
  const feedbackAll = readJsonStorage<Array<{ uid?: string }>>(
    'nutriscan_user_feedback_v1',
    [],
  ).filter((item) => item.uid !== accountId && (!firebaseUid || item.uid !== firebaseUid));
  writeJsonStorage('nutriscan_user_feedback_v1', feedbackAll);

  const dismissedAll = readJsonStorage<Record<string, boolean>>(
    'nutriscan_feedback_prompt_dismissed_v1',
    {},
  );
  delete dismissedAll[accountId];
  writeJsonStorage('nutriscan_feedback_prompt_dismissed_v1', dismissedAll);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(`nutriscan_joined_groups_v1_${accountId}`);
      window.localStorage.removeItem(`nutriscan_saved_channels_v1_${accountId}`);
      window.localStorage.removeItem(DRAFT_ONBOARDING_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
  }

  purgeUsageRecordsForUser(accountId);
  if (firebaseUid) {
    purgeUsageRecordsForUser(firebaseUid);
  }

  clearActiveSession();
}

/**
 * Deterministic preview bootstrap strictly for `?autostart=1` testing mode.
 * Uses passwordless OAuth session shape so zero hardcoded passwords exist in source code.
 */
export async function ensureAutostartDemoUser(): Promise<UserAccount> {
  const existing = getSignedInAccount();
  if (existing) return existing;

  const foundAdmin = findAccountByIdentifier(ADMIN_EMAIL);
  if (foundAdmin) {
    setActiveSession(foundAdmin.id);
    return foundAdmin;
  }

  const demoOnboarding: OnboardingData = {
    ...DEFAULT_ONBOARDING_DATA,
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    dietPreference: 'vegetarian',
    mainGoal: 'improve_nutrition',
  };
  const now = new Date();
  const demoAccount: UserAccount = {
    id: 'usr_founder_demo',
    fullName: 'Nikhil Baghel',
    email: ADMIN_EMAIL,
    mobileNumber: '+919876543210',
    authProvider: 'google',
    onboarding: demoOnboarding,
    targets: calculateNutritionTargets(demoOnboarding, now),
    subscription: createInitialStarterSubscription(now),
    hasChosenPlan: true,
    streakDays: 3,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  upsertAccount(demoAccount);
  upsertLead(buildLeadRecord(demoAccount, 'queued', now));
  setActiveSession(demoAccount.id);
  return demoAccount;
}
