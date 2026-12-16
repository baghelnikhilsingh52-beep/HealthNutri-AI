import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Camera, Sparkles, Target } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import {
  BRAND_VIDEO_SRC,
  getActiveShowcasePhaseIndex,
  getTrimmedProgress,
  shouldLoopBrandVideo,
  SHOWCASE_PHASES,
} from '../../utils/welcomeShowcase';

interface LuxuryWelcomeShowcaseProps {
  onGetStarted: () => void;
  onSignIn: () => void;
}

const PHASE_ICONS = [Camera, Sparkles, Target] as const;

export function LuxuryWelcomeShowcase({
  onGetStarted,
  onSignIn,
}: LuxuryWelcomeShowcaseProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    // Enforce silent, zero-volume autoplay for quiet luxury presentation
    el.muted = true;
    el.defaultMuted = true;
    el.volume = 0;

    const attemptPlay = () => {
      el.muted = true;
      el.volume = 0;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Browsers in strict power-save or headless modes may defer autoplay until interaction
        });
      }
    };

    attemptPlay();
    el.addEventListener('loadeddata', attemptPlay);
    return () => {
      el.removeEventListener('loadeddata', attemptPlay);
    };
  }, []);

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el) return;

    if (shouldLoopBrandVideo(el.currentTime)) {
      el.currentTime = 0;
      setCurrentTime(0);
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
      return;
    }

    setCurrentTime(el.currentTime);
  };

  const handleEnded = () => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    setCurrentTime(0);
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  };

  const handleVolumeChange = () => {
    const el = videoRef.current;
    if (!el) return;
    if (!el.muted || el.volume !== 0) {
      el.muted = true;
      el.volume = 0;
    }
  };

  const handleJumpToPhase = (startSec: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = startSec;
    setCurrentTime(startSec);
    el.muted = true;
    el.volume = 0;
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  };

  const activePhaseIdx = getActiveShowcasePhaseIndex(currentTime);
  const progressRatio = getTrimmedProgress(currentTime);

  return (
    <div
      data-testid="luxury-welcome-showcase"
      className="min-h-screen sm:min-h-[calc(100vh-2rem)] relative overflow-hidden flex flex-col justify-between px-5 pt-5 pb-6 text-[#FAF6EE]"
      style={{
        backgroundColor: '#061812',
        backgroundImage:
          'radial-gradient(ellipse 80% 42% at 50% 24%, rgba(212, 175, 55, 0.16), transparent 68%), radial-gradient(ellipse 90% 50% at 50% 0%, rgba(16, 185, 129, 0.14), transparent 62%), linear-gradient(180deg, #071E16 0%, #061812 46%, #04110D 100%)',
      }}
    >
      {/* Subtle architectural gold hairline frame accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-3 bottom-3 rounded-[26px] border border-[#D4AF37]/[0.12]"
      />

      {/* Luxury Brand Header */}
      <header className="relative z-10 flex items-center justify-between pt-1">
        <div className="flex items-center gap-2.5">
          <BrandLogo variant="header" size="sm" tone="gold" showWordmark={false} />
          <div className="leading-tight">
            <p className="font-display font-bold text-[16px] tracking-tight text-[#FAF6EE]">
              HealthNutri <span className="text-[#E6C86E]">AI</span>
            </p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37]/80 font-medium">
              Indian Food Intelligence
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignIn}
          className="px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-[#D4AF37]/30 text-[12px] font-semibold text-[#F5E7B8] hover:bg-white/[0.11] transition-colors"
        >
          Sign In
        </button>
      </header>

      {/* Center 9:16 Luxury Video Showcase Frame */}
      <section className="relative z-10 flex flex-col items-center my-3.5">
        <div className="relative">
          {/* Champagne Gold Ambient Aura */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-3 rounded-[34px] opacity-65 blur-2xl"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(212, 175, 55, 0.34), rgba(16, 185, 129, 0.14) 55%, transparent 78%)',
            }}
          />

          {/* 9:16 Sleek Beveled Gold Showcase Frame */}
          <div className="relative w-[224px] aspect-[9/16] rounded-[28px] p-[1.5px] bg-gradient-to-b from-[#F3DF9A]/75 via-[#D4AF37]/35 to-[#D4AF37]/65 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <div className="relative w-full h-full rounded-[26.5px] overflow-hidden bg-[#04110D]">
              <video
                ref={videoRef}
                data-testid="brand-showcase-video"
                src={BRAND_VIDEO_SRC}
                autoPlay
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                controlsList="nodownload noplaybackrate noremoteplayback"
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleEnded}
                onVolumeChange={handleVolumeChange}
                aria-label="HealthNutri AI Indian nutrition luxury showcase film"
                className="w-full h-full object-cover pointer-events-none select-none"
              />

              {/* Subtle Top & Bottom Cinematic Vignette */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061812]/80 via-transparent to-[#061812]/25"
              />

              {/* Minimal Luxury Bottom Overlay & Live Trimmed Progress Line */}
              <div className="pointer-events-none absolute inset-x-3 bottom-3 space-y-2">
                <p className="text-center font-display text-[12px] font-semibold tracking-wide text-[#FAF6EE]/95 drop-shadow">
                  {SHOWCASE_PHASES[activePhaseIdx]?.title}
                </p>
                <div className="h-[2.5px] w-full rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F3DF9A] via-[#D4AF37] to-[#10B981] transition-[width] duration-200"
                    style={{ width: `${Math.max(4, Math.round(progressRatio * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Synchronized Glassmorphism Value Pills */}
      <section aria-label="Brand showcase highlights" className="relative z-10 space-y-2 mb-4">
        {SHOWCASE_PHASES.map((phase, idx) => {
          const Icon = PHASE_ICONS[idx];
          const isActive = idx === activePhaseIdx;
          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => handleJumpToPhase(phase.startSec)}
              aria-pressed={isActive}
              className={`w-full text-left rounded-[18px] px-3.5 py-2.5 backdrop-blur-md transition-all flex items-center gap-3 border ${
                isActive
                  ? 'bg-[#0F2F23]/80 border-[#D4AF37]/70 shadow-[0_8px_24px_rgba(212,175,55,0.14)]'
                  : 'bg-white/[0.04] border-[#D4AF37]/18 hover:bg-white/[0.08]'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                  isActive
                    ? 'bg-[#D4AF37]/20 border-[#D4AF37]/65 text-[#F3DF9A]'
                    : 'bg-white/[0.05] border-white/10 text-[#C8D4CE]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`font-display text-[13.5px] font-bold truncate ${
                      isActive ? 'text-[#FAF6EE]' : 'text-[#E3E9E5]/85'
                    }`}
                  >
                    {phase.title}
                  </p>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E6C86E] shrink-0 shadow-[0_0_8px_rgba(230,200,110,0.9)]" />
                  )}
                </div>
                <p className="text-[11.5px] leading-snug text-[#B8C7BF] truncate">
                  {phase.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Primary Luxury Actions */}
      <footer className="relative z-10 space-y-2.5">
        <button
          type="button"
          onClick={onGetStarted}
          className="w-full h-13 rounded-full font-display font-bold text-[15.5px] text-[#061812] bg-gradient-to-r from-[#F0D57C] via-[#D4AF37] to-[#C89F2B] shadow-[0_12px_30px_rgba(212,175,55,0.32)] hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
        >
          <span>Get Started</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onSignIn}
          className="w-full h-11 rounded-full bg-white/[0.05] border border-[#D4AF37]/28 text-[13.5px] font-medium text-[#E9E4D6] hover:bg-white/[0.1] active:scale-[0.99] transition-all"
        >
          Already have an account?{' '}
          <span className="font-semibold text-[#F0D57C]">Sign In</span>
        </button>
      </footer>
    </div>
  );
}
