import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Flag,
  ImagePlus,
  Loader2,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { ADMIN_EMAIL } from '../../config/planConfig';
import { submitAppComplaint } from '../../services/complaintService';
import type {
  AppComplaintCategory,
  AppComplaintRecord,
  UserAccount,
} from '../../types/nutriscan';
import { APP_COMPLAINT_CATEGORIES } from '../../utils/complaintHelpers';
import { formatIstTimestamp, resolvePlanSummaryLabel } from '../../utils/feedbackHelpers';
import { validateImageFileMeta } from '../../utils/securityGuards';

interface AppComplaintModalProps {
  account: UserAccount;
  initialCategory?: AppComplaintCategory;
  onClose: () => void;
  onSubmitted?: (record: AppComplaintRecord) => void;
}

export function AppComplaintModal({
  account,
  initialCategory = 'Scanner Issue',
  onClose,
  onSubmitted,
}: AppComplaintModalProps) {
  const [category, setCategory] = useState<AppComplaintCategory>(initialCategory);
  const [description, setDescription] = useState('');
  const [attachmentNote, setAttachmentNote] = useState('');
  const [screenshotName, setScreenshotName] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<AppComplaintRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activePlan = useMemo(
    () => resolvePlanSummaryLabel(account.subscription.tier),
    [account.subscription.tier],
  );
  const previewTimestamp = useMemo(() => formatIstTimestamp(new Date()), []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    const check = validateImageFileMeta({ type: file.type, size: file.size });
    if (!check.ok) {
      setErrorMsg(check.error || 'Please select a JPEG, PNG, or WebP screenshot under 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenshotName(file.name);
        setScreenshotDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 8) {
      setErrorMsg('Please describe the issue in at least a few words so our team can fix it quickly.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const record = await submitAppComplaint({
        account,
        category,
        description: trimmed,
        attachmentNote: attachmentNote.trim() || undefined,
        screenshotName: screenshotName || undefined,
        screenshotDataUrl,
      });
      setSubmittedRecord(record);
      onSubmitted?.(record);
    } catch {
      setErrorMsg('Could not submit your complaint right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-complaint-modal-title"
      data-testid="app-complaint-modal"
    >
      <div className="w-full max-w-[420px] max-h-[90vh] bg-white rounded-[28px] shadow-2xl border border-black/[0.08] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 pt-5 pb-3.5 border-b border-black/[0.06] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#DC2626]">
              <Flag className="w-3.5 h-3.5 shrink-0" />
              <span>Direct Support · {ADMIN_EMAIL}</span>
            </div>
            <h2
              id="app-complaint-modal-title"
              className="font-display text-[20px] font-bold text-[#111111] leading-tight mt-0.5"
            >
              Report an App Complaint / Issue
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close app complaint dialog"
            className="w-9 h-9 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] flex items-center justify-center text-[#111111] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {submittedRecord ? (
            <div className="py-5 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#ECFDF5] border border-[#10B981]/30 flex items-center justify-center text-[#059669]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-[19px] font-bold text-[#111111]">
                  Complaint Logged &amp; Sent
                </h3>
                <p className="text-[13px] text-[#52525B] leading-relaxed">
                  Your <strong>{submittedRecord.category}</strong> report has been routed directly to{' '}
                  <span className="font-semibold text-[#111111]">{ADMIN_EMAIL}</span> and saved in
                  our Admin Complaints log.
                </p>
              </div>
              <div className="rounded-2xl bg-[#F8F9FA] border border-black/[0.06] p-3 text-left text-[12px] text-[#52525B] space-y-1">
                <p>
                  <strong className="text-[#111111]">Ticket ID:</strong>{' '}
                  <span className="font-mono">{submittedRecord.id}</span>
                </p>
                <p>
                  <strong className="text-[#111111]">Submitted:</strong>{' '}
                  {submittedRecord.submittedAtIst}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px] hover:bg-[#27272A]"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Category Selector */}
              <div className="space-y-2">
                <label className="block text-[12.5px] font-bold text-[#111111]">
                  Complaint Category <span className="text-[#DC2626]">*</span>
                </label>
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Complaint category">
                  {APP_COMPLAINT_CATEGORIES.map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setCategory(cat)}
                        className={`px-3 py-2 rounded-full text-[12px] font-semibold border transition-all ${
                          active
                            ? 'bg-[#18181B] text-white border-[#18181B] shadow-xs'
                            : 'bg-[#F8F9FA] text-[#3F3F46] border-black/[0.08] hover:border-black/[0.2]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label
                  htmlFor="complaint-description"
                  className="block text-[12.5px] font-bold text-[#111111]"
                >
                  Describe the Issue <span className="text-[#DC2626]">*</span>
                </label>
                <textarea
                  id="complaint-description"
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell us what went wrong, what screen you were on, or what didn't work as expected..."
                  className="w-full rounded-2xl bg-[#F8F9FA] border border-black/[0.1] px-3.5 py-3 text-[13.5px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#18181B] resize-none"
                />
              </div>

              {/* Optional Screenshot or Device Note */}
              <div className="space-y-2">
                <label
                  htmlFor="complaint-note"
                  className="block text-[12.5px] font-bold text-[#111111]"
                >
                  Optional Screenshot / Extra Note
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-10 px-3.5 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111111] text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <ImagePlus className="w-4 h-4 text-[#059669]" />
                    <span>{screenshotName ? 'Change Screenshot' : 'Attach Screenshot'}</span>
                  </button>
                  {screenshotName && (
                    <div className="flex items-center gap-1.5 min-w-0 flex-1 bg-[#ECFDF5] border border-[#A7F3D0] rounded-full px-3 py-1.5 text-[11.5px] text-[#065F46]">
                      <span className="truncate font-medium">{screenshotName}</span>
                      <button
                        type="button"
                        aria-label="Remove attached screenshot"
                        onClick={() => {
                          setScreenshotName('');
                          setScreenshotDataUrl(undefined);
                        }}
                        className="text-[#065F46] hover:text-[#DC2626] shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <input
                  id="complaint-note"
                  type="text"
                  value={attachmentNote}
                  onChange={(e) => setAttachmentNote(e.target.value)}
                  placeholder="Optional note (e.g. phone model, order ID, or steps to reproduce)"
                  className="w-full h-11 rounded-2xl bg-[#F8F9FA] border border-black/[0.08] px-3.5 text-[13px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#18181B]"
                />
              </div>

              {/* Auto-Attached Account Context */}
              <div className="rounded-2xl bg-[#F8F9FA] border border-black/[0.06] p-3 text-[11.5px] text-[#52525B] space-y-1">
                <p className="font-bold text-[#111111] text-[12px]">
                  Auto-Attached Account Details
                </p>
                <p className="truncate">
                  {account.fullName} · {account.email} · {account.mobileNumber}
                </p>
                <p className="font-mono text-[11px] text-[#71717A]">
                  Plan: {activePlan} · {previewTimestamp}
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2.5 flex items-start gap-2 text-[12.5px] font-medium text-[#B91C1C]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px] inline-flex items-center justify-center gap-2 hover:bg-[#27272A] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Complaint...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit App Complaint</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
