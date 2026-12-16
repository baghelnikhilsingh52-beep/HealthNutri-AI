import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  NUTRITION_ASSISTANT_QUICK_PROMPTS,
  extractSuggestedBuyIngredients,
  parseFoodScienceReply,
  splitInlineBoldSegments,
} from './nutritionAssistantParser';

describe('nutritionAssistantParser — Personal AI Nutrition Assistant', () => {
  it('exposes the 4 exact tap-to-ask Hinglish/English quick starter prompts', () => {
    const labels = NUTRITION_ASSISTANT_QUICK_PROMPTS.map((p) => p.label);
    assert.deepEqual(labels, [
      'Beetroot juice, Amla & Cucumber ke fayde?',
      'Wheat vs Bajra vs Jowar vs Ragi roti fiber?',
      'Aloo ki sabzi khana theek hai?',
      'Meri aaj ki diet aur chai-water habit check karo',
    ]);
  });

  it('parses Markdown section headers, comparison tables, bullets, and [[BUY: ...]] chips cleanly', () => {
    const sampleReply = `### Nutrient & Body Mechanism
- **Beetroot:** Contains Folate, Potassium & natural Nitrates that support Nitric Oxide production and blood flow. Whole beetroot retains far more fiber than strained juice.
- **Amla:** Rich natural Vitamin C & antioxidants.

### Side-by-Side Nutrition Comparison
| Roti Type | Fiber | Protein | Calories | Key Minerals |
| --- | --- | --- | --- | --- |
| Whole Wheat | 11.0g | 11.2g | 341 kcal | Iron, Magnesium |
| Bajra Roti | 11.5g | 10.9g | 348 kcal | Iron, Zinc |
| Jowar Roti | 10.2g | 9.9g | 334 kcal | Potassium, Iron |
| Ragi Roti | 11.2g | 7.2g | 320 kcal | High Calcium |

Note: Actual values depend on flour milling and home recipe.

### Cooking Method & Smart Indian Pairing
- **Deep Fried vs Low-Oil/Boiled:** Steamed or lightly sautéed aloo keeps calories controlled.
- Pair with **Moong Dal**, **Curd (Dahi)**, and palak sabzi for balanced protein & fiber.

[[BUY: Beetroot, Amla, Bajra Atta, Moong Dal]]`;

    const parsed = parseFoodScienceReply(sampleReply);

    // Cleaned text must not leak raw [[BUY: ...]] tag
    assert.ok(!parsed.cleanedText.includes('[[BUY:'));

    const headers = parsed.blocks.filter((b) => b.type === 'section_header');
    assert.equal(headers.length, 3);
    assert.equal(headers[0].kind, 'nutrient_science');
    assert.equal(headers[1].kind, 'comparison');
    assert.equal(headers[2].kind, 'cooking_pairing');

    const tables = parsed.blocks.filter((b) => b.type === 'table');
    assert.equal(tables.length, 1);
    assert.deepEqual(tables[0].headers, [
      'Roti Type',
      'Fiber',
      'Protein',
      'Calories',
      'Key Minerals',
    ]);
    assert.equal(tables[0].rows.length, 4);
    assert.equal(tables[0].rows[1][0], 'Bajra Roti');

    assert.ok(parsed.buySuggestions.length >= 4);
    assert.equal(parsed.buySuggestions[0].label, 'Beetroot');
    assert.equal(parsed.buySuggestions[1].label, 'Amla');
    assert.equal(parsed.buySuggestions[2].label, 'Bajra Atta');
  });

  it('auto-detects healthy Indian ingredients even without explicit [[BUY: ...]] tag', () => {
    const reply =
      'Chukandar (beetroot) aur kheera salad lunch ke saath lena digestion aur hydration support karta hai, aur subah 1 fresh amla Vitamin C deta hai.';
    const chips = extractSuggestedBuyIngredients(reply);
    const labels = chips.map((c) => c.label);
    assert.ok(labels.includes('Beetroot'));
    assert.ok(labels.includes('Amla'));
    assert.ok(labels.includes('Cucumber'));
  });

  it('splits inline **bold** and *italic* segments safely without HTML injection', () => {
    const segments = splitInlineBoldSegments(
      'Pair **Aloo** with **Moong Dal** & *values vary by recipe.*',
    );
    assert.deepEqual(segments, [
      { text: 'Pair ', bold: false },
      { text: 'Aloo', bold: true },
      { text: ' with ', bold: false },
      { text: 'Moong Dal', bold: true },
      { text: ' & ', bold: false },
      { text: 'values vary by recipe.', bold: false, italic: true },
    ]);
  });
});
