import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { PrefsService } from '../auth/prefs.service';
import { type ChatRelay, ChatsService } from '../chats/chats.service';
import { CrewsService } from '../crews/crews.service';
import { HqService } from '../crews/hq.service';
import type { GigPostService } from '../discord/gig-post.service';
import type { MembersService } from '../discord/members.service';
import { NotifyService } from '../discord/notify.service';
import { DebriefService } from '../gigs/debrief.service';
import { GigsService } from '../gigs/gigs.service';
import type { LibraryService } from '../library/library.service';
import type { LiveService } from '../live/live.service';
import { DowntimeService } from '../runners/downtime.service';
import type { SettingsService } from '../settings/settings.service';
import type { BankHistoryQuery, GigInput, Me } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import { BankService } from './bank.service';
import { MoneyService } from './money.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const [a, b, c] = [person('a'), person('b'), person('c')];
const people = [admin, a, b, c];

const members = {
    me: async (id: string) => people.find((p) => p.id === id) ?? null,
    member: (id: string) => ({ id, name: id, avatar: null }),
    isEdgerunner: () => true,
    isFixerRunner: (r: { role: string }) => r.role === 'Fixer',
    admins: () => ['admin'],
    dm: async () => [],
} as unknown as MembersService;
const settings = { get: () => ({ guildId: '1', reminderHours: 8, confirmHours: 48, maxSignups: 0 }) } as unknown as SettingsService;
const library = { exists: async () => true, pick: async () => null, refreshUsage: async () => {} } as unknown as LibraryService;
const posts = { sync: async (gig: { id: string }) => ({ threadId: `thread-${gig.id}`, overflowIds: [] }), sendPayouts: async () => {} } as unknown as GigPostService;
const live = { toUsers: () => {}, isViewing: () => false, changed: () => {} } as unknown as LiveService;
const relay: ChatRelay = { changed: async () => {}, posted: async () => {}, edited: async () => {}, removed: async () => {}, discarded: async () => {} };
const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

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

describe('BankService', () => {
    let bank: BankService;
    let chats: ChatsService;
    let gigs: GigsService;
    let crews: CrewsService;
    let hq: HqService;
    let debrief: DebriefService;
    let money: MoneyService;
    let dms: { kind: string; users: string[] }[];
    /** Runner IDs by handle. Players a, b and c have a runner each, named after them. "npc" is an NPC fixer. */
    let ids: Record<string, string>;

    const addRunner = async (ownerId: string | null, handle: string, role = 'Solo') =>
        (ids[handle] = (await prisma.runner.create({ data: { ownerId, handle, role, slug: toSlug(handle) } })).id);
    const open = async (user: Me, runner: string, name = 'Main', opening = 1000) => {
        const view = await bank.open(user, { runnerId: ids[runner], name, opening });
        return view.accounts.find((x) => x.name === name)!.id;
    };
    const balanceOf = (accountId: string) => bank.balance(accountId);
    const accounts = async (user: Me, runner: string) => (await bank.forRunner(user, ids[runner])).accounts;
    const history = async (user: Me, runner: string, q: Partial<BankHistoryQuery> = {}) => bank.history(user, ids[runner], { page: 1, size: 15, ...q });

    beforeEach(async () => {
        await settle();
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        dms = [];
        (notify as unknown as { send: (kind: string, users: string[]) => Promise<string[]> }).send = async (kind, users) => {
            dms.push({ kind, users });
            return users;
        };
        bank = new BankService(prisma, live, notify);
        chats = new ChatsService(prisma, live, members, settings, library, undefined, bank);
        chats.attachRelay(relay);
        gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify, chats);
        crews = new CrewsService(prisma, members, gigs, notify, library, chats);
        const downtime = new DowntimeService(prisma, notify, { get: () => '' } as never, {} as never, bank);
        hq = new HqService(prisma, crews, downtime, library, notify, bank);
        debrief = new DebriefService(prisma, gigs, posts, notify, downtime, { get: () => '' } as never, bank);
        money = new MoneyService(bank, hq, chats);
        ids = {};
        for (const p of ['a', 'b', 'c']) await addRunner(p, p);
        await addRunner(null, 'npc', 'Fixer');
    });

    after(async () => {
        await settle();
        await prisma.$disconnect();
    });

    describe('accounts', () => {
        it('opens with a balance, and the first is primary until another is picked', async () => {
            const main = await open(a, 'a');
            const stash = await open(a, 'a', 'Stash', 0);
            let mine = await accounts(a, 'a');
            assert.deepEqual(
                mine.map((x) => [x.name, x.balance, x.primary]),
                [
                    ['Main', 1000, true],
                    ['Stash', 0, false],
                ],
            );
            await bank.setPrimary(a, stash, ids.a);
            mine = await accounts(a, 'a');
            assert.deepEqual(mine.filter((x) => x.primary).map((x) => x.id), [stash]);
            // Only one primary per runner, whatever the code tries
            await assert.rejects(prisma.bankHolder.update({ where: { accountId_runnerId: { accountId: main, runnerId: ids.a } }, data: { primary: true } }));
        });

        it("is the runner's player's and admins' to see and use", async () => {
            const main = await open(a, 'a');
            await assert.rejects(bank.open(b, { runnerId: ids.a, name: 'Mine now', opening: 5 }), /Forbidden/);
            await assert.rejects(bank.forRunner(b, ids.a), /No such runner/);
            await assert.rejects(bank.spend(b, main, { asRunnerId: ids.a, amount: 1, note: 'Nope' }), /No such account/);
            await assert.rejects(bank.open(admin, { runnerId: ids.npc, name: 'Slush', opening: 5 }), /NPC fixers don't bank/);
            assert.equal((await bank.forRunner(admin, ids.a)).accounts.length, 1);
        });

        it('spends only what is there, even when two spends race', async () => {
            const main = await open(a, 'a', 'Main', 100);
            await assert.rejects(bank.spend(a, main, { asRunnerId: ids.a, amount: 101, note: 'Cyberdeck' }), /Main has 100eb/);
            const tries = await Promise.allSettled([60, 60].map((amount) => bank.spend(a, main, { asRunnerId: ids.a, amount, note: 'Ammo' })));
            assert.deepEqual(tries.map((t) => t.status).sort(), ['fulfilled', 'rejected']);
            assert.equal(await balanceOf(main), 40);
            const [view] = await accounts(a, 'a');
            assert.deepEqual(view.spentOn, ['Ammo']);
            assert.deepEqual(
                (await history(a, 'a')).entries.map((e) => [e.kind, e.amount]),
                [
                    ['spend', -60],
                    ['opening', 100],
                ],
            );
        });

        it('shares by invite, which the other player accepts, and then they have the same say', async () => {
            const main = await open(a, 'a');
            await bank.invite(a, main, ids.a, ids.b);
            assert.deepEqual(dms, [{ kind: 'bank', users: ['b'] }]);
            await assert.rejects(bank.spend(b, main, { asRunnerId: ids.b, amount: 1, note: 'Early' }), /No such account/);
            await assert.rejects(bank.answer(c, main, ids.b, true), /Forbidden/);
            const view = await bank.answer(b, main, ids.b, true);
            // Their first account, so it's their primary
            assert.deepEqual(view.accounts.map((x) => [x.name, x.primary, x.holders.map((h) => h.handle)]), [['Main', true, ['a', 'b']]]);
            await bank.spend(b, main, { asRunnerId: ids.b, amount: 300, note: 'Medkit' });
            await bank.invite(b, main, ids.b, ids.c);
            await bank.answer(c, main, ids.c, false);
            assert.equal((await bank.forRunner(c, ids.c)).invites.length, 0);
            assert.equal(await balanceOf(main), 700);
        });

        it('always keeps a holder, closes only when empty, and never takes a runner\'s last account', async () => {
            const main = await open(a, 'a', 'Main', 50);
            await assert.rejects(bank.leave(a, main, ids.a), /only one holding Main. Close it instead/);
            const spare = await open(a, 'a', 'Spare', 0);
            await assert.rejects(bank.close(a, main, ids.a), /Only an empty account/);
            await bank.spend(a, main, { asRunnerId: ids.a, amount: 50, note: 'Rent' });
            await bank.close(a, main, ids.a);
            const mine = await accounts(a, 'a');
            // The spare takes over as primary; the closed one keeps its history
            assert.deepEqual(
                mine.map((x) => [x.name, x.primary, x.closed]),
                [
                    ['Spare', true, false],
                    ['Main', false, true],
                ],
            );
            await assert.rejects(bank.spend(a, main, { asRunnerId: ids.a, amount: 1, note: 'x' }), /closed/);
            await assert.rejects(bank.close(a, spare, ids.a), /a's only account/);
        });

        it('lets holders take each other off a shared account, but not off their last one, and only the only holder closes it', async () => {
            const main = await open(a, 'a');
            await bank.invite(a, main, ids.a, ids.b);
            await bank.answer(b, main, ids.b, true);
            await assert.rejects(bank.close(a, main, ids.a), /Others hold Main too/);
            await assert.rejects(bank.remove(a, main, ids.a, ids.b), /b's only account/);
            await assert.rejects(bank.leave(a, main, ids.a), /a's only account/);
            await open(b, 'b', 'Own', 0);
            await bank.remove(a, main, ids.a, ids.b);
            assert.deepEqual((await accounts(a, 'a'))[0].holders.map((h) => h.handle), ['a']);
            assert.deepEqual((await accounts(b, 'b')).map((x) => [x.name, x.primary]), [['Own', true]]);
        });

        it('lets admins close any account, writing off what is in it, which takes a runner out of banking', async () => {
            const main = await open(a, 'a', 'Main', 70);
            await bank.close(admin, main, ids.a);
            assert.equal(await balanceOf(main), 0);
            assert.equal(await bank.banks(ids.a), false);
            assert.equal((await history(a, 'a')).entries[0].note, 'Written off when the account closed');
        });

        it('lets admins correct a balance, not below nothing', async () => {
            const main = await open(a, 'a', 'Main', 10);
            await assert.rejects(bank.adjust(a, main, { amount: 5, note: 'Gift' }, ids.a), /Forbidden/);
            await bank.adjust(admin, main, { amount: 90, note: 'Missed a payout' }, ids.a);
            await assert.rejects(bank.adjust(admin, main, { amount: -101, note: 'Oops' }, ids.a), /Main has 100eb/);
            assert.equal(await balanceOf(main), 100);
        });
    });

    describe('history', () => {
        it('pages through every account, newest first, and narrows by account, who, words and dates', async () => {
            const main = await open(a, 'a', 'Main', 1000);
            const stash = await open(a, 'a', 'Stash', 0);
            for (let i = 1; i <= 4; i++) await bank.spend(a, main, { asRunnerId: ids.a, amount: i, note: `Ammo ${i}` });
            await money.move(a, ids.a, { from: { kind: 'account', id: main }, to: { kind: 'account', id: stash }, amount: 100, note: 'Rainy day' });
            const chatId = (await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null })).id;
            await chats.send(a, chatId, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], transfer: { amount: 5, note: 'Drinks', fromAccountId: main } });

            const all = await history(a, 'a', { size: 5 });
            assert.equal(all.total, 9);
            assert.deepEqual(all.entries.map((e) => [e.account, e.amount, e.note]).slice(0, 3), [
                ['Main', -5, 'To b: Drinks'],
                ['Stash', 100, 'From Main: Rainy day'],
                ['Main', -100, 'To Stash: Rainy day'],
            ]);
            assert.equal((await history(a, 'a', { size: 5, page: 2 })).entries.length, 4);
            assert.deepEqual((await history(a, 'a', { accountId: stash })).entries.map((e) => e.amount), [100, 0]);
            assert.deepEqual((await history(a, 'a', { with: `runner:${ids.b}` })).entries.map((e) => e.note), ['To b: Drinks']);
            assert.equal((await history(a, 'a', { with: 'kind:spend' })).total, 4);
            assert.deepEqual((await history(a, 'a', { q: 'ammo 3' })).entries.map((e) => e.note), ['Ammo 3']);
            assert.equal((await history(a, 'a', { to: Date.now() - 60_000 })).total, 0);
            assert.equal((await history(a, 'a', { with: 'nonsense' })).total, 9);

            const { parties } = await bank.forRunner(a, ids.a);
            assert.deepEqual(parties.runners, [{ id: ids.b, handle: 'b' }]);
            assert.deepEqual(parties.kinds, ['opening', 'transferIn', 'transferOut', 'spend']);
            await assert.rejects(history(b, 'a'), /No such runner/);
            await assert.rejects(history(a, 'a', { accountId: await open(b, 'b') }), /No such account/);
        });
    });

    describe('moving and sending from the bank page', () => {
        it("moves between the runner's own accounts only, and only what's there", async () => {
            const main = await open(a, 'a', 'Main', 100);
            const stash = await open(a, 'a', 'Stash', 0);
            const theirs = await open(b, 'b');
            const move = (from: string, to: string, amount: number) => money.move(a, ids.a, { from: { kind: 'account', id: from }, to: { kind: 'account', id: to }, amount, note: '' });
            await assert.rejects(move(main, stash, 101), /Main has 100eb/);
            await assert.rejects(move(main, main, 1), /two different accounts/);
            await assert.rejects(move(main, theirs, 1), /No such account/);
            await move(main, stash, 60);
            assert.deepEqual([await balanceOf(main), await balanceOf(stash)], [40, 60]);
            assert.deepEqual((await history(a, 'a', { accountId: stash })).entries[0].note, 'From Main');
        });

        it('moves in and out of a crew fund for founders only, into the account picked', async () => {
            const crewId = (await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.a })).id;
            await crews.addMember(admin, crewId, ids.b);
            const main = await open(a, 'a', 'Main', 1000);
            const stash = await open(a, 'a', 'Stash', 0);
            const theirs = await open(b, 'b', 'Main', 0);
            const fund = { kind: 'crew' as const, id: crewId };
            await money.move(a, ids.a, { from: { kind: 'account', id: main }, to: fund, amount: 700, note: 'Float' });
            assert.equal(await balanceOf(main), 300);
            assert.deepEqual((await bank.forRunner(a, ids.a)).crewFunds.map((f) => [f.balance, f.founder]), [[700, true]]);
            assert.deepEqual((await bank.forRunner(b, ids.b)).crewFunds.map((f) => f.founder), [false]);

            await assert.rejects(money.move(b, ids.b, { from: fund, to: { kind: 'account', id: theirs }, amount: 10, note: '' }), /Founder rank takes money out/);
            await assert.rejects(money.move(a, ids.a, { from: fund, to: { kind: 'account', id: stash }, amount: 701, note: '' }), /crew fund has 700eb/);
            await money.move(a, ids.a, { from: fund, to: { kind: 'account', id: stash }, amount: 200, note: 'Wages' });
            assert.equal(await balanceOf(stash), 200);
            assert.equal(await hq.fundBalance(crewId), 500);
            const funds = await history(b, 'b', { crewId });
            assert.deepEqual(funds.entries.map((e) => [e.kind, e.amount, e.note, e.account]), [
                ['fund', -200, 'Wages (to a)', 'Moxes'],
                ['fund', 700, 'Float', 'Moxes'],
            ]);
            await assert.rejects(history(c, 'c', { crewId }), /No such crew fund/);
        });

        it('sends to a runner as a money message in their direct chat, and to any crew into its fund', async () => {
            const main = await open(a, 'a', 'Main', 1000);
            const theirs = await open(b, 'b', 'Savings', 0);
            await money.send(a, ids.a, { accountId: main, to: { kind: 'runner', id: ids.b }, amount: 250, note: 'INV-0042' });
            assert.equal(await balanceOf(theirs), 250);
            const chat = (await chats.list(b))[0];
            assert.equal(chat.last?.body, '💸 250eb: INV-0042');
            assert.deepEqual((await history(b, 'b')).entries[0].note, 'From a: INV-0042');

            // A crew a isn't in
            const crewId = (await crews.create(c, { name: 'Static', tagline: '', runnerId: ids.c })).id;
            await money.send(a, ids.a, { accountId: main, to: { kind: 'crew', id: crewId }, amount: 300, note: 'For the drop' });
            assert.equal(await balanceOf(main), 450);
            assert.equal(await hq.fundBalance(crewId), 300);
            assert.deepEqual((await history(a, 'a', { with: `crew:${crewId}` })).entries.map((e) => e.note), ["Into Static's crew fund: For the drop"]);
            assert.deepEqual((await history(c, 'c', { crewId })).entries.map((e) => [e.note, e.by]), [['For the drop', 'a']]);

            await assert.rejects(money.send(b, ids.a, { accountId: main, to: { kind: 'crew', id: crewId }, amount: 1, note: 'x' }), /Forbidden/);
            await assert.rejects(money.send(a, ids.a, { accountId: main, to: { kind: 'runner', id: ids.b }, amount: 5000, note: 'x' }), /Main has 450eb/);
        });
    });

    describe('money in chats', () => {
        const direct = async (user: Me, as: string, to: string) => (await chats.create(user, { asRunnerId: ids[as], recipientIds: [ids[to]], name: null })).id;
        const send = (user: Me, chatId: string, as: string, amount: number, fromAccountId: string | null = null, note = 'For the job') =>
            chats.send(user, chatId, { asRunnerId: ids[as], body: '', imageIds: [], stickerIds: [], transfer: { amount, note, fromAccountId } });

        it('moves money from the account picked into the primary account of a runner who banks', async () => {
            const mine = await open(a, 'a');
            const theirs = await open(b, 'b', 'Savings', 0);
            const chatId = await direct(a, 'a', 'b');
            await assert.rejects(send(a, chatId, 'a', 100), /Pick which account/);
            await assert.rejects(send(a, chatId, 'a', 2000, mine), /Main has 1,000eb/);
            const m = await send(a, chatId, 'a', 400, mine);
            assert.deepEqual(m.transfer, { amount: 400, note: 'For the job', to: { id: ids.b, handle: 'b' }, tracked: true, deposited: true });
            assert.equal(await balanceOf(mine), 600);
            assert.equal(await balanceOf(theirs), 400);
            assert.deepEqual(dms, [{ kind: 'bank', users: ['b'] }]);
            // The chat list says so
            assert.equal((await chats.get(b, chatId)).last?.body, '💸 400eb: For the job');
        });

        it('is only a message on a side that does not bank', async () => {
            const chatId = await direct(a, 'a', 'b');
            // Neither banks: just the message
            const plain = await send(a, chatId, 'a', 50);
            assert.deepEqual([plain.transfer?.tracked, plain.transfer?.deposited], [false, false]);
            // The recipient banks: it lands, from money nobody tracked
            const theirs = await open(b, 'b', 'Main', 0);
            await send(a, chatId, 'a', 70);
            assert.equal(await balanceOf(theirs), 70);
            // The sender banks, the recipient doesn't: it leaves, and lands nowhere
            const cId = await direct(c, 'c', 'a');
            const cs = await open(c, 'c', 'Main', 100);
            await prisma.bankHolder.deleteMany({ where: { runnerId: ids.a } });
            const out = await send(c, cId, 'c', 30, cs);
            assert.deepEqual([out.transfer?.tracked, out.transfer?.deposited], [true, false]);
            assert.equal(await balanceOf(cs), 70);
        });

        it("lets admins pay from NPC fixers out of nowhere, and keeps what NPCs are paid for admins to see", async () => {
            const theirs = await open(a, 'a', 'Main', 0);
            const chatId = await direct(admin, 'npc', 'a');
            await send(admin, chatId, 'npc', 5000);
            assert.equal(await balanceOf(theirs), 5000);
            await send(a, chatId, 'a', 1200, theirs, 'Your cut');
            assert.equal(await balanceOf(theirs), 3800);
            const takings = await bank.takings(admin, ids.npc);
            assert.equal(takings.total, 1200);
            assert.deepEqual(takings.transfers.map((t) => [t.amount, t.note, t.from.handle, t.chatId]), [[1200, 'Your cut', 'a', chatId]]);
            await assert.rejects(bank.takings(a, ids.npc), /Forbidden/);
        });

        it('is for direct chats only, and stays on the record', async () => {
            const group = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b, ids.c], name: null });
            await assert.rejects(send(a, group.id, 'a', 10), /only be sent in a direct chat/);
            const chatId = await direct(a, 'a', 'b');
            const m = await send(a, chatId, 'a', 10);
            await assert.rejects(chats.remove(a, chatId, m.id), /stays on the record/);
            await assert.rejects(chats.remove(admin, chatId, m.id), /stays on the record/);
            // What it was for can change; the amount can't
            const edited = await chats.edit(a, chatId, m.id, '', 'Drinks');
            assert.deepEqual([edited.transfer?.amount, edited.transfer?.note], [10, 'Drinks']);
        });
    });

    describe('cards and closing chats', () => {
        it('attaches posted gigs, runners and fixers, and nothing hidden', async () => {
            const chatId = (await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null })).id;
            const gig = await gigs.create(admin, gigInput());
            const m = await chats.send(a, chatId, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], cards: [{ kind: 'gig', id: gig.id }, { kind: 'runner', id: ids.c }, { kind: 'fixer', id: ids.npc }, { kind: 'runner', id: ids.c }] });
            assert.deepEqual(m.cards.map((x) => x.kind), ['gig', 'runner', 'fixer']);
            await prisma.gig.update({ where: { id: gig.id }, data: { status: 'pending' } });
            await assert.rejects(chats.send(a, chatId, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], cards: [{ kind: 'gig', id: gig.id }] }), /isn't on the board/);
            await assert.rejects(chats.send(a, chatId, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], cards: [{ kind: 'fixer', id: ids.c }] }), /isn't a fixer/);
        });

        it('closes a chat for one player until someone says something', async () => {
            const chatId = (await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null })).id;
            await chats.setClosed(a, chatId, true);
            assert.deepEqual((await chats.list(a)).map((x) => x.id), []);
            assert.deepEqual((await chats.list(a, { closed: true })).map((x) => [x.id, x.closed]), [[chatId, true]]);
            assert.equal((await chats.list(b)).length, 1);
            await chats.send(b, chatId, { asRunnerId: ids.b, body: 'you there?', imageIds: [], stickerIds: [] });
            assert.deepEqual((await chats.list(a)).map((x) => [x.id, x.closed]), [[chatId, false]]);
            await chats.setClosed(a, chatId, true);
            await chats.setClosed(a, chatId, false);
            assert.equal((await chats.list(a)).length, 1);
        });
    });

    describe('gig pay and the crew fund', () => {
        it('pays gig rewards into the primary accounts of runners who bank', async () => {
            const mine = await open(a, 'a', 'Main', 0);
            const gig = await gigs.create(admin, gigInput());
            await gigs.join('a', gig.id);
            await gigs.join('b', gig.id);
            await debrief.complete(admin, gig.id, { summary: null, eb: 1000, ip: null, text: null, runners: [{ runnerId: ids.a, eb: 250, ip: null, text: null }], crews: [] });
            assert.equal(await balanceOf(mine), 1250);
            assert.deepEqual((await history(a, 'a')).entries.map((e) => [e.kind, e.amount, e.note]).slice(0, 1), [['gig', 1250, 'Grab the data']]);
            // b doesn't bank: nothing on their profile
            assert.equal(await prisma.bankEntry.count({ where: { account: { holders: { some: { runnerId: ids.b } } } } }), 0);
        });

        it('takes donations out of an account, pays withdrawals into one, and rent from one', async () => {
            const crewId = (await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.a })).id;
            await crews.addMember(admin, crewId, ids.b);
            const mine = await open(a, 'a', 'Main', 2000);
            const theirs = await open(b, 'b', 'Main', 0);
            await assert.rejects(hq.donate(a, crewId, { runnerId: ids.a, amount: 500 }), /Pick which account/);
            await assert.rejects(hq.donate(a, crewId, { runnerId: ids.a, amount: 5000, accountId: mine }), /Main has 2,000eb/);
            let view = await hq.donate(a, crewId, { runnerId: ids.a, amount: 1500, accountId: mine });
            assert.equal(view.fund.balance, 1500);
            assert.equal(await balanceOf(mine), 500);

            view = await hq.withdraw(a, crewId, { amount: 400, note: 'Ammo', toRunnerId: ids.b });
            assert.equal(view.fund.balance, 1100);
            assert.equal(await balanceOf(theirs), 400);
            assert.deepEqual((await bank.forRunner(a, ids.a)).crewFunds.map((f) => [f.name, f.balance]), [['Moxes', 1100]]);

            await hq.details(a, crewId, { name: '', location: '', description: '', living: 'custom', customRent: 600, customBeds: 2, imageId: null });
            await assert.rejects(hq.payRent(b, crewId, { accountId: theirs }), /Founder rank runs the HQ/);
            await assert.rejects(hq.payRent(a, crewId, { accountId: theirs }), /one of your Founder runners holds/);
            await assert.rejects(hq.payRent(a, crewId, { accountId: mine }), /Main has 500eb/);
            await bank.adjust(admin, mine, { amount: 100, note: 'Found it' }, ids.a);
            await hq.payRent(a, crewId, { accountId: mine });
            assert.equal(await balanceOf(mine), 0);
            assert.ok((await hq.view(a, crewId)).rentPaid);
        });
    });
});
