import type { ChatSticker } from '@shared/chat-text';
import type { NewFile } from '@shared/files';
import type { ChatMessageView } from '@shared/schemas';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { api, OfflineError } from '@/lib/api';
import { upsertMessage } from '@/lib/live';
import { linkUp, onLinkChange, OUTBOX_KEY } from '@/lib/offline';
import { play } from '@/lib/sound';

/**
 * Chat messages on their way out. Every message goes through here, so it shows in the chat
 * the moment it's sent (dimmed until the server has it) instead of after the round trip.
 * Offline they wait (in this browser's storage, so a reload keeps them) and go out in order
 * when the link is back. One the server turns down stays, marked with why, to try again or
 * throw away. Logging out wipes them.
 */
export interface QueuedMessage {
    /** This browser's own ID for it */
    id: string;
    /** Who wrote it, so someone else signing in here doesn't send it */
    userId: string;
    chatId: string;
    /** What goes to the server, as the composer would have sent it */
    payload: { asRunnerId: string | null; body: string; imageIds: string[]; stickerIds: string[]; cards: { kind: string; id: string }[]; files?: ({ id: string; link: boolean } | { file: NewFile })[]; ooc?: boolean; gifId?: string | null };
    /** For showing it while it waits */
    stickers: ChatSticker[];
    cardLabels: string[];
    queuedAt: number;
    /** Why the server turned it down last time. Not set while it's only waiting. */
    error?: string;
    /** It had to wait for the link, so its sending is worth a word */
    waited?: boolean;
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

/** Sends a chat message: it shows at once, and goes now or when the link is back. */
export function sendMessage(queryClient: QueryClient, message: Omit<QueuedMessage, 'id' | 'queuedAt' | 'waited'>) {
    write([...read(), { ...message, id: crypto.randomUUID(), queuedAt: Date.now(), waited: !linkUp() }]);
    play('send');
    void flush(queryClient, message.userId);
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
    const waiting = () => read().find((m) => m.userId === userId && !m.error);
    if (flushing || !linkUp() || !waiting()) return;
    flushing = true;
    let offline = false;
    const run = async () => {
        let caughtUp = 0;
        for (;;) {
            const next = waiting();
            if (!next) break;
            try {
                const message = await api<ChatMessageView>(`/api/chats/${next.chatId}/messages`, 'POST', next.payload);
                // Into the chat first, then out of the queue, so it never blinks out
                upsertMessage(queryClient, message);
                discard(next.id);
                if (next.waited) caughtUp += 1;
            } catch (err) {
                if (err instanceof OfflineError) {
                    // These waited: say so when they finally go
                    offline = true;
                    write(read().map((m) => (m.userId === userId ? { ...m, waited: true } : m)));
                    break;
                }
                const why = (err as Error).message;
                write(read().map((m) => (m.id === next.id ? { ...m, error: why } : m)));
                toast.error(`a message didn't send: ${why}`);
            }
        }
        void queryClient.invalidateQueries({ queryKey: ['chats'] });
        if (caughtUp) toast.success(caughtUp === 1 ? 'link restored. queued message sent.' : `link restored. ${caughtUp} queued messages sent.`);
    };
    try {
        if (navigator.locks) await navigator.locks.request('deadline-outbox', run);
        else await run();
    } finally {
        flushing = false;
    }
    // One sent while the last was going out, just as the loop finished
    if (!offline && waiting()) void flush(queryClient, userId);
}

/** Sends what's waiting now, and whenever the link comes back. For the signed in layout. */
export function useOutbox(userId: string) {
    const queryClient = useQueryClient();
    useEffect(() => {
        void flush(queryClient, userId);
        return onLinkChange(() => void flush(queryClient, userId));
    }, [queryClient, userId]);
}
