import { Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, type OnGatewayConnection, type OnGatewayDisconnect, type OnGatewayInit, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { PANEL_COOKIE, SESSION_COOKIE } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { canSee, ChatsService, speakable } from '../chats/chats.service';
import type { Me, TypingEvent } from '../shared/schemas';
import { isUuid } from '../shared/slug';
import { LiveService, SIGNED_IN, sessionRoom, userRoom } from './live.service';

/** Typing pings per socket: one every few seconds is plenty. */
const TYPING_GAP_MS = 2500;
/** How often open connections are checked, so whoever left the server or lost their role stops hearing. */
const CHECK_MS = 60_000;

/** One cookie from a Cookie header. */
export function cookie(header: string | undefined, name: string): string | undefined {
    for (const part of header?.split(';') ?? []) {
        const [key, ...value] = part.trim().split('=');
        if (key !== name) continue;
        // Anyone can send any cookie: one that isn't ours to read is no cookie
        try {
            return decodeURIComponent(value.join('='));
        } catch {
            return undefined;
        }
    }
    return undefined;
}

interface SocketData {
    user: Me;
    /** The session cookie, to look them up again: their roles or player view may have changed since they connected */
    session?: string;
    /** Signed in by the sidebar's session (the browser extension) */
    panel?: boolean;
    lastTyping?: number;
}

/** The most chats one page can have in view at once: the Messages page's and its mini windows */
const MAX_VIEWING = 8;

/**
 * Socket.IO at /live, the same way the Dox Box API does it for Portal and Quinn. Browsers
 * sign in with their session cookie and hear `changed` with the topics to refetch, and `chat`
 * events for their own chats (each person has a room). The only things browsers send are
 * which chats they're looking at, and that they're typing in one.
 */
@WebSocketGateway({ namespace: '/live' })
export class LiveGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    private readonly logger = new Logger(LiveGateway.name);

    constructor(
        private readonly live: LiveService,
        private readonly auth: AuthService,
        private readonly chats: ChatsService,
    ) {}

    afterInit(namespace: Namespace) {
        this.live.attach(namespace);
        setInterval(() => void this.check(namespace.sockets.values()), CHECK_MS).unref();
    }

    /** Disconnects whoever can't sign in any more: they left the server, lost their role or signed out. */
    async check(sockets: Iterable<Socket>) {
        for (const client of [...sockets]) {
            // Still being let in
            if (!(client.data as SocketData | undefined)?.user) continue;
            if (!(await this.current(client))) client.disconnect(true);
        }
    }

    async handleConnection(client: Socket) {
        const header = client.handshake.headers.cookie;
        const found = await this.signedIn(cookie(header, SESSION_COOKIE), cookie(header, PANEL_COOKIE)).catch((err) => {
            this.logger.warn(`Couldn't check a live connection: ${(err as Error).message}`);
            return null;
        });
        if (!found) {
            client.disconnect(true);
            return;
        }
        const { user, session, panel } = found;
        (client.data as SocketData) = { user, session, panel };
        await client.join([SIGNED_IN, userRoom(user.id), sessionRoom(session)]);
    }

    handleDisconnect(client: Socket) {
        const data = client.data as SocketData | undefined;
        if (data?.user) this.live.setViewing(client.id, data.user.id, []);
    }

    /** The board's own session, or else the sidebar's */
    private async signedIn(own: string | undefined, panel: string | undefined): Promise<{ user: Me; session: string; panel: boolean } | null> {
        const user = await this.auth.user(own);
        if (user) return { user, session: own!, panel: false };
        const viewer = await this.auth.panelUser(panel);
        return viewer ? { user: viewer, session: panel!, panel: true } : null;
    }

    /** Who's on this socket now (cached for a minute, like every request), or null once they're signed out. */
    private async current(client: Socket): Promise<SocketData | null> {
        const data = client.data as SocketData | undefined;
        if (!data?.user) return null;
        const user = await (data.panel ? this.auth.panelUser(data.session) : this.auth.user(data.session)).catch(() => data.user);
        if (!user) return null;
        data.user = user;
        return data;
    }

    /**
     * The chats this page has open and in view: the Messages page's and any mini windows (an
     * older page sends one, chatId). Nobody gets a notification for a chat in front of them.
     */
    @SubscribeMessage('viewing')
    async viewing(@ConnectedSocket() client: Socket, @MessageBody() body: { chatId?: unknown; chatIds?: unknown }) {
        const data = await this.current(client);
        if (!data) return;
        const asked = Array.isArray(body?.chatIds) ? body.chatIds : [body?.chatId];
        const ids = [...new Set(asked.filter((id): id is string => typeof id === 'string' && isUuid(id)))].slice(0, MAX_VIEWING);
        const seen: string[] = [];
        for (const id of ids) {
            const chat = await this.chats.find(id);
            if (chat && canSee(data.user, chat)) seen.push(id);
        }
        this.live.setViewing(client.id, data.user.id, seen);
    }

    /** Someone's typing as one of their characters. The chat's other people hear, briefly. */
    @SubscribeMessage('typing')
    async typing(@ConnectedSocket() client: Socket, @MessageBody() body: { chatId?: unknown; runnerId?: unknown }) {
        const data = await this.current(client);
        if (!data || typeof body?.chatId !== 'string' || typeof body.runnerId !== 'string' || !isUuid(body.chatId)) return;
        const now = Date.now();
        if (data.lastTyping && now - data.lastTyping < TYPING_GAP_MS) return;
        data.lastTyping = now;
        const chat = await this.chats.find(body.chatId);
        if (!chat || !canSee(data.user, chat)) return;
        const runner = speakable(data.user, chat).find((r) => r.id === body.runnerId);
        if (!runner) return;
        const people = (await this.chats.audience(chat)).filter((id) => id !== data.user.id);
        this.live.toUsers(people, 'typing', { chatId: chat.id, runnerId: runner.id, handle: runner.handle } satisfies TypingEvent);
    }
}
