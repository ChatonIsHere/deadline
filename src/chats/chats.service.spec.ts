import { emptyDb, prisma } from '../test-db';
import { BankService } from '../bank/bank.service';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { PrefsService } from '../auth/prefs.service';
import { CrewsService } from '../crews/crews.service';
import type { GigPostService } from '../discord/gig-post.service';
import type { MembersService } from '../discord/members.service';
import { NotifyService } from '../discord/notify.service';
import { DebriefService } from '../gigs/debrief.service';
import { GigsService } from '../gigs/gigs.service';
import type { LibraryService } from '../library/library.service';
import type { LiveService } from '../live/live.service';
import type { PushPayload, PushService } from '../push/push.service';
import { DowntimeService } from '../runners/downtime.service';
import type { SettingsService } from '../settings/settings.service';
import type { ChatEvent, GigInput, Me } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import { canSee, type ChatRelay, ChatsService, speakable } from './chats.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const [a, b, c] = [person('a'), person('b'), person('c')];
/** The bot's owner with player view on: an admin on the server, but not while they browse as a player */
const ownerAsPlayer = person('owner', { isOwner: true, playerView: true });
const people = [admin, a, b, c, ownerAsPlayer];

const members = {
    me: async (id: string) => people.find((p) => p.id === id) ?? null,
    member: (id: string) => ({ id, name: id, avatar: null }),
    isEdgerunner: () => true,
    isFixerRunner: (r: { role: string; ownerId: string | null }) => r.role === 'Fixer',
    admins: () => ['admin', 'owner'],
    dm: async () => [],
} as unknown as MembersService;
const settings = { get: () => ({ guildId: '1', reminderHours: 8, confirmHours: 48, maxSignups: 0 }) } as unknown as SettingsService;
const library = { exists: async () => true, pick: async () => null, refreshUsage: async () => {} } as unknown as LibraryService;
const posts = { sync: async (gig: { id: string }) => ({ threadId: `thread-${gig.id}`, overflowIds: [] }), sendPayouts: async () => {} } as unknown as GigPostService;
/** Background work (gig posts, relay, push) */
const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

/** Every live event: who got it and what */
let events: { to: string[]; event: string; payload: ChatEvent }[] = [];
let viewing: { userId: string; chatId: string } | null = null;
const live = {
    toUsers: (ids: Iterable<string>, event: string, payload: ChatEvent) => events.push({ to: [...ids].sort(), event, payload }),
    isViewing: (userId: string, chatId: string) => viewing?.userId === userId && viewing.chatId === chatId,
    changed: () => {},
} as unknown as LiveService;
let pushed: { to: string[]; payload: PushPayload }[] = [];
const push = { notify: async (to: string[], payload: PushPayload) => void pushed.push({ to: [...to].sort(), payload }) } as unknown as PushService;
let relayed: string[] = [];
const relay: ChatRelay = {
    changed: async (chat) => void relayed.push(`changed:${chat.id}`),
    posted: async (_chat, m) => void relayed.push(`posted:${m.id}`),
    edited: async (_chat, m) => void relayed.push(`edited:${m.id}`),
    removed: async (_chat, m) => void relayed.push(`removed:${m.id}`),
    discarded: async (chat) => void relayed.push(`discarded:${chat.id}`),
};

const gigInput = (patch: Partial<GigInput> = {}): GigInput => ({
    name: 'Grab the data',
    fixerName: 'Rogue',
    fixerRunnerId: null,
    location: 'Watson',
    type: null,
    pay: 2000,
    splitPay: false,
    brief: 'Get in, get out.',
    primaryObjective: ['Grab the case.'],
    imageId: null,
    objectives: [],
    slots: [{ crewId: null, count: 3 }],
    ...patch,
});

describe('ChatsService', () => {
    let chats: ChatsService;
    let gigs: GigsService;
    let crews: CrewsService;
    let debrief: DebriefService;
    /** Runner IDs by handle. Players a, b and c have a runner each, named after them. "npc" is an NPC fixer. */
    let ids: Record<string, string>;

    const addRunner = async (ownerId: string | null, handle: string, role = 'Solo') =>
        (ids[handle] = (await prisma.runner.create({ data: { ownerId, handle, role, slug: toSlug(handle) } })).id);
    const say = (user: Me, chatId: string, as: string, body = 'hey choom') => chats.send(user, chatId, { asRunnerId: ids[as], body, imageIds: [], stickerIds: [] });

    beforeEach(async () => {
        await settle();
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        chats = new ChatsService(prisma, live, members, settings, library, push);
        chats.attachRelay(relay);
        gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify, chats);
        crews = new CrewsService(prisma, members, gigs, notify, library, chats);
        debrief = new DebriefService(prisma, gigs, posts, notify, new DowntimeService(prisma, notify, { get: () => '' } as never, {} as never, new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify)), { get: () => '' } as never);
        ids = {};
        for (const p of ['a', 'b', 'c']) await addRunner(p, p);
        await addRunner(null, 'npc', 'Fixer');
        events = [];
        pushed = [];
        relayed = [];
        viewing = null;
    });

    after(async () => {
        await settle();
        await prisma.$disconnect();
    });

    describe('direct chats', () => {
        it('opens the same chat for the same two characters, from either side', async () => {
            const first = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            const again = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            const back = await chats.create(b, { asRunnerId: ids.b, recipientIds: [ids.a], name: null });
            assert.equal(first.kind, 'direct');
            assert.equal(again.id, first.id);
            assert.equal(back.id, first.id);
            assert.equal(first.title, 'b');
            assert.equal(back.title, 'a');
            assert.equal(first.directWith, ids.b);
        });

        it('is a different chat as a different character of yours', async () => {
            await addRunner('a', 'a2');
            const one = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            const two = await chats.create(a, { asRunnerId: ids.a2, recipientIds: [ids.b], name: null });
            assert.notEqual(one.id, two.id);
        });

        it("won't start as someone else's character", async () => {
            await assert.rejects(chats.create(a, { asRunnerId: ids.b, recipientIds: [ids.c], name: null }), /your own characters/);
        });

        it('lets your characters message each other, and you speak as either', async () => {
            await addRunner('a', 'a2');
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.a2], name: null });
            assert.equal(chat.kind, 'direct');
            assert.deepEqual([...chat.speakable].sort(), [ids.a, ids.a2].sort());
            assert.ok((await chats.characters(a, 'to')).some((r) => r.id === ids.a2));
            // The same pair, either way round, is the same chat
            assert.equal((await chats.create(a, { asRunnerId: ids.a2, recipientIds: [ids.a], name: null })).id, chat.id);
        });

        it('needs active characters on both sides', async () => {
            await prisma.runner.update({ where: { id: ids.b }, data: { status: 'dead' } });
            await assert.rejects(chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null }), /dead/);
        });
    });

    describe('group chats', () => {
        it('makes a new group every time, even with the same people', async () => {
            const one = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b, ids.c], name: 'Heist' });
            const two = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b, ids.c], name: null });
            assert.notEqual(one.id, two.id);
            assert.equal(one.kind, 'group');
            assert.equal(one.title, 'Heist');
            assert.equal(two.title, 'b, c');
        });

        it('can be renamed, added to and left', async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            const group = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b, ids.npc], name: null });
            await assert.rejects(chats.rename(a, chat.id, 'nope'), /Only group chats/);
            assert.equal((await chats.rename(b, group.id, 'Crew')).title, 'Crew');
            const added = await chats.addMember(b, group.id, ids.c);
            assert.deepEqual(added.members.map((m) => m.handle).sort(), ['a', 'b', 'c', 'npc']);
            await assert.rejects(chats.leave(c, group.id, ids.a), /Forbidden/);
            await chats.leave(c, group.id, ids.c);
            await assert.rejects(chats.get(c, group.id), /No such chat/);
        });
    });

    describe('who sees and speaks', () => {
        it('keeps chats to the people in them', async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            await assert.rejects(chats.get(c, chat.id), /No such chat/);
            await assert.rejects(chats.messages(c, chat.id), /No such chat/);
            await assert.rejects(say(c, chat.id, 'c'), /No such chat/);
            await assert.rejects(say(a, chat.id, 'b'), /can't speak as that/);
            assert.deepEqual((await chats.list(c)).length, 0);
            // Players' own chats aren't in admins' Messages, only in All chats, to read
            assert.equal((await chats.list(admin)).length, 0);
            await say(a, chat.id, 'a', 'just us');
            const [all] = await chats.everything(admin);
            assert.equal(all.id, chat.id);
            assert.equal(all.overseen, true);
            assert.equal(all.unread, 0);
            assert.deepEqual(all.speakable, []);
            assert.equal((await chats.messages(admin, chat.id)).messages[0].body, 'just us');
            await assert.rejects(chats.setNotify(admin, chat.id, true), /No such chat/);
            await assert.rejects(chats.everything(a), /Forbidden/);
            await assert.rejects(chats.get(ownerAsPlayer, chat.id), /No such chat/);
        });

        it('lets admins talk in any open chat as themselves, OOC, and leave again', async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            const ooc = (user: Me, extra: object = {}) => chats.send(user, chat.id, { asRunnerId: null, body: 'keep it clean', imageIds: [], stickerIds: [], ooc: true, ...extra });
            // Only admins, only out of character, and nothing a character would have to send
            await assert.rejects(ooc(a), /can't speak as that character/);
            await assert.rejects(ooc(c), /No such chat/);
            await assert.rejects(ooc(ownerAsPlayer), /No such chat/);
            await assert.rejects(ooc(admin, { ooc: false }), /can't speak as that character/);
            await assert.rejects(ooc(admin, { asRunnerId: ids.a }), /can't speak as that character/);
            await assert.rejects(ooc(admin, { files: [{ file: { type: 'memo', name: 'x', fields: {}, imageId: null } }] }), /Files come from a character/);

            events = [];
            const sent = await ooc(admin);
            assert.deepEqual([sent.system, sent.ooc, sent.player, sent.sentBy], [false, true, { name: 'admin', avatar: null }, 'admin']);
            assert.deepEqual(events[0].to.sort(), ['a', 'admin', 'b']);
            assert.equal((await chats.get(a, chat.id)).last?.handle, 'admin (OOC)');
            // On their list now, so they hear the answer
            await say(b, chat.id, 'b', 'sorry');
            const [listed] = await chats.list(admin);
            assert.deepEqual([listed.id, listed.overseen, listed.visiting, listed.unread, listed.speakable], [chat.id, false, true, 1, []]);
            // Not as the owner in player view, nor for other players
            const mine = await chats.get(a, chat.id);
            assert.equal(mine.visiting, false);

            await chats.setClosed(admin, chat.id, true);
            assert.deepEqual(await chats.list(admin), []);
            assert.equal((await chats.get(admin, chat.id)).overseen, true);
            await settle();
            events = [];
            await say(a, chat.id, 'a', 'anyway');
            assert.deepEqual(events[0].to.sort(), ['a', 'b']);
            // What they said is still theirs to put right
            assert.equal((await chats.edit(admin, chat.id, sent.id, 'keep it cleaner')).body, 'keep it cleaner');
            assert.equal(await prisma.storedFile.count(), 0);
        });

        it("doesn't let admins into a chat that's read-only, or DEADLINE's", async () => {
            await chats.system('a', 'rent is due');
            const notices = (await prisma.chat.findUniqueOrThrow({ where: { userId: 'a' } })).id;
            await assert.rejects(chats.send(admin, notices, { asRunnerId: null, body: 'hi', imageIds: [], stickerIds: [], ooc: true }), /read-only/);
        });

        it('lets admins speak as NPC fixers, and sees those chats as the GMs', async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.npc], name: null });
            const asAdmin = await chats.get(admin, chat.id);
            assert.deepEqual(asAdmin.speakable, [ids.npc]);
            assert.equal(asAdmin.title, 'a');
            await say(admin, chat.id, 'npc', 'what do you need?');
            const row = await chats.find(chat.id);
            assert.deepEqual(row!.staff.map((s) => s.userId), ['admin']);
            await assert.rejects(say(b, chat.id, 'npc'), /No such chat/);
        });

        it("leaves the owner in player view out of the GMs' chats", async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.npc], name: null });
            events = [];
            await say(a, chat.id, 'a');
            assert.deepEqual(events.map((e) => e.to), [['a', 'admin']]);
            await assert.rejects(chats.get(ownerAsPlayer, chat.id), /No such chat/);
        });

        it('makes chats with a retired character read-only', async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            await prisma.runner.update({ where: { id: ids.b }, data: { status: 'retired' } });
            const seen = await chats.get(b, chat.id);
            assert.equal(seen.readOnly, true);
            assert.deepEqual(seen.speakable, []);
            await assert.rejects(say(a, chat.id, 'a'), /read-only/);
        });
    });

    describe('messages', () => {
        it('sends to everyone in the chat, counts unread and marks read', async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            events = [];
            const sent = await say(a, chat.id, 'a');
            assert.deepEqual(events.map((e) => [e.to, e.payload.message?.id]), [[['a', 'b'], sent.id]]);
            await settle();
            assert.ok(relayed.includes(`posted:${sent.id}`));
            assert.equal((await chats.get(b, chat.id)).unread, 1);
            assert.equal((await chats.get(a, chat.id)).unread, 0);
            assert.equal((await chats.get(b, chat.id)).last?.body, 'hey choom');
            await chats.read(b, chat.id);
            assert.equal((await chats.get(b, chat.id)).unread, 0);
        });

        it('pages back through history', async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            for (let i = 0; i < 55; i++) await say(a, chat.id, 'a', `line ${i}`);
            const latest = await chats.messages(a, chat.id);
            assert.equal(latest.messages.length, 50);
            assert.equal(latest.messages.at(-1)?.body, 'line 54');
            const older = await chats.messages(a, chat.id, latest.before!);
            assert.deepEqual(older.messages.map((m) => m.body), ['line 0', 'line 1', 'line 2', 'line 3', 'line 4']);
            assert.equal(older.before, null);
        });

        it('lets only the writer edit, and the writer or an admin delete', async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.npc], name: null });
            const sent = await say(a, chat.id, 'a');
            await assert.rejects(chats.edit(admin, chat.id, sent.id, 'changed'), /Only your own/);
            assert.equal((await chats.edit(a, chat.id, sent.id, 'changed')).body, 'changed');
            const deleted = await chats.remove(admin, chat.id, sent.id);
            assert.equal(deleted.deleted, true);
            assert.equal(deleted.body, '');
            await assert.rejects(chats.edit(a, chat.id, sent.id, 'again'), /deleted/);
        });

        it('pushes to those who turned it on, but not the sender or someone looking at it', async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b, ids.c], name: null });
            for (const p of [a, b, c]) await chats.setNotify(p, chat.id, true);
            viewing = { userId: 'c', chatId: chat.id };
            await say(a, chat.id, 'a');
            await settle();
            assert.deepEqual(pushed.map((p) => p.to), [['b']]);
            assert.equal(pushed[0].payload.url, `/messages/${chat.id}`);
            assert.deepEqual((await chats.notifying(b)).map((n) => n.id), [chat.id]);
        });

        it('sends OOC messages as the player, marked in the list and the push, never with money', async () => {
            // Player a playing Sho: out of character it's a talking
            await addRunner('a', 'Sho');
            const chat = await chats.create(a, { asRunnerId: ids.Sho, recipientIds: [ids.b], name: null });
            await chats.setNotify(b, chat.id, true);
            const sent = await chats.send(a, chat.id, { asRunnerId: ids.Sho, body: 'brb', imageIds: [], stickerIds: [], ooc: true });
            assert.deepEqual([sent.ooc, sent.player], [true, { name: 'a', avatar: null }]);
            await settle();
            assert.equal(pushed[0].payload.body, 'a (OOC): brb');
            assert.equal((await chats.get(b, chat.id)).last?.handle, 'a (OOC)');
            assert.deepEqual((await chats.messages(b, chat.id)).messages.map((m) => [m.ooc, m.player?.name ?? null, m.runner.handle]), [[true, 'a', 'Sho']]);
            assert.equal((await say(a, chat.id, 'Sho')).player, null);
            await assert.rejects(chats.send(a, chat.id, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], ooc: true, transfer: { amount: 5, note: 'x', fromAccountId: null } }), /OOC/);
        });

        it("sends a crew's files only for someone its permissions show them to", async () => {
            const chat = await chats.create(b, { asRunnerId: ids.b, recipientIds: [ids.c], name: null });
            const crew = await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'a', ranks: ['Founder', 'Member'], members: { create: [{ runnerId: ids.a, rank: 'Founder' }, { runnerId: ids.b, rank: 'Member' }] } } });
            const plan = await prisma.storedFile.create({ data: { crewId: crew.id, nodeId: 'shard', byUserId: 'a', byName: 'a', type: 'memo', name: 'plan' } });
            const send = (link: boolean) => chats.send(b, chat.id, { asRunnerId: ids.b, body: '', imageIds: [], stickerIds: [], files: [{ id: plan.id, link }] });
            assert.equal((await send(false)).files.length, 1);
            await prisma.storedFile.update({ where: { id: plan.id }, data: { access: [{ to: 'role:Medtech', can: ['see'] }] } });
            for (const link of [false, true]) await assert.rejects(send(link), /isn't there any more/);
        });

        it('sends files: a copy into their Inbox, or a link to where it is', async () => {
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b, ids.c], name: 'Job' });
            const owner = { byUserId: 'a', byName: 'a', runnerId: ids.a, nodeId: 'agent' };
            const plan = await prisma.storedFile.create({ data: { ...owner, type: 'memo', name: 'plan', fields: { text: 'roof, then down' } } });
            const key = await prisma.storedFile.create({ data: { ...owner, type: 'credentials', name: 'lab', fields: { login: 'okafor' } } });
            const folder = await prisma.storedFile.create({ data: { ...owner, type: 'folder', name: 'stuff' } });
            const send = (user: Me, as: string, files: { id: string; link: boolean }[]) => chats.send(user, chat.id, { asRunnerId: ids[as], body: '', imageIds: [], stickerIds: [], files });
            const sent = await send(a, 'a', [{ id: plan.id, link: false }, { id: key.id, link: true }]);
            assert.deepEqual(sent.files.map((f) => [f.name, f.link?.to?.kind ?? null, f.link?.to?.fileId ?? null]), [['plan', null, null], ['lab', 'runners', key.id]]);
            assert.equal((await chats.get(b, chat.id)).last?.body, '📎 plan.memo, lab.key');
            // Only the attached one is copied, to everyone but who sent it
            const inboxes = await prisma.storedFile.findMany({ where: { nodeId: 'inbox' } });
            assert.deepEqual(inboxes.map((f) => [f.runnerId, f.name, f.fromName]).sort(), [[ids.b, 'plan', 'a'], [ids.c, 'plan', 'a']].sort());

            assert.deepEqual((await chats.fileSent(b, sent.files[0].id)).file.fields, { text: 'roof, then down' });
            await assert.rejects(chats.fileSent(person('stranger'), sent.files[0].id), /No such chat/);
            // A link says nothing of what's in it
            await assert.rejects(chats.fileSent(b, sent.files[1].id), /gone/);
            // Someone else's file, or a folder, can't be sent
            await assert.rejects(send(b, 'b', [{ id: plan.id, link: false }]), /isn't there any more/);
            await assert.rejects(send(a, 'a', [{ id: folder.id, link: true }]), /isn't there any more/);

            await prisma.storedFile.delete({ where: { id: key.id } });
            assert.deepEqual((await chats.messages(b, chat.id)).messages[0].files[1].link, { to: null });
            const deleted = await chats.remove(a, chat.id, sent.id);
            assert.deepEqual(deleted.files, []);
            assert.equal(await prisma.chatMessageFile.count(), 0);
            assert.equal(await prisma.storedFile.count({ where: { nodeId: 'inbox' } }), 2);
        });

        it('sends a new file written for the message: kept by its writer, unless an NPC wrote it', async () => {
            const gm = person('gm', { isAdmin: true });
            const chat = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b, ids.npc], name: 'Job' });
            const write = (user: Me, as: string, name: string, fields: Record<string, string>) =>
                chats.send(user, chat.id, { asRunnerId: ids[as], body: '', imageIds: [], stickerIds: [], files: [{ file: { type: 'memo', name, fields, imageId: null } }] });
            const kept = async () => (await prisma.storedFile.findMany()).map((f) => [f.runnerId, f.nodeId, f.name, f.fromName]).sort();

            const brief = await write(gm, 'npc', 'brief', { text: 'the docks, at two', nonsense: 'x' });
            assert.deepEqual((await chats.fileSent(b, brief.files[0].id)).file.fields, { text: 'the docks, at two' });
            assert.deepEqual(await kept(), [[ids.a, 'inbox', 'brief', 'npc'], [ids.b, 'inbox', 'brief', 'npc']].sort());

            // A player's stays on their primary storage, and the NPC gets a copy like anyone
            await prisma.storedFile.deleteMany();
            await write(a, 'a', 'notes', { text: 'ok' });
            assert.deepEqual(await kept(), [[ids.a, 'agent', 'notes', null], [ids.b, 'inbox', 'notes', 'a'], [ids.npc, 'inbox', 'notes', 'a']].sort());
            await assert.rejects(write(a, 'a', 'long', { text: 'x'.repeat(10_001) }), /characters at most/);
        });

        it("says which of a player's characters a direct chat is with, when they've more than one", async () => {
            await addRunner('b', 'b2');
            const toB = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            const toB2 = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b2], name: null });
            assert.deepEqual([(await chats.get(b, toB.id)).as, (await chats.get(b, toB2.id)).as], [['b'], ['b2']]);
            // a has only the one: nothing to tell apart
            assert.deepEqual((await chats.get(a, toB.id)).as, []);
            await chats.setNotify(b, toB2.id, true);
            await say(a, toB2.id, 'a');
            await settle();
            assert.equal(pushed[0].payload.title, 'a → b2');
        });
    });

    describe('addresses', () => {
        it('gives each chat a readable address from your side, and finds it again', async () => {
            const direct = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            assert.equal(direct.path, '/messages/a/b');
            assert.equal((await chats.get(b, direct.id)).path, '/messages/b/a');
            assert.equal((await chats.at(b, 'a/b')).id, direct.id);
            const group = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b, ids.c], name: 'Night Shift' });
            assert.equal(group.path, `/messages/group/${group.id.slice(0, 8)}-night-shift`);
            assert.equal((await chats.at(c, `group/${group.id.slice(0, 8)}-old-name`)).id, group.id);
            const crew = await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.a });
            const crewChat = await chats.at(a, 'crew/moxes');
            assert.equal(crewChat.crewId, crew.id);
            assert.equal(crewChat.path, '/messages/crew/moxes');
            assert.equal((await chats.at(a, direct.id)).id, direct.id);
            // Not yours to read, or not there: the same answer
            await assert.rejects(chats.at(c, 'a/b'), /No such chat/);
            await assert.rejects(chats.at(a, 'crew/nobody'), /No such chat/);
            await assert.rejects(chats.at(a, 'a/b/c'), /No such chat/);
        });
    });

    describe('crew chats', () => {
        it('follows the roster and keeps its archive when the crew goes', async () => {
            const crew = await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.a });
            const chat = await prisma.chat.findUniqueOrThrow({ where: { crewId: crew.id }, include: { members: true } });
            assert.equal(chat.kind, 'crew');
            assert.deepEqual(chat.members.map((m) => m.runnerId), [ids.a]);
            await crews.addMember(admin, crew.id, ids.b);
            const summary = await chats.get(b, chat.id);
            assert.equal(summary.title, 'Moxes');
            assert.deepEqual(summary.speakable, [ids.b]);
            await assert.rejects(chats.addMember(a, chat.id, ids.c), /Only group chats/);
            await assert.rejects(chats.leave(b, chat.id, ids.b), /Nobody can leave/);

            await crews.removeMember(admin, crew.id, ids.b);
            await assert.rejects(chats.get(b, chat.id), /No such chat/);

            await crews.addMember(admin, crew.id, ids.b);
            await say(a, chat.id, 'a');
            await crews.delete(admin, crew.id);
            const archived = await chats.get(a, chat.id);
            assert.equal(archived.archived, true);
            assert.equal(archived.readOnly, true);
            assert.equal(archived.title, 'Moxes');
        });

        it("shows money in or out of a crew's account as a money card, with no words needed", async () => {
            const crew = await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.a });
            await crews.addMember(admin, crew.id, ids.b);
            const chat = await prisma.chat.findUniqueOrThrow({ where: { crewId: crew.id } });
            const money = { amount: 10, from: null, to: 'Crew fund', note: 'Charity', balance: { account: 'Crew fund', amount: 10 } };
            const sent = await chats.send(a, chat.id, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], money });
            assert.deepEqual(sent.money, money);
            assert.equal(sent.body, '');
            assert.deepEqual((await chats.messages(a, chat.id)).messages.at(-1)?.money, money);
            assert.equal((await chats.get(a, chat.id)).last?.body, '💸 10eb to Crew fund: Charity');
        });
    });

    describe('gig chats', () => {
        it('opens when the gig starts, so runners who back out before then never see it', async () => {
            const gig = await gigs.create(admin, gigInput({ fixerRunnerId: ids.npc }));
            await gigs.join('a', gig.id, ids.a);
            await gigs.join('c', gig.id, ids.c);
            await settle();
            assert.equal(await prisma.chat.count({ where: { gigId: gig.id } }), 0);
            await gigs.leave('c', gig.id);
            await gigs.start(admin, gig.id);
            await settle();
            const chat = await prisma.chat.findUniqueOrThrow({ where: { gigId: gig.id }, include: { members: { include: { runner: true } } } });
            assert.deepEqual(chat.members.map((m) => m.runner.handle).sort(), ['a', 'npc']);
            await assert.rejects(gigs.start(admin, gig.id), /already started/);
            // Starting skips the asking: everyone in a slot is coming
            assert.deepEqual((await gigs.view(gig.id, admin)).slots.filter((s) => s.runner).map((s) => s.state), ['confirmed']);
        });

        it('takes away a chat made before the gig started, if nothing was said in it', async () => {
            const gig = await gigs.create(admin, gigInput());
            await gigs.join('a', gig.id, ids.a);
            await settle();
            const early = await prisma.chat.create({ data: { kind: 'gig', gigId: gig.id, name: 'early', members: { create: [{ runnerId: ids.a }] } } });
            await chats.syncGig(gig.id);
            await settle();
            assert.equal(await prisma.chat.count({ where: { id: early.id } }), 0);
            assert.ok(relayed.includes(`discarded:${early.id}`));
        });

        it('has the runners on the gig and its fixer, and archives when the gig is done', async () => {
            const gig = await gigs.create(admin, gigInput({ fixerRunnerId: ids.npc }));
            await settle();
            await gigs.join('a', gig.id, ids.a);
            await gigs.join('b', gig.id, ids.b);
            await gigs.start(admin, gig.id);
            await settle();
            const chat = await prisma.chat.findUniqueOrThrow({ where: { gigId: gig.id } });
            const seen = await chats.get(a, chat.id);
            assert.equal(seen.kind, 'gig');
            assert.deepEqual(seen.members.map((m) => m.handle).sort(), ['a', 'b', 'npc']);
            // The GMs speak for the fixer
            assert.deepEqual((await chats.get(admin, chat.id)).speakable, [ids.npc]);
            assert.equal(canSee(c, (await chats.find(chat.id))!), false);

            await gigs.leave('b', gig.id);
            await settle();
            await assert.rejects(chats.get(b, chat.id), /No such chat/);

            await debrief.complete(admin, gig.id, { summary: null, eb: null, ip: null, text: null, runners: [], crews: [] });
            await settle();
            const done = await chats.get(a, chat.id);
            assert.equal(done.archived, true);
            assert.equal(done.readOnly, true);
            await assert.rejects(say(a, chat.id, 'a'), /read-only/);
            // Archived chats only show when asked for
            assert.deepEqual((await chats.list(a)).map((x) => x.id), []);
            assert.deepEqual((await chats.list(a, { archived: true })).map((x) => x.id), [chat.id]);
        });

        it("lets admins speak for a player's fixer in the gig's chat only", async () => {
            await addRunner('c', 'Mr Hands', 'Fixer');
            const gig = await gigs.create(admin, gigInput({ fixerRunnerId: ids['Mr Hands'] }));
            await gigs.join('a', gig.id, ids.a);
            await gigs.start(admin, gig.id);
            await settle();
            const chat = (await chats.find((await prisma.chat.findUniqueOrThrow({ where: { gigId: gig.id } })).id))!;
            assert.deepEqual(speakable(admin, chat).map((r) => r.handle), ['Mr Hands']);
            assert.deepEqual(speakable(c, chat).map((r) => r.handle), ['Mr Hands']);

            const direct = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids['Mr Hands']], name: null });
            // Readable from All chats, but not theirs to speak in
            const seen = await chats.get(admin, direct.id);
            assert.equal(seen.overseen, true);
            assert.deepEqual(seen.speakable, []);
            await assert.rejects(say(admin, direct.id, 'Mr Hands'), /can't speak as that character/);
        });
    });
});
