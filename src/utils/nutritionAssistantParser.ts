export interface AssistantQuickPrompt {
  id: string;
  label: string;
  prompt: string;
}

export const NUTRITION_ASSISTANT_QUICK_PROMPTS: AssistantQuickPrompt[] = [
  {
    id: 'beetroot_amla_cucumber',
    label: 'Beetroot juice, Amla & Cucumber ke fayde?',
    prompt:
      'Beetroot juice peene ke kya fayde hain? Amla aur cucumber khane se kya hota hai? Nutrient mechanism aur whole vs juice fiber bhi batayein.',
  },
  {
    id: 'roti_fiber_compare',
    label: 'Wheat vs Bajra vs Jowar vs Ragi roti fiber?',
    prompt:
      'Kaun si roti mein zyada fiber hota hai — Wheat, Bajra, Jowar ya Ragi? Side-by-side comparison table (Fiber, Protein, Calories, Key Minerals) ke saath samjhayein.',
  },
  {
    id: 'aloo_sabzi_cooking',
    label: 'Aloo ki sabzi khana theek hai?',
    prompt:
      'Aloo ki sabzi khana theek hai? Kaise banakar khayein — deep fried vs low-oil/boiled aur balanced Indian plate pairing (Dal, Dahi, Sabzi) ke saath batayein.',
  },
  {
    id: 'daily_habit_check',
    label: 'Meri aaj ki diet aur chai-water habit check karo',
    prompt:
      'Meri aaj ki diet, selected city, activity mode aur chai-water-sabzi habit check karo aur 3 practical healthy improvements batayein.',
  },
];

export type FoodScienceSectionKind =
  | 'nutrient_science'
  | 'comparison'
  | 'cooking_pairing'
  | 'habit_review'
  | 'general';

export type ParsedFoodScienceBlock =
  | {
      type: 'section_header';
      kind: FoodScienceSectionKind;
      title: string;
    }
  | {
      type: 'table';
      headers: string[];
      rows: string[][];
    }
  | {
      type: 'bullets';
      items: string[];
    }
  | {
      type: 'paragraph';
      text: string;
    };

export interface SuggestedBuyChip {
  label: string;
  buyQuery: string;
}

export interface ParsedFoodScienceMessage {
  cleanedText: string;
  blocks: ParsedFoodScienceBlock[];
  buySuggestions: SuggestedBuyChip[];
}

export interface InlineTextSegment {
  text: string;
  bold: boolean;
  italic?: boolean;
}

interface IngredientDetectionRule {
  label: string;
  buyQuery: string;
  patterns: RegExp[];
}

const HEALTHY_INDIAN_BUY_CATALOG: IngredientDetectionRule[] = [
  {
    label: 'Beetroot',
    buyQuery: 'Beetroot',
    patterns: [/\bbeetroot\b/i, /\bchukandar\b/i],
  },
  {
    label: 'Amla',
    buyQuery: 'Indian Gooseberry (Amla)',
    patterns: [/\bamla\b/i, /\bgooseberry\b/i],
  },
  {
    label: 'Cucumber',
    buyQuery: 'Cucumber',
    patterns: [/\bcucumber\b/i, /\bkheera\b/i, /\bkakdi\b/i],
  },
  {
    label: 'Bajra Atta',
    buyQuery: 'Bajra Roti',
    patterns: [/\bbajra\b/i, /\bpearl millet\b/i],
  },
  {
    label: 'Jowar Atta',
    buyQuery: 'Jowar Roti',
    patterns: [/\bjowar\b/i, /\bsorghum\b/i],
  },
  {
    label: 'Ragi Atta',
    buyQuery: 'Ragi',
    patterns: [/\bragi\b/i, /\bnachni\b/i, /\bfinger millet\b/i],
  },
  {
    label: 'Whole Wheat Atta',
    buyQuery: 'Whole Wheat Atta (Raw 100g)',
    patterns: [/\bwhole wheat\b/i, /\bwheat roti\b/i, /\bgehun\b/i, /\bwheat atta\b/i],
  },
  {
    label: 'Moong Dal',
    buyQuery: 'Moong Dal (Yellow Split)',
    patterns: [/\bmoong dal\b/i, /\bmoong\b/i],
  },
  {
    label: 'Toor Dal',
    buyQuery: 'Toor Dal (Arhar / Pigeon Pea)',
    patterns: [/\btoor dal\b/i, /\barhar\b/i],
  },
  {
    label: 'Curd (Dahi)',
    buyQuery: 'Curd',
    patterns: [/\bcurd\b/i, /\bdahi\b/i, /\bchaas\b/i, /\bbuttermilk\b/i],
  },
  {
    label: 'Spinach (Palak)',
    buyQuery: 'Spinach',
    patterns: [/\bspinach\b/i, /\bpalak\b/i],
  },
  {
    label: 'Bottle Gourd (Lauki)',
    buyQuery: 'Bottle Gourd',
    patterns: [/\blauki\b/i, /\bbottle gourd\b/i],
  },
  {
    label: 'Guava (Amrud)',
    buyQuery: 'Guava (Amrud / Amrood)',
    patterns: [/\bguava\b/i, /\bamrud\b/i, /\bamrood\b/i],
  },
  {
    label: 'Papaya',
    buyQuery: 'Papaya',
    patterns: [/\bpapaya\b/i, /\bpapita\b/i],
  },
  {
    label: 'Pomegranate',
    buyQuery: 'Pomegranate',
    patterns: [/\bpomegranate\b/i, /\banar\b/i],
  },
  {
    label: 'Carrot (Gajar)',
    buyQuery: 'Carrot',
    patterns: [/\bcarrot\b/i, /\bgajar\b/i],
  },
  {
    label: 'Soya Chunks',
    buyQuery: 'Soybeans (Soya Bean / Chunks)',
    patterns: [/\bsoya\b/i, /\bsoybean\b/i],
  },
  {
    label: 'Paneer',
    buyQuery: 'Malai Paneer (Cottage Cheese)',
    patterns: [/\bpaneer\b/i],
  },
  {
    label: 'Roasted Chana',
    buyQuery: 'Black Chickpeas (Kala Chana)',
    patterns: [/\bchana\b/i, /\bsattu\b/i, /\bchickpea\b/i],
  },
  {
    label: 'Makhana',
    buyQuery: 'Makhana',
    patterns: [/\bmakhana\b/i, /\bfox nut/i],
  },
  {
    label: 'Almonds',
    buyQuery: 'Almonds',
    patterns: [/\balmond/i, /\bbadam\b/i],
  },
  {
    label: 'Walnuts',
    buyQuery: 'Walnuts',
    patterns: [/\bwalnut/i, /\bakhrot\b/i],
  },
  {
    label: 'Oats',
    buyQuery: 'Oats',
    patterns: [/\boats\b/i],
  },
  {
    label: 'Poha',
    buyQuery: 'Poha',
    patterns: [/\bpoha\b/i],
  },
  {
    label: 'Coriander (Dhaniya)',
    buyQuery: 'Coriander',
    patterns: [/\bcoriander\b/i, /\bdhaniya\b/i],
  },
  {
    label: 'Ginger (Adrak)',
    buyQuery: 'Ginger',
    patterns: [/\bginger\b/i, /\badrak\b/i],
  },
  {
    label: 'Turmeric (Haldi)',
    buyQuery: 'Turmeric',
    patterns: [/\bturmeric\b/i, /\bhaldi\b/i],
  },
  {
    label: 'Sweet Potato',
    buyQuery: 'Sweet Potato',
    patterns: [/\bsweet potato\b/i, /\bshakarkand/i],
  },
  {
    label: 'Potato (Aloo)',
    buyQuery: 'Potato',
    patterns: [/\baloo\b/i, /\bpotato\b/i],
  },
  {
    label: 'Banana',
    buyQuery: 'Banana',
    patterns: [/\bbanana\b/i, /\bkela\b/i],
  },
  {
    label: 'Apple',
    buyQuery: 'Apple',
    patterns: [/\bapple\b/i, /\bseb\b/i],
  },
  {
    label: 'Toned Milk',
    buyQuery: 'Toned Milk',
    patterns: [/\btoned milk\b/i, /\bmilk\b/i, /\bdoodh\b/i],
  },
  {
    label: 'Flax & Chia Seeds',
    buyQuery: 'Flax Seeds',
    patterns: [/\bflax\b/i, /\bchia\b/i, /\balsi\b/i],
  },
  {
    label: 'Coconut Water',
    buyQuery: 'Coconut Water',
    patterns: [/\bcoconut water\b/i, /\bnariyal pani\b/i],
  },
];

function classifySectionKind(heading: string): FoodScienceSectionKind {
  const h = heading.toLowerCase();
  if (
    h.includes('nutrient') ||
    h.includes('mechanism') ||
    h.includes('science') ||
    h.includes('fayde') ||
    h.includes('benefit') ||
    h.includes('how it works')
  ) {
    return 'nutrient_science';
  }
  if (
    h.includes('compar') ||
    h.includes('vs') ||
    h.includes('table') ||
    h.includes('fiber') ||
    h.includes('roti')
  ) {
    return 'comparison';
  }
  if (
    h.includes('cook') ||
    h.includes('pair') ||
    h.includes('kaise') ||
    h.includes('plate') ||
    h.includes('fried') ||
    h.includes('preparation')
  ) {
    return 'cooking_pairing';
  }
  if (h.includes('habit') || h.includes('check') || h.includes('routine') || h.includes('today')) {
    return 'habit_review';
  }
  return 'general';
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function splitMarkdownTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

export function extractSuggestedBuyIngredients(rawText: string, maxItems = 5): SuggestedBuyChip[] {
  const results: SuggestedBuyChip[] = [];
  const seenLabels = new Set<string>();

  const pushUnique = (label: string, buyQuery: string) => {
    const cleanLabel = label.replace(/[*_`[\]]/g, '').trim().slice(0, 32);
    const cleanQuery = buyQuery.replace(/[*_`[\]]/g, '').trim().slice(0, 50);
    if (cleanLabel.length < 2) return;
    const key = cleanLabel.toLowerCase();
    if (seenLabels.has(key) || results.length >= maxItems) return;
    seenLabels.add(key);
    results.push({ label: cleanLabel, buyQuery: cleanQuery || cleanLabel });
  };

  // 1. Parse explicit [[BUY: item1, item2, ...]] markers emitted by the AI Assistant
  const buyTagRegex = /\[\[BUY:\s*([^\]]+)\]\]/gi;
  let match: RegExpExecArray | null = buyTagRegex.exec(rawText);
  while (match !== null) {
    const rawItems = match[1].split(/[,;|]/);
    for (const rawItem of rawItems) {
      const cleaned = rawItem.replace(/^[-•+\s]+/, '').trim();
      if (!cleaned) continue;
      // Match to canonical Encyclopedia query if available
      const catalogHit = HEALTHY_INDIAN_BUY_CATALOG.find((rule) =>
        rule.patterns.some((re) => re.test(cleaned)),
      );
      if (catalogHit) {
        pushUnique(cleaned.length <= 24 ? cleaned : catalogHit.label, catalogHit.buyQuery);
      } else {
        pushUnique(cleaned, cleaned);
      }
    }
    match = buyTagRegex.exec(rawText);
  }

  // 2. Auto-detect mentioned healthy Indian whole foods in the reply text
  const textWithoutBuyTag = rawText.replace(buyTagRegex, '');
  for (const rule of HEALTHY_INDIAN_BUY_CATALOG) {
    if (results.length >= maxItems) break;
    if (rule.patterns.some((re) => re.test(textWithoutBuyTag))) {
      // Avoid adding duplicate if an equivalent alias is already present
      const alreadyPresent = results.some((r) =>
        rule.patterns.some((re) => re.test(r.label) || re.test(r.buyQuery)),
      );
      if (!alreadyPresent) {
        pushUnique(rule.label, rule.buyQuery);
      }
    }
  }

  return results;
}

export function parseFoodScienceReply(rawText: string): ParsedFoodScienceMessage {
  const buySuggestions = extractSuggestedBuyIngredients(rawText, 5);
  const cleanedText = rawText
    .replace(/\[\[BUY:\s*[^\]]+\]\]/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const lines = cleanedText.split(/\r?\n/);
  const blocks: ParsedFoodScienceBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Markdown heading (## or ###)
    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      const title = headingMatch[1].replace(/\*\*/g, '').trim();
      blocks.push({
        type: 'section_header',
        kind: classifySectionKind(title),
        title,
      });
      i += 1;
      continue;
    }

    // Bold standalone section header line e.g. "**Cooking Method & Smart Pairing:**"
    const boldHeaderMatch = trimmed.match(/^\*\*([^*]{4,70}?):?\*\*:?$/);
    if (boldHeaderMatch) {
      const title = boldHeaderMatch[1].trim();
      blocks.push({
        type: 'section_header',
        kind: classifySectionKind(title),
        title,
      });
      i += 1;
      continue;
    }

    // Markdown pipe table (header row + separator row + 1+ data rows)
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const headers = splitMarkdownTableRow(trimmed).map((h) => h.replace(/\*\*/g, '').trim());
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!rowLine || !rowLine.includes('|')) break;
        const cells = splitMarkdownTableRow(rowLine).map((c) => c.replace(/\*\*/g, '').trim());
        if (cells.length >= 2) {
          // Pad or trim cells to match headers length cleanly
          const normalizedRow = headers.map((_, colIdx) => cells[colIdx] ?? '—');
          rows.push(normalizedRow);
        }
        i += 1;
      }
      if (headers.length >= 2 && rows.length > 0) {
        blocks.push({ type: 'table', headers, rows });
      }
      continue;
    }

    // Bullet list items (-, *, •, or numbered 1.)
    if (/^(?:[-*•]|\d+\.)\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const bLine = lines[i].trim();
        const bMatch = bLine.match(/^(?:[-*•]|\d+\.)\s+(.+)$/);
        if (!bMatch) break;
        items.push(bMatch[1].trim());
        i += 1;
      }
      if (items.length > 0) {
        blocks.push({ type: 'bullets', items });
      }
      continue;
    }

    // Regular paragraph (merge consecutive plain lines until blank/heading/bullet/table)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^#{1,4}\s+/.test(next) ||
        /^(?:[-*•]|\d+\.)\s+/.test(next) ||
        /^\*\*[^*]{4,70}?:?\*\*:?$/.test(next) ||
        (next.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push({
      type: 'paragraph',
      text: paraLines.join(' '),
    });
  }

  return {
    cleanedText,
    blocks,
    buySuggestions,
  };
}

export function splitInlineBoldSegments(text: string): InlineTextSegment[] {
  const segments: InlineTextSegment[] = [];
  const regex = /\*\*([^*]+)\*\*|\*([^*\n]+)\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = regex.exec(text);

  while (match !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), bold: false });
    }
    if (match[1] !== undefined) {
      segments.push({ text: match[1], bold: true });
    } else if (match[2] !== undefined) {
      segments.push({ text: match[2], bold: false, italic: true });
    }
    lastIndex = regex.lastIndex;
    match = regex.exec(text);
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), bold: false });
  }

  return segments.length > 0 ? segments : [{ text, bold: false }];
}
