import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
    type APIEmbed,
    type AnyThreadChannel,
    type Attachment,
    ButtonStyle,
    ChannelType,
    Client,
    ComponentType,
    DiscordAPIError,
    type Message,
    PermissionFlagsBits,
    RESTJSONErrorCodes,
    type TextChannel,
    ThreadAutoArchiveDuration,
    type Webhook,
} from 'discord.js';
import { Context, type ContextOf, On, Once } from 'necord';
import { CacheService } from '../cache/cache.service';
import { config } from '../config';
import { type Actor, canTalkOoc, cardsOf, type ChatRelay, type ChatRow, ChatsService, gifOf, type MessageRow, moneyOf, noticeOf, senderHandle, speakable, stickersOf, toChatFile } from '../chats/chats.service';
import type { ChatMoneyView, ChatNoticeView } from '../shared/schemas';
import { LibraryService } from '../library/library.service';
import { LinkPreviewService } from '../link-preview/link-preview.service';
import { LiveService } from '../live/live.service';
import { SettingsService } from '../settings/settings.service';
import { boardLinks, type ChatSticker, encodeText, MENTION_RE, mentionToken, oocText, stickerUrl } from '../shared/chat-text';
import { fieldsOf, type FileFieldKind, type FileKind, fileName, filePath, fileType } from '../shared/files';
import { MAX_UPLOAD, plainFile, thumbFile } from '../shared/images';
import { discordText } from '../shared/mentions';
import { type ChatExpressions, type ChatLinkCard, MAX_MESSAGE, type Me, type TypingEvent } from '../shared/schemas';
import { SITE } from './colours';
import { StorageService } from '../storage/storage.service';
import { CardEmbeds } from './card-embeds.service';
import { chatIntroMessage, INTRO_FOOTER } from './chat-messages';
import { MembersService } from './members.service';
import { eb } from '../shared/money';

const WEBHOOK_NAME = 'Deadline';
/** How long a held message waits for its player to pick a character. */
const PENDING_SECONDS = 120;
/** How long the "speak as" prompt and notices stay up. */
const PROMPT_MS = 60_000;
const NOTICE_MS = 10_000;
/** Discord: thread names, webhook names */
const MAX_THREAD_NAME = 100;
const MAX_HOOK_NAME = 80;

/** A message held until its player says which character it's from. */
export interface Pending {
    chatId: string;
    userId: string;
    body: string;
    imageIds: string[];
    stickers?: ChatSticker[];
    ooc?: boolean;
}
export const pendingKey = (token: string) => `chat-pending:${token}`;

const isGone = (err: unknown) =>
    err instanceof DiscordAPIError && (err.code === RESTJSONErrorCodes.UnknownChannel || err.code === RESTJSONErrorCodes.UnknownMessage || err.code === RESTJSONErrorCodes.UnknownWebhook);

/** Money sent in a chat, as the thread shows it. */
export function transferEmbed(t: NonNullable<MessageRow['transfer']>) {
    const banked = t.toAccountId ? `into ${t.to.handle}'s account` : `${t.to.handle} doesn't bank: noted, nothing moved`;
    return { color: SITE.yellow, title: `💸 ${eb(t.amount)} to ${t.to.handle}`, description: t.note, footer: { text: banked } };
}

/** Money asked for in a chat, as the thread shows it, with where it's got to. Paid on the board. */
export function requestEmbed(r: NonNullable<MessageRow['request']>, from: string) {
    const of = r.crew ? r.crew.name : (r.to?.handle ?? 'them');
    const state = { open: 'pay or decline it on the board', paid: 'paid', declined: 'declined', cancelled: 'taken back' }[r.status];
    return { color: r.status === 'open' ? SITE.cyan : SITE.yellow, title: `🪙 ${from} asks ${of} for ${eb(r.amount)}`, description: r.note, footer: { text: state } };
}

/** Something asked of a Fixer, as the thread shows it. */
export function purchaseEmbed(p: NonNullable<MessageRow['purchase']>, from: string) {
    const state = { open: 'the Fixer answers it on the board', paid: 'bought', declined: 'declined', cancelled: 'taken back' }[p.status];
    return { color: p.status === 'open' ? SITE.cyan : SITE.yellow, title: `🤝 ${from} asks ${p.fixer.handle} to buy for ${eb(p.amount)}`, description: p.note, footer: { text: state } };
}

/** Money in or out of a crew's account, as the crew's thread shows it. */
export function moneyEmbed(m: ChatMoneyView) {
    const title = `💸 ${eb(m.amount)}${m.from ? ` from ${m.from}` : ''}${m.to ? ` to ${m.to}` : ''}`;
    return { color: SITE.yellow, title, description: m.note || undefined, footer: m.balance ? { text: `${m.balance.account}: ${eb(m.balance.amount)} now` } : undefined };
}

/**
 * A file sent in a chat, as the thread shows it: what it says, shortened, with its picture. A link
 * gives away only its name, as whoever can see the files it's among opens it on the board.
 */
export function fileEmbed(f: MessageRow['files'][number], picture: string | null, chatId: string): APIEmbed {
    const type = fileType(f.type as FileKind);
    const title = `📎 ${fileName(f as { name: string; type: FileKind })}`;
    if (f.link) {
        const { to } = toChatFile(f).link!;
        return { color: SITE.grey, title, url: to ? `${config.PUBLIC_URL}${filePath(to, to.fileId)}` : undefined, footer: { text: to ? `a link: opens for whoever can see ${to.name}'s files` : 'a link to a file that was deleted' } };
    }
    const fields = fieldsOf(f.fields);
    const of = (kind: FileFieldKind) => type.fields.filter((x) => x.kind === kind && fields[x.key]);
    const cipher = of('cipher').map((x) => `\`\`\`\n${shorten(fields[x.key], 160)}\n\`\`\``);
    return {
        color: SITE.cyan,
        title,
        url: `${config.PUBLIC_URL}/messages/${chatId}`,
        description: [...of('text').map((x) => discordText(fields[x.key], config.PUBLIC_URL, 1200)), ...cipher].join('\n') || undefined,
        fields: of('line').map((x) => ({ name: x.label, value: discordText(fields[x.key], config.PUBLIC_URL, 1024), inline: true })),
        footer: { text: type.label },
        ...(picture && { image: { url: picture } }),
    };
}
const shorten = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** Something the board posts in a chat, as the thread shows it: its link opens the page it's about. */
export function noticeEmbed(n: ChatNoticeView) {
    return {
        color: SITE[n.tone],
        title: `${n.icon} ${n.title}`.slice(0, 256),
        url: n.link ? `${config.PUBLIC_URL}${n.link.path}` : undefined,
        description: n.lines.join('\n').slice(0, 4000) || undefined,
        fields: n.fields.slice(0, 25).map((f) => ({ name: f.name.slice(0, 256), value: f.value.slice(0, 1024) || '-', inline: true })),
    };
}

/** Webhook names can't say "discord" or "clyde". */
export const hookName = (handle: string) => handle.replace(/discord/gi, 'D!scord').replace(/clyde/gi, 'Clyd3').slice(0, MAX_HOOK_NAME) || 'Runner';

/** What a chat's thread is called, with a symbol for its kind so they're told apart in the channel list. */
export function threadName(chat: ChatRow): string {
    const handles = chat.members.map((m) => m.runner.handle);
    const name =
        chat.kind === 'crew'
            ? `🛡️ ${chat.crew?.name ?? chat.name}`
            : chat.kind === 'gig'
              ? `📋 ${chat.gig?.name ?? chat.name}`
              : chat.kind === 'direct'
                ? `💬 ${handles.join(' · ') || 'Chat'}`
                : `👥 ${chat.name ?? (handles.join(', ') || 'Group')}`;
    return name.length > MAX_THREAD_NAME ? `${name.slice(0, MAX_THREAD_NAME - 1)}…` : name;
}

/** What players can do in the DM channel: see it and talk in their threads, but not post in it or make threads. */
const PLAYER_PERMISSIONS = {
    ViewChannel: true,
    ReadMessageHistory: true,
    SendMessagesInThreads: true,
    AttachFiles: true,
    EmbedLinks: true,
    UseApplicationCommands: true,
    SendMessages: false,
    CreatePublicThreads: false,
    CreatePrivateThreads: false,
} as const;

/** What the bot needs there (see SettingsService.inviteUrl). */
const BOT_PERMISSIONS = {
    ViewChannel: true,
    ReadMessageHistory: true,
    SendMessages: true,
    SendMessagesInThreads: true,
    CreatePrivateThreads: true,
    ManageThreads: true,
    ManageWebhooks: true,
    ManageMessages: true,
    EmbedLinks: true,
    AttachFiles: true,
} as const;

/** Catching up after a restart: messages typed in a thread per pass, and how far back web messages are retried in a thread nothing reached yet. */
const CATCH_UP_PAGE = 100;
const RETRY_WINDOW_MS = 86_400_000;

/**
 * Mirrors chats into private threads in the DM channel (Settings). Messages from the web go
 * in through a webhook, named and pictured as the character. Players typing in a thread have
 * their message swapped for the same: the bot deletes theirs and the webhook posts it as their
 * character, so the thread reads as the characters talking, like the web. A player with more
 * than one character in the chat is asked which, once per thread (/dm as switches).
 *
 * Crews and started gigs have their thread from the start, so players find them waiting. Direct
 * and group chats get theirs with their first message (or /dm new). Each chat's Discord work
 * runs one at a time, in order.
 */
@Injectable()
export class ChatRelayService implements ChatRelay {
    private readonly logger = new Logger(ChatRelayService.name);
    private hook: { channelId: string; webhook: Webhook } | null = null;
    private readonly queues = new Map<string, Promise<unknown>>();
    /** Set once the bot first comes up, so later reconnects know to catch up too. */
    private started = false;

    constructor(
        @Inject(Client) private readonly client: Client,
        private readonly chats: ChatsService,
        private readonly settings: SettingsService,
        private readonly members: MembersService,
        private readonly library: LibraryService,
        private readonly storage: StorageService,
        private readonly cache: CacheService,
        private readonly live: LiveService,
        /** Cards for links in messages. Left out in tests that don't need it. */
        @Optional() private readonly previews?: LinkPreviewService,
        /** Attached gig, runner and fixer cards. Left out in tests that don't need it. */
        @Optional() private readonly cardEmbeds?: CardEmbeds,
    ) {
        chats.attachRelay(this);
        settings.onSave((next, before) => {
            if (next.dmChannelId !== before.dmChannelId) this.hook = null;
            const roles = (s: typeof next) => [s.dmChannelId, s.adminRoleId, s.fixerRoleId, s.edgerunnerRoleId].join();
            if (next.dmChannelId && roles(next) !== roles(before)) void this.setupChannel();
        });
    }

    @Once('clientReady')
    async onReady() {
        this.started = true;
        if (!this.settings.get().dmChannelId) return;
        await this.setupChannel();
        await this.catchUp();
    }

    /** A new gateway session after a dropped one: events in between weren't replayed, so catch up. (Resumed sessions replay them.) */
    @On('shardReady')
    async onReconnect() {
        if (this.started && this.settings.get().dmChannelId) await this.catchUp();
    }

    /**
     * Gets the DM channel ready: its permissions (when the bot may change them), the webhook,
     * and the pinned post explaining it. Run at startup and when the channel or roles change.
     */
    async setupChannel() {
        const channel = await this.channel().catch(() => null);
        if (!channel) return;
        await this.setPermissions(channel).catch((err) => this.logger.warn(`Couldn't set the DM channel's permissions: ${err}`));
        await this.webhook().catch((err) => this.logger.warn(`DM channel webhook: ${err}`));
        await this.postIntro(channel).catch((err) => this.logger.warn(`Couldn't post the DM channel's explainer: ${err}`));
        await this.openThreads().catch((err) => this.logger.warn(`Couldn't make the crews' and gigs' threads: ${err}`));
    }

    /** Threads for every crew and live gig chat without one: when the DM channel is first picked, and any missed since. */
    private async openThreads() {
        let made = 0;
        for (const chat of await this.chats.needingThreads()) {
            await this.queue(chat.id, async () => {
                if (await this.ensureThread(chat)) made++;
            });
        }
        if (made) this.logger.log(`Made ${made} thread${made === 1 ? '' : 's'} for crews and gigs`);
    }

    /**
     * Only signed-in players see the channel: the edgerunner, fixer and admin roles. They talk
     * in their threads, but the channel itself stays the bot's. Overwrites for other roles are
     * left alone. Needs Manage Channels and Manage Roles (Manage Permissions) there.
     */
    private async setPermissions(channel: TextChannel) {
        const me = channel.guild.members.me;
        const allowed = me && channel.permissionsFor(me);
        if (!me || !allowed?.has([PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageRoles])) {
            this.logger.warn(`No Manage Channels and Manage Roles in #${channel.name}: set its permissions by hand (see the README).`);
            return;
        }
        const { adminRoleId, fixerRoleId, edgerunnerRoleId } = this.settings.get();
        const reason = 'Deadline chats';
        await channel.permissionOverwrites.edit(me, BOT_PERMISSIONS, { reason });
        const roles = [...new Set([edgerunnerRoleId, fixerRoleId, adminRoleId].filter((r): r is string => !!r && channel.guild.roles.cache.has(r)))];
        for (const roleId of roles) await channel.permissionOverwrites.edit(roleId, PLAYER_PERMISSIONS, { reason });
        // Nobody else, once there's a role to let players in
        if (roles.length) await channel.permissionOverwrites.edit(channel.guild.roles.everyone, { ViewChannel: false }, { reason });
        this.logger.log(`Set #${channel.name}'s permissions for ${roles.length} role${roles.length === 1 ? '' : 's'}`);
    }

    /** The explainer at the top of the channel: the bot's earlier copy is updated, or a new one posted and pinned. */
    private async postIntro(channel: TextChannel) {
        const message = chatIntroMessage(config.PUBLIC_URL);
        const isIntro = (m: Message) => m.author.id === this.client.user?.id && m.embeds[0]?.footer?.text === INTRO_FOOTER;
        const pinned = await channel.messages.fetchPinned().catch(() => null);
        const existing = pinned?.find(isIntro) ?? (await channel.messages.fetch({ limit: 50 })).find(isIntro);
        if (existing) {
            await existing.edit({ embeds: message.embeds, components: message.components });
            return;
        }
        const sent = await channel.send(message);
        await sent.pin().catch((err) => this.logger.warn(`Couldn't pin the DM channel's explainer: ${err}`));
    }

    /**
     * After time offline, both ways: what players typed in open threads meanwhile comes across
     * (oldest first, at the time it was typed), and web messages that never reached their thread
     * are posted. The last message that did reach it marks where each chat is up to.
     */
    async catchUp() {
        let taken = 0;
        let posted = 0;
        for (const chat of await this.chats.threaded()) {
            try {
                const thread = await this.thread(chat);
                if (!thread) continue;
                const last = await this.chats.lastMirrored(chat.id);
                if (last?.discordMessageId) {
                    let after = last.discordMessageId;
                    for (;;) {
                        const page = [...(await thread.messages.fetch({ after, limit: CATCH_UP_PAGE })).values()].sort((a, b) => a.createdTimestamp - b.createdTimestamp);
                        for (const message of page) {
                            if (message.author.bot || message.webhookId || message.system) continue;
                            await this.received(chat, message, message.createdAt);
                            taken++;
                        }
                        if (page.length < CATCH_UP_PAGE) break;
                        after = page[page.length - 1].id;
                    }
                }
                const since = last?.createdAt ?? new Date(Date.now() - RETRY_WINDOW_MS);
                for (const message of await this.chats.unmirrored(chat.id, since)) {
                    await this.posted(chat, message);
                    posted++;
                }
            } catch (err) {
                this.logger.warn(`Couldn't catch up chat ${chat.id}: ${err}`);
            }
        }
        if (taken || posted) this.logger.log(`Caught up: ${taken} message${taken === 1 ? '' : 's'} from Discord, ${posted} to it`);
    }

    // From the web (ChatRelay)

    changed(chat: ChatRow) {
        return this.queue(chat.id, async () => {
            // A crew's or live gig's chat is made with its thread
            if (!chat.threadId && opensThread(chat)) {
                await this.ensureThread(chat);
                return;
            }
            if (!chat.threadId) return;
            const thread = await this.thread(chat);
            if (!thread) return;
            if (chat.archivedAt) {
                if (!thread.locked) await thread.setLocked(true);
                if (!thread.archived) await thread.setArchived(true);
                return;
            }
            await this.reopen(thread);
            const name = threadName(chat);
            if (thread.name !== name) await thread.setName(name);
            await this.syncMembers(chat, thread);
        });
    }

    /**
     * The message as it is when its turn comes. It may have been posted, changed or deleted while
     * it waited, and the thread made: going by the row it was queued with would post it twice, or
     * leave a deleted one up.
     */
    private async latest(chat: ChatRow, message: MessageRow): Promise<MessageRow | null> {
        chat.threadId ??= (await this.chats.find(chat.id))?.threadId ?? null;
        return this.chats.messageById(message.id);
    }

    posted(chat: ChatRow, queued: MessageRow, quiet = false) {
        return this.queue(chat.id, async () => {
            const message = await this.latest(chat, queued);
            if (!message || message.discordMessageId || message.deletedAt) return;
            const thread = await this.ensureThread(chat);
            if (!thread) return;
            const webhook = await this.webhook();
            if (!webhook) return;
            await this.reopen(thread);
            const files = [];
            for (const image of message.images) {
                const file = await this.library.attachment(plainFile(image.imageId));
                if (file) files.push(file);
            }
            const { content, users, embeds } = await this.toDiscord(chat, message);
            const stickers = await this.stickerFiles(stickersOf(message.stickers));
            const words = [content, ...stickers.names.map((n) => `*${n}*`)].filter(Boolean).join('\n');
            const sent = await webhook.send({
                threadId: thread.id,
                // Out of character: the player, under their own name and picture
                username: hookName(senderHandle(message, this.members)),
                avatarURL: message.ooc ? (this.members.member(message.sentBy).avatar ?? undefined) : message.runner?.imageId ? this.storage.url(thumbFile(message.runner.imageId)) : undefined,
                content: words || undefined,
                embeds,
                files: [...files, ...stickers.files],
                // Pings for the players of characters it mentions, unless they had them from the thread already
                allowedMentions: { parse: [], users: quiet ? [] : users },
            });
            await this.chats.setDiscordMessage(message.id, sent.id);
        });
    }

    discarded(chat: ChatRow) {
        return this.queue(chat.id, async () => {
            const thread = await this.thread(chat).catch(() => null);
            await thread?.delete('Deadline: the gig has not started').catch((err) => {
                if (!isGone(err)) throw err;
            });
        });
    }

    edited(chat: ChatRow, queued: MessageRow) {
        return this.queue(chat.id, async () => {
            const message = await this.latest(chat, queued);
            const webhook = await this.webhook();
            if (!webhook || !chat.threadId || !message?.discordMessageId || message.deletedAt) return;
            const { content, embeds } = await this.toDiscord(chat, message);
            await webhook.editMessage(message.discordMessageId, { threadId: chat.threadId, content, embeds, allowedMentions: { parse: [] } }).catch((err) => {
                if (!isGone(err)) throw err;
            });
        });
    }

    removed(chat: ChatRow, queued: MessageRow) {
        return this.queue(chat.id, async () => {
            const message = await this.latest(chat, queued);
            if (!chat.threadId || !message?.discordMessageId) return;
            // The webhook's own copy, or a player's message kept as it was (it had files), which is the bot's to delete
            const webhook = await this.webhook();
            const byHook = await webhook?.deleteMessage(message.discordMessageId, chat.threadId).then(
                () => true,
                () => false,
            );
            if (byHook) return;
            const thread = await this.thread(chat);
            await thread?.messages.delete(message.discordMessageId).catch((err) => {
                if (!isGone(err)) throw err;
            });
        });
    }

    /** The chat's thread, made (with its people in it) if it hasn't got one. Null without a DM channel. */
    async ensureThread(chat: ChatRow): Promise<AnyThreadChannel | null> {
        const existing = chat.threadId ? await this.thread(chat) : null;
        if (existing) return existing;
        const channel = await this.channel();
        if (!channel) return null;
        const thread = await channel.threads.create({
            name: threadName(chat),
            type: ChannelType.PrivateThread,
            invitable: false,
            autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
        });
        await this.chats.setThread(chat.id, thread.id);
        chat.threadId = thread.id;
        await this.syncMembers(chat, thread);
        return thread;
    }

    // From Discord

    /**
     * A player typed in a chat's thread. It's swapped for the webhook's copy as their character.
     * Messages with files other than pictures stay as they are (deleting them would lose the
     * files) and are recorded under the character.
     */
    @On('messageCreate')
    async onMessage(@Context() [message]: ContextOf<'messageCreate'>) {
        if (message.author.bot || message.webhookId || message.system || !message.channel.isThread()) return;
        const chat = await this.chats.byThread(message.channelId);
        if (!chat) return;
        try {
            await this.received(chat, message);
        } catch (err) {
            this.logger.error(`Couldn't take a message from Discord in chat ${chat.id}: ${err}`);
            await this.notice(message.channel, `<@${message.author.id}> that didn't go through. try again, or use the web.`, message.author.id);
        }
    }

    /** `sentAt`: when it was typed, for messages caught up after time offline. */
    private async received(chat: ChatRow, message: Message<boolean>, sentAt?: Date) {
        const user = await this.actor(message.author.id);
        const options = speakable(user, chat);
        // An admin with nobody to play here talks as themselves
        const selfOnly = !options.length && canTalkOoc(user, chat);
        if (!options.length && !selfOnly) {
            await message.delete().catch(() => undefined);
            await this.notice(message.channel, `<@${user.id}> you can't speak in this chat.`, user.id);
            return;
        }
        const pictures = message.attachments.filter((a) => isPicture(a));
        const others = message.attachments.filter((a) => !isPicture(a));
        const keep = others.size > 0;

        const imageIds: string[] = [];
        for (const a of pictures.values()) {
            const id = await this.store(user, a).catch((err) => {
                this.logger.warn(`Couldn't keep a picture from Discord: ${err}`);
                return null;
            });
            if (id) imageIds.push(id);
        }
        const notes = others.map((a) => `📎 ${a.name}`);
        // "((like this))": the player talking, out of character
        const ooc = oocText(message.content);
        const body = [await this.fromDiscord(chat, ooc ?? message.content), ...notes].filter(Boolean).join('\n').slice(0, MAX_MESSAGE);
        const stickers: ChatSticker[] = [...(message.stickers?.values() ?? [])].map((s) => ({ id: s.id, name: s.name, format: s.format }));
        if (!body && !imageIds.length && !stickers.length) return;
        const sending = { body, imageIds, stickers, kept: keep ? message.id : undefined, sentAt, ooc: selfOnly || ooc !== null };

        const voice = await this.chats.voice(chat.id, user.id);
        const runnerId = options.length === 1 ? options[0].id : options.find((r) => r.id === voice)?.id;
        if (!keep) await message.delete().catch(() => undefined);

        if (selfOnly) return this.sendFrom(user, chat.id, null, sending);
        if (!runnerId) {
            // Held until they pick who's speaking. Messages kept for their files go in as their first character.
            if (keep || sentAt) return this.sendFrom(user, chat.id, options[0].id, sending);
            const token = randomUUID();
            await this.cache.set(pendingKey(token), { chatId: chat.id, userId: user.id, body, imageIds, stickers, ...(ooc !== null && { ooc: true }) } satisfies Pending, PENDING_SECONDS);
            await this.prompt(message.channel as AnyThreadChannel, user.id, token, options);
            return;
        }
        await this.sendFrom(user, chat.id, runnerId, sending);
    }

    /**
     * Sends from the thread as a character, or for an admin as themselves (null), OOC. With `kept`, the player's own message stays as the
     * Discord copy. Whoever it mentions was pinged by the player's own message, so not again.
     */
    async sendFrom(user: Actor, chatId: string, runnerId: string | null, m: { body: string; imageIds: string[]; stickers?: ChatSticker[]; kept?: string; sentAt?: Date; ooc?: boolean }) {
        return this.chats.send(
            user,
            chatId,
            { asRunnerId: runnerId, body: m.body, imageIds: m.imageIds, stickerIds: [], ooc: m.ooc },
            { discordMessageId: m.kept, sentAt: m.sentAt, stickers: m.stickers, quiet: true },
        );
    }

    // Emoji, stickers, mentions and links

    /** The Discord server, from what the bot already has. */
    private guild() {
        const id = this.settings.get().guildId;
        return id ? (this.client.guilds?.cache.get(id) ?? null) : null;
    }

    /** The server's own emoji and stickers, for the web's pickers. */
    expressions(): ChatExpressions {
        const guild = this.guild();
        if (!guild) return { emojis: [], stickers: [] };
        const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);
        return {
            emojis: [...guild.emojis.cache.values()].flatMap((e) => (e.available !== false && e.name ? [{ id: e.id, name: e.name, animated: !!e.animated }] : [])).sort(byName),
            stickers: [...guild.stickers.cache.values()].filter((s) => s.available !== false).map((s) => ({ id: s.id, name: s.name, format: s.format })).sort(byName),
        };
    }

    /** The server's stickers by ID. Unknown ones are left out. */
    stickers(ids: string[]): ChatSticker[] {
        const all = new Map(this.expressions().stickers.map((s) => [s.id, s]));
        return ids.flatMap((id) => all.get(id) ?? []);
    }

    /**
     * Text typed in Discord, in stored form. A ping of a player becomes their character in the
     * chat (the one they speak as, if they have several there), or their only active character
     * if none of theirs is in it; roles and channels become their names. "@Handle" and ":name:"
     * work as they do on the web.
     */
    async fromDiscord(chat: ChatRow, text: string): Promise<string> {
        if (!text) return '';
        const guild = this.guild();
        let out = text;
        for (const userId of new Set([...text.matchAll(/<@!?(\d{15,25})>/g)].map((m) => m[1]))) {
            const theirs = chat.members.filter((m) => m.runner.ownerId === userId).map((m) => m.runner);
            const pool = theirs.some((r) => r.status === 'active') ? theirs.filter((r) => r.status === 'active') : theirs;
            let pick: { id: string } | undefined = pool[0];
            if (pool.length > 1) {
                const voice = await this.chats.voice(chat.id, userId);
                pick = pool.find((r) => r.id === voice) ?? pool[0];
            }
            if (!pick) {
                const active = await this.chats.activeRunners(userId);
                if (active.length === 1) pick = active[0];
            }
            const name = guild?.members.cache.get(userId)?.displayName;
            out = out.replace(new RegExp(`<@!?${userId}>`, 'g'), pick ? mentionToken(pick.id) : `@${name ?? 'someone'}`);
        }
        out = out
            .replace(/<@&(\d+)>/g, (_, id: string) => `@${guild?.roles.cache.get(id)?.name ?? 'role'}`)
            .replace(/<#(\d+)>/g, (_, id: string) => `#${guild?.channels.cache.get(id)?.name ?? 'channel'}`)
            .replace(/<\/([\w -]+):\d+>/g, '/$1');
        return encodeText(
            out,
            chat.members.map((m) => ({ id: m.runnerId, handle: m.runner.handle, slug: m.runner.slug })),
            this.expressions().emojis,
        );
    }

    /**
     * Stored text for the thread. Mentions of characters in the chat ping their players; anyone
     * else is just named, so nobody gets pulled into a private thread. Links to runners, fixers,
     * crews and gigs get cards in place of Discord's own previews.
     */
    private async toDiscord(chat: ChatRow, message: Pick<MessageRow, 'body' | 'cards' | 'files' | 'transfer' | 'money' | 'notice' | 'request' | 'purchase' | 'runner' | 'gif'>) {
        const body = message.body;
        const handleOf = await this.chats.handles(body, chat);
        const owners = new Map(chat.members.map((m) => [m.runnerId, m.runner.ownerId]));
        const users = new Set<string>();
        let content = body.replace(MENTION_RE, (_, raw: string) => {
            const id = raw.toLowerCase();
            const owner = owners.get(id);
            if (owner) {
                users.add(owner);
                return `<@${owner}>`;
            }
            return `**@${handleOf(id) ?? 'someone'}**`;
        });
        const embeds = [];
        for (const card of await this.cards(body)) {
            const url = `${config.PUBLIC_URL}${card.path}`;
            // The card does the showing, so Discord's own preview of the link stays off
            content = content.split(`<${url}>`).join(url).split(url).join(`<${url}>`);
            embeds.push({
                color: card.kind === 'fixers' ? SITE.cyan : card.kind === 'crews' || card.kind === 'news' ? SITE.red : SITE.yellow,
                title: card.title,
                url,
                description: card.description || undefined,
                ...(card.image ? (card.large ? { image: { url: card.image } } : { thumbnail: { url: card.image } }) : {}),
            });
        }
        // Attached cards, as /gig, /runner and /fixer show them, and money sent
        embeds.push(...((await this.cardEmbeds?.embeds(cardsOf(message.cards))) ?? []));
        embeds.push(...message.files.map((f) => fileEmbed(f, f.imageId ? this.storage.url(plainFile(f.imageId)) : null, chat.id)));
        if (message.transfer) embeds.unshift(transferEmbed(message.transfer));
        if (message.request) embeds.unshift(requestEmbed(message.request, message.runner?.handle ?? 'Someone'));
        if (message.purchase) embeds.unshift(purchaseEmbed(message.purchase, message.runner?.handle ?? 'Someone'));
        const money = moneyOf(message.money);
        if (money) embeds.unshift(moneyEmbed(money));
        const notice = noticeOf(message.notice);
        if (notice) embeds.unshift(noticeEmbed(notice));
        // A GIF: its link, which Discord shows as the GIF itself
        const gif = gifOf(message.gif);
        if (gif) content = [content, gif.url].filter(Boolean).join('\n');
        // Discord takes 10 embeds a message
        return { content, users: [...users], embeds: embeds.slice(0, 10) };
    }

    /** Cards for the first few links in a message to runners, fixers, crews and gigs. */
    async cards(body: string): Promise<(ChatLinkCard & { kind: string; picture?: string | null; large?: boolean })[]> {
        const cards = [];
        for (const path of boardLinks(body, config.PUBLIC_URL)) {
            const card = await this.previews?.card(path);
            if (card) cards.push({ path, kind: card.kind, title: card.title, description: card.description, image: card.image, picture: card.picture, large: card.large });
        }
        return cards;
    }

    /** Stickers as files for the webhook, which can't send real ones. Lottie ones can't be drawn, so they go by name. */
    private async stickerFiles(stickers: ChatSticker[]) {
        const files: { attachment: Buffer; name: string }[] = [];
        const names: string[] = [];
        for (const s of stickers) {
            const url = stickerUrl(s, 320);
            const res = url ? await fetch(url).catch(() => null) : null;
            if (!url || !res?.ok) {
                names.push(s.name);
                continue;
            }
            files.push({ attachment: Buffer.from(await res.arrayBuffer()), name: `${s.name.replace(/[^\w-]+/g, '_') || 'sticker'}.${url.includes('.gif') ? 'gif' : 'png'}` });
        }
        return { files, names };
    }

    /** A chat message deleted on Discord (by a mod, say) is deleted on the web too. Money sent stays on the record: it's posted again. */
    @On('messageDelete')
    async onDelete(@Context() [message]: ContextOf<'messageDelete'>) {
        if (!message.channel.isThread()) return;
        try {
            const stored = await this.chats.byDiscordMessage(message.id);
            if (stored?.transfer && !stored.deletedAt) {
                await this.chats.setDiscordMessage(stored.id, null);
                const chat = await this.chats.find(stored.chatId);
                if (chat) await this.posted(chat, { ...stored, discordMessageId: null }, true);
                return;
            }
            await this.chats.deletedOnDiscord(message.id);
        } catch (err) {
            this.logger.warn(`Couldn't follow a deleted message: ${err}`);
        }
    }

    /** Typing in a thread shows on the web, as the character they speak as. */
    @On('typingStart')
    async onTyping(@Context() [typing]: ContextOf<'typingStart'>) {
        if (typing.user.bot || !typing.channel.isThread()) return;
        const chat = await this.chats.byThread(typing.channel.id);
        if (!chat) return;
        const user = await this.actor(typing.user.id);
        const options = speakable(user, chat);
        const voice = await this.chats.voice(chat.id, user.id);
        const runner = options.length === 1 ? options[0] : options.find((r) => r.id === voice);
        if (!runner) return;
        const people = (await this.chats.audience(chat)).filter((id) => id !== user.id);
        this.live.toUsers(people, 'typing', { chatId: chat.id, runnerId: runner.id, handle: runner.handle } satisfies TypingEvent);
    }

    /** Asks a player which character is speaking. Only they can answer; it goes away after a minute. */
    private async prompt(thread: AnyThreadChannel, userId: string, token: string, options: { id: string; handle: string }[]) {
        const rows = [];
        for (let i = 0; i < Math.min(options.length, 25); i += 5) {
            rows.push({
                type: ComponentType.ActionRow as const,
                components: options.slice(i, i + 5).map((r) => ({
                    type: ComponentType.Button as const,
                    style: ButtonStyle.Secondary,
                    label: r.handle.slice(0, 80),
                    custom_id: `chat/as/${token}/${r.id}`,
                })),
            });
        }
        const prompt = await thread.send({
            content: `<@${userId}> speak as which character? (once per chat: \`/dm as\` changes it)`,
            components: rows,
            allowedMentions: { users: [userId] },
        });
        setTimeout(() => void prompt.delete().catch(() => undefined), PROMPT_MS).unref();
    }

    /** A line in a thread that removes itself. */
    private async notice(channel: Message['channel'], content: string, userId: string) {
        if (!('send' in channel)) return;
        const sent = await channel.send({ content, allowedMentions: { users: [userId] } }).catch(() => null);
        if (sent) setTimeout(() => void sent.delete().catch(() => undefined), NOTICE_MS).unref();
    }

    /** A picture from Discord, stored like one uploaded on the web (and counted the same). */
    private async store(user: Actor, attachment: Attachment): Promise<string | null> {
        if (attachment.size > MAX_UPLOAD) return null;
        const res = await fetch(attachment.url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const me = await this.members.me(user.id);
        if (!me) return null;
        return this.library.upload(me, Buffer.from(await res.arrayBuffer()), { regionId: null, inLibrary: false, kind: 'art' });
    }

    /** Someone on Discord, as the chats see them. */
    async actor(userId: string): Promise<Me | Actor> {
        return (await this.members.me(userId)) ?? { id: userId, isAdmin: false };
    }

    // Threads and the webhook

    /** Adds the chat's people to its thread and takes out those who aren't any more. The bot stays. */
    private async syncMembers(chat: ChatRow, thread: AnyThreadChannel) {
        const want = new Set(this.chats.threadPeople(chat));
        const have = await thread.members.fetch();
        for (const id of want) if (!have.has(id)) await thread.members.add(id).catch((err) => this.logger.warn(`Couldn't add ${id} to thread ${thread.id}: ${err}`));
        for (const id of have.keys()) {
            if (id === this.client.user?.id || want.has(id)) continue;
            await thread.members.remove(id).catch((err) => this.logger.warn(`Couldn't take ${id} out of thread ${thread.id}: ${err}`));
        }
    }

    /** The chat's thread, if it still exists. A deleted one is forgotten, so the next message makes a new one. */
    private async thread(chat: ChatRow): Promise<AnyThreadChannel | null> {
        if (!chat.threadId) return null;
        try {
            const channel = await this.client.channels.fetch(chat.threadId);
            if (channel?.isThread()) return channel;
        } catch (err) {
            if (!isGone(err)) throw err;
        }
        await this.chats.setThread(chat.id, null);
        chat.threadId = null;
        return null;
    }

    /** Quiet threads archive after a week. Posting brings them back, unless the chat is over. */
    private async reopen(thread: AnyThreadChannel) {
        if (thread.locked) await thread.setLocked(false);
        if (thread.archived) await thread.setArchived(false);
    }

    private async channel(): Promise<TextChannel | null> {
        const id = this.settings.get().dmChannelId;
        if (!id) return null;
        const channel = await this.client.channels.fetch(id).catch(() => null);
        return channel?.type === ChannelType.GuildText ? channel : null;
    }

    /** The bot's webhook in the DM channel, made the first time. */
    private async webhook(): Promise<Webhook | null> {
        const channel = await this.channel();
        if (!channel) return null;
        if (this.hook?.channelId === channel.id) return this.hook.webhook;
        const hooks = await channel.fetchWebhooks();
        const webhook = hooks.find((h) => h.name === WEBHOOK_NAME && h.owner?.id === this.client.user?.id) ?? (await channel.createWebhook({ name: WEBHOOK_NAME, reason: 'Deadline chats' }));
        this.hook = { channelId: channel.id, webhook };
        return webhook;
    }

    /** Runs a chat's Discord work after what came before it. Failures are logged; a gone webhook is fetched again next time. */
    private queue(chatId: string, work: () => Promise<void>): Promise<void> {
        const previous = this.queues.get(chatId) ?? Promise.resolve();
        const next = previous
            .then(work)
            .catch((err) => {
                if (err instanceof DiscordAPIError && err.code === RESTJSONErrorCodes.UnknownWebhook) this.hook = null;
                this.logger.error(`Discord work for chat ${chatId} failed: ${err}`);
            });
        this.queues.set(chatId, next);
        void next.finally(() => {
            if (this.queues.get(chatId) === next) this.queues.delete(chatId);
        });
        return next;
    }
}

/** Crew chats and live gig chats get their thread straight away; the rest wait for a first message. */
export const opensThread = (chat: ChatRow) => !chat.archivedAt && ((chat.kind === 'crew' && !!chat.crewId) || (chat.kind === 'gig' && !!chat.gigId));

const isPicture = (a: Attachment) => !!a.contentType?.startsWith('image/') && !a.contentType.includes('svg');
