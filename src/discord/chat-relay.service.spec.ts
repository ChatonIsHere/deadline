import '../test-env';
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Collection, type Client } from 'discord.js';
import { CacheService } from '../cache/cache.service';
import type { ChatRow, ChatsService } from '../chats/chats.service';
import type { LibraryService } from '../library/library.service';
import type { LiveService } from '../live/live.service';
import type { SettingsService } from '../settings/settings.service';
import type { Me } from '../shared/schemas';
import type { StorageService } from '../storage/storage.service';
import { mentionToken } from '../shared/chat-text';
import { ChatRelayService, hookName, type Pending, pendingKey, threadName, fileEmbed } from './chat-relay.service';
import type { MembersService } from './members.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const people = [person('a'), person('b'), person('c'), person('admin', { isAdmin: true })];

const runner = (id: string, ownerId: string | null, handle = id) => ({ id, ownerId, handle, status: 'active' as const, imageId: null, slug: id, fixerSlug: null });
/** A group chat between these runners, with a thread. */
const chatWith = (...runners: ReturnType<typeof runner>[]) =>
    ({
        id: 'chat',
        kind: 'group',
        name: null,
        crewId: null,
        gigId: null,
        threadId: 'thread',
        archivedAt: null,
        crew: null,
        gig: null,
        staff: [],
        members: runners.map((r) => ({ chatId: 'chat', runnerId: r.id, joinedAt: new Date(), runner: r })),
    }) as unknown as ChatRow;

describe('ChatRelayService', () => {
    let relay: ChatRelayService;
    let cache: CacheService;
    let chat: ChatRow | null;
    let voice: string | null;
    let sent: { user: string; runner: string | null; body: string; kept?: string }[];
    let lastOptions: { stickers?: unknown[]; quiet?: boolean } = {};
    let threadPosts: string[];

    /** A message typed in the thread. */
    const typed = (authorId: string, content: string, extra: Record<string, unknown> = {}) => {
        const message = {
            author: { id: authorId, bot: false },
            webhookId: null,
            system: false,
            channelId: 'thread',
            content,
            attachments: new Collection(),
            deleted: false,
            channel: {
                isThread: () => true,
                send: async (m: { content: string }) => {
                    threadPosts.push(m.content);
                    return { delete: async () => {} };
                },
            },
            delete: async () => {
                message.deleted = true;
            },
            ...extra,
        };
        return message;
    };
    const receive = (message: ReturnType<typeof typed>) => relay.onMessage([message] as never);

    beforeEach(() => {
        chat = chatWith(runner('vex', 'a'), runner('kade', 'b'));
        voice = null;
        sent = [];
        threadPosts = [];
        cache = new CacheService();
        const chats = {
            attachRelay: () => {},
            byThread: async (id: string) => (chat?.threadId === id ? chat : null),
            voice: async () => voice,
            send: async (user: Me, _chatId: string, input: { asRunnerId: string | null; body: string; ooc?: boolean }, opts: { discordMessageId?: string; stickers?: unknown[]; quiet?: boolean } = {}) => {
                sent.push({ user: user.id, runner: input.asRunnerId, body: input.body, kept: opts.discordMessageId, ...(input.ooc && { ooc: true }) });
                lastOptions = opts;
                return { id: 'm1' };
            },
            activeRunners: async (userId: string) => (userId === '100000000000000003' ? [{ id: 'cass' }] : []),
            audience: () => [],
        } as unknown as ChatsService;
        const members = { me: async (id: string) => people.find((p) => p.id === id) ?? null } as unknown as MembersService;
        const settings = { get: () => ({ dmChannelId: null }), onSave: () => {} } as unknown as SettingsService;
        relay = new ChatRelayService({} as Client, chats, settings, members, {} as LibraryService, {} as StorageService, cache, { toUsers: () => {} } as unknown as LiveService);
    });

    it('swaps a typed message for one from the player’s character', async () => {
        const message = typed('a', 'meet at the Afterlife');
        await receive(message);
        assert.equal(message.deleted, true);
        assert.deepEqual(sent, [{ user: 'a', runner: 'vex', body: 'meet at the Afterlife', kept: undefined }]);
    });

    it('sends "((like this))" out of character, without the brackets', async () => {
        await receive(typed('a', '((brb, dinner))'));
        assert.deepEqual(sent, [{ user: 'a', runner: 'vex', body: 'brb, dinner', kept: undefined, ooc: true }]);
    });

    it('sends what an admin with no character there types as themselves, OOC', async () => {
        await receive(typed('admin', 'dice are down, five minutes'));
        assert.deepEqual(sent, [{ user: 'admin', runner: null, body: 'dice are down, five minutes', kept: undefined, ooc: true }]);
        chat!.archivedAt = new Date();
        await receive(typed('admin', 'still here'));
        assert.equal(sent.length, 1);
    });

    it('ignores the webhook’s own posts, bots and other threads', async () => {
        await receive(typed('a', 'echo', { webhookId: 'hook' }));
        await receive(typed('a', 'bot', { author: { id: 'a', bot: true } }));
        await receive(typed('a', 'elsewhere', { channelId: 'other' }));
        assert.deepEqual(sent, []);
    });

    it('turns away someone with no character in the chat', async () => {
        const message = typed('c', 'hello?');
        await receive(message);
        assert.equal(message.deleted, true);
        assert.deepEqual(sent, []);
        assert.match(threadPosts[0], /can't speak in this chat/);
    });

    it('asks which character when there are several, then uses the one remembered', async () => {
        chat = chatWith(runner('vex', 'a'), runner('nyx', 'a'), runner('kade', 'b'));
        await receive(typed('a', 'who am I?'));
        assert.deepEqual(sent, []);
        assert.match(threadPosts[0], /speak as which character/);

        voice = 'nyx';
        await receive(typed('a', "it's me"));
        assert.deepEqual(sent, [{ user: 'a', runner: 'nyx', body: "it's me", kept: undefined }]);
    });

    it('holds the message for the pick', async () => {
        chat = chatWith(runner('vex', 'a'), runner('nyx', 'a'), runner('kade', 'b'));
        // The prompt's buttons carry a token for the held message
        let token = '';
        const message = typed('a', 'held', {
            channel: {
                isThread: () => true,
                send: async (m: { components: { components: { custom_id: string }[] }[] }) => {
                    token = m.components[0].components[0].custom_id.split('/')[2];
                    return { delete: async () => {} };
                },
            },
        });
        await receive(message);
        const pending = await cache.get<Pending>(pendingKey(token));
        assert.deepEqual(pending, { chatId: 'chat', userId: 'a', body: 'held', imageIds: [], stickers: [] });
    });

    it('keeps a message with files other than pictures, recorded under the character', async () => {
        const attachments = new Collection([['1', { name: 'plan.pdf', contentType: 'application/pdf', size: 100, url: 'x' }]]);
        const message = typed('a', 'the plans', { attachments, id: 'original' });
        await receive(message);
        assert.equal(message.deleted, false);
        assert.deepEqual(sent, [{ user: 'a', runner: 'vex', body: 'the plans\n📎 plan.pdf', kept: 'original' }]);
    });

    it('catches up on what was typed in a thread while it was offline, oldest first, at the time it was typed', async () => {
        const at = (minutes: number) => new Date(Date.UTC(2026, 10, 27, 12, minutes));
        const missed = [typed('b', 'second'), typed('a', 'first'), typed('a', 'webhook copy', { webhookId: 'hook' })].map((m, i) =>
            Object.assign(m, { id: `m${i}`, createdAt: at([5, 1, 3][i]), createdTimestamp: at([5, 1, 3][i]).getTime() }),
        );
        let after = '';
        const thread = { id: 'thread', isThread: () => true, messages: { fetch: async (q: { after: string }) => ((after = q.after), new Collection(missed.map((m) => [m.id, m]))) } };
        const chats = (relay as unknown as { chats: Record<string, unknown> }).chats;
        const times: (Date | undefined)[] = [];
        Object.assign(chats, {
            threaded: async () => [chat],
            lastMirrored: async () => ({ discordMessageId: 'seen', createdAt: at(0) }),
            unmirrored: async () => [],
            send: async (user: Me, _c: string, input: { asRunnerId: string | null; body: string }, opts: { sentAt?: Date } = {}) => {
                sent.push({ user: user.id, runner: input.asRunnerId, body: input.body });
                times.push(opts.sentAt);
                return { id: 'x' };
            },
        });
        (relay as unknown as { client: unknown }).client = { channels: { fetch: async () => thread } };
        await relay.catchUp();
        assert.equal(after, 'seen');
        assert.deepEqual(sent.map((s) => s.body), ['first', 'second']);
        assert.deepEqual(times, [at(1), at(5)]);
    });

    it('turns pings of players into their characters', async () => {
        const [b, c, d] = ['100000000000000002', '100000000000000003', '100000000000000004'];
        chat = chatWith(runner('vex', 'a'), runner('nyx', b), runner('kade', b));
        voice = 'kade';
        // b speaks as kade here; c has no one in the chat but one active character; d has none
        await receive(typed('a', `hey <@${b}>, <@!${c}> and <@${d}>`));
        assert.equal(sent[0].body, `hey ${mentionToken('kade')}, ${mentionToken('cass')} and @someone`);
        // The player's own message pinged them already
        assert.equal(lastOptions.quiet, true);
    });

    it('takes a sticker on its own', async () => {
        const stickers = new Collection([['900000000000000001', { id: '900000000000000001', name: 'wave', format: 1 }]]);
        const message = typed('a', '', { stickers });
        await receive(message);
        assert.equal(message.deleted, true);
        assert.deepEqual(lastOptions.stickers, [{ id: '900000000000000001', name: 'wave', format: 1 }]);
    });

    it('names webhooks and threads within Discord’s rules', () => {
        assert.equal(hookName('Discord Dan'), 'D!scord Dan');
        assert.equal(hookName('x'.repeat(90)).length, 80);
        assert.equal(threadName(chatWith(runner('vex', 'a'), runner('kade', 'b'))), '👥 vex, kade');
        assert.equal(threadName({ ...chatWith(runner('vex', 'a'), runner('kade', 'b')), kind: 'direct' } as unknown as ChatRow), '💬 vex · kade');
        assert.equal(threadName({ ...chatWith(), name: 'The heist' } as unknown as ChatRow), '👥 The heist');
        assert.equal(threadName({ ...chatWith(), kind: 'crew', crew: { name: 'Moxes', imageId: null } } as unknown as ChatRow), '🛡️ Moxes');
        assert.equal(threadName({ ...chatWith(), kind: 'gig', gig: { name: 'Grab the data' } } as unknown as ChatRow), '📋 Grab the data');
    });
});

describe('messages waiting for Discord', () => {
    /** A relay whose queue is held until `go`, with the one message as the database has it. */
    const held = () => {
        const row = { id: 'm1', discordMessageId: null as string | null, deletedAt: null as Date | null, images: [], files: [], stickers: [], cards: [], body: 'hello', runner: null, ooc: false, sentBy: 'a' };
        const done: string[] = [];
        const chats = {
            attachRelay: () => {},
            find: async () => ({ threadId: 'thread' }),
            messageById: async () => ({ ...row }),
            setDiscordMessage: async (_id: string, discordId: string) => void (row.discordMessageId = discordId),
        } as unknown as ChatsService;
        const relay = new ChatRelayService({} as Client, chats, { get: () => ({ dmChannelId: null }), onSave: () => {} } as unknown as SettingsService, {} as MembersService, {} as LibraryService, {} as StorageService, new CacheService(), {} as LiveService);
        const inside = relay as unknown as Record<string, unknown> & { queue: (id: string, work: () => Promise<void>) => Promise<void> };
        const hook = {
            send: async () => (done.push('sent'), { id: 'd1' }),
            deleteMessage: async (id: string) => void done.push(`deleted ${id}`),
        };
        Object.assign(inside, { webhook: async () => hook, ensureThread: async () => ({ id: 'thread' }), reopen: async () => {}, toDiscord: async () => ({ content: 'hello', users: [], embeds: [] }), stickerFiles: async () => ({ names: [], files: [] }), members: { member: () => ({ name: 'Ana', avatar: null }) } });
        let go = () => {};
        void inside.queue('chat', () => new Promise<void>((r) => (go = r)));
        return { relay, row, done, go: () => go(), queued: { ...row } as never };
    };
    const chat = () => ({ id: 'chat', threadId: null }) as unknown as ChatRow;

    it('never posts one deleted while it waited', async () => {
        const { relay, row, done, go, queued } = held();
        const posting = relay.posted(chat(), queued);
        row.deletedAt = new Date();
        const removing = relay.removed(chat(), queued);
        await new Promise((r) => setImmediate(r));
        go();
        await Promise.all([posting, removing]);
        assert.deepEqual(done, []);
    });

    it("takes down one that was posted after it was asked to go, and doesn't post one twice", async () => {
        const { relay, done, go, queued } = held();
        const work = [relay.posted(chat(), queued), relay.posted(chat(), queued), relay.removed(chat(), queued)];
        await new Promise((r) => setImmediate(r));
        go();
        await Promise.all(work);
        assert.deepEqual(done, ['sent', 'deleted d1']);
    });
});

describe('fileEmbed', () => {
    const row = (patch: object) => ({ id: 'f1', messageId: 'm1', position: 0, type: 'credentials', name: 'lab', fields: { login: 'okafor', text: 'x'.repeat(5000), cipher: 'q'.repeat(2000) }, imageId: null, link: false, fileId: null, file: null, ...patch }) as Parameters<typeof fileEmbed>[0];

    it("shows a file's contents, shortened", () => {
        const embed = fileEmbed(row({}), null, 'c1');
        assert.equal(embed.title, '📎 lab.key');
        assert.deepEqual(embed.fields, [{ name: 'Login', value: 'okafor', inline: true }]);
        assert.ok(embed.description!.length < 1500);
    });

    it("gives away only a link's name and whose files it's in", () => {
        const file = { id: 's1', crew: { id: 'c', slug: 'moxes', name: 'Moxes' }, runner: null };
        const embed = fileEmbed(row({ link: true, fileId: 's1', file }), null, 'c1');
        assert.match(embed.url!, /\/crews\/moxes\/files\?open=s1$/);
        assert.equal(embed.footer!.text, "a link: opens for whoever can see Moxes's files");
        assert.ok(!JSON.stringify(embed).includes('okafor'));
        assert.equal(fileEmbed(row({ link: true }), null, 'c1').url, undefined);
    });
});
