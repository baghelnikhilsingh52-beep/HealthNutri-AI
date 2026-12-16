import { useState } from 'react';

export const BRAND_LOGO_SRC = '/assets/aistudio/ai_wellness_thali_icon_b37679_d123742b.png';

let cachedLogoDataUrl: string | null = null;

/**
 * Loads the official HealthNutri AI logo as a PNG data URL in the browser
 * so jsPDF reports embed the exact same brand emblem.
 */
export async function loadBrandLogoDataUrl(): Promise<string | null> {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        cachedLogoDataUrl = canvas.toDataURL('image/png');
        resolve(cachedLogoDataUrl);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = BRAND_LOGO_SRC;
  });
}

interface BrandLogoProps {
  variant?: 'hero' | 'header' | 'compact' | 'svg';
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark' | 'gold';
  showWordmark?: boolean;
}

/**
 * Fallback vector emblem used only if the official PNG logo fails to load.
 */
export function HealthNutriSvgMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Circular plate arc in deep charcoal */}
      <path
        d="M32.5 22.5C31.3 28.8 25.8 33.5 19.2 33.5C11.8 33.5 5.8 27.5 5.8 20C5.8 13.3 10.6 7.7 17 6.7"
        stroke="#18181B"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Inner subtle bowl rim curve */}
      <path
        d="M11.2 22.8C12.5 26.2 15.7 28.5 19.5 28.5C23.6 28.5 27.1 25.8 28.1 22"
        stroke="#18181B"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      {/* Fresh geometric emerald leaf */}
      <path
        d="M21 22.5C21 14.5 26.5 9.2 34 8.5C33.4 16 28.6 22.5 21 22.5Z"
        fill="#10B981"
      />
      {/* Leaf central vein */}
      <path
        d="M21.8 21.8C24.8 18.2 28.2 14.8 32 11.2"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Modern AI intelligence dot */}
      <circle cx="15.5" cy="14.5" r="2.7" fill="#D97706" />
    </svg>
  );
}

export function BrandLogo({
  variant = 'header',
  size = 'md',
  tone = 'light',
  showWordmark = true,
}: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const handleImgRef = (el: HTMLImageElement | null) => {
    if (el && el.complete && el.naturalWidth > 0 && !imgLoaded) {
      setImgLoaded(true);
    }
  };

  const wordmarkTextClass =
    tone === 'dark' || tone === 'gold' ? 'text-[#FAF6EE]' : 'text-[#111111]';
  const aiAccentClass =
    tone === 'gold'
      ? 'text-[#E6C86E]'
      : tone === 'dark'
        ? 'text-[#34D399]'
        : 'text-[#10B981]';

  if (variant === 'hero') {
    return (
      <div className="flex flex-col items-center gap-2.5">
        <div className="relative w-16 h-16 rounded-[20px] bg-[#ECFDF5] p-1 shadow-[0_10px_28px_rgba(17,17,17,0.08)] border border-[#10B981]/30 overflow-hidden flex items-center justify-center">
          <HealthNutriSvgMark className="w-10 h-10" />
          {!imgError && (
            <img
              ref={handleImgRef}
              src={BRAND_LOGO_SRC}
              alt="HealthNutri AI official logo"
              referrerPolicy="no-referrer"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className={`absolute inset-0 w-full h-full object-cover rounded-[16px] transition-opacity duration-200 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>
        {showWordmark && (
          <div className="flex items-center gap-1.5">
            <span className={`font-display font-bold text-[18px] tracking-tight ${wordmarkTextClass}`}>
              HealthNutri <span className={aiAccentClass}>AI</span>
            </span>
          </div>
        )}
      </div>
    );
  }

  const dim =
    size === 'sm'
      ? 'w-8 h-8 rounded-[10px]'
      : size === 'lg'
        ? 'w-12 h-12 rounded-[15px]'
        : 'w-10 h-10 rounded-[13px]';

  const frameClass =
    tone === 'gold'
      ? `${dim} relative p-[1.5px] bg-gradient-to-br from-[#F3DF9A] via-[#D4AF37] to-[#7D631C] shadow-[0_6px_20px_rgba(212,175,55,0.22)] overflow-hidden flex items-center justify-center shrink-0`
      : tone === 'dark'
        ? `${dim} relative bg-[#ECFDF5] p-0.5 shadow-[0_0_16px_rgba(16,185,129,0.35)] border border-white/25 overflow-hidden flex items-center justify-center shrink-0`
        : `${dim} relative bg-[#ECFDF5] p-0.5 shadow-[0_4px_14px_rgba(17,24,39,0.08)] border border-[#10B981]/35 overflow-hidden flex items-center justify-center shrink-0`;

  const svgSizeClass =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-7 h-7' : 'w-6 h-6';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <div className={frameClass}>
        <HealthNutriSvgMark className={svgSizeClass} />
        {variant !== 'svg' && !imgError && (
          <img
            ref={handleImgRef}
            src={BRAND_LOGO_SRC}
            alt="HealthNutri AI logo"
            referrerPolicy="no-referrer"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
            className={`absolute inset-0 w-full h-full object-cover ${
              size === 'sm' ? 'rounded-[8px]' : 'rounded-[10px]'
            } transition-opacity duration-200 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
          />
        )}
      </div>
      {showWordmark && (
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span
            className={`font-display font-bold ${
              size === 'sm' ? 'text-[16px]' : 'text-[17px]'
            } tracking-tight ${wordmarkTextClass}`}
          >
            HealthNutri <span className={aiAccentClass}>AI</span>
          </span>
        </div>
      )}
    </div>
  );
}
