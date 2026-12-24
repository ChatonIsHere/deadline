import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import type { LiveChange, LiveTopic } from '../shared/schemas';
import { type Change, whatChanged, type Write } from './changes';

/** Past this many records in one go, their whole topics refresh instead. */
const MAX_RECORDS = 40;
/** How long writes outside a request (Discord, scheduled jobs) gather before they go out. */
const GATHER_MS = 150;

/** A request's writes, held until it's answered (and its transaction committed). */
interface Held {
    changes: Change[];
    open: boolean;
}

export const SIGNED_IN = 'signed-in';
export const userRoom = (userId: string) => `user:${userId}`;
/** One sign-in's open pages, to disconnect when it ends */
export const sessionRoom = (sessionId: string) => `session:${sessionId}`;

/** Where changes go: the live gateway's namespace, with a room for everyone signed in and one per person. */
export interface Rooms {
    to(room: string | string[]): { emit(event: string, payload: unknown): void };
    in?(room: string): { disconnectSockets(close?: boolean): void };
}

/**
 * Tells open pages what changed, so they fetch it again. Every database write lands here (see
 * PrismaService), whether it came from the web, a Discord button or a scheduled job. Only what
 * changed goes out (topics, and the runners, gigs and crews by ID: see changes.ts), never the
 * data: each browser refetches with its own permissions, so nobody sees a pending gig they
 * shouldn't. A request's writes go out as it's answered, once anything it wrote is committed
 * (LiveFlushInterceptor); others are gathered for a moment and sent together.
 *
 * Chats are the exception: their events (with the message itself) go only to the people in
 * them, through each person's own room.
 */
@Injectable()
export class LiveService {
    private rooms: Rooms | null = null;
    private readonly pending: Change[] = [];
    private timer: NodeJS.Timeout | null = null;
    private readonly held = new AsyncLocalStorage<Held>();
    /** The chats each open socket is showing, so nobody is notified about a chat in front of them. */
    private readonly viewing = new Map<string, { userId: string; chatIds: Set<string> }>();

    attach(rooms: Rooms) {
        this.rooms = rooms;
    }

    /** A table was written to: `write` is what it was asked and what came back, to tell which records. */
    changed(model: string, write: Write = { operation: 'update', args: undefined, result: undefined }) {
        const change = whatChanged(model, write);
        if (!change) return;
        const held = this.held.getStore();
        if (held?.open) {
            held.changes.push(change);
            return;
        }
        this.pending.push(change);
        if (!this.timer) {
            this.timer = setTimeout(() => this.flush(), GATHER_MS);
            this.timer.unref();
        }
    }

    /** Runs a request's handler, holding what it writes until `release`. */
    hold<T>(fn: () => T): { result: T; held: Held } {
        const held: Held = { changes: [], open: true };
        return { result: this.held.run(held, fn), held };
    }

    /** The request was answered: what it wrote goes out now. Anything it started that writes later goes the usual way. */
    release(held: Held) {
        held.open = false;
        if (!held.changes.length) return;
        this.pending.push(...held.changes);
        held.changes = [];
        this.flush();
    }

    /** Sends an event to these people's open pages, and nobody else's. */
    toUsers(userIds: Iterable<string>, event: string, payload: unknown) {
        const rooms = [...new Set(userIds)].map(userRoom);
        if (rooms.length) this.rooms?.to(rooms).emit(event, payload);
    }

    /** Signed out: that sign-in's other open pages stop hearing too. */
    signedOut(sessionId: string | undefined) {
        if (sessionId) this.rooms?.in?.(sessionRoom(sessionId)).disconnectSockets(true);
    }

    /** The chats a socket is showing now: the Messages page's and any mini windows (none, empty). */
    setViewing(socketId: string, userId: string, chatIds: string[]) {
        if (chatIds.length) this.viewing.set(socketId, { userId, chatIds: new Set(chatIds) });
        else this.viewing.delete(socketId);
    }

    /** Whether one of this person's open pages is showing the chat. */
    isViewing(userId: string, chatId: string): boolean {
        for (const v of this.viewing.values()) if (v.userId === userId && v.chatIds.has(chatId)) return true;
        return false;
    }

    private flush() {
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
        const change = merge(this.pending.splice(0));
        if (change) this.rooms?.to(SIGNED_IN).emit('changed', change);
    }
}

/** Changes as one, without repeats: a whole topic covers its lists and records. Null with nothing in them. */
export function merge(changes: Change[]): LiveChange | null {
    const topics = new Set<LiveTopic>(changes.flatMap((c) => c.topics));
    const records = new Map<string, [LiveTopic, string]>();
    for (const c of changes) for (const [topic, id] of c.records) if (!topics.has(topic)) records.set(`${topic} ${id}`, [topic, id]);
    if (records.size > MAX_RECORDS) for (const [topic] of records.values()) topics.add(topic);
    const lists = new Set(changes.flatMap((c) => c.lists).filter((t) => !topics.has(t)));
    const out: LiveChange = { topics: [...topics], lists: [...lists], records: [...records.values()].filter(([t]) => !topics.has(t)) };
    return out.topics.length || out.lists.length || out.records.length ? out : null;
}
