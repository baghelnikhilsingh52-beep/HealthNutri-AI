import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  formatInr,
  normalizeToPaidTier,
  PLAN_CATALOG,
  PLAN_ORDER,
  type PlanPricingOption,
} from '../../config/planConfig';
import type { PaidPlanId, UserAccount } from '../../types/nutriscan';
import type { LegalTab } from '../../utils/legalContent';
import { sanitizePlainText } from '../../utils/securityGuards';
import { PLAN_COMPARISON_ROWS } from '../../utils/usageLimitsEngine';
import { BrandLogo } from '../BrandLogo';
import { LegalDocumentsModal } from '../legal/LegalDocumentsModal';

interface PricingScreenProps {
  account: UserAccount;
  canGoBack?: boolean;
  onBack?: () => void;
  onContinueStarter: () => Promise<void>;
  onCompletePaidPlan: (
    planId: PaidPlanId,
    cycle: 'monthly' | 'yearly',
    paymentMethod: string,
  ) => Promise<void>;
}

export function PricingScreen({
  account,
  canGoBack = false,
  onBack,
  onContinueStarter,
  onCompletePaidPlan,
}: PricingScreenProps) {
  const [checkoutPlan, setCheckoutPlan] = useState<PlanPricingOption | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card'>('UPI');
  const [upiId, setUpiId] = useState('user@upi');
  const [cardLast4, setCardLast4] = useState('4242');
  const [processing, setProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  const currentPaidTier = normalizeToPaidTier(account.subscription.tier);

  const handleContinueStarterClick = async () => {
    setProcessing(true);
    try {
      await onContinueStarter();
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    setCheckoutError('');
    setProcessing(true);
    try {
      // Verify authoritative INR pricing with server (never trust client-side amount tampering)
      const verifyRes = await fetch('/api/validate-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: checkoutPlan.id,
          cycle: checkoutPlan.billingCycle,
        }),
      });
      const verified = (await verifyRes.json().catch(() => ({}))) as {
        ok?: boolean;
        planId?: PaidPlanId;
        cycle?: 'monthly' | 'yearly';
        amountInr?: number;
        error?: string;
      };
      if (!verifyRes.ok || !verified.ok || verified.amountInr !== checkoutPlan.priceInr) {
        setCheckoutError(
          verified.error || 'Could not verify plan pricing right now. Please try again.',
        );
        return;
      }

      const safeUpi = sanitizePlainText(upiId, 60);
      const safeLast4 = cardLast4.replace(/\D/g, '').slice(-4) || '4242';
      const methodLabel =
        paymentMethod === 'UPI'
          ? `UPI (${safeUpi || 'Instant UPI'})`
          : `Card •••• ${safeLast4}`;
      await onCompletePaidPlan(checkoutPlan.id, checkoutPlan.billingCycle, methodLabel);
      setCheckoutPlan(null);
    } catch {
      setCheckoutError('Could not complete checkout verification. Please retry.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] px-4 pt-6 pb-10">
      {/* Header */}
      <header className="flex items-center justify-between mb-4">
        {canGoBack && onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to dashboard"
            className="w-10 h-10 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#111827] hover:bg-[#F3F4F6] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-10" aria-hidden="true" />
        )}
        <BrandLogo variant="header" size="sm" />
        <div className="w-10" aria-hidden="true" />
      </header>

      {/* Title */}
      <div className="text-center space-y-1.5 mb-4">
        <h1 className="font-display text-[24px] leading-tight font-extrabold text-[#111827] text-balance">
          Choose Your HealthNutri AI Plan
        </h1>
        <p className="text-[13px] text-[#52525B]">
          Tailored for {account.onboarding.city} · {account.targets.dailyCalories} kcal/day target ready
        </p>
      </div>

      {/* Continue with Starter action for first-time plan selection */}
      {!account.hasChosenPlan && (
        <div className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 mb-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-bold text-[#111827]">
                Explore first with Starter limits
              </p>
              <p className="text-[12px] text-[#52525B]">
                3 daily scans · 3 AI Qs · 1h Micronutrients · 8h Analytics
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={processing}
            onClick={handleContinueStarterClick}
            data-testid="continue-starter-btn"
            className="w-full h-11 rounded-[14px] bg-[#111827] text-white font-semibold text-[13.5px] hover:bg-[#1F2937] active:scale-[0.99] transition-all disabled:opacity-60"
          >
            Continue with Starter (₹300 Limits)
          </button>
        </div>
      )}

      {/* 4 INR Plan Cards */}
      <div className="space-y-3.5" data-testid="pricing-tier-cards">
        {PLAN_ORDER.map((planId) => {
          const plan = PLAN_CATALOG[planId];
          const isCurrentPlan = account.hasChosenPlan && currentPaidTier === plan.id;
          const isPopular = plan.badgeTone === 'popular';
          const isFlagship = plan.badgeTone === 'flagship';

          return (
            <article
              key={plan.id}
              data-testid={`pricing-card-${plan.id}`}
              className={`rounded-[22px] bg-white p-5 space-y-3.5 transition-colors ${
                isPopular
                  ? 'border-2 border-[#111827] shadow-[0_8px_24px_rgba(17,24,39,0.08)]'
                  : 'border border-[#E5E7EB]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    {plan.highlightBadge && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-[10px] px-2.5 py-0.5 text-[11px] font-bold ${
                          isFlagship
                            ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D]'
                            : 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        {plan.highlightBadge}
                      </span>
                    )}
                    {isCurrentPlan && (
                      <span className="inline-flex items-center gap-1 rounded-[10px] px-2.5 py-0.5 text-[11px] font-bold bg-[#F3F4F6] text-[#111827] border border-[#E5E7EB]">
                        Current Plan
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-[19px] font-bold text-[#111827] leading-snug">
                    {plan.name}
                  </h2>
                  <p className="text-[12px] text-[#52525B] mt-0.5">{plan.tagline}</p>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-display text-[24px] font-extrabold text-[#111827] tabular-nums leading-none">
                    {formatInr(plan.priceInr)}
                  </div>
                  <span className="text-[11.5px] font-medium text-[#52525B]">
                    /{plan.periodLabel}
                  </span>
                </div>
              </div>

              <ul className="space-y-2 pt-2.5 border-t border-[#E5E7EB]">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-[12.5px] text-[#1F2937]">
                    <span className="w-4.5 h-4.5 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 stroke-[2.6]" />
                    </span>
                    <span className="leading-snug">{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={isCurrentPlan}
                onClick={() => setCheckoutPlan(plan)}
                data-testid={`select-plan-${plan.id}`}
                className={`w-full h-12 rounded-[14px] font-semibold text-[14px] transition-all ${
                  isCurrentPlan
                    ? 'bg-[#F3F4F6] text-[#52525B] border border-[#E5E7EB] cursor-default'
                    : 'bg-[#111827] text-white hover:bg-[#1F2937] active:scale-[0.99]'
                }`}
              >
                {isCurrentPlan ? `Active: ${plan.shortName}` : plan.ctaLabel}
              </button>
            </article>
          );
        })}
      </div>

      {/* 13-Module Comparison Table */}
      <section
        aria-label="Plan comparison table"
        data-testid="plan-comparison-table"
        className="mt-5 rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
      >
        <div>
          <h2 className="font-display text-[16px] font-bold text-[#111827]">
            13-Module Feature Comparison
          </h2>
          <p className="text-[12px] text-[#52525B]">
            Exact daily limits and analytics viewing windows across all 4 plans
          </p>
        </div>

        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full min-w-[360px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-[11px] font-bold text-[#52525B] uppercase tracking-wide">
                <th className="py-2 pr-2">Feature</th>
                <th className="py-2 px-1.5 text-center">Starter</th>
                <th className="py-2 px-1.5 text-center">Plus</th>
                <th className="py-2 px-1.5 text-center text-[#111827]">Pro</th>
                <th className="py-2 pl-1.5 text-center">Elite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-[11.5px]">
              {PLAN_COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="py-2.5 pr-2 font-semibold text-[#111827]">{row.feature}</td>
                  <td className="py-2.5 px-1.5 text-center text-[#52525B]">{row.starter}</td>
                  <td className="py-2.5 px-1.5 text-center text-[#374151]">{row.plus}</td>
                  <td className="py-2.5 px-1.5 text-center font-semibold text-[#065F46] bg-[#ECFDF5]/50">
                    {row.pro}
                  </td>
                  <td className="py-2.5 pl-1.5 text-center font-semibold text-[#111827]">
                    {row.elite}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Trust Note & Legal Compliance Links */}
      <div className="mt-5 space-y-2.5 text-center">
        <div className="flex items-center justify-center gap-2 text-[12px] text-[#52525B]">
          <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
          <span>Cancel anytime · Secure Cashfree Payments (UPI &amp; Cards)</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[12px] text-[#52525B]">
          <button
            type="button"
            onClick={() => setLegalTab('terms')}
            className="font-semibold text-[#111827] underline underline-offset-2 hover:text-[#059669]"
          >
            Terms &amp; Conditions
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setLegalTab('privacy')}
            className="font-semibold text-[#111827] underline underline-offset-2 hover:text-[#059669]"
          >
            Privacy Policy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setLegalTab('disclaimer')}
            className="font-semibold text-[#B45309] underline underline-offset-2 hover:text-[#92400E]"
          >
            Medical Disclaimer
          </button>
        </div>
        <p className="text-[11px] text-[#71717A] leading-relaxed px-2">
          Daily nutrition &amp; wellness tracking only — not for medicines, medical advice, or curing any disease.
        </p>
      </div>

      {/* CASHFREE UPI / CARD CHECKOUT MODAL */}
      {checkoutPlan && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
        >
          <div className="w-full max-w-[400px] bg-white rounded-[22px] border border-[#E5E7EB] p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12px] font-semibold text-[#059669]">Instant Activation</p>
                <h2
                  id="checkout-modal-title"
                  className="font-display text-[20px] font-bold text-[#111827]"
                >
                  Confirm {checkoutPlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCheckoutPlan(null);
                  setCheckoutError('');
                }}
                aria-label="Close checkout dialog"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111827]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] p-4 flex items-center justify-between">
              <div>
                <p className="text-[14px] font-semibold text-[#111827]">
                  {checkoutPlan.name} ({checkoutPlan.billingCycle === 'yearly' ? 'Yearly' : 'Monthly'})
                </p>
                <p className="text-[12px] text-[#52525B]">{checkoutPlan.featureSummaryLabel}</p>
              </div>
              <span className="font-display text-[22px] font-bold text-[#111827] tabular-nums shrink-0 ml-2">
                {formatInr(checkoutPlan.priceInr)}
              </span>
            </div>

            <form onSubmit={handleConfirmPayment} className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('UPI')}
                  className={`h-12 rounded-[14px] border flex items-center justify-center gap-2 text-[14px] font-semibold transition-all ${
                    paymentMethod === 'UPI'
                      ? 'border-2 border-[#111827] bg-[#F8F9FA] text-[#111827]'
                      : 'border-[#E5E7EB] text-[#52525B]'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-[#059669]" />
                  <span>UPI / GPay</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Card')}
                  className={`h-12 rounded-[14px] border flex items-center justify-center gap-2 text-[14px] font-semibold transition-all ${
                    paymentMethod === 'Card'
                      ? 'border-2 border-[#111827] bg-[#F8F9FA] text-[#111827]'
                      : 'border-[#E5E7EB] text-[#52525B]'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-[#111827]" />
                  <span>Card</span>
                </button>
              </div>

              {paymentMethod === 'UPI' ? (
                <div className="space-y-1.5">
                  <label htmlFor="upi-input" className="block text-[13px] font-semibold text-[#111827]">
                    UPI ID (Cashfree Checkout)
                  </label>
                  <input
                    id="upi-input"
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="w-full h-12 px-3.5 rounded-xl border border-[#E5E7EB] text-[15px] focus:outline-none focus:border-[#111827]"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label htmlFor="card-input" className="block text-[13px] font-semibold text-[#111827]">
                    Card Ending Digits (Cashfree Checkout)
                  </label>
                  <input
                    id="card-input"
                    type="text"
                    maxLength={4}
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4242"
                    className="w-full h-12 px-3.5 rounded-xl border border-[#E5E7EB] font-mono text-[15px] focus:outline-none focus:border-[#111827]"
                  />
                </div>
              )}

              {checkoutError && (
                <p role="alert" className="text-[12.5px] font-semibold text-[#DC2626]">
                  {checkoutError}
                </p>
              )}

              <div
                data-testid="checkout-billing-terms"
                className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] px-3.5 py-2.5 text-[11.5px] text-[#52525B] leading-relaxed space-y-1.5"
              >
                <p className="font-semibold text-[#111827]">
                  Billing &amp; Cancellation Terms (Cashfree Payments)
                </p>
                <p>
                  {checkoutPlan.billingCycle === 'yearly'
                    ? `Billed annually at ${formatInr(checkoutPlan.priceInr)}/year (365 days).`
                    : `Billed monthly at ${formatInr(checkoutPlan.priceInr)}/month (30 days).`}{' '}
                  Processed securely via Cashfree Payments. Plan auto-renews unless cancelled
                  anytime from Profile → Manage Subscription before renewal with no hidden fees.
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[11.5px]">
                  <button
                    type="button"
                    onClick={() => setLegalTab('terms')}
                    className="font-semibold text-[#111827] underline underline-offset-2 hover:text-[#059669]"
                  >
                    Terms &amp; Conditions
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setLegalTab('privacy')}
                    className="font-semibold text-[#111827] underline underline-offset-2 hover:text-[#059669]"
                  >
                    Privacy Policy
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setLegalTab('disclaimer')}
                    className="font-semibold text-[#B45309] underline underline-offset-2 hover:text-[#92400E]"
                  >
                    Medical Disclaimer
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={processing}
                data-testid="confirm-checkout-pay-btn"
                className="w-full h-12 rounded-[14px] bg-[#111827] text-white font-semibold text-[15px] hover:bg-[#1F2937] transition-colors disabled:opacity-60"
              >
                {processing
                  ? 'Verifying & Activating...'
                  : `Pay ${formatInr(checkoutPlan.priceInr)} & Activate`}
              </button>
            </form>
          </div>
        </div>
      )}

      {legalTab && (
        <LegalDocumentsModal
          initialTab={legalTab}
          initialLanguage={account.onboarding.language}
          onClose={() => setLegalTab(null)}
        />
      )}
    </div>
  );
}
