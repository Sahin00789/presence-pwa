import { useSyncExternalStore } from 'react';

/**
 * PWA install support shared by both role dashboards.
 *
 * The browser fires `beforeinstallprompt` at most once and only on Chromium;
 * Safari (and some desktops) require the user to install from the browser UI.
 * We keep a single module-level snapshot so every install button in the app
 * stays in sync and the captured prompt can be reused from any menu.
 */
export type PwaInstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export type PwaInstallSnapshot = {
  /** Already running from an installed app window. */
  installed: boolean;
  /** A native Chrome/Edge install prompt is ready to use. */
  canPrompt: boolean;
  isIos: boolean;
  isAndroid: boolean;
  isSafari: boolean;
  isFirefox: boolean;
};

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

const hasWindow = typeof window !== 'undefined';

function detectStandalone() {
  if (!hasWindow) return false;
  const matches = (query: string) => {
    try {
      return window.matchMedia(query).matches;
    } catch {
      return false;
    }
  };
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone
    || matches('(display-mode: standalone)')
    || matches('(display-mode: window-controls-overlay)');
}

function detectPlatform() {
  if (!hasWindow) {
    return { isIos: false, isAndroid: false, isSafari: false, isFirefox: false };
  }
  const ua = navigator.userAgent;
  const isAndroid = /android/i.test(ua);
  const isIos = /iphone|ipad|ipod/i.test(ua)
    || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const isSafari = /safari/i.test(ua) && !/chrome|chromium|crios|fxios|edgios|opios|android/i.test(ua);
  const isFirefox = /firefox|fxios/i.test(ua);
  return { isIos, isAndroid, isSafari, isFirefox };
}

const platform = detectPlatform();
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = detectStandalone();
let snapshot: PwaInstallSnapshot = buildSnapshot();

const listeners = new Set<() => void>();

function buildSnapshot(): PwaInstallSnapshot {
  return {
    installed,
    canPrompt: deferredPrompt !== null,
    ...platform,
  };
}

function publish() {
  snapshot = buildSnapshot();
  listeners.forEach(listener => listener());
}

if (hasWindow) {
  window.addEventListener('beforeinstallprompt', event => {
    // Keep the mini-infobar out of the way and trigger the prompt from our button.
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    publish();
  });

  window.addEventListener('appinstalled', () => {
    installed = true;
    deferredPrompt = null;
    publish();
  });

  // The display mode changes when the app is launched from the home screen.
  ['(display-mode: standalone)', '(display-mode: window-controls-overlay)'].forEach(query => {
    try {
      const media = window.matchMedia(query);
      const onChange = () => {
        installed = detectStandalone();
        publish();
      };
      if (typeof media.addEventListener === 'function') media.addEventListener('change', onChange);
      else media.addListener?.(onChange);
    } catch {
      // matchMedia is unavailable in unusual embedded browsers.
    }
  });
}

export function subscribePwaInstall(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPwaInstallSnapshot() {
  return snapshot;
}

export function usePwaInstall() {
  return useSyncExternalStore(subscribePwaInstall, getPwaInstallSnapshot, getPwaInstallSnapshot);
}

export async function promptPwaInstall(): Promise<PwaInstallOutcome> {
  if (installed) return 'unavailable';
  const event = deferredPrompt;
  if (!event) return 'unavailable';

  // A captured prompt can only be used once.
  deferredPrompt = null;
  publish();

  try {
    await event.prompt();
    const choice = await event.userChoice;
    if (choice.outcome === 'accepted') installed = true;
    publish();
    return choice.outcome;
  } catch {
    publish();
    return 'unavailable';
  }
}
