import { useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Scale,
  ShieldAlert,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  compressPlateImageFile,
  validateProgressPhotoWithGeminiVision,
} from '../../services/mealScannerApi';
import type {
  ProgressPhotoCategory,
  ProgressPhotoSubject,
} from '../../types/nutriscan';
import { displayWeightInUnit, lbsToKg } from '../../utils/progressMetrics';

interface ProgressPhotoUploadModalProps {
  todayKey: string;
  latestWeightKg: number;
  weightUnit: 'kg' | 'lbs';
  onClose: () => void;
  onAcceptedPhoto: (payload: {
    dateKey: string;
    dataUrl: string;
    weightKg: number;
    category: ProgressPhotoCategory;
    photoSubject: ProgressPhotoSubject;
  }) => void;
}

const PHOTO_CATEGORIES: Array<{
  id: ProgressPhotoCategory;
  title: string;
  subtitle: string;
  badge: 'Body' | 'Skin';
}> = [
  {
    id: 'full_body',
    title: 'Full Body — Weight Loss/Gain',
    subtitle: 'Full-length mirror or standing physique check',
    badge: 'Body',
  },
  {
    id: 'upper_body',
    title: 'Upper Body / Physique',
    subtitle: 'Torso, posture, or fitness progress shot',
    badge: 'Body',
  },
  {
    id: 'face_skin',
    title: 'Face & Skin Check',
    subtitle: 'Clear face or skin close-up for clarity tracking',
    badge: 'Skin',
  },
];

export function ProgressPhotoUploadModal({
  todayKey,
  latestWeightKg,
  weightUnit,
  onClose,
  onAcceptedPhoto,
}: ProgressPhotoUploadModalProps) {
  const [category, setCategory] = useState<ProgressPhotoCategory>('full_body');
  const [weightValue, setWeightValue] = useState<string>(() =>
    String(displayWeightInUnit(latestWeightKg, weightUnit)),
  );
  const [validating, setValidating] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [networkError, setNetworkError] = useState('');
  const [rejection, setRejection] = useState<{
    title: string;
    detectedObjectLabel: string;
    message: string;
  } | null>(null);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const resetRejection = () => {
    setRejection(null);
    setNetworkError('');
    setPreviewUrl('');
  };

  const handleFileChosen = async (file: File | undefined) => {
    if (!file) return;
    setRejection(null);
    setNetworkError('');
    setValidating(true);

    try {
      const compressed = await compressPlateImageFile(file);
      setPreviewUrl(compressed.dataUrl);

      const outcome = await validateProgressPhotoWithGeminiVision(compressed, category);
      if (outcome.status === 'rejected') {
        // Strict Body & Skin-Only Gatekeeper: NEVER save rejected photos
        setRejection({
          title: outcome.title,
          detectedObjectLabel: outcome.detectedObjectLabel,
          message: outcome.message,
        });
        return;
      }

      const parsedWeight = parseFloat(weightValue);
      const finalWeightKg =
        Number.isFinite(parsedWeight) && parsedWeight > 0
          ? weightUnit === 'lbs'
            ? lbsToKg(parsedWeight)
            : Math.round(parsedWeight * 10) / 10
          : latestWeightKg;

      onAcceptedPhoto({
        dateKey: todayKey,
        dataUrl: compressed.dataUrl,
        weightKg: finalWeightKg,
        category,
        photoSubject: outcome.photoSubject,
      });
      onClose();
    } catch (err) {
      setNetworkError(
        err instanceof Error
          ? err.message
          : 'Please choose a clear JPG, PNG, or WebP photo (max 5 MB).',
      );
    } finally {
      setValidating(false);
      if (cameraRef.current) cameraRef.current.value = '';
      if (galleryRef.current) galleryRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-progress-photo-title"
    >
      <div className="w-full max-w-[430px] max-h-[92vh] bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl border border-black/[0.06] flex flex-col overflow-hidden">
        {/* Hidden inputs */}
        <input
          ref={cameraRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="user"
          data-testid="progress-photo-camera-input"
          className="hidden"
          onChange={(e) => void handleFileChosen(e.target.files?.[0])}
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          data-testid="progress-photo-gallery-input"
          className="hidden"
          onChange={(e) => void handleFileChosen(e.target.files?.[0])}
        />

        {/* Header */}
        <header className="px-5 pt-5 pb-3.5 border-b border-black/[0.06] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2
              id="add-progress-photo-title"
              className="font-display font-extrabold text-[18px] text-[#111111] leading-tight"
            >
              Add Progress Photo
            </h2>
            <p className="text-[12px] text-[#71717A] mt-0.5">
              Body transformation &amp; face/skin wellness only
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add Progress Photo"
            className="w-9 h-9 rounded-full bg-[#F4F5F7] text-[#111111] flex items-center justify-center hover:bg-[#E5E7EB] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {validating ? (
            <div className="rounded-[22px] bg-[#F8F9FA] border border-black/[0.06] p-7 flex flex-col items-center text-center gap-3">
              <div className="w-14 h-14 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>
              <div className="space-y-1">
                <p className="font-display font-bold text-[15.5px] text-[#111111]">
                  Verifying Body / Skin Photo...
                </p>
                <p className="text-[12.5px] text-[#71717A]">
                  Checking photo with Gemini Vision gatekeeper before saving
                </p>
              </div>
            </div>
          ) : rejection ? (
            /* HIGH-VISIBILITY REJECTION ALERT CARD */
            <div
              role="alert"
              data-testid="progress-gatekeeper-rejection-card"
              className="rounded-[24px] bg-white border-2 border-[#EF4444] shadow-[0_14px_34px_rgba(239,68,68,0.16)] overflow-hidden"
            >
              <div className="bg-[#FEF2F2] border-b border-[#FECACA] px-4 py-3.5 flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="font-display font-extrabold text-[15.5px] text-[#991B1B] leading-snug">
                    {rejection.title}
                  </h3>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DC2626] text-white text-[11px] font-bold">
                    Detected: {rejection.detectedObjectLabel}
                  </span>
                </div>
              </div>

              <div className="p-4 space-y-3.5">
                {previewUrl && (
                  <div className="relative h-28 w-full rounded-2xl overflow-hidden border border-[#FECACA] bg-[#F8F9FA]">
                    <img
                      src={previewUrl}
                      alt="Rejected non-body upload"
                      className="w-full h-full object-cover opacity-50 grayscale-[45%]"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <span className="px-3 py-1 rounded-full bg-[#DC2626]/95 text-white text-[11px] font-bold">
                        Not Saved · Invalid Subject
                      </span>
                    </span>
                  </div>
                )}

                <p className="text-[13px] text-[#3F3F46] leading-relaxed">{rejection.message}</p>

                <button
                  type="button"
                  onClick={resetRejection}
                  className="w-full h-11 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white font-bold text-[13.5px] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>Upload Valid Body / Skin Photo</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Network / Vision Error */}
              {networkError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-[12.5px] font-medium text-[#991B1B]"
                >
                  {networkError}
                </div>
              )}

              {/* Photo Category Selector */}
              <div className="space-y-2">
                <span className="text-[12px] font-bold uppercase tracking-wider text-[#71717A]">
                  Photo Category
                </span>
                <div role="radiogroup" aria-label="Progress photo category" className="space-y-2">
                  {PHOTO_CATEGORIES.map((opt) => {
                    const active = category === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setCategory(opt.id)}
                        className={`w-full rounded-[18px] p-3.5 text-left border transition-all flex items-center justify-between gap-3 ${
                          active
                            ? 'bg-[#061812] text-white border-[#D4AF37]/60 shadow-sm'
                            : 'bg-[#F8F9FA] text-[#111111] border-black/[0.06] hover:border-black/20'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-white/10 text-[#34D399]'
                                : 'bg-white text-[#111111] border border-black/[0.06]'
                            }`}
                          >
                            {opt.badge === 'Skin' ? (
                              <Sparkles className="w-4 h-4" />
                            ) : (
                              <User className="w-4 h-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-[13.5px] leading-snug">{opt.title}</p>
                            <p
                              className={`text-[11.5px] leading-snug mt-0.5 ${
                                active ? 'text-white/70' : 'text-[#71717A]'
                              }`}
                            >
                              {opt.subtitle}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 ${
                            active
                              ? 'bg-[#10B981] text-white'
                              : 'bg-white text-[#52525B] border border-black/[0.08]'
                          }`}
                        >
                          {opt.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Auto-attached Date + Current Weight Log */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-[#F8F9FA] border border-black/[0.06] px-3.5 py-2.5">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-[#71717A]">
                    Date Stamp
                  </span>
                  <span className="block font-mono font-bold text-[13.5px] text-[#111111] mt-0.5">
                    {todayKey}
                  </span>
                </div>

                <label className="rounded-2xl bg-[#F8F9FA] border border-black/[0.06] px-3.5 py-2.5 block">
                  <span className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wide text-[#71717A]">
                    <Scale className="w-3 h-3" />
                    Current Weight ({weightUnit})
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min="20"
                    max="400"
                    value={weightValue}
                    onChange={(e) => setWeightValue(e.target.value)}
                    aria-label={`Current weight in ${weightUnit}`}
                    className="w-full bg-transparent font-mono font-bold text-[14px] text-[#111111] mt-0.5 focus:outline-none"
                  />
                </label>
              </div>

              {/* Strict Privacy & Gatekeeper Info */}
              <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5 flex items-start gap-2 text-[11.5px] text-[#065F46]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#059669]" />
                <span>
                  Photos stay private on your device (JPEG, PNG, or WebP up to 5 MB). Gemini Vision
                  checks that only valid human body, physique, face, or skin photos are saved.
                </span>
              </div>

              {/* Camera & Gallery Upload Actions */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => cameraRef.current?.click()}
                  className="h-12 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white font-semibold text-[13.5px] inline-flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all"
                >
                  <Camera className="w-4 h-4" />
                  <span>Camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryRef.current?.click()}
                  className="h-12 rounded-full bg-white border border-black/[0.14] hover:border-[#18181B] text-[#111111] font-semibold text-[13.5px] inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Gallery</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
