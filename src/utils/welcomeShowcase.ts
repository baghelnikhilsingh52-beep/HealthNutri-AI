export const BRAND_VIDEO_SRC =
  '/assets/aistudio/WhatsApp_Video_2026-12-13_at_11.50.58_AM_07bfe42a.mp4';

/**
 * The source brand film fades out at 35.0s into a 3-second outro watermark (35s–37s).
 * Trimming cleanly at 34.8s guarantees a seamless luxury loop with zero outro watermark.
 */
export const VIDEO_TRIM_END_SEC = 34.8;

export interface ShowcasePhase {
  id: 'thali' | 'insights' | 'goals';
  title: string;
  subtitle: string;
  startSec: number;
  endSec: number;
}

export const SHOWCASE_PHASES: readonly ShowcasePhase[] = [
  {
    id: 'thali',
    title: 'Snap Indian Thalis',
    subtitle: 'Instant AI recognition of Rotis, Dal, Sabzi & Curd',
    startSec: 0,
    endSec: 9,
  },
  {
    id: 'insights',
    title: 'Holographic Body Insights',
    subtitle: 'Macros, Micronutrients & Organ-level Benefits',
    startSec: 9,
    endSec: 18,
  },
  {
    id: 'goals',
    title: 'Personalized Daily Goals',
    subtitle: 'Smart Indian diet & wellness tracking',
    startSec: 18,
    endSec: VIDEO_TRIM_END_SEC,
  },
] as const;

export function shouldLoopBrandVideo(
  currentTimeSec: number,
  trimEndSec: number = VIDEO_TRIM_END_SEC,
): boolean {
  if (!Number.isFinite(currentTimeSec) || currentTimeSec < 0) return false;
  return currentTimeSec >= trimEndSec;
}

export function getActiveShowcasePhaseIndex(currentTimeSec: number): number {
  const safeTime = Number.isFinite(currentTimeSec) && currentTimeSec > 0 ? currentTimeSec : 0;
  for (let i = SHOWCASE_PHASES.length - 1; i >= 0; i -= 1) {
    if (safeTime >= SHOWCASE_PHASES[i].startSec) {
      return i;
    }
  }
  return 0;
}

export function getTrimmedProgress(
  currentTimeSec: number,
  trimEndSec: number = VIDEO_TRIM_END_SEC,
): number {
  if (!Number.isFinite(currentTimeSec) || currentTimeSec <= 0 || trimEndSec <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, currentTimeSec / trimEndSec));
}

export const MICROSOFT_CONFIGURING_MESSAGE =
  'Microsoft Sign-In is being configured—please use Google or Email login for now';

export function mapMicrosoftAuthError(error: unknown): string {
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

  if (
    combined.includes('operation-not-allowed') ||
    combined.includes('configuration-not-found') ||
    combined.includes('auth/invalid-oauth-provider') ||
    combined.includes('auth/unauthorized-domain')
  ) {
    return MICROSOFT_CONFIGURING_MESSAGE;
  }

  if (combined.includes('popup-closed-by-user') || combined.includes('cancelled-popup-request')) {
    return 'Microsoft sign-in window was closed before completing.';
  }

  if (combined.includes('account-exists-with-different-credential')) {
    return 'An account already exists with this email using another sign-in method. Please sign in with Google or Email.';
  }

  return MICROSOFT_CONFIGURING_MESSAGE;
}
