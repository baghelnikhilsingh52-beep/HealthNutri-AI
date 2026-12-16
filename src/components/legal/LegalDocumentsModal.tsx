import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Globe,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getLegalDocument,
  normalizeLegalLanguage,
  type LegalLanguage,
  type LegalTab,
} from '../../utils/legalContent';

interface LegalDocumentsModalProps {
  initialTab: LegalTab;
  initialLanguage?: string;
  onClose: () => void;
}

const TAB_ORDER: LegalTab[] = ['disclaimer', 'terms', 'privacy'];

export function LegalDocumentsModal({
  initialTab,
  initialLanguage = 'EN',
  onClose,
}: LegalDocumentsModalProps) {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);
  const [language, setLanguage] = useState<LegalLanguage>(() =>
    normalizeLegalLanguage(initialLanguage),
  );

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const doc = getLegalDocument(language);
  const currentTabDoc = doc.tabs[activeTab];

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      data-testid="legal-documents-modal"
    >
      <div className="w-full max-w-[430px] max-h-[90vh] bg-[#F8F9FA] rounded-[28px] shadow-2xl border border-black/[0.08] flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white px-5 pt-4 pb-3.5 border-b border-black/[0.06] space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#059669]">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>HealthNutri AI · Legal &amp; Wellness</span>
              </div>
              <h2
                id="legal-modal-title"
                className="font-display text-[19px] font-bold text-[#111111] leading-tight mt-0.5"
              >
                {currentTabDoc.title}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Bilingual EN / हिन्दी Switcher */}
              <div
                role="group"
                aria-label="Legal document language"
                className="inline-flex items-center rounded-full bg-[#F3F4F6] p-0.5 border border-black/[0.06]"
              >
                <button
                  type="button"
                  onClick={() => setLanguage('EN')}
                  aria-pressed={language === 'EN'}
                  className={`px-2.5 py-1 rounded-full text-[11.5px] font-bold transition-all ${
                    language === 'EN'
                      ? 'bg-[#18181B] text-white shadow-xs'
                      : 'text-[#52525B] hover:text-[#111111]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('HI')}
                  aria-pressed={language === 'HI'}
                  className={`px-2.5 py-1 rounded-full text-[11.5px] font-bold transition-all ${
                    language === 'HI'
                      ? 'bg-[#18181B] text-white shadow-xs'
                      : 'text-[#52525B] hover:text-[#111111]'
                  }`}
                >
                  हिन्दी
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close legal dialog"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] flex items-center justify-center text-[#111111] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 3-Tab Segmented Switcher */}
          <div
            role="tablist"
            aria-label="Legal document sections"
            className="grid grid-cols-3 gap-1 rounded-2xl bg-[#F3F4F6] p-1"
          >
            {TAB_ORDER.map((tab) => {
              const selected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab)}
                  className={`px-2 py-2 rounded-xl text-[11.5px] font-semibold leading-tight text-center transition-all ${
                    selected
                      ? 'bg-white text-[#111111] shadow-[0_2px_8px_rgba(17,17,17,0.08)]'
                      : 'text-[#5F5E62] hover:text-[#111111]'
                  }`}
                >
                  {doc.tabLabels[tab]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Legal Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
          {/* Prominent Highlighted Strict Medical & No-Cure Callout Box */}
          <div
            data-testid="medical-disclaimer-callout"
            className="rounded-[20px] bg-[#FFFBEB] border-2 border-[#F59E0B]/70 shadow-[0_6px_18px_rgba(217,119,6,0.10)] p-4 space-y-2"
          >
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#FEF3C7] border border-[#F59E0B]/40 flex items-center justify-center text-[#B45309] shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#92400E]">
                {doc.calloutBadge}
              </span>
            </div>
            <h3 className="font-display text-[15px] font-bold text-[#78350F] leading-snug">
              {doc.calloutTitle}
            </h3>
            <p className="text-[13px] font-medium text-[#78350F]/95 leading-relaxed">
              {doc.calloutBody}
            </p>
          </div>

          {/* Intro Note */}
          <div className="px-1 flex items-center justify-between gap-2 text-[12px] text-[#5F5E62]">
            <p className="leading-relaxed">{currentTabDoc.intro}</p>
          </div>

          {/* Structured White Section Cards */}
          {currentTabDoc.sections.map((section) => (
            <section
              key={section.id}
              className="rounded-[20px] bg-white border border-black/[0.06] shadow-[0_4px_14px_rgba(17,17,17,0.03)] p-4 space-y-2.5"
            >
              {section.badge && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#10B981]/25 px-2.5 py-0.5 text-[10.5px] font-bold text-[#047857]">
                  {activeTab === 'privacy' ? (
                    <ShieldCheck className="w-3 h-3" />
                  ) : activeTab === 'terms' ? (
                    <FileText className="w-3 h-3" />
                  ) : (
                    <Globe className="w-3 h-3" />
                  )}
                  {section.badge}
                </span>
              )}

              <h3 className="font-display text-[15px] font-bold text-[#111111] leading-snug">
                {section.heading}
              </h3>

              <div className="space-y-2">
                {section.paragraphs.map((paragraph, idx) => (
                  <p key={idx} className="text-[13px] text-[#3F3F46] leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </div>

              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-1.5 pt-1 border-t border-black/[0.05]">
                  {section.bullets.map((bullet, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-[12.5px] text-[#3F3F46] leading-relaxed"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0 mt-[7px]"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {/* Support & Effective Date Footer Card */}
          <div className="rounded-[20px] bg-white border border-black/[0.06] p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[12px] text-[#52525B]">
            <div className="flex items-center gap-2 min-w-0">
              <Mail className="w-4 h-4 text-[#059669] shrink-0" />
              <a
                href={`mailto:${doc.supportEmail}?subject=${encodeURIComponent('HealthNutri AI Legal & Support Inquiry')}`}
                className="font-semibold text-[#111111] hover:underline truncate"
              >
                {doc.supportEmail}
              </a>
            </div>
            <span className="text-[11px] font-medium text-[#71717A] shrink-0">
              Updated {doc.effectiveDate}
            </span>
          </div>
        </div>

        {/* Sticky Footer CTA */}
        <div className="bg-white px-4 py-3 border-t border-black/[0.06] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[14.5px] hover:bg-[#27272A] active:scale-[0.99] transition-all"
          >
            {doc.closeCta}
          </button>
        </div>
      </div>
    </div>
  );
}
