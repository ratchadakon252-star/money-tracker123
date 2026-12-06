/*
 * The app is meant to be used installed, not in a browser tab.
 * This file knows: is it installed? which device? and keeps the browser's
 * install offer (beforeinstallprompt), which fires early, before React starts.
 * Import it first in main.tsx.
 */

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let offer: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const ping = () => listeners.forEach((f) => f());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    // Stop the small default bar; our page shows the button instead.
    e.preventDefault();
    offer = e as InstallEvent;
    ping();
  });
  window.addEventListener('appinstalled', () => {
    // A fresh install starts fresh: welcome slides, questions and tour show again.
    // (Removing the app does not clear the browser's saved data, so we do it here.)
    try {
      for (const k of ['mt.welcome.v1', 'mt.profile.v1', 'mt.tour.v1']) localStorage.removeItem(k);
    } catch {
      /* private mode */
    }
    installed = true;
    offer = null;
    ping();
  });
}

export function onInstallChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

export const canPrompt = () => offer !== null;
export const justInstalled = () => installed;

/** Shows the browser's own install window. Returns what the user chose. */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const e = offer;
  if (!e) return 'unavailable';
  // An offer can be used once. After a "cancel" we fall back to the menu steps.
  offer = null;
  ping();
  try {
    await e.prompt();
    const { outcome } = await e.userChoice;
    return outcome;
  } catch {
    return 'unavailable';
  }
}

/** Opened from the home screen / installed window, not a browser tab. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return true;
  const mq = (q: string) => window.matchMedia?.(q).matches ?? false;
  return (
    mq('(display-mode: standalone)') ||
    mq('(display-mode: fullscreen)') ||
    mq('(display-mode: minimal-ui)') ||
    mq('(display-mode: window-controls-overlay)') ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export type Device = 'ios' | 'android' | 'desktop';
export type Browser = 'line' | 'facebook' | 'instagram' | 'other-inapp' | 'safari' | 'chrome' | 'edge' | 'samsung' | 'firefox' | 'other';

export function device(ua = navigator.userAgent): Device {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

export function browser(ua = navigator.userAgent): Browser {
  if (/\bLine\//i.test(ua)) return 'line';
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'facebook';
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/; wv\)|TikTok|musical_ly|Twitter/i.test(ua)) return 'other-inapp';
  if (/SamsungBrowser/i.test(ua)) return 'samsung';
  if (/Edg(A|iOS)?\//.test(ua)) return 'edge';
  if (/Firefox|FxiOS/.test(ua)) return 'firefox';
  if (/CriOS|Chrome/.test(ua)) return 'chrome';
  if (/Safari/.test(ua)) return 'safari';
  return 'other';
}

/**
 * LINE's own browser cannot install apps. LINE opens a link in the phone's real
 * browser when it carries ?openExternalBrowser=1, so we bounce once.
 * Returns true when it is navigating away.
 */
export function leaveLineBrowser(): boolean {
  if (typeof window === 'undefined' || browser() !== 'line') return false;
  const url = new URL(window.location.href);
  if (url.searchParams.get('openExternalBrowser') === '1') return false;
  url.searchParams.set('openExternalBrowser', '1');
  window.location.replace(url.toString());
  return true;
}
