import { useEffect, useRef, useSyncExternalStore } from 'react';

/**
 * What's new since you were last here: live gigs and news stories this device hasn't shown
 * you yet. Kept per player in this browser's storage, as IDs (gigs don't say when they went
 * live, only when they were first drafted). The first visit on a device marks everything as
 * seen, so nothing's "new" just for being old. A page shows its markers for as long as you're
 * on it, and leaving marks what it listed as seen. The channel bar counts them too.
 */
export type SeenKind = 'gigs' | 'news';

/** Plenty for a campaign's worth; the oldest drop off. */
const LIMIT = 1000;
const key = (userId: string, kind: SeenKind) => `deadline-seen:${userId}:${kind}`;
const listeners = new Set<() => void>();
const cache = new Map<string, Set<string> | null>();

/** The IDs seen, or null if this device has never shown this list. */
function seen(userId: string, kind: SeenKind): Set<string> | null {
    const k = key(userId, kind);
    if (!cache.has(k)) {
        try {
            const raw = localStorage.getItem(k);
            cache.set(k, raw ? new Set(JSON.parse(raw) as string[]) : null);
        } catch {
            cache.set(k, null);
        }
    }
    return cache.get(k)!;
}

export function markSeen(userId: string, kind: SeenKind, ids: string[]) {
    const before = seen(userId, kind);
    const all = [...(before ?? []), ...ids.filter((id) => !before?.has(id))];
    const kept = all.slice(-LIMIT);
    if (before && kept.length === before.size && ids.every((id) => before.has(id))) return;
    localStorage.setItem(key(userId, kind), JSON.stringify(kept));
    cache.set(key(userId, kind), new Set(kept));
    listeners.forEach((fn) => fn());
}

/** How many of these this device hasn't shown yet. None on a device that's never shown the list. */
export function countNew(userId: string, kind: SeenKind, ids: string[]): number {
    const s = seen(userId, kind);
    return s ? ids.filter((id) => !s.has(id)).length : 0;
}

/** The same, kept up to date: for the channel bar. */
export function useNewCount(userId: string, kind: SeenKind, ids: string[] | undefined): number {
    const version = useSyncExternalStore(
        (fn) => {
            listeners.add(fn);
            return () => void listeners.delete(fn);
        },
        () => seen(userId, kind),
    );
    void version;
    return ids ? countNew(userId, kind, ids) : 0;
}

/**
 * Which of these to mark new on a page. Fixed when the page opens, so the markers stay while
 * you look; anything that turns up meanwhile is new too. Leaving the page (or the tab going
 * to the background) marks everything it listed as seen.
 */
export function useNewMarkers(userId: string, kind: SeenKind, ids: string[] | undefined): Set<string> {
    const snapshot = useRef<Set<string> | null | undefined>(undefined);
    if (snapshot.current === undefined) snapshot.current = seen(userId, kind) && new Set(seen(userId, kind));
    const latest = useRef<string[]>([]);
    latest.current = ids ?? latest.current;
    useEffect(() => {
        const save = () => latest.current.length && markSeen(userId, kind, latest.current);
        const hidden = () => document.visibilityState === 'hidden' && save();
        document.addEventListener('visibilitychange', hidden);
        return () => {
            document.removeEventListener('visibilitychange', hidden);
            save();
        };
    }, [userId, kind]);
    const before = snapshot.current;
    // A first visit: nothing's new, and leaving records it all
    if (!before || !ids) return new Set();
    return new Set(ids.filter((id) => !before.has(id)));
}
