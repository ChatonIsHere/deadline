import { atHandle } from '../shared/slug';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Prisma, type Runner } from '@prisma/client';
import { BankService, toCard } from '../bank/bank.service';
import { MembersService } from '../discord/members.service';
import { LibraryService } from '../library/library.service';
import { LiveService } from '../live/live.service';
import { fileRights, type FileRights, filesCrew } from '../files/rights';
import { type Db, PrismaService } from '../prisma/prisma.service';
import { PushService } from '../push/push.service';
import { SettingsService } from '../settings/settings.service';
import { type ChatSticker, decodeText, mentionedIds } from '../shared/chat-text';
import {
    type ChatCardRef,
    type ChatEvent,
    type ChatMessageInput,
    type ChatMessagePage,
    type ChatMoneyView,
    type ChatNoticeView,
    type ChatPurchaseView,
    type ChatMessageView,
    type ChatRunner,
    type ChatSummary,
    isLive,
    MAX_CHAT_RECIPIENTS,
    type Me,
    type NewChatInput,
    type TransferInput,
    type MoneyRequestInput,
    type ChatGif,
} from '../shared/schemas';
import { stringList } from '../prisma/json';
import { type ChatFile, type ChatFileInput, cleanFields, fieldsOf, type FileContent, type FileKind, fileName, holdsPicture, INBOX_NODE, MAIN_NODE, MAX_FILES } from '../shared/files';
import { gigRef, gigRefPrefix, isUuid } from '../shared/slug';
import { GifsService } from './gifs.service';
import { isUnposted } from '../shared/permissions';
import { fixerDeal } from '../shared/fixer-buying';
import { eb } from '../shared/money';

export const CHAT_INCLUDE = {
    members: { include: { runner: true }, orderBy: [{ joinedAt: 'asc' }, { runner: { handle: 'asc' } }] },
    staff: true,
    crew: { select: { name: true, slug: true, imageId: true } },
    gig: { select: { name: true, imageId: true, fixerRunnerId: true, status: true } },
} as const satisfies Prisma.ChatInclude;
export type ChatRow = Prisma.ChatGetPayload<{ include: typeof CHAT_INCLUDE }>;

const MESSAGE_INCLUDE = {
    runner: true,
    images: { orderBy: { position: 'asc' } },
    files: { orderBy: { position: 'asc' }, include: { file: { select: { id: true, crew: { select: { id: true, slug: true, name: true } }, runner: { select: { id: true, slug: true, handle: true } } } } } },
    transfer: { include: { to: { select: { id: true, handle: true } } } },
    request: { include: { to: { select: { id: true, handle: true, ownerId: true } }, crew: { select: { id: true, name: true } } } },
    purchase: { include: { fixer: true, buyer: { select: { ownerId: true } } } },
} as const satisfies Prisma.ChatMessageInclude;
export type MessageRow = Prisma.ChatMessageGetPayload<{ include: typeof MESSAGE_INCLUDE }>;

/** Messages per page of history */
const PAGE = 50;
/** Most characters in a group chat */
const MAX_GROUP = 25;

/** Who's acting: enough of Me to check what they can do. Discord messages come with the player's Me too. */
export type Actor = Pick<Me, 'id' | 'isAdmin'> & { name?: string };

/** A message to send. Cards and money are optional extras. */
/** `money` (a crew account's money card), `purchase` (fixer-buying.service.ts) and `notice` are what the server posts, never a player's input */
export type SendInput = Omit<ChatMessageInput, 'cards' | 'files' | 'transfer' | 'request'> & { cards?: ChatCardRef[]; files?: ChatFileInput[]; transfer?: TransferInput | null; request?: MoneyRequestInput | null; money?: ChatMoneyView | null; notice?: ChatNoticeView | null; purchase?: { fixerId: string; accountId: string; amount: number; note: string } | null };

/** Chats a player can close (hide from their list) */
const CLOSABLE = ['direct', 'group', 'system'];

/** Who messages from DEADLINE itself are from: no character, so none of a character's links. */
export const DEADLINE_SENDER = { id: 'deadline', slug: '', handle: 'DEADLINE', imageId: null, isNpc: false } as const;
/** sentBy on DEADLINE's own messages: nobody's Discord ID, so they're unread for everyone. */
export const DEADLINE_USER = 'deadline';

/** Who sent a message, by name: their character, or DEADLINE. */
/** Who a message is from, by name: the character, "(OOC)" when it's their player talking. */
/** Who a message is from, as words: the character, or for an OOC message the player (with `players`; the character without), marked (OOC). */
export const senderHandle = (m: { runner: Pick<Runner, 'handle'> | null; ooc?: boolean; sentBy?: string }, players?: Pick<MembersService, 'member'>) =>
    m.ooc && m.sentBy && players ? `${players.member(m.sentBy).name} (OOC)` : `${m.runner?.handle ?? DEADLINE_SENDER.handle}${m.ooc ? ' (OOC)' : ''}`;

/**
 * What the Discord side does when a chat changes. ChatRelayService registers itself here, so
 * this service never touches Discord and doesn't wait on it. Each call runs in the background.
 */
export interface ChatRelay {
    /** Members, name or archived state changed (or it's new): bring the thread in line. */
    changed(chat: ChatRow): Promise<void>;
    /** `quiet`: it came from the thread, where whoever it mentions was pinged already. */
    posted(chat: ChatRow, message: MessageRow, quiet?: boolean): Promise<void>;
    /** The chat is gone (a gig's, before it started): its thread goes too. */
    discarded(chat: ChatRow): Promise<void>;
    edited(chat: ChatRow, message: MessageRow): Promise<void>;
    removed(chat: ChatRow, message: MessageRow): Promise<void>;
}

const isNpc = (r: Pick<Runner, 'ownerId'>) => !r.ownerId;

/** A file going with a message. No id: written for it, and kept nowhere yet. */
interface SentFile {
    id: string | null;
    /** The crew whose files it's from */
    crewId: string | null;
    type: string;
    name: string;
    fields: Record<string, string>;
    imageId: string | null;
    link: boolean;
}

/** A chat nobody can send to: archived (gig over, crew gone), or fewer than two characters still active. */
export function isReadOnly(chat: ChatRow): boolean {
    // DEADLINE's notices take no replies, like texts from a short code
    if (chat.kind === 'system' || chat.archivedAt) return true;
    // The crew or gig it followed is gone
    if ((chat.kind === 'crew' && !chat.crewId) || (chat.kind === 'gig' && !chat.gigId)) return true;
    return chat.members.filter((m) => m.runner.status === 'active').length < 2;
}

/**
 * The characters someone can send as in a chat: their own active ones; for admins, also the
 * NPC fixers in it, and in a gig chat the gig's fixer even when a player plays them. Admins
 * don't speak for a player's characters anywhere else, so players' own chats stay theirs.
 */
export function speakable(user: Actor, chat: ChatRow): Runner[] {
    if (isReadOnly(chat)) return [];
    return chat.members
        .map((m) => m.runner)
        .filter((r) => r.status === 'active' && (r.ownerId === user.id || (user.isAdmin && (isNpc(r) || (chat.kind === 'gig' && r.id === chat.gig?.fixerRunnerId)))));
}

/** Admins can talk in any open chat as themselves, out of character, with none of the characters in it theirs to play. */
export const canTalkOoc = (user: Actor, chat: ChatRow): boolean => user.isAdmin && !isReadOnly(chat);

/** Whether a chat has an NPC in it, which makes it one the GMs share. */
const hasNpc = (chat: ChatRow) => chat.members.some((m) => isNpc(m.runner));

/** Their own DEADLINE chat: it has no characters in it, only the player it's for. */
const isOwnNotices = (user: Actor, chat: ChatRow) => chat.kind === 'system' && chat.userId === user.id;

/** An admin in players' own chat only because they've talked in it, out of character. */
const isVisiting = (user: Actor, chat: ChatRow): boolean =>
    user.isAdmin && chat.kind !== 'gig' && !hasNpc(chat) && !chat.members.some((m) => m.runner.ownerId === user.id) && chat.staff.some((s) => s.userId === user.id);

/** Players see chats their characters are in (even retired ones, read-only), and their DEADLINE chat. Admins also see every gig chat, every chat with an NPC, and those they've talked in. */
export function canSee(user: Actor, chat: ChatRow): boolean {
    if (isOwnNotices(user, chat) || chat.members.some((m) => m.runner.ownerId === user.id)) return true;
    return user.isAdmin && (chat.kind === 'gig' || hasNpc(chat) || isVisiting(user, chat));
}

/** What admins can read from All chats: every chat. Everyone else, what they can see. */
export const canRead = (user: Actor, chat: ChatRow) => user.isAdmin || canSee(user, chat);

/** Chats with someone's characters, or for admins the GMs' ones, for list queries. */
function visibleWhere(user: Actor): Prisma.ChatWhereInput {
    const own: Prisma.ChatWhereInput = { OR: [{ members: { some: { runner: { ownerId: user.id } } } }, { userId: user.id }] };
    if (!user.isAdmin) return own;
    return { OR: [own, { kind: 'gig' }, { members: { some: { runner: { ownerId: null } } } }, { staff: { some: { userId: user.id } } }] };
}

/** The same card twice is once. */
const dedupeCards = (cards: ChatCardRef[]) => cards.filter((c, i) => cards.findIndex((d) => d.kind === c.kind && d.id === c.id) === i);

export const toChatRunner = (r: Runner): ChatRunner => ({
    id: r.id,
    slug: r.slug,
    handle: r.handle,
    imageId: r.imageId,
    status: r.status,
    ownerId: r.ownerId,
    isNpc: isNpc(r),
    // Fixer pages are at the handle
    fixerSlug: isNpc(r) ? r.slug : null,
});

/** `players`: names and pictures, for out-of-character messages (shown as the player). */
export const toMessageView = (m: MessageRow, players?: Pick<MembersService, 'member'>): ChatMessageView => ({
    id: m.id,
    chatId: m.chatId,
    runner: m.runner ? { id: m.runner.id, slug: m.runner.slug, handle: m.runner.handle, imageId: m.runner.imageId, isNpc: isNpc(m.runner) } : DEADLINE_SENDER,
    system: !m.runner && !m.ooc,
    sentBy: m.sentBy,
    body: m.deletedAt ? '' : m.body,
    imageIds: m.deletedAt ? [] : m.images.map((i) => i.imageId),
    stickers: m.deletedAt ? [] : stickersOf(m.stickers),
    cards: m.deletedAt ? [] : cardsOf(m.cards),
    files: m.deletedAt ? [] : m.files.map(toChatFile),
    // Money that moved stays on the record, even if the words go
    transfer: m.transfer
        ? { id: m.transfer.id, amount: m.transfer.amount, note: m.transfer.note, fromRunnerId: m.transfer.fromRunnerId, to: m.transfer.to, loanId: m.transfer.loanId, tracked: !!m.transfer.fromAccountId || !m.runner || isNpc(m.runner), deposited: !!m.transfer.toAccountId }
        : null,
    money: moneyOf(m.money),
    notice: noticeOf(m.notice),
    // What was asked for stays on the record too
    request: m.request ? { id: m.request.id, amount: m.request.amount, note: m.request.note, status: m.request.status, to: m.request.to, crew: m.request.crew } : null,
    purchase: m.purchase ? toPurchaseView(m.purchase) : null,
    createdAt: m.createdAt.getTime(),
    editedAt: m.editedAt?.getTime() ?? null,
    deleted: !!m.deletedAt,
    ooc: m.ooc,
    player: m.ooc && players ? (({ name, avatar }) => ({ name, avatar }))(players.member(m.sentBy)) : null,
    gif: m.deletedAt ? null : gifOf(m.gif),
});

/** Something asked of a Fixer, with what their rank gets them now. */
export const toPurchaseView = (p: NonNullable<MessageRow['purchase']>): ChatPurchaseView => ({
    id: p.id,
    amount: p.amount,
    note: p.note,
    status: p.status,
    buyerOwnerId: p.buyer.ownerId,
    fixer: { id: p.fixer.id, handle: p.fixer.handle, ownerId: p.fixer.ownerId, deal: fixerDeal(toCard(p.fixer)) ?? 0 },
    deal: p.status === 'paid' && p.discount !== null && p.back !== null && p.kept !== null ? { discount: p.discount, back: p.back, kept: p.kept } : null,
});

/** A file sent with a message, and for a link where the file is now. */
export const toChatFile = (f: MessageRow['files'][number]): ChatFile => {
    const { crew, runner } = f.file ?? {};
    const to = crew ? { kind: 'crews' as const, id: crew.id, slug: crew.slug, name: crew.name } : runner ? { kind: 'runners' as const, id: runner.id, slug: runner.slug, name: runner.handle } : null;
    return { id: f.id, type: f.type as FileKind, name: f.name, imageId: f.imageId, link: f.link ? { to: to && f.file ? { ...to, fileId: f.file.id } : null } : null };
};

/** A message row's GIF. */
export const gifOf = (json: Prisma.JsonValue | null): ChatGif | null => (json && typeof json === 'object' && !Array.isArray(json) && typeof json.url === 'string' ? (json as unknown as ChatGif) : null);

/** A message row's stickers. */
export const stickersOf = (json: Prisma.JsonValue): ChatSticker[] => (Array.isArray(json) ? (json as unknown as ChatSticker[]) : []);
/** A message row's crew money card. */
export const moneyOf = (json: Prisma.JsonValue | null): ChatMoneyView | null => (json && typeof json === 'object' && !Array.isArray(json) ? (json as unknown as ChatMoneyView) : null);
/** What a crew money card says in a line: "10eb to Crew fund: Charity" */
export const moneyLine = (m: ChatMoneyView) => `${eb(m.amount)}${m.from ? ` from ${m.from}` : ''}${m.to ? ` to ${m.to}` : ''}${m.note ? `: ${m.note}` : ''}`;
/** A message row's notice. */
export const noticeOf = (json: Prisma.JsonValue | null): ChatNoticeView | null => (json && typeof json === 'object' && !Array.isArray(json) && typeof json.title === 'string' ? (json as unknown as ChatNoticeView) : null);
/** A message row's cards. */
export const cardsOf = (json: Prisma.JsonValue): ChatCardRef[] => (Array.isArray(json) ? (json as unknown as ChatCardRef[]) : []);

/**
 * One line of a message for previews: its words (mentions as "@Handle", emoji as ":name:"), or
 * that it's a sticker or a picture.
 */
export function previewOf(
    m: { body: string; deletedAt: Date | null; images?: unknown[]; stickers?: ChatSticker[]; cards?: ChatCardRef[]; files?: { name: string; type: string }[]; transfer?: { amount: number; note: string } | null; money?: Prisma.JsonValue | null; notice?: Prisma.JsonValue | null; request?: { amount: number; note: string } | null; purchase?: { amount: number; note: string } | null; gif?: unknown },
    handleOf: (runnerId: string) => string | undefined = () => undefined,
) {
    if (m.transfer) return `💸 ${eb(m.transfer.amount)}: ${m.transfer.note}`.slice(0, 140);
    if (m.request && !m.body.trim()) return `🪙 asks for ${eb(m.request.amount)}: ${m.request.note}`.slice(0, 140);
    if (m.purchase && !m.body.trim()) return `🤝 asks to buy through a Fixer, ${eb(m.purchase.amount)}: ${m.purchase.note}`.slice(0, 140);
    if (m.deletedAt) return 'message deleted';
    const money = moneyOf(m.money ?? null);
    if (money && !m.body.trim()) return `💸 ${moneyLine(money)}`.slice(0, 140);
    const notice = noticeOf(m.notice ?? null);
    if (notice && !m.body.trim()) return `${notice.icon} ${notice.title}${notice.lines[0] ? `: ${notice.lines[0]}` : ''}`.replace(/\*\*/g, '').slice(0, 140);
    const words = decodeText(m.body, handleOf).replace(/\s+/g, ' ').trim().slice(0, 140);
    if (words) return words;
    if (m.files?.length) return `📎 ${m.files.map((f) => fileName(f as { name: string; type: FileKind })).join(', ')}`.slice(0, 140);
    if (m.cards?.length) return `🔗 ${m.cards.map((c) => c.kind).join(', ')}`;
    if (m.stickers?.length) return `🏷️ ${m.stickers[0].name}`;
    if (m.gif) return '🎞️ GIF';
    return m.images?.length ? '📷 picture' : '';
}

/**
 * Chats between characters: direct (one per pair), group (named or not), and one each per
 * crew and live gig, kept in step with the roster and the slots. Each is mirrored into a
 * private Discord thread by ChatRelayService. Everything about who can see and say what is
 * here; the web and Discord both come through it.
 */
@Injectable()
export class ChatsService {
    private readonly logger = new Logger(ChatsService.name);
    private relay: ChatRelay | null = null;

    constructor(
        private readonly prisma: PrismaService,
        private readonly live: LiveService,
        private readonly members: MembersService,
        private readonly settings: SettingsService,
        private readonly library: LibraryService,
        @Optional() private readonly push?: PushService,
        @Optional() private readonly bank?: BankService,
        @Optional() private readonly gifs?: GifsService,
    ) {}

    attachRelay(relay: ChatRelay) {
        this.relay = relay;
    }

    // Reading

    /** The chats someone is in, newest first. Ones they closed only with `closed`. */
    async list(user: Actor, { archived = false, closed = false } = {}): Promise<ChatSummary[]> {
        const rows = await this.prisma.chat.findMany({
            where: { AND: [visibleWhere(user), archived ? {} : { archivedAt: null }, closed ? {} : { hidden: { none: { userId: user.id } } }] },
            include: CHAT_INCLUDE,
            orderBy: { lastMessageAt: 'desc' },
        });
        return this.summaries(user, rows.filter((c) => canSee(user, c)));
    }

    /** Admins: every chat on the board, for All chats. Archived ones too with `archived`. */
    async everything(user: Actor, { archived = false } = {}): Promise<ChatSummary[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        const rows = await this.prisma.chat.findMany({ where: archived ? {} : { archivedAt: null }, include: CHAT_INCLUDE, orderBy: { lastMessageAt: 'desc' } });
        return this.summaries(user, rows);
    }

    /** The chats someone gets push notifications for, for their settings. */
    async notifying(user: Actor): Promise<ChatSummary[]> {
        const rows = await this.prisma.chat.findMany({ where: { notify: { some: { userId: user.id } } }, include: CHAT_INCLUDE, orderBy: { lastMessageAt: 'desc' } });
        return this.summaries(user, rows.filter((c) => canSee(user, c)));
    }

    async get(user: Actor, id: string): Promise<ChatSummary> {
        const [summary] = await this.summaries(user, [await this.readable(user, id)]);
        return summary;
    }

    /** A chat from its address after /messages/ (see ChatSummary.path): crew/<slug>, gig/<ref>, group/<ref>, <runner>/<runner>, deadline or its ID. */
    async at(user: Actor, path: string): Promise<ChatSummary> {
        const id = await this.idAt(user, path.split('/').filter(Boolean));
        if (!id) throw new NotFoundException('No such chat.');
        return this.get(user, id);
    }

    private async idAt(user: Actor, parts: string[]): Promise<string | null> {
        const [a, b] = parts.map((p) => p.toLowerCase());
        if (parts.length === 1) {
            if (isUuid(a)) return a;
            if (a === 'deadline') return (await this.prisma.chat.findUnique({ where: { userId: user.id }, select: { id: true } }))?.id ?? null;
            return null;
        }
        if (parts.length !== 2) return null;
        if (a === 'crew') {
            const chat = await this.prisma.chat.findFirst({ where: { crew: { slug: b } }, select: { id: true } });
            if (chat) return chat.id;
        }
        if (a === 'gig' || a === 'group') {
            const prefix = gigRefPrefix(b);
            if (prefix) {
                const [chat] = await this.prisma.$queryRaw<{ id: string }[]>`
                    SELECT c.id FROM chats c ${a === 'gig' ? Prisma.sql`JOIN gigs g ON g.id = c.gig_id WHERE g.id::text LIKE ${`${prefix}%`}` : Prisma.sql`WHERE c.kind = 'group' AND c.id::text LIKE ${`${prefix}%`}`}
                    LIMIT 1`;
                if (chat) return chat.id;
            }
        }
        // Two characters: their direct chat (a runner could be called crew or gig, so this comes last)
        const runners = await this.prisma.runner.findMany({ where: { slug: { in: [a, b] } }, select: { id: true } });
        if (runners.length !== 2) return null;
        const chat = await this.prisma.chat.findUnique({ where: { directKey: runners.map((r) => r.id).sort().join(':') }, select: { id: true } });
        return chat?.id ?? null;
    }

    /** Newest last. `before` is a message ID from an earlier page. */
    async messages(user: Actor, id: string, before?: string): Promise<ChatMessagePage> {
        await this.readable(user, id);
        let cursor: { createdAt: Date; id: string } | null = null;
        if (before) {
            cursor = await this.prisma.chatMessage.findFirst({ where: { id: before, chatId: id }, select: { createdAt: true, id: true } });
            if (!cursor) throw new NotFoundException('No such message.');
        }
        const rows = await this.prisma.chatMessage.findMany({
            where: { chatId: id, ...(cursor && { OR: [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { lt: cursor.id } }] }) },
            include: MESSAGE_INCLUDE,
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            take: PAGE + 1,
        });
        const more = rows.length > PAGE;
        const page = rows.slice(0, PAGE).reverse();
        return { messages: page.map((m) => toMessageView(m, this.members)), before: more ? page[0].id : null };
    }

    /** Marks everything in the chat read, for this person. Their other open pages hear. */
    async read(user: Actor, id: string) {
        await this.visible(user, id);
        const now = new Date();
        await this.prisma.chatRead.upsert({ where: { chatId_userId: { chatId: id, userId: user.id } }, create: { chatId: id, userId: user.id, lastReadAt: now }, update: { lastReadAt: now } });
        this.live.toUsers([user.id], 'chat', { chatId: id } satisfies ChatEvent);
    }

    async setNotify(user: Actor, id: string, on: boolean) {
        await this.visible(user, id);
        if (on) await this.prisma.chatNotify.createMany({ data: [{ chatId: id, userId: user.id }], skipDuplicates: true });
        else await this.prisma.chatNotify.deleteMany({ where: { chatId: id, userId: user.id } });
        this.live.toUsers([user.id], 'chat', { chatId: id } satisfies ChatEvent);
    }

    /** Closes a direct or group chat for this person: off their list until someone says something, or they reopen it. */
    async setClosed(user: Actor, id: string, closed: boolean) {
        const chat = await this.visible(user, id);
        // Joined only by talking: closing it is leaving, and it's back to reading it from All chats
        if (closed && isVisiting(user, chat)) {
            await this.prisma.$transaction([this.prisma.chatStaff.deleteMany({ where: { chatId: id, userId: user.id } }), this.prisma.chatNotify.deleteMany({ where: { chatId: id, userId: user.id } })]);
            this.changed(await this.row(id), chat);
            return;
        }
        if (!CLOSABLE.includes(chat.kind)) throw new BadRequestException(`A ${chat.kind} chat can't be closed.`);
        if (closed) await this.prisma.chatHidden.createMany({ data: [{ chatId: id, userId: user.id }], skipDuplicates: true });
        else await this.prisma.chatHidden.deleteMany({ where: { chatId: id, userId: user.id } });
        this.live.toUsers([user.id], 'chat', { chatId: id } satisfies ChatEvent);
    }

    /**
     * Characters for the pickers, active ones only. "as": who someone can start a chat as (their
     * own; admins also NPC fixers). "to": who they can message (anyone active: their own other characters, everyone else's, NPC fixers).
     */
    async characters(user: Actor, side: 'as' | 'to', typed = ''): Promise<ChatRunner[]> {
        const mine: Prisma.RunnerWhereInput = user.isAdmin ? { OR: [{ ownerId: user.id }, { ownerId: null }] } : { ownerId: user.id };
        const rows = await this.prisma.runner.findMany({
            where: {
                status: 'active',
                ...(typed.trim() && { handle: { contains: typed.trim(), mode: 'insensitive' } }),
                ...(side === 'as' && mine),
            },
            orderBy: { handle: 'asc' },
        });
        return rows.map(toChatRunner);
    }

    // Starting chats

    /**
     * A new chat as one of your characters (admins: or an NPC fixer). One recipient opens the
     * direct chat between the two, making it the first time. More makes a new group every time.
     */
    /** `anyone`: an admin starting it as a player's runner (fixer-buying.service.ts) */
    async create(user: Actor, input: NewChatInput, { anyone = false }: { anyone?: boolean } = {}): Promise<ChatSummary> {
        const as = await this.runner(input.asRunnerId);
        if (!(as.ownerId === user.id || (user.isAdmin && (anyone || isNpc(as))))) throw new ForbiddenException('Start chats as one of your own characters.');
        if (as.status !== 'active') throw new BadRequestException(`${as.handle} is ${as.status}.`);
        const recipientIds = [...new Set(input.recipientIds)].filter((r) => r !== as.id);
        if (!recipientIds.length) throw new BadRequestException('Pick someone to message.');
        if (recipientIds.length > MAX_CHAT_RECIPIENTS) throw new BadRequestException(`A chat starts with ${MAX_CHAT_RECIPIENTS} others at most.`);
        const recipients = await this.prisma.runner.findMany({ where: { id: { in: recipientIds } } });
        if (recipients.length !== recipientIds.length) throw new NotFoundException('No such character.');
        for (const r of recipients) {
            if (r.status !== 'active') throw new BadRequestException(`${r.handle} is ${r.status}.`);
        }

        let id: string;
        if (recipients.length === 1) id = await this.direct(as.id, recipients[0].id);
        else {
            const chat = await this.prisma.chat.create({
                data: { kind: 'group', name: input.name, members: { create: [as, ...recipients].map((r) => ({ runnerId: r.id })) } },
            });
            id = chat.id;
        }
        if (isNpc(as)) await this.addStaff(id, user.id);
        const chat = await this.row(id);
        this.changed(chat);
        return this.get(user, id);
    }

    /** The direct chat between two characters, made if there isn't one. */
    private async direct(a: string, b: string): Promise<string> {
        const directKey = [a, b].sort().join(':');
        const existing = await this.prisma.chat.findUnique({ where: { directKey }, select: { id: true } });
        if (existing) return existing.id;
        try {
            const chat = await this.prisma.chat.create({ data: { kind: 'direct', directKey, members: { create: [{ runnerId: a }, { runnerId: b }] } } });
            return chat.id;
        } catch (err) {
            // Both sides started it at once
            if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') return (await this.prisma.chat.findUniqueOrThrow({ where: { directKey } })).id;
            throw err;
        }
    }

    // Messages

    /**
     * Sends as a character the actor can speak as, or for an admin as themselves (no asRunnerId),
     * out of character: that works in any open chat and puts it on their list. From Discord, the message's pictures are
     * already stored; `discordMessageId` is a player's own message kept as the Discord copy
     * (it had files), so it isn't posted again.
     */
    async send(
        user: Actor,
        chatId: string,
        input: SendInput,
        { discordMessageId, sentAt, stickers = [], quiet = false, within }: { discordMessageId?: string; sentAt?: Date; stickers?: ChatSticker[]; quiet?: boolean; within?: (tx: Prisma.TransactionClient) => Promise<void> } = {},
    ): Promise<ChatMessageView> {
        const chat = await this.readable(user, chatId);
        const cards = dedupeCards(input.cards ?? []);
        const transfer = input.transfer ?? null;
        const money = input.money ?? null;
        const notice = input.notice ?? null;
        const request = input.request ?? null;
        const purchase = input.purchase ?? null;
        const picked = (input.files ?? []).filter((f, i, all) => 'file' in f || all.findIndex((x) => 'id' in x && x.id === f.id) === i);
        if (!input.body && !input.imageIds.length && !stickers.length && !cards.length && !picked.length && !transfer && !money && !notice && !request && !purchase && !input.gifId) throw new BadRequestException('Say something.');
        if (input.ooc && (transfer || money || request)) throw new BadRequestException("Money can't go in an OOC message.");
        if (transfer && request) throw new BadRequestException('Send money or ask for it, not both.');
        // Admins can ask a Fixer for any runner, as they can spend any runner's money
        const asked = purchase && user.isAdmin && !isReadOnly(chat) ? chat.members.find((m) => m.runnerId === input.asRunnerId && m.runner.status === 'active')?.runner : null;
        const as = speakable(user, chat).find((r) => r.id === input.asRunnerId) ?? asked ?? null;
        if (!as) {
            if (isReadOnly(chat)) throw new ForbiddenException('This chat is read-only.');
            if (input.asRunnerId || !input.ooc || !canTalkOoc(user, chat)) throw new ForbiddenException("You can't speak as that character here.");
            if (picked.length) throw new BadRequestException("Files come from a character. They can't go in an OOC message of your own.");
        }
        const imageIds = [...new Set(input.imageIds)];
        if (imageIds.length) {
            const images = await this.prisma.image.findMany({ where: { id: { in: imageIds } }, select: { id: true, createdBy: true } });
            if (images.length !== imageIds.length) throw new BadRequestException('That picture is gone. Upload it again.');
            if (!user.isAdmin && images.some((i) => i.createdBy !== user.id)) throw new ForbiddenException();
        }
        await this.checkCards(cards);
        const files = await this.filesToSend(user, picked);
        // A GIF from the keyboard, looked up again so only GIPHY's own go in
        let gif: ChatGif | null = null;
        if (input.gifId) {
            if (!this.gifs) throw new BadRequestException("GIFs aren't set up on this board.");
            gif = await this.gifs.get(input.gifId);
        }

        // Money: direct chats only, to the other character. An NPC fixer's money comes from nowhere (the GMs');
        // a runner who banks pays from one of their accounts; one who doesn't just says they sent it.
        let to: Runner | undefined;
        let from: { id: string; name: string } | null = null;
        if (transfer && as) {
            if (!this.bank) throw new BadRequestException("Money can't be sent right now.");
            if (chat.kind !== 'direct') throw new BadRequestException('Money can only be sent in a direct chat.');
            to = chat.members.find((m) => m.runnerId !== as.id)?.runner;
            if (!to || to.status !== 'active') throw new BadRequestException('There is nobody here to send it to.');
            if (!isNpc(as)) from = await this.bank.payingFrom(user, as.id, transfer.fromAccountId);
        }
        // Asking: of the other character in a direct chat, or of the crew in its chat
        let askOf: { toRunnerId: string } | { crewId: string } | null = null;
        if (request && as) {
            if (chat.kind === 'direct') {
                const other = chat.members.find((m) => m.runnerId !== as.id)?.runner;
                if (!other || other.status !== 'active') throw new BadRequestException('There is nobody here to ask.');
                askOf = { toRunnerId: other.id };
            } else if (chat.kind === 'crew' && chat.crewId) askOf = { crewId: chat.crewId };
            else throw new BadRequestException('Money can only be asked for in a direct chat or a crew chat.');
        }

        // Speaking for the GMs or as themselves, with no character of their own doing it
        const joins = as ? as.ownerId !== user.id : !chat.members.some((m) => m.runner.ownerId === user.id);
        const now = new Date();
        let banked: { id: string; name: string } | null = null;
        const message = await this.prisma.$transaction(async (tx) => {
            // What has to be saved with it or not at all (a request it pays)
            await within?.(tx);
            const m = await tx.chatMessage.create({
                data: {
                    chatId,
                    runnerId: as?.id,
                    sentBy: user.id,
                    body: input.body,
                    stickers: stickers.slice(0, 3) as unknown as Prisma.InputJsonValue,
                    cards: cards as unknown as Prisma.InputJsonValue,
                    money: (money ?? undefined) as unknown as Prisma.InputJsonValue | undefined,
                    notice: (notice ?? undefined) as unknown as Prisma.InputJsonValue | undefined,
                    gif: (gif ?? undefined) as unknown as Prisma.InputJsonValue | undefined,
                    discordMessageId,
                    ooc: input.ooc ?? false,
                    createdAt: sentAt,
                    images: { create: imageIds.map((imageId, position) => ({ imageId, position })) },
                    files: { create: files.map((f, position) => (f.link ? { position, type: f.type, name: f.name, link: true, fileId: f.id } : { position, type: f.type, name: f.name, fields: f.fields, imageId: f.imageId })) },
                },
            });
            const copies = files.filter((f) => !f.link);
            if (copies.length && as) await this.deliver(tx, user, chat, as, copies);
            if (request && askOf && as) await tx.moneyRequest.create({ data: { chatMessageId: m.id, fromRunnerId: as.id, amount: request.amount, note: request.note, ...askOf } });
            if (purchase && as) await tx.fixerPurchase.create({ data: { chatMessageId: m.id, buyerId: as.id, ...purchase } });
            if (transfer && to && as && this.bank) {
                const t = await tx.bankTransfer.create({ data: { fromRunnerId: as.id, toRunnerId: to.id, amount: transfer.amount, note: transfer.note, fromAccountId: from?.id, chatMessageId: m.id, byUserId: user.id } });
                const who = { runnerId: as.id, byName: atHandle(as), byUserId: user.id, transferId: t.id };
                if (from) await this.bank.debit(tx, from.id, transfer.amount, { kind: 'transferOut', note: `To ${to.handle}: ${transfer.note}`, ...who });
                // NPC fixers' takings are only kept as the transfer, for admins to see on their profile
                if (!isNpc(to)) banked = await this.bank.depositPrimary(tx, to.id, transfer.amount, { kind: 'transferIn', note: `From ${as.handle}: ${transfer.note}`, ...who });
                if (banked) await tx.bankTransfer.update({ where: { id: t.id }, data: { toAccountId: banked.id } });
            }
            // Caught-up messages can be older than what's there
            if (m.createdAt > chat.lastMessageAt) await tx.chat.update({ where: { id: chatId }, data: { lastMessageAt: m.createdAt } });
            // What you said, you've read
            await tx.chatRead.upsert({ where: { chatId_userId: { chatId, userId: user.id } }, create: { chatId, userId: user.id, lastReadAt: now }, update: { lastReadAt: now } });
            // Anyone who closed the chat sees it again
            await tx.chatHidden.deleteMany({ where: { chatId } });
            if (joins) await this.addStaff(chatId, user.id, tx);
            return tx.chatMessage.findUniqueOrThrow({ where: { id: m.id }, include: MESSAGE_INCLUDE });
        });
        const pictures = [...imageIds, ...files.flatMap((f) => f.imageId ?? [])];
        if (pictures.length) await this.library.refreshUsage(pictures);
        if (transfer && to && as && this.bank) {
            const bank = this.bank;
            this.background('tell bank pages', async () => {
                const accounts = [from?.id, (banked as { id: string } | null)?.id].filter((a): a is string => !!a);
                const holders = await this.prisma.bankHolder.findMany({ where: { accountId: { in: accounts } }, include: { runner: { select: { ownerId: true } } } });
                bank.tell(holders.map((h) => h.runner.ownerId));
            });
            const got = banked as { id: string; name: string } | null;
            if (got) bank.told(to, transfer.amount, got.name, as.handle, transfer.note, user.id);
        }

        const view = toMessageView(message, this.members);
        const latest = joins && !chat.staff.some((s) => s.userId === user.id) ? await this.row(chatId) : chat;
        const title = this.title(latest, user);
        this.live.toUsers(await this.audience(latest), 'chat', { chatId, message: view, title } satisfies ChatEvent);
        this.background(`post message ${message.id}`, () => this.relayed(latest)?.posted(latest, message, quiet));
        this.background('push', () => this.notify(latest, message, title));
        return view;
    }

    /**
     * A notice from DEADLINE itself to a player, in their DEADLINE chat (made the first time):
     * one per player, like their Discord DMs, so a notice says which character it's about.
     * Nobody can reply. It shows on the web and as a push; Discord gets its own DM.
     */
    async system(userId: string, body: string, cards: ChatCardRef[] = [], notice: ChatNoticeView | null = null): Promise<ChatMessageView> {
        let chat = await this.prisma.chat.findUnique({ where: { userId }, include: CHAT_INCLUDE });
        if (!chat) {
            try {
                chat = await this.prisma.chat.create({ data: { kind: 'system', userId }, include: CHAT_INCLUDE });
            } catch (err) {
                // Two notices at once
                if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) throw err;
                chat = await this.prisma.chat.findUniqueOrThrow({ where: { userId }, include: CHAT_INCLUDE });
            }
        }
        const chatId = chat.id;
        const message = await this.prisma.$transaction(async (tx) => {
            const m = await tx.chatMessage.create({ data: { chatId, runnerId: null, sentBy: DEADLINE_USER, body, cards: dedupeCards(cards) as unknown as Prisma.InputJsonValue, notice: (notice ?? undefined) as unknown as Prisma.InputJsonValue | undefined } });
            await tx.chat.update({ where: { id: chatId }, data: { lastMessageAt: m.createdAt } });
            await tx.chatHidden.deleteMany({ where: { chatId } });
            return tx.chatMessage.findUniqueOrThrow({ where: { id: m.id }, include: MESSAGE_INCLUDE });
        });
        const view = toMessageView(message, this.members);
        const latest = await this.row(chatId);
        const title = this.title(latest, { id: DEADLINE_USER, isAdmin: false });
        this.live.toUsers(await this.audience(latest), 'chat', { chatId, message: view, title } satisfies ChatEvent);
        this.background('push', () => this.notify(latest, message, title));
        return view;
    }

    /**
     * A notice from DEADLINE itself in a crew's chat, for what nobody did by hand (rent taken on
     * the 1st, someone leaving with money in their rent share). Mirrored to the crew's thread like
     * any message, and quiet there. Nothing if the crew has no chat.
     */
    async announce(crewId: string, notice: ChatNoticeView): Promise<ChatMessageView | null> {
        const found = await this.prisma.chat.findUnique({ where: { crewId }, select: { id: true } });
        if (!found) return null;
        const chatId = found.id;
        const message = await this.prisma.$transaction(async (tx) => {
            const m = await tx.chatMessage.create({ data: { chatId, runnerId: null, sentBy: DEADLINE_USER, body: '', notice: notice as unknown as Prisma.InputJsonValue } });
            await tx.chat.update({ where: { id: chatId }, data: { lastMessageAt: m.createdAt } });
            await tx.chatHidden.deleteMany({ where: { chatId } });
            return tx.chatMessage.findUniqueOrThrow({ where: { id: m.id }, include: MESSAGE_INCLUDE });
        });
        const view = toMessageView(message, this.members);
        const latest = await this.row(chatId);
        const title = this.title(latest, { id: DEADLINE_USER, isAdmin: false });
        this.live.toUsers(await this.audience(latest), 'chat', { chatId, message: view, title } satisfies ChatEvent);
        this.background(`post message ${message.id}`, () => this.relayed(latest)?.posted(latest, message, true));
        this.background('push', () => this.notify(latest, message, title));
        return view;
    }

    /** The files picked for a message: ones the player can open (their characters' or their crews'), and new ones written for it. */
    private async filesToSend(user: Actor, picked: ChatFileInput[]): Promise<SentFile[]> {
        if (!picked.length) return [];
        const ids = picked.flatMap((p) => ('id' in p ? p.id : []));
        const mine: Prisma.RunnerWhereInput = { ownerId: user.id };
        const rows = await this.prisma.storedFile.findMany({
            where: { id: { in: ids }, type: { not: 'folder' }, ...(!user.isAdmin && { OR: [{ runner: mine }, { crew: { members: { some: { runner: mine } } } }] }) },
        });
        // In a crew, only what its permissions let them see
        const crews = new Map<string, FileRights>();
        for (const crewId of new Set(rows.flatMap((r) => r.crewId ?? []))) {
            const crew = await filesCrew(this.prisma, crewId);
            if (crew) crews.set(crewId, await fileRights(this.prisma, user, crew));
        }
        if (rows.length !== ids.length || !rows.every((r) => !r.crewId || crews.get(r.crewId)?.file(r.id).see)) throw new BadRequestException("One of those files isn't there any more. Pick it again.");
        const files: SentFile[] = [];
        for (const p of picked) {
            if ('id' in p) {
                const row = rows.find((r) => r.id === p.id)!;
                files.push({ id: row.id, crewId: row.crewId, type: row.type, name: row.name, fields: fieldsOf(row.fields), imageId: row.imageId, link: p.link });
                continue;
            }
            const { type, name } = p.file;
            let fields: Record<string, string>;
            try {
                fields = cleanFields(type, p.file.fields);
            } catch (err) {
                throw new BadRequestException((err as Error).message);
            }
            const imageId = holdsPicture(type, fields) ? p.file.imageId : null;
            if (imageId && !(await this.library.exists(imageId))) throw new BadRequestException('That picture is gone. Upload it again.');
            files.push({ id: null, crewId: null, type, name, fields, imageId, link: false });
        }
        return files;
    }

    /**
     * Puts copies of attached files in the Inbox of everyone they're sent to: the crew's in its own
     * chat (unless they're the crew's already), otherwise each other character's. One written for
     * the message also stays on its writer's primary storage, unless that's an NPC: theirs come from
     * nowhere, like their money. What an NPC is sent is the admins' to see. Anyone whose files are full
     * goes without; the message still has it.
     */
    private async deliver(tx: Prisma.TransactionClient, user: Actor, chat: ChatRow, as: Runner, files: SentFile[]) {
        const by = { byUserId: user.id, byName: this.members.member(user.id).name };
        const written = files.filter((f) => !f.id);
        // Only your own character's: an admin speaking for someone else's doesn't add to their files
        if (written.length && as.ownerId === user.id && (await tx.storedFile.count({ where: { runnerId: as.id } })) + written.length <= MAX_FILES)
            await tx.storedFile.createMany({ data: written.map((f) => ({ runnerId: as.id, nodeId: MAIN_NODE, type: f.type, name: f.name, fields: f.fields, imageId: f.imageId, ...by })) });
        const to = chat.kind === 'crew' ? [{ crewId: chat.crewId, runnerId: null }] : chat.members.filter((m) => m.runnerId !== as.id && m.runner.status === 'active').map((m) => ({ crewId: null, runnerId: m.runnerId }));
        for (const owner of to) {
            const sent = files.filter((f) => !f.crewId || f.crewId !== owner.crewId);
            if (!sent.length || (await tx.storedFile.count({ where: owner })) + sent.length > MAX_FILES) continue;
            await tx.storedFile.createMany({
                data: sent.map((f) => ({ ...owner, nodeId: INBOX_NODE, type: f.type, name: f.name, fields: f.fields, imageId: f.imageId, ...by, fromName: as.handle })),
            });
        }
    }

    /** A file sent with a message, and the character who sent it, for whoever can read the chat. */
    async fileSent(user: Actor, fileId: string): Promise<{ file: FileContent; from: string }> {
        const row = await this.prisma.chatMessageFile.findUnique({ where: { id: fileId }, include: { message: { select: { chatId: true, deletedAt: true, runner: { select: { handle: true } } } } } });
        if (!row || row.link || row.message.deletedAt) throw new NotFoundException('That file is gone: the message was deleted.');
        await this.readable(user, row.message.chatId);
        return { file: { id: row.id, type: row.type as FileKind, name: row.name, fields: fieldsOf(row.fields), imageId: row.imageId }, from: row.message.runner?.handle ?? DEADLINE_SENDER.handle };
    }

    /** Checks cards point at things anyone can see: a posted gig, a runner, a fixer, a published news story. */
    private async checkCards(cards: ChatCardRef[]) {
        for (const card of cards) {
            if (card.kind === 'news') {
                const article = await this.prisma.newsArticle.findUnique({ where: { id: card.id }, select: { publishedAt: true } });
                if (!article?.publishedAt) throw new BadRequestException("That story isn't published.");
                continue;
            }
            if (card.kind === 'gig') {
                const gig = await this.prisma.gig.findUnique({ where: { id: card.id }, select: { status: true } });
                if (!gig || isUnposted(gig.status)) throw new BadRequestException("That gig isn't on the board.");
                continue;
            }
            const r = await this.prisma.runner.findUnique({ where: { id: card.id } });
            if (!r) throw new BadRequestException('No such runner.');
            if (card.kind === 'fixer' && !this.members.isFixerRunner({ role: r.role, extraRoles: stringList(r.extraRoles), ownerId: r.ownerId })) throw new BadRequestException(`${r.handle} isn't a fixer.`);
        }
    }

    /**
     * A message changed by something other than its words (money asked for, paid or turned down):
     * shown again everywhere the chat is open, and on Discord.
     */
    async messageChanged(messageId: string): Promise<ChatMessageView | null> {
        const message = await this.prisma.chatMessage.findUnique({ where: { id: messageId }, include: MESSAGE_INCLUDE });
        const chat = message && (await this.find(message.chatId));
        if (!message || !chat) return null;
        const view = toMessageView(message, this.members);
        this.live.toUsers(await this.audience(chat), 'chat', { chatId: chat.id, message: view } satisfies ChatEvent);
        this.background(`update message ${messageId}`, () => this.relayed(chat)?.edited(chat, message));
        return view;
    }

    /** Your own message, while the chat is open. On a money message, what it was for can change too; how much can't. */
    async edit(user: Actor, chatId: string, messageId: string, body: string, note?: string): Promise<ChatMessageView> {
        // Readable: an admin who left players' chat can still put right what they said in it
        const chat = await this.readable(user, chatId);
        const message = await this.message(chatId, messageId);
        if (message.sentBy !== user.id) throw new ForbiddenException('Only your own messages.');
        if (message.deletedAt) throw new BadRequestException('That message was deleted.');
        if (isReadOnly(chat)) throw new ForbiddenException('This chat is read-only.');
        if (!body && !message.images.length && !stickersOf(message.stickers).length && !cardsOf(message.cards).length && !message.files.length && !message.transfer && !message.money && !message.notice && !message.request && !message.purchase && !message.gif) throw new BadRequestException('Say something.');
        const updated = await this.prisma.$transaction(async (tx) => {
            if (note && message.transfer && note !== message.transfer.note) {
                await tx.bankTransfer.update({ where: { id: message.transfer.id }, data: { note } });
                const from = senderHandle(message);
                const to = message.transfer.to.handle;
                await tx.bankEntry.updateMany({ where: { transferId: message.transfer.id, kind: 'transferOut' }, data: { note: `To ${to}: ${note}` } });
                await tx.bankEntry.updateMany({ where: { transferId: message.transfer.id, kind: 'transferIn' }, data: { note: `From ${from}: ${note}` } });
            }
            return tx.chatMessage.update({ where: { id: messageId }, data: { body, editedAt: new Date() }, include: MESSAGE_INCLUDE });
        });
        const view = toMessageView(updated, this.members);
        this.live.toUsers(await this.audience(chat), 'chat', { chatId, message: view } satisfies ChatEvent);
        this.background(`edit message ${messageId}`, () => this.relayed(chat)?.edited(chat, updated));
        return view;
    }

    /** Your own message, or anyone's for admins. It keeps its place, as "message deleted". */
    async remove(user: Actor, chatId: string, messageId: string): Promise<ChatMessageView> {
        const chat = await this.readable(user, chatId);
        const message = await this.message(chatId, messageId);
        if (message.sentBy !== user.id && !user.isAdmin) throw new ForbiddenException('Only your own messages.');
        if (message.transfer) throw new BadRequestException("Money that's been sent stays on the record. Ask for it back.");
        if (message.request?.status === 'paid') throw new BadRequestException("Money that's been paid stays on the record.");
        if (message.purchase?.status === 'paid') throw new BadRequestException("Something that's been bought stays on the record.");
        if (message.deletedAt) return toMessageView(message, this.members);
        return this.erase(chat, message);
    }

    /** Someone deleted a message's copy on Discord (a mod, say): it goes on the web too. Our own deletes land here after the fact and change nothing. */
    async deletedOnDiscord(discordMessageId: string) {
        const message = await this.byDiscordMessage(discordMessageId);
        // Money messages stay: the relay posts them again
        if (!message || message.deletedAt || message.transfer || message.purchase?.status === 'paid') return;
        await this.erase(await this.row(message.chatId), { ...message, discordMessageId: null });
    }

    private async erase(chat: ChatRow, message: MessageRow): Promise<ChatMessageView> {
        const chatId = chat.id;
        const messageId = message.id;
        const imageIds = [...message.images, ...message.files].flatMap((i) => i.imageId ?? []);
        const updated = await this.prisma.$transaction(async (tx) => {
            await tx.chatMessageImage.deleteMany({ where: { messageId } });
            await tx.chatMessageFile.deleteMany({ where: { messageId } });
            return tx.chatMessage.update({ where: { id: messageId }, data: { body: '', stickers: [], cards: [], deletedAt: new Date() }, include: MESSAGE_INCLUDE });
        });
        if (imageIds.length) await this.library.refreshUsage(imageIds);
        const view = toMessageView(updated, this.members);
        this.live.toUsers(await this.audience(chat), 'chat', { chatId, message: view } satisfies ChatEvent);
        this.background(`delete message ${messageId}`, () => this.relayed(chat)?.removed(chat, message));
        return view;
    }

    /** A message by its Discord copy, for the Discord edit and delete commands. */
    async byDiscordMessage(discordMessageId: string) {
        return this.prisma.chatMessage.findUnique({ where: { discordMessageId }, include: MESSAGE_INCLUDE });
    }

    /** Crew and live gig chats still without a thread. */
    async needingThreads(): Promise<ChatRow[]> {
        return this.prisma.chat.findMany({
            where: { threadId: null, archivedAt: null, OR: [{ kind: 'crew', crewId: { not: null } }, { kind: 'gig', gigId: { not: null } }] },
            include: CHAT_INCLUDE,
            orderBy: { createdAt: 'asc' },
        });
    }

    /** Open chats with a thread, for catching up after time offline. */
    async threaded(): Promise<ChatRow[]> {
        return this.prisma.chat.findMany({ where: { threadId: { not: null }, archivedAt: null }, include: CHAT_INCLUDE });
    }

    /** The newest message that reached the chat's thread: where catching up starts. */
    async lastMirrored(chatId: string) {
        return this.prisma.chatMessage.findFirst({ where: { chatId, discordMessageId: { not: null } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: { discordMessageId: true, createdAt: true } });
    }

    /** Messages written since then that never reached the thread, oldest first. */
    async unmirrored(chatId: string, since: Date): Promise<MessageRow[]> {
        return this.prisma.chatMessage.findMany({ where: { chatId, discordMessageId: null, deletedAt: null, createdAt: { gt: since } }, include: MESSAGE_INCLUDE, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], take: 50 });
    }

    async messageById(id: string) {
        return this.prisma.chatMessage.findUnique({ where: { id }, include: MESSAGE_INCLUDE });
    }

    /** The relay posted a message to Discord. */
    async setDiscordMessage(messageId: string, discordMessageId: string | null) {
        await this.prisma.chatMessage.update({ where: { id: messageId }, data: { discordMessageId } });
    }

    // Groups

    async rename(user: Actor, id: string, name: string | null): Promise<ChatSummary> {
        const chat = await this.group(user, id);
        await this.prisma.chat.update({ where: { id }, data: { name } });
        this.changed(await this.row(id));
        return this.get(user, chat.id);
    }

    /** Anyone in a group can bring in another active character, NPC fixers included. */
    async addMember(user: Actor, id: string, runnerId: string): Promise<ChatSummary> {
        const chat = await this.group(user, id);
        const runner = await this.runner(runnerId);
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        if (chat.members.some((m) => m.runnerId === runnerId)) throw new ConflictException(`${runner.handle} is already here.`);
        if (chat.members.length >= MAX_GROUP) throw new BadRequestException(`A group chat can have ${MAX_GROUP} characters at most.`);
        await this.prisma.chatMember.create({ data: { chatId: id, runnerId } });
        this.changed(await this.row(id), chat);
        return this.get(user, id);
    }

    /** Takes one of your characters out of a group (admins: or an NPC). */
    async leave(user: Actor, id: string, runnerId: string) {
        const chat = await this.visible(user, id);
        if (chat.kind !== 'group') throw new BadRequestException(chat.kind === 'direct' ? "You can't leave a direct chat." : 'This chat follows the ' + chat.kind + '. Nobody can leave it.');
        const member = chat.members.find((m) => m.runnerId === runnerId);
        if (!member) return;
        if (member.runner.ownerId !== user.id && !(user.isAdmin && isNpc(member.runner))) throw new ForbiddenException();
        await this.prisma.$transaction([
            this.prisma.chatMember.delete({ where: { chatId_runnerId: { chatId: id, runnerId } } }),
            this.prisma.chatVoice.deleteMany({ where: { chatId: id, runnerId } }),
        ]);
        this.changed(await this.row(id), chat);
    }

    // Crew and gig chats

    /** Makes the crew's chat match its roster and name. Run after anything changes them. */
    async syncCrew(crewId: string, db: Db = this.prisma) {
        const crew = await db.crew.findUnique({ where: { id: crewId }, include: { members: { select: { runnerId: true } } } });
        if (!crew) return;
        let chat = await db.chat.findUnique({ where: { crewId }, include: CHAT_INCLUDE });
        if (!chat) chat = await db.chat.create({ data: { kind: 'crew', crewId, name: crew.name }, include: CHAT_INCLUDE });
        else if (chat.name !== crew.name) await db.chat.update({ where: { id: chat.id }, data: { name: crew.name } });
        await this.match(chat, crew.members.map((m) => m.runnerId), crew.name !== chat.name, db);
    }

    /** Before a crew is deleted: its chat stays as a read-only archive, under its last name. */
    async archiveCrew(crewId: string) {
        const chat = await this.prisma.chat.findUnique({ where: { crewId } });
        if (!chat || chat.archivedAt) return;
        await this.prisma.chat.update({ where: { id: chat.id }, data: { archivedAt: new Date() } });
        this.changed(await this.row(chat.id));
    }

    /**
     * Makes the gig's chat match it. It opens when the gig starts (its session time comes, or an
     * admin starts it), so runners who sign up and back out before then never see it. While it's
     * live: the runners in its slots and its fixer (when the fixer has a profile). Once it's
     * completed or cancelled the chat is archived and its members stay as they were, so only
     * those who were on the gig still see it. A gig that goes live again opens it again.
     */
    async syncGig(gigId: string) {
        const gig = await this.prisma.gig.findUnique({ where: { id: gigId }, include: { slots: { select: { userId: true, runnerId: true } } } });
        if (!gig) return;
        let chat = await this.prisma.chat.findUnique({ where: { gigId }, include: CHAT_INCLUDE });
        const started = !!gig.sessionAt && gig.sessionAt.getTime() <= Date.now();
        // Not started: no chat yet. One made early with nothing said in it goes (with its thread).
        if (isLive(gig.status) && !started && chat && !(await this.prisma.chatMessage.count({ where: { chatId: chat.id } }))) {
            await this.prisma.chat.delete({ where: { id: chat.id } });
            const gone = chat;
            this.background(`tell chat ${gone.id}'s people`, async () => this.live.toUsers(await this.audience(gone), 'chat', { chatId: gone.id } satisfies ChatEvent));
            this.background(`remove chat ${gone.id}'s thread`, () => this.relay?.discarded(gone));
            return;
        }
        if (isLive(gig.status) && (started || chat)) {
            if (!chat) chat = await this.prisma.chat.create({ data: { kind: 'gig', gigId, name: gig.name }, include: CHAT_INCLUDE });
            const reopened = !!chat.archivedAt;
            const renamed = chat.name !== gig.name;
            if (reopened || renamed) await this.prisma.chat.update({ where: { id: chat.id }, data: { archivedAt: null, name: gig.name } });
            const runnerIds = gig.slots.flatMap((s) => (s.userId && s.runnerId ? [s.runnerId] : []));
            if (gig.fixerRunnerId) runnerIds.push(gig.fixerRunnerId);
            await this.match(chat, runnerIds, reopened || renamed);
        } else if (chat && !chat.archivedAt && (gig.status === 'completed' || gig.status === 'cancelled')) {
            await this.prisma.chat.update({ where: { id: chat.id }, data: { archivedAt: new Date(), name: gig.name } });
            this.changed(await this.row(chat.id));
        }
    }

    /** Sets a chat's members to these runners. Tells the chat's people (old and new) and Discord if anything changed. */
    private async match(chat: ChatRow, runnerIds: string[], changed: boolean, db: Db = this.prisma) {
        const want = new Set(runnerIds);
        const have = new Set(chat.members.map((m) => m.runnerId));
        const add = [...want].filter((r) => !have.has(r));
        const drop = [...have].filter((r) => !want.has(r));
        if (add.length) await db.chatMember.createMany({ data: add.map((runnerId) => ({ chatId: chat.id, runnerId })), skipDuplicates: true });
        if (drop.length) {
            await db.chatMember.deleteMany({ where: { chatId: chat.id, runnerId: { in: drop } } });
            await db.chatVoice.deleteMany({ where: { chatId: chat.id, runnerId: { in: drop } } });
        }
        if (changed || add.length || drop.length) this.changed(await this.row(chat.id, db), chat);
    }

    // Who's who

    /**
     * Everyone who hears about a chat: its characters' players, admins who've spoken in it, and
     * every admin for the GMs' chats. The owner in player view isn't an admin here, as anywhere.
     */
    async audience(chat: ChatRow): Promise<string[]> {
        const ids = new Set<string>(chat.userId ? [chat.userId] : []);
        for (const m of chat.members) if (m.runner.ownerId) ids.add(m.runner.ownerId);
        // Those who've spoken in it only while they're still an admin
        for (const a of [...chat.staff.map((s) => s.userId), ...(chat.kind === 'gig' || hasNpc(chat) ? this.members.admins() : [])]) {
            if (ids.has(a)) continue;
            if ((await this.members.me(a))?.isAdmin) ids.add(a);
        }
        return [...ids];
    }

    /** The people in the chat's Discord thread: its characters' players and the admins who've spoken in it. */
    threadPeople(chat: ChatRow): string[] {
        const ids = new Set<string>();
        for (const m of chat.members) if (m.runner.ownerId) ids.add(m.runner.ownerId);
        for (const s of chat.staff) ids.add(s.userId);
        return [...ids];
    }

    /** What the chat is called, from someone's side: its name, the crew or gig, or the other characters. */
    title(chat: ChatRow, user: Actor): string {
        if (chat.kind === 'system') return DEADLINE_SENDER.handle;
        if (chat.kind === 'crew') return chat.crew?.name ?? chat.name ?? 'Crew';
        if (chat.kind === 'gig') return chat.gig?.name ?? chat.name ?? 'Gig';
        if (chat.name) return chat.name;
        const mine = new Set(speakable(user, chat).map((r) => r.id));
        const others = chat.members.filter((m) => !mine.has(m.runnerId) && m.runner.ownerId !== user.id);
        return (others.length ? others : chat.members).map((m) => m.runner.handle).join(', ') || 'Empty chat';
    }

    /** A chat by ID, for the Discord side. */
    async find(id: string) {
        return this.prisma.chat.findUnique({ where: { id }, include: CHAT_INCLUDE });
    }

    async byThread(threadId: string) {
        return this.prisma.chat.findUnique({ where: { threadId }, include: CHAT_INCLUDE });
    }

    /** The relay made (or lost) the chat's thread. */
    async setThread(chatId: string, threadId: string | null) {
        await this.prisma.chat.update({ where: { id: chatId }, data: { threadId } });
    }

    /** A player's active characters, for working out who a Discord ping of them means. */
    activeRunners(userId: string): Promise<{ id: string }[]> {
        return this.prisma.runner.findMany({ where: { ownerId: userId, status: 'active' }, select: { id: true } });
    }

    async voice(chatId: string, userId: string): Promise<string | null> {
        return (await this.prisma.chatVoice.findUnique({ where: { chatId_userId: { chatId, userId } } }))?.runnerId ?? null;
    }

    async setVoice(chatId: string, userId: string, runnerId: string) {
        await this.prisma.chatVoice.upsert({ where: { chatId_userId: { chatId, userId } }, create: { chatId, userId, runnerId }, update: { runnerId } });
    }

    // Inside

    /** A chat the user can see. Chats they can't are "no such chat", the same as ones that don't exist. */
    async visible(user: Actor, id: string): Promise<ChatRow> {
        const chat = await this.prisma.chat.findUnique({ where: { id }, include: CHAT_INCLUDE });
        if (!chat || !canSee(user, chat)) throw new NotFoundException('No such chat.');
        return chat;
    }

    /** A chat the user can read: what they can see, or for admins any chat (All chats). */
    async readable(user: Actor, id: string): Promise<ChatRow> {
        const chat = await this.prisma.chat.findUnique({ where: { id }, include: CHAT_INCLUDE });
        if (!chat || !canRead(user, chat)) throw new NotFoundException('No such chat.');
        return chat;
    }

    private async group(user: Actor, id: string): Promise<ChatRow> {
        const chat = await this.visible(user, id);
        if (chat.kind !== 'group') throw new BadRequestException('Only group chats can change who is in them or their name.');
        if (!speakable(user, chat).length) throw new ForbiddenException('This chat is read-only.');
        return chat;
    }

    private async row(id: string, db: Db = this.prisma): Promise<ChatRow> {
        return db.chat.findUniqueOrThrow({ where: { id }, include: CHAT_INCLUDE });
    }

    private async runner(id: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id } });
        if (!runner) throw new NotFoundException('No such character.');
        return runner;
    }

    private async message(chatId: string, id: string): Promise<MessageRow> {
        const message = await this.prisma.chatMessage.findFirst({ where: { id, chatId }, include: MESSAGE_INCLUDE });
        if (!message) throw new NotFoundException('No such message.');
        return message;
    }

    private async addStaff(chatId: string, userId: string, db: Db = this.prisma) {
        await db.chatStaff.createMany({ data: [{ chatId, userId }], skipDuplicates: true });
    }

    /** Members, name or state changed: everyone who hears about it (before and after) refreshes, and Discord follows. */
    private changed(chat: ChatRow, before?: ChatRow) {
        this.background(`tell chat ${chat.id}'s people`, async () => {
            const people = new Set([...(await this.audience(chat)), ...(before ? await this.audience(before) : [])]);
            this.live.toUsers(people, 'chat', { chatId: chat.id } satisfies ChatEvent);
        });
        this.background(`update chat ${chat.id}`, () => this.relayed(chat)?.changed(chat));
    }

    /** Push to those who turned it on for this chat, can still see it, didn't send it and aren't looking at it. */
    private async notify(chat: ChatRow, message: MessageRow, title: string) {
        if (!this.push) return;
        const rows = await this.prisma.chatNotify.findMany({ where: { chatId: chat.id, userId: { not: message.sentBy } }, select: { userId: true } });
        // Direct and group chats are titled from each person's side, with which of their characters it's to: "Gato → Sho"
        const titled = new Map<string, string[]>();
        for (const { userId } of rows) {
            if (this.live.isViewing(userId, chat.id)) continue;
            const me = await this.members.me(userId);
            if (!me || !canSee(me, chat)) continue;
            let theirs = title;
            if (chat.kind === 'direct' || chat.kind === 'group') {
                const to = chat.members.filter((m) => m.runner.ownerId === userId && m.runnerId !== message.runnerId).map((m) => m.runner.handle);
                theirs = `${this.title(chat, me)}${to.length ? ` → ${to.join(', ')}` : ''}`;
            }
            titled.set(theirs, [...(titled.get(theirs) ?? []), userId]);
        }
        const body = previewOf({ ...message, stickers: stickersOf(message.stickers), cards: cardsOf(message.cards) }, await this.handles(message.body, chat));
        for (const [heading, userIds] of titled) await this.push.notify(userIds, { title: heading, body: `${senderHandle(message, this.members)}: ${body}`, url: `/messages/${chat.id}`, tag: `chat-${chat.id}` });
    }

    /** Handles for the characters a message mentions: the chat's from what's loaded, anyone else's looked up. */
    async handles(body: string, chat?: ChatRow): Promise<(runnerId: string) => string | undefined> {
        const map = new Map(chat?.members.map((m) => [m.runnerId, m.runner.handle]));
        const missing = mentionedIds(body).filter((id) => !map.has(id));
        if (missing.length) for (const r of await this.prisma.runner.findMany({ where: { id: { in: missing } }, select: { id: true, handle: true } })) map.set(r.id, r.handle);
        return (id) => map.get(id);
    }

    /** The Discord side, for chats that have a thread. DEADLINE's notices stay on the web (their Discord copy is a DM). */
    private relayed(chat: ChatRow): ChatRelay | null {
        return chat.kind === 'system' ? null : this.relay;
    }

    private background(what: string, fn: () => Promise<unknown> | undefined) {
        void Promise.resolve()
            .then(fn)
            .catch((err) => this.logger.error(`Couldn't ${what}: ${err}`));
    }

    private async summaries(user: Actor, rows: ChatRow[]): Promise<ChatSummary[]> {
        if (!rows.length) return [];
        const ids = rows.map((c) => c.id);
        const [lasts, unread, notify, hidden] = await Promise.all([
            this.prisma.$queryRaw<
                { chat_id: string; handle: string; ooc_by: string | null; gif: boolean; body: string; stickers: Prisma.JsonValue; cards: Prisma.JsonValue; money: Prisma.JsonValue | null; notice: Prisma.JsonValue | null; deleted_at: Date | null; created_at: Date; images: number; files: { name: string; type: string }[] | null; amount: number | null; note: string | null }[]
            >`
                SELECT m.chat_id, COALESCE(r.handle, ${DEADLINE_SENDER.handle}) || CASE WHEN m.ooc THEN ' (OOC)' ELSE '' END AS handle, CASE WHEN m.ooc THEN m.sent_by END AS ooc_by, m.gif IS NOT NULL AS gif, m.body, m.stickers, m.cards, m.money, m.notice, m.deleted_at, m.created_at, t.amount, t.note,
                    (SELECT count(*)::int FROM chat_message_images i WHERE i.message_id = m.id) AS images,
                    (SELECT json_agg(json_build_object('name', f.name, 'type', f.type) ORDER BY f.position) FROM chat_message_files f WHERE f.message_id = m.id) AS files
                FROM unnest(${ids}::uuid[]) AS c(id)
                -- Each chat's newest message alone, off the (chat_id, created_at) index, rather than sorting every message of every chat
                CROSS JOIN LATERAL (SELECT * FROM chat_messages x WHERE x.chat_id = c.id ORDER BY x.created_at DESC, x.id DESC LIMIT 1) m
                LEFT JOIN runners r ON r.id = m.runner_id LEFT JOIN bank_transfers t ON t.chat_message_id = m.id`,
            this.prisma.$queryRaw<{ chat_id: string; count: number }[]>`
                SELECT m.chat_id, count(*)::int AS count
                FROM chat_messages m LEFT JOIN chat_reads r ON r.chat_id = m.chat_id AND r.user_id = ${user.id}
                WHERE m.chat_id = ANY(${ids}::uuid[]) AND m.sent_by <> ${user.id} AND m.deleted_at IS NULL
                    AND (r.last_read_at IS NULL OR m.created_at > r.last_read_at)
                GROUP BY m.chat_id`,
            this.prisma.chatNotify.findMany({ where: { chatId: { in: ids }, userId: user.id }, select: { chatId: true } }),
            this.prisma.chatHidden.findMany({ where: { chatId: { in: ids }, userId: user.id }, select: { chatId: true } }),
        ]);
        const closed = new Set(hidden.map((h) => h.chatId));
        const lastBy = new Map(lasts.map((l) => [l.chat_id, l]));
        const handleOf = await this.handles(lasts.map((l) => l.body).join(' '));
        const unreadBy = new Map(unread.map((u) => [u.chat_id, u.count]));
        const notifying = new Set(notify.map((n) => n.chatId));
        const guildId = this.settings.get().guildId;
        // Players with more than one living character see which of theirs each chat is with; admins always (their NPCs)
        const several = user.isAdmin || (await this.prisma.runner.count({ where: { ownerId: user.id, status: { not: 'dead' } } })) > 1;

        return rows.map((chat) => {
            const mine = speakable(user, chat);
            const mineIds = new Set(mine.map((r) => r.id));
            const last = lastBy.get(chat.id);
            const counts = this.counts(user, chat);
            const other = chat.kind === 'direct' ? (chat.members.find((m) => !mineIds.has(m.runnerId) && m.runner.ownerId !== user.id) ?? chat.members[1]) : undefined;
            return {
                id: chat.id,
                kind: chat.kind,
                path: pathOf(user, chat, other?.runnerId),
                title: this.title(chat, user),
                name: chat.kind === 'group' ? chat.name : null,
                imageId: chat.kind === 'crew' ? (chat.crew?.imageId ?? null) : chat.kind === 'gig' ? (chat.gig?.imageId ?? null) : (other?.runner.imageId ?? null),
                crewId: chat.crewId,
                gigId: chat.gigId,
                directWith: other?.runnerId ?? null,
                members: chat.members.map((m) => toChatRunner(m.runner)),
                last: last ? { handle: last.ooc_by ? `${this.members.member(last.ooc_by).name} (OOC)` : last.handle, body: previewOf({ body: last.body, deletedAt: last.deleted_at, images: new Array(last.images), stickers: stickersOf(last.stickers), cards: cardsOf(last.cards), files: last.files ?? [], money: last.money, notice: last.notice, gif: last.gif || undefined, transfer: last.amount === null ? null : { amount: last.amount, note: last.note ?? '' } }, handleOf), at: last.created_at.getTime() } : null,
                lastMessageAt: chat.lastMessageAt.getTime(),
                // Gig chats an admin only watches don't count as unread for them until they've spoken there
                unread: counts ? (unreadBy.get(chat.id) ?? 0) : 0,
                watching: !counts,
                speakable: mine.map((r) => r.id),
                as: several && (chat.kind === 'direct' || chat.kind === 'group') ? chat.members.filter((m) => m.runner.ownerId === user.id || (user.isAdmin && isNpc(m.runner))).map((m) => m.runner.handle) : [],
                readOnly: isReadOnly(chat),
                archived: !!chat.archivedAt,
                notify: notifying.has(chat.id),
                discordUrl: chat.threadId && guildId ? `https://discord.com/channels/${guildId}/${chat.threadId}` : null,
                overseen: !canSee(user, chat),
                visiting: isVisiting(user, chat),
                closed: closed.has(chat.id),
            };
        });
    }

    /** Whether unread messages in a chat count for someone: it's theirs, they've spoken in it, or it's an NPC's (the GMs' inbox) outside gigs. */
    private counts(user: Actor, chat: ChatRow): boolean {
        if (isOwnNotices(user, chat) || chat.members.some((m) => m.runner.ownerId === user.id)) return true;
        if (chat.staff.some((s) => s.userId === user.id)) return true;
        return user.isAdmin && chat.kind !== 'gig' && hasNpc(chat);
    }
}

/** A chat's address from someone's side (see ChatSummary.path). `other`: in a direct chat, the character that isn't theirs. */
function pathOf(user: Actor, chat: ChatRow, other?: string): string {
    if (chat.kind === 'crew' && chat.crew) return `/messages/crew/${chat.crew.slug}`;
    if (chat.kind === 'gig' && chat.gig && chat.gigId) return `/messages/gig/${gigRef({ id: chat.gigId, name: chat.gig.name })}`;
    if (chat.kind === 'group') return `/messages/group/${gigRef({ id: chat.id, name: chat.name ?? '' })}`;
    if (chat.kind === 'system' && chat.userId === user.id) return '/messages/deadline';
    if (chat.kind === 'direct' && chat.members.length === 2) {
        const theirs = chat.members.find((m) => m.runnerId === other) ?? chat.members[1];
        const yours = chat.members.find((m) => m !== theirs)!;
        return `/messages/${yours.runner.slug}/${theirs.runner.slug}`;
    }
    return `/messages/${chat.id}`;
}
