import { ADMIN_EMAIL, PLAN_CATALOG, formatInr } from '../config/planConfig';

export type LegalTab = 'disclaimer' | 'terms' | 'privacy';
export type LegalLanguage = 'EN' | 'HI';

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  badge?: string;
}

export interface LegalDocumentBundle {
  effectiveDate: string;
  supportEmail: string;
  headerSubtitle: string;
  closeCta: string;
  tabLabels: Record<LegalTab, string>;
  calloutTitle: string;
  calloutBody: string;
  calloutBadge: string;
  tabs: Record<
    LegalTab,
    {
      title: string;
      intro: string;
      sections: LegalSection[];
    }
  >;
}

const STARTER_PLAN = PLAN_CATALOG.starter;
const PLUS_PLAN = PLAN_CATALOG.plus;
const PRO_PLAN = PLAN_CATALOG.pro;
const ELITE_PLAN = PLAN_CATALOG.elite;

export const LEGAL_EFFECTIVE_DATE = 'December 2026';
export const LEGAL_SUPPORT_EMAIL = ADMIN_EMAIL;

const STARTER_PRICE = formatInr(STARTER_PLAN.priceInr); // ₹300
const PLUS_PRICE = formatInr(PLUS_PLAN.priceInr); // ₹500
const PRO_PRICE = formatInr(PRO_PLAN.priceInr); // ₹3,000
const ELITE_PRICE = formatInr(ELITE_PLAN.priceInr); // ₹4,500

export const LEGAL_DOCUMENTS: Record<LegalLanguage, LegalDocumentBundle> = {
  EN: {
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    supportEmail: LEGAL_SUPPORT_EMAIL,
    headerSubtitle: 'Clear, transparent policies for daily nutrition & wellness tracking',
    closeCta: 'I Understand · Close',
    tabLabels: {
      disclaimer: 'Medical Disclaimer',
      terms: 'Terms & Conditions',
      privacy: 'Privacy Policy',
    },
    calloutBadge: 'IMPORTANT MEDICAL & NO-CURE NOTICE',
    calloutTitle: 'Not for Medicines, Diagnosis, or Curing Disease',
    calloutBody:
      'HealthNutri AI is strictly a daily nutrition and wellness awareness companion. This app is NOT built for medicines, medical advice, diagnosis, or curing/treating any disease or medical condition. Always consult a qualified doctor or healthcare professional for medical advice, prescriptions, or disease management.',
    tabs: {
      disclaimer: {
        title: 'Medical & Wellness Disclaimer',
        intro:
          'Please read this disclaimer carefully before using HealthNutri AI for your everyday meal tracking and fitness goals.',
        sections: [
          {
            id: 'core-purpose',
            badge: 'Daily Food & Routine Guidance',
            heading: '1. Core App Purpose',
            paragraphs: [
              'HealthNutri AI is designed to help you improve your daily eating habits and maintain a healthy lifestyle using everyday home-cooked meals, fresh vegetables, fruits, and dry fruits.',
              'Our tools help you understand how much Protein, Fats, Carbohydrates, Fiber, and Micronutrients your daily meals provide so you can build balanced routines over time.',
            ],
          },
          {
            id: 'no-medical-advice',
            badge: 'Zero Clinical Claims',
            heading: '2. No Medical Advice, Prescriptions, or Treatment',
            paragraphs: [
              'All food health scores, calorie targets, macro breakdowns, AI Coach suggestions, meal plans, and PDF nutrition summaries are provided strictly for general wellness awareness and educational tracking.',
              'Nothing inside HealthNutri AI should be treated as a prescription, clinical diet chart for medical illnesses, emergency guidance, or substitute for consulting a licensed physician or registered clinical dietitian.',
            ],
            bullets: [
              'Do not start, stop, or alter any prescribed medication based on app data.',
              'If you have diabetes, hypertension, thyroid, kidney, heart, or pregnancy-related conditions, consult your doctor before changing your diet.',
              'Always seek immediate professional medical care for any health emergency or persistent symptom.',
            ],
          },
          {
            id: 'ai-calibration',
            badge: 'ICMR-NIN & USDA Standards',
            heading: '3. AI Estimation & ICMR-NIN Calibration Notice',
            paragraphs: [
              'Calorie, macronutrient, and micronutrient values shown by HealthNutri AI are AI-powered nutritional estimates calibrated to ICMR-NIN (Indian Council of Medical Research – National Institute of Nutrition) and USDA reference standards.',
              'Actual nutritional values may vary depending on home recipes, cooking methods, oil or ghee quantity, regional ingredients, brand formulations, and exact serving sizes.',
            ],
          },
        ],
      },
      terms: {
        title: 'Terms & Conditions',
        intro:
          'By creating an account, starting a free trial, or subscribing to HealthNutri AI, you agree to these clear and user-friendly terms.',
        sections: [
          {
            id: 'terms-purpose',
            badge: 'Wellness Companion',
            heading: '1. Core App Purpose & Healthy Food Guidance',
            paragraphs: [
              'HealthNutri AI helps users improve their daily eating habits and maintain a healthy lifestyle using everyday home-cooked meals, fresh vegetables, fruits, and dry fruits, while helping them understand how much Protein, Fats, Carbohydrates, Fiber, and Micronutrients their food provides.',
              'HealthNutri AI is not a healthcare provider and does not offer medical diagnosis, medicines, or cures for any disease.',
            ],
          },
          {
            id: 'terms-ai-estimates',
            badge: 'Nutritional Estimates',
            heading: '2. AI Estimation & ICMR-NIN Calibration Notice',
            paragraphs: [
              'All meal photo scans, food database lookups, and daily targets are AI-powered estimates calibrated to ICMR-NIN and USDA reference tables.',
              'Because home-cooked meals vary in oil/ghee usage, spice mixes, and bowl/katori portion sizes, figures are intended as helpful directional guidance rather than laboratory measurements.',
            ],
          },
          {
            id: 'terms-subscription',
            badge: 'Cashfree Payments',
            heading: '3. Subscription, Free Trial, Cancellation & Refund Terms',
            paragraphs: [
              'New accounts start on Starter access or an eligible 4-day Elite free trial promotion with clear daily allowances before upgrading.',
              `Paid plans are available as Starter (${STARTER_PRICE}/month), Plus (${PLUS_PRICE}/month), Pro (${PRO_PRICE}/year), and Elite (${ELITE_PRICE}/year), processed securely in INR via Cashfree Payments (UPI, Cards, and supported Indian payment methods).`,
            ],
            bullets: [
              'Auto-Renewal: Paid subscriptions automatically renew at the end of each monthly (30-day) or yearly (365-day) billing cycle unless cancelled beforehand.',
              'Easy Cancellation: You can cancel anytime from Profile → Manage Subscription before your next billing cycle with zero hidden fees. Access remains active until the end of your paid period.',
              `Refunds & Billing Support: For duplicate charges, billing queries, or refund requests, contact us at ${LEGAL_SUPPORT_EMAIL} with your registered email or mobile number and Cashfree order reference.`,
            ],
          },
          {
            id: 'terms-eligibility',
            badge: 'Safe Community',
            heading: '4. Age Eligibility & Acceptable Use',
            paragraphs: [
              'HealthNutri AI is intended for individuals aged 18+ (or minors using the app under active parental or guardian guidance).',
              'To keep our AI Food Scanner and Community Groups helpful and respectful, you agree to follow our acceptable use rules:',
            ],
            bullets: [
              'Upload only genuine edible food, fruit, vegetable, dry fruit, or beverage photos to the AI Food Scanner—no non-food spam or abusive imagery.',
              'Do not upload unauthorized third-party photos or private personal data belonging to someone else.',
              'Do not attempt to manipulate pricing, bypass trial limits, reverse-engineer APIs, or misuse community spaces.',
            ],
          },
          {
            id: 'terms-google-maps',
            badge: 'Google Maps Platform',
            heading: '5. Maps & Location Features (Google Maps Terms)',
            paragraphs: [
              'HealthNutri AI integrates interactive Google Maps Platform features to help you locate nearby grocery stores, sabzi mandis, dairy booths, and Registered Dietitians.',
              'Your use of Google Maps features inside this app is subject to the Google Maps/Google Earth Additional Terms of Service (https://maps.google.com/help/terms_maps/) and the Google Privacy Policy (https://policies.google.com/privacy).',
            ],
          },
        ],
      },
      privacy: {
        title: 'Privacy Policy',
        intro:
          'Your nutrition journey is personal. This Privacy Policy explains how HealthNutri AI protects your data in alignment with India’s Digital Personal Data Protection (DPDP) Act.',
        sections: [
          {
            id: 'privacy-collection',
            badge: 'India DPDP Act Aligned',
            heading: '1. Data We Collect & Why',
            paragraphs: [
              'We collect only the information needed to personalize your daily nutrition targets and keep your account secure: your name, email, +91 mobile number, age, height, weight, dietary preferences, allergies, meal logs, weight check-ins, and optional progress photos.',
              'All personal data is processed strictly for your personal nutrition awareness and wellness tracking in alignment with India’s Digital Personal Data Protection (DPDP) Act.',
            ],
          },
          {
            id: 'privacy-photos',
            badge: 'Private By Default',
            heading: '2. Food Images, Progress Photos & Never-Sold Guarantee',
            paragraphs: [
              'Uploaded food images, body/skin progress photos, meal logs, and personal body metrics are stored privately for your own tracking and are never sold, rented, or traded to third-party advertisers or data brokers.',
              'Food photos submitted to the AI Food Scanner are analyzed solely to identify edible items and estimate Protein, Fats, Carbohydrates, Fiber, and Micronutrients.',
            ],
            bullets: [
              'Progress photos stay scoped strictly to your private account and local device storage.',
              'Payments are handled securely via Cashfree Payments; HealthNutri AI never stores your full card number, CVV, or UPI PIN.',
            ],
          },
          {
            id: 'privacy-deletion',
            badge: 'Full User Control',
            heading: '3. Export & Permanent Data Deletion Anytime',
            paragraphs: [
              'You remain in full control of your personal records. You may download a PDF Nutrition Summary Report anytime from your Profile tab.',
              'You can permanently erase your account, cloud profile, meal logs, weigh-ins, meal plans, feedback, and saved progress photos anytime using "Delete Account & Data" (Delete Account) inside Profile → Account Actions.',
            ],
          },
          {
            id: 'privacy-contact',
            badge: 'Grievance & Privacy Contact',
            heading: '4. Contact & Data Protection Requests',
            paragraphs: [
              `For privacy questions, data correction requests, or account support under India’s DPDP Act, email our support & grievance desk at ${LEGAL_SUPPORT_EMAIL}.`,
              'Optional GPS location access for the Healthy Stores & Dietitian Map is requested only when you explicitly tap "GPS" and can be revoked anytime via your browser settings.',
            ],
          },
        ],
      },
    },
  },
  HI: {
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    supportEmail: LEGAL_SUPPORT_EMAIL,
    headerSubtitle: 'दैनिक पोषण और हेल्दी लाइफस्टाइल के लिए स्पष्ट और पारदर्शी नियम',
    closeCta: 'मैं सहमत हूँ · बंद करें',
    tabLabels: {
      disclaimer: 'मेडिकल अस्वीकरण',
      terms: 'नियम एवं शर्तें',
      privacy: 'गोपनीयता नीति',
    },
    calloutBadge: 'महत्वपूर्ण मेडिकल एवं स्वास्थ्य सूचना',
    calloutTitle: 'दवाइयों, जांच या किसी बीमारी के इलाज के लिए नहीं',
    calloutBody:
      'HealthNutri AI केवल दैनिक पोषण और स्वस्थ जीवनशैली की जागरूकता (wellness awareness) के लिए बनाया गया है। यह ऐप दवाइयों, मेडिकल सलाह, बीमारी की जांच (diagnosis) या किसी भी रोग के इलाज/उपचार (cure/treatment) के लिए नहीं बना है। किसी भी मेडिकल सलाह, दवा या बीमारी के उपचार के लिए हमेशा योग्य डॉक्टर या स्वास्थ्य विशेषज्ञ से परामर्श लें।',
    tabs: {
      disclaimer: {
        title: 'मेडिकल एवं वेलनेस अस्वीकरण',
        intro:
          'HealthNutri AI का उपयोग करने से पहले कृपया यह स्वास्थ्य अस्वीकरण ध्यानपूर्वक पढ़ें।',
        sections: [
          {
            id: 'core-purpose-hi',
            badge: 'दैनिक स्वस्थ भोजन और दिनचर्या',
            heading: '1. ऐप का मुख्य उद्देश्य',
            paragraphs: [
              'HealthNutri AI आपको रोज़मर्रा के घर के बने भोजन, ताज़ी सब्ज़ियों, फलों और ड्राई फ्रूट्स के माध्यम से अपनी खाने की आदतों को बेहतर बनाने और स्वस्थ जीवनशैली अपनाने में मदद करने के लिए डिज़ाइन किया गया है।',
              'यह आपको यह समझने में मदद करता है कि आपके भोजन से कितना प्रोटीन (Protein), फैट्स (Fats), कार्बोहाइड्रेट्स (Carbs), फाइबर (Fiber) और माइक्रोन्यूट्रिएंट्स मिल रहे हैं।',
            ],
          },
          {
            id: 'no-medical-advice-hi',
            badge: 'कोई चिकित्सीय दावा नहीं',
            heading: '2. कोई मेडिकल सलाह या बीमारी का इलाज नहीं',
            paragraphs: [
              'ऐप में दिखाए जाने वाले हेल्थ स्कोर, कैलोरी लक्ष्य, AI कोच सुझाव, मील प्लान और PDF रिपोर्ट केवल सामान्य पोषण जानकारी और दैनिक ट्रैकिंग के लिए हैं।',
              'ऐप की किसी भी जानकारी को डॉक्टर के प्रिस्क्रिप्शन या क्लिनिकल डाइट प्लान का विकल्प न मानें।',
            ],
            bullets: [
              'ऐप के डेटा के आधार पर किसी भी निर्धारित दवा को शुरू, बंद या न बदलें।',
              'यदि आपको डायबिटीज़, ब्लड प्रेशर, थायरॉइड, किडनी, हृदय या गर्भावस्था से जुड़ी स्थिति है, तो डाइट बदलने से पहले डॉक्टर से सलाह लें।',
              'किसी भी स्वास्थ्य आपातकाल या गंभीर लक्षण के लिए तुरंत डॉक्टर से संपर्क करें।',
            ],
          },
          {
            id: 'ai-calibration-hi',
            badge: 'ICMR-NIN और USDA मानक',
            heading: '3. AI अनुमान एवं ICMR-NIN कैलिब्रेशन सूचना',
            paragraphs: [
              'कैलोरी, मैक्रो और माइक्रोन्यूट्रिएंट्स के मान AI-आधारित पोषण अनुमान हैं जिन्हें ICMR-NIN और USDA संदर्भ मानकों के अनुसार कैलिब्रेट किया गया है।',
              'घर की रेसिपी, तेल या घी की मात्रा, पकाने के तरीके और कटोरी/सर्विंग के आकार के अनुसार वास्तविक पोषण मूल्य भिन्न हो सकते हैं।',
            ],
          },
        ],
      },
      terms: {
        title: 'नियम एवं शर्तें (Terms & Conditions)',
        intro:
          'खाता बनाने, फ्री ट्रायल शुरू करने या सब्सक्रिप्शन लेने पर आप HealthNutri AI के निम्नलिखित सरल नियमों से सहमत होते हैं।',
        sections: [
          {
            id: 'terms-purpose-hi',
            badge: 'दैनिक पोषण साथी',
            heading: '1. ऐप का उद्देश्य और स्वस्थ आहार मार्गदर्शन',
            paragraphs: [
              'HealthNutri AI उपयोगकर्ताओं को घर के खाने, ताज़ी सब्ज़ियों, फलों और ड्राई फ्रूट्स के ज़रिए अपनी दैनिक खाने की आदतें सुधारने और प्रोटीन, फैट्स, कार्ब्स, फाइबर व माइक्रोन्यूट्रिएंट्स को समझने में मदद करता है।',
              'यह ऐप किसी भी बीमारी का इलाज या मेडिकल डायग्नोसिस प्रदान नहीं करता है।',
            ],
          },
          {
            id: 'terms-ai-hi',
            badge: 'पोषण अनुमान',
            heading: '2. AI अनुमान और ICMR-NIN / USDA मानक',
            paragraphs: [
              'फूड स्कैनर और न्यूट्रिशन डेटाबेस के आंकड़े ICMR-NIN और USDA मानकों पर आधारित AI अनुमान हैं।',
              'घर के भोजन में तेल/घी की मात्रा और सर्विंग साइज़ के कारण वास्तविक मान थोड़े अलग हो सकते हैं।',
            ],
          },
          {
            id: 'terms-subscription-hi',
            badge: 'Cashfree Payments',
            heading: '3. सब्सक्रिप्शन, फ्री ट्रायल, कैंसिलेशन एवं रिफंड नियम',
            paragraphs: [
              'नए उपयोगकर्ता Starter प्लान के साथ शुरुआत कर सकते हैं या अपनी आवश्यकता अनुसार उच्च प्लान चुन सकते हैं।',
              `पेड प्लान Starter (${STARTER_PRICE}/माह), Plus (${PLUS_PRICE}/माह), Pro (${PRO_PRICE}/वर्ष) और Elite (${ELITE_PRICE}/वर्ष) में उपलब्ध हैं, जिनका सुरक्षित भुगतान Cashfree Payments (UPI, कार्ड आदि) के माध्यम से INR में प्रोसेस होता है।`,
            ],
            bullets: [
              'ऑटो-रिन्यूअल: यदि आप पहले रद्द नहीं करते हैं, तो हर बिलिंग चक्र (30 दिन या 365 दिन) के अंत में प्लान अपने-आप रिन्यू होता है।',
              'आसान कैंसिलेशन: आप अगले बिलिंग चक्र से पहले Profile → Manage Subscription में जाकर कभी भी बिना किसी छिपे शुल्क के प्लान रद्द कर सकते हैं।',
              `रिफंड और बिलिंग सहायता: किसी भी बिलिंग प्रश्न या रिफंड अनुरोध के लिए अपने रजिस्टर्ड ईमेल/मोबाइल नंबर के साथ ${LEGAL_SUPPORT_EMAIL} पर संपर्क करें।`,
            ],
          },
          {
            id: 'terms-eligibility-hi',
            badge: 'आयु और सही उपयोग',
            heading: '4. आयु पात्रता और स्वीकार्य उपयोग (18+)',
            paragraphs: [
              'यह सेवा 18+ वर्ष के व्यक्तियों (या माता-पिता/अभिभावक के मार्गदर्शन में नाबालिगों) के लिए है।',
              'कृपया केवल खाने-पीने की चीज़ों, फलों, सब्ज़ियों या ड्राई फ्रूट्स की फोटो स्कैन करें। नॉन-फूड स्पैम, आपत्तिजनक सामग्री या किसी अन्य व्यक्ति की बिना अनुमति फोटो अपलोड करना सख्त मना है।',
            ],
          },
          {
            id: 'terms-google-maps-hi',
            badge: 'Google Maps Platform',
            heading: '5. नज़दीकी स्टोर और डाइटीशियन मैप (Google Maps नियम)',
            paragraphs: [
              'HealthNutri AI आपको नज़दीकी किराना, सब्ज़ी मंडी, डेयरी बूथ और डाइटीशियन खोजने के लिए Google Maps Platform सुविधाएँ प्रदान करता है।',
              'मैप सुविधाओं का उपयोग Google Maps Additional Terms of Service (https://maps.google.com/help/terms_maps/) और Google Privacy Policy (https://policies.google.com/privacy) के अधीन है। GPS लोकेशन केवल आपकी स्पष्ट अनुमति ("GPS" बटन दबाने) पर ही उपयोग की जाती है।',
            ],
          },
        ],
      },
      privacy: {
        title: 'गोपनीयता नीति (Privacy Policy)',
        intro:
          'आपका व्यक्तिगत स्वास्थ्य डेटा सुरक्षित और निजी है। हमारी नीति भारत के डिजिटल पर्सनल डेटा प्रोटेक्शन (DPDP) अधिनियम के अनुरूप है।',
        sections: [
          {
            id: 'privacy-dpdp-hi',
            badge: 'भारत DPDP अधिनियम अनुरूप',
            heading: '1. आपका डेटा और भारत का DPDP अधिनियम',
            paragraphs: [
              'हम केवल आपके दैनिक पोषण लक्ष्य तय करने और खाते की सुरक्षा के लिए आवश्यक जानकारी (नाम, ईमेल, +91 मोबाइल, आयु, ऊँचाई, वज़न, भोजन लॉग और प्रोग्रेस फोटो) सुरक्षित रखते हैं।',
              'आपका डेटा भारत के Digital Personal Data Protection (DPDP) Act के सिद्धांतों के अनुसार केवल आपकी व्यक्तिगत ट्रैकिंग के लिए उपयोग किया जाता है।',
            ],
          },
          {
            id: 'privacy-photos-hi',
            badge: 'पूरी तरह निजी',
            heading: '2. भोजन और प्रोग्रेस फोटो की गोपनीयता',
            paragraphs: [
              'आपके द्वारा अपलोड की गई भोजन की फोटो, बॉडी/स्किन प्रोग्रेस फोटो, मील लॉग और शारीरिक माप पूरी तरह निजी रहते हैं और इन्हें कभी भी किसी थर्ड-पार्टी को बेचा या साझा नहीं किया जाता।',
              'भुगतान Cashfree Payments द्वारा सुरक्षित रूप से प्रोसेस किए जाते हैं; HealthNutri AI आपका पूरा कार्ड नंबर, CVV या UPI PIN कभी सेव नहीं करता।',
            ],
          },
          {
            id: 'privacy-deletion-hi',
            badge: 'पूर्ण डेटा नियंत्रण',
            heading: '3. खाता और डेटा स्थायी रूप से हटाना',
            paragraphs: [
              'आप Profile टैब से कभी भी अपनी PDF न्यूट्रिशन रिपोर्ट डाउनलोड कर सकते हैं या Profile → Account Actions में "Delete Account & Data" (Delete Account) का उपयोग करके अपना पूरा खाता, मील लॉग, वज़न रिकॉर्ड और प्रोग्रेस फोटो स्थायी रूप से हटा सकते हैं।',
              `गोपनीयता या डेटा सहायता के लिए हमें ${LEGAL_SUPPORT_EMAIL} पर ईमेल करें। मैप के लिए GPS अनुमति कभी भी ब्राउज़र सेटिंग्स से बंद की जा सकती है।`,
            ],
          },
        ],
      },
    },
  },
};

export function getLegalDocument(language: LegalLanguage): LegalDocumentBundle {
  return LEGAL_DOCUMENTS[language] ?? LEGAL_DOCUMENTS.EN;
}

export function normalizeLegalLanguage(lang?: string): LegalLanguage {
  return lang === 'HI' ? 'HI' : 'EN';
}
