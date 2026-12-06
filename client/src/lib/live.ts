import type { ChatEvent, ChatMessagePage, ChatMessageView, LiveTopic } from '@shared/schemas';
import { type InfiniteData, type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import { markOnline, probe } from '@/lib/offline';

/** The one connection, shared by everything on the page. */
let socket: Socket | null = null;
/** The chats this page has open and in view (the Messages page's, mini windows), counted, told to the server again on reconnect. */
const viewing = new Map<string, number>();
const tellViewing = () => socket?.emit('viewing', { chatIds: [...viewing.keys()] });
const listeners = new Map<string, Set<(payload: unknown) => void>>();

/**
 * Puts a new or changed message into the chat's history, where it is or at the end. The
 * newest page is the first one (older pages load after it).
 */
export function upsertMessage(queryClient: QueryClient, message: ChatMessageView) {
    queryClient.setQueryData<InfiniteData<ChatMessagePage, string | null>>(['chat-messages', message.chatId], (data) => {
        if (!data) return data;
        let found = false;
        const pages = data.pages.map((page) => {
            if (!page.messages.some((m) => m.id === message.id)) return page;
            found = true;
            return { ...page, messages: page.messages.map((m) => (m.id === message.id ? message : m)) };
        });
        if (!found && pages.length) pages[0] = { ...pages[0], messages: [...pages[0].messages, message] };
        return { ...data, pages };
    });
}

/**
 * Keeps the board live: the server says which parts changed (gigs, runners, crews...) and
 * those queries are fetched again. Pages showing them redraw what changed (see Live in
 * common.tsx). Forms aren't touched: they keep what you've typed until you save.
 * Chats come with the message itself, which goes straight into the chat's history.
 */
export function useLiveUpdates(signedIn: boolean) {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (!signedIn) return;
        const s = io('/live', { withCredentials: true });
        socket = s;
        // A fetch already under way (after your own save, say) carries on rather than starting over
        const refresh = (queryKey: string[]) => void queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false });
        s.on('changed', ({ topics }: { topics: LiveTopic[] }) => {
            for (const topic of topics) refresh([topic]);
        });
        s.on('chat', (event: ChatEvent) => {
            if (event.message) upsertMessage(queryClient, event.message);
            refresh(['chats']);
        });
        // Someone's bank account changed: only its holders' players hear
        s.on('bank', () => refresh(['bank']));
        for (const event of ['chat', 'typing']) s.on(event, (payload: unknown) => listeners.get(event)?.forEach((fn) => fn(payload)));
        s.on('connect', () => {
            markOnline();
            if (viewing.size) tellViewing();
        });
        // Dropped: ask whether the board is really gone (a phone waking up just reconnects)
        s.on('disconnect', (reason) => {
            if (reason !== 'io client disconnect') void probe();
        });
        // Catch up on anything missed while the connection was down. With the socket keeping
        // everything fresh, this (not coming back to the tab) is when the board fetches again
        s.io.on('reconnect', () => void queryClient.invalidateQueries());
        return () => {
            s.disconnect();
            if (socket === s) socket = null;
        };
    }, [signedIn, queryClient]);
}

/** Runs `handler` for each of these events from the server, for as long as the component is up. */
export function useLiveEvent<T>(event: 'chat' | 'typing', handler: (payload: T) => void) {
    const latest = useRef(handler);
    latest.current = handler;
    useEffect(() => {
        const fn = (payload: unknown) => latest.current(payload as T);
        let set = listeners.get(event);
        if (!set) listeners.set(event, (set = new Set()));
        set.add(fn);
        return () => {
            set.delete(fn);
        };
    }, [event]);
}

/**
 * Marks a chat open and in view while `active`, so it isn't notified about. Several can be at
 * once (mini windows), and the same one twice (its window and the Messages page).
 */
export function useViewing(chatId: string, active: boolean) {
    useEffect(() => {
        if (!active) return;
        viewing.set(chatId, (viewing.get(chatId) ?? 0) + 1);
        tellViewing();
        return () => {
            const left = (viewing.get(chatId) ?? 1) - 1;
            if (left) viewing.set(chatId, left);
            else viewing.delete(chatId);
            tellViewing();
        };
    }, [chatId, active]);
}

/** Whether this page has the chat open and in view. */
export const isViewingChat = (chatId: string) => viewing.has(chatId);

/** Someone's typing in a chat as one of their characters. */
export function sendTyping(chatId: string, runnerId: string) {
    socket?.emit('typing', { chatId, runnerId });
}
