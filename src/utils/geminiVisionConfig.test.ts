import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_VISION_ERROR_BANNER,
  buildFixMealPrompt,
  GEMINI_VISION_MODEL,
  GEMINI_VISION_TEMPERATURE,
  INDIAN_VISION_SYSTEM_INSTRUCTION,
  sanitizeVisionItems,
} from './geminiVisionConfig';

test('Gemini Vision uses active gemini-2.5-flash at deterministic temperature 0.1', () => {
  assert.equal(GEMINI_VISION_MODEL, 'gemini-2.5-flash');
  assert.equal(GEMINI_VISION_TEMPERATURE, 0.1);
  assert.equal(
    AI_VISION_ERROR_BANNER,
    'AI Vision connection failed — please check API key or retry',
  );
});

test('Indian look-alike system prompt distinguishes Besan Kadhi from Moong Dal and other staples', () => {
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /Besan Kadhi/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /dahi-besan/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /Moong Dal/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /Paneer vs Aloo/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /Tawa Roti.*Paratha.*Naan/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /Poha vs Upma/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /Chole vs Rajma/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /Plain Curd.*vs Raita/i);
  assert.match(INDIAN_VISION_SYSTEM_INSTRUCTION, /ICMR-NIN/i);
});

test('sanitizeVisionItems preserves Besan Kadhi Pakora values and clamps safely', () => {
  const sanitized = sanitizeVisionItems([
    {
      category: 'Curry',
      name: 'Besan Kadhi Pakora',
      unitLabel: 'katori',
      baseGrams: 180,
      quantity: 1,
      cookingStyle: 'medium_oil',
      baselineCookingStyle: 'medium_oil',
      baseNutrients: {
        calories: 215,
        protein: 7.6,
        carbs: 21.5,
        fats: 10.8,
        fiber: 3.0,
        sugar: 3.6,
        calciumMg: 122,
        ironMg: 1.9,
        potassiumMg: 290,
        sodiumMg: 380,
      },
    },
  ]);

  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].name, 'Besan Kadhi Pakora');
  assert.equal(sanitized[0].category, 'Curry');
  assert.equal(sanitized[0].baseGrams, 180);
  assert.equal(sanitized[0].baseNutrients.calories, 215);
  assert.equal(sanitized[0].baseNutrients.calciumMg, 122);
});

test('buildFixMealPrompt includes original detected items and user correction verbatim', () => {
  const prompt = buildFixMealPrompt(
    [{ name: 'Yellow Lentil Curry', quantity: 1, baseGrams: 150, cookingStyle: 'medium_oil' }],
    'Yeh Besan ki Kadhi hai with 2 pakoras',
    'vegetarian',
  );
  assert.match(prompt, /Yellow Lentil Curry/);
  assert.match(prompt, /Yeh Besan ki Kadhi hai with 2 pakoras/);
  assert.match(prompt, /vegetarian/);
});
