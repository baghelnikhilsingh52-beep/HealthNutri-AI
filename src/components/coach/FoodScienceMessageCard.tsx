import { useMemo } from 'react';
import {
  Activity,
  Check,
  FlaskConical,
  Plus,
  Scale,
  ShoppingBag,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  parseFoodScienceReply,
  splitInlineBoldSegments,
  type FoodScienceSectionKind,
  type SuggestedBuyChip,
} from '../../utils/nutritionAssistantParser';

interface FoodScienceMessageCardProps {
  messageId: string;
  text: string;
  isWelcome?: boolean;
  addedBuyKeys: Record<string, boolean>;
  onBuyIngredient: (messageId: string, chip: SuggestedBuyChip) => void;
}

function SectionBadgeIcon({ kind }: { kind: FoodScienceSectionKind }) {
  switch (kind) {
    case 'nutrient_science':
      return <FlaskConical className="w-3.5 h-3.5 text-[#059669] shrink-0" />;
    case 'comparison':
      return <Scale className="w-3.5 h-3.5 text-[#059669] shrink-0" />;
    case 'cooking_pairing':
      return <Utensils className="w-3.5 h-3.5 text-[#B45309] shrink-0" />;
    case 'habit_review':
      return <Activity className="w-3.5 h-3.5 text-[#059669] shrink-0" />;
    default:
      return <Sparkles className="w-3.5 h-3.5 text-[#059669] shrink-0" />;
  }
}

function RichInlineText({ text }: { text: string }) {
  const segments = splitInlineBoldSegments(text);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.bold ? (
          <strong key={idx} className="font-bold text-[#111827]">
            {seg.text}
          </strong>
        ) : seg.italic ? (
          <em key={idx} className="italic text-[#4B5563]">
            {seg.text}
          </em>
        ) : (
          <span key={idx}>{seg.text}</span>
        ),
      )}
    </>
  );
}

export function FoodScienceMessageCard({
  messageId,
  text,
  isWelcome = false,
  addedBuyKeys,
  onBuyIngredient,
}: FoodScienceMessageCardProps) {
  const parsed = useMemo(() => parseFoodScienceReply(text), [text]);

  return (
    <div className="space-y-2.5" data-testid={`food-science-card-${messageId}`}>
      {parsed.blocks.map((block, idx) => {
        if (block.type === 'section_header') {
          const isCooking = block.kind === 'cooking_pairing';
          return (
            <div
              key={idx}
              className={`flex items-center gap-1.5 rounded-[12px] px-2.5 py-1.5 border ${
                isCooking
                  ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                  : 'bg-[#F8F9FA] border-[#E5E7EB] text-[#111827]'
              }`}
            >
              <SectionBadgeIcon kind={block.kind} />
              <span className="text-[12px] font-extrabold leading-snug tracking-tight">
                {block.title}
              </span>
            </div>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={idx}
              data-testid="food-science-comparison-table"
              className="rounded-[14px] border border-[#E5E7EB] bg-[#F8F9FA] overflow-x-auto"
            >
              <table className="w-full text-left border-collapse text-[11px] tabular-nums">
                <thead>
                  <tr className="bg-white border-b border-[#E5E7EB]">
                    {block.headers.map((header, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-2.5 py-2 font-extrabold text-[#111827] whitespace-nowrap"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white/80">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#ECFDF5]/40 transition-colors">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-2.5 py-2 leading-snug ${
                            cIdx === 0
                              ? 'font-bold text-[#111827] whitespace-nowrap'
                              : 'text-[#374151]'
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'bullets') {
          return (
            <ul key={idx} className="space-y-1.5 pl-0.5">
              {block.items.map((item, bIdx) => (
                <li
                  key={bIdx}
                  className="text-[13px] text-[#374151] leading-relaxed flex items-start gap-2"
                >
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0 mt-[7px]"
                  />
                  <span>
                    <RichInlineText text={item} />
                  </span>
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={idx} className="text-[13px] text-[#374151] leading-relaxed">
            <RichInlineText text={block.text} />
          </p>
        );
      })}

      {/* 1-Tap Smart Buy List Chips for Healthy Ingredients Mentioned */}
      {!isWelcome && parsed.buySuggestions.length > 0 && (
        <div
          className="pt-2 border-t border-[#E5E7EB] space-y-1.5"
          data-testid="assistant-buy-chips"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] flex items-center gap-1">
            <ShoppingBag className="w-3 h-3 text-[#059669]" />
            <span>1-Tap Add to Smart Buy List</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {parsed.buySuggestions.map((chip) => {
              const key = `${messageId}_${chip.label}`;
              const isAdded = Boolean(addedBuyKeys[key]);
              return (
                <button
                  key={key}
                  type="button"
                  data-testid={`assistant-buy-chip-${chip.label.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`}
                  onClick={() => onBuyIngredient(messageId, chip)}
                  className={`h-7 px-2.5 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 transition-all ${
                    isAdded
                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                      : 'bg-white border-[#E5E7EB] text-[#111827] hover:border-[#111827] hover:bg-[#F8F9FA]'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-3 h-3 shrink-0" />
                      <span>Added {chip.label}</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3 h-3 text-[#059669] shrink-0" />
                      <span>Buy {chip.label}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
