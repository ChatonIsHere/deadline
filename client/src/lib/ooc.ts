import { OOC_HIDE_MS } from '@shared/schemas';
import { useEffect, useState, useSyncExternalStore } from 'react';

/**
 * Out-of-character messages more than a day old are tucked away in chats, until you ask to
 * see them. That choice is this device's, for every chat.
 */
const KEY = 'deadline-show-ooc';
let show = localStorage.getItem(KEY) === '1';
const listeners = new Set<() => void>();

export function setShowOoc(on: boolean) {
    show = on;
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
    for (const l of listeners) l();
}

/** Whether old OOC messages are showing. */
export function useShowOoc(): boolean {
    return useSyncExternalStore(
        (fn) => {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        () => show,
    );
}

/** Now, a minute at a time, so OOC messages tuck themselves away as they turn a day old. */
export function useMinute(): number {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 60_000);
        return () => clearInterval(timer);
    }, []);
    return now;
}

/** An OOC message old enough to be tucked away. */
export const isOldOoc = (m: { ooc: boolean; createdAt: number }, now: number) => m.ooc && now - m.createdAt > OOC_HIDE_MS;
