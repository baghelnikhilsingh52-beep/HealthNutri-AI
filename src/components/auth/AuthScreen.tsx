import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  KeyRound,
  Lock,
  Mail,
  Phone,
  User,
  X,
} from 'lucide-react';
import type { OnboardingData, UserAccount } from '../../types/nutriscan';
import {
  evaluatePasswordStrength,
  findAccountByIdentifier,
  normalizeIndianMobile,
  registerNewAccount,
  resetAccountPassword,
  signInWithCredentials,
} from '../../services/userRegistry';
import {
  signInWithGoogleFirebase,
  signInWithMicrosoftFirebase,
} from '../../services/firebase';
import { mapMicrosoftAuthError } from '../../utils/welcomeShowcase';
import type { LegalTab } from '../../utils/legalContent';
import { BrandLogo } from '../BrandLogo';
import { LegalDocumentsModal } from '../legal/LegalDocumentsModal';

interface AuthScreenProps {
  initialMode: 'signup' | 'signin';
  onboarding: OnboardingData;
  onAuthenticated: (account: UserAccount, isNewRegistration: boolean) => void;
  onBackToOnboarding: () => void;
  onWatchBrandStory?: () => void;
}

export function AuthScreen({
  initialMode,
  onboarding,
  onAuthenticated,
  onBackToOnboarding,
  onWatchBrandStory,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>(initialMode);

  // Signup form state
  const [fullName, setFullName] = useState('');
  const [mobileDigits, setMobileDigits] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // OAuth pre-fill state (when Google/Microsoft returns name/email and +91 mobile is still needed)
  const [oauthPending, setOauthPending] = useState<{
    provider: 'google' | 'microsoft';
    uid: string;
  } | null>(null);
  const [oauthNotice, setOauthNotice] = useState<string>('');
  const [toastNotice, setToastNotice] = useState<string>('');

  // Signin form state
  const [signInIdentifier, setSignInIdentifier] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPassword, setShowSignInPassword] = useState(false);

  // Alerts & loading
  const [errorMsg, setErrorMsg] = useState('');
  const [duplicateAccount, setDuplicateAccount] = useState<UserAccount | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Forgot / Reset password modal state
  const [resetOpen, setResetOpen] = useState(false);
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  const strength = evaluatePasswordStrength(password);

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setDuplicateAccount(null);
    setSubmitting(true);

    try {
      const result = await registerNewAccount({
        fullName,
        mobileNumber: mobileDigits,
        email,
        password: oauthPending ? undefined : password,
        authProvider: oauthPending ? oauthPending.provider : 'password',
        firebaseUid: oauthPending?.uid,
        onboarding,
      });

      if (result.duplicate) {
        setDuplicateAccount(result.duplicate);
        return;
      }

      if (result.error || !result.account) {
        setErrorMsg(result.error ?? 'Unable to create your account right now.');
        return;
      }

      onAuthenticated(result.account, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const result = await signInWithCredentials(signInIdentifier, signInPassword);
      if (result.error || !result.account) {
        setErrorMsg(result.error ?? 'Unable to sign in.');
        return;
      }
      onAuthenticated(result.account, false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleContinue = async () => {
    setErrorMsg('');
    setToastNotice('');
    setDuplicateAccount(null);
    setOauthNotice('');
    setSubmitting(true);

    try {
      const fbUser = await signInWithGoogleFirebase();
      const gEmail = fbUser.email ?? '';
      const gName = fbUser.displayName ?? '';

      const existing = gEmail ? findAccountByIdentifier(gEmail) : undefined;
      if (existing) {
        if (mode === 'signup') {
          setDuplicateAccount(existing);
          return;
        }
        onAuthenticated(existing, false);
        return;
      }

      // First-time Google user: pre-fill Name & Email and ask for +91 mobile
      setMode('signup');
      setFullName(gName || 'Google Member');
      setEmail(gEmail);
      setOauthPending({ provider: 'google', uid: fbUser.uid });
      setOauthNotice(
        'Google account connected! Enter your 10-digit +91 mobile number below to finish creating your profile.',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Google sign-in popup was closed before completing.');
      } else {
        setErrorMsg(
          'Google Sign-In popup could not open in this preview browser. You can register or sign in directly using your Email, +91 Mobile, and Password below.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleMicrosoftContinue = async () => {
    setErrorMsg('');
    setToastNotice('');
    setDuplicateAccount(null);
    setOauthNotice('');
    setSubmitting(true);

    try {
      const fbUser = await signInWithMicrosoftFirebase();
      const msEmail = fbUser.email ?? '';
      const msName = fbUser.displayName ?? '';

      const existing = msEmail ? findAccountByIdentifier(msEmail) : undefined;
      if (existing) {
        if (mode === 'signup') {
          setDuplicateAccount(existing);
          return;
        }
        onAuthenticated(existing, false);
        return;
      }

      // First-time Microsoft user: pre-fill Name & Email and prompt for +91 mobile for Admin Leads telemetry
      setMode('signup');
      setFullName(msName || 'Microsoft Member');
      setEmail(msEmail);
      setOauthPending({ provider: 'microsoft', uid: fbUser.uid });
      setOauthNotice(
        'Microsoft account connected! Enter your 10-digit +91 mobile number below to finish creating your profile.',
      );
    } catch (err) {
      setToastNotice(mapMicrosoftAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const switchToExistingSignIn = () => {
    const targetEmail = duplicateAccount?.email || email || mobileDigits;
    setDuplicateAccount(null);
    setErrorMsg('');
    setSignInIdentifier(targetEmail);
    setMode('signin');
  };

  const handleRequestResetOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    const found = findAccountByIdentifier(resetIdentifier);
    if (!found) {
      setResetError('No account found for that email or +91 mobile number.');
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setResetStep('verify');
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    if (enteredOtp.trim() !== generatedOtp) {
      setResetError('Invalid verification code. Please check the 6-digit code and try again.');
      return;
    }
    const result = await resetAccountPassword(resetIdentifier, newPassword);
    if (result.error || !result.account) {
      setResetError(result.error ?? 'Could not reset password.');
      return;
    }
    setResetSuccess('Password updated! Signing you in...');
    window.setTimeout(() => {
      setResetOpen(false);
      onAuthenticated(result.account!, false);
    }, 650);
  };

  const mobileValid = normalizeIndianMobile(mobileDigits) !== null;

  return (
    <div className="min-h-screen flex flex-col px-6 pt-6 pb-10">
      {/* Top Bar */}
      <header className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={onBackToOnboarding}
          aria-label="Back to onboarding"
          className="w-10 h-10 rounded-full bg-white border border-black/[0.08] shadow-xs flex items-center justify-center text-[#111111] hover:bg-[#F3F4F6] transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <BrandLogo variant="header" size="sm" />
        {onWatchBrandStory ? (
          <button
            type="button"
            onClick={onWatchBrandStory}
            aria-label="Watch Brand Story"
            title="Watch Brand Story"
            className="h-9 px-3 rounded-full bg-[#061812] border border-[#D4AF37]/50 text-[#F3DF9A] shadow-xs flex items-center gap-1.5 text-[11.5px] font-semibold hover:bg-[#0B2A20] transition-colors shrink-0"
          >
            <Film className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Story</span>
          </button>
        ) : (
          <div className="w-10" aria-hidden="true" />
        )}
      </header>

      {/* Heading & Mode Switcher */}
      <div className="space-y-4 mb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-[28px] leading-tight font-bold text-[#111111] text-balance">
            {mode === 'signup' ? 'Save your profile & create account' : 'Welcome back'}
          </h1>
          <p className="text-[14px] text-[#5F5E62]">
            {mode === 'signup'
              ? 'Lock in your personalized Indian nutrition targets and unlock your 4-day Elite free trial.'
              : 'Sign in with your Email or +91 Mobile Number to jump right into your dashboard.'}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-full bg-[#ECEEF2] border border-black/[0.05]">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg('');
              setDuplicateAccount(null);
            }}
            className={`h-10 rounded-full text-[14px] font-semibold transition-all ${
              mode === 'signup'
                ? 'bg-white text-[#111111] shadow-xs'
                : 'text-[#5F5E62] hover:text-[#111111]'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg('');
              setDuplicateAccount(null);
            }}
            className={`h-10 rounded-full text-[14px] font-semibold transition-all ${
              mode === 'signin'
                ? 'bg-white text-[#111111] shadow-xs'
                : 'text-[#5F5E62] hover:text-[#111111]'
            }`}
          >
            Sign In
          </button>
        </div>
      </div>

      {/* Strict Duplicate Account Alert Card */}
      {duplicateAccount && (
        <div
          role="alert"
          className="mb-5 rounded-[20px] bg-[#FEF2F2] border border-[#FECACA] p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-[14px] font-semibold text-[#991B1B]">
                Account Already Registered
              </p>
              <p className="text-[13px] leading-snug text-[#7F1D1D]">
                An account with this email or mobile number already exists. Please sign in to continue.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={switchToExistingSignIn}
            className="w-full h-11 rounded-full bg-[#18181B] text-white text-[14px] font-semibold hover:bg-[#27272A] transition-colors"
          >
            Sign In to Existing Account
          </button>
        </div>
      )}

      {oauthNotice && (
        <div className="mb-4 rounded-[18px] bg-[#ECFDF5] border border-[#A7F3D0] p-3.5 flex items-start gap-2.5 text-[13px] text-[#065F46]">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#10B981]" />
          <span>{oauthNotice}</span>
        </div>
      )}

      {toastNotice && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 rounded-[18px] bg-[#FFFBEB] border border-[#FDE68A] p-3.5 flex items-start justify-between gap-2.5 text-[13px] text-[#92400E] shadow-xs"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
            <span>{toastNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastNotice('')}
            aria-label="Dismiss notice"
            className="text-[#92400E]/70 hover:text-[#92400E] p-0.5 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 rounded-[18px] bg-[#FEF2F2] border border-[#FECACA] p-3.5 flex items-start gap-2.5 text-[13px] text-[#991B1B]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* OAuth Buttons: Continue with Google + Continue with Microsoft */}
      <div className="space-y-2.5 mb-5">
        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogleContinue}
          className="w-full h-13 rounded-full bg-white border border-black/[0.1] shadow-xs flex items-center justify-center gap-3 text-[15px] font-semibold text-[#111111] hover:bg-[#F9FAFB] active:scale-[0.99] transition-all disabled:opacity-60"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={handleMicrosoftContinue}
          className="w-full h-13 rounded-full bg-white border border-black/[0.1] shadow-xs flex items-center justify-center gap-3 text-[15px] font-semibold text-[#111111] hover:bg-[#F9FAFB] active:scale-[0.99] transition-all disabled:opacity-60"
        >
          <svg className="w-4.5 h-4.5" viewBox="0 0 21 21" aria-hidden="true">
            <rect x="1" y="1" width="9" height="9" fill="#F25022" />
            <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
            <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
            <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
          </svg>
          <span>Continue with Microsoft</span>
        </button>
      </div>

      <div className="relative flex items-center justify-center mb-5">
        <div className="w-full border-t border-black/[0.08]" />
        <span className="bg-[#F8F9FA] px-3 text-[12px] font-medium text-[#71717A] absolute">
          or use email &amp; mobile
        </span>
      </div>

      {/* CREATE ACCOUNT FORM */}
      {mode === 'signup' ? (
        <form onSubmit={handleSignupSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="signup-name" className="block text-[13px] font-semibold text-[#111111]">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="signup-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Verma"
                className="w-full h-13 pl-11 pr-4 rounded-[16px] bg-white border border-black/[0.1] text-[15px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#18181B]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-mobile" className="block text-[13px] font-semibold text-[#111111]">
              Mobile Number (+91 India)
            </label>
            <div className="flex items-center rounded-[16px] bg-white border border-black/[0.1] focus-within:border-[#18181B] overflow-hidden">
              <span className="px-3.5 h-13 bg-[#F3F4F6] border-r border-black/[0.08] flex items-center gap-1.5 text-[14px] font-mono font-semibold text-[#111111] shrink-0">
                <Phone className="w-3.5 h-3.5 text-[#10B981]" />
                +91
              </span>
              <input
                id="signup-mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                value={mobileDigits}
                onChange={(e) => setMobileDigits(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9876543210"
                className="flex-1 h-13 px-3.5 text-[15px] font-mono text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none bg-transparent"
              />
              {mobileDigits.length === 10 && (
                <span
                  className={`pr-3.5 text-[11px] font-semibold ${
                    mobileValid ? 'text-[#10B981]' : 'text-[#DC2626]'
                  }`}
                >
                  {mobileValid ? 'Valid' : 'Invalid'}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-email" className="block text-[13px] font-semibold text-[#111111]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-13 pl-11 pr-4 rounded-[16px] bg-white border border-black/[0.1] text-[15px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#18181B]"
              />
            </div>
          </div>

          {!oauthPending && (
            <div className="space-y-2">
              <label
                htmlFor="signup-password"
                className="block text-[13px] font-semibold text-[#111111]"
              >
                Set Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full h-13 pl-11 pr-12 rounded-[16px] bg-white border border-black/[0.1] text-[15px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#18181B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-[#5F5E62] hover:text-[#111111]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password strength meter */}
              {password.length > 0 && (
                <div className="space-y-1">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1.5 rounded-full transition-colors ${
                          strength.score >= level
                            ? strength.score <= 1
                              ? 'bg-[#EF4444]'
                              : strength.score === 2
                                ? 'bg-[#F59E0B]'
                                : 'bg-[#10B981]'
                            : 'bg-[#E5E7EB]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[12px] text-[#5F5E62]">
                    Password strength:{' '}
                    <span className="font-semibold text-[#111111]">{strength.label}</span>
                  </p>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-14 mt-2 rounded-full bg-[#18181B] text-white font-semibold text-[16px] shadow-[0_10px_24px_rgba(24,24,27,0.16)] hover:bg-[#27272A] active:scale-[0.99] transition-all disabled:opacity-60"
          >
            {submitting ? 'Creating Account...' : 'Save Profile & Continue'}
          </button>
        </form>
      ) : (
        /* SIGN IN FORM */
        <form onSubmit={handleSignInSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="signin-identifier"
              className="block text-[13px] font-semibold text-[#111111]"
            >
              Email or +91 Mobile Number
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="signin-identifier"
                type="text"
                required
                value={signInIdentifier}
                onChange={(e) => setSignInIdentifier(e.target.value)}
                placeholder="you@example.com or 9876543210"
                className="w-full h-13 pl-11 pr-4 rounded-[16px] bg-white border border-black/[0.1] text-[15px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#18181B]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="signin-password"
                className="block text-[13px] font-semibold text-[#111111]"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setResetIdentifier(signInIdentifier);
                  setResetStep('request');
                  setResetError('');
                  setResetSuccess('');
                  setEnteredOtp('');
                  setNewPassword('');
                  setResetOpen(true);
                }}
                className="text-[13px] font-semibold text-[#10B981] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="signin-password"
                type={showSignInPassword ? 'text' : 'password'}
                required
                value={signInPassword}
                onChange={(e) => setSignInPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-13 pl-11 pr-12 rounded-[16px] bg-white border border-black/[0.1] text-[15px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#18181B]"
              />
              <button
                type="button"
                onClick={() => setShowSignInPassword((prev) => !prev)}
                aria-label={showSignInPassword ? 'Hide sign-in password' : 'Show sign-in password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-[#5F5E62] hover:text-[#111111]"
              >
                {showSignInPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-14 mt-2 rounded-full bg-[#18181B] text-white font-semibold text-[16px] shadow-[0_10px_24px_rgba(24,24,27,0.16)] hover:bg-[#27272A] active:scale-[0.99] transition-all disabled:opacity-60"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
      )}

      {/* LEGAL POLICIES & MEDICAL DISCLAIMER NOTICE */}
      <div className="mt-5 space-y-3">
        <p className="text-center text-[12px] text-[#5F5E62] leading-relaxed">
          By continuing, you agree to our{' '}
          <button
            type="button"
            onClick={() => setLegalTab('terms')}
            className="font-semibold text-[#111111] underline underline-offset-2 hover:text-[#059669]"
          >
            Terms &amp; Conditions
          </button>
          ,{' '}
          <button
            type="button"
            onClick={() => setLegalTab('privacy')}
            className="font-semibold text-[#111111] underline underline-offset-2 hover:text-[#059669]"
          >
            Privacy Policy
          </button>
          , and{' '}
          <button
            type="button"
            onClick={() => setLegalTab('disclaimer')}
            className="font-semibold text-[#B45309] underline underline-offset-2 hover:text-[#92400E]"
          >
            Medical Disclaimer
          </button>
          .
        </p>

        <div className="rounded-2xl bg-[#FFFBEB] border border-[#F59E0B]/40 px-3.5 py-2.5 flex items-start gap-2.5 text-[11.5px] text-[#78350F] leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
          <span>
            <strong>Wellness Companion Only:</strong> HealthNutri AI tracks everyday healthy food and
            nutrients—it is <strong>not</strong> built for medicines, diagnosis, or curing any
            disease.
          </span>
        </div>
      </div>

      {/* FORGOT / RESET PASSWORD MODAL */}
      {resetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-pwd-title"
        >
          <div className="w-full max-w-[400px] bg-white rounded-[24px] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#10B981]" />
                <h2 id="reset-pwd-title" className="font-display text-[20px] font-bold text-[#111111]">
                  Reset Password
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setResetOpen(false)}
                aria-label="Close reset password dialog"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetError && (
              <p role="alert" className="text-[13px] font-medium text-[#DC2626] bg-[#FEF2F2] rounded-xl p-3">
                {resetError}
              </p>
            )}
            {resetSuccess && (
              <p className="text-[13px] font-medium text-[#065F46] bg-[#ECFDF5] rounded-xl p-3">
                {resetSuccess}
              </p>
            )}

            {resetStep === 'request' ? (
              <form onSubmit={handleRequestResetOtp} className="space-y-4">
                <p className="text-[13px] text-[#5F5E62]">
                  Enter your registered Email or +91 Mobile Number to receive a 6-digit verification code.
                </p>
                <div className="space-y-1.5">
                  <label htmlFor="reset-id" className="block text-[13px] font-semibold text-[#111111]">
                    Email or +91 Mobile Number
                  </label>
                  <input
                    id="reset-id"
                    type="text"
                    required
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    placeholder="you@example.com or 9876543210"
                    className="w-full h-12 px-3.5 rounded-xl border border-black/[0.12] text-[15px] focus:outline-none focus:border-[#18181B]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[15px]"
                >
                  Send Verification Code
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmPasswordReset} className="space-y-4">
                <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3 text-[13px] text-[#065F46]">
                  Verification code sent to <strong>{resetIdentifier}</strong>. Demo verification code:{' '}
                  <strong className="font-mono">{generatedOtp}</strong>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reset-otp" className="block text-[13px] font-semibold text-[#111111]">
                    6-Digit Verification Code
                  </label>
                  <input
                    id="reset-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={enteredOtp}
                    onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit code"
                    className="w-full h-12 px-3.5 rounded-xl border border-black/[0.12] font-mono text-[16px] tracking-widest focus:outline-none focus:border-[#18181B]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reset-new-pwd" className="block text-[13px] font-semibold text-[#111111]">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="reset-new-pwd"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full h-12 pl-3.5 pr-11 rounded-xl border border-black/[0.12] text-[15px] focus:outline-none focus:border-[#18181B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((p) => !p)}
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#5F5E62]"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[15px]"
                >
                  Update Password &amp; Sign In
                </button>
              </form>
            )}
          </div>
        </div>
      )}
      {legalTab && (
        <LegalDocumentsModal
          initialTab={legalTab}
          initialLanguage={onboarding.language}
          onClose={() => setLegalTab(null)}
        />
      )}
    </div>
  );
}
