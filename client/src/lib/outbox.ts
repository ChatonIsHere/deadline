import type { ChatSticker } from '@shared/chat-text';
import type { ChatMessageView } from '@shared/schemas';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { api, OfflineError } from '@/lib/api';
import { upsertMessage } from '@/lib/live';
import { linkUp, onLinkChange, OUTBOX_KEY } from '@/lib/offline';

/**
 * Chat messages written while offline. They wait here (in this browser's storage, so a
 * reload keeps them) and go out in order when the link is back. One that the server turns
 * down stays, marked with why, to try again or throw away. Logging out wipes them.
 */
export interface QueuedMessage {
    /** This browser's own ID for it */
    id: string;
    /** Who wrote it, so someone else signing in here doesn't send it */
    userId: string;
    chatId: string;
    /** What goes to the server, as the composer would have sent it */
    payload: { asRunnerId: string; body: string; imageIds: string[]; stickerIds: string[]; cards: { kind: string; id: string }[] };
    /** For showing it while it waits */
    stickers: ChatSticker[];
    cardLabels: string[];
    queuedAt: number;
    /** Why the server turned it down last time. Not set while it's only waiting. */
    error?: string;
}

const read = (): QueuedMessage[] => {
    try {
        return JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '[]') as QueuedMessage[];
    } catch {
        return [];
    }
};

let snapshot = read();
const listeners = new Set<() => void>();

function write(next: QueuedMessage[]) {
    if (next.length) localStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
    else localStorage.removeItem(OUTBOX_KEY);
    snapshot = next;
    listeners.forEach((fn) => fn());
}

// Another tab queued, sent or logged out
window.addEventListener('storage', (e) => {
    if (e.key !== OUTBOX_KEY && e.key !== null) return;
    snapshot = read();
    listeners.forEach((fn) => fn());
});

const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => void listeners.delete(fn);
};

/** What's waiting to go to this chat, oldest first. */
export function useQueued(chatId: string): QueuedMessage[] {
    const all = useSyncExternalStore(subscribe, () => snapshot);
    return all.filter((m) => m.chatId === chatId);
}

export function enqueue(message: Omit<QueuedMessage, 'id' | 'queuedAt'>) {
    write([...read(), { ...message, id: crypto.randomUUID(), queuedAt: Date.now() }]);
}

export const discard = (id: string) => write(read().filter((m) => m.id !== id));

/** Tries one that was turned down again. */
export function retry(id: string, queryClient: QueryClient, userId: string) {
    write(read().map((m) => (m.id === id ? { ...m, error: undefined } : m)));
    void flush(queryClient, userId);
}

let flushing = false;

/**
 * Sends what's waiting, in order. Across tabs only one sends at a time (each re-reads the
 * list once it has the lock), so nothing goes twice.
 */
async function flush(queryClient: QueryClient, userId: string) {
    if (flushing || !linkUp()) return;
    if (!read().some((m) => m.userId === userId && !m.error)) return;
    flushing = true;
    const run = async () => {
        let sent = 0;
        for (;;) {
            const next = read().find((m) => m.userId === userId && !m.error);
            if (!next) break;
            try {
                const message = await api<ChatMessageView>(`/api/chats/${next.chatId}/messages`, 'POST', next.payload);
                discard(next.id);
                upsertMessage(queryClient, message);
                sent += 1;
            } catch (err) {
                if (err instanceof OfflineError) break;
                const why = (err as Error).message;
                write(read().map((m) => (m.id === next.id ? { ...m, error: why } : m)));
                toast.error(`a queued message didn't send: ${why}`);
            }
        }
        if (sent) {
            void queryClient.invalidateQueries({ queryKey: ['chats'] });
            toast.success(sent === 1 ? 'link restored. queued message sent.' : `link restored. ${sent} queued messages sent.`);
        }
    };
    try {
        if (navigator.locks) await navigator.locks.request('deadline-outbox', run);
        else await run();
    } finally {
        flushing = false;
    }
}

/** Sends what's waiting now, and whenever the link comes back. For the signed in layout. */
export function useOutbox(userId: string) {
    const queryClient = useQueryClient();
    useEffect(() => {
        void flush(queryClient, userId);
        return onLinkChange(() => void flush(queryClient, userId));
    }, [queryClient, userId]);
}
