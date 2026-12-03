import { useSyncExternalStore } from 'react';
import { MINI_CHATS_KEY } from '@/lib/offline';

/** A chat open in a mini window, and whether it's folded down to its title bar */
export interface MiniChat {
    id: string;
    min: boolean;
}

/** The most windows open at once: opening another closes the one opened longest ago */
export const MAX_MINI_CHATS = 3;

const load = (): MiniChat[] => {
    try {
        const raw = JSON.parse(localStorage.getItem(MINI_CHATS_KEY) ?? '[]') as unknown;
        return Array.isArray(raw) ? raw.filter((c): c is MiniChat => typeof c?.id === 'string').map((c) => ({ id: c.id, min: !!c.min })).slice(0, MAX_MINI_CHATS) : [];
    } catch {
        return [];
    }
};

/** Newest first: the first sits nearest the side tab */
let open: MiniChat[] = load();
const listeners = new Set<() => void>();

const save = (next: MiniChat[]) => {
    open = next;
    if (next.length) localStorage.setItem(MINI_CHATS_KEY, JSON.stringify(next));
    else localStorage.removeItem(MINI_CHATS_KEY);
    for (const l of listeners) l();
};

// Another tab opening or closing one keeps this one in step
window.addEventListener('storage', (e) => {
    if (e.key !== MINI_CHATS_KEY) return;
    open = load();
    for (const l of listeners) l();
});

/** Opens a chat in a mini window, or unfolds it if it's open, nearest the side tab. */
export function openMiniChat(id: string) {
    save([{ id, min: false }, ...open.filter((c) => c.id !== id)].slice(0, MAX_MINI_CHATS));
}

export function closeMiniChat(id: string) {
    save(open.filter((c) => c.id !== id));
}

/** Folds a window down to its title bar, or unfolds it. */
export function toggleMiniChat(id: string) {
    save(open.map((c) => (c.id === id ? { ...c, min: !c.min } : c)));
}

/** The chats open in mini windows on this device, newest first. */
export function useMiniChats(): MiniChat[] {
    return useSyncExternalStore(
        (fn) => {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        () => open,
    );
}
