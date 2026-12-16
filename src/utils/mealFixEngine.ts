import {
  ICMR_INDIAN_FOOD_CATALOG,
  type CookingStyle,
  type ScannedFoodItem,
} from './icmrNutritionEngine.ts';

export interface PackagedBarcodeProduct {
  barcode: string;
  brand: string;
  productName: string;
  servingLabel: string;
  item: Omit<ScannedFoodItem, 'id'>;
}

/**
 * Calibrated Indian packaged food barcode reference catalog (FSSAI / label verified per serving).
 */
export const INDIAN_BARCODE_CATALOG: PackagedBarcodeProduct[] = [
  {
    barcode: '8901262010016',
    brand: 'Amul',
    productName: 'Amul Taaza Toned Milk (200ml)',
    servingLabel: '1 glass (200ml)',
    item: {
      category: 'Dairy',
      name: 'Amul Taaza Toned Milk',
      unitLabel: 'cup',
      baseGrams: 200,
      quantity: 1,
      portionSize: 'medium',
      cookingStyle: 'low_oil',
      baselineCookingStyle: 'low_oil',
      baseNutrients: {
        calories: 118,
        protein: 6.0,
        carbs: 9.4,
        fats: 6.0,
        fiber: 0,
        sugar: 9.4,
        calciumMg: 240,
        ironMg: 0.2,
        potassiumMg: 290,
        sodiumMg: 95,
      },
    },
  },
  {
    barcode: '8901088136211',
    brand: 'Saffola',
    productName: 'Saffola Masala Oats Classic (40g)',
    servingLabel: '1 bowl (40g dry)',
    item: {
      category: 'Snack',
      name: 'Saffola Masala Oats',
      unitLabel: 'bowl',
      baseGrams: 40,
      quantity: 1,
      portionSize: 'medium',
      cookingStyle: 'low_oil',
      baselineCookingStyle: 'low_oil',
      baseNutrients: {
        calories: 152,
        protein: 4.8,
        carbs: 26.8,
        fats: 2.8,
        fiber: 3.6,
        sugar: 1.4,
        calciumMg: 28,
        ironMg: 1.8,
        potassiumMg: 165,
        sodiumMg: 480,
      },
    },
  },
  {
    barcode: '8908011579012',
    brand: 'Pintola',
    productName: 'Pintola High Protein Peanut Butter (32g)',
    servingLabel: '2 tbsp (32g)',
    item: {
      category: 'Protein',
      name: 'High Protein Peanut Butter',
      unitLabel: 'cup',
      baseGrams: 32,
      quantity: 1,
      portionSize: 'medium',
      cookingStyle: 'low_oil',
      baselineCookingStyle: 'low_oil',
      baseNutrients: {
        calories: 196,
        protein: 9.6,
        carbs: 6.0,
        fats: 15.0,
        fiber: 2.6,
        sugar: 1.2,
        calciumMg: 20,
        ironMg: 0.9,
        potassiumMg: 210,
        sodiumMg: 85,
      },
    },
  },
  {
    barcode: '8901262150125',
    brand: 'Amul',
    productName: 'Amul Fresh Malai Paneer (100g)',
    servingLabel: '100g block',
    item: {
      category: 'Protein',
      name: 'Amul Fresh Paneer (100g)',
      unitLabel: 'katori',
      baseGrams: 100,
      quantity: 1,
      portionSize: 'medium',
      cookingStyle: 'low_oil',
      baselineCookingStyle: 'low_oil',
      baseNutrients: {
        calories: 296,
        protein: 20.0,
        carbs: 4.5,
        fats: 22.0,
        fiber: 0,
        sugar: 2.0,
        calciumMg: 480,
        ironMg: 0.4,
        potassiumMg: 140,
        sodiumMg: 38,
      },
    },
  },
];

export type IndianBarcodeProduct = PackagedBarcodeProduct;

export function lookupIndianBarcode(codeOrQuery: string): PackagedBarcodeProduct | null {
  const raw = codeOrQuery.trim().toLowerCase();
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 6) {
    const exact = INDIAN_BARCODE_CATALOG.find((p) => p.barcode === digits);
    if (exact) return exact;
  }
  if (/[a-z]/i.test(raw)) {
    return (
      INDIAN_BARCODE_CATALOG.find(
        (p) =>
          p.brand.toLowerCase().includes(raw) ||
          p.productName.toLowerCase().includes(raw),
      ) ?? null
    );
  }
  return null;
}

export interface FixResultsOutcome {
  items: ScannedFoodItem[];
  appliedSummary: string;
  summary: string;
  changed: boolean;
}

const KEYWORD_TO_CATALOG_MATCH: Array<{ pattern: RegExp; nameMatch: RegExp }> = [
  { pattern: /\b(roti|rotis|chapati|chapatis|phulka|phulkas)\b/i, nameMatch: /roti/i },
  { pattern: /\b(moong\s*dal|dal|daal|lentil)\b/i, nameMatch: /moong\s*dal|dal/i },
  { pattern: /\b(aloo|potato|sabzi|sabji)\b/i, nameMatch: /aloo\s*sabzi|sabzi/i },
  { pattern: /\b(curd|dahi|yogurt|raita)\b/i, nameMatch: /curd|dahi/i },
  { pattern: /\b(salad|cucumber|kachumber)\b/i, nameMatch: /salad/i },
  { pattern: /\b(rice|chawal|steamed\s*rice)\b/i, nameMatch: /rice/i },
  { pattern: /\b(paneer|bhurji)\b/i, nameMatch: /paneer/i },
  { pattern: /\b(poha)\b/i, nameMatch: /poha/i },
  { pattern: /\b(egg|eggs|boiled\s*egg)\b/i, nameMatch: /egg/i },
  { pattern: /\b(chai|tea)\b/i, nameMatch: /chai/i },
];

/**
 * Deterministic natural-language "+ Fix Results" interpreter for Indian meals.
 * Handles cooking style overrides ("cooked in ghee, not oil"), adding items ("add 1 katori curd"),
 * removing items ("no salad"), and quantity overrides ("only 2 rotis").
 */
export function applyNaturalLanguageFix(
  currentItems: ScannedFoodItem[],
  instruction: string,
): FixResultsOutcome {
  const text = instruction.trim();
  if (!text) {
    return {
      items: currentItems,
      appliedSummary: 'No changes specified.',
      summary: 'No changes specified.',
      changed: false,
    };
  }

  let next = currentItems.map((it) => ({ ...it }));
  const changes: string[] = [];

  // 1. Cooking style override detection
  let targetStyle: CookingStyle | null = null;
  if (
    /\b(ghee|desi\s*ghee|butter|makkhan)\b/i.test(text) &&
    !/\b(no\s+ghee|without\s+ghee)\b/i.test(text)
  ) {
    targetStyle = 'with_ghee';
  } else if (/\b(deep\s*fried|fried|poori|pakora|crispy)\b/i.test(text)) {
    targetStyle = 'deep_fried';
  } else if (
    /\b(low\s*oil|no\s*oil|without\s*oil|oil\s*free|steamed|boiled|dry\s*roti|without\s*ghee|no\s*ghee)\b/i.test(
      text,
    )
  ) {
    targetStyle = 'low_oil';
  } else if (/\b(medium\s*oil|home\s*style|normal\s*oil)\b/i.test(text)) {
    targetStyle = 'medium_oil';
  }

  if (targetStyle) {
    const specificMatches = KEYWORD_TO_CATALOG_MATCH.filter((m) => m.pattern.test(text));
    const applyToSpecific =
      specificMatches.length > 0 && !/\b(all|everything|whole\s*meal|thali|it\s+was)\b/i.test(text);

    next = next.map((item) => {
      if (item.category === 'Salad' || item.category === 'Dairy') {
        return item;
      }
      if (applyToSpecific) {
        const matchesThis = specificMatches.some(
          (m) => m.pattern.test(item.name) || m.pattern.test(item.category),
        );
        if (!matchesThis) return item;
      }
      return { ...item, cookingStyle: targetStyle! };
    });

    const styleReadable =
      targetStyle === 'with_ghee'
        ? 'With Ghee'
        : targetStyle === 'deep_fried'
          ? 'Deep Fried'
          : targetStyle === 'low_oil'
            ? 'Low Oil'
            : 'Medium Oil';
    changes.push(`Updated cooking style to ${styleReadable}`);
  }

  // 2. Remove item detection ("remove salad", "no curd", "without rice")
  if (/\b(remove|delete|no|without|drop)\b/i.test(text)) {
    for (const entry of KEYWORD_TO_CATALOG_MATCH) {
      const removeRe = new RegExp(
        `\\b(remove|delete|no|without|drop)\\s+(?:the\\s+)?(?:\\d+\\s+)?(?:katori\\s+|bowl\\s+|plate\\s+)?${entry.pattern.source}`,
        'i',
      );
      if (removeRe.test(text)) {
        const beforeLen = next.length;
        next = next.filter(
          (it) => !entry.pattern.test(it.name) && !entry.pattern.test(it.category),
        );
        if (next.length < beforeLen) {
          const catItem = ICMR_INDIAN_FOOD_CATALOG.find((c) => entry.nameMatch.test(c.name));
          changes.push(`Removed ${catItem?.name ?? 'item'}`);
        }
      }
    }
  }

  // 3. Add item detection ("add 1 katori curd", "add 2 boiled eggs", "include paneer")
  if (/\b(add|plus|include|extra|with\s+1|with\s+2)\b/i.test(text)) {
    const qtyMatch = text.match(/\b(add|plus|include|extra|with)\s+(\d+)\b/i);
    const addQty = qtyMatch ? Math.max(1, Math.min(8, parseInt(qtyMatch[2], 10))) : 1;

    for (const entry of KEYWORD_TO_CATALOG_MATCH) {
      if (entry.pattern.test(text)) {
        const catalogItem = ICMR_INDIAN_FOOD_CATALOG.find((c) => entry.nameMatch.test(c.name));
        if (!catalogItem) continue;
        const existingIdx = next.findIndex(
          (it) => entry.nameMatch.test(it.name) || entry.pattern.test(it.name),
        );
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: Math.min(10, next[existingIdx].quantity + addQty),
          };
          changes.push(`Added +${addQty} ${catalogItem.name}`);
        } else {
          next.push({
            id: `fix_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            category: catalogItem.category,
            name: catalogItem.name,
            unitLabel: catalogItem.unitLabel,
            baseGrams: catalogItem.baseGrams,
            quantity: addQty,
            portionSize: 'medium',
            cookingStyle: catalogItem.baselineCookingStyle,
            baselineCookingStyle: catalogItem.baselineCookingStyle,
            baseNutrients: { ...catalogItem.baseNutrients },
          });
          changes.push(`Added ${addQty}x ${catalogItem.name}`);
        }
      }
    }
  } else {
    // 4. Direct quantity override ("only 2 rotis", "4 rotis", "2 katori dal")
    for (const entry of KEYWORD_TO_CATALOG_MATCH) {
      const qtyRegex = new RegExp(
        `\\b(\\d+)\\s*(?:x\\s*)?(?:katori\\s+|bowls?\\s+|plates?\\s+|cups?\\s+)?${entry.pattern.source}`,
        'i',
      );
      const match = text.match(qtyRegex);
      if (match) {
        const desiredQty = Math.max(1, Math.min(10, parseInt(match[1], 10)));
        const idx = next.findIndex(
          (it) => entry.pattern.test(it.name) || entry.pattern.test(it.category),
        );
        if (idx >= 0 && next[idx].quantity !== desiredQty) {
          next[idx] = { ...next[idx], quantity: desiredQty };
          changes.push(`Updated ${next[idx].name} to ${desiredQty}`);
        }
      }
    }
  }

  // 5. Portion size override ("large portion", "small bowl")
  if (/\b(large|big|heavy)\b/i.test(text)) {
    next = next.map((it) => ({ ...it, portionSize: 'large' }));
    changes.push('Scaled portions to Large');
  } else if (/\b(small|light|half)\b/i.test(text)) {
    next = next.map((it) => ({ ...it, portionSize: 'small' }));
    changes.push('Scaled portions to Small');
  }

  if (changes.length === 0) {
    const tip =
      'Tip: Try specific phrases like "Cooked in ghee, not oil", "Add 1 katori curd", or "Only 2 rotis".';
    return {
      items: next,
      appliedSummary: tip,
      summary: tip,
      changed: false,
    };
  }

  const joined = changes.join(' · ');
  return {
    items: next,
    appliedSummary: joined,
    summary: joined,
    changed: true,
  };
}
