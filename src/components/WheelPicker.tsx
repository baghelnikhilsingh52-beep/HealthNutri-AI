import { useEffect, useRef } from 'react';

interface WheelPickerProps<T extends string | number> {
  items: T[];
  value: T;
  onChange: (value: T) => void;
  formatItem?: (item: T) => string;
  label: string;
  compact?: boolean;
}

const ITEM_HEIGHT = 48;

export function WheelPicker<T extends string | number>({
  items,
  value,
  onChange,
  formatItem,
  label,
  compact = false,
}: WheelPickerProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const isProgrammaticRef = useRef(false);

  const selectedIndex = Math.max(0, items.indexOf(value));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 4) {
      isProgrammaticRef.current = true;
      el.scrollTo({ top: targetTop, behavior: 'smooth' });
      window.setTimeout(() => {
        isProgrammaticRef.current = false;
      }, 220);
    }
  }, [selectedIndex]);

  const handleScroll = () => {
    if (isProgrammaticRef.current) return;
    if (scrollTimerRef.current) {
      window.clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(() => {
      const el = containerRef.current;
      if (!el) return;
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
      const clamped = Math.max(0, Math.min(items.length - 1, idx));
      if (items[clamped] !== undefined && items[clamped] !== value) {
        onChange(items[clamped]);
      }
    }, 70);
  };

  const stepBy = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(items.length - 1, selectedIndex + delta));
    onChange(items[nextIdx]);
  };

  return (
    <div
      className="relative flex flex-col items-center w-full select-none"
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          stepBy(-1);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          stepBy(1);
        }
      }}
    >
      {/* Center selection window */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1 top-1/2 -translate-y-1/2 h-12 rounded-2xl bg-white border border-black/[0.08] shadow-[0_4px_16px_rgba(17,17,17,0.05)]"
      />

      {/* Top/Bottom soft fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#F8F9FA] via-[#F8F9FA]/80 to-transparent z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#F8F9FA] via-[#F8F9FA]/80 to-transparent z-10"
      />

      <div
        ref={containerRef}
        role="listbox"
        aria-label={label}
        tabIndex={0}
        onScroll={handleScroll}
        className="relative z-20 h-[240px] w-full overflow-y-auto snap-y snap-mandatory no-scrollbar py-[96px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]/20 rounded-2xl"
      >
        {items.map((item) => {
          const isSelected = item === value;
          const display = formatItem ? formatItem(item) : String(item);
          return (
            <button
              key={String(item)}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => onChange(item)}
              className={`h-12 w-full flex items-center justify-center snap-center font-display tabular-nums transition-all duration-150 ${
                compact ? 'text-[18px]' : 'text-[22px]'
              } ${
                isSelected
                  ? 'font-bold text-[#111111] scale-100'
                  : 'font-medium text-[#71717A] opacity-55 hover:opacity-80 scale-95'
              }`}
            >
              {display}
            </button>
          );
        })}
      </div>
    </div>
  );
}
