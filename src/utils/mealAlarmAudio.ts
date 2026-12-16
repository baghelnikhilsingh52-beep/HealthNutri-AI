/**
 * Web Audio API looping chime ringtone + SpeechSynthesis voice alert + Browser Push Notification
 * Zero external audio assets required — works offline and reliably in all modern browsers.
 */

let audioCtx: AudioContext | null = null;
let alarmLoopTimer: ReturnType<typeof setInterval> | null = null;

function playSingleChimePattern(): void {
  if (typeof window === 'undefined') return;
  const AudioContextCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return;

  try {
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }

    const now = audioCtx.currentTime;
    // Pleasant ascending warm bell arpeggio (C5 -> E5 -> G5 -> C6)
    const notes = [
      { freq: 523.25, start: 0.0, duration: 0.24 },
      { freq: 659.25, start: 0.22, duration: 0.24 },
      { freq: 783.99, start: 0.44, duration: 0.28 },
      { freq: 1046.5, start: 0.72, duration: 0.48 },
    ];

    notes.forEach(({ freq, start, duration }) => {
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + start);
      osc.stop(now + start + duration + 0.05);
    });
  } catch {
    // Browser autoplay guard or headless environment without audio output
  }
}

export function startMealAlarmSound(): void {
  stopMealAlarmSound();
  playSingleChimePattern();
  alarmLoopTimer = setInterval(() => {
    playSingleChimePattern();
  }, 2400);
}

export function stopMealAlarmSound(): void {
  if (alarmLoopTimer) {
    clearInterval(alarmLoopTimer);
    alarmLoopTimer = null;
  }
}

export function buildMealVoiceAnnouncement(slotLabel: string, dishName: string): string {
  return `Khana khane ka time ho gaya! It is time for your ${slotLabel}: ${dishName}.`;
}

export function speakMealAlarmAnnouncement(slotLabel: string, dishName: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      buildMealVoiceAnnouncement(slotLabel, dishName),
    );
    utterance.lang = 'en-IN';
    utterance.rate = 0.96;
    utterance.pitch = 1.02;
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis restrictions in headless or unsupported browsers
  }
}

export function stopMealAlarmVoice(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}

export async function requestMealNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'default';
  }
}

export function showMealBrowserNotification(
  slotLabel: string,
  dishName: string,
  timeLabel: string,
): void {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(`HealthNutri AI · ${slotLabel} (${timeLabel})`, {
      body: `Khana khane ka time ho gaya! Time for: ${dishName}`,
      tag: `healthnutri-meal-${slotLabel}`,
    });
  } catch {
    // Ignore notification errors in sandboxed iframes
  }
}
