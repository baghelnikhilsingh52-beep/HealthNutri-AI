import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { PlannedMealSlot } from '../types/nutriscan';
import { auth } from './firebase';

/**
 * Validated user-delegated Google Workspace OAuth scopes (persisted via set_up_oauth).
 * Access tokens are cached STRICTLY in memory and cleared on sign-out.
 */
export const WORKSPACE_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/chat.spaces.readonly',
  'https://www.googleapis.com/auth/chat.messages.readonly',
  'https://www.googleapis.com/auth/chat.messages.create',
] as const;

export const GOOGLE_CHAT_CONSOLE_CONFIG_URL = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${firebaseConfig.projectId}`;

const workspaceProvider = new GoogleAuthProvider();
for (const scope of WORKSPACE_OAUTH_SCOPES) {
  workspaceProvider.addScope(scope);
}
workspaceProvider.setCustomParameters({ prompt: 'consent select_account' });

// Strict in-memory token cache (never stored in localStorage or sessionStorage)
let cachedWorkspaceAccessToken: string | null = null;
let cachedWorkspaceEmail: string | null = null;
let isWorkspaceSigningIn = false;

onAuthStateChanged(auth, (user) => {
  if (!user && !isWorkspaceSigningIn) {
    cachedWorkspaceAccessToken = null;
    cachedWorkspaceEmail = null;
  }
});

export interface WorkspaceConnectionState {
  connected: boolean;
  email: string | null;
}

export function getWorkspaceConnectionState(): WorkspaceConnectionState {
  return {
    connected: Boolean(cachedWorkspaceAccessToken),
    email: cachedWorkspaceEmail,
  };
}

export function getWorkspaceAccessToken(): string | null {
  return cachedWorkspaceAccessToken;
}

export function clearWorkspaceSession(): void {
  cachedWorkspaceAccessToken = null;
  cachedWorkspaceEmail = null;
}

export async function connectGoogleWorkspace(): Promise<{
  email: string;
  accessToken: string;
}> {
  isWorkspaceSigningIn = true;
  try {
    const result = await signInWithPopup(auth, workspaceProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken ?? null;
    if (!accessToken) {
      throw new Error('Could not obtain a Google Workspace access token. Please try again.');
    }
    cachedWorkspaceAccessToken = accessToken;
    cachedWorkspaceEmail = result.user.email ?? 'Google Account';
    return {
      email: cachedWorkspaceEmail,
      accessToken,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/popup-closed-by-user') {
      throw new Error('Google sign-in popup was closed before finishing.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('Please allow popups for this site to connect Google Calendar & Chat.');
    }
    throw new Error(
      err instanceof Error
        ? err.message
        : 'Could not connect Google Workspace right now. Please retry.',
    );
  } finally {
    isWorkspaceSigningIn = false;
  }
}

export interface GoogleCalendarEventItem {
  id: string;
  summary: string;
  startLabel: string;
  htmlLink?: string;
}

export async function listUpcomingGoogleCalendarEvents(
  maxResults = 8,
): Promise<GoogleCalendarEventItem[]> {
  const token = getWorkspaceAccessToken();
  if (!token) {
    throw new Error('Please sign in with Google first to view your Google Calendar events.');
  }

  const nowIso = encodeURIComponent(new Date().toISOString());
  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${nowIso}&singleEvents=true&orderBy=startTime&maxResults=${maxResults}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) {
    clearWorkspaceSession();
    throw new Error('Your Google session expired. Please reconnect Google Workspace.');
  }

  const data = (await res.json().catch(() => ({}))) as {
    items?: Array<{
      id?: string;
      summary?: string;
      htmlLink?: string;
      start?: { dateTime?: string; date?: string };
    }>;
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(data.error?.message || 'Unable to load Google Calendar events right now.');
  }

  return (data.items ?? []).map((item) => {
    const rawStart = item.start?.dateTime || item.start?.date || '';
    let startLabel = rawStart;
    if (rawStart) {
      const parsed = new Date(rawStart);
      if (!Number.isNaN(parsed.getTime())) {
        startLabel = parsed.toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
      }
    }
    return {
      id: item.id || `evt_${Math.random().toString(36).slice(2, 8)}`,
      summary: item.summary || 'Untitled Event',
      startLabel,
      htmlLink: item.htmlLink,
    };
  });
}

function buildIsoOffsetForDateTime(dateKey: string, time24: string, addMinutes = 0): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [hh, mm] = time24.split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 8, (mm || 0) + addMinutes, 0);
  const tzOffsetMin = -dt.getTimezoneOffset();
  const sign = tzOffsetMin >= 0 ? '+' : '-';
  const absOffset = Math.abs(tzOffsetMin);
  const offH = String(Math.floor(absOffset / 60)).padStart(2, '0');
  const offM = String(absOffset % 60).padStart(2, '0');
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}:00${sign}${offH}:${offM}`;
}

export async function syncMealSlotsToGoogleCalendar(input: {
  dateKey: string;
  slots: PlannedMealSlot[];
  userName: string;
}): Promise<{ createdCount: number; failedCount: number }> {
  const token = getWorkspaceAccessToken();
  if (!token) {
    throw new Error('Please connect Google Calendar before syncing meals.');
  }

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  let createdCount = 0;
  let failedCount = 0;

  for (const slot of input.slots) {
    const startIso = buildIsoOffsetForDateTime(input.dateKey, slot.time24, 0);
    const endIso = buildIsoOffsetForDateTime(input.dateKey, slot.time24, 30);

    const eventBody = {
      summary: `HealthNutri AI · ${slot.slotLabel}: ${slot.dishName}`,
      description: [
        `Scheduled meal for ${input.userName}`,
        `Portion: ${slot.portionNote}`,
        `Estimated Nutrition: ${slot.calories} kcal · Protein ${slot.protein}g · Carbs ${slot.carbs}g · Fats ${slot.fats}g`,
        'HealthNutri AI daily wellness schedule (not medical advice).',
      ].join('\n'),
      start: { dateTime: startIso, timeZone },
      end: { dateTime: endIso, timeZone },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 10 },
          { method: 'popup', minutes: 0 },
        ],
      },
    };

    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(eventBody),
    });

    if (res.status === 401) {
      clearWorkspaceSession();
      throw new Error('Your Google session expired. Please reconnect Google Calendar.');
    }

    if (res.ok) {
      createdCount += 1;
    } else {
      failedCount += 1;
    }
  }

  return { createdCount, failedCount };
}

export interface GoogleChatSpaceItem {
  name: string; // e.g. "spaces/AAAA..."
  displayName: string;
  spaceType?: string;
}

export interface GoogleChatSpacesResult {
  spaces: GoogleChatSpaceItem[];
  needsChatAppConfig?: boolean;
  needsWorkspaceAccount?: boolean;
  errorMessage?: string;
  consoleConfigUrl?: string;
}

export async function listGoogleChatSpaces(): Promise<GoogleChatSpacesResult> {
  const token = getWorkspaceAccessToken();
  if (!token) {
    return {
      spaces: [],
      errorMessage: 'Please connect Google Workspace first to browse your Google Chat spaces.',
    };
  }

  const res = await fetch('https://chat.googleapis.com/v1/spaces?pageSize=20', {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) {
    clearWorkspaceSession();
    return {
      spaces: [],
      errorMessage: 'Your Google session expired. Please reconnect Google Workspace.',
    };
  }

  const data = (await res.json().catch(() => ({}))) as {
    spaces?: Array<{ name?: string; displayName?: string; spaceType?: string }>;
    error?: { message?: string; status?: string; code?: number };
  };

  if (!res.ok) {
    const rawMsg = data.error?.message || '';
    if (res.status === 404 || /Google Chat app not found/i.test(rawMsg)) {
      return {
        spaces: [],
        needsChatAppConfig: true,
        consoleConfigUrl: GOOGLE_CHAT_CONSOLE_CONFIG_URL,
        errorMessage:
          'Google Chat app not found. To enable Google Chat messaging, complete the one-time Chat app configuration (App name, Avatar URL & Description) in Google Cloud Console.',
      };
    }
    if (res.status === 403 || /consumer|workspace|permission|not supported/i.test(rawMsg)) {
      return {
        spaces: [],
        needsWorkspaceAccount: true,
        consoleConfigUrl: GOOGLE_CHAT_CONSOLE_CONFIG_URL,
        errorMessage:
          'Google Chat API requires a Business or Enterprise Google Workspace account (consumer @gmail.com accounts are not supported by Google Chat API).',
      };
    }
    return {
      spaces: [],
      errorMessage: rawMsg || 'Could not load Google Chat spaces right now.',
      consoleConfigUrl: GOOGLE_CHAT_CONSOLE_CONFIG_URL,
    };
  }

  const spaces = (data.spaces ?? [])
    .filter((s) => typeof s.name === 'string' && s.name.length > 0)
    .map((s) => ({
      name: s.name!,
      displayName: s.displayName || s.name!.replace(/^spaces\//, 'Space '),
      spaceType: s.spaceType,
    }));

  return { spaces };
}

export async function sendGoogleChatSpaceMessage(input: {
  spaceName: string;
  text: string;
}): Promise<{ ok: boolean; error?: string; needsChatAppConfig?: boolean }> {
  const token = getWorkspaceAccessToken();
  if (!token) {
    return { ok: false, error: 'Please connect Google Workspace first.' };
  }

  const safeSpace = input.spaceName.trim();
  if (!/^spaces\/[a-zA-Z0-9_-]+$/.test(safeSpace)) {
    return { ok: false, error: 'Invalid Google Chat space selected.' };
  }

  const res = await fetch(`https://chat.googleapis.com/v1/${safeSpace}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text: input.text.slice(0, 3500) }),
  });

  if (res.status === 401) {
    clearWorkspaceSession();
    return { ok: false, error: 'Your Google session expired. Please reconnect Google Workspace.' };
  }

  const data = (await res.json().catch(() => ({}))) as {
    error?: { message?: string };
  };

  if (!res.ok) {
    const rawMsg = data.error?.message || '';
    if (res.status === 404 || /Google Chat app not found/i.test(rawMsg)) {
      return {
        ok: false,
        needsChatAppConfig: true,
        error:
          'Google Chat app not found. Configure the Chat app in Google Cloud Console before sending messages.',
      };
    }
    return {
      ok: false,
      error: rawMsg || 'Could not send message to Google Chat right now.',
    };
  }

  return { ok: true };
}
