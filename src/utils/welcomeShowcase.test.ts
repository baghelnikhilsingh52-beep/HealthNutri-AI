import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getActiveShowcasePhaseIndex,
  getTrimmedProgress,
  mapMicrosoftAuthError,
  MICROSOFT_CONFIGURING_MESSAGE,
  shouldLoopBrandVideo,
  VIDEO_TRIM_END_SEC,
} from './welcomeShowcase';

test('shouldLoopBrandVideo trims before 35s outro watermark', () => {
  assert.equal(shouldLoopBrandVideo(0), false);
  assert.equal(shouldLoopBrandVideo(18.5), false);
  assert.equal(shouldLoopBrandVideo(34.79), false);
  assert.equal(shouldLoopBrandVideo(VIDEO_TRIM_END_SEC), true);
  assert.equal(shouldLoopBrandVideo(35.0), true);
  assert.equal(shouldLoopBrandVideo(37.2), true);
});

test('getActiveShowcasePhaseIndex maps playback time to 3 synchronized value phases', () => {
  assert.equal(getActiveShowcasePhaseIndex(0), 0);
  assert.equal(getActiveShowcasePhaseIndex(8.9), 0);
  assert.equal(getActiveShowcasePhaseIndex(9.0), 1);
  assert.equal(getActiveShowcasePhaseIndex(17.9), 1);
  assert.equal(getActiveShowcasePhaseIndex(18.0), 2);
  assert.equal(getActiveShowcasePhaseIndex(34.5), 2);
});

test('getTrimmedProgress clamps cleanly between 0 and 1 across trimmed duration', () => {
  assert.equal(getTrimmedProgress(-2), 0);
  assert.equal(getTrimmedProgress(0), 0);
  assert.ok(Math.abs(getTrimmedProgress(VIDEO_TRIM_END_SEC / 2) - 0.5) < 0.001);
  assert.equal(getTrimmedProgress(40), 1);
});

test('mapMicrosoftAuthError returns clear non-crashing message when provider is unconfigured', () => {
  assert.equal(
    mapMicrosoftAuthError({ code: 'auth/operation-not-allowed', message: 'Firebase error' }),
    MICROSOFT_CONFIGURING_MESSAGE,
  );
  assert.equal(
    mapMicrosoftAuthError(new Error('Firebase: Error (auth/configuration-not-found).')),
    MICROSOFT_CONFIGURING_MESSAGE,
  );
  assert.match(
    mapMicrosoftAuthError({ code: 'auth/popup-closed-by-user' }),
    /closed before completing/i,
  );
});
