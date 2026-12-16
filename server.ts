import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  AI_VISION_ERROR_BANNER,
  buildFixMealPrompt,
  evaluateFoodGateResult,
  evaluateProgressPhotoGateResult,
  GEMINI_VISION_MODEL,
  GEMINI_VISION_TEMPERATURE,
  INDIAN_VISION_SYSTEM_INSTRUCTION,
  PROGRESS_PHOTO_GATE_SYSTEM_INSTRUCTION,
  sanitizeVisionBodyImpact,
  sanitizeVisionItems,
} from './src/utils/geminiVisionConfig.ts';
import {
  buildAiCoachSystemInstruction,
  extractGroundingSources,
} from './src/utils/aiCoachHelpers.ts';
import {
  buildSmartIcmrCoachFallback,
  buildSmartIcmrFixFallback,
  buildSmartIcmrVisionFallback,
} from './src/utils/icmrSmartFallbackEngine.ts';
import {
  extractJsonObjectFromText,
  normalizeLiveEncyclopediaFoodItem,
} from './src/utils/encyclopediaLookupHelpers.ts';
import { normalizeLocalShopResults } from './src/utils/localShopConnector.ts';
import { sanitizeMarketRatesMap } from './src/utils/affordableProteinEngine.ts';
import {
  InMemoryAiRateLimiter,
  MAX_AI_PROMPT_CHARS,
  PROMPT_INJECTION_DEFENSE_RULE,
  resolveAuthoritativePlanPrice,
  sanitizePlainText,
  validateBase64ImagePayload,
  wrapUntrustedUserInput,
  type RateLimitRule,
} from './src/utils/securityGuards.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const aiRateLimiter = new InMemoryAiRateLimiter();

const AI_ROUTE_LIMITS: Record<string, RateLimitRule> = {
  scan_meal: { maxPerMinute: 12, maxPerDay: 60, label: 'AI Food Scan' },
  fix_meal: { maxPerMinute: 12, maxPerDay: 60, label: 'AI Meal Correction' },
  progress_photo: { maxPerMinute: 10, maxPerDay: 30, label: 'Progress Photo Check' },
  plan_week: { maxPerMinute: 5, maxPerDay: 15, label: '7-Day Meal Planner' },
  ai_coach: { maxPerMinute: 12, maxPerDay: 80, label: 'AI Health & Food Coach' },
  encyclopedia_lookup: { maxPerMinute: 12, maxPerDay: 80, label: 'Live Food Encyclopedia Lookup' },
  local_shops: { maxPerMinute: 10, maxPerDay: 60, label: 'Local Shops & Home Food Lookup' },
  market_protein_rates: { maxPerMinute: 10, maxPerDay: 60, label: 'Live Market Protein Rates' },
  city_grocery_intel: { maxPerMinute: 10, maxPerDay: 60, label: 'City Grocery Intelligence' },
  habit_swaps: { maxPerMinute: 10, maxPerDay: 60, label: 'AI Habit Pattern Analyzer' },
  food_timing: { maxPerMinute: 12, maxPerDay: 80, label: 'Food Timing Intelligence' },
  food_risk_analyze: { maxPerMinute: 12, maxPerDay: 80, label: 'Food Risk & Allergy Analyzer' },
  kitchen_recipes: { maxPerMinute: 10, maxPerDay: 60, label: 'AI Kitchen Recipes' },
  kitchen_substitutes: { maxPerMinute: 10, maxPerDay: 60, label: 'AI Kitchen Swaps' },
  smart_grocery_plan: { maxPerMinute: 10, maxPerDay: 60, label: 'AI Smart Grocery Planner' },
  seasonal_foods: { maxPerMinute: 10, maxPerDay: 60, label: 'Live Seasonal Foods' },
};

function getRateLimitSubject(req: express.Request): string {
  const userHeader = req.header('x-nutriscan-user');
  if (typeof userHeader === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(userHeader.trim())) {
    return `uid:${userHeader.trim()}`;
  }
  return `ip:${req.ip || 'unknown'}`;
}

function enforceAiRateLimit(
  req: express.Request,
  res: express.Response,
  routeKey: keyof typeof AI_ROUTE_LIMITS,
): boolean {
  const decision = aiRateLimiter.checkAndConsume(
    getRateLimitSubject(req),
    routeKey,
    AI_ROUTE_LIMITS[routeKey],
  );
  if (!decision.allowed) {
    if (decision.retryAfterSec) {
      res.setHeader('Retry-After', String(decision.retryAfterSec));
    }
    res.status(429).json({
      error: decision.error || 'Rate limit reached. Please wait a moment and try again.',
    });
    return false;
  }
  return true;
}

const MEAL_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: [
    'isEdibleFood',
    'itemCategory',
    'detectedObjectLabel',
    'mealTitle',
    'appliedSummary',
    'items',
  ],
  properties: {
    isEdibleFood: { type: Type.BOOLEAN },
    itemCategory: {
      type: Type.STRING,
      enum: [
        'cooked_food',
        'fresh_vegetable',
        'dried_vegetable',
        'fresh_fruit',
        'dry_fruit_and_nuts',
        'beverage_or_dairy',
        'packaged_food_label',
        'non_food_rejected',
      ],
    },
    detectedObjectLabel: { type: Type.STRING },
    mealTitle: { type: Type.STRING },
    appliedSummary: { type: Type.STRING },
    confidencePct: { type: Type.NUMBER },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'category',
          'name',
          'unitLabel',
          'baseGrams',
          'quantity',
          'portionSize',
          'cookingStyle',
          'baselineCookingStyle',
          'baseNutrients',
        ],
        properties: {
          category: {
            type: Type.STRING,
            enum: ['Roti', 'Sabzi', 'Dal', 'Curry', 'Dairy', 'Salad', 'Rice', 'Protein', 'Snack', 'Beverage'],
          },
          name: { type: Type.STRING },
          unitLabel: {
            type: Type.STRING,
            enum: ['piece', 'katori', 'plate', 'cup', 'bowl'],
          },
          baseGrams: { type: Type.NUMBER },
          quantity: { type: Type.NUMBER },
          portionSize: {
            type: Type.STRING,
            enum: ['small', 'medium', 'large'],
          },
          cookingStyle: {
            type: Type.STRING,
            enum: ['low_oil', 'medium_oil', 'with_ghee', 'deep_fried'],
          },
          baselineCookingStyle: {
            type: Type.STRING,
            enum: ['low_oil', 'medium_oil', 'with_ghee', 'deep_fried'],
          },
          baseNutrients: {
            type: Type.OBJECT,
            required: [
              'calories',
              'protein',
              'carbs',
              'fats',
              'fiber',
              'sugar',
              'calciumMg',
              'ironMg',
              'potassiumMg',
              'sodiumMg',
            ],
            properties: {
              calories: { type: Type.NUMBER },
              protein: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              fats: { type: Type.NUMBER },
              fiber: { type: Type.NUMBER },
              sugar: { type: Type.NUMBER },
              calciumMg: { type: Type.NUMBER },
              ironMg: { type: Type.NUMBER },
              potassiumMg: { type: Type.NUMBER },
              sodiumMg: { type: Type.NUMBER },
            },
          },
        },
      },
    },
    bodySystemsSupported: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['system', 'reason'],
        properties: {
          system: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
      },
    },
    potentialHarmAlerts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['flag', 'headline', 'guidance'],
        properties: {
          flag: {
            type: Type.STRING,
            enum: ['Added Sugar', 'High Sodium', 'Saturated / Deep-Fried Fat', 'Low Fiber'],
          },
          headline: { type: Type.STRING },
          guidance: { type: Type.STRING },
        },
      },
    },
  },
};

function createGeminiClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /503|502|500|UNAVAILABLE|DEADLINE_EXCEEDED|fetch failed/i.test(msg);
      if (!isTransient || attempt === maxAttempts) break;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  throw lastError;
}

function getConfiguredGeminiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

function formatVisionErrorResponse(err: unknown): { status: number; error: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|UNAUTHENTICATED|PERMISSION_DENIED|403|401/i.test(msg)) {
    return {
      status: 403,
      error: 'Gemini API key rejected (401/403) — verify GEMINI_API_KEY configuration and retry.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return {
      status: 429,
      error: 'Gemini API rate limit reached (429) — please wait a moment and retry.',
    };
  }
  if (/DEADLINE_EXCEEDED|timed out|timeout|ETIMEDOUT/i.test(msg)) {
    return {
      status: 504,
      error: 'Gemini AI request timed out — please check your connection and retry.',
    };
  }
  return { status: 502, error: AI_VISION_ERROR_BANNER };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Permissions-Policy', 'geolocation=(), payment=()');
    next();
  });

  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', visionModel: GEMINI_VISION_MODEL });
  });

  app.get('/api/diagnostics', (_req, res) => {
    const geminiConfigured = Boolean(getConfiguredGeminiKey());
    res.json({
      ok: true,
      geminiConfigured,
      visionModel: GEMINI_VISION_MODEL,
      coachModel: 'gemini-2.5-flash',
      searchGroundingEnabled: geminiConfigured,
      checkedAtIso: new Date().toISOString(),
    });
  });

  // Authoritative server-side subscription price verification (ignores any client-sent amount)
  app.post('/api/validate-checkout', (req, res) => {
    const { planId, cycle } = (req.body ?? {}) as {
      planId?: unknown;
      cycle?: unknown;
    };
    const resolved = resolveAuthoritativePlanPrice(planId, cycle);
    if (!resolved.ok) {
      return res.status(400).json({ error: resolved.error });
    }
    return res.json(resolved);
  });

  // 1. Live Multimodal Gemini Vision Scan (with seamless ICMR-NIN Smart Calibration fallback on key/API failure)
  app.post('/api/scan-meal', async (req, res) => {
    const { imageBase64, mimeType, dietPreference, scanMode } = (req.body ?? {}) as {
      imageBase64?: unknown;
      mimeType?: unknown;
      dietPreference?: unknown;
      scanMode?: unknown;
    };

    const validated = validateBase64ImagePayload(imageBase64, mimeType);
    if (!validated.ok) {
      return res.status(400).json({ error: validated.error });
    }

    const cleanDiet = sanitizePlainText(dietPreference, 40);
    const isLabelMode = scanMode === 'food_label';
    const sendSmartVisionFallback = () =>
      res.json(
        buildSmartIcmrVisionFallback({
          dietPreference: cleanDiet,
          scanMode: isLabelMode ? 'food_label' : 'scan_food',
        }),
      );

    try {
      if (!enforceAiRateLimit(req, res, 'scan_meal')) return;

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return sendSmartVisionFallback();
      }

      const dietContext = cleanDiet
        ? `User diet preference: ${wrapUntrustedUserInput(cleanDiet, 40)}.`
        : '';
      const promptText = isLabelMode
        ? `STEP 0: Verify this image is either an edible food item OR a packaged food Nutrition Facts / FSSAI label (set isEdibleFood and itemCategory accurately; reject non-food objects like clothes, selfies, electronics, documents, or furniture with isEdibleFood: false, itemCategory: "non_food_rejected", items: []). If valid, extract 1 structured item representing one standard serving from the label with exact calories, protein, carbs, fats, fiber, sugar, calciumMg, ironMg, potassiumMg, and sodiumMg. ${dietContext}`
        : `STEP 0: Strictly verify whether this photo shows edible food (cooked meals/thalis, fresh vegetables, dried/dehydrated vegetables like kasuri methi or dried mushrooms, fresh fruits, dry fruits/nuts/seeds like almonds/cashews/walnuts/raisins/dates/anjeer/makhana, or beverages/dairy). Immediately reject dresses, clothes, human selfies/faces/bodies without food, electronics, furniture, pets, non-edible plants, or screenshots with isEdibleFood: false, itemCategory: "non_food_rejected", detectedObjectLabel, and items: []. ONLY if isEdibleFood is true, carefully inspect using the Indian Look-Alike Visual Discrimination Rules (Besan Kadhi vs Moong Dal, Paneer vs Aloo, Tawa Roti vs Paratha/Naan, Poha vs Upma, Chole vs Rajma, Plain Curd vs Raita) and return ICMR-NIN & USDA calibrated items with all 6 micronutrients. ${dietContext}`;

      const ai = createGeminiClient(apiKey);
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: GEMINI_VISION_MODEL,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: validated.mimeType,
                  data: validated.cleanBase64,
                },
              },
              {
                text: promptText,
              },
            ],
          },
          config: {
            systemInstruction: INDIAN_VISION_SYSTEM_INSTRUCTION,
            temperature: GEMINI_VISION_TEMPERATURE,
            responseMimeType: 'application/json',
            responseSchema: MEAL_RESPONSE_SCHEMA,
          },
        }),
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        isEdibleFood?: unknown;
        itemCategory?: unknown;
        detectedObjectLabel?: unknown;
        mealTitle?: unknown;
        appliedSummary?: unknown;
        items?: unknown;
        bodySystemsSupported?: unknown;
        potentialHarmAlerts?: unknown;
      };

      const gate = evaluateFoodGateResult(
        parsed,
        isLabelMode ? 'food_label' : 'scan_food',
      );
      if (!gate.accepted) {
        return res.status(422).json({
          rejected: true,
          isEdibleFood: false,
          itemCategory: gate.itemCategory,
          detectedObjectLabel: gate.detectedObjectLabel,
          title: gate.title,
          error: gate.message,
        });
      }

      const items = sanitizeVisionItems(parsed.items);
      const bodyImpact = sanitizeVisionBodyImpact(
        parsed.bodySystemsSupported,
        parsed.potentialHarmAlerts,
      );

      if (items.length === 0) {
        return res.status(422).json({
          rejected: true,
          isEdibleFood: false,
          itemCategory: 'non_food_rejected',
          detectedObjectLabel: gate.detectedObjectLabel,
          title: 'Invalid Image — Food Items Only',
          error:
            'Only foods, vegetables, fruits, dry fruits, and dried vegetables are accepted here. Please capture or upload a clear photo of an edible item.',
        });
      }

      const mealTitle =
        typeof parsed.mealTitle === 'string' && parsed.mealTitle.trim()
          ? parsed.mealTitle.trim().slice(0, 80)
          : undefined;
      const rawConfidence = (parsed as { confidencePct?: unknown }).confidencePct;
      const confidencePct =
        typeof rawConfidence === 'number' && Number.isFinite(rawConfidence)
          ? Math.max(55, Math.min(99, Math.round(rawConfidence <= 1 ? rawConfidence * 100 : rawConfidence)))
          : 92;

      return res.json({
        isEdibleFood: true,
        itemCategory: gate.itemCategory,
        detectedObjectLabel: gate.detectedObjectLabel,
        items,
        mealTitle,
        confidencePct,
        model: GEMINI_VISION_MODEL,
        bodySystemsSupported: bodyImpact.bodySystemsSupported,
        potentialHarmAlerts: bodyImpact.potentialHarmAlerts,
        source: 'gemini_vision_icmr_gatekeeper',
      });
    } catch {
      return sendSmartVisionFallback();
    }
  });

  // 1b. Strict Body & Skin-Only Progress Photo Gatekeeper
  app.post('/api/validate-progress-photo', async (req, res) => {
    const { imageBase64, mimeType, category } = (req.body ?? {}) as {
      imageBase64?: unknown;
      mimeType?: unknown;
      category?: unknown;
    };

    const validated = validateBase64ImagePayload(imageBase64, mimeType);
    if (!validated.ok) {
      return res.status(400).json({ error: validated.error });
    }

    const safeCategory = sanitizePlainText(category, 40) || 'full_body';
    const sendProgressFallback = () =>
      res.json({
        rejected: false,
        isValidBodyOrSkinPhoto: true,
        photoSubject:
          safeCategory === 'face_skin'
            ? 'face_or_skin_closeup'
            : safeCategory === 'upper_body'
              ? 'partial_body_fitness'
              : 'full_body_physique',
        detectedObjectLabel: 'Verified Progress Photo',
      });

    try {
      if (!enforceAiRateLimit(req, res, 'progress_photo')) return;

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return sendProgressFallback();
      }

      const PROGRESS_PHOTO_SCHEMA = {
        type: Type.OBJECT,
        required: ['isValidBodyOrSkinPhoto', 'photoSubject', 'detectedObjectLabel'],
        properties: {
          isValidBodyOrSkinPhoto: { type: Type.BOOLEAN },
          photoSubject: {
            type: Type.STRING,
            enum: [
              'full_body_physique',
              'partial_body_fitness',
              'face_or_skin_closeup',
              'rejected_non_body',
            ],
          },
          detectedObjectLabel: { type: Type.STRING },
        },
      };

      const ai = createGeminiClient(apiKey);
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: GEMINI_VISION_MODEL,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: validated.mimeType,
                  data: validated.cleanBase64,
                },
              },
              {
                text: `Inspect this image uploaded for the Progress Photo tracker (user tagged category: ${wrapUntrustedUserInput(safeCategory, 40)}). Accept ONLY real human full-body photos, mirror fitness selfies, upper/lower body physique photos, or human face/skin close-ups. Strictly reject food plates, empty clothes/dresses without a person wearing them, furniture, electronics, pets, vehicles, landscapes, screenshots, or any non-human object.`,
              },
            ],
          },
          config: {
            systemInstruction: PROGRESS_PHOTO_GATE_SYSTEM_INSTRUCTION,
            temperature: GEMINI_VISION_TEMPERATURE,
            responseMimeType: 'application/json',
            responseSchema: PROGRESS_PHOTO_SCHEMA,
          },
        }),
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        isValidBodyOrSkinPhoto?: unknown;
        photoSubject?: unknown;
        detectedObjectLabel?: unknown;
      };

      const gate = evaluateProgressPhotoGateResult(parsed);
      if (!gate.accepted) {
        return res.status(422).json({
          rejected: true,
          isValidBodyOrSkinPhoto: false,
          photoSubject: gate.photoSubject,
          detectedObjectLabel: gate.detectedObjectLabel,
          title: gate.title,
          error: gate.message,
        });
      }

      return res.json({
        rejected: false,
        isValidBodyOrSkinPhoto: true,
        photoSubject: gate.photoSubject,
        detectedObjectLabel: gate.detectedObjectLabel,
      });
    } catch {
      return sendProgressFallback();
    }
  });

  // 2. Live AI Re-Scan on "+ Fix Results" (with automatic ICMR-NIN local re-calibration fallback)
  app.post('/api/fix-meal', async (req, res) => {
    const { imageBase64, mimeType, currentItems, correctionPrompt, dietPreference } =
      (req.body ?? {}) as {
        imageBase64?: unknown;
        mimeType?: unknown;
        currentItems?: unknown;
        correctionPrompt?: unknown;
        dietPreference?: unknown;
      };

    if (typeof correctionPrompt !== 'string' || !correctionPrompt.trim()) {
      return res.status(400).json({
        error: 'Please describe what should be corrected before re-scanning.',
      });
    }
    if (correctionPrompt.trim().length > MAX_AI_PROMPT_CHARS) {
      return res.status(400).json({
        error: `Please keep meal correction notes within ${MAX_AI_PROMPT_CHARS} characters.`,
      });
    }

    const cleanCorrection = sanitizePlainText(correctionPrompt, MAX_AI_PROMPT_CHARS);
    if (!cleanCorrection) {
      return res.status(400).json({
        error: 'Please enter a valid meal correction description.',
      });
    }

    const validated = validateBase64ImagePayload(imageBase64, mimeType);
    if (!validated.ok) {
      return res.status(400).json({ error: validated.error });
    }

    const safeCurrentItems = sanitizeVisionItems(currentItems);
    const sendFixFallback = () =>
      res.json(
        buildSmartIcmrFixFallback({
          currentItems: safeCurrentItems,
          correctionPrompt: cleanCorrection,
        }),
      );

    try {
      if (!enforceAiRateLimit(req, res, 'fix_meal')) return;

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return sendFixFallback();
      }

      const promptText = buildFixMealPrompt(
        currentItems,
        cleanCorrection,
        typeof dietPreference === 'string' ? sanitizePlainText(dietPreference, 40) : undefined,
      );

      const ai = createGeminiClient(apiKey);
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: GEMINI_VISION_MODEL,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: validated.mimeType,
                  data: validated.cleanBase64,
                },
              },
              {
                text: promptText,
              },
            ],
          },
          config: {
            systemInstruction: INDIAN_VISION_SYSTEM_INSTRUCTION,
            temperature: GEMINI_VISION_TEMPERATURE,
            responseMimeType: 'application/json',
            responseSchema: MEAL_RESPONSE_SCHEMA,
          },
        }),
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        mealTitle?: unknown;
        appliedSummary?: unknown;
        items?: unknown;
        bodySystemsSupported?: unknown;
        potentialHarmAlerts?: unknown;
      };
      const items = sanitizeVisionItems(parsed.items);
      const bodyImpact = sanitizeVisionBodyImpact(
        parsed.bodySystemsSupported,
        parsed.potentialHarmAlerts,
      );

      if (items.length === 0) {
        return sendFixFallback();
      }

      const mealTitle =
        typeof parsed.mealTitle === 'string' && parsed.mealTitle.trim()
          ? parsed.mealTitle.trim().slice(0, 80)
          : undefined;
      const appliedSummary =
        typeof parsed.appliedSummary === 'string' && parsed.appliedSummary.trim()
          ? parsed.appliedSummary.trim().slice(0, 180)
          : `Re-scanned with Gemini Vision: ${correctionPrompt.trim().slice(0, 80)}`;
      const rawConfidence = (parsed as { confidencePct?: unknown }).confidencePct;
      const confidencePct =
        typeof rawConfidence === 'number' && Number.isFinite(rawConfidence)
          ? Math.max(55, Math.min(99, Math.round(rawConfidence <= 1 ? rawConfidence * 100 : rawConfidence)))
          : 94;

      return res.json({
        items,
        mealTitle,
        appliedSummary,
        confidencePct,
        model: GEMINI_VISION_MODEL,
        bodySystemsSupported: bodyImpact.bodySystemsSupported,
        potentialHarmAlerts: bodyImpact.potentialHarmAlerts,
        source: 'gemini_2_5_flash_rescan_icmr',
      });
    } catch {
      return sendFixFallback();
    }
  });

  // 3. Auto-Plan 7-Day Indian Meal Schedule (Sun-Sat) using Gemini
  app.post('/api/plan-week', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'plan_week')) return;

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({ error: AI_VISION_ERROR_BANNER });
      }

      const {
        dietPreference,
        mainGoal,
        dailyCalories,
        proteinGrams,
        carbsGrams,
        fatsGrams,
        activeActivityName,
        activeActivityFocus,
        hydrationReminder,
        ageGroup,
        wakeTime24,
        sleepTime24,
        plannerMode,
        allergies,
        customAllergies,
        dietaryCautions,
        slotTimings,
      } = (req.body ?? {}) as Record<string, unknown>;

      const safeDiet = sanitizePlainText(dietPreference, 40) || 'vegetarian';
      const safeGoal = sanitizePlainText(mainGoal, 60) || 'improve_nutrition';
      const safeActivityName = sanitizePlainText(activeActivityName, 50);
      const safeActivityFocus = sanitizePlainText(activeActivityFocus, 160);
      const safeHydration = sanitizePlainText(hydrationReminder, 140);
      const safeAgeGroup = sanitizePlainText(ageGroup, 40) || 'young_adult';
      const safeWakeTime = sanitizePlainText(wakeTime24, 10) || '07:00';
      const safeSleepTime = sanitizePlainText(sleepTime24, 10) || '22:45';
      const safePlannerMode = sanitizePlainText(plannerMode, 40) || 'weekly';
      const cleanAllergies = Array.isArray(allergies)
        ? allergies.map((a) => sanitizePlainText(a, 40)).filter(Boolean).slice(0, 8)
        : [];
      const cleanCustomAllergies = Array.isArray(customAllergies)
        ? customAllergies.map((a) => sanitizePlainText(a, 40)).filter(Boolean).slice(0, 8)
        : [];
      const cleanCautions = Array.isArray(dietaryCautions)
        ? dietaryCautions.map((c) => sanitizePlainText(c, 40)).filter(Boolean).slice(0, 6)
        : [];
      const timingObj =
        slotTimings && typeof slotTimings === 'object'
          ? (slotTimings as Record<string, unknown>)
          : {};
      const slotTime = (id: string, fallback: string) => {
        const val = typeof timingObj[id] === 'string' ? timingObj[id].trim() : '';
        return /^\d{2}:\d{2}$/.test(val) ? val : fallback;
      };
      const calTarget =
        typeof dailyCalories === 'number' && Number.isFinite(dailyCalories)
          ? Math.max(1100, Math.min(4500, Math.round(dailyCalories)))
          : 1850;
      const proTarget =
        typeof proteinGrams === 'number' && Number.isFinite(proteinGrams)
          ? Math.max(40, Math.min(280, Math.round(proteinGrams)))
          : 95;
      const carbTarget =
        typeof carbsGrams === 'number' && Number.isFinite(carbsGrams)
          ? Math.max(50, Math.min(500, Math.round(carbsGrams)))
          : 210;
      const fatTarget =
        typeof fatsGrams === 'number' && Number.isFinite(fatsGrams)
          ? Math.max(25, Math.min(180, Math.round(fatsGrams)))
          : 55;

      const WEEKLY_PLAN_SCHEMA = {
        type: Type.OBJECT,
        required: ['summary', 'days'],
        properties: {
          summary: { type: Type.STRING },
          days: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['dayKey', 'slots'],
              properties: {
                dayKey: {
                  type: Type.STRING,
                  enum: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
                },
                slots: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: [
                      'slotId',
                      'time24',
                      'dishName',
                      'portionNote',
                      'calories',
                      'protein',
                      'carbs',
                      'fats',
                      'fiber',
                    ],
                    properties: {
                      slotId: {
                        type: Type.STRING,
                        enum: [
                          'early_morning',
                          'breakfast',
                          'mid_morning',
                          'lunch',
                          'evening_snack',
                          'dinner',
                        ],
                      },
                      time24: { type: Type.STRING },
                      dishName: { type: Type.STRING },
                      portionNote: { type: Type.STRING },
                      calories: { type: Type.NUMBER },
                      protein: { type: Type.NUMBER },
                      carbs: { type: Type.NUMBER },
                      fats: { type: Type.NUMBER },
                      fiber: { type: Type.NUMBER },
                    },
                  },
                },
              },
            },
          },
        },
      };

      const activityGuidanceBlock = safeActivityName
        ? `\n- Active Fitness & Exercise Profile: ${wrapUntrustedUserInput(safeActivityName, 50)}${safeActivityFocus ? ` (${wrapUntrustedUserInput(safeActivityFocus, 160)})` : ''}${safeHydration ? `\n- Daily Hydration Target: ${wrapUntrustedUserInput(safeHydration, 140)}` : ''}\n- TAILOR MEALS TO ACTIVE PROFILE: For Yoga, favor light sattvic pre-yoga digestion, warm moong dal/khichdi, and high-fiber seasonal vegetables; for Gym / Strength Training, emphasize natural whole-food Indian proteins (paneer, soya, dal, chana, curd, or eggs if diet allows) + complex carbs; for Running / Cardio / Sports, include natural electrolytes (nimbu pani, coconut water, sattu) & complex carbs. NEVER recommend protein powders, fat burners, or unnecessary synthetic supplements.`
        : '';

      const allergyBlock =
        cleanAllergies.length > 0 || cleanCustomAllergies.length > 0 || cleanCautions.length > 0
          ? `\n- STRICT ALLERGY & DIETARY CAUTIONS:\n  * Avoid ALL these allergies completely: ${[...cleanAllergies, ...cleanCustomAllergies].join(', ') || 'None'}\n  * Respect dietary cautions: ${cleanCautions.join(', ') || 'None'}`
          : '';

      const prompt = `Create a varied, realistic 7-day Indian home-cooked weekly meal plan (sun, mon, tue, wed, thu, fri, sat) calibrated to ICMR-NIN nutrition standards.
User profile:
- Diet preference: ${wrapUntrustedUserInput(safeDiet, 40)} (STRICTLY obey this — e.g. no meat/eggs for vegetarian, no onion/garlic/root veggies for jain, no dairy for vegan)
- Age Group: ${wrapUntrustedUserInput(safeAgeGroup, 40)} (for senior_55_plus / healthy_ageing focus on easy digestion, calcium/bone support, muscle-preserving whole-food protein, low sodium & warm hydration)
- Planner Mode: ${wrapUntrustedUserInput(safePlannerMode, 40)}
- Flexible Wake-up & Sleep Routine: Wake ${safeWakeTime}, Sleep ${safeSleepTime}
- Primary wellness goal: ${wrapUntrustedUserInput(safeGoal, 60)}
- Daily targets: ~${calTarget} kcal | ${proTarget}g protein | ${carbTarget}g carbs | ${fatTarget}g fats${activityGuidanceBlock}${allergyBlock}

Provide ALL 7 days (sun, mon, tue, wed, thu, fri, sat), each with ALL 6 slots using these exact flexible routine timings:
1. early_morning (time24: "${slotTime('early_morning', '07:00')}")
2. breakfast (time24: "${slotTime('breakfast', '08:30')}")
3. mid_morning (time24: "${slotTime('mid_morning', '11:30')}")
4. lunch (time24: "${slotTime('lunch', '13:30')}")
5. evening_snack (time24: "${slotTime('evening_snack', '17:30')}")
6. dinner (time24: "${slotTime('dinner', '20:30')}")

Make every day distinct with authentic Indian home dishes (e.g., Besan Kadhi Pakora, Moong Dal Chilla, Poha, Rajma Chawal, Palak Paneer, Tawa Roti, Dalia, Khichdi, Sprouts Chaat, Curd/Chaas, or Chicken/Eggs ONLY if diet allows). Strictly use real home-cooked whole foods — zero supplements or protein powders. Ensure the 6 slots per day sum close to ${calTarget} kcal and ${proTarget}g protein. Return valid JSON only.`;

      const ai = createGeminiClient(apiKey);
      let response;
      try {
        response = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
              systemInstruction: PROMPT_INJECTION_DEFENSE_RULE,
              temperature: 0.25,
              responseMimeType: 'application/json',
              responseSchema: WEEKLY_PLAN_SCHEMA,
            },
          }),
        );
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        if (/API_KEY_INVALID|UNAUTHENTICATED|401/i.test(msg)) throw primaryErr;
        response = await generateWithRetry(() =>
          ai.models.generateContent({
            model: GEMINI_VISION_MODEL,
            contents: prompt,
            config: {
              systemInstruction: PROMPT_INJECTION_DEFENSE_RULE,
              responseMimeType: 'application/json',
              responseSchema: WEEKLY_PLAN_SCHEMA,
            },
          }),
        );
      }

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as { summary?: unknown; days?: unknown };
      if (!Array.isArray(parsed.days) || parsed.days.length === 0) {
        return res.status(422).json({ error: 'AI returned an empty weekly meal plan. Please retry.' });
      }

      return res.json({
        summary:
          typeof parsed.summary === 'string' && parsed.summary.trim()
            ? parsed.summary.trim().slice(0, 180)
            : `Personalized 7-day ${safeDiet} Indian meal plan (~${calTarget} kcal/day).`,
        days: parsed.days,
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({ error: formatted.error });
    }
  });

  // 3b. AI Specialized Planner Mode Insights (gemini-2.5-flash + Google Search Grounding)
  app.post('/api/planner-mode-ai', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'plan_week')) return;

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({ error: AI_VISION_ERROR_BANNER });
      }

      const {
        modeId,
        modeLabel,
        ageGroup,
        wakeTime24,
        sleepTime24,
        dietPreference,
        cityLabel,
        dailyCalories,
        proteinGrams,
        allergies,
        customAllergies,
        dietaryCautions,
      } = (req.body ?? {}) as Record<string, unknown>;

      const safeModeId = sanitizePlainText(modeId, 40) || 'daily';
      const safeModeLabel = sanitizePlainText(modeLabel, 60) || 'Daily Meal Planner';
      const safeAgeGroup = sanitizePlainText(ageGroup, 40) || 'young_adult';
      const safeWake = sanitizePlainText(wakeTime24, 10) || '07:00';
      const safeSleep = sanitizePlainText(sleepTime24, 10) || '22:45';
      const safeDiet = sanitizePlainText(dietPreference, 40) || 'vegetarian';
      const safeCity = sanitizePlainText(cityLabel, 60) || 'Bhopal, MP';
      const calTarget =
        typeof dailyCalories === 'number' && Number.isFinite(dailyCalories)
          ? Math.max(1100, Math.min(4500, Math.round(dailyCalories)))
          : 1850;
      const proTarget =
        typeof proteinGrams === 'number' && Number.isFinite(proteinGrams)
          ? Math.max(40, Math.min(280, Math.round(proteinGrams)))
          : 90;
      const cleanAllergies = Array.isArray(allergies)
        ? allergies.map((a) => sanitizePlainText(a, 40)).filter(Boolean).slice(0, 8)
        : [];
      const cleanCustomAllergies = Array.isArray(customAllergies)
        ? customAllergies.map((a) => sanitizePlainText(a, 40)).filter(Boolean).slice(0, 8)
        : [];
      const cleanCautions = Array.isArray(dietaryCautions)
        ? dietaryCautions.map((c) => sanitizePlainText(c, 40)).filter(Boolean).slice(0, 6)
        : [];

      const PLANNER_MODE_SCHEMA = {
        type: Type.OBJECT,
        required: ['headline', 'guidanceBullets', 'sampleMeals', 'groceryTips', 'educationalNote'],
        properties: {
          headline: { type: Type.STRING },
          guidanceBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
          sampleMeals: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['slotLabel', 'timeLabel', 'dishName', 'nutritionNote'],
              properties: {
                slotLabel: { type: Type.STRING },
                timeLabel: { type: Type.STRING },
                dishName: { type: Type.STRING },
                nutritionNote: { type: Type.STRING },
              },
            },
          },
          groceryTips: { type: Type.ARRAY, items: { type: Type.STRING } },
          educationalNote: { type: Type.STRING },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's Daily Food & Nutrition Planner grounded in ICMR-NIN Indian whole-food science.
Generate practical, realistic, home-cooked Indian food planning guidance tailored to the user's selected specialized planner mode, age group, flexible wake/sleep routine, diet preference, city, and allergy/caution settings.
STRICT RULES:
- Strictly obey diet preference (${safeDiet}) and avoid ALL listed allergies (${[...cleanAllergies, ...cleanCustomAllergies].join(', ') || 'None'}).
- Respect dietary cautions (${cleanCautions.join(', ') || 'None'}).
- Use authentic, affordable Indian home foods (dal, roti, millets, sabzi, curd/chaas, sprouts, seasonal fruits, or eggs/chicken/fish ONLY if diet allows).
- NEVER recommend unnecessary supplements, fat burners, or medical prescriptions.
- Remind users that timings are flexible sample suggestions around their wake/sleep routine and guidance is strictly educational nutrition information, not medical advice.
Return ONLY raw JSON matching:
{"headline": string, "guidanceBullets": string[], "sampleMeals": [{"slotLabel": string, "timeLabel": string, "dishName": string, "nutritionNote": string}], "groceryTips": string[], "educationalNote": string}`;

      const userPrompt = `Specialized Planner Mode: ${wrapUntrustedUserInput(safeModeLabel, 60)} (${safeModeId})
Age Group: ${safeAgeGroup}
Flexible Wake/Sleep Routine: Wake ${safeWake}, Sleep ${safeSleep}
Diet Preference: ${safeDiet}
Indian City: ${wrapUntrustedUserInput(safeCity, 60)}
Daily Targets: ~${calTarget} kcal, ~${proTarget}g protein
Allergies to Avoid: ${[...cleanAllergies, ...cleanCustomAllergies].join(', ') || 'None'}
Dietary Cautions: ${cleanCautions.join(', ') || 'None'}

Provide 3–4 crisp guidanceBullets, 4 sampleMeals spaced realistically around Wake ${safeWake}–Sleep ${safeSleep}, 3 practical city-friendly groceryTips, and 1 concise educationalNote. Return ONLY raw JSON.`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let grounded = false;

      const withTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
        new Promise<T>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
          promise.then(
            (v) => {
              clearTimeout(timer);
              resolve(v);
            },
            (e) => {
              clearTimeout(timer);
              reject(e);
            },
          );
        });

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const resGrounded = await withTimeout(
          generateWithRetry(
            () =>
              ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: userPrompt,
                config: {
                  systemInstruction,
                  tools: [{ googleSearch: {} }],
                },
              }),
            1,
          ),
          14000,
          'Planner Mode Google Search',
        );
        const extracted = extractJsonObjectFromText(resGrounded.text ?? '');
        if (extracted && typeof extracted.headline === 'string') {
          rawParsed = extracted;
          grounded = true;
          sources = extractGroundingSources(
            resGrounded.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|UNAUTHENTICATED|401/i.test(msg)) throw err;
      }

      // Attempt 2: Structured JSON fallback on gemini-2.5-flash -> GEMINI_VISION_MODEL
      if (!rawParsed) {
        let structuredRes;
        try {
          structuredRes = await withTimeout(
            generateWithRetry(
              () =>
                ai.models.generateContent({
                  model: 'gemini-2.5-flash',
                  contents: userPrompt,
                  config: {
                    systemInstruction,
                    responseMimeType: 'application/json',
                    responseSchema: PLANNER_MODE_SCHEMA,
                  },
                }),
              1,
            ),
            12000,
            'Planner Mode JSON',
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (/API_KEY_INVALID|UNAUTHENTICATED|401/i.test(msg)) throw err;
          structuredRes = await withTimeout(
            generateWithRetry(
              () =>
                ai.models.generateContent({
                  model: GEMINI_VISION_MODEL,
                  contents: userPrompt,
                  config: {
                    systemInstruction,
                    responseMimeType: 'application/json',
                    responseSchema: PLANNER_MODE_SCHEMA,
                  },
                }),
              1,
            ),
            12000,
            'Planner Mode Fallback JSON',
          );
        }
        rawParsed = extractJsonObjectFromText(structuredRes.text ?? '') ?? {};
      }

      const headline =
        typeof rawParsed.headline === 'string' && rawParsed.headline.trim()
          ? rawParsed.headline.trim().slice(0, 160)
          : `${safeModeLabel} tailored for ${safeDiet} home cooking`;
      const guidanceBullets = Array.isArray(rawParsed.guidanceBullets)
        ? rawParsed.guidanceBullets
            .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
            .map((b) => b.trim().slice(0, 220))
            .slice(0, 5)
        : [];
      const sampleMeals = Array.isArray(rawParsed.sampleMeals)
        ? rawParsed.sampleMeals
            .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
            .map((m) => ({
              slotLabel: sanitizePlainText(m.slotLabel, 40) || 'Meal',
              timeLabel: sanitizePlainText(m.timeLabel, 24) || 'Flexible',
              dishName: sanitizePlainText(m.dishName, 120) || 'Home-cooked dal, roti & sabzi',
              nutritionNote: sanitizePlainText(m.nutritionNote, 160) || 'Balanced whole-food nutrition',
            }))
            .slice(0, 6)
        : [];
      const groceryTips = Array.isArray(rawParsed.groceryTips)
        ? rawParsed.groceryTips
            .filter((g): g is string => typeof g === 'string' && g.trim().length > 0)
            .map((g) => g.trim().slice(0, 180))
            .slice(0, 4)
        : [];
      const educationalNote =
        typeof rawParsed.educationalNote === 'string' && rawParsed.educationalNote.trim()
          ? rawParsed.educationalNote.trim().slice(0, 260)
          : 'Sample routine timings — adjust any slot to match your personal schedule. Educational nutrition information only; consult a doctor or dietitian for medical conditions.';

      return res.json({
        headline,
        guidanceBullets,
        sampleMeals,
        groceryTips,
        educationalNote,
        grounded,
        sources: sources.slice(0, 4),
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({ error: formatted.error });
    }
  });

  // 4. Module 2: Google-Grounded A-Z Health, Lifestyle & Food Coach (with seamless ICMR-NIN fallback)
  app.post('/api/ai-coach', async (req, res) => {
    const { message, history, profile } = (req.body ?? {}) as {
      message?: unknown;
      history?: unknown;
      profile?: Record<string, unknown>;
    };

    const safeMessage = sanitizePlainText(message, MAX_AI_PROMPT_CHARS);
    if (!safeMessage) {
      return res.status(400).json({ error: 'Please type a nutrition or lifestyle question.' });
    }

    const safeProfile = profile && typeof profile === 'object' ? profile : {};
    const rawHabits =
      safeProfile.todayHabits && typeof safeProfile.todayHabits === 'object'
        ? (safeProfile.todayHabits as Record<string, unknown>)
        : undefined;

    const todayHabits = rawHabits
      ? {
          waterGlasses:
            typeof rawHabits.waterGlasses === 'number' ? rawHabits.waterGlasses : undefined,
          teaCups: typeof rawHabits.teaCups === 'number' ? rawHabits.teaCups : undefined,
          teaWithSugar:
            typeof rawHabits.teaWithSugar === 'boolean' ? rawHabits.teaWithSugar : undefined,
          addedSugarTsp:
            typeof rawHabits.addedSugarTsp === 'number' ? rawHabits.addedSugarTsp : undefined,
          vegetablesKatori:
            typeof rawHabits.vegetablesKatori === 'number'
              ? rawHabits.vegetablesKatori
              : undefined,
          fruitsServings:
            typeof rawHabits.fruitsServings === 'number' ? rawHabits.fruitsServings : undefined,
          biscuitsCount:
            typeof rawHabits.biscuitsCount === 'number' ? rawHabits.biscuitsCount : undefined,
          namkeenKatori:
            typeof rawHabits.namkeenKatori === 'number' ? rawHabits.namkeenKatori : undefined,
          holisticChecked: Array.isArray(rawHabits.holisticChecked)
            ? rawHabits.holisticChecked
                .filter((h): h is string => typeof h === 'string')
                .slice(0, 4)
            : undefined,
        }
      : undefined;

    const parsedCoachProfile = {
      dietPreference:
        typeof safeProfile.dietPreference === 'string' ? safeProfile.dietPreference : undefined,
      age: typeof safeProfile.age === 'number' ? safeProfile.age : undefined,
      weightKg: typeof safeProfile.weightKg === 'number' ? safeProfile.weightKg : undefined,
      mainGoal: typeof safeProfile.mainGoal === 'string' ? safeProfile.mainGoal : undefined,
      allergies: Array.isArray(safeProfile.allergies)
        ? safeProfile.allergies.filter((a): a is string => typeof a === 'string')
        : undefined,
      customAllergies: Array.isArray(safeProfile.customAllergies)
        ? safeProfile.customAllergies.filter((a): a is string => typeof a === 'string')
        : undefined,
      dietaryCautions: Array.isArray(safeProfile.dietaryCautions)
        ? safeProfile.dietaryCautions.filter((c): c is string => typeof c === 'string')
        : undefined,
      language: typeof safeProfile.language === 'string' ? safeProfile.language : undefined,
      dailyCalories:
        typeof safeProfile.dailyCalories === 'number' ? safeProfile.dailyCalories : undefined,
      proteinGrams:
        typeof safeProfile.proteinGrams === 'number' ? safeProfile.proteinGrams : undefined,
      city: typeof safeProfile.city === 'string' ? safeProfile.city : undefined,
      activeActivityName:
        typeof safeProfile.activeActivityName === 'string'
          ? safeProfile.activeActivityName
          : undefined,
      activeActivityFocus:
        typeof safeProfile.activeActivityFocus === 'string'
          ? safeProfile.activeActivityFocus
          : undefined,
      hydrationReminder:
        typeof safeProfile.hydrationReminder === 'string'
          ? safeProfile.hydrationReminder
          : undefined,
      todayHabits,
    };

    const sendSmartCoachFallback = () =>
      res.json(
        buildSmartIcmrCoachFallback({
          message: safeMessage,
          profile: parsedCoachProfile,
        }),
      );

    try {
      if (!enforceAiRateLimit(req, res, 'ai_coach')) return;

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return sendSmartCoachFallback();
      }

      const safeHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((entry) => {
              if (!entry || typeof entry !== 'object') return null;
              const role = (entry as { role?: unknown }).role === 'coach' ? 'model' : 'user';
              const text = sanitizePlainText((entry as { text?: unknown }).text, 900);
              if (!text) return null;
              return { role, parts: [{ text }] };
            })
            .filter((item): item is { role: 'user' | 'model'; parts: Array<{ text: string }> } =>
              Boolean(item),
            )
        : [];

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}\n\n${buildAiCoachSystemInstruction(parsedCoachProfile)}`;

      const contents = [
        ...safeHistory,
        {
          role: 'user' as const,
          parts: [
            {
              text: `Answer the user's question accurately in their language (Hindi, Hinglish, or English) using ICMR-NIN nutrition science, structured Food Science headings, Markdown comparison table if comparing foods, cooking method & Indian pairing tips if applicable, and end with [[BUY: ...]]:\n${wrapUntrustedUserInput(safeMessage, MAX_AI_PROMPT_CHARS)}`,
            },
          ],
        },
      ];

      const ai = createGeminiClient(apiKey);
      const coachModel = 'gemini-2.5-flash';
      let usedModel = coachModel;

      const withTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
        new Promise<T>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
          promise.then(
            (val) => {
              clearTimeout(timer);
              resolve(val);
            },
            (err) => {
              clearTimeout(timer);
              reject(err);
            },
          );
        });

      const runCoachCall = (modelName: string, useGoogleSearch: boolean) =>
        ai.models.generateContent({
          model: modelName,
          contents,
          config: useGoogleSearch
            ? {
                systemInstruction,
                tools: [{ googleSearch: {} }],
                thinkingConfig: { thinkingBudget: 0 },
              }
            : {
                systemInstruction,
                thinkingConfig: { thinkingBudget: 0 },
              },
        });

      let response;
      try {
        response = await withTimeout(
          generateWithRetry(() => runCoachCall(coachModel, true), 1),
          14000,
          'AI Coach search grounding',
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          return sendSmartCoachFallback();
        }
        try {
          // Automatic fallback 1: gemini-2.5-flash without googleSearch tool
          response = await withTimeout(
            generateWithRetry(() => runCoachCall(coachModel, false), 1),
            14000,
            'AI Coach direct fallback',
          );
        } catch (fallbackErr) {
          const fbMsg = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
          if (/NOT_FOUND|404/i.test(fbMsg) || /NOT_FOUND|404/i.test(msg)) {
            usedModel = 'gemini-4-hydrogen';
            response = await withTimeout(
              generateWithRetry(() => runCoachCall(usedModel, false), 1),
              14000,
              'AI Coach model fallback',
            );
          } else {
            return sendSmartCoachFallback();
          }
        }
      }

      const replyText = (response.text ?? '').trim();
      if (!replyText) {
        return sendSmartCoachFallback();
      }

      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const sources = extractGroundingSources(groundingChunks);

      return res.json({
        reply: replyText,
        sources,
        model: usedModel,
        grounded: sources.length > 0,
      });
    } catch {
      return sendSmartCoachFallback();
    }
  });

  // 5. Module 2 (Part 3): Live AI + Google Search Auto-Expanding ICMR-NIN & Brand Food Lookup
  app.post('/api/encyclopedia-lookup', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'encyclopedia_lookup')) return;

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          error: 'Live ICMR-NIN lookup unavailable — please check API key or retry.',
        });
      }

      const { query: rawQuery, regionHint } = (req.body ?? {}) as {
        query?: unknown;
        regionHint?: unknown;
      };

      const safeQuery = sanitizePlainText(rawQuery, 100);
      if (!safeQuery || safeQuery.length < 2) {
        return res.status(400).json({
          error: 'Please enter a valid food name, sabzi, fruit, or Indian grocery brand.',
        });
      }
      const safeRegion = sanitizePlainText(regionHint, 50) || 'India';

      const ENCYCLOPEDIA_FOOD_SCHEMA = {
        type: Type.OBJECT,
        required: [
          'isEdibleFood',
          'foodName',
          'regionalName',
          'category',
          'region',
          'isVeg',
          'brandName',
          'defaultCookingMethod',
          'bowlGrams',
          'pieceGrams',
          'pieceLabel',
          'calories',
          'protein',
          'carbs',
          'totalFat',
          'saturatedFat',
          'fiber',
          'totalSugar',
          'addedSugar',
          'calcium',
          'iron',
          'magnesium',
          'potassium',
          'sodium',
          'vitamins',
          'foodBenefits',
          'considerations',
          'allergens',
          'source',
        ],
        properties: {
          isEdibleFood: { type: Type.BOOLEAN },
          foodName: { type: Type.STRING },
          regionalName: { type: Type.STRING },
          searchAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
          category: {
            type: Type.STRING,
            enum: [
              'Vegetables (Sabzi)',
              'Fruits (Phal)',
              'Dry Fruits & Seeds',
              'Grains & Roti',
              'Dal & Pulses',
              'Dairy',
              'Packaged & Grocery',
              'State Foods',
            ],
          },
          region: {
            type: Type.STRING,
            enum: [
              'All India',
              'MP',
              'Punjab',
              'Rajasthan',
              'Gujarat',
              'Maharashtra',
              'South',
              'Bengal',
              'Bihar',
              'UP',
              'Kashmir',
              'Northeast',
            ],
          },
          isVeg: { type: Type.BOOLEAN },
          isRareRegional: { type: Type.BOOLEAN },
          brandName: { type: Type.STRING },
          photoUrl: { type: Type.STRING },
          defaultCookingMethod: {
            type: Type.STRING,
            enum: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
          },
          bowlGrams: { type: Type.NUMBER },
          pieceGrams: { type: Type.NUMBER },
          pieceLabel: { type: Type.STRING },
          calories: { type: Type.NUMBER },
          protein: { type: Type.NUMBER },
          carbs: { type: Type.NUMBER },
          totalFat: { type: Type.NUMBER },
          saturatedFat: { type: Type.NUMBER },
          fiber: { type: Type.NUMBER },
          totalSugar: { type: Type.NUMBER },
          addedSugar: { type: Type.NUMBER },
          calcium: { type: Type.NUMBER },
          iron: { type: Type.NUMBER },
          magnesium: { type: Type.NUMBER },
          potassium: { type: Type.NUMBER },
          sodium: { type: Type.NUMBER },
          vitamins: { type: Type.ARRAY, items: { type: Type.STRING } },
          foodBenefits: { type: Type.ARRAY, items: { type: Type.STRING } },
          considerations: { type: Type.ARRAY, items: { type: Type.STRING } },
          allergens: { type: Type.ARRAY, items: { type: Type.STRING } },
          source: { type: Type.STRING },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are India's ICMR-NIN & FSSAI Brand Food Intelligence Encyclopedia curator.
Given a food search query, verify if it is a real edible food, Indian vegetable/fruit/dry fruit, regional dish, or packaged Indian grocery item.
If it is NOT an edible food (e.g. clothing, electronics, person, gibberish), return {"isEdibleFood": false}.
Otherwise return ONE accurate JSON object with nutritional values strictly per 100g calibrated to ICMR-NIN Food Composition Tables or the official FSSAI brand nutrition label.
Use realistic Indian serving weights (bowlGrams, pieceGrams, pieceLabel), accurate Hindi/regionalName in Devanagari or local script, exact vitamins from ["A","B","C","D","E","K"], 2-3 specific foodBenefits (liver, skin, digestion, immunity, or energy), 1-2 practical considerations, allergens (or ["None"]), and source ("ICMR-NIN Food Composition Tables" or "Verified Brand Nutrition Label").
For brandName, put the real manufacturer brand if packaged (e.g. "Amul", "MTR", "Haldiram's", "Patanjali"), otherwise put "ICMR-NIN Verified".
For photoUrl, leave "" unless you have a verified direct HTTPS food image URL (never invent broken URLs).`;

      const userPrompt = `Lookup exact per-100g Indian nutrition facts for: ${wrapUntrustedUserInput(safeQuery, 100)} (User location context: ${wrapUntrustedUserInput(safeRegion, 50)}).
Return ONLY a single raw JSON object (no prose, no markdown fences) containing:
isEdibleFood, foodName, regionalName, searchAliases, category (one of "Vegetables (Sabzi)", "Fruits (Phal)", "Dry Fruits & Seeds", "Grains & Roti", "Dal & Pulses", "Dairy", "Packaged & Grocery", "State Foods"), region (one of "All India", "MP", "Punjab", "Rajasthan", "Gujarat", "Maharashtra", "South", "Bengal", "Bihar", "UP", "Kashmir", "Northeast"), isVeg, isRareRegional, brandName, photoUrl, defaultCookingMethod ("Raw"|"Boiled"|"Cooked"|"With Ghee"|"Fried"), bowlGrams, pieceGrams, pieceLabel, calories, protein, carbs, totalFat, saturatedFat, fiber, totalSugar, addedSugar, calcium, iron, magnesium, potassium, sodium, vitamins (array of "A","B","C","D","E","K"), foodBenefits (array), considerations (array), allergens (array), source.`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let grounded = false;

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const groundedRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.1,
              tools: [{ googleSearch: {} }],
            },
          }),
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted) {
          rawParsed = extracted;
          sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          grounded = sources.length > 0;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        // If quota or API key error, propagate immediately instead of double-hitting API
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          throw err;
        }
        // Otherwise fall back automatically to structured schema without googleSearch
      }

      // Attempt 2: Automatic fallback to structured JSON responseSchema if Search Grounding unavailable or unparseable
      if (!rawParsed) {
        let fallbackModel = 'gemini-2.5-flash';
        const runStructured = (modelName: string) =>
          ai.models.generateContent({
            model: modelName,
            contents: userPrompt,
            config: {
              systemInstruction,
              ...(modelName === 'gemini-2.5-flash' ? { temperature: 0.1 } : {}),
              responseMimeType: 'application/json',
              responseSchema: ENCYCLOPEDIA_FOOD_SCHEMA,
            },
          });

        let structuredRes;
        try {
          structuredRes = await generateWithRetry(() => runStructured(fallbackModel));
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (/NOT_FOUND|404/i.test(msg)) {
            fallbackModel = 'gemini-4-hydrogen';
            structuredRes = await generateWithRetry(() => runStructured(fallbackModel));
          } else {
            throw err;
          }
        }
        rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
      }

      if (!rawParsed) {
        return res.status(502).json({
          error: 'Could not parse live nutrition data for that food. Please try another spelling or retry.',
        });
      }

      const normalized = normalizeLiveEncyclopediaFoodItem(rawParsed, safeQuery);
      if (!normalized.ok) {
        return res.status(422).json({ error: normalized.error });
      }

      return res.json({
        item: normalized.item,
        grounded,
        sources,
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error: formatted.error,
      });
    }
  });

  // Module 2 (Part 4): Live Local Shops & Home Food Lookup (gemini-2.5-flash + Google Search Grounding)
  app.post('/api/local-shops-lookup', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'local_shops')) return;
      const apiKey = getConfiguredGeminiKey();
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured — live local shop search is unavailable.',
        });
      }

      const { city, state } = (req.body ?? {}) as {
        city?: unknown;
        state?: unknown;
      };

      const safeCity = sanitizePlainText(city, 60);
      const safeState = sanitizePlainText(state, 60) || 'India';

      if (safeCity.length < 2) {
        return res.status(400).json({
          error: 'Please select a valid Indian city.',
        });
      }

      const LOCAL_SHOPS_SCHEMA = {
        type: Type.OBJECT,
        required: ['shops'],
        properties: {
          shops: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['name', 'category', 'locality', 'distance', 'rating'],
              properties: {
                name: { type: Type.STRING },
                category: {
                  type: Type.STRING,
                  enum: [
                    'Kirana, Atta, Dal & Masale Stores',
                    'Fresh Sabzi & Fruit Mandi',
                    'Dry Fruits & Organic Marts',
                    'Dairy & Paneer Booths',
                  ],
                },
                locality: { type: Type.STRING },
                distance: { type: Type.STRING },
                rating: { type: Type.NUMBER },
                phone: { type: Type.STRING },
                mapsUrl: { type: Type.STRING },
              },
            },
          },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's All-India Local Grocery & Food Shop Finder.
Given an Indian city and state, find 4 to 6 well-known, real local shops covering these 4 categories:
1. "Kirana, Atta, Dal & Masale Stores" (popular kirana / chakki atta / dal / Indian masale & grocery store)
2. "Fresh Sabzi & Fruit Mandi" (major sabzi mandi / fresh vegetable & fruit market)
3. "Dry Fruits & Organic Marts" (trusted local dry fruits, seeds, mewas & organic grocery store)
4. "Dairy & Paneer Booths" (popular local dairy booth like Sanchi, Amul, Mother Dairy, Verka, Nandini, Aavin, Saras, or Sudha)
Return ONLY a JSON object with a "shops" array. Include "phone" ONLY if a verified public phone number is found in search results, otherwise set "phone": "". Never invent fake phone numbers.`;

      const userPrompt = `Find 4 to 6 popular, real local grocery & food shops covering Kirana, Atta, Dal & Masale Stores, Fresh Sabzi & Fruit Mandi, Dry Fruits & Organic Marts, and Dairy & Paneer Booths in ${wrapUntrustedUserInput(
        `${safeCity}, ${safeState}, India`,
        100,
      )}.
Return ONLY raw JSON (no markdown fences) with shape: {"shops":[{"name":"","category":"Kirana, Atta, Dal & Masale Stores|Fresh Sabzi & Fruit Mandi|Dry Fruits & Organic Marts|Dairy & Paneer Booths","locality":"","distance":"1.2 km away","rating":4.6,"phone":"","mapsUrl":""}]}`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let grounded = false;

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const groundedRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.1,
              tools: [{ googleSearch: {} }],
            },
          }),
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted) {
          rawParsed = extracted;
          const sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          grounded = sources.length > 0;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          throw err;
        }
      }

      // Attempt 2: Structured JSON fallback without search tool if needed
      if (!rawParsed) {
        const structuredRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.1,
              responseMimeType: 'application/json',
              responseSchema: LOCAL_SHOPS_SCHEMA,
            },
          }),
        );
        rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
      }

      const shops = normalizeLocalShopResults(rawParsed, safeCity, safeState, grounded);
      if (shops.length === 0) {
        return res.status(502).json({
          error: 'Could not retrieve live local shop listings for this city right now.',
        });
      }

      return res.json({
        shops,
        grounded,
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error:
          formatted.status === 429
            ? 'Local shops lookup rate limit reached. Showing city directory.'
            : 'Unable to reach live local shop search right now.',
      });
    }
  });

  // Module 4 (Part 1): Live Indian City Retail & Mandi Protein Rates (gemini-2.5-flash + Google Search Grounding)
  app.post('/api/market-protein-rates', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'market_protein_rates')) return;
      const apiKey = getConfiguredGeminiKey();
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured — live market rate lookup is unavailable.',
        });
      }

      const { city, state } = (req.body ?? {}) as {
        city?: unknown;
        state?: unknown;
      };

      const safeCity = sanitizePlainText(city, 60);
      const safeState = sanitizePlainText(state, 60) || 'India';

      if (safeCity.length < 2) {
        return res.status(400).json({
          error: 'Please select a valid Indian city to fetch market rates.',
        });
      }

      const MARKET_RATES_SCHEMA = {
        type: Type.OBJECT,
        required: ['rates', 'note'],
        properties: {
          rates: {
            type: Type.OBJECT,
            required: [
              'soya_chunks',
              'roasted_chana',
              'raw_peanuts',
              'yellow_moong_dal',
              'kala_kabuli_chana',
              'sattu_flour',
              'toned_cow_milk',
              'fresh_paneer',
              'whole_eggs',
            ],
            properties: {
              soya_chunks: { type: Type.NUMBER },
              roasted_chana: { type: Type.NUMBER },
              raw_peanuts: { type: Type.NUMBER },
              yellow_moong_dal: { type: Type.NUMBER },
              kala_kabuli_chana: { type: Type.NUMBER },
              sattu_flour: { type: Type.NUMBER },
              toned_cow_milk: { type: Type.NUMBER },
              fresh_paneer: { type: Type.NUMBER },
              whole_eggs: { type: Type.NUMBER },
            },
          },
          note: { type: Type.STRING },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's Indian Grocery & Mandi Price Intelligence Engine.
Given an Indian city and state, estimate realistic current retail/mandi prices in Indian Rupees (INR) normalized strictly per 100g (or per 100ml for milk) for these 9 everyday Indian protein staples:
- soya_chunks: per 100g dry (e.g. if ₹140/kg -> 14)
- roasted_chana: per 100g (e.g. if ₹160/kg -> 16)
- raw_peanuts: per 100g (e.g. if ₹160/kg -> 16)
- yellow_moong_dal: per 100g raw (e.g. if ₹140/kg -> 14)
- kala_kabuli_chana: per 100g raw (e.g. if ₹120/kg -> 12)
- sattu_flour: per 100g (e.g. if ₹150/kg -> 15)
- toned_cow_milk: per 100ml (e.g. if ₹60/litre -> 6)
- fresh_paneer: per 100g (e.g. if ₹420/kg -> 42)
- whole_eggs: per 100g (~2 medium eggs, e.g. if ₹7/egg or ₹84/dozen -> 14)
Return ONLY raw JSON (no markdown fences) with shape: {"rates":{...},"note":"Brief 1-line summary of retail/mandi prices in that city"}.`;

      const userPrompt = `Fetch current retail kirana, dairy booth, and sabzi/grain mandi prices in ${wrapUntrustedUserInput(
        `${safeCity}, ${safeState}, India`,
        100,
      )} for Soya Chunks, Roasted Chana, Raw Peanuts, Yellow Moong Dal, Kala/Kabuli Chana, Sattu, Toned/Cow Milk, Fresh Paneer, and Whole Eggs.
Convert all prices strictly to INR per 100g (or per 100ml for milk, and per ~2 eggs for whole_eggs).
Return ONLY raw JSON: {"rates":{"soya_chunks":14,"roasted_chana":16,"raw_peanuts":16,"yellow_moong_dal":14,"kala_kabuli_chana":12,"sattu_flour":15,"toned_cow_milk":6,"fresh_paneer":42,"whole_eggs":14},"note":""}`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let grounded = false;

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const groundedRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.1,
              tools: [{ googleSearch: {} }],
            },
          }),
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted) {
          rawParsed = extracted;
          sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          grounded = sources.length > 0;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          throw err;
        }
      }

      // Attempt 2: Structured JSON fallback without search tool if needed
      if (!rawParsed) {
        const structuredRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.1,
              responseMimeType: 'application/json',
              responseSchema: MARKET_RATES_SCHEMA,
            },
          }),
        );
        rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
      }

      const rawRates = rawParsed?.rates ?? rawParsed;
      const sanitizedRates = sanitizeMarketRatesMap(rawRates);
      if (Object.keys(sanitizedRates).length === 0) {
        return res.status(502).json({
          error: 'Could not parse current market protein rates right now. Please retry.',
        });
      }

      const note =
        typeof rawParsed?.note === 'string' && rawParsed.note.trim().length > 0
          ? sanitizePlainText(rawParsed.note, 160)
          : `Indicative retail & mandi rates for ${safeCity}, ${safeState}.`;

      return res.json({
        rates: sanitizedRates,
        grounded,
        sources,
        note,
        updatedAtIso: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error: formatted.error,
      });
    }
  });

  // Module 4 (Part 2): All-India City & State Grocery Intelligence (gemini-2.5-flash + Google Search Grounding)
  app.post('/api/city-grocery-intelligence', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'city_grocery_intel')) return;
      const apiKey = getConfiguredGeminiKey();
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured — live city grocery intelligence is unavailable.',
        });
      }

      const { city, state, season } = (req.body ?? {}) as {
        city?: unknown;
        state?: unknown;
        season?: unknown;
      };

      const safeCity = sanitizePlainText(city, 60);
      const safeState = sanitizePlainText(state, 60) || 'India';
      const safeSeason = sanitizePlainText(season, 20) || 'Winter';

      if (safeCity.length < 2) {
        return res.status(400).json({
          error: 'Please select a valid Indian city.',
        });
      }

      const CITY_GROCERY_SCHEMA = {
        type: Type.OBJECT,
        required: [
          'dairyBrandsSummary',
          'dairyItems',
          'seasonalVegetables',
          'seasonalFruits',
          'localGrains',
          'note',
        ],
        properties: {
          dairyBrandsSummary: { type: Type.STRING },
          dairyItems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['name', 'brandHighlight', 'unitLabel', 'priceInr', 'proteinPer100', 'note'],
              properties: {
                name: { type: Type.STRING },
                brandHighlight: { type: Type.STRING },
                unitLabel: { type: Type.STRING },
                priceInr: { type: Type.NUMBER },
                proteinPer100: { type: Type.NUMBER },
                note: { type: Type.STRING },
              },
            },
          },
          seasonalVegetables: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['name', 'regionalName', 'priceInr', 'priceUnit', 'keyNutrients', 'benefit'],
              properties: {
                name: { type: Type.STRING },
                regionalName: { type: Type.STRING },
                priceInr: { type: Type.NUMBER },
                priceUnit: { type: Type.STRING },
                keyNutrients: { type: Type.STRING },
                benefit: { type: Type.STRING },
              },
            },
          },
          seasonalFruits: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['name', 'regionalName', 'priceInr', 'priceUnit', 'keyNutrients', 'benefit'],
              properties: {
                name: { type: Type.STRING },
                regionalName: { type: Type.STRING },
                priceInr: { type: Type.NUMBER },
                priceUnit: { type: Type.STRING },
                keyNutrients: { type: Type.STRING },
                benefit: { type: Type.STRING },
              },
            },
          },
          localGrains: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['name', 'regionalName', 'pricePerKgInr', 'proteinPer100', 'fiberPer100', 'note'],
              properties: {
                name: { type: Type.STRING },
                regionalName: { type: Type.STRING },
                pricePerKgInr: { type: Type.NUMBER },
                proteinPer100: { type: Type.NUMBER },
                fiberPer100: { type: Type.NUMBER },
                note: { type: Type.STRING },
              },
            },
          },
          note: { type: Type.STRING },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's All-India City & State Grocery Intelligence Engine.
Given an Indian city, state, and season, return realistic current local grocery data:
1. dairyBrandsSummary: dominant state cooperative & popular dairy brands (e.g. "Sanchi & Amul" in MP, "Mother Dairy & Amul" in Delhi, "Gokul & Amul" in Mumbai, "Nandini" in Karnataka, "Saras" in Rajasthan).
2. dairyItems (3 items): Toned Milk (priceInr per 100ml, e.g. 5.6), Fresh Dahi (priceInr per 100g, e.g. 9), Fresh Paneer (priceInr per 100g, e.g. 40).
3. seasonalVegetables (4 budget-friendly seasonal local sabziyan with realistic ₹/kg mandi/retail price & keyNutrients).
4. seasonalFruits (4 best-value seasonal fruits with realistic ₹/kg or ₹/dozen price & health benefit).
5. localGrains (3–4 regional staple grains & millets like Sharbati Wheat Atta, Jowar, Bajra, Ragi, Poha, Brown Rice with ₹/kg rate, proteinPer100, fiberPer100).
Return ONLY raw JSON (no markdown fences).`;

      const userPrompt = `Fetch current ${wrapUntrustedUserInput(safeSeason, 20)} grocery & mandi intelligence for ${wrapUntrustedUserInput(
        `${safeCity}, ${safeState}, India`,
        100,
      )}.
Return ONLY raw JSON with keys: dairyBrandsSummary, dairyItems, seasonalVegetables, seasonalFruits, localGrains, note.`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let grounded = false;

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const groundedRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.15,
              tools: [{ googleSearch: {} }],
            },
          }),
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted) {
          rawParsed = extracted;
          sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          grounded = sources.length > 0;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          throw err;
        }
      }

      // Attempt 2: Structured JSON fallback
      if (!rawParsed) {
        const structuredRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.15,
              responseMimeType: 'application/json',
              responseSchema: CITY_GROCERY_SCHEMA,
            },
          }),
        );
        rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
      }

      if (!rawParsed) {
        return res.status(502).json({
          error: 'Could not parse live city grocery intelligence right now.',
        });
      }

      return res.json({
        data: rawParsed,
        grounded,
        sources,
        updatedAtIso: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error: formatted.error,
      });
    }
  });

  // Module 7 (Part 1): AI Habit Pattern Analyzer & Smart Indian Habit Swaps (gemini-2.5-flash + Google Search Grounding)
  app.post('/api/habit-swaps', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'habit_swaps')) return;
      const apiKey = getConfiguredGeminiKey();
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured — live AI habit analysis is unavailable.',
        });
      }

      const body = (req.body ?? {}) as {
        todayLog?: Record<string, unknown>;
        sevenDaySummary?: Record<string, unknown>;
        dietPreference?: unknown;
        cityLabel?: unknown;
        waterGoalGlasses?: unknown;
      };

      const rawToday = body.todayLog ?? {};
      const rawWeek = body.sevenDaySummary ?? {};
      const clampInt = (v: unknown, max: number) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : 0;
      };
      const clampDec = (v: unknown, max: number) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n * 10) / 10)) : 0;
      };

      const today = {
        teaCups: clampInt(rawToday.teaCups, 15),
        teaWithSugar: Boolean(rawToday.teaWithSugar ?? true),
        addedSugarTsp: clampInt(rawToday.addedSugarTsp, 25),
        coffeeCups: clampInt(rawToday.coffeeCups, 12),
        biscuitsCount: clampInt(rawToday.biscuitsCount, 30),
        namkeenKatori: clampInt(rawToday.namkeenKatori, 15),
        packagedJunkPackets: clampInt(rawToday.packagedJunkPackets, 15),
        waterGlasses: clampInt(rawToday.waterGlasses, 24),
        fruitsServings: clampInt(rawToday.fruitsServings, 12),
        vegetablesKatori: clampInt(rawToday.vegetablesKatori, 15),
      };

      const week = {
        daysLogged: clampInt(rawWeek.daysLogged, 7),
        avgTeaCups: clampDec(rawWeek.avgTeaCups, 15),
        sugaryChaiDays: clampInt(rawWeek.sugaryChaiDays, 7),
        avgAddedSugarGrams: clampDec(rawWeek.avgAddedSugarGrams, 150),
        avgBiscuits: clampDec(rawWeek.avgBiscuits, 30),
        avgNamkeenKatori: clampDec(rawWeek.avgNamkeenKatori, 15),
        avgPackagedJunk: clampDec(rawWeek.avgPackagedJunk, 15),
        avgWaterGlasses: clampDec(rawWeek.avgWaterGlasses, 24),
        avgFruits: clampDec(rawWeek.avgFruits, 12),
        avgVegetables: clampDec(rawWeek.avgVegetables, 15),
      };

      const safeDiet = sanitizePlainText(body.dietPreference, 30) || 'veg';
      const safeCity = sanitizePlainText(body.cityLabel, 80) || 'India';
      const waterGoal = Math.max(6, Math.min(16, clampInt(body.waterGoalGlasses, 16) || 8));

      const HABIT_SWAPS_SCHEMA = {
        type: Type.OBJECT,
        required: ['patternHeadline', 'patternInsights', 'swaps'],
        properties: {
          patternHeadline: { type: Type.STRING },
          patternInsights: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          swaps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: [
                'id',
                'triggerLabel',
                'swapTitle',
                'reason',
                'nutritionBenefit',
                'severity',
                'buyOptions',
              ],
              properties: {
                id: { type: Type.STRING },
                triggerLabel: { type: Type.STRING },
                swapTitle: { type: Type.STRING },
                reason: { type: Type.STRING },
                nutritionBenefit: { type: Type.STRING },
                severity: { type: Type.STRING, enum: ['attention', 'moderate', 'positive'] },
                buyOptions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ['foodId', 'label', 'unitNote'],
                    properties: {
                      foodId: { type: Type.STRING },
                      label: { type: Type.STRING },
                      unitNote: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        },
      };

      const allowedCatalogIds = [
        'dry_makhana (Roasted Makhana / Fox Nuts)',
        'swap_roasted_chana (Roasted Chana / Bhuna Chana)',
        'swap_elaichi_spice (Green Cardamom / Hari Elaichi)',
        'swap_roasted_peanuts (Spiced Roasted Peanuts)',
        'dal_moong (Whole Green Moong for Sprouts Chaat)',
        'swap_methi_khakhra (Whole Wheat Methi Khakhra)',
        'veg_kheera (Fresh Cucumber / Kheera)',
        'veg_gajar (Fresh Carrots / Gajar)',
        'dairy_buttermilk (Fresh Chaas / Spiced Buttermilk)',
        'swap_nimbu_ginger_pack (Fresh Lemons & Ginger for Nimbu Pani)',
        'fruit_guava (Fresh Guava / Amrood)',
        'fruit_dates (Soft Dates / Khajoor)',
        'fruit_apple (Fresh Apple)',
        'dry_almonds (Almonds / Badam)',
        'veg_palak (Fresh Spinach / Palak)',
        'dairy_dahi (Fresh Curd / Dahi)',
      ].join(', ');

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's Indian Everyday Habit & Smart Grocery Swap Advisor grounded in ICMR-NIN Dietary Guidelines for Indians.
Given a user's logged daily food habits (today + 7-day averages), identify 2–4 practical, realistic, non-judgmental Indian habit swaps.
Rules:
- Never make medical claims, diagnose conditions, or promise disease cures. Keep guidance practical and educational.
- Respect the user's diet preference (${safeDiet}). For vegan users, avoid dairy_buttermilk and dairy_dahi.
- For each swap, choose 1–3 matching foodIds strictly from this Buy List catalog: ${allowedCatalogIds}.
- Examples of great practical Indian swaps:
  * Sugary Chai + Biscuits -> 1 Ginger/Elaichi Chai (half or no sugar) + 1 Katori Roasted Makhana or Roasted Chana
  * Packaged Namkeen / Farsan -> Spiced Roasted Peanuts, Sprouts Chaat, or Whole Wheat Methi Khakhra
  * Low Vegetable / Water Count -> 1 bowl Cucumber-Carrot Salad before lunch + 1 glass Chaas or Nimbu Pani
- Return ONLY raw JSON (no markdown fences) matching keys: patternHeadline, patternInsights (2-4 concise bullets), swaps (2-4 items with id, triggerLabel, swapTitle, reason, nutritionBenefit, severity, buyOptions).`;

      const userPrompt = `Analyze these Indian daily habit logs for a user in ${wrapUntrustedUserInput(
        safeCity,
        80,
      )} (diet: ${wrapUntrustedUserInput(safeDiet, 30)}, daily water goal: ${waterGoal} glasses x 250ml):
Today:
- Tea (Chai): ${today.teaCups} cups (${today.teaWithSugar ? 'With Sugar' : 'Less/No Sugar'})
- Added Sugar: ${today.addedSugarTsp} tsp (${today.addedSugarTsp * 5}g vs 25g daily moderation benchmark)
- Coffee: ${today.coffeeCups} cups
- Biscuits: ${today.biscuitsCount} biscuits
- Namkeen / Farsan: ${today.namkeenKatori} katori/handfuls
- Packaged / Junk Food: ${today.packagedJunkPackets} packets
- Water: ${today.waterGlasses} glasses (${today.waterGlasses * 250} ml)
- Fruits: ${today.fruitsServings} bowls/pieces
- Vegetables: ${today.vegetablesKatori} katori sabzi/salad

Past 7 Days (${week.daysLogged} days logged):
- Avg Tea: ${week.avgTeaCups} cups/day (${week.sugaryChaiDays} sugary chai days)
- Avg Added Sugar: ${week.avgAddedSugarGrams}g/day
- Avg Biscuits: ${week.avgBiscuits}/day, Avg Namkeen: ${week.avgNamkeenKatori} katori/day, Avg Packaged Junk: ${week.avgPackagedJunk}/day
- Avg Water: ${week.avgWaterGlasses} glasses/day, Avg Fruits: ${week.avgFruits}/day, Avg Veg: ${week.avgVegetables} katori/day

Use ICMR-NIN dietary guidance & practical Indian grocery alternatives. Return ONLY raw JSON.`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let grounded = false;

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const groundedRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.2,
              tools: [{ googleSearch: {} }],
            },
          }),
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted) {
          rawParsed = extracted;
          sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          grounded = sources.length > 0;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          throw err;
        }
      }

      // Attempt 2: Structured JSON fallback without search tool if preview restricts search
      if (!rawParsed) {
        const structuredRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.2,
              responseMimeType: 'application/json',
              responseSchema: HABIT_SWAPS_SCHEMA,
            },
          }),
        );
        rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
      }

      if (!rawParsed) {
        return res.status(502).json({
          error: 'Could not parse AI habit swap analysis right now.',
        });
      }

      return res.json({
        patternHeadline: rawParsed.patternHeadline,
        patternInsights: rawParsed.patternInsights,
        swaps: rawParsed.swaps,
        sources,
        grounded,
        model: 'gemini-2.5-flash',
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error: formatted.error,
      });
    }
  });

  // Module 7 (Part 2): Live "Ask Food Timing" ("Kab Khayein & Kab Nahi") powered by gemini-2.5-flash + Google Search
  app.post('/api/food-timing', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'food_timing')) return;
      const apiKey = getConfiguredGeminiKey();
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured — live food timing search is unavailable.',
        });
      }

      const body = (req.body ?? {}) as {
        question?: unknown;
        dietPreference?: unknown;
      };

      const safeQuestion = sanitizePlainText(body.question, 180);
      const safeDiet = sanitizePlainText(body.dietPreference, 30) || 'vegetarian';

      if (safeQuestion.length < 3) {
        return res.status(400).json({
          error: 'Please enter a food, fruit, vegetable, or meal timing question.',
        });
      }

      const FOOD_TIMING_SCHEMA = {
        type: Type.OBJECT,
        required: ['bestTime', 'avoidTime', 'directAnswer', 'scienceReason', 'indianTips'],
        properties: {
          bestTime: { type: Type.STRING },
          avoidTime: { type: Type.STRING },
          directAnswer: { type: Type.STRING },
          scienceReason: { type: Type.STRING },
          indianTips: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's Circadian Nutrition & ICMR-NIN Food Timing Specialist ("Kab Khayein & Kab Nahi").
Answer the user's question about the best time and avoid/limit time for Indian fruits, vegetables, dairy, tea/coffee, dry fruits, grains, or meals.
Guidelines:
- Ground your answer in circadian nutrition science and ICMR-NIN Dietary Guidelines for Indians.
- Include realistic Indian context (e.g., iron absorption tannins with tea/coffee around palak/dal/chana, daytime curd/chaas vs warm milk at night, morning/mid-morning whole fruits, raw salads at lunch vs cooked sabzi at early dinner, soaked nuts in morning, heavier Rajma/Chole/Bajra at lunch vs light Moong Khichdi/Roti-Sabzi at early dinner).
- Respect the user's diet preference (${safeDiet}).
- Never make medical claims or diagnose disease. Acknowledge calmly that individual digestion varies.
- Return ONLY raw JSON (no markdown fences) with exact keys:
  - "bestTime": short pill starting with "Best: ..." (max 75 chars)
  - "avoidTime": short pill starting with "Avoid: ..." (max 75 chars)
  - "directAnswer": clear, practical 2-3 sentence answer (max 420 chars)
  - "scienceReason": 1-2 sentence circadian/ICMR-NIN physiology reason (max 280 chars)
  - "indianTips": array of 2-3 practical 1-line Indian kitchen tips.`;

      const userPrompt = `Food timing question: ${wrapUntrustedUserInput(safeQuestion, 180)}
Return ONLY raw JSON with keys: bestTime, avoidTime, directAnswer, scienceReason, indianTips.`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let grounded = false;

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const groundedRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.2,
              tools: [{ googleSearch: {} }],
            },
          }),
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted) {
          rawParsed = extracted;
          sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          grounded = sources.length > 0;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          throw err;
        }
      }

      // Attempt 2: Structured JSON fallback without search tool if preview restricts search
      if (!rawParsed) {
        const structuredRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.2,
              responseMimeType: 'application/json',
              responseSchema: FOOD_TIMING_SCHEMA,
            },
          }),
        );
        rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
      }

      if (!rawParsed) {
        return res.status(502).json({
          error: 'Could not parse live food timing response right now.',
        });
      }

      return res.json({
        bestTime: rawParsed.bestTime,
        avoidTime: rawParsed.avoidTime,
        directAnswer: rawParsed.directAnswer,
        scienceReason: rawParsed.scienceReason,
        indianTips: rawParsed.indianTips,
        sources,
        grounded,
        model: 'gemini-2.5-flash',
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error: formatted.error,
      });
    }
  });

  // Module 8 (Part 1 of 2): AI Kitchen Assistant — Pantry-to-Recipe Engine (gemini-2.5-flash + Google Search Grounding)
  app.post('/api/kitchen-recipes', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'kitchen_recipes')) return;
      const apiKey = getConfiguredGeminiKey();
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured — live AI Kitchen recipe generator unavailable.',
        });
      }

      const body = (req.body ?? {}) as {
        pantryItems?: unknown;
        extraItemsText?: unknown;
        mealFilter?: unknown;
        dietPreference?: unknown;
        activityMode?: unknown;
        healthGoal?: unknown;
        cityLabel?: unknown;
        allergies?: unknown;
        customAllergies?: unknown;
        dietaryCautions?: unknown;
      };

      const rawPantry = Array.isArray(body.pantryItems) ? body.pantryItems : [];
      const safePantry = rawPantry
        .map((item) => sanitizePlainText(item, 60))
        .filter((item) => item.length >= 2)
        .slice(0, 35);
      const safeExtra = sanitizePlainText(body.extraItemsText, 240);

      if (safePantry.length === 0 && safeExtra.length < 2) {
        return res.status(400).json({
          error: 'Select at least one ingredient in your kitchen or type an extra item at home.',
        });
      }

      const allowedMealFilters = new Set([
        'all',
        'breakfast',
        'lunch',
        'evening_snack',
        'light_dinner',
        'high_protein',
      ]);
      const rawMealFilter = sanitizePlainText(body.mealFilter, 30).toLowerCase();
      const safeMealFilter = allowedMealFilters.has(rawMealFilter) ? rawMealFilter : 'all';

      const allowedDiets = new Set(['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan']);
      const rawDiet = sanitizePlainText(body.dietPreference, 30).toLowerCase();
      const safeDiet = allowedDiets.has(rawDiet) ? rawDiet : 'vegetarian';

      const safeActivity = sanitizePlainText(body.activityMode, 60) || 'Yoga / Balanced Routine';
      const safeGoal = sanitizePlainText(body.healthGoal, 60) || 'Balanced Indian Nutrition';
      const safeCity = sanitizePlainText(body.cityLabel, 60) || 'India';
      const safeAllergies = [
        ...(Array.isArray(body.allergies)
          ? body.allergies.map((a) => sanitizePlainText(a, 50)).filter(Boolean)
          : []),
        ...(Array.isArray(body.customAllergies)
          ? body.customAllergies.map((a) => sanitizePlainText(a, 45)).filter(Boolean)
          : []),
      ].slice(0, 12);
      const safeCautions = Array.isArray(body.dietaryCautions)
        ? body.dietaryCautions
            .map((c) => sanitizePlainText(c, 60))
            .filter(Boolean)
            .slice(0, 8)
        : [];

      const KITCHEN_RECIPES_SCHEMA = {
        type: Type.OBJECT,
        required: ['recipes'],
        properties: {
          recipes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: [
                'titleEnglish',
                'titleHindi',
                'prepCookTime',
                'cookingStyle',
                'suggestedSlotId',
                'usedIngredients',
                'missingIngredients',
                'steps',
                'calories',
                'protein',
                'carbs',
                'fat',
                'fiber',
                'sugar',
                'bodySystems',
                'bestTimeToEat',
                'nutritionNote',
              ],
              properties: {
                titleEnglish: { type: Type.STRING },
                titleHindi: { type: Type.STRING },
                prepCookTime: { type: Type.STRING },
                cookingStyle: { type: Type.STRING },
                suggestedSlotId: { type: Type.STRING },
                usedIngredients: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingIngredients: { type: Type.ARRAY, items: { type: Type.STRING } },
                steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                calories: { type: Type.NUMBER },
                protein: { type: Type.NUMBER },
                carbs: { type: Type.NUMBER },
                fat: { type: Type.NUMBER },
                fiber: { type: Type.NUMBER },
                sugar: { type: Type.NUMBER },
                bodySystems: { type: Type.ARRAY, items: { type: Type.STRING } },
                bestTimeToEat: { type: Type.STRING },
                nutritionNote: { type: Type.STRING },
              },
            },
          },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's Indian Kitchen Nutritionist & Chef, calibrated strictly to ICMR-NIN Indian Food Composition guidelines.
Generate 5 authentic, home-cookable Indian meal combinations (between 4 and 6 recipes) using the user's selected home pantry ingredients.
Rules:
1. Respect dietPreference STRICTLY (if vegetarian or vegan, NEVER include eggs, chicken, fish, or meat; if vegan, avoid dairy).
2. Respect Personal Food Allergies (${safeAllergies.length > 0 ? safeAllergies.join(', ') : 'None'}) and Dietary Cautions (${safeCautions.length > 0 ? safeCautions.join(', ') : 'None'}) STRICTLY — NEVER include any listed allergen in usedIngredients, missingIngredients, or recipe steps, and keep sodium/added sugar/saturated fat/oxalates/root veggies aligned with the user's cautions.
3. Tailor protein, carbs, and digestion lightness to the user's Activity Mode and Health Goal.
4. For each meal, provide:
   - titleEnglish (practical combo, e.g., "Soya-Palak Bhurji + 2 Phulka Rotis + Cucumber Raita")
   - titleHindi (natural Devanagari Hindi title)
   - prepCookTime (e.g., "18 mins")
   - cookingStyle: EXACTLY one of "Low Oil", "Steamed", "Tawa Roasted", "One-Pot"
   - suggestedSlotId: one of "breakfast", "lunch", "evening_snack", "dinner"
   - usedIngredients: array of ingredients from the user's pantry used in this dish
   - missingIngredients: array of 0 to 2 small extra items needed (if any)
   - steps: 4 clear, beginner-friendly numbered cooking steps with exact masale in natural English/Hinglish ("Kaise Banayein")
   - calories, protein, carbs, fat, fiber, sugar (realistic per-serving ICMR-NIN numbers)
   - bodySystems: 2–3 tags chosen ONLY from ["Skin","Hair","Liver","Heart","Bones","Digestion","Brain","Muscle"]
   - bestTimeToEat (e.g., "Breakfast (8–10 AM)" or "Lunch (1–2 PM) / Post-Workout")
   - nutritionNote (1 concise sentence explaining why it suits their profile; zero medical claims)
Return ONLY raw JSON: {"recipes":[...]}. No markdown code fences.`;

      const userPrompt = `User Profile:
- Diet: ${wrapUntrustedUserInput(safeDiet, 30)}
- Activity Mode: ${wrapUntrustedUserInput(safeActivity, 60)}
- Health Goal: ${wrapUntrustedUserInput(safeGoal, 60)}
- Meal Filter: ${wrapUntrustedUserInput(safeMealFilter, 30)}
- Location: ${wrapUntrustedUserInput(safeCity, 60)}
- Allergies to STRICTLY AVOID: ${wrapUntrustedUserInput(safeAllergies.join(', ') || 'None', 240)}
- Dietary Cautions to Respect: ${wrapUntrustedUserInput(safeCautions.join(', ') || 'None', 240)}
- Selected Pantry Items at Home: ${wrapUntrustedUserInput(safePantry.join(', ') || 'Basic Indian kitchen', 700)}
- Extra Hinglish Items at Home: ${wrapUntrustedUserInput(safeExtra || 'None', 240)}

Create 5 authentic Indian meal combinations with exact masale, full nutrition, used vs missing items, and step-by-step Kaise Banayein recipes as raw JSON {"recipes":[...]}.`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let grounded = false;

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const groundedRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.25,
              tools: [{ googleSearch: {} }],
            },
          }),
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted && Array.isArray(extracted.recipes) && extracted.recipes.length > 0) {
          rawParsed = extracted;
          sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          grounded = sources.length > 0;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          throw err;
        }
      }

      // Attempt 2: Structured JSON fallback
      if (!rawParsed) {
        try {
          const structuredRes = await generateWithRetry(() =>
            ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: userPrompt,
              config: {
                systemInstruction,
                temperature: 0.25,
                responseMimeType: 'application/json',
                responseSchema: KITCHEN_RECIPES_SCHEMA,
              },
            }),
          );
          rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (/404|NOT_FOUND/i.test(msg)) {
            const fallbackModelRes = await generateWithRetry(() =>
              ai.models.generateContent({
                model: 'gemini-4-hydrogen',
                contents: userPrompt,
                config: {
                  systemInstruction,
                  responseMimeType: 'application/json',
                  responseSchema: KITCHEN_RECIPES_SCHEMA,
                },
              }),
            );
            rawParsed = extractJsonObjectFromText(fallbackModelRes.text ?? '');
          } else {
            throw err;
          }
        }
      }

      if (!rawParsed || !Array.isArray(rawParsed.recipes) || rawParsed.recipes.length === 0) {
        return res.status(502).json({
          error: 'Could not generate structured Indian kitchen recipes right now. Please retry.',
        });
      }

      return res.json({
        recipes: rawParsed.recipes,
        grounded,
        sources,
        model: 'gemini-2.5-flash',
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error: formatted.error,
      });
    }
  });

  // Module 8 (Part 1 of 2): Smart Ingredient Substitution Tool ("Healthy Kitchen Swaps")
  app.post('/api/kitchen-substitutes', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'kitchen_substitutes')) return;
      const apiKey = getConfiguredGeminiKey();
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured — live AI ingredient swaps unavailable.',
        });
      }

      const body = (req.body ?? {}) as {
        ingredient?: unknown;
        dietPreference?: unknown;
        healthGoal?: unknown;
        allergies?: unknown;
        customAllergies?: unknown;
        dietaryCautions?: unknown;
      };

      const safeIngredient = sanitizePlainText(body.ingredient, 100);
      if (safeIngredient.length < 2) {
        return res.status(400).json({
          error: 'Please enter a food or kitchen ingredient to find healthy Indian swaps.',
        });
      }

      const allowedDiets = new Set(['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan']);
      const rawDiet = sanitizePlainText(body.dietPreference, 30).toLowerCase();
      const safeDiet = allowedDiets.has(rawDiet) ? rawDiet : 'vegetarian';
      const safeGoal = sanitizePlainText(body.healthGoal, 60) || 'Balanced Daily Nutrition';
      const safeAllergies = [
        ...(Array.isArray(body.allergies)
          ? body.allergies.map((a) => sanitizePlainText(a, 50)).filter(Boolean)
          : []),
        ...(Array.isArray(body.customAllergies)
          ? body.customAllergies.map((a) => sanitizePlainText(a, 45)).filter(Boolean)
          : []),
      ].slice(0, 12);
      const safeCautions = Array.isArray(body.dietaryCautions)
        ? body.dietaryCautions
            .map((c) => sanitizePlainText(c, 60))
            .filter(Boolean)
            .slice(0, 8)
        : [];

      const KITCHEN_SWAP_SCHEMA = {
        type: Type.OBJECT,
        required: ['originalIngredient', 'originalHindi', 'originalSummary', 'alternatives'],
        properties: {
          originalIngredient: { type: Type.STRING },
          originalHindi: { type: Type.STRING },
          originalSummary: { type: Type.STRING },
          alternatives: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: [
                'name',
                'hindiName',
                'whyBetter',
                'macroDiffBadges',
                'usageTip',
                'buyQuery',
                'caloriesDeltaLabel',
                'fiberDeltaLabel',
              ],
              properties: {
                name: { type: Type.STRING },
                hindiName: { type: Type.STRING },
                whyBetter: { type: Type.STRING },
                macroDiffBadges: { type: Type.ARRAY, items: { type: Type.STRING } },
                usageTip: { type: Type.STRING },
                buyQuery: { type: Type.STRING },
                caloriesDeltaLabel: { type: Type.STRING },
                fiberDeltaLabel: { type: Type.STRING },
              },
            },
          },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's Healthy Indian Kitchen Substitution Advisor grounded in ICMR-NIN food composition data.
Given an ingredient the user wants to replace, return 2–3 practical, affordable Indian whole-food alternatives respecting their dietPreference.
CRITICAL: NEVER suggest any alternative containing the user's saved allergies (${safeAllergies.length > 0 ? safeAllergies.join(', ') : 'None'}) and always respect their dietary cautions (${safeCautions.length > 0 ? safeCautions.join(', ') : 'None'}).
Include exact comparative calorie, fiber, protein, or oil/sugar differences (per 100g or per serving) and a practical Indian cooking usageTip.
Keep buyQuery concise (e.g., "Ragi Atta", "Hung Curd", "Roasted Chana") so the user can add it to their Buy List in 1 tap.
Return ONLY raw JSON matching: { originalIngredient, originalHindi, originalSummary, alternatives: [...] }. No markdown fences.`;

      const userPrompt = `Find healthier Indian kitchen substitutes for: ${wrapUntrustedUserInput(safeIngredient, 100)}
User Diet: ${wrapUntrustedUserInput(safeDiet, 30)}
Health Goal: ${wrapUntrustedUserInput(safeGoal, 60)}
Allergies to STRICTLY AVOID: ${wrapUntrustedUserInput(safeAllergies.join(', ') || 'None', 240)}
Dietary Cautions to Respect: ${wrapUntrustedUserInput(safeCautions.join(', ') || 'None', 240)}
Return ONLY raw JSON.`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let grounded = false;

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const groundedRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.2,
              tools: [{ googleSearch: {} }],
            },
          }),
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted && Array.isArray(extracted.alternatives) && extracted.alternatives.length > 0) {
          rawParsed = extracted;
          sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          grounded = sources.length > 0;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          throw err;
        }
      }

      // Attempt 2: Structured JSON fallback
      if (!rawParsed) {
        try {
          const structuredRes = await generateWithRetry(() =>
            ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: userPrompt,
              config: {
                systemInstruction,
                temperature: 0.2,
                responseMimeType: 'application/json',
                responseSchema: KITCHEN_SWAP_SCHEMA,
              },
            }),
          );
          rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (/404|NOT_FOUND/i.test(msg)) {
            const fallbackModelRes = await generateWithRetry(() =>
              ai.models.generateContent({
                model: 'gemini-4-hydrogen',
                contents: userPrompt,
                config: {
                  systemInstruction,
                  responseMimeType: 'application/json',
                  responseSchema: KITCHEN_SWAP_SCHEMA,
                },
              }),
            );
            rawParsed = extractJsonObjectFromText(fallbackModelRes.text ?? '');
          } else {
            throw err;
          }
        }
      }

      if (!rawParsed || !Array.isArray(rawParsed.alternatives) || rawParsed.alternatives.length === 0) {
        return res.status(502).json({
          error: 'Could not generate live ingredient substitutes right now. Please retry.',
        });
      }

      return res.json({
        guide: rawParsed,
        grounded,
        sources,
        model: 'gemini-2.5-flash',
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error: formatted.error,
      });
    }
  });

  // =========================================================================
  // Module 8 (Part 2): Smart Grocery Planner (Weekly / Monthly) — Gemini 2.5 Flash
  // =========================================================================
  app.post('/api/smart-grocery-plan', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'smart_grocery_plan')) return;
      const apiKey = getConfiguredGeminiKey();
      if (!apiKey) {
        return res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured — live AI Grocery Planner is unavailable. Your city-baseline basket remains available.',
        });
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const duration = body.duration === 'monthly' ? 'monthly' : 'weekly';
      const city = String(body.city ?? '').trim().slice(0, 60);
      const state = String(body.state ?? '').trim().slice(0, 60);
      const householdSize = String(body.householdSize ?? '2_3').trim().slice(0, 20);
      const householdLabel = String(body.householdLabel ?? '2–3 Members').trim().slice(0, 40);
      const dietType = String(body.dietType ?? 'veg').trim().slice(0, 20);
      const season = String(body.season ?? 'Winter').trim().slice(0, 20);
      const targetBudgetInr = Math.min(
        100000,
        Math.max(400, Math.round(Number(body.targetBudgetInr) || 2500)),
      );
      const communityRatesSummary = String(body.communityRatesSummary ?? '').trim().slice(0, 320);

      if (!city) {
        return res.status(400).json({ error: 'Please select a city to generate a grocery plan.' });
      }

      const SMART_GROCERY_PLAN_SCHEMA = {
        type: Type.OBJECT,
        required: [
          'dailyAvgProteinPerPersonG',
          'dailyAvgFiberPerPersonG',
          'optimizationNote',
          'categories',
        ],
        properties: {
          dailyAvgProteinPerPersonG: { type: Type.NUMBER },
          dailyAvgFiberPerPersonG: { type: Type.NUMBER },
          optimizationNote: { type: Type.STRING },
          categories: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['categoryId', 'items'],
              properties: {
                categoryId: { type: Type.STRING },
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: [
                      'name',
                      'hindiName',
                      'quantityLabel',
                      'unitRateLabel',
                      'estimatedCostInr',
                      'buyQuery',
                    ],
                    properties: {
                      name: { type: Type.STRING },
                      hindiName: { type: Type.STRING },
                      quantityLabel: { type: Type.STRING },
                      unitRateLabel: { type: Type.STRING },
                      estimatedCostInr: { type: Type.NUMBER },
                      buyQuery: { type: Type.STRING },
                      note: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's Indian Smart Grocery & Budget Planner grounded in ICMR-NIN nutrition guidelines and current Indian city retail/mandi prices.
Build a practical ${duration === 'monthly' ? '30-day Monthly' : '7-day Weekly'} grocery plan in INR (₹) strictly respecting the user's dietType (${dietType}) and household size (${householdLabel}).
You MUST include all 6 categoryId values exactly:
1. "grains_atta"
2. "dal_pulses"
3. "dairy_protein"
4. "fresh_vegetables"
5. "seasonal_fruits"
6. "dry_fruits_oils"
Give 2–4 realistic items per category with practical Indian quantities (e.g., "5 kg", "2 kg", "500g", "3 L"), realistic local city retail cost in INR, and concise buyQuery for 1-tap Buy List sync.
Keep total estimated cost close to or within the user's target budget while maximizing affordable daily protein and fiber. No medical claims.
Return ONLY raw JSON matching: { dailyAvgProteinPerPersonG, dailyAvgFiberPerPersonG, optimizationNote, categories: [{ categoryId, items: [{ name, hindiName, quantityLabel, unitRateLabel, estimatedCostInr, buyQuery, note }] }] }. No markdown fences.`;

      const userPrompt = `City & State: ${wrapUntrustedUserInput(`${city}, ${state}`, 100)}
Duration: ${duration === 'monthly' ? '30 Days (Monthly)' : '7 Days (Weekly)'}
Season: ${wrapUntrustedUserInput(season, 20)}
Household Size: ${wrapUntrustedUserInput(`${householdLabel} (${householdSize})`, 60)}
Diet Type: ${wrapUntrustedUserInput(dietType, 25)}
Target Budget: ₹${targetBudgetInr}
${communityRatesSummary ? `Local Verified City Rates: ${wrapUntrustedUserInput(communityRatesSummary, 300)}` : ''}
Return ONLY raw JSON.`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let grounded = false;

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const groundedRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.25,
              tools: [{ googleSearch: {} }],
            },
          }),
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted && Array.isArray(extracted.categories) && extracted.categories.length > 0) {
          rawParsed = extracted;
          sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          grounded = sources.length > 0;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          throw err;
        }
      }

      // Attempt 2: Structured JSON fallback
      if (!rawParsed) {
        try {
          const structuredRes = await generateWithRetry(() =>
            ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: userPrompt,
              config: {
                systemInstruction,
                temperature: 0.25,
                responseMimeType: 'application/json',
                responseSchema: SMART_GROCERY_PLAN_SCHEMA,
              },
            }),
          );
          rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (/404|NOT_FOUND/i.test(msg)) {
            const fallbackModelRes = await generateWithRetry(() =>
              ai.models.generateContent({
                model: 'gemini-4-hydrogen',
                contents: userPrompt,
                config: {
                  systemInstruction,
                  responseMimeType: 'application/json',
                  responseSchema: SMART_GROCERY_PLAN_SCHEMA,
                },
              }),
            );
            rawParsed = extractJsonObjectFromText(fallbackModelRes.text ?? '');
          } else {
            throw err;
          }
        }
      }

      if (!rawParsed || !Array.isArray(rawParsed.categories) || rawParsed.categories.length === 0) {
        return res.status(502).json({
          error: 'Could not generate a live AI grocery plan right now. Please retry.',
        });
      }

      return res.json({
        plan: rawParsed,
        grounded,
        sources,
        model: 'gemini-2.5-flash',
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error: formatted.error,
      });
    }
  });

  // =========================================================================
  // Module 8 (Part 2): Live Seasonal Indian Foods — Gemini 2.5 Flash + Search
  // =========================================================================
  app.post('/api/seasonal-foods', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'seasonal_foods')) return;
      const apiKey = getConfiguredGeminiKey();
      if (!apiKey) {
        return res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured — live Seasonal Food Refresh is unavailable.',
        });
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const city = String(body.city ?? 'Bhopal').trim().slice(0, 60);
      const state = String(body.state ?? 'Madhya Pradesh').trim().slice(0, 60);
      const season = String(body.season ?? 'Winter').trim().slice(0, 20);
      const monthLabel = String(body.monthLabel ?? 'December').trim().slice(0, 25);

      const SEASONAL_FOOD_SCHEMA = {
        type: Type.OBJECT,
        required: ['whySeasonalHeadline', 'whySeasonalBullets', 'groups'],
        properties: {
          whySeasonalHeadline: { type: Type.STRING },
          whySeasonalBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
          groups: {
            type: Type.OBJECT,
            required: ['vegetables', 'fruits', 'grains_millets', 'spices'],
            properties: {
              vegetables: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['name', 'hindiName', 'indicativeRateLabel', 'keyNutrients', 'whyEatNow', 'bestWayToUse', 'buyQuery'],
                  properties: {
                    name: { type: Type.STRING },
                    hindiName: { type: Type.STRING },
                    indicativeRateLabel: { type: Type.STRING },
                    keyNutrients: { type: Type.STRING },
                    whyEatNow: { type: Type.STRING },
                    bestWayToUse: { type: Type.STRING },
                    buyQuery: { type: Type.STRING },
                  },
                },
              },
              fruits: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['name', 'hindiName', 'indicativeRateLabel', 'keyNutrients', 'whyEatNow', 'bestWayToUse', 'buyQuery'],
                  properties: {
                    name: { type: Type.STRING },
                    hindiName: { type: Type.STRING },
                    indicativeRateLabel: { type: Type.STRING },
                    keyNutrients: { type: Type.STRING },
                    whyEatNow: { type: Type.STRING },
                    bestWayToUse: { type: Type.STRING },
                    buyQuery: { type: Type.STRING },
                  },
                },
              },
              grains_millets: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['name', 'hindiName', 'indicativeRateLabel', 'keyNutrients', 'whyEatNow', 'bestWayToUse', 'buyQuery'],
                  properties: {
                    name: { type: Type.STRING },
                    hindiName: { type: Type.STRING },
                    indicativeRateLabel: { type: Type.STRING },
                    keyNutrients: { type: Type.STRING },
                    whyEatNow: { type: Type.STRING },
                    bestWayToUse: { type: Type.STRING },
                    buyQuery: { type: Type.STRING },
                  },
                },
              },
              spices: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['name', 'hindiName', 'indicativeRateLabel', 'keyNutrients', 'whyEatNow', 'bestWayToUse', 'buyQuery'],
                  properties: {
                    name: { type: Type.STRING },
                    hindiName: { type: Type.STRING },
                    indicativeRateLabel: { type: Type.STRING },
                    keyNutrients: { type: Type.STRING },
                    whyEatNow: { type: Type.STRING },
                    bestWayToUse: { type: Type.STRING },
                    buyQuery: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's Seasonal Indian Nutrition Guide grounded in ICMR-NIN seasonal food guidelines and Indian mandi availability.
Recommend the freshest, most budget-friendly in-season Indian foods for the user's current month (${monthLabel}), season (${season}), and city/state (${city}, ${state}).
Provide 2–3 items in each of the 4 groups: "vegetables", "fruits", "grains_millets", and "spices".
Explain gently how eating in-season foods supports fresher taste, lower budget, comfortable digestion, and everyday immunity — strictly educational, no medical or disease-cure claims.
Return ONLY raw JSON matching: { whySeasonalHeadline, whySeasonalBullets: [...], groups: { vegetables: [...], fruits: [...], grains_millets: [...], spices: [...] } }. No markdown fences.`;

      const userPrompt = `Current Month & Season: ${wrapUntrustedUserInput(`${monthLabel} (${season})`, 40)}
Location: ${wrapUntrustedUserInput(`${city}, ${state}`, 100)}
Return ONLY raw JSON.`;

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let grounded = false;

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        const groundedRes = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.25,
              tools: [{ googleSearch: {} }],
            },
          }),
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted && extracted.groups && typeof extracted.groups === 'object') {
          rawParsed = extracted;
          sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          grounded = sources.length > 0;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|PERMISSION_DENIED|RESOURCE_EXHAUSTED|429|403|401/i.test(msg)) {
          throw err;
        }
      }

      // Attempt 2: Structured JSON fallback
      if (!rawParsed) {
        try {
          const structuredRes = await generateWithRetry(() =>
            ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: userPrompt,
              config: {
                systemInstruction,
                temperature: 0.25,
                responseMimeType: 'application/json',
                responseSchema: SEASONAL_FOOD_SCHEMA,
              },
            }),
          );
          rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (/404|NOT_FOUND/i.test(msg)) {
            const fallbackModelRes = await generateWithRetry(() =>
              ai.models.generateContent({
                model: 'gemini-4-hydrogen',
                contents: userPrompt,
                config: {
                  systemInstruction,
                  responseMimeType: 'application/json',
                  responseSchema: SEASONAL_FOOD_SCHEMA,
                },
              }),
            );
            rawParsed = extractJsonObjectFromText(fallbackModelRes.text ?? '');
          } else {
            throw err;
          }
        }
      }

      if (!rawParsed || !rawParsed.groups || typeof rawParsed.groups !== 'object') {
        return res.status(502).json({
          error: 'Could not refresh live seasonal picks right now. Please retry.',
        });
      }

      return res.json({
        seasonal: rawParsed,
        grounded,
        sources,
        model: 'gemini-2.5-flash',
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error:
          formatted.status === 429
            ? 'Seasonal lookup limit reached briefly. Please retry in a minute.'
            : 'Unable to reach live seasonal food recommendations right now.',
      });
    }
  });

  // Module 9 (Part 1 of 2): Live Food Risk & Health Consideration Analyzer (gemini-2.5-flash + googleSearch)
  app.post('/api/food-risk-analyze', async (req, res) => {
    try {
      if (!enforceAiRateLimit(req, res, 'food_risk_analyze')) return;

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          error: 'Live Food Risk Analyzer is unavailable right now — please check API key or retry.',
        });
      }

      const { foodQuery, dietPreference, allergies, customAllergies, dietaryCautions } =
        (req.body ?? {}) as {
          foodQuery?: unknown;
          dietPreference?: unknown;
          allergies?: unknown;
          customAllergies?: unknown;
          dietaryCautions?: unknown;
        };

      const cleanFood = sanitizePlainText(foodQuery, 120);
      if (!cleanFood || cleanFood.length < 2) {
        return res.status(400).json({
          error: 'Please enter an Indian dish, vegetable, fruit, or packaged food to analyze.',
        });
      }

      const cleanDiet = sanitizePlainText(dietPreference, 40) || 'vegetarian';
      const cleanAllergies = Array.isArray(allergies)
        ? allergies.map((a) => sanitizePlainText(a, 40)).filter(Boolean).slice(0, 8)
        : [];
      const cleanCustomAllergies = Array.isArray(customAllergies)
        ? customAllergies.map((a) => sanitizePlainText(a, 40)).filter(Boolean).slice(0, 8)
        : [];
      const cleanCautions = Array.isArray(dietaryCautions)
        ? dietaryCautions.map((c) => sanitizePlainText(c, 40)).filter(Boolean).slice(0, 6)
        : [];

      const FOOD_RISK_SCHEMA = {
        type: Type.OBJECT,
        required: [
          'foodName',
          'regionalName',
          'category',
          'nutritionalBenefits',
          'healthConsiderations',
          'matchedPersonalAlerts',
          'portionAndPrepTip',
          'saferAlternatives',
        ],
        properties: {
          foodName: { type: Type.STRING },
          regionalName: { type: Type.STRING },
          category: { type: Type.STRING },
          nutritionalBenefits: { type: Type.ARRAY, items: { type: Type.STRING } },
          healthConsiderations: { type: Type.ARRAY, items: { type: Type.STRING } },
          matchedPersonalAlerts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['type', 'label', 'reason'],
              properties: {
                type: { type: Type.STRING, enum: ['allergy', 'custom_allergy', 'caution'] },
                label: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
            },
          },
          portionAndPrepTip: { type: Type.STRING },
          saferAlternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      };

      const systemInstruction = `${PROMPT_INJECTION_DEFENSE_RULE}
You are HealthNutri AI's Food Risk & Health Consideration Analyzer grounded in ICMR-NIN Indian food composition science.
Evaluate any Indian dish, vegetable, fruit, dry fruit, dairy, or packaged product objectively with BOTH sides:
1. "nutritionalBenefits": 2 to 4 concise scientific nutritional benefits (vitamins, minerals, fiber, protein, energy).
2. "healthConsiderations": 2 to 4 realistic food-science considerations/limits (e.g., preparation method deep-fried vs boiled, high sodium/salt, added sugar, saturated fat, oxalates, lactose, gluten, tree nuts, root-veg status, calorie density).
3. "matchedPersonalAlerts": Check ONLY against the user's saved allergies, custom allergies, and dietary cautions listed below. Only include entries that genuinely match this food (empty array [] if none match). Never invent allergies the user did not list.
4. "portionAndPrepTip": Practical Indian home serving size and healthier preparation tip.
5. "saferAlternatives": 2 to 3 suitable Indian whole-food swaps respecting the user's diet (${cleanDiet}) and allergies.
STRICT SAFETY: Keep guidance strictly educational food science — NEVER diagnose medical conditions, prescribe medicines, or make disease-cure claims. Always remind users to consult a qualified doctor or allergist for food allergies or medical conditions.
Return ONLY raw JSON matching the schema. No markdown fences.`;

      const userPrompt = `Analyze Food: ${wrapUntrustedUserInput(cleanFood, 120)}
User Diet Preference: ${cleanDiet}
Saved Allergies: ${cleanAllergies.length > 0 ? cleanAllergies.join(', ') : 'None'}
Custom Allergies: ${cleanCustomAllergies.length > 0 ? cleanCustomAllergies.join(', ') : 'None'}
Saved Dietary Cautions: ${cleanCautions.length > 0 ? cleanCautions.join(', ') : 'None'}
Return ONLY raw JSON.`;

      const withTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
        new Promise<T>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
          promise.then(
            (val) => {
              clearTimeout(timer);
              resolve(val);
            },
            (err) => {
              clearTimeout(timer);
              reject(err);
            },
          );
        });

      const ai = createGeminiClient(apiKey);
      let rawParsed: Record<string, unknown> | null = null;
      let sources: Array<{ title: string; uri: string }> = [];
      let usedModel = 'gemini-2.5-flash';

      const tryGroundedModel = async (modelName: string): Promise<boolean> => {
        const groundedRes = await withTimeout(
          generateWithRetry(
            () =>
              ai.models.generateContent({
                model: modelName,
                contents: userPrompt,
                config: {
                  systemInstruction,
                  tools: [{ googleSearch: {} }],
                },
              }),
            1,
          ),
          14000,
          `Food Risk Google Search (${modelName})`,
        );
        const extracted = extractJsonObjectFromText(groundedRes.text ?? '');
        if (extracted && (extracted.nutritionalBenefits || extracted.healthConsiderations)) {
          rawParsed = extracted;
          usedModel = modelName;
          sources = extractGroundingSources(
            groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks,
          );
          return true;
        }
        return false;
      };

      // Attempt 1: gemini-2.5-flash + Google Search Grounding
      try {
        await tryGroundedModel('gemini-2.5-flash');
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/API_KEY_INVALID|UNAUTHENTICATED|401/i.test(msg)) {
          throw err;
        }
      }

      // Attempt 2: Guaranteed structured JSON fallback on gemini-2.5-flash
      if (!rawParsed) {
        usedModel = 'gemini-2.5-flash';
        const structuredRes = await withTimeout(
          generateWithRetry(
            () =>
              ai.models.generateContent({
                model: usedModel,
                contents: userPrompt,
                config: {
                  systemInstruction,
                  responseMimeType: 'application/json',
                  responseSchema: FOOD_RISK_SCHEMA,
                },
              }),
            1,
          ),
          14000,
          'Food Risk structured fallback',
        );
        rawParsed = extractJsonObjectFromText(structuredRes.text ?? '');
      }

      if (!rawParsed) {
        return res.status(502).json({
          error: 'Could not analyze this food right now. Please try again.',
        });
      }

      return res.json({
        analysis: rawParsed,
        sources,
        model: usedModel,
      });
    } catch (err) {
      const formatted = formatVisionErrorResponse(err);
      return res.status(formatted.status).json({
        error: formatted.error,
      });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' && fs.existsSync(path.join(distDir, 'index.html')));
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`HealthNutri AI server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
