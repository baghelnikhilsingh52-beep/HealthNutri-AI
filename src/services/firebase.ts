import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  fetchSignInMethodsForEmail,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  OAuthProvider,
  RecaptchaVerifier,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  updateProfile,
  type ConfirmationResult,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AppComplaintRecord,
  DailyIntake,
  DietPreference,
  FoodEncyclopediaItem,
  LoggedMeal,
  NutritionGoal,
  ProgressPhotoCategory,
  ProgressPhotoEntry,
  ProgressPhotoSubject,
  RegisteredLeadRecord,
  UserAccount,
  UserFeedbackRecord,
  UserUsageRecord,
  WeeklyMealPlanState,
} from '../types/nutriscan';
import {
  normalizeEmailAddress,
  normalizeIndianMobileE164,
  shouldFallbackToRedirectAuth,
  toPhoneIndexKey,
} from '../utils/authFlowHelpers';
import { normalizeLiveEncyclopediaFoodItem } from '../utils/encyclopediaLookupHelpers';
import {
  clampHabitCounter,
  type DailyHabitLog,
} from '../utils/habitTrackerEngine';
import { DIET_LABELS, GOAL_LABELS } from '../utils/nutritionEngine';
import { createEmptyUsageRecord } from '../utils/usageLimitsEngine';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const app = initializeApp(firebaseConfig);
const firestoreDatabaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const db = firestoreDatabaseId ? getFirestore(app, firestoreDatabaseId) : getFirestore(app);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const microsoftProvider = new OAuthProvider('microsoft.com');
microsoftProvider.setCustomParameters({ prompt: 'select_account' });

const OAUTH_REDIRECT_PENDING_KEY = 'healthnutri_oauth_redirect_pending_v1';
let activeRecaptchaVerifier: RecaptchaVerifier | null = null;

function savePendingOAuthRedirect(
  provider: 'google' | 'microsoft',
  mode: 'signup' | 'signin',
): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      OAUTH_REDIRECT_PENDING_KEY,
      JSON.stringify({ provider, mode }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function consumePendingOAuthRedirect(): {
  provider: 'google' | 'microsoft';
  mode: 'signup' | 'signin';
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(OAUTH_REDIRECT_PENDING_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(OAUTH_REDIRECT_PENDING_KEY);
    const parsed = JSON.parse(raw) as {
      provider?: string;
      mode?: string;
    };
    const provider = parsed.provider === 'microsoft' ? 'microsoft' : 'google';
    const mode = parsed.mode === 'signup' ? 'signup' : 'signin';
    return { provider, mode };
  } catch {
    return null;
  }
}

export function handleFirestoreError(
  _error: unknown,
  _operationType: OperationType,
  _path: string | null,
): never {
  // Never log user emails, mobile numbers, auth tokens, or raw stack traces to browser console
  throw new Error('Could not sync your data right now. Please check your connection and try again.');
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch {
    // Offline or unreachable Firestore is handled gracefully without printing sensitive diagnostics
  }
}

void testConnection();

export interface OAuthSignInOutcome {
  user?: FirebaseUser;
  redirected: boolean;
}

export async function signInWithGoogleFirebase(
  mode: 'signup' | 'signin' = 'signin',
): Promise<OAuthSignInOutcome> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user, redirected: false };
  } catch (err) {
    if (shouldFallbackToRedirectAuth(err)) {
      savePendingOAuthRedirect('google', mode);
      await signInWithRedirect(auth, googleProvider);
      return { redirected: true };
    }
    throw err;
  }
}

export async function signInWithMicrosoftFirebase(
  mode: 'signup' | 'signin' = 'signin',
): Promise<OAuthSignInOutcome> {
  try {
    const result = await signInWithPopup(auth, microsoftProvider);
    return { user: result.user, redirected: false };
  } catch (err) {
    if (shouldFallbackToRedirectAuth(err)) {
      savePendingOAuthRedirect('microsoft', mode);
      await signInWithRedirect(auth, microsoftProvider);
      return { redirected: true };
    }
    throw err;
  }
}

export async function resolveFirebaseRedirectResult(): Promise<{
  user: FirebaseUser;
  provider: 'google' | 'microsoft';
  mode: 'signup' | 'signin';
} | null> {
  const pendingHint = consumePendingOAuthRedirect();
  try {
    const result = await getRedirectResult(auth);
    if (!result?.user) return null;
    const providerId = result.providerId ?? result.user.providerData[0]?.providerId ?? '';
    const provider: 'google' | 'microsoft' =
      providerId.includes('microsoft') || pendingHint?.provider === 'microsoft'
        ? 'microsoft'
        : 'google';
    return {
      user: result.user,
      provider,
      mode: pendingHint?.mode ?? 'signin',
    };
  } catch {
    return null;
  }
}

export async function checkEmailExistsInFirebaseAuth(email: string): Promise<boolean> {
  const norm = normalizeEmailAddress(email);
  if (!norm) return false;
  try {
    const methods = await fetchSignInMethodsForEmail(auth, norm);
    return methods.length > 0;
  } catch {
    return false;
  }
}

export async function createFirebaseEmailAccount(
  email: string,
  password: string,
  fullName: string,
): Promise<FirebaseUser> {
  const cred = await createUserWithEmailAndPassword(auth, normalizeEmailAddress(email), password);
  try {
    await updateProfile(cred.user, {
      displayName: fullName.trim().slice(0, 120),
    });
  } catch {
    // Non-blocking profile displayName update
  }
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Verification email is best-effort and non-blocking
  }
  return cred.user;
}

export async function signInFirebaseEmailAccount(
  email: string,
  password: string,
): Promise<FirebaseUser> {
  const cred = await signInWithEmailAndPassword(auth, normalizeEmailAddress(email), password);
  return cred.user;
}

export async function sendPhoneOtpFirebase(
  mobileInput: string,
  containerId = 'recaptcha-container',
): Promise<ConfirmationResult> {
  const e164 = normalizeIndianMobileE164(mobileInput);
  if (!e164) {
    throw new Error('Please enter a valid 10-digit +91 mobile number.');
  }

  if (activeRecaptchaVerifier) {
    try {
      activeRecaptchaVerifier.clear();
    } catch {
      // Ignore cleanup failures
    }
    activeRecaptchaVerifier = null;
  }

  const verifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
  activeRecaptchaVerifier = verifier;

  try {
    return await signInWithPhoneNumber(auth, e164, verifier);
  } catch (err) {
    try {
      verifier.clear();
    } catch {
      // Ignore cleanup failures
    }
    if (activeRecaptchaVerifier === verifier) {
      activeRecaptchaVerifier = null;
    }
    throw err;
  }
}

export interface PhoneIndexRecord {
  phoneKey: string;
  uid: string;
  email: string;
  authProvider: 'password' | 'google' | 'microsoft' | 'phone';
}

export async function lookupPhoneIndexInFirestore(
  mobileInput: string,
): Promise<PhoneIndexRecord | null> {
  const phoneKey = toPhoneIndexKey(mobileInput);
  if (!phoneKey) return null;

  try {
    const snap = await getDoc(doc(db, 'phone_index', phoneKey));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const uid = typeof data.uid === 'string' ? data.uid.trim() : '';
    const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    const providerRaw = typeof data.authProvider === 'string' ? data.authProvider : 'password';
    const authProvider: PhoneIndexRecord['authProvider'] =
      providerRaw === 'google' || providerRaw === 'microsoft' || providerRaw === 'phone'
        ? providerRaw
        : 'password';
    if (!uid || !email) return null;
    return { phoneKey, uid, email, authProvider };
  } catch {
    return null;
  }
}

export async function reservePhoneIndexInFirestore(input: {
  mobileNumber: string;
  uid: string;
  email: string;
  authProvider: 'password' | 'google' | 'microsoft' | 'phone';
}): Promise<{ ok: boolean; alreadyExists?: boolean; existingEmail?: string }> {
  const phoneKey = toPhoneIndexKey(input.mobileNumber);
  if (!phoneKey) return { ok: false };

  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== input.uid) {
    return { ok: true };
  }

  const indexRef = doc(db, 'phone_index', phoneKey);
  try {
    const existingSnap = await getDoc(indexRef);
    if (existingSnap.exists()) {
      const data = existingSnap.data() as { uid?: unknown; email?: unknown };
      if (data.uid === input.uid) {
        return { ok: true };
      }
      return {
        ok: false,
        alreadyExists: true,
        existingEmail: typeof data.email === 'string' ? data.email : undefined,
      };
    }

    await setDoc(
      indexRef,
      {
        phoneKey,
        uid: input.uid,
        email: clampString(input.email.toLowerCase(), 180),
        authProvider: input.authProvider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    );
    return { ok: true };
  } catch {
    const checkSnap = await getDoc(indexRef).catch(() => null);
    if (checkSnap?.exists()) {
      const data = checkSnap.data() as { uid?: unknown; email?: unknown };
      if (data.uid !== input.uid) {
        return {
          ok: false,
          alreadyExists: true,
          existingEmail: typeof data.email === 'string' ? data.email : undefined,
        };
      }
    }
    return { ok: false };
  }
}

export interface CloudUserProfileHydration {
  uid: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  city: string;
  state: string;
  dietPreference: DietPreference;
  primaryGoal: NutritionGoal;
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatsTarget: number;
  bmi: number;
}

export async function fetchUserProfileFromFirestore(
  uid: string,
): Promise<CloudUserProfileHydration | null> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid) return null;

  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      uid,
      fullName: String(data.fullName ?? currentUser.displayName ?? 'HealthNutri Member'),
      email: String(data.email ?? currentUser.email ?? '').toLowerCase(),
      mobileNumber: String(data.mobileNumber ?? currentUser.phoneNumber ?? ''),
      city: String(data.city ?? 'Bhopal'),
      state: String(data.state ?? 'Madhya Pradesh'),
      dietPreference: (data.dietPreference as DietPreference) ?? 'vegetarian',
      primaryGoal: (data.primaryGoal as NutritionGoal) ?? 'improve_nutrition',
      calorieTarget: Number(data.calorieTarget ?? 2000),
      proteinTarget: Number(data.proteinTarget ?? 75),
      carbsTarget: Number(data.carbsTarget ?? 250),
      fatsTarget: Number(data.fatsTarget ?? 60),
      bmi: Number(data.bmi ?? 22.5),
    };
  } catch {
    return null;
  }
}

export async function signOutFirebase(): Promise<void> {
  if (auth.currentUser) {
    await firebaseSignOut(auth);
  }
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export async function syncUserProfileToFirestore(account: UserAccount): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const uid = currentUser.uid;
  const path = `users/${uid}`;

  try {
    const userRef = doc(db, 'users', uid);
    await setDoc(
      userRef,
      {
        uid,
        fullName: clampString(account.fullName, 120),
        email: clampString(account.email.toLowerCase(), 180),
        mobileNumber: account.mobileNumber,
        city: clampString(account.onboarding.city || 'Bhopal', 80),
        state: clampString(account.onboarding.state || 'Madhya Pradesh', 80),
        dietPreference: clampString(account.onboarding.dietPreference, 40),
        primaryGoal: clampString(account.onboarding.mainGoal, 80),
        // Initial creation defaults to Starter (₹300 limits); client can never self-assign paid tiers
        planTier: 'starter',
        billingCycle: 'monthly',
        trialUsed: true,
        trialStartedAt: account.subscription.trialStartedAt.slice(0, 40),
        trialEndsAt: account.subscription.trialEndsAt.slice(0, 40),
        calorieTarget: account.targets.dailyCalories,
        proteinTarget: account.targets.proteinGrams,
        carbsTarget: account.targets.carbsGrams,
        fatsTarget: account.targets.fatsGrams,
        bmi: account.targets.bmi,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    );
  } catch (error) {
    // If document already exists, update ONLY safe non-privileged profile & target fields
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, {
        fullName: clampString(account.fullName, 120),
        mobileNumber: account.mobileNumber,
        city: clampString(account.onboarding.city || 'Bhopal', 80),
        state: clampString(account.onboarding.state || 'Madhya Pradesh', 80),
        dietPreference: clampString(account.onboarding.dietPreference, 40),
        primaryGoal: clampString(account.onboarding.mainGoal, 80),
        calorieTarget: account.targets.dailyCalories,
        proteinTarget: account.targets.proteinGrams,
        carbsTarget: account.targets.carbsGrams,
        fatsTarget: account.targets.fatsGrams,
        bmi: account.targets.bmi,
        updatedAt: serverTimestamp(),
      });
    } catch {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
}

export async function syncFoodRiskProfileToFirestore(
  account: UserAccount,
  riskProfile: {
    allergies: string[];
    customAllergies: string[];
    dietaryCautions: string[];
  },
): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;

  const uid = currentUser.uid;
  const userRef = doc(db, 'users', uid);

  try {
    await updateDoc(userRef, {
      foodAllergies: riskProfile.allergies.slice(0, 7),
      customAllergies: riskProfile.customAllergies.slice(0, 8).map((c) => clampString(c, 40)),
      dietaryCautions: riskProfile.dietaryCautions.slice(0, 5),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    // Ensure base users/{uid} profile doc exists first, then retry targeted update
    try {
      await syncUserProfileToFirestore(account);
      await updateDoc(userRef, {
        foodAllergies: riskProfile.allergies.slice(0, 7),
        customAllergies: riskProfile.customAllergies.slice(0, 8).map((c) => clampString(c, 40)),
        dietaryCautions: riskProfile.dietaryCautions.slice(0, 5),
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch {
      return false;
    }
  }
}

export async function fetchFoodRiskProfileFromFirestore(): Promise<{
  allergies?: string[];
  customAllergies?: string[];
  dietaryCautions?: string[];
} | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;

  try {
    const snap = await getDoc(doc(db, 'users', currentUser.uid));
    if (!snap.exists()) return null;
    const data = snap.data() as {
      foodAllergies?: unknown;
      customAllergies?: unknown;
      dietaryCautions?: unknown;
    };
    const hasAny =
      Array.isArray(data.foodAllergies) ||
      Array.isArray(data.customAllergies) ||
      Array.isArray(data.dietaryCautions);
    if (!hasAny) return null;
    return {
      allergies: Array.isArray(data.foodAllergies)
        ? data.foodAllergies.filter((v): v is string => typeof v === 'string')
        : undefined,
      customAllergies: Array.isArray(data.customAllergies)
        ? data.customAllergies.filter((v): v is string => typeof v === 'string')
        : undefined,
      dietaryCautions: Array.isArray(data.dietaryCautions)
        ? data.dietaryCautions.filter((v): v is string => typeof v === 'string')
        : undefined,
    };
  } catch {
    return null;
  }
}

export async function syncLeadToFirestore(
  account: UserAccount,
  lead: RegisteredLeadRecord,
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const uid = currentUser.uid;
  const path = `registered_users/${uid}`;

  try {
    const leadRef = doc(db, 'registered_users', uid);
    await setDoc(
      leadRef,
      {
        uid,
        fullName: clampString(account.fullName, 120),
        email: clampString(account.email.toLowerCase(), 180),
        mobileNumber: account.mobileNumber,
        cityLocation: clampString(lead.cityLocation, 120),
        dietPreference: clampString(
          DIET_LABELS[account.onboarding.dietPreference] ?? account.onboarding.dietPreference,
          40,
        ),
        primaryGoal: clampString(
          GOAL_LABELS[account.onboarding.mainGoal] ?? account.onboarding.mainGoal,
          80,
        ),
        selectedPlan: clampString('Starter · ₹300/mo', 80),
        planTier: 'starter',
        registeredAtIst: clampString(lead.registeredAtIst, 80),
        webhookStatus: lead.webhookStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    );
  } catch (error) {
    try {
      const leadRef = doc(db, 'registered_users', uid);
      await updateDoc(leadRef, {
        webhookStatus: lead.webhookStatus,
        updatedAt: serverTimestamp(),
      });
    } catch {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
}

/**
 * Permanently deletes all Firestore data scoped to the currently signed-in user's uid
 * (daily_logs, meal_plans, user_feedback, registered_users lead, and user profile)
 * and deletes the Firebase Auth account.
 */
export async function deleteAllUserDataFromFirebase(): Promise<{
  deletedRemote: boolean;
  requiresReauth?: boolean;
}> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return { deletedRemote: false };
  }

  const uid = currentUser.uid;

  // 0. Resolve phone_index key from users/{uid} or auth phoneNumber before deleting root doc
  let userPhoneKey = currentUser.phoneNumber ? toPhoneIndexKey(currentUser.phoneNumber) : null;
  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));
    if (profileSnap.exists()) {
      const mobile = profileSnap.data()?.mobileNumber;
      if (typeof mobile === 'string') {
        userPhoneKey = toPhoneIndexKey(mobile) ?? userPhoneKey;
      }
    }
  } catch {
    // Ignore read errors during cleanup
  }

  // 1. Delete subcollection docs: daily_logs, meal_plans, meal_logs & progress_photos
  const subcollections = ['daily_logs', 'meal_plans', 'meal_logs', 'progress_photos'] as const;
  for (const sub of subcollections) {
    try {
      const snap = await getDocs(query(collection(db, 'users', uid, sub), limit(100)));
      await Promise.allSettled(snap.docs.map((d) => deleteDoc(d.ref)));
    } catch {
      // Continue purging remaining user records
    }
  }

  // 2. Delete user's own feedback, complaint, habit log & daily usage docs
  for (const colName of ['user_feedback', 'app_complaints', 'habit_logs', 'user_usage'] as const) {
    try {
      const snap = await getDocs(
        query(collection(db, colName), where('uid', '==', uid), limit(100)),
      );
      await Promise.allSettled(snap.docs.map((d) => deleteDoc(d.ref)));
    } catch {
      // Continue purging remaining user records
    }
  }

  // 3. Delete registered_users lead, phone_index & root users/{uid} profile doc
  await Promise.allSettled([
    deleteDoc(doc(db, 'registered_users', uid)),
    deleteDoc(doc(db, 'users', uid)),
    ...(userPhoneKey ? [deleteDoc(doc(db, 'phone_index', userPhoneKey))] : []),
  ]);

  // 4. Permanently delete Firebase Auth user account (gracefully sign out if re-auth required)
  try {
    await deleteUser(currentUser);
    return { deletedRemote: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    try {
      await firebaseSignOut(auth);
    } catch {
      // Ignore fallback sign-out errors
    }
    return {
      deletedRemote: true,
      requiresReauth: msg.includes('requires-recent-login'),
    };
  }
}

export async function fetchAdminLeadsFromFirestore(): Promise<RegisteredLeadRecord[]> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return [];

  const path = 'registered_users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid ?? d.id),
        fullName: String(data.fullName ?? ''),
        mobileNumber: String(data.mobileNumber ?? ''),
        email: String(data.email ?? ''),
        cityLocation: String(data.cityLocation ?? ''),
        dietPreference: String(data.dietPreference ?? ''),
        primaryGoal: String(data.primaryGoal ?? ''),
        selectedPlan: String(data.selectedPlan ?? ''),
        planTier: (data.planTier as RegisteredLeadRecord['planTier']) ?? 'trial_active',
        registeredAtIso: new Date().toISOString(),
        registeredAtIst: String(data.registeredAtIst ?? ''),
        webhookStatus: (data.webhookStatus as RegisteredLeadRecord['webhookStatus']) ?? 'queued',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserFeedbackToFirestore(record: UserFeedbackRecord): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const docId = record.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `fb_${Date.now()}`;
  const path = `user_feedback/${docId}`;

  try {
    await setDoc(
      doc(db, 'user_feedback', docId),
      {
        uid: currentUser.uid,
        rating: record.rating,
        topics: record.topics.slice(0, 5),
        message: clampString(record.message, 1200),
        userName: clampString(record.userName, 120),
        userEmail: clampString(record.userEmail, 180),
        userMobile: clampString(record.userMobile, 20),
        activePlan: clampString(record.activePlan, 40),
        submittedAtIst: clampString(record.submittedAtIst, 80),
        deliveryStatus: record.deliveryStatus,
        createdAt: serverTimestamp(),
      },
      { merge: false },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAdminFeedbackFromFirestore(): Promise<UserFeedbackRecord[]> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return [];

  const path = 'user_feedback';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ratingRaw = String(data.rating ?? 'Good');
      const rating = (
        ['Good', 'Better', 'Best', 'Amazing'].includes(ratingRaw) ? ratingRaw : 'Good'
      ) as UserFeedbackRecord['rating'];
      const topics = Array.isArray(data.topics)
        ? (data.topics.slice(0, 5) as UserFeedbackRecord['topics'])
        : [];
      const createdAtTs = data.createdAt as { toDate?: () => Date } | undefined;
      return {
        id: d.id,
        uid: String(data.uid ?? ''),
        rating,
        topics,
        message: String(data.message ?? ''),
        userName: String(data.userName ?? 'HealthNutri Member'),
        userEmail: String(data.userEmail ?? ''),
        userMobile: String(data.userMobile ?? ''),
        activePlan: String(data.activePlan ?? 'Trial'),
        submittedAtIso: createdAtTs?.toDate
          ? createdAtTs.toDate().toISOString()
          : new Date().toISOString(),
        submittedAtIst: String(data.submittedAtIst ?? ''),
        deliveryStatus: data.deliveryStatus === 'sent' ? 'sent' : 'queued',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveWeeklyMealPlanToFirestore(plan: WeeklyMealPlanState): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const uid = currentUser.uid;
  const path = `users/${uid}/meal_plans/weekly_schedule`;
  try {
    const ref = doc(db, 'users', uid, 'meal_plans', 'weekly_schedule');
    await setDoc(
      ref,
      {
        uid,
        days: plan.days,
        updatedAtIso: plan.updatedAt.slice(0, 40),
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAppComplaintToFirestore(record: AppComplaintRecord): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const docId = record.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `cmp_${Date.now()}`;
  const path = `app_complaints/${docId}`;

  try {
    await setDoc(
      doc(db, 'app_complaints', docId),
      {
        uid: currentUser.uid,
        category: record.category,
        description: clampString(record.description, 1200),
        attachmentNote: clampString(record.attachmentNote ?? '', 300),
        screenshotName: clampString(record.screenshotName ?? '', 120),
        userName: clampString(record.userName, 120),
        userEmail: clampString(record.userEmail, 180),
        userMobile: clampString(record.userMobile, 20),
        activePlan: clampString(record.activePlan, 40),
        submittedAtIst: clampString(record.submittedAtIst, 80),
        deliveryStatus: record.deliveryStatus,
        createdAt: serverTimestamp(),
      },
      { merge: false },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAdminComplaintsFromFirestore(): Promise<AppComplaintRecord[]> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return [];

  const path = 'app_complaints';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    const validCategories = new Set([
      'Scanner Issue',
      'Payment / Plan Issue',
      'Alarm / Planner Bug',
      'Account / Login',
      'Other',
    ]);
    return snap.docs.map((d) => {
      const data = d.data();
      const rawCat = String(data.category ?? 'Other');
      const category = (
        validCategories.has(rawCat) ? rawCat : 'Other'
      ) as AppComplaintRecord['category'];
      const createdAtTs = data.createdAt as { toDate?: () => Date } | undefined;
      return {
        id: d.id,
        uid: String(data.uid ?? ''),
        category,
        description: String(data.description ?? ''),
        attachmentNote: String(data.attachmentNote ?? '') || undefined,
        screenshotName: String(data.screenshotName ?? '') || undefined,
        userName: String(data.userName ?? 'HealthNutri Member'),
        userEmail: String(data.userEmail ?? ''),
        userMobile: String(data.userMobile ?? ''),
        activePlan: String(data.activePlan ?? 'Trial'),
        submittedAtIso: createdAtTs?.toDate
          ? createdAtTs.toDate().toISOString()
          : new Date().toISOString(),
        submittedAtIst: String(data.submittedAtIst ?? ''),
        deliveryStatus: data.deliveryStatus === 'sent' ? 'sent' : 'queued',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadWeeklyMealPlanFromFirestore(): Promise<WeeklyMealPlanState | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;

  const uid = currentUser.uid;
  const path = `users/${uid}/meal_plans/weekly_schedule`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'meal_plans', 'weekly_schedule'));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!data.days || typeof data.days !== 'object') return null;
    return {
      days: data.days as WeeklyMealPlanState['days'],
      dateOverrides: {},
      updatedAt: String(data.updatedAtIso ?? new Date().toISOString()),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchCachedEncyclopediaFoodsFromFirestore(): Promise<FoodEncyclopediaItem[]> {
  const currentUser = auth.currentUser;
  if (!currentUser) return [];

  const path = 'encyclopedia_foods';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public_catalog'),
      limit(120),
    );
    const snap = await getDocs(q);
    const results: FoodEncyclopediaItem[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      const normalized = normalizeLiveEncyclopediaFoodItem(
        { ...data, isEdibleFood: true },
        String(data.foodName ?? d.id),
      );
      if (normalized.ok) {
        results.push({ ...normalized.item, id: d.id, isLiveFetched: true });
      }
    }
    return results;
  } catch {
    // Gracefully return empty if offline or unauthenticated
    return [];
  }
}

export async function saveEncyclopediaFoodToFirestore(item: FoodEncyclopediaItem): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const docId = item.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `live_food_${Date.now()}`;
  const path = `encyclopedia_foods/${docId}`;

  try {
    await setDoc(
      doc(db, 'encyclopedia_foods', docId),
      {
        id: docId,
        visibility: 'public_catalog',
        createdByUid: currentUser.uid,
        foodName: clampString(item.foodName, 90),
        regionalName: clampString(item.regionalName || item.foodName, 90),
        category: item.category,
        region: item.region,
        isVeg: Boolean(item.isVeg),
        isRareRegional: Boolean(item.isRareRegional),
        brandName: clampString(item.brandName ?? '', 60),
        photoUrl: clampString(item.photoUrl ?? '', 450),
        bowlGrams: item.bowlGrams,
        pieceGrams: item.pieceGrams,
        pieceLabel: clampString(item.pieceLabel || '1 piece', 40),
        defaultCookingMethod: item.defaultCookingMethod,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        totalFat: item.totalFat,
        saturatedFat: item.saturatedFat,
        fiber: item.fiber,
        totalSugar: item.totalSugar,
        addedSugar: item.addedSugar,
        calcium: item.calcium,
        iron: item.iron,
        magnesium: item.magnesium,
        potassium: item.potassium,
        sodium: item.sodium,
        vitamins: item.vitamins.slice(0, 6),
        foodBenefits: item.foodBenefits.slice(0, 6),
        considerations: item.considerations.slice(0, 6),
        allergens: item.allergens.slice(0, 8),
        searchAliases: (item.searchAliases ?? []).slice(0, 8),
        source: clampString(item.source || 'ICMR-NIN Food Composition Tables', 90),
        createdAt: serverTimestamp(),
      },
      { merge: false },
    );
  } catch {
    // Document may already exist in shared catalog or user is offline; local cache retains it safely
    void path;
  }
}

export async function fetchCityGroceryPricesFromFirestore(
  citySlug: string,
): Promise<
  Array<{
    docId: string;
    citySlug: string;
    cityLabel: string;
    itemId: string;
    pricePer100Inr: number;
    contributorCount: number;
    source: 'community' | 'market_ai';
    updatedAtIso: string;
    updatedByUid?: string;
  }>
> {
  if (!auth.currentUser) return [];
  const safeSlug = citySlug.toLowerCase().replace(/[^a-z0-9_]+/g, '').slice(0, 48);
  if (safeSlug.length < 2) return [];
  try {
    const q = query(
      collection(db, 'city_grocery_prices'),
      where('visibility', '==', 'public_prices'),
      where('citySlug', '==', safeSlug),
    );
    const snap = await getDocs(q);
    const results: Array<{
      docId: string;
      citySlug: string;
      cityLabel: string;
      itemId: string;
      pricePer100Inr: number;
      contributorCount: number;
      source: 'community' | 'market_ai';
      updatedAtIso: string;
      updatedByUid?: string;
    }> = [];

    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const price = Number(data.pricePer100Inr);
      const count = Number(data.contributorCount);
      if (
        typeof data.itemId === 'string' &&
        Number.isFinite(price) &&
        price >= 1 &&
        price <= 500
      ) {
        results.push({
          docId: typeof data.docId === 'string' ? data.docId : docSnap.id,
          citySlug: typeof data.citySlug === 'string' ? data.citySlug : safeSlug,
          cityLabel: typeof data.cityLabel === 'string' ? data.cityLabel : safeSlug,
          itemId: data.itemId,
          pricePer100Inr: Math.round(price * 10) / 10,
          contributorCount: Number.isFinite(count) && count >= 1 ? Math.floor(count) : 1,
          source: data.source === 'market_ai' ? 'market_ai' : 'community',
          updatedAtIso:
            typeof data.updatedAtIso === 'string'
              ? data.updatedAtIso
              : new Date().toISOString(),
          updatedByUid: typeof data.updatedByUid === 'string' ? data.updatedByUid : undefined,
        });
      }
    });
    return results;
  } catch {
    return [];
  }
}

export async function upsertCityGroceryPriceToFirestore(record: {
  docId: string;
  citySlug: string;
  cityLabel: string;
  itemId: string;
  pricePer100Inr: number;
  contributorCount: number;
  source: 'community' | 'market_ai';
  updatedAtIso: string;
}): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;
  const uid = currentUser.uid;
  const docId = record.docId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96);
  const citySlug = record.citySlug.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 48);
  const itemId = record.itemId.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 48);
  if (!docId || citySlug.length < 2 || itemId.length < 2) return false;

  const docRef = doc(db, 'city_grocery_prices', docId);
  try {
    const existingSnap = await getDoc(docRef);
    const safePrice = Math.round(Math.min(500, Math.max(1, record.pricePer100Inr)) * 10) / 10;
    const safeIso = clampString(record.updatedAtIso || new Date().toISOString(), 40);

    if (!existingSnap.exists()) {
      await setDoc(
        docRef,
        {
          docId,
          visibility: 'public_prices',
          citySlug,
          cityLabel: clampString(record.cityLabel, 80),
          itemId,
          pricePer100Inr: safePrice,
          contributorCount: 1,
          source: record.source,
          updatedByUid: uid,
          updatedAtIso: safeIso,
          updatedAt: serverTimestamp(),
        },
        { merge: false },
      );
      return true;
    }

    const existingData = existingSnap.data();
    const prevCount =
      typeof existingData?.contributorCount === 'number' &&
      Number.isFinite(existingData.contributorCount)
        ? Math.floor(existingData.contributorCount)
        : 1;
    const nextCount = record.source === 'community' ? prevCount + 1 : prevCount;

    await setDoc(
      docRef,
      {
        pricePer100Inr: safePrice,
        contributorCount: Math.min(100000, Math.max(prevCount, nextCount)),
        source: record.source,
        updatedByUid: uid,
        updatedAtIso: safeIso,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    return true;
  } catch {
    return false;
  }
}

export async function saveHabitLogToFirestore(log: DailyHabitLog): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;
  const uid = currentUser.uid;
  const dateKey = String(log.dateKey ?? '').trim();
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateKey)) return false;

  const docId = `${uid}_${dateKey}`;
  const docRef = doc(db, 'habit_logs', docId);
  const mutablePayload = {
    teaCups: clampHabitCounter('teaCups', log.teaCups),
    teaWithSugar: Boolean(log.teaWithSugar),
    addedSugarTsp: clampHabitCounter('addedSugarTsp', log.addedSugarTsp),
    coffeeCups: clampHabitCounter('coffeeCups', log.coffeeCups),
    biscuitsCount: clampHabitCounter('biscuitsCount', log.biscuitsCount),
    namkeenKatori: clampHabitCounter('namkeenKatori', log.namkeenKatori),
    packagedJunkPackets: clampHabitCounter('packagedJunkPackets', log.packagedJunkPackets),
    waterGlasses: clampHabitCounter('waterGlasses', log.waterGlasses),
    fruitsServings: clampHabitCounter('fruitsServings', log.fruitsServings),
    vegetablesKatori: clampHabitCounter('vegetablesKatori', log.vegetablesKatori),
    updatedAtIso: clampString(log.updatedAt || new Date().toISOString(), 40),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(
        docRef,
        {
          uid,
          dateKey,
          ...mutablePayload,
          createdAt: serverTimestamp(),
        },
        { merge: false },
      );
      return true;
    }

    await updateDoc(docRef, mutablePayload);
    return true;
  } catch {
    return false;
  }
}

export async function loadRecentHabitLogsFromFirestore(
  maxDocs = 14,
): Promise<DailyHabitLog[]> {
  const currentUser = auth.currentUser;
  if (!currentUser) return [];

  try {
    const q = query(
      collection(db, 'habit_logs'),
      where('uid', '==', currentUser.uid),
      limit(Math.max(1, Math.min(30, maxDocs))),
    );
    const snap = await getDocs(q);
    const logs: DailyHabitLog[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const dateKey = typeof data.dateKey === 'string' ? data.dateKey.trim() : '';
      if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateKey)) return;
      logs.push({
        dateKey,
        teaCups: clampHabitCounter('teaCups', Number(data.teaCups ?? 0)),
        teaWithSugar: typeof data.teaWithSugar === 'boolean' ? data.teaWithSugar : true,
        addedSugarTsp: clampHabitCounter('addedSugarTsp', Number(data.addedSugarTsp ?? 0)),
        coffeeCups: clampHabitCounter('coffeeCups', Number(data.coffeeCups ?? 0)),
        biscuitsCount: clampHabitCounter('biscuitsCount', Number(data.biscuitsCount ?? 0)),
        namkeenKatori: clampHabitCounter('namkeenKatori', Number(data.namkeenKatori ?? 0)),
        packagedJunkPackets: clampHabitCounter(
          'packagedJunkPackets',
          Number(data.packagedJunkPackets ?? 0),
        ),
        waterGlasses: clampHabitCounter('waterGlasses', Number(data.waterGlasses ?? 0)),
        fruitsServings: clampHabitCounter('fruitsServings', Number(data.fruitsServings ?? 0)),
        vegetablesKatori: clampHabitCounter('vegetablesKatori', Number(data.vegetablesKatori ?? 0)),
        updatedAt:
          typeof data.updatedAtIso === 'string' && data.updatedAtIso.length >= 10
            ? data.updatedAtIso
            : new Date().toISOString(),
      });
    });

    return logs.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  } catch {
    return [];
  }
}

export async function loadDailyUserUsageFromFirestore(
  dateKey: string,
): Promise<UserUsageRecord | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  const safeDateKey = String(dateKey ?? '').trim();
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(safeDateKey)) return null;

  try {
    const docId = `${currentUser.uid}_${safeDateKey}`;
    const snap = await getDoc(doc(db, 'user_usage', docId));
    if (!snap.exists()) return null;
    const data = snap.data();
    const base = createEmptyUsageRecord(currentUser.uid, safeDateKey);
    const num = (v: unknown) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.min(10000, Math.floor(n)) : 0;
    };
    return {
      ...base,
      scansUsed: num(data.scansUsed),
      aiQuestionsUsed: num(data.aiQuestionsUsed),
      encyclopediaItemsOpened: num(data.encyclopediaItemsOpened),
      localShopsUsed: num(data.localShopsUsed),
      onlineShopsUsed: num(data.onlineShopsUsed),
      bodyChecksUsed: num(data.bodyChecksUsed),
      mealSlotsUsed: num(data.mealSlotsUsed),
      reportsUsed: num(data.reportsUsed),
      fitnessChecksUsed: num(data.fitnessChecksUsed),
      aiKitchenUsed: num(data.aiKitchenUsed),
      habitsSelectedCount: num(data.habitsSelectedCount),
      groupsJoinedCount: num(data.groupsJoinedCount),
      progressPhotosCount: num(data.progressPhotosCount),
      micronutrientsFirstOpenedAt:
        typeof data.micronutrientsFirstOpenedAt === 'string' &&
        data.micronutrientsFirstOpenedAt.length >= 10
          ? data.micronutrientsFirstOpenedAt.slice(0, 40)
          : null,
      analyticsFirstOpenedAt:
        typeof data.analyticsFirstOpenedAt === 'string' &&
        data.analyticsFirstOpenedAt.length >= 10
          ? data.analyticsFirstOpenedAt.slice(0, 40)
          : null,
      updatedAtIso:
        typeof data.updatedAtIso === 'string' && data.updatedAtIso.length >= 10
          ? data.updatedAtIso.slice(0, 40)
          : base.updatedAtIso,
    };
  } catch {
    return null;
  }
}

export async function saveDailyUserUsageToFirestore(
  record: UserUsageRecord,
): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;
  const uid = currentUser.uid;
  const dateKey = String(record.dateKey ?? '').trim();
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateKey)) return false;

  const docId = `${uid}_${dateKey}`;
  const docRef = doc(db, 'user_usage', docId);
  const clampInt = (n: number) =>
    Math.max(0, Math.min(10000, Math.floor(Number.isFinite(n) ? n : 0)));

  const mutablePayload = {
    scansUsed: clampInt(record.scansUsed),
    aiQuestionsUsed: clampInt(record.aiQuestionsUsed),
    encyclopediaItemsOpened: clampInt(record.encyclopediaItemsOpened),
    localShopsUsed: clampInt(record.localShopsUsed),
    onlineShopsUsed: clampInt(record.onlineShopsUsed),
    bodyChecksUsed: clampInt(record.bodyChecksUsed),
    mealSlotsUsed: clampInt(record.mealSlotsUsed),
    reportsUsed: clampInt(record.reportsUsed),
    fitnessChecksUsed: clampInt(record.fitnessChecksUsed),
    aiKitchenUsed: clampInt(record.aiKitchenUsed),
    habitsSelectedCount: clampInt(record.habitsSelectedCount),
    groupsJoinedCount: clampInt(record.groupsJoinedCount),
    progressPhotosCount: clampInt(record.progressPhotosCount),
    micronutrientsFirstOpenedAt: record.micronutrientsFirstOpenedAt
      ? clampString(record.micronutrientsFirstOpenedAt, 40)
      : null,
    analyticsFirstOpenedAt: record.analyticsFirstOpenedAt
      ? clampString(record.analyticsFirstOpenedAt, 40)
      : null,
    updatedAtIso: clampString(record.updatedAtIso || new Date().toISOString(), 40),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(
        docRef,
        {
          uid,
          dateKey,
          ...mutablePayload,
          createdAt: serverTimestamp(),
        },
        { merge: false },
      );
      return true;
    }

    await updateDoc(docRef, mutablePayload);
    return true;
  } catch {
    return false;
  }
}

function compactMealForFirestore(meal: LoggedMeal): LoggedMeal {
  const safeThumb =
    typeof meal.thumbnailUrl === 'string' && meal.thumbnailUrl.length <= 12000
      ? meal.thumbnailUrl
      : undefined;
  return {
    ...meal,
    thumbnailUrl: safeThumb,
    dishNames: Array.isArray(meal.dishNames) ? meal.dishNames.slice(0, 12) : [meal.name],
    items: Array.isArray(meal.items) ? meal.items.slice(0, 12) : [],
    bodyBenefits: Array.isArray(meal.bodyBenefits) ? meal.bodyBenefits.slice(0, 6) : [],
  };
}

export async function saveMealLogToFirestore(intake: DailyIntake): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;
  const uid = currentUser.uid;
  const dateKey = String(intake.dateKey ?? '').trim();
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateKey)) return false;

  const docRef = doc(db, 'users', uid, 'meal_logs', dateKey);
  const clampN = (v: number, max: number) =>
    Math.max(0, Math.min(max, Math.round((Number.isFinite(v) ? v : 0) * 10) / 10));

  const mutablePayload = {
    calories: Math.round(clampN(intake.calories, 15000)),
    protein: clampN(intake.protein, 1000),
    carbs: clampN(intake.carbs, 2000),
    fats: clampN(intake.fats, 500),
    fiber: clampN(intake.fiber, 500),
    calciumMg: Math.round(clampN(intake.calciumMg, 20000)),
    ironMg: clampN(intake.ironMg, 500),
    potassiumMg: Math.round(clampN(intake.potassiumMg, 30000)),
    sodiumMg: Math.round(clampN(intake.sodiumMg, 30000)),
    addedSugarG: clampN(intake.addedSugarG, 500),
    manualSugarG: clampN(intake.manualSugarG, 500),
    waterGlasses: Math.round(clampN(intake.waterGlasses, 40)),
    burnedCalories: Math.round(clampN(intake.burnedCalories ?? 0, 8000)),
    scansUsed: Math.round(clampN(intake.scansUsed, 500)),
    mealsLogged: (Array.isArray(intake.mealsLogged) ? intake.mealsLogged : [])
      .slice(0, 30)
      .map(compactMealForFirestore),
    updatedAtIso: clampString(new Date().toISOString(), 40),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(
        docRef,
        {
          uid,
          dateKey,
          ...mutablePayload,
          createdAt: serverTimestamp(),
        },
        { merge: false },
      );
      return true;
    }

    await updateDoc(docRef, mutablePayload);
    return true;
  } catch {
    return false;
  }
}

export async function loadMealLogsFromFirestore(): Promise<Record<string, DailyIntake>> {
  const currentUser = auth.currentUser;
  if (!currentUser) return {};

  try {
    const q = query(
      collection(db, 'users', currentUser.uid, 'meal_logs'),
      where('uid', '==', currentUser.uid),
      limit(60),
    );
    const snap = await getDocs(q);
    const out: Record<string, DailyIntake> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const dateKey = String(data.dateKey ?? docSnap.id);
      if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateKey)) return;
      out[dateKey] = {
        dateKey,
        calories: Number(data.calories ?? 0),
        protein: Number(data.protein ?? 0),
        carbs: Number(data.carbs ?? 0),
        fats: Number(data.fats ?? 0),
        fiber: Number(data.fiber ?? 0),
        calciumMg: Number(data.calciumMg ?? 0),
        ironMg: Number(data.ironMg ?? 0),
        potassiumMg: Number(data.potassiumMg ?? 0),
        sodiumMg: Number(data.sodiumMg ?? 0),
        addedSugarG: Number(data.addedSugarG ?? 0),
        manualSugarG: Number(data.manualSugarG ?? 0),
        waterGlasses: Number(data.waterGlasses ?? 0),
        burnedCalories: Number(data.burnedCalories ?? 0),
        scansUsed: Number(data.scansUsed ?? 0),
        mealsLogged: Array.isArray(data.mealsLogged) ? (data.mealsLogged as LoggedMeal[]) : [],
      };
    });
    return out;
  } catch {
    return {};
  }
}

export async function saveProgressPhotoToFirestore(photo: ProgressPhotoEntry): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;
  const uid = currentUser.uid;
  const photoId = photo.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!photoId || photo.dataUrl.length < 20 || photo.dataUrl.length > 450000) {
    return false;
  }

  try {
    await setDoc(
      doc(db, 'users', uid, 'progress_photos', photoId),
      {
        uid,
        id: photoId,
        dateKey: clampString(photo.dateKey, 10),
        dataUrl: photo.dataUrl,
        weightKg: Math.max(20, Math.min(300, Math.round((photo.weightKg ?? 65) * 10) / 10)),
        category: photo.category,
        photoSubject: photo.photoSubject ?? 'full_body_physique',
        createdAtIso: clampString(photo.createdAt || new Date().toISOString(), 40),
        createdAt: serverTimestamp(),
      },
      { merge: false },
    );
    return true;
  } catch {
    return false;
  }
}

export async function deleteProgressPhotoFromFirestore(photoId: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;
  const safeId = photoId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!safeId) return;
  try {
    await deleteDoc(doc(db, 'users', currentUser.uid, 'progress_photos', safeId));
  } catch {
    // Non-blocking cleanup
  }
}

export async function loadProgressPhotosFromFirestore(): Promise<ProgressPhotoEntry[]> {
  const currentUser = auth.currentUser;
  if (!currentUser) return [];

  try {
    const q = query(
      collection(db, 'users', currentUser.uid, 'progress_photos'),
      where('uid', '==', currentUser.uid),
      limit(24),
    );
    const snap = await getDocs(q);
    const items: ProgressPhotoEntry[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (typeof data.dataUrl !== 'string' || !data.dataUrl.startsWith('data:image/')) return;
      items.push({
        id: String(data.id ?? docSnap.id),
        dateKey: String(data.dateKey ?? ''),
        dataUrl: data.dataUrl,
        weightKg: Number(data.weightKg ?? 65),
        category: (data.category as ProgressPhotoCategory) ?? 'full_body',
        photoSubject: (data.photoSubject as ProgressPhotoSubject) ?? 'full_body_physique',
        createdAt: String(data.createdAtIso ?? new Date().toISOString()),
      });
    });
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function probeFirestoreStatus(): Promise<{
  connected: boolean;
  signedIn: boolean;
  verified: boolean;
  label: string;
}> {
  const user = auth.currentUser;
  const signedIn = Boolean(user);
  const verified = Boolean(user?.emailVerified);
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      connected: true,
      signedIn,
      verified,
      label: signedIn
        ? verified
          ? 'Connected & Verified'
          : 'Connected (Verify Email)'
        : 'Connected (Sign in to Sync)',
    };
  } catch {
    return {
      connected: false,
      signedIn,
      verified,
      label: signedIn ? 'Local Mode (Offline)' : 'Local Device Mode',
    };
  }
}
