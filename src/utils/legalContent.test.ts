import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLegalDocument,
  LEGAL_DOCUMENTS,
  LEGAL_SUPPORT_EMAIL,
  normalizeLegalLanguage,
  type LegalTab,
} from './legalContent';

function flattenBundleText(lang: 'EN' | 'HI'): string {
  const doc = getLegalDocument(lang);
  const parts: string[] = [doc.calloutTitle, doc.calloutBody, doc.calloutBadge];
  (['disclaimer', 'terms', 'privacy'] as LegalTab[]).forEach((tab) => {
    const t = doc.tabs[tab];
    parts.push(t.title, t.intro);
    t.sections.forEach((s) => {
      parts.push(s.heading, ...s.paragraphs, ...(s.bullets ?? []));
    });
  });
  return parts.join('\n');
}

test('both EN and HI legal bundles expose all 3 required tabs and sections', () => {
  for (const lang of ['EN', 'HI'] as const) {
    const doc = LEGAL_DOCUMENTS[lang];
    assert.ok(doc.calloutTitle.length > 5);
    assert.ok(doc.calloutBody.length > 50);
    assert.equal(doc.supportEmail, 'nikhilbaghel656@gmail.com');
    for (const tab of ['disclaimer', 'terms', 'privacy'] as LegalTab[]) {
      assert.ok(doc.tabLabels[tab].length > 2);
      assert.ok(doc.tabs[tab].sections.length >= 3, `${lang}.${tab} should have >= 3 sections`);
    }
  }
});

test('EN legal content contains exact required medical no-cure disclaimer and compliance details', () => {
  const enText = flattenBundleText('EN');

  // 1. Core App Purpose
  assert.match(enText, /home-cooked meals/i);
  assert.match(enText, /fresh vegetables, fruits, and dry fruits/i);
  assert.match(enText, /Protein, Fats, Carbohydrates, Fiber, and Micronutrients/);

  // 2. Strict Medical & No-Cure Disclaimer
  assert.ok(
    enText.includes(
      'HealthNutri AI is strictly a daily nutrition and wellness awareness companion. This app is NOT built for medicines, medical advice, diagnosis, or curing/treating any disease or medical condition. Always consult a qualified doctor or healthcare professional for medical advice, prescriptions, or disease management.',
    ),
  );

  // 3. AI Estimation & ICMR-NIN Calibration Notice
  assert.match(enText, /ICMR-NIN/);
  assert.match(enText, /USDA/);
  assert.match(enText, /oil or ghee quantity/i);

  // 4. Privacy & DPDP Act + Delete Account & Data
  assert.match(enText, /Digital Personal Data Protection \(DPDP\) Act/);
  assert.match(enText, /never sold/i);
  assert.match(enText, /Delete Account & Data/);

  // 5. Subscription, Free Trial, Cashfree Payments & INR Pricing
  assert.match(enText, /4-day Elite free trial/i);
  assert.match(enText, /₹300\/month/);
  assert.match(enText, /₹3,000\/year/);
  assert.match(enText, /₹500\/month/);
  assert.match(enText, /₹4,500\/year/);
  assert.match(enText, /Cashfree Payments/);
  assert.ok(enText.includes(LEGAL_SUPPORT_EMAIL));

  // 6. Age Eligibility & Acceptable Use
  assert.match(enText, /18\+/);
  assert.match(enText, /non-food spam/i);
  assert.match(enText, /unauthorized third-party photos/i);
});

test('HI legal content covers Hindi medical disclaimer, Cashfree pricing, ICMR-NIN, DPDP Act, and support email', () => {
  const hiText = flattenBundleText('HI');
  assert.match(hiText, /HealthNutri AI/);
  assert.match(hiText, /दवाइयों/);
  assert.match(hiText, /डॉक्टर/);
  assert.match(hiText, /ICMR-NIN/);
  assert.match(hiText, /USDA/);
  assert.match(hiText, /DPDP/);
  assert.match(hiText, /Cashfree Payments/);
  assert.match(hiText, /₹300/);
  assert.match(hiText, /₹3,000/);
  assert.match(hiText, /₹500/);
  assert.match(hiText, /₹4,500/);
  assert.match(hiText, /18\+/);
  assert.ok(hiText.includes('nikhilbaghel656@gmail.com'));
});

test('legal content contains zero third-party app brand names', () => {
  const combined = `${flattenBundleText('EN')}\n${flattenBundleText('HI')}`;
  assert.doesNotMatch(combined, /\bCal AI\b/i);
  assert.doesNotMatch(combined, /\bHealthifyMe\b/i);
  assert.doesNotMatch(combined, /\bMyFitnessPal\b/i);
});

test('normalizeLegalLanguage maps HI cleanly and defaults to EN', () => {
  assert.equal(normalizeLegalLanguage('HI'), 'HI');
  assert.equal(normalizeLegalLanguage('EN'), 'EN');
  assert.equal(normalizeLegalLanguage(undefined), 'EN');
  assert.equal(normalizeLegalLanguage('FR'), 'EN');
});
