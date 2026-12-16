import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DUPLICATE_ACCOUNT_MESSAGE,
  EMAIL_NOT_FOUND_MESSAGE,
  isDuplicateAuthError,
  isPhoneIdentifierInput,
  mapFirebasePasswordAuthError,
  mapGoogleAuthError,
  mapPhoneOtpAuthError,
  MOBILE_NOT_FOUND_MESSAGE,
  normalizeIndianMobileE164,
  shouldFallbackToRedirectAuth,
  toPhoneIndexKey,
  WRONG_PASSWORD_MESSAGE,
} from './authFlowHelpers.ts';

test('normalizeIndianMobileE164 and toPhoneIndexKey normalize +91 formats consistently', () => {
  assert.equal(normalizeIndianMobileE164('9876543210'), '+919876543210');
  assert.equal(normalizeIndianMobileE164('+91 98765 43210'), '+919876543210');
  assert.equal(normalizeIndianMobileE164('09876543210'), '+919876543210');
  assert.equal(normalizeIndianMobileE164('919876543210'), '+919876543210');
  assert.equal(normalizeIndianMobileE164('1234567890'), null);
  assert.equal(normalizeIndianMobileE164('98765'), null);

  assert.equal(toPhoneIndexKey('+919876543210'), '919876543210');
  assert.equal(toPhoneIndexKey('9876543210'), '919876543210');
  assert.equal(toPhoneIndexKey('5123456789'), null);
});

test('isPhoneIdentifierInput distinguishes phone numbers from email addresses', () => {
  assert.equal(isPhoneIdentifierInput('9876543210'), true);
  assert.equal(isPhoneIdentifierInput('+91 9876543210'), true);
  assert.equal(isPhoneIdentifierInput('98765'), false);
  assert.equal(isPhoneIdentifierInput('user@example.com'), false);
});

test('shouldFallbackToRedirectAuth triggers redirect fallback for popup/WebView errors and not provider-disabled', () => {
  assert.equal(shouldFallbackToRedirectAuth({ code: 'auth/popup-blocked' }), true);
  assert.equal(shouldFallbackToRedirectAuth({ code: 'auth/popup-closed-by-user' }), true);
  assert.equal(shouldFallbackToRedirectAuth({ code: 'auth/cancelled-popup-request' }), true);
  assert.equal(
    shouldFallbackToRedirectAuth({ code: 'auth/operation-not-supported-in-this-environment' }),
    true,
  );
  assert.equal(
    shouldFallbackToRedirectAuth(new Error('Cross-Origin-Opener-Policy blocked window.open')),
    true,
  );

  assert.equal(shouldFallbackToRedirectAuth({ code: 'auth/operation-not-allowed' }), false);
  assert.equal(shouldFallbackToRedirectAuth({ code: 'auth/unauthorized-domain' }), false);
  assert.equal(shouldFallbackToRedirectAuth({ code: 'auth/configuration-not-found' }), false);
});

test('mapGoogleAuthError never mentions preview browser restriction copy', () => {
  const msg1 = mapGoogleAuthError({ code: 'auth/popup-blocked' });
  const msg2 = mapGoogleAuthError({ code: 'auth/unauthorized-domain' });
  const msg3 = mapGoogleAuthError({ code: 'auth/network-request-failed' });
  for (const msg of [msg1, msg2, msg3]) {
    assert.equal(msg.toLowerCase().includes('preview browser'), false);
  }
});

test('mapFirebasePasswordAuthError returns exact Hindi/Hinglish errors for wrong password & missing account', () => {
  assert.equal(
    mapFirebasePasswordAuthError({ code: 'auth/wrong-password' }, { isMobileLogin: true }),
    WRONG_PASSWORD_MESSAGE,
  );
  assert.equal(
    mapFirebasePasswordAuthError({ code: 'auth/invalid-credential' }, { isMobileLogin: true }),
    WRONG_PASSWORD_MESSAGE,
  );
  assert.equal(
    mapFirebasePasswordAuthError(
      { code: 'auth/invalid-credential' },
      { isMobileLogin: false, emailKnownToExist: true },
    ),
    WRONG_PASSWORD_MESSAGE,
  );
  assert.equal(
    mapFirebasePasswordAuthError({ code: 'auth/user-not-found' }, { isMobileLogin: true }),
    MOBILE_NOT_FOUND_MESSAGE,
  );
  assert.equal(
    mapFirebasePasswordAuthError({ code: 'auth/user-not-found' }, { isMobileLogin: false }),
    EMAIL_NOT_FOUND_MESSAGE,
  );
});

test('duplicate error helpers & OTP error mapping produce clean actionable copy', () => {
  assert.equal(isDuplicateAuthError({ code: 'auth/email-already-in-use' }), true);
  assert.equal(isDuplicateAuthError({ code: 'auth/wrong-password' }), false);
  assert.match(DUPLICATE_ACCOUNT_MESSAGE, /pehle se registered hai/i);

  assert.match(mapPhoneOtpAuthError({ code: 'auth/invalid-verification-code' }), /galat otp/i);
  assert.match(mapPhoneOtpAuthError({ code: 'auth/operation-not-allowed' }), /firebase console/i);
});
