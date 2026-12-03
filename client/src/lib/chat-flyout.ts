import { useSyncExternalStore } from 'react';

// The earlier mini windows kept their list on the device; nothing does now
localStorage.removeItem('deadline-mini-chats');

/** The chat open in the panel beside the side tab, if any (see ChatFlyout) */
let openId: string | null = null;
const listeners = new Set<() => void>();

const set = (id: string | null) => {
    if (id === openId) return;
    openId = id;
    for (const l of listeners) l();
};

/** Opens a chat in the panel beside the side tab, in place of any other; the one already open closes. */
export const toggleChatFlyout = (id: string) => set(openId === id ? null : id);
export const openChatFlyout = (id: string) => set(id);
export const closeChatFlyout = () => set(null);

/** The chat open in the panel beside the side tab, or null. */
export function useChatFlyout(): string | null {
    return useSyncExternalStore(
        (fn) => {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        () => openId,
    );
}
