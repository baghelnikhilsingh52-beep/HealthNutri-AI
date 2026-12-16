import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  MailCheck,
  Send,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { ADMIN_EMAIL } from '../../config/planConfig';
import { submitUserFeedback } from '../../services/feedbackService';
import type {
  FeedbackRating,
  FeedbackTopic,
  UserAccount,
  UserFeedbackRecord,
} from '../../types/nutriscan';
import {
  FEEDBACK_RATING_OPTIONS,
  FEEDBACK_TOPIC_OPTIONS,
  resolvePlanSummaryLabel,
} from '../../utils/feedbackHelpers';

interface FeedbackModalProps {
  account: UserAccount;
  initialRating?: FeedbackRating | null;
  onClose: () => void;
  onSubmitted?: (record: UserFeedbackRecord) => void;
}

export function FeedbackModal({
  account,
  initialRating = null,
  onClose,
  onSubmitted,
}: FeedbackModalProps) {
  const [selectedRating, setSelectedRating] = useState<FeedbackRating | null>(initialRating);
  const [selectedTopics, setSelectedTopics] = useState<FeedbackTopic[]>([]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState<UserFeedbackRecord | null>(null);

  useEffect(() => {
    setSelectedRating(initialRating ?? null);
  }, [initialRating]);

  const activePlan = resolvePlanSummaryLabel(account.subscription.tier);

  const toggleTopic = (topic: FeedbackTopic) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRating) {
      setErrorText('Please choose a rating (Good, Better, Best, or Amazing) first.');
      return;
    }
    setErrorText('');
    setSubmitting(true);
    try {
      const saved = await submitUserFeedback({
        account,
        rating: selectedRating,
        topics: selectedTopics,
        message,
      });
      setSubmittedRecord(saved);
      onSubmitted?.(saved);
    } catch {
      setErrorText('Could not save feedback right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#061812]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
    >
      <div className="w-full max-w-[404px] bg-white rounded-[28px] border border-[#D4AF37]/30 shadow-[0_24px_64px_rgba(6,24,18,0.28)] overflow-hidden max-h-[90vh] flex flex-col">
        {/* Subtle Emerald-Gold Luxury Top Strip */}
        <div className="bg-gradient-to-r from-[#061812] via-[#0B2A20] to-[#061812] px-5 py-4 flex items-center justify-between gap-3 border-b border-[#D4AF37]/30 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-[#E6C66A]" />
            </span>
            <div className="min-w-0">
              <h2
                id="feedback-modal-title"
                className="font-display font-bold text-[17px] text-[#FAF8F2] leading-tight truncate"
              >
                Rate &amp; Share Feedback
              </h2>
              <p className="text-[11.5px] text-[#D4AF37]/90 truncate">
                Sent directly to HealthNutri AI founder team
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback modal"
            className="w-8 h-8 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {submittedRecord ? (
            /* Thank-you Confirmation Screen */
            <div
              data-testid="feedback-thank-you-screen"
              className="py-5 text-center space-y-4"
            >
              <div className="w-16 h-16 rounded-full bg-[#ECFDF5] border-2 border-[#D4AF37]/40 mx-auto flex items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.18)]">
                <CheckCircle2 className="w-8 h-8 text-[#059669]" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF9E7] border border-[#D4AF37]/40 text-[#8A6D1C] text-[12px] font-bold">
                  <MailCheck className="w-3.5 h-3.5" />
                  <span>Rated: {submittedRecord.rating}</span>
                </span>
                <h3 className="font-display font-extrabold text-[20px] text-[#111111] pt-1">
                  Thank you!
                </h3>
                <p className="text-[14px] text-[#52525B] leading-relaxed max-w-[300px] mx-auto">
                  Thank you! Your feedback has been sent directly to our founder team.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F8F9FA] border border-black/[0.06] p-3 text-[12px] text-[#52525B] space-y-1">
                <p>
                  Delivered to <span className="font-semibold text-[#111111]">{ADMIN_EMAIL}</span>
                </p>
                <p className="font-mono text-[11px] text-[#71717A]">
                  {submittedRecord.submittedAtIst} · {submittedRecord.activePlan} Plan
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px] hover:bg-[#27272A] transition-colors"
              >
                Back to HealthNutri AI
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 1. 4 Interactive Rating Pills (Required selection) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[13px] font-bold text-[#111111]">
                    How is your HealthNutri AI experience? <span className="text-[#DC2626]">*</span>
                  </label>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Experience rating"
                  className="grid grid-cols-2 gap-2.5"
                >
                  {FEEDBACK_RATING_OPTIONS.map((option) => {
                    const active = selectedRating === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setSelectedRating(option.value);
                          setErrorText('');
                        }}
                        className={`rounded-[18px] px-3.5 py-3 text-left transition-all border ${
                          active
                            ? 'bg-[#061812] text-white border-[#D4AF37] shadow-[0_8px_20px_rgba(6,24,18,0.18)]'
                            : 'bg-[#F8F9FA] text-[#111111] border-black/[0.07] hover:border-[#D4AF37]/60 hover:bg-[#FEFDF9]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[18px] leading-none" aria-hidden="true">
                            {option.emoji}
                          </span>
                          <span className="font-display font-bold text-[14.5px]">
                            {option.label}
                          </span>
                        </div>
                        <span
                          className={`block text-[11px] mt-1 ${
                            active ? 'text-[#E6C66A]' : 'text-[#71717A]'
                          }`}
                        >
                          {option.sublabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Quick Topic Tags (Multi-select chips) */}
              <div className="space-y-2">
                <p className="text-[13px] font-bold text-[#111111]">
                  What stood out? <span className="font-normal text-[#71717A]">(Optional)</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {FEEDBACK_TOPIC_OPTIONS.map((topic) => {
                    const selected = selectedTopics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleTopic(topic)}
                        className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-all ${
                          selected
                            ? 'bg-[#ECFDF5] border-[#10B981] text-[#065F46]'
                            : 'bg-white border-black/[0.1] text-[#3F3F46] hover:border-[#18181B]'
                        }`}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Feedback Message Box */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="feedback-message-textarea"
                    className="block text-[13px] font-bold text-[#111111]"
                  >
                    Your Message
                  </label>
                  <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                    {message.length}/500
                  </span>
                </div>
                <textarea
                  id="feedback-message-textarea"
                  rows={3}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 500))}
                  placeholder="Tell us what you loved or what we can make even better for you..."
                  className="w-full p-3.5 rounded-[18px] bg-[#F8F9FA] border border-black/[0.1] text-[13.5px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#061812] resize-none"
                />
              </div>

              {/* 4. Auto-Attached User Details Summary */}
              <div className="rounded-[16px] bg-[#FAF9F5] border border-[#D4AF37]/30 px-3.5 py-2.5 flex items-start gap-2.5 text-[11.5px] text-[#52525B]">
                <UserCheck className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <div className="min-w-0 leading-snug">
                  <p className="font-semibold text-[#111111] truncate">
                    Auto-attached: {account.fullName} · {activePlan} Plan
                  </p>
                  <p className="truncate text-[#71717A]">
                    {account.email}
                    {account.mobileNumber ? ` · ${account.mobileNumber}` : ''}
                  </p>
                </div>
              </div>

              {errorText && (
                <p role="alert" className="text-[12.5px] font-semibold text-[#DC2626]">
                  {errorText}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[15px] shadow-[0_10px_24px_rgba(24,24,27,0.2)] hover:bg-[#27272A] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Feedback...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 text-[#E6C66A]" />
                    <span>Send Feedback</span>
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
