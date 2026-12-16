import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

interface OptionCardProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  selected: boolean;
  onClick: () => void;
  multi?: boolean;
  compact?: boolean;
}

export function OptionCard({
  title,
  description,
  icon,
  selected,
  onClick,
  multi = false,
  compact = false,
}: OptionCardProps) {
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={onClick}
      className={`w-full text-left flex items-center justify-between gap-3 rounded-[20px] transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]/30 active:scale-[0.99] ${
        compact ? 'px-4 py-3.5 min-h-[56px]' : 'px-4 py-4 min-h-[64px]'
      } ${
        selected
          ? 'bg-white border-2 border-[#18181B] shadow-[0_8px_24px_rgba(17,17,17,0.07)]'
          : 'bg-white border border-black/[0.07] shadow-[0_2px_10px_rgba(17,17,17,0.03)] hover:border-black/20'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        {icon && (
          <span
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              selected
                ? 'bg-[#18181B] text-white'
                : 'bg-[#F3F4F6] text-[#18181B]'
            }`}
          >
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <span className="block font-semibold text-[15px] leading-snug text-[#111111]">
            {title}
          </span>
          {description && (
            <span className="block text-[13px] leading-snug text-[#5F5E62] mt-0.5">
              {description}
            </span>
          )}
        </div>
      </div>

      <span
        aria-hidden="true"
        className={`w-5 h-5 ${multi ? 'rounded-md' : 'rounded-full'} flex items-center justify-center shrink-0 transition-colors ${
          selected
            ? 'bg-[#18181B] text-white border-2 border-[#18181B]'
            : 'border-2 border-[#D4D4D8] bg-white'
        }`}
      >
        {selected && <Check className="w-3.5 h-3.5 stroke-[2.8]" />}
      </span>
    </button>
  );
}
