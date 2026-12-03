import { useSyncExternalStore } from 'react';

/** Chrome, Edge and Android's "install this app" prompt, which the page has to keep for later. */
interface InstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallState =
    /** Already running as the installed app */
    | 'installed'
    /** The browser offers it: the button can ask */
    | 'ready'
    /** iPhone and iPad: Share, then Add to Home Screen */
    | 'ios'
    /** This browser doesn't offer it (or it's installed and the browser won't say) */
    | 'unavailable';

let deferred: InstallPromptEvent | null = null;
let installed = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((fn) => fn());

/** Called at startup: browsers offer the prompt once, early. */
export function captureInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferred = e as InstallPromptEvent;
        changed();
    });
    window.addEventListener('appinstalled', () => {
        deferred = null;
        installed = true;
        changed();
    });
}

const state = (): InstallState => {
    if (installed) return 'installed';
    if (deferred) return 'ready';
    if (/iPad|iPhone|iPod/.test(navigator.userAgent)) return 'ios';
    return 'unavailable';
};

export const useInstallState = () =>
    useSyncExternalStore((fn) => {
        listeners.add(fn);
        return () => void listeners.delete(fn);
    }, state);

/** Shows the browser's install prompt. Call from a click. */
export async function install(): Promise<boolean> {
    const event = deferred;
    if (!event) return false;
    await event.prompt();
    const { outcome } = await event.userChoice;
    // Each event can only be used once
    deferred = null;
    changed();
    return outcome === 'accepted';
}
