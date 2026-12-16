import type { DietPreference } from '../types/nutriscan';
import {
  buildLocalFoodTimingAnswer,
  normalizeAiFoodTimingResponse,
  type FoodTimingQaResult,
} from '../utils/foodTimingEngine';

export async function askLiveFoodTiming(input: {
  userId: string;
  question: string;
  dietPreference?: DietPreference;
}): Promise<{
  result: FoodTimingQaResult;
  error?: string;
}> {
  const cleanQuestion = input.question.trim();
  const fallback = buildLocalFoodTimingAnswer(cleanQuestion);

  if (cleanQuestion.length < 3) {
    return {
      result: fallback,
      error: 'Please enter a food, fruit, vegetable, or meal timing question.',
    };
  }

  try {
    const res = await fetch('/api/food-timing', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-nutriscan-user': input.userId || 'guest',
      },
      body: JSON.stringify({
        question: cleanQuestion,
        dietPreference: input.dietPreference ?? 'vegetarian',
      }),
    });

    const data = (await res.json().catch(() => null)) as {
      bestTime?: unknown;
      avoidTime?: unknown;
      directAnswer?: unknown;
      scienceReason?: unknown;
      indianTips?: unknown;
      sources?: Array<{ title?: string; uri?: string }>;
      grounded?: boolean;
      error?: string;
    } | null;

    if (!res.ok || !data) {
      return {
        result: fallback,
        error:
          data?.error ||
          'Live Google-grounded timing search is temporarily unavailable. Showing ICMR-NIN circadian guidance.',
      };
    }

    const sources = Array.isArray(data.sources)
      ? data.sources
          .filter(
            (s): s is { title: string; uri: string } =>
              Boolean(s && typeof s.uri === 'string' && /^https?:\/\//i.test(s.uri)),
          )
          .slice(0, 4)
      : [];

    const normalized = normalizeAiFoodTimingResponse(
      {
        bestTime: data.bestTime,
        avoidTime: data.avoidTime,
        directAnswer: data.directAnswer,
        scienceReason: data.scienceReason,
        indianTips: data.indianTips,
      },
      cleanQuestion,
      fallback,
      sources,
      Boolean(data.grounded),
    );

    return { result: normalized };
  } catch {
    return {
      result: fallback,
      error: 'Could not reach live food timing search right now. Showing ICMR-NIN circadian guidance.',
    };
  }
}
