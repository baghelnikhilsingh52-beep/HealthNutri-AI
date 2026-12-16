export const DUPLICATE_ACCOUNT_MESSAGE =
  'Yeh Email ya Mobile Number pehle se registered hai — kripya apna Password daal kar Sign In karein';

export const WRONG_PASSWORD_MESSAGE = 'Galat password, dobara koshish karein';

export const MOBILE_NOT_FOUND_MESSAGE =
  'Is mobile number se koi account nahi bana hai, Create Account karein';

export const EMAIL_NOT_FOUND_MESSAGE =
  'Is email se koi account nahi bana hai, Create Account karein';

export function normalizeEmailAddress(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeIndianMobileE164(input: string): string | null {
  const digitsOnly = input.replace(/\D/g, '');
  const tenDigits =
    digitsOnly.length === 12 && digitsOnly.startsWith('91')
      ? digitsOnly.slice(2)
      : digitsOnly.length === 11 && digitsOnly.startsWith('0')
        ? digitsOnly.slice(1)
        : digitsOnly;

  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    return null;
  }
  return `+91${tenDigits}`;
}

export function toPhoneIndexKey(input: string): string | null {
  const e164 = normalizeIndianMobileE164(input);
  if (!e164) return null;
  return e164.slice(1); // "91XXXXXXXXXX" (valid Firestore document ID)
}

export function isPhoneIdentifierInput(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed || trimmed.includes('@')) return false;
  if (normalizeIndianMobileE164(trimmed) !== null) return true;
  const digitsOnly = trimmed.replace(/\D/g, '');
  return digitsOnly.length >= 6 && /^[\d+\s()-]+$/.test(trimmed);
}

export function extractFirebaseErrorCodeAndMessage(error: unknown): {
  code: string;
  message: string;
  combined: string;
} {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  const combined = `${code} ${message}`.toLowerCase();
  return { code, message, combined };
}

export function shouldFallbackToRedirectAuth(error: unknown): boolean {
  const { combined } = extractFirebaseErrorCodeAndMessage(error);

  if (
    combined.includes('operation-not-allowed') ||
    combined.includes('configuration-not-found') ||
    combined.includes('invalid-oauth-provider') ||
    combined.includes('unauthorized-domain')
  ) {
    return false;
  }

  return (
    combined.includes('popup-blocked') ||
    combined.includes('popup-closed-by-user') ||
    combined.includes('cancelled-popup-request') ||
    combined.includes('operation-not-supported-in-this-environment') ||
    combined.includes('cross-origin-opener-policy') ||
    combined.includes('webview') ||
    combined.includes('unable to open') ||
    combined.includes('window.open')
  );
}

export function isDuplicateAuthError(error: unknown): boolean {
  const { combined } = extractFirebaseErrorCodeAndMessage(error);
  return (
    combined.includes('email-already-in-use') ||
    combined.includes('credential-already-in-use')
  );
}

export function mapGoogleAuthError(error: unknown): string {
  const { combined } = extractFirebaseErrorCodeAndMessage(error);

  if (combined.includes('unauthorized-domain')) {
    return 'This app domain is not yet authorized for Google Sign-In. Please sign in with your Email, +91 Mobile, and Password.';
  }
  if (combined.includes('account-exists-with-different-credential')) {
    return 'An account already exists with this email. Please sign in using your Email or +91 Mobile and Password.';
  }
  if (combined.includes('network-request-failed')) {
    return 'Network connection issue during Google Sign-In. Please check your internet and try again.';
  }
  if (combined.includes('operation-not-allowed')) {
    return 'Google Sign-In is currently unavailable. Please sign in with your Email, +91 Mobile, and Password.';
  }
  return 'Could not complete Google Sign-In right now. Please try again or sign in with your Email, +91 Mobile, and Password.';
}

export function mapFirebasePasswordAuthError(
  error: unknown,
  options: { isMobileLogin: boolean; emailKnownToExist?: boolean },
): string {
  const { combined } = extractFirebaseErrorCodeAndMessage(error);

  if (
    combined.includes('wrong-password') ||
    (combined.includes('invalid-credential') &&
      (options.isMobileLogin || options.emailKnownToExist))
  ) {
    return WRONG_PASSWORD_MESSAGE;
  }

  if (combined.includes('user-not-found')) {
    return options.isMobileLogin ? MOBILE_NOT_FOUND_MESSAGE : EMAIL_NOT_FOUND_MESSAGE;
  }

  if (combined.includes('invalid-credential')) {
    return options.isMobileLogin
      ? WRONG_PASSWORD_MESSAGE
      : 'Galat email ya password. Agar naya account banana hai toh Create Account karein.';
  }

  if (combined.includes('too-many-requests')) {
    return 'Bahut zyada galat password attempts hue hain. Thodi der baad dobara koshish karein.';
  }

  if (combined.includes('invalid-email')) {
    return 'Kripya sahi Email address ya 10-digit +91 Mobile Number darj karein.';
  }

  if (combined.includes('network-request-failed')) {
    return 'Internet connection check karein aur dobara Sign In karein.';
  }

  return WRONG_PASSWORD_MESSAGE;
}

export function mapPhoneOtpAuthError(error: unknown): string {
  const { combined } = extractFirebaseErrorCodeAndMessage(error);

  if (combined.includes('operation-not-allowed')) {
    return 'Mobile OTP SMS login is being enabled in Firebase Console. Please sign in with your +91 Mobile & Password or Google for now.';
  }
  if (combined.includes('invalid-phone-number')) {
    return 'Please enter a valid 10-digit +91 Indian mobile number.';
  }
  if (combined.includes('invalid-verification-code')) {
    return 'Galat OTP code. Kripya SMS mein aaya 6-digit OTP dobara check karein.';
  }
  if (combined.includes('code-expired') || combined.includes('session-expired')) {
    return 'OTP expire ho gaya hai. Kripya "Send OTP" par click karke naya code mangwayein.';
  }
  if (combined.includes('too-many-requests') || combined.includes('quota-exceeded')) {
    return 'Is number par aaj ke OTP limit poori ho gayi hai. Password ya Google Sign-In use karein.';
  }
  if (combined.includes('captcha-check-failed')) {
    return 'Security verification fail hui. Page refresh karke dobara OTP bhejein.';
  }
  return 'Mobile OTP verify nahi ho paaya. Kripya Password ya Google Sign-In se try karein.';
}
