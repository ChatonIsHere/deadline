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
import type { BankHistoryQuery, GigInput, Me, RunnerBankView } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import { BankService } from './bank.service';
import { DiscountsService } from '../settings/discounts.service';
import { FixerBuyingService } from './fixer-buying.service';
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
    let buying: FixerBuyingService;
    let dms: { kind: string; users: string[] }[];
    let notify: NotifyService;
    /** Runner IDs by handle. Players a, b and c have a runner each, named after them. "npc" is an NPC fixer. */
    let ids: Record<string, string>;

    const addRunner = async (ownerId: string | null, handle: string, role = 'Solo') =>
        (ids[handle] = (await prisma.runner.create({ data: { ownerId, handle, role, slug: toSlug(handle) } })).id);
    /** Only a runner's first account opens with money: later ones get theirs from an admin */
    const open = async (user: Me, runner: string, name = 'Main', opening = 1000) => {
        const first = !(await bank.banks(ids[runner]));
        const view = await bank.open(user, { runnerId: ids[runner], name, opening: first ? opening : 0 });
        const id = view.accounts.find((x) => x.name === name)!.id;
        if (!first && opening) await bank.adjust(admin, id, { amount: opening, note: 'Test money' }, ids[runner]);
        return id;
    };
    const balanceOf = (accountId: string) => bank.balance(accountId);
    const accounts = async (user: Me, runner: string) => (await bank.forRunner(user, ids[runner])).accounts;
    const history = async (user: Me, runner: string, q: Partial<BankHistoryQuery> = {}) => bank.history(user, ids[runner], { page: 1, size: 15, ...q });

    beforeEach(async () => {
        await settle();
        await emptyDb();
        const prefs = new PrefsService(prisma);
        notify = new NotifyService(prefs, members, prisma);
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
        debrief = new DebriefService(prisma, gigs, posts, notify, downtime, { get: () => '' } as never, bank, chats);
        money = new MoneyService(bank, hq, chats, prisma);
        buying = new FixerBuyingService(bank, chats, prisma);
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

        it('picks the primary and the bills account together, and drops a split to the new primary', async () => {
            const main = await open(a, 'a');
            const stash = await open(a, 'a', 'Stash', 0);
            const rent = await open(a, 'a', 'Rent', 0);
            await bank.setSplits(a, { runnerId: ids.a, splits: [{ to: { kind: 'account', id: stash }, percent: 20 }] });
            // Listed primary first
            const roles = (v: RunnerBankView) => v.accounts.map((x) => [x.name, x.primary, x.bills]);
            let view = await bank.setRoles(a, ids.a, { primary: stash, bills: rent });
            assert.deepEqual(roles(view), [['Stash', true, false], ['Main', false, false], ['Rent', false, true]]);
            // The primary gets what the shares leave, so its own share goes
            assert.deepEqual(view.splits, []);
            // Picking the primary for bills means no bills account
            view = await bank.setRoles(a, ids.a, { primary: main, bills: main });
            assert.deepEqual(roles(view), [['Main', true, false], ['Stash', false, false], ['Rent', false, false]]);
            const theirs = await open(b, 'b');
            await assert.rejects(bank.setRoles(a, ids.a, { primary: main, bills: theirs }), /No such account/);
            await assert.rejects(bank.setRoles(b, ids.a, { primary: main, bills: null }));
        });

        it('gives each account the lowest colour free, and frees it again when one closes', async () => {
            await open(a, 'a', 'Main');
            const stash = await open(a, 'a', 'Stash', 0);
            await open(a, 'a', 'Car', 0);
            assert.deepEqual((await accounts(a, 'a')).map((x) => [x.name, x.colour]), [['Main', 0], ['Stash', 1], ['Car', 2]]);
            await bank.close(a, stash, ids.a);
            await open(a, 'a', 'Rent', 0);
            assert.deepEqual((await accounts(a, 'a')).filter((x) => !x.closed).map((x) => [x.name, x.colour]), [['Main', 0], ['Car', 2], ['Rent', 1]]);
        });

        it('holds 7 accounts at most, opened or shared', async () => {
            for (let i = 0; i < 7; i++) await open(a, 'a', `Account ${i}`, 0);
            await assert.rejects(open(a, 'a', 'One more', 0), /7 accounts at most/);
            const theirs = await open(b, 'b');
            await bank.invite(b, theirs, ids.b, ids.a);
            await assert.rejects(bank.answer(a, theirs, ids.a, true), /7 accounts at most/);
            // The refusal leaves the invite there, to accept once there's room
            assert.equal((await bank.forRunner(a, ids.a)).invites.length, 1);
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

            // A later account opens with no entry: only the first opens with money
            const all = await history(a, 'a', { size: 5 });
            assert.equal(all.total, 8);
            assert.deepEqual(all.entries.map((e) => [e.account, e.amount, e.note]).slice(0, 3), [
                ['Main', -5, 'To b: Drinks'],
                ['Stash', 100, 'From Main: Rainy day'],
                ['Main', -100, 'To Stash: Rainy day'],
            ]);
            assert.equal((await history(a, 'a', { size: 5, page: 2 })).entries.length, 3);
            assert.deepEqual((await history(a, 'a', { accountId: stash })).entries.map((e) => e.amount), [100]);
            assert.deepEqual((await history(a, 'a', { with: `runner:${ids.b}` })).entries.map((e) => e.note), ['To b: Drinks']);
            assert.equal((await history(a, 'a', { with: 'kind:spend' })).total, 4);
            assert.deepEqual((await history(a, 'a', { q: 'ammo 3' })).entries.map((e) => e.note), ['Ammo 3']);
            assert.equal((await history(a, 'a', { to: Date.now() - 60_000 })).total, 0);
            assert.equal((await history(a, 'a', { with: 'nonsense' })).total, 8);

            const { parties } = await bank.forRunner(a, ids.a);
            assert.deepEqual(parties.runners, [{ id: ids.b, handle: 'b', slug: 'b' }]);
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
            const theirs = await open(b, 'b', 'Main', 10);
            const crewAccountId = (await hq.view(a, crewId)).accounts[0].id;
            // Hidden: not even on a founder's bank tab
            assert.deepEqual((await bank.forRunner(a, ids.a)).crews[0].accounts, []);
            await hq.patchAccount(a, crewId, crewAccountId, { shown: true });
            const fund = { kind: 'crew' as const, id: crewAccountId };
            await money.move(a, ids.a, { from: { kind: 'account', id: main }, to: fund, amount: 700, note: 'Float' });
            assert.equal(await balanceOf(main), 300);
            assert.deepEqual((await bank.forRunner(a, ids.a)).crews.map((f) => [f.accounts[0].balance, f.founder]), [[700, true]]);
            assert.deepEqual((await bank.forRunner(b, ids.b)).crews.map((f) => f.founder), [false]);
            // Members put money in, whatever their rank
            await money.move(b, ids.b, { from: { kind: 'account', id: theirs }, to: fund, amount: 1, note: '' });
            await money.move(a, ids.a, { from: fund, to: { kind: 'account', id: main }, amount: 1, note: '' });

            await assert.rejects(money.move(b, ids.b, { from: fund, to: { kind: 'account', id: theirs }, amount: 10, note: '' }), /Members can't take money out of Crew fund/);
            await assert.rejects(money.move(a, ids.a, { from: fund, to: { kind: 'account', id: stash }, amount: 701, note: '' }), /Crew fund has 700eb/);
            await money.move(a, ids.a, { from: fund, to: { kind: 'account', id: stash }, amount: 200, note: 'Wages' });
            assert.equal(await balanceOf(stash), 200);
            assert.equal(await bank.crewBalance(crewAccountId), 500);
            const funds = await history(b, 'b', { crewAccountId });
            assert.deepEqual(funds.entries.slice(0, 2).map((e) => [e.kind, e.amount, e.note, e.account]), [
                ['fund', -200, 'Wages (to @a)', 'Moxes: Crew fund'],
                ['fund', -1, 'Transfer (to @a)', 'Moxes: Crew fund'],
            ]);
            await assert.rejects(history(c, 'c', { crewAccountId }), /No such crew account/);
        });

        it('sends to a runner as a money message in their direct chat, and to any crew through its income split', async () => {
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
            const staticFund = (await hq.view(c, crewId)).accounts[0].id;
            assert.equal(await bank.crewBalance(staticFund), 300);
            assert.deepEqual((await history(a, 'a', { with: `crew:${crewId}` })).entries.map((e) => e.note), ['Into Static: For the drop']);
            assert.deepEqual((await history(c, 'c', { crewAccountId: staticFund })).entries.map((e) => [e.note, e.by]), [['For the drop', '@a']]);
            // Outsiders don't pick which of a crew's accounts
            await assert.rejects(money.move(a, ids.a, { from: { kind: 'account', id: main }, to: { kind: 'crew', id: staticFund }, amount: 1, note: '' }), /Only Static's members pick/);

            await assert.rejects(money.send(b, ids.a, { accountId: main, to: { kind: 'crew', id: crewId }, amount: 1, note: 'x' }), /Forbidden/);
            await assert.rejects(money.send(a, ids.a, { accountId: main, to: { kind: 'runner', id: ids.b }, amount: 5000, note: 'x' }), /Main has 450eb/);
        });

        it("sends to another of the player's own runners straight into its primary, with no chat", async () => {
            await addRunner('a', 'a2');
            const main = await open(a, 'a', 'Main', 1000);
            await assert.rejects(money.send(a, ids.a, { accountId: main, to: { kind: 'runner', id: ids.a2 }, amount: 100, note: 'Seed money' }), /a2 doesn't bank yet/);
            const theirs = await open(a, 'a2', 'Main', 0);
            await money.send(a, ids.a, { accountId: main, to: { kind: 'runner', id: ids.a2 }, amount: 100, note: 'Seed money' });
            assert.deepEqual([await balanceOf(main), await balanceOf(theirs)], [900, 100]);
            assert.deepEqual((await history(a, 'a2')).entries[0].note, 'From @a: Seed money');
            assert.deepEqual((await history(a, 'a')).entries[0].note, 'To @a2: Seed money');
            assert.deepEqual(await chats.list(a), []);
            // Someone else's runner still can't be sent to as if it were yours
            await assert.rejects(bank.sendOwn(a, ids.a, main, ids.b, 1, 'x'), /isn't another of your runners/);
            await assert.rejects(money.send(a, ids.a, { accountId: main, to: { kind: 'runner', id: ids.a2 }, amount: 901, note: 'x' }), /Main has 900eb/);
        });

        it('adds money the player says came in, noting what it was', async () => {
            const main = await open(a, 'a', 'Main', 100);
            await bank.income(a, main, { asRunnerId: ids.a, amount: 450, type: 'sold', note: 'Very Heavy Pistol, Kevlar ×2' });
            assert.equal(await balanceOf(main), 550);
            assert.deepEqual((await history(a, 'a')).entries.map((e) => [e.kind, e.amount, e.note]).slice(0, 1), [['income', 450, 'Sold: Very Heavy Pistol, Kevlar ×2']]);
            await assert.rejects(bank.income(b, main, { asRunnerId: ids.a, amount: 1, type: 'reward', note: 'x' }), /No such account/);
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
            assert.deepEqual({ ...m.transfer, id: undefined }, { id: undefined, amount: 400, note: 'For the job', fromRunnerId: ids.a, to: { id: ids.b, handle: 'b' }, loanId: null, tracked: true, deposited: true });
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

    describe('buying through a Fixer', () => {
        /** b's runner "b" becomes a Fixer of this rank, with "a" on their list */
        const fixer = async (rank: number, clients: { runnerIds?: string[]; crewIds?: string[] } = { runnerIds: [ids.a] }) => {
            await prisma.runner.update({ where: { id: ids.b }, data: { role: 'Fixer', roleRanks: { Fixer: rank } } });
            return buying.setClients(b, ids.b, { runnerIds: [], crewIds: [], ...clients });
        };
        const ask = async (accountId: string, amount = 1000, note = 'Smart Glasses') => (await buying.ask(a, accountId, { asRunnerId: ids.a, fixerId: ids.b, amount, note })).message!.purchase!;
        const through = async () => (await buying.view(a, ids.a)).through.map((t) => [t.fixer.handle, t.deal]);

        it("splits the discount between them once the Fixer says so, and nothing moves before", async () => {
            await fixer(10);
            const mine = await open(a, 'a', 'Main', 1000);
            const theirs = await open(b, 'b', 'Main', 50);
            const p = await ask(mine);
            assert.deepEqual([p.amount, p.status, p.fixer.handle, p.fixer.deal, p.deal], [1000, 'open', 'b', 20, null]);
            assert.equal(await balanceOf(mine), 1000);
            await assert.rejects(buying.buy(a, p.id, { discount: 20, back: 200 }), /Only b's player/);
            await assert.rejects(buying.buy(b, p.id, { discount: 20, back: 201 }), /200eb. That's the most/);
            const after = await buying.buy(b, p.id, { discount: 20, back: 120 });
            assert.deepEqual([after!.purchase!.status, after!.purchase!.deal], ['paid', { discount: 20, back: 120, kept: 80 }]);
            // 800 to the seller, 80 to the Fixer
            assert.deepEqual([await balanceOf(mine), await balanceOf(theirs)], [120, 130]);
            assert.equal((await history(a, 'a')).entries[0].note, 'Smart Glasses (through b, 120eb off)');
            await assert.rejects(buying.buy(b, p.id, { discount: 20, back: 0 }), /done already/);
            await assert.rejects(buying.close(a, p.id, 'cancel'), /done already/);
        });

        it('is bought once, however often it is answered at the same time', async () => {
            await fixer(1);
            const mine = await open(a, 'a', 'Main', 5000);
            const p = await ask(mine);
            const tries = await Promise.allSettled([1, 2, 3].map(() => buying.buy(b, p.id, { discount: 10, back: 100 })));
            assert.equal(tries.filter((t) => t.status === 'fulfilled').length, 1);
            assert.equal(await balanceOf(mine), 4100);
        });

        it("stays open when the buyer can't cover it, without saying what they have", async () => {
            await fixer(9);
            const mine = await open(a, 'a', 'Main', 850);
            const p = await ask(mine);
            await assert.rejects(buying.buy(b, p.id, { discount: 20, back: 100 }), (e: Error) => /doesn't have the 900eb/.test(e.message) && !/850/.test(e.message));
            assert.equal((await prisma.fixerPurchase.findUniqueOrThrow({ where: { id: p.id } })).status, 'open');
            await buying.buy(b, p.id, { discount: 20, back: 200 });
            assert.equal(await balanceOf(mine), 50);
        });

        it('can be declined, taken back, and asked only of Fixers who list them', async () => {
            await fixer(4);
            const mine = await open(a, 'a', 'Main', 1000);
            const no = await ask(mine);
            await assert.rejects(buying.close(c, no.id, 'decline'), /Only b's player/);
            await buying.close(b, no.id, 'decline');
            await assert.rejects(buying.buy(b, no.id, { discount: 10, back: 0 }), /declined already/);
            const back = await ask(mine);
            await assert.rejects(buying.close(b, back.id, 'cancel'), /Only a's player/);
            await assert.rejects(buying.pay(a, back.id), /hasn't answered yet/);
            await buying.close(a, back.id, 'cancel');
            assert.equal(await balanceOf(mine), 1000);
            await fixer(4, {});
            assert.deepEqual(await through(), []);
            await assert.rejects(ask(mine), /doesn't buy for them/);
        });

        it('leaves the buyer to pay the full price or cancel after a no', async () => {
            await fixer(10);
            const mine = await open(a, 'a', 'Main', 1500);
            const theirs = await open(b, 'b', 'Main', 0);
            const p = await ask(mine);
            await buying.close(b, p.id, 'decline');
            assert.equal(await balanceOf(mine), 1500);
            await assert.rejects(buying.pay(b, p.id), /Only a's player/);
            const tries = await Promise.allSettled([1, 2].map(() => buying.pay(a, p.id)));
            assert.equal(tries.filter((t) => t.status === 'fulfilled').length, 1);
            assert.deepEqual([await balanceOf(mine), await balanceOf(theirs)], [500, 0]);
            assert.equal((await history(a, 'a')).entries[0].note, 'Smart Glasses');
            assert.equal((await prisma.fixerPurchase.findUniqueOrThrow({ where: { id: p.id } })).status, 'paid');
            await assert.rejects(buying.close(a, p.id, 'cancel'), /done already/);
            // Too little in it: still declined, so it can be cancelled
            const more = await ask(mine);
            await buying.close(b, more.id, 'decline');
            await assert.rejects(buying.pay(a, more.id), /Main has 500eb/);
            await buying.close(a, more.id, 'cancel');
            await assert.rejects(buying.pay(a, more.id), /cancelled already/);
            assert.equal(await balanceOf(mine), 500);
        });

        it('covers a whole crew while they are in it, at 10% up to Rank 8 and 20% from 9', async () => {
            const crew = await crews.create(a, { name: 'Blackout', tagline: '', runnerId: ids.a });
            await fixer(8, { crewIds: [crew.id] });
            assert.deepEqual(await through(), [['b', 10]]);
            await prisma.runner.update({ where: { id: ids.b }, data: { roleRanks: { Fixer: 9 } } });
            assert.deepEqual(await through(), [['b', 20]]);
            await prisma.crewMember.deleteMany({ where: { runnerId: ids.a } });
            assert.deepEqual(await through(), []);
        });

        it("can be asked by an admin for someone else's runner, which their own player can take back", async () => {
            await fixer(4);
            const mine = await open(a, 'a', 'Main', 1000);
            const order = { asRunnerId: ids.a, fixerId: ids.b, amount: 1000, note: 'Agent' };
            await assert.rejects(buying.ask(c, mine, order), /No such runner/);
            const first = (await buying.ask(admin, mine, order)).message!;
            assert.deepEqual([first.runner.handle, first.sentBy, first.purchase!.buyerOwnerId], ['a', 'admin', 'a']);
            await buying.close(a, first.purchase!.id, 'cancel');
            const again = (await buying.ask(admin, mine, order)).message!;
            await buying.buy(b, again.purchase!.id, { discount: 10, back: 100 });
            assert.equal(await balanceOf(mine), 100);
            // Only for this: an admin still can't talk as them, or start their chats
            await assert.rejects(chats.send(admin, first.chatId, { asRunnerId: ids.a, body: 'hi', imageIds: [], stickerIds: [] }), /can't speak as/);
            await assert.rejects(chats.create(admin, { asRunnerId: ids.a, recipientIds: [ids.c], name: null }), /your own characters/);
        });

        it("keeps the list to the Fixer's player and admins", async () => {
            await fixer(5);
            await assert.rejects(buying.view(a, ids.b), /No such runner/);
            await assert.rejects(buying.setClients(a, ids.a, { runnerIds: [ids.c], crewIds: [] }), /isn't a Fixer/);
            await assert.rejects(buying.setClients(b, ids.b, { runnerIds: [ids.b], crewIds: [] }), /their own discount/);
            assert.deepEqual((await buying.view(admin, ids.b)).clients!.runners.map((r) => r.handle), ['a']);
        });

        it("buys at once through the player's own Fixer, with both sides filled in", async () => {
            await addRunner('a', 'dealer', 'Fixer');
            await buying.setClients(a, ids.dealer, { runnerIds: [ids.a], crewIds: [] });
            const mine = await open(a, 'a', 'Main', 1000);
            const theirs = await open(a, 'dealer', 'Main', 0);
            const order = { asRunnerId: ids.a, fixerId: ids.dealer, amount: 500, note: 'Agent' };
            await assert.rejects(buying.ask(a, mine, order), /Say what the discount is/);
            const done = await buying.ask(a, mine, { ...order, deal: { discount: 10, back: 20 } });
            assert.equal(done.message, null);
            assert.deepEqual([await balanceOf(mine), await balanceOf(theirs)], [520, 30]);
        });
    });

    describe('asking for money', () => {
        const ask = async (user: Me, runner: string, to: { kind: 'runner' | 'crew'; id: string }, amount = 100, note = 'Rent share') => (await money.request(user, ids[runner], { to, amount, note })).request!;
        const statusOf = async (id: string) => (await prisma.moneyRequest.findUniqueOrThrow({ where: { id } })).status;

        it('is paid once, by whoever was asked, as money sent in the same chat', async () => {
            const mine = await open(a, 'a', 'Main', 0);
            const theirs = await open(b, 'b', 'Main', 500);
            const r = await ask(a, 'a', { kind: 'runner', id: ids.b });
            assert.deepEqual([r.amount, r.note, r.status, r.to?.handle, r.crew], [100, 'Rent share', 'open', 'b', null]);
            await assert.rejects(money.payRequest(c, r.id, { accountId: null, crewAccountId: null }), /Only b's player/);
            await assert.rejects(money.payRequest(a, r.id, { accountId: null, crewAccountId: null }), /Only b's player/);
            await money.payRequest(b, r.id, { accountId: theirs, crewAccountId: null });
            assert.deepEqual([await balanceOf(theirs), await balanceOf(mine), await statusOf(r.id)], [400, 100, 'paid']);
            await assert.rejects(money.payRequest(b, r.id, { accountId: theirs, crewAccountId: null }), /paid already/);
            // The payment is a money message in the chat, with the reference asked for
            const sent = await prisma.bankTransfer.findFirstOrThrow({ where: { fromRunnerId: ids.b } });
            assert.deepEqual([sent.amount, sent.note, sent.toRunnerId], [100, 'Rent share', ids.a]);
        });

        it("stays open when the money can't move, and can be turned down or taken back", async () => {
            await open(a, 'a', 'Main', 0);
            const theirs = await open(b, 'b', 'Main', 50);
            const r = await ask(a, 'a', { kind: 'runner', id: ids.b });
            await assert.rejects(money.payRequest(b, r.id, { accountId: theirs, crewAccountId: null }), /has 50eb/);
            assert.equal(await statusOf(r.id), 'open');
            await assert.rejects(money.answerRequest(a, r.id, 'decline'), /Only b's player/);
            await assert.rejects(money.answerRequest(b, r.id, 'cancel'), /Only a's player/);
            await money.answerRequest(b, r.id, 'decline');
            assert.equal(await statusOf(r.id), 'declined');
            await assert.rejects(money.answerRequest(a, r.id, 'cancel'), /declined already/);
            const again = await ask(a, 'a', { kind: 'runner', id: ids.b });
            await money.answerRequest(a, again.id, 'cancel');
            assert.equal(await statusOf(again.id), 'cancelled');
        });

        it('is paid once by two at the same time, and stays paid when something fails after the money moved', async () => {
            await open(a, 'a', 'Main', 0);
            const theirs = await open(b, 'b', 'Main', 500);
            const pay = (id: string) => money.payRequest(b, id, { accountId: theirs, crewAccountId: null });
            const first = await ask(a, 'a', { kind: 'runner', id: ids.b });
            const both = await Promise.allSettled([pay(first.id), pay(first.id)]);
            assert.equal(both.filter((r) => r.status === 'fulfilled').length, 1);
            assert.equal(await balanceOf(theirs), 400);

            const second = await ask(a, 'a', { kind: 'runner', id: ids.b });
            const told = bank.told;
            bank.told = () => {
                throw new Error('Nobody home');
            };
            try {
                await assert.rejects(pay(second.id), /Nobody home/);
            } finally {
                bank.told = told;
            }
            assert.deepEqual([await balanceOf(theirs), await statusOf(second.id)], [300, 'paid']);
            await assert.rejects(pay(second.id), /paid already/);
        });

        it("of a crew, in its chat, is paid by a founder out of the crew's accounts", async () => {
            const crewId = (await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.a })).id;
            await crews.addMember(admin, crewId, ids.b);
            const bs = await open(b, 'b', 'Main', 1000);
            await hq.donate(b, crewId, { runnerId: ids.b, amount: 600, accountId: bs });
            const r = await ask(b, 'b', { kind: 'crew', id: crewId }, 250, 'Ammo for the job');
            assert.deepEqual([r.to, r.crew?.name], [null, 'Moxes']);
            await assert.rejects(money.payRequest(b, r.id, { accountId: null, crewAccountId: null }), /Only Moxes's founders/);
            await money.payRequest(a, r.id, { accountId: null, crewAccountId: null });
            assert.deepEqual([await balanceOf(bs), (await hq.view(a, crewId)).fund.balance, await statusOf(r.id)], [650, 350, 'paid']);
        });

        it("isn't for group chats or out of character", async () => {
            const group = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b, ids.c], name: 'Plan' });
            await assert.rejects(chats.send(a, group.id, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], request: { amount: 5, note: 'Snacks' } }), /direct chat or a crew chat/);
            const direct = await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null });
            await assert.rejects(chats.send(a, direct.id, { asRunnerId: ids.a, body: 'pay up', imageIds: [], stickerIds: [], ooc: true, request: { amount: 5, note: 'Snacks' } }), /OOC/);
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
            // News: published stories only
            const story = await prisma.newsArticle.create({ data: { headline: 'Cyberpsycho in Watson', createdBy: 'admin' } });
            await assert.rejects(chats.send(a, chatId, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], cards: [{ kind: 'news', id: story.id }] }), /isn't published/);
            await prisma.newsArticle.update({ where: { id: story.id }, data: { publishedAt: new Date() } });
            const news = await chats.send(a, chatId, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], cards: [{ kind: 'news', id: story.id }] });
            assert.deepEqual(news.cards, [{ kind: 'news', id: story.id }]);
        });

        it('sends a GIF from the keyboard, looked up again by its ID, and says when GIFs are not set up', async () => {
            const chatId = (await chats.create(a, { asRunnerId: ids.a, recipientIds: [ids.b], name: null })).id;
            await assert.rejects(chats.send(a, chatId, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], gifId: 'abc' }), /aren't set up/);
            const wave = { id: 'abc', title: 'Wave', url: 'https://media2.giphy.com/media/abc/giphy-downsized.gif', width: 480, height: 360 };
            const withGifs = new ChatsService(prisma, live, members, settings, library, undefined, bank, { get: async (id: string) => ({ ...wave, id }) } as never);
            const m = await withGifs.send(a, chatId, { asRunnerId: ids.a, body: '', imageIds: [], stickerIds: [], gifId: 'abc' });
            assert.deepEqual(m.gif, wave);
            assert.equal((await withGifs.get(b, chatId)).last?.body, '🎞️ GIF');
            assert.deepEqual((await withGifs.messages(b, chatId)).messages.map((x) => x.gif?.id), ['abc']);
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

        it("adds the gig's IP, the crew's and their own, to runners tracking theirs, and nothing to the rest", async () => {
            await prisma.runner.update({ where: { id: ids.a }, data: { ip: 10, ipEarned: 40 } });
            const gig = await gigs.create(admin, gigInput());
            await gigs.join('a', gig.id);
            await gigs.join('b', gig.id);
            await debrief.complete(admin, gig.id, { summary: null, eb: null, ip: 5, text: null, runners: [{ runnerId: ids.a, eb: null, ip: 3, text: null }], crews: [] });
            const [ra, rb] = await Promise.all([ids.a, ids.b].map((id) => prisma.runner.findUniqueOrThrow({ where: { id } })));
            assert.deepEqual([ra.ip, ra.ipEarned, rb.ip, rb.ipEarned], [18, 48, null, null]);
            assert.deepEqual((await prisma.ipEntry.findMany()).map((e) => [e.runnerId, e.amount, e.kind, e.gigId, e.note]), [[ids.a, 8, 'gig', gig.id, 'Grab the data']]);
        });

        it("pays a player fixer their cut of everything the crew got, on top, and DEADLINE tells them", async () => {
            await addRunner('c', 'Mr Hands', 'Fixer');
            const theirs = await open(c, 'Mr Hands', 'Main', 0);
            const mine = await open(a, 'a', 'Main', 0);
            const gig = await gigs.create(admin, gigInput({ fixerRunnerId: ids['Mr Hands'] }));
            assert.equal((await gigs.view(gig.id, admin)).fixerCutDefault, 10);
            // Only admins get the usual cut, for the debrief
            assert.equal((await gigs.view(gig.id, a)).fixerCutDefault, null);
            await gigs.join('a', gig.id);
            await gigs.join('b', gig.id);
            // Per-runner extras don't count toward it
            await debrief.complete(admin, gig.id, { summary: null, eb: 1000, ip: null, text: null, runners: [{ runnerId: ids.a, eb: 500, ip: null, text: null }], crews: [], fixerCut: 15 });
            await settle();
            // 15% of 1,000 each for 2 runners. Nobody's pay came down
            assert.equal(await balanceOf(theirs), 300);
            assert.equal(await balanceOf(mine), 1500);
            assert.deepEqual((await gigs.view(gig.id, c)).fixerCut, { percent: 15, eb: 300 });
            assert.deepEqual((await gigs.view(gig.id, admin)).fixerCut, { percent: 15, eb: 300 });
            // The runners don't see what the fixer got
            assert.equal((await gigs.view(gig.id, a)).fixerCut, null);
            assert.ok(dms.some((d) => d.kind === 'payouts' && d.users.includes('c')));

            const [notice] = await chats.list(c);
            assert.equal(notice.kind, 'system');
            assert.equal(notice.title, 'DEADLINE');
            assert.equal(notice.readOnly, true);
            assert.deepEqual(notice.speakable, []);
            assert.equal(notice.unread, 1);
            assert.equal(notice.last?.handle, 'DEADLINE');
            const [message] = (await chats.messages(c, notice.id)).messages;
            assert.equal(message.system, true);
            assert.deepEqual([message.body, message.notice?.title, message.notice?.lines, message.notice?.fields], [
                '',
                "Fixer's cut: " + gig.name,
                ["Gig closed. **Mr Hands**'s cut is 15% of the crew's pay."],
                [{ name: 'Cut', value: '300eb' }, { name: 'Deposited to', value: 'Main' }],
            ]);
            assert.match(notice.last?.body ?? '', /^💼 Fixer's cut: .*Mr Hands's cut is 15%/);
            assert.deepEqual(message.cards, [{ kind: 'gig', id: gig.id }]);
            await assert.rejects(chats.send(c, notice.id, { asRunnerId: ids['Mr Hands'], body: 'thanks', imageIds: [], stickerIds: [] }), /read-only/);
            // Nobody else's: the other players don't see it
            assert.deepEqual((await chats.list(a)).map((x) => x.kind), []);
            assert.deepEqual(notice.members, []);
            // One chat per player, whichever character the next notice is about
            await chats.system('c', 'Another one.');
            assert.deepEqual((await chats.list(c)).map((x) => [x.id, x.unread]), [[notice.id, 2]]);
        });

        it("gives no cut to NPC fixers, or when the admin leaves it at nothing", async () => {
            const npcGig = await gigs.create(admin, gigInput({ fixerRunnerId: ids.npc }));
            assert.equal((await gigs.view(npcGig.id, admin)).fixerCutDefault, null);
            await gigs.join('a', npcGig.id);
            await debrief.complete(admin, npcGig.id, { summary: null, eb: 1000, ip: null, text: null, runners: [], crews: [], fixerCut: 10 });
            assert.equal((await gigs.view(npcGig.id, admin)).fixerCut, null);

            await addRunner('c', 'Mr Hands', 'Fixer');
            await prisma.runner.update({ where: { id: ids['Mr Hands'] }, data: { fixerCut: 20 } });
            const gig = await gigs.create(admin, gigInput({ fixerRunnerId: ids['Mr Hands'] }));
            assert.equal((await gigs.view(gig.id, admin)).fixerCutDefault, 20);
            await gigs.join('a', gig.id);
            await debrief.complete(admin, gig.id, { summary: null, eb: 1000, ip: null, text: null, runners: [], crews: [], fixerCut: null });
            await settle();
            assert.equal((await gigs.view(gig.id, admin)).fixerCut, null);
            assert.deepEqual(await chats.list(c), []);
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
            assert.deepEqual([(await bank.forRunner(a, ids.a)).crews.map((f) => f.name), (await hq.view(a, crewId)).accounts[0].balance], [['Moxes'], 1100]);

            // Given rent last month, so this month's is owed
            await hq.details(a, crewId, { name: '', location: '', description: '', living: 'custom', customRent: 600, customBeds: 2, customParking: null, imageId: null }, Date.now() - 32 * 86_400_000);
            await assert.rejects(hq.payRent(b, crewId, { accountId: theirs }), /Founder rank runs the HQ/);
            await assert.rejects(hq.payRent(a, crewId, { accountId: theirs }), /one of your Founder runners holds/);
            await assert.rejects(hq.payRent(a, crewId, { accountId: mine }), /Main has 500eb/);
            await bank.adjust(admin, mine, { amount: 100, note: 'Found it' }, ids.a);
            await hq.payRent(a, crewId, { accountId: mine });
            assert.equal(await balanceOf(mine), 0);
            assert.ok((await hq.view(a, crewId)).rentPaid);
        });
    });
    describe('opening money, goals and gig pay shares', () => {
        it('opens only the first account with money in it', async () => {
            await bank.open(a, { runnerId: ids.a, name: 'Main', opening: 500 });
            await assert.rejects(bank.open(a, { runnerId: ids.a, name: 'Stash', opening: 1 }), /Only a's first account opens with money/);
            const view = await bank.open(a, { runnerId: ids.a, name: 'Stash', opening: 0 });
            assert.deepEqual(view.accounts.map((x) => [x.name, x.balance]), [['Main', 500], ['Stash', 0]]);
            assert.deepEqual((await history(a, 'a')).entries.map((e) => e.kind), ['opening']);
        });

        it('shows a goal to every holder, set by any of them', async () => {
            const main = await open(a, 'a');
            await bank.invite(a, main, ids.a, ids.b);
            await open(b, 'b');
            await bank.answer(b, main, ids.b, true);
            await bank.setGoal(b, main, ids.b, 5000);
            assert.deepEqual((await accounts(a, 'a')).map((x) => x.goal), [5000]);
            await bank.setGoal(a, main, ids.a, null);
            assert.deepEqual((await accounts(b, 'b')).find((x) => x.id === main)?.goal, null);
            await assert.rejects(bank.setGoal(c, main, ids.a, 1), /No such account/);
        });

        it('fills goals first in order, then splits what is left, never past a goal', async () => {
            const crewId = (await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.a })).id;
            const main = await open(a, 'a', 'Main', 0);
            const car = await open(a, 'a', 'Car', 0);
            const savings = await open(a, 'a', 'Savings', 0);
            const crewAccount = (await hq.view(a, crewId)).accounts[0].id;
            await assert.rejects(bank.setSplits(a, { runnerId: ids.a, priority: [{ kind: 'account', id: car }], splits: [] }), /Car needs a goal to be filled first/);
            await bank.setGoal(a, car, ids.a, 1500);
            const view = await bank.setSplits(a, {
                runnerId: ids.a,
                priority: [{ kind: 'account', id: car }],
                splits: [
                    { to: { kind: 'contribute', id: crewId }, percent: 20 },
                    { to: { kind: 'account', id: savings }, percent: 10 },
                ],
            });
            assert.deepEqual(view.priority, [{ kind: 'account', id: car }]);
            assert.deepEqual(view.splits.map((s) => [s.to.id, s.percent]), [[crewId, 20], [savings, 10]]);

            const gig = (amount: number, note: string) => prisma.$transaction((tx) => bank.depositGig(tx, { id: ids.a, handle: 'a', slug: 'a' }, amount, { kind: 'gig', note }));
            const balances = async () => [await balanceOf(car), await bank.crewBalance(crewAccount), await balanceOf(savings), await balanceOf(main)];
            // 4,000: the car's 1,500 goal, then 20% and 10% of the 2,500 left
            const paid = await gig(4000, 'Kabuki job');
            assert.deepEqual(await balances(), [1500, 500, 250, 1750]);
            assert.equal(paid?.label, 'Main (1,750eb), Car (1,500eb), Moxes (500eb to Crew fund), Savings (250eb)');
            assert.deepEqual((await history(a, 'a', { accountId: car })).entries.map((e) => e.note), ['Kabuki job (towards its 1,500eb goal)']);

            // The car is full, so the next job skips it; savings only needs 100 more, and the 150 it can't take is shared out
            await bank.setGoal(a, savings, ids.a, 350);
            await gig(2500, 'Night job');
            assert.deepEqual(await balances(), [1500, 500 + 533, 350, 1750 + 1867]);
            assert.deepEqual((await history(a, 'a', { accountId: savings })).entries.map((e) => e.note)[0], 'Night job (10% of 2,500eb, up to its goal)');
            assert.deepEqual((await history(a, 'a', { crewAccountId: crewAccount })).entries.map((e) => e.note)[0], "@a's 20% of Night job, with what full accounts left");

            // A goal only stops gig pay: money moved in by hand goes past it
            await bank.move(a, ids.a, main, car, 100, 'Rims');
            assert.equal(await balanceOf(car), 1600);
            // Each account once across both lists
            await assert.rejects(bank.setSplits(a, { runnerId: ids.a, priority: [{ kind: 'account', id: car }], splits: [{ to: { kind: 'account', id: car }, percent: 5 }] }));
        });

        it('splits gig pay by whole percents, rounding each share down and leaving the odd eddies in the primary', async () => {
            const crewId = (await crews.create(b, { name: 'Moxes', tagline: '', runnerId: ids.b })).id;
            const main = await open(a, 'a', 'Main', 0);
            const stash = await open(a, 'a', 'Stash', 0);
            const crewAccount = (await hq.view(b, crewId)).accounts[0].id;
            await assert.rejects(bank.setSplits(a, { runnerId: ids.a, splits: [{ to: { kind: 'contribute', id: crewId }, percent: 10 }] }), /a isn't in that crew/);
            await crews.addMember(admin, crewId, ids.a);
            await assert.rejects(bank.setSplits(a, { runnerId: ids.a, splits: [{ to: { kind: 'account', id: main }, percent: 10 }] }), /primary account gets what the shares leave/);
            await assert.rejects(bank.setSplits(b, { runnerId: ids.a, splits: [] }), /Forbidden/);
            const view = await bank.setSplits(a, {
                runnerId: ids.a,
                splits: [
                    { to: { kind: 'account', id: stash }, percent: 34 },
                    { to: { kind: 'contribute', id: crewId }, percent: 33 },
                ],
            });
            assert.deepEqual(view.splits.map((s) => s.percent), [34, 33]);

            const paid = await prisma.$transaction((tx) => bank.depositGig(tx, { id: ids.a, handle: 'a', slug: 'a' }, 1001, { kind: 'gig', note: 'Kabuki job' }));
            // 340.34 and 330.33 round down; Main takes the 331 left, so it adds up to 1001 exactly
            assert.deepEqual([await balanceOf(main), await balanceOf(stash), await bank.crewBalance(crewAccount)], [331, 340, 330]);
            assert.equal(paid?.label, 'Main (331eb), Stash (340eb), Moxes (330eb to Crew fund)');
            assert.deepEqual((await history(b, 'b', { crewAccountId: crewAccount })).entries.map((e) => [e.note, e.by]), [["@a's 33% of Kabuki job", '@a']]);

            // Leaving the crew: its share stays in the primary
            await crews.removeMember(admin, crewId, ids.a);
            assert.deepEqual((await bank.forRunner(a, ids.a)).splits.map((s) => s.to.id), [stash]);
            await prisma.$transaction((tx) => bank.depositGig(tx, { id: ids.a, handle: 'a', slug: 'a' }, 100, { kind: 'gig', note: 'Next' }));
            assert.deepEqual([await balanceOf(main), await balanceOf(stash)], [331 + 66, 340 + 34]);
            // Making the stash primary drops its share
            await bank.setPrimary(a, stash, ids.a);
            assert.deepEqual((await bank.forRunner(a, ids.a)).splits, []);
        });
    });

    describe('the crew income split', () => {
        const crewWith = async () => {
            const crewId = (await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.a })).id;
            await crews.addMember(admin, crewId, ids.b);
            await hq.details(a, crewId, { name: '', location: '', description: '', living: 'custom', customRent: 1000, customBeds: 2, customParking: null, imageId: null });
            await hq.openAccount(a, crewId, { name: 'Rent', goal: null });
            await hq.openAccount(a, crewId, { name: 'Gear', goal: 500 });
            const view = await hq.openAccount(a, crewId, { name: 'War chest', goal: null });
            const [fund, rent, gear, war] = view.accounts.map((x) => x.id);
            await hq.patchAccount(a, crewId, rent, { bills: true });
            return { crewId, fund, rent, gear, war };
        };
        const balances = (...accounts: string[]) => Promise.all(accounts.map((x) => bank.crewBalance(x)));

        it("is set by founders: the crew's open accounts but the primary, and priority ones need a goal", async () => {
            const { crewId, fund, rent, gear, war } = await crewWith();
            await assert.rejects(hq.setIncome(b, crewId, { priority: [rent], splits: [] }), /Founder rank runs the HQ/);
            await assert.rejects(hq.setIncome(a, crewId, { priority: [fund], splits: [] }), /Crew fund is the primary/);
            await assert.rejects(hq.setIncome(a, crewId, { priority: [war], splits: [] }), /War chest needs a goal/);
            const other = (await crews.create(c, { name: 'Static', tagline: '', runnerId: ids.c })).id;
            const theirs = (await hq.view(c, other)).accounts[0].id;
            await assert.rejects(hq.setIncome(a, crewId, { splits: [{ accountId: theirs, percent: 10 }] }), /open accounts/);
            const view = await hq.setIncome(a, crewId, { priority: [rent, gear], splits: [{ accountId: war, percent: 20 }] });
            assert.deepEqual(view.income, { priority: [rent, gear], splits: [{ accountId: war, percent: 20 }] });
            assert.deepEqual((await hq.view(b, crewId)).income, { priority: [], splits: [] });
            // Made the primary, it leaves the split; closed, the same
            assert.deepEqual((await hq.patchAccount(a, crewId, gear, { primary: true })).income, { priority: [rent], splits: [{ accountId: war, percent: 20 }] });
            assert.deepEqual((await hq.closeAccount(a, crewId, war)).income, { priority: [rent], splits: [] });
        });

        it("divides money put in, contributed and sent to the crew: priority to goals, percents of the rest, the primary the rest; into the rent account it's the contributor's share", async () => {
            const { crewId, fund, rent, gear, war } = await crewWith();
            await hq.setIncome(a, crewId, { priority: [rent, gear], splits: [{ accountId: war, percent: 50 }] });
            await hq.setRentShares(a, crewId, { shares: [{ runnerId: ids.b, mode: 'rest', value: null }] });
            const main = await open(b, 'b', 'Main', 5000);
            // 1,200 put in on the crew page with no account picked: the rent's 1,000, then 200 of the gear's 500
            let view = await hq.donate(b, crewId, { runnerId: ids.b, amount: 1200, accountId: main });
            assert.deepEqual(await balances(rent, gear, war, fund), [1000, 200, 0, 0]);
            assert.deepEqual(view.shares.map((x) => x.balance), [1000]);
            // Contributed from the bank page: the gear's last 300, then half of the 700 left to the war chest
            await money.move(b, ids.b, { from: { kind: 'account', id: main }, to: { kind: 'contribute', id: crewId }, amount: 1000, note: 'Dues' });
            assert.deepEqual(await balances(rent, gear, war, fund), [1000, 500, 350, 350]);
            assert.deepEqual((await history(b, 'b', { accountId: main })).entries.map((e) => e.note).slice(0, 2), ['Into Moxes: Dues', 'Into Moxes']);
            assert.equal((await bank.forRunner(b, ids.b)).crews[0].contributeRoom, 0);
            // Sent by someone outside the crew: the same split, and nothing of theirs counts as a share
            const theirs = await open(c, 'c', 'Main', 100);
            await money.send(c, ids.c, { accountId: theirs, to: { kind: 'crew', id: crewId }, amount: 100, note: 'For the drop' });
            assert.deepEqual(await balances(rent, gear, war, fund), [1000, 500, 400, 400]);
            await assert.rejects(money.move(c, ids.c, { from: { kind: 'account', id: theirs }, to: { kind: 'contribute', id: crewId }, amount: 1, note: '' }), /crew your runner is in/);
            await assert.rejects(money.move(b, ids.b, { from: { kind: 'contribute', id: crewId }, to: { kind: 'account', id: main }, amount: 1, note: '' }), /only goes to a crew as a whole/);
            // Nothing made or lost: 2,300 in, 2,300 across the accounts, and only b's part of the rent is tagged
            assert.equal(await bank.crewTotal(crewId), 2300);
            assert.equal(await balanceOf(main), 2800);
            assert.deepEqual((await prisma.crewFundEntry.findMany({ where: { accountId: rent } })).map((e) => e.shareRunnerId), [ids.b]);
        });

        it('takes gig pay split to the crew: in priority up to what its priority accounts need, as a percent through the split', async () => {
            const { crewId, fund, gear, war } = await crewWith();
            const main = await open(a, 'a', 'Main', 0);
            const gig = (amount: number) => prisma.$transaction((tx) => bank.depositGig(tx, { id: ids.a, handle: 'a', slug: 'a' }, amount, { kind: 'gig', note: 'Job' }));
            // The crew fills nothing first yet: a priority split to it takes nothing
            await bank.setSplits(a, { runnerId: ids.a, priority: [{ kind: 'contribute', id: crewId }], splits: [] });
            assert.equal((await bank.forRunner(a, ids.a)).crews[0].contributeRoom, null);
            await gig(100);
            assert.deepEqual([await balanceOf(main), await bank.crewTotal(crewId)], [100, 0]);
            await hq.setIncome(a, crewId, { priority: [gear], splits: [] });
            assert.deepEqual([(await bank.forRunner(a, ids.a)).crews[0].contributeRoom, (await bank.forRunner(a, ids.a)).priority], [500, [{ kind: 'contribute', id: crewId }]]);
            let paid = await gig(800);
            assert.deepEqual([await balanceOf(main), ...(await balances(gear, war, fund))], [400, 500, 0, 0]);
            assert.equal(paid?.label, 'Main (300eb), Moxes (500eb to Gear)');
            // As a percent: half of the pay, divided by the crew's split
            await hq.setIncome(a, crewId, { splits: [{ accountId: war, percent: 50 }] });
            await bank.setSplits(a, { runnerId: ids.a, splits: [{ to: { kind: 'contribute', id: crewId }, percent: 50 }] });
            paid = await gig(1000);
            assert.deepEqual([await balanceOf(main), ...(await balances(gear, war, fund))], [900, 500, 250, 250]);
            assert.equal(paid?.label, 'Main (500eb), Moxes (500eb: War chest 250eb, Crew fund 250eb)');
            assert.equal((await balanceOf(main)) + (await bank.crewTotal(crewId)), 100 + 800 + 1000);
        });

        it('shows founders an account that is hidden from members on their bank tab only when they pin it, and never members', async () => {
            const { crewId, fund } = await crewWith();
            const main = await open(a, 'a', 'Main', 1000);
            assert.deepEqual((await bank.forRunner(a, ids.a)).crews[0].accounts, []);
            await assert.rejects(hq.pin(b, crewId, fund, true), /Founder rank runs the HQ/);
            await hq.pin(a, crewId, fund, true);
            assert.deepEqual((await bank.forRunner(a, ids.a)).crews[0].accounts.map((x) => [x.name, x.pinned]), [['Crew fund', true]]);
            assert.deepEqual((await bank.forRunner(b, ids.b)).crews[0].accounts, []);
            await money.move(a, ids.a, { from: { kind: 'account', id: main }, to: { kind: 'crew', id: fund }, amount: 300, note: '' });
            await money.move(a, ids.a, { from: { kind: 'crew', id: fund }, to: { kind: 'account', id: main }, amount: 100, note: '' });
            assert.deepEqual([await balanceOf(main), await bank.crewBalance(fund)], [800, 200]);
            await hq.pin(a, crewId, fund, false);
            assert.deepEqual((await bank.forRunner(a, ids.a)).crews[0].accounts, []);
            // Shown to members, it's on everyone's bank tab, pinned or not
            await hq.patchAccount(a, crewId, fund, { shown: true });
            assert.deepEqual([(await bank.forRunner(a, ids.a)).crews[0].accounts.map((x) => x.name), (await bank.forRunner(b, ids.b)).crews[0].accounts.map((x) => x.name)], [['Crew fund'], ['Crew fund']]);
        });
    });

    describe("crews' accounts", () => {
        const crewOf = async () => {
            const crewId = (await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.a })).id;
            await crews.addMember(admin, crewId, ids.b);
            return crewId;
        };

        it('are opened, renamed, picked for money in and rent, and closed by founders, keeping one open', async () => {
            const crewId = await crewOf();
            let view = await hq.view(a, crewId);
            assert.deepEqual(view.accounts.map((x) => [x.name, x.primary, x.bills]), [['Crew fund', true, true]]);
            await assert.rejects(hq.openAccount(b, crewId, { name: 'Mine', goal: null }), /Founder rank runs the HQ/);
            view = await hq.openAccount(a, crewId, { name: 'Rent', goal: 2000 });
            const [fund, rent] = view.accounts;
            view = await hq.patchAccount(a, crewId, rent.id, { bills: true, name: 'Rent pot', shown: true });
            assert.deepEqual(view.accounts.map((x) => [x.name, x.primary, x.bills, x.goal]), [['Crew fund', true, false, null], ['Rent pot', false, true, 2000]]);

            const mine = await open(b, 'b', 'Main', 3000);
            await hq.donate(b, crewId, { runnerId: ids.b, amount: 1000, accountId: mine, crewAccountId: rent.id });
            await hq.donate(b, crewId, { runnerId: ids.b, amount: 500, accountId: mine });
            view = await hq.view(a, crewId);
            assert.deepEqual(view.accounts.map((x) => x.balance), [500, 1000]);
            assert.equal(view.fund.balance, 1500);
            assert.deepEqual(view.fund.entries.map((e) => e.account), ['Crew fund', 'Rent pot']);

            await assert.rejects(hq.moveBetween(b, crewId, { from: rent.id, to: fund.id, amount: 1, note: '' }), /Founder rank runs the HQ/);
            view = await hq.moveBetween(a, crewId, { from: rent.id, to: fund.id, amount: 400, note: 'Float' });
            assert.deepEqual(view.accounts.map((x) => x.balance), [900, 600]);
            await assert.rejects(hq.withdraw(b, crewId, { amount: 1, note: 'Mine', crewAccountId: fund.id }), /Members take money out to one of their own runners/);

            await assert.rejects(hq.closeAccount(a, crewId, rent.id), /Rent pot has 600eb/);
            await hq.moveBetween(a, crewId, { from: rent.id, to: fund.id, amount: 600, note: '' });
            view = await hq.closeAccount(a, crewId, rent.id);
            // The bills role comes back to the one left
            assert.deepEqual(view.accounts.map((x) => [x.name, x.balance, x.primary, x.bills]), [['Crew fund', 1500, true, true]]);
            await assert.rejects(hq.closeAccount(a, crewId, fund.id), /only account/);
        });

        it("pay the HQ's rent out of the bills account at the month start, less the crew's discount", async () => {
            const NOV = new Date('2026-11-15T20:00:00Z').getTime();
            const DEC = new Date('2026-12-01T20:00:00Z').getTime();
            const crewId = await crewOf();
            const discounts = new DiscountsService(prisma);
            await discounts.onModuleInit();
            const rentBank = new BankService(prisma, live, notify, discounts);
            const rentHq = new HqService(prisma, crews, new DowntimeService(prisma, notify, { get: () => '' } as never, {} as never, rentBank), library, notify, rentBank, undefined, undefined, discounts);
            await rentHq.details(a, crewId, { name: '', location: '', description: '', living: 'custom', customRent: 1000, customBeds: 2, customParking: null, imageId: null }, NOV);
            await discounts.set(admin, { target: { kind: 'crew', id: crewId }, discount: { rent: 25, lifestyle: 0 } });
            const fund = (await rentHq.view(a, crewId, NOV)).accounts[0];
            const rent = (await rentHq.openAccount(a, crewId, { name: 'Rent', goal: null }, NOV)).accounts[1];
            await rentHq.patchAccount(a, crewId, rent.id, { bills: true, shown: true }, NOV);
            await rentHq.patchAccount(a, crewId, fund.id, { shown: true }, NOV);
            const mine = await open(b, 'b', 'Main', 6000);
            await rentHq.donate(b, crewId, { runnerId: ids.b, amount: 5000, accountId: mine, crewAccountId: fund.id }, NOV);
            await rentHq.donate(b, crewId, { runnerId: ids.b, amount: 750, accountId: mine, crewAccountId: rent.id }, NOV);
            assert.deepEqual((await rentHq.view(a, crewId, NOV)).rent, { base: 1000, due: 750, discount: 25 });
            // The rent account saves up to the rent; the primary keeps its own goal, even while it pays the rent
            let accounts = (await rentHq.view(a, crewId, NOV)).accounts;
            assert.deepEqual(accounts.map((x) => [x.goal, x.goalFrom]), [[null, 'own'], [750, 'rent']]);
            await rentHq.patchAccount(a, crewId, fund.id, { bills: true }, NOV);
            accounts = (await rentHq.view(a, crewId, NOV)).accounts;
            assert.deepEqual(accounts.map((x) => [x.goal, x.goalFrom]), [[null, 'own'], [null, 'own']]);
            await rentHq.patchAccount(a, crewId, rent.id, { bills: true }, NOV);
            await rentHq.remind(DEC);
            const after = await rentHq.view(a, crewId, DEC);
            assert.ok(after.rentPaid);
            // Out of the bills account only, though the other had plenty
            assert.deepEqual(after.accounts.map((x) => x.balance), [5000, 0]);
        });

        it("show members only shown accounts and their own rent share, which takes money in (tagged) and never out", async () => {
            const crewId = await crewOf();
            await hq.details(a, crewId, { name: '', location: '', description: '', living: 'custom', customRent: 1000, customBeds: 2, customParking: null, imageId: null });
            const fund = (await hq.view(a, crewId)).accounts[0].id;
            const rent = (await hq.openAccount(a, crewId, { name: 'Rent', goal: null })).accounts[1].id;
            await hq.patchAccount(a, crewId, rent, { bills: true });
            await hq.setRentShares(a, crewId, { shares: [{ runnerId: ids.a, mode: 'rest', value: null }, { runnerId: ids.b, mode: 'rest', value: null }] });
            let theirs = (await bank.forRunner(b, ids.b)).crews[0];
            assert.deepEqual([theirs.accounts, theirs.rentShare], [[], { crewAccountId: rent, balance: 0, due: 500, owed: 0 }]);
            // Founders too see only shown accounts on their bank tab, and those they pin
            let mine = (await bank.forRunner(a, ids.a)).crews[0];
            assert.deepEqual([mine.accounts.map((x) => x.name), mine.rentShare?.due], [[], 500]);
            await hq.pin(a, crewId, rent, true);
            mine = (await bank.forRunner(a, ids.a)).crews[0];
            assert.deepEqual(mine.accounts.map((x) => [x.name, x.pinned]), [['Rent', true]]);
            assert.deepEqual((await hq.view(a, crewId)).accounts.map((x) => [x.name, x.pinned]), [['Crew fund', false], ['Rent', true]]);

            const main = await open(b, 'b', 'Main', 2000);
            const share = { kind: 'share' as const, id: rent };
            await money.move(b, ids.b, { from: { kind: 'account', id: main }, to: share, amount: 300, note: '' });
            await assert.rejects(money.move(b, ids.b, { from: share, to: { kind: 'account', id: main }, amount: 1, note: '' }), /only goes into a rent share/);
            await assert.rejects(money.move(c, ids.c, { from: { kind: 'account', id: await open(c, 'c') }, to: share, amount: 1, note: '' }), /Only Moxes's members pick/);
            // Into the rent account itself counts as their share too
            await money.move(b, ids.b, { from: { kind: 'account', id: main }, to: { kind: 'crew', id: rent }, amount: 100, note: '' });
            theirs = (await bank.forRunner(b, ids.b)).crews[0];
            assert.equal(theirs.rentShare?.balance, 400);
            assert.deepEqual((await prisma.crewFundEntry.findMany({ where: { accountId: rent } })).map((e) => e.shareRunnerId), [ids.b, ids.b]);
            // Their share's history, but not the rest of the hidden rent account's
            await hq.donate(a, crewId, { runnerId: ids.a, amount: 50, crewAccountId: rent });
            assert.deepEqual((await history(b, 'b', { crewAccountId: rent })).entries.map((e) => e.amount), [100, 300]);
            await assert.rejects(history(b, 'b', { crewAccountId: fund }), /No such crew account/);
        });

        it('fill a rent share with gig pay up to its part of the rent, and keep pay meant for a crew they left in the primary', async () => {
            const crewId = await crewOf();
            await hq.details(a, crewId, { name: '', location: '', description: '', living: 'custom', customRent: 1000, customBeds: 2, customParking: null, imageId: null });
            const fund = (await hq.view(a, crewId)).accounts[0].id;
            const rent = (await hq.openAccount(a, crewId, { name: 'Rent', goal: null })).accounts[1].id;
            await hq.patchAccount(a, crewId, rent, { bills: true });
            await hq.setRentShares(a, crewId, { shares: [{ runnerId: ids.b, mode: 'fixed', value: 400 }] });
            const main = await open(b, 'b', 'Main', 0);
            await assert.rejects(bank.setSplits(b, { runnerId: ids.b, splits: [{ to: { kind: 'share', id: fund }, percent: 10 }] }), /isn't a rent share b has/);
            await bank.setSplits(b, { runnerId: ids.b, priority: [{ kind: 'share', id: rent }], splits: [{ to: { kind: 'contribute', id: crewId }, percent: 10 }] });
            const gig = (amount: number) => prisma.$transaction((tx) => bank.depositGig(tx, { id: ids.b, handle: 'b', slug: 'b' }, amount, { kind: 'gig', note: 'Job' }));
            await gig(1000);
            // 400 to fill the share, 10% of the 600 left to the fund, the rest in the primary
            assert.deepEqual([(await bank.forRunner(b, ids.b)).crews[0].rentShare?.balance, await bank.crewBalance(fund), await balanceOf(main)], [400, 60, 540]);
            // Out of the crew: its part stays in the primary, and the share goes with it
            await crews.removeMember(admin, crewId, ids.b);
            assert.deepEqual([(await bank.forRunner(b, ids.b)).splits, (await bank.forRunner(b, ids.b)).priority], [[], []]);
            await gig(100);
            assert.deepEqual([await bank.crewBalance(rent), await bank.crewBalance(fund), await balanceOf(main)], [400, 60, 640]);
        });
    });
});
