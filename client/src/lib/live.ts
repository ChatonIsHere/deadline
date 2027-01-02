import type { ChatEvent, ChatMessagePage, ChatMessageView, GigView, LiveChange } from '@shared/schemas';
import { type InfiniteData, type Query, type QueryClient, type QueryKey, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import { markOnline, probe } from '@/lib/offline';

/** The one connection, shared by everything on the page. */
let socket: Socket | null = null;
/** The chats this page has open and in view (the Messages page's, mini windows), counted, told to the server again on reconnect. */
const viewing = new Map<string, number>();
const tellViewing = () => socket?.emit('viewing', { chatIds: [...viewing.keys()] });
const listeners = new Map<string, Set<(payload: unknown) => void>>();

/** Whether the live connection is up, so saves can leave refreshing to it (see useAction). */
export const liveConnected = () => !!socket?.connected;

/** Saves from this page still waiting on their answer, and changes heard meanwhile, kept until they're answered. */
let saving = 0;
let held: LiveChange[] = [];
let apply: ((change: LiveChange) => void) | null = null;

/**
 * A save from this page is under way. Changes heard before it's answered wait for it, so the
 * page doesn't fetch before the save is committed and show what was there before.
 */
export function startSave() {
    saving++;
    let done = false;
    const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        saving--;
        if (saving) return;
        const changes = held;
        held = [];
        for (const change of changes) apply?.(change);
    };
    // A slow one (a roll through Quinn) doesn't keep everything else waiting
    const timer = setTimeout(finish, 6000);
    return finish;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The ID of the runner, gig or crew a query's second key part names (pages key them by slug, ref or ID), if it's loaded. */
function recordId(queryClient: QueryClient, topic: unknown, part: unknown): string | undefined {
    if (typeof part !== 'string') return undefined;
    if (UUID.test(part)) return part;
    const data = queryClient.getQueryData([topic, part]);
    return data && typeof data === 'object' && !Array.isArray(data) && 'id' in data && typeof data.id === 'string' ? data.id : undefined;
}

/** Queries a save just put the server's answer into, so the live word on the same save doesn't fetch it again (see putRecord). */
const justPut = new Map<string, number>();

/**
 * Puts a runner, gig or crew the server sent back (after a save) into every query showing it,
 * however the page keyed it, so the page shows it without fetching it again.
 */
export function putRecord(queryClient: QueryClient, topic: 'runners' | 'gigs' | 'crews', view: { id: string }) {
    for (const query of queryClient.getQueryCache().findAll({ queryKey: [topic] })) {
        if (query.queryKey.length !== 2 || recordId(queryClient, topic, query.queryKey[1]) !== view.id) continue;
        queryClient.setQueryData(query.queryKey, view);
        justPut.set(query.queryHash, Date.now());
    }
}

/** An Operation's teams: a change to one is a change to it. */
const teamsOf = (data: unknown): string[] => (data as GigView | undefined)?.operation?.teams?.map((t) => t.id) ?? [];

/** Refreshes what changed: whole topics, a topic's lists, single records and what's under them. */
function refreshChange(queryClient: QueryClient, change: LiveChange) {
    // A fetch already under way (after your own save, say) carries on rather than starting over
    const refresh = (predicate: (query: Query) => boolean) => void queryClient.invalidateQueries({ predicate }, { cancelRefetch: false });
    const topics = new Set<unknown>(change.topics);
    const lists = new Set<unknown>(change.lists ?? []);
    const records = new Map<unknown, Set<string>>();
    for (const [topic, id] of change.records ?? []) {
        if (!records.has(topic)) records.set(topic, new Set());
        records.get(topic)!.add(id);
    }
    const now = Date.now();
    refresh((query) => {
        const [topic, part] = query.queryKey as QueryKey;
        if (topics.has(topic)) return true;
        const ids = records.get(topic);
        if (!ids && !lists.has(topic)) return false;
        const id = query.queryKey.length > 1 ? recordId(queryClient, topic, part) : undefined;
        if (id === undefined) return lists.has(topic);
        if (!ids || !(ids.has(id) || teamsOf(query.state.data).some((t) => ids.has(t)))) return false;
        // Just put there from the save's own answer
        const put = justPut.get(query.queryHash);
        if (put !== undefined) {
            justPut.delete(query.queryHash);
            if (now - put < 3000) return false;
        }
        return true;
    });
}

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
 * Keeps the board live: the server says which parts changed (gigs, runners, crews, or one
 * runner, gig or crew by ID) and those queries are fetched again. Pages showing them redraw what changed (see Live in
 * common.tsx). Forms aren't touched: they keep what you've typed until you save.
 * Chats come with the message itself, which goes straight into the chat's history.
 */
export function useLiveUpdates(signedIn: boolean) {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (!signedIn) return;
        const s = io('/live', { withCredentials: true });
        socket = s;
        const refresh = (queryKey: string[]) => void queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false });
        // The chat list (unread counts, last lines): at once, then at most every two seconds while messages pour in
        let wait: ReturnType<typeof setTimeout> | undefined;
        let more = false;
        const refreshChats = () => {
            if (wait) {
                more = true;
                return;
            }
            refresh(['chats']);
            wait = setTimeout(() => {
                wait = undefined;
                if (!more) return;
                more = false;
                refreshChats();
            }, 2000);
        };
        apply = (change) => refreshChange(queryClient, change);
        s.on('changed', (change: LiveChange) => {
            if (saving) held.push(change);
            else refreshChange(queryClient, change);
        });
        s.on('chat', (event: ChatEvent) => {
            if (event.message) upsertMessage(queryClient, event.message);
            refreshChats();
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
            clearTimeout(wait);
            s.disconnect();
            if (socket === s) socket = null;
            apply = null;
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
