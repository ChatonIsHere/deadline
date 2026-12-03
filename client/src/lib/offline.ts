import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

/**
 * Whether the board can be reached: "the link". The browser's own online flag only knows
 * about the network, not the server (a deploy, a captive portal), so requests say too: a
 * saved answer from the service worker (client/sw.js) or a failed fetch means it's down, a
 * fresh answer or the live socket connecting means it's up. While down, the server is
 * asked every few seconds. React Query follows it, so queries refresh when it comes back.
 */
let up = navigator.onLine;
const listeners = new Set<() => void>();

function set(next: boolean) {
    if (next === up) return;
    up = next;
    listeners.forEach((fn) => fn());
    if (!up) scheduleProbe();
}

export const linkUp = () => up;
export const markOnline = () => set(true);
export const markOffline = () => set(false);

export function onLinkChange(fn: () => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
}

/** True while the board can't be reached. */
export const useOffline = () => useSyncExternalStore(onLinkChange, () => !up);

/** Asks the server itself, past the saved copies, whether it's there. */
export async function probe(): Promise<boolean> {
    try {
        const res = await fetch('/api/config', { cache: 'no-store', headers: { 'X-Deadline-Probe': '1' } });
        set(res.ok);
    } catch {
        set(false);
    }
    return up;
}

let probing: ReturnType<typeof setTimeout> | null = null;
function scheduleProbe() {
    if (probing) return;
    probing = setTimeout(async () => {
        probing = null;
        if (!up && !(await probe())) scheduleProbe();
    }, 8000);
}

/** Resolves when the link comes back, or after a while (to try again either way). */
export function waitForLink(): Promise<void> {
    return new Promise((resolve) => {
        const timer = setTimeout(done, 10_000);
        const off = onLinkChange(() => up && done());
        function done() {
            clearTimeout(timer);
            off();
            resolve();
        }
    });
}

window.addEventListener('offline', () => set(false));
window.addEventListener('online', () => void probe());
// Phones freeze background tabs: check again on coming back
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !up) void probe();
});

onlineManager.setOnline(up);
onlineManager.setEventListener((setOnline) => onLinkChange(() => setOnline(up)));

/** The service worker: push notifications, and the board offline. */
export function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const register = () => void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
}

/**
 * Wipes the board's data saved on this device: on logout, or when the session has ended.
 * Chat messages waiting to send go too, unless `keepQueued` (clearing from settings).
 */
export async function forgetSavedData({ keepQueued = false } = {}) {
    if (!keepQueued) localStorage.removeItem(OUTBOX_KEY);
    localStorage.removeItem(MINI_CHATS_KEY);
    if ('caches' in window) await caches.delete('deadline-data').catch(() => false);
}

/** Where queued chat messages wait (see outbox.ts). Here so wiping doesn't pull the chat code in. */
export const OUTBOX_KEY = 'deadline-outbox';
/** Which chats are open in mini windows on this device (see mini-chats.ts). */
export const MINI_CHATS_KEY = 'deadline-mini-chats';

/** The next load skips the boot screen: for reloads the app does itself, which are navigation, not a fresh start. */
export function quickBootNext() {
    try {
        sessionStorage.setItem('deadline-quick-boot', '1');
    } catch {
        // Private mode with storage off: the boot screen shows, nothing worse
    }
}
