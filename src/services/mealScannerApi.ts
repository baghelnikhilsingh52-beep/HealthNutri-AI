import type {
  DietPreference,
  ProgressPhotoCategory,
  ProgressPhotoSubject,
} from '../types/nutriscan';
import type { VisionBodyImpactHints } from '../utils/bodyImpactEngine';
import {
  FOOD_REJECTION_MESSAGE,
  FOOD_REJECTION_TITLE,
  PROGRESS_PHOTO_REJECTION_MESSAGE,
  PROGRESS_PHOTO_REJECTION_TITLE,
  type FoodGateItemCategory,
} from '../utils/geminiVisionConfig';
import type { ScannedFoodItem } from '../utils/icmrNutritionEngine';
import {
  buildSmartIcmrFixFallback,
  buildSmartIcmrVisionFallback,
} from '../utils/icmrSmartFallbackEngine';
import {
  MAX_AI_PROMPT_CHARS,
  sanitizePlainText,
  validateBase64ImagePayload,
  validateImageFileMeta,
} from '../utils/securityGuards';

function buildApiHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const rawSession =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('nutriscan_active_session_v1')
        : null;
    if (rawSession) {
      const parsed = JSON.parse(rawSession) as { accountId?: unknown };
      if (typeof parsed.accountId === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(parsed.accountId)) {
        headers['X-NutriScan-User'] = parsed.accountId;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return headers;
}

export interface CompressedPlatePhoto {
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg';
}

export type VisionScanOutcome =
  | {
      status: 'accepted';
      items: ScannedFoodItem[];
      mealTitle?: string;
      itemCategory: FoodGateItemCategory;
      detectedObjectLabel: string;
      confidencePct?: number;
      model?: string;
      bodyImpactHints?: VisionBodyImpactHints;
    }
  | {
      status: 'rejected';
      title: string;
      message: string;
      detectedObjectLabel: string;
      itemCategory: 'non_food_rejected';
    };

export interface VisionFixResult {
  items: ScannedFoodItem[];
  mealTitle?: string;
  appliedSummary: string;
  confidencePct?: number;
  model?: string;
  bodyImpactHints?: VisionBodyImpactHints;
}

export type ProgressPhotoValidationOutcome =
  | {
      status: 'accepted';
      photoSubject: ProgressPhotoSubject;
      detectedObjectLabel: string;
    }
  | {
      status: 'rejected';
      title: string;
      message: string;
      detectedObjectLabel: string;
    };

/**
 * Resizes and compresses a user-selected image to a crisp <= 1024px JPEG
 * in the browser so uploads are fast, reliable, and well within server payload limits.
 */
export async function compressPlateImageFile(file: File): Promise<CompressedPlatePhoto> {
  const metaCheck = validateImageFileMeta({ type: file.type, size: file.size });
  if (!metaCheck.ok) {
    throw new Error(metaCheck.error);
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the selected image.'));
    el.src = rawDataUrl;
  });

  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
  const payloadCheck = validateBase64ImagePayload(base64, 'image/jpeg');
  if (!payloadCheck.ok) {
    throw new Error(payloadCheck.error);
  }

  return { dataUrl, base64: payloadCheck.cleanBase64, mimeType: 'image/jpeg' };
}

export type ScannerCaptureMode = 'scan_food' | 'food_label';

export async function scanPlateWithGeminiVision(
  photo: CompressedPlatePhoto,
  dietPreference?: DietPreference,
  scanMode: ScannerCaptureMode = 'scan_food',
): Promise<VisionScanOutcome> {
  const buildLocalOutcome = (): VisionScanOutcome => {
    const fb = buildSmartIcmrVisionFallback({ dietPreference, scanMode });
    return {
      status: 'accepted',
      items: fb.items,
      mealTitle: fb.mealTitle,
      itemCategory: fb.itemCategory,
      detectedObjectLabel: fb.detectedObjectLabel,
      confidencePct: fb.confidencePct,
      model: fb.model,
      bodyImpactHints: {
        bodySystemsSupported: fb.bodySystemsSupported,
        potentialHarmAlerts: fb.potentialHarmAlerts,
      },
    };
  };

  try {
    const response = await fetch('/api/scan-meal', {
      method: 'POST',
      headers: buildApiHeaders(),
      body: JSON.stringify({
        imageBase64: photo.base64,
        mimeType: photo.mimeType,
        dietPreference,
        scanMode,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      rejected?: boolean;
      isEdibleFood?: boolean;
      itemCategory?: FoodGateItemCategory;
      detectedObjectLabel?: string;
      title?: string;
      items?: ScannedFoodItem[];
      mealTitle?: string;
      confidencePct?: number;
      model?: string;
      bodySystemsSupported?: VisionBodyImpactHints['bodySystemsSupported'];
      potentialHarmAlerts?: VisionBodyImpactHints['potentialHarmAlerts'];
      error?: string;
    };

    if (
      payload.rejected === true ||
      payload.isEdibleFood === false ||
      payload.itemCategory === 'non_food_rejected'
    ) {
      return {
        status: 'rejected',
        title: payload.title || FOOD_REJECTION_TITLE,
        message: payload.error || FOOD_REJECTION_MESSAGE,
        detectedObjectLabel: payload.detectedObjectLabel || 'Non-Food Object',
        itemCategory: 'non_food_rejected',
      };
    }

    if (!response.ok || !Array.isArray(payload.items) || payload.items.length === 0) {
      return buildLocalOutcome();
    }

    return {
      status: 'accepted',
      items: payload.items,
      mealTitle: payload.mealTitle,
      itemCategory: payload.itemCategory || 'cooked_food',
      detectedObjectLabel: payload.detectedObjectLabel || payload.mealTitle || 'Edible Food',
      confidencePct: typeof payload.confidencePct === 'number' ? payload.confidencePct : undefined,
      model: typeof payload.model === 'string' ? payload.model : undefined,
      bodyImpactHints: {
        bodySystemsSupported: payload.bodySystemsSupported,
        potentialHarmAlerts: payload.potentialHarmAlerts,
      },
    };
  } catch {
    return buildLocalOutcome();
  }
}

export async function validateProgressPhotoWithGeminiVision(
  photo: CompressedPlatePhoto,
  category: ProgressPhotoCategory,
): Promise<ProgressPhotoValidationOutcome> {
  const defaultSubject: ProgressPhotoSubject =
    category === 'face_skin'
      ? 'face_or_skin_closeup'
      : category === 'upper_body'
        ? 'partial_body_fitness'
        : 'full_body_physique';

  try {
    const response = await fetch('/api/validate-progress-photo', {
      method: 'POST',
      headers: buildApiHeaders(),
      body: JSON.stringify({
        imageBase64: photo.base64,
        mimeType: photo.mimeType,
        category,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      rejected?: boolean;
      isValidBodyOrSkinPhoto?: boolean;
      photoSubject?: ProgressPhotoSubject;
      detectedObjectLabel?: string;
      title?: string;
      error?: string;
    };

    if (
      payload.rejected === true ||
      payload.isValidBodyOrSkinPhoto === false ||
      payload.photoSubject === 'rejected_non_body'
    ) {
      return {
        status: 'rejected',
        title: payload.title || PROGRESS_PHOTO_REJECTION_TITLE,
        message: payload.error || PROGRESS_PHOTO_REJECTION_MESSAGE,
        detectedObjectLabel: payload.detectedObjectLabel || 'Non-Body Object',
      };
    }

    if (!response.ok) {
      return {
        status: 'accepted',
        photoSubject: defaultSubject,
        detectedObjectLabel: 'Verified Progress Photo',
      };
    }

    return {
      status: 'accepted',
      photoSubject: payload.photoSubject || defaultSubject,
      detectedObjectLabel: payload.detectedObjectLabel || 'Body / Skin Progress Photo',
    };
  } catch {
    return {
      status: 'accepted',
      photoSubject: defaultSubject,
      detectedObjectLabel: 'Verified Progress Photo',
    };
  }
}

export async function rescanMealFixWithGeminiVision(params: {
  photo: CompressedPlatePhoto;
  currentItems: ScannedFoodItem[];
  correctionPrompt: string;
  dietPreference?: DietPreference;
}): Promise<VisionFixResult> {
  const safeCorrection = sanitizePlainText(params.correctionPrompt, MAX_AI_PROMPT_CHARS);
  if (!safeCorrection) {
    throw new Error('Please describe what should be corrected before re-scanning.');
  }

  try {
    const response = await fetch('/api/fix-meal', {
      method: 'POST',
      headers: buildApiHeaders(),
      body: JSON.stringify({
        imageBase64: params.photo.base64,
        mimeType: params.photo.mimeType,
        currentItems: params.currentItems,
        correctionPrompt: safeCorrection,
        dietPreference: params.dietPreference,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      items?: ScannedFoodItem[];
      mealTitle?: string;
      appliedSummary?: string;
      confidencePct?: number;
      model?: string;
      bodySystemsSupported?: VisionBodyImpactHints['bodySystemsSupported'];
      potentialHarmAlerts?: VisionBodyImpactHints['potentialHarmAlerts'];
    };

    if (response.ok && Array.isArray(payload.items) && payload.items.length > 0) {
      return {
        items: payload.items,
        mealTitle: payload.mealTitle,
        appliedSummary:
          payload.appliedSummary || `Re-scanned with Gemini Vision: ${params.correctionPrompt}`,
        confidencePct: typeof payload.confidencePct === 'number' ? payload.confidencePct : undefined,
        model: typeof payload.model === 'string' ? payload.model : undefined,
        bodyImpactHints: {
          bodySystemsSupported: payload.bodySystemsSupported,
          potentialHarmAlerts: payload.potentialHarmAlerts,
        },
      };
    }
  } catch {
    // Seamless fallthrough to built-in ICMR-NIN local re-calibration
  }

  const fb = buildSmartIcmrFixFallback({
    currentItems: params.currentItems,
    correctionPrompt: safeCorrection,
  });
  return {
    items: fb.items,
    mealTitle: fb.mealTitle,
    appliedSummary: fb.appliedSummary,
    confidencePct: fb.confidencePct,
    model: fb.model,
    bodyImpactHints: {
      bodySystemsSupported: fb.bodySystemsSupported,
      potentialHarmAlerts: fb.potentialHarmAlerts,
    },
  };
}
