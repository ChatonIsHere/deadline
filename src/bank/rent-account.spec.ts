import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { PrefsService } from '../auth/prefs.service';
import { CrewsService } from '../crews/crews.service';
import type { GigPostService } from '../discord/gig-post.service';
import type { MembersService } from '../discord/members.service';
import { NotifyService } from '../discord/notify.service';
import { GigsService } from '../gigs/gigs.service';
import type { LibraryService } from '../library/library.service';
import { adoptRunner, writeRunner } from '../properties/homes';
import { DowntimeService } from '../runners/downtime.service';
import { RunnersService } from '../runners/runners.service';
import { SharingService } from '../runners/sharing.service';
import type { SettingsService } from '../settings/settings.service';
import { CORE_ROLES, type Me, type RunnerInput } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import { emptyDb, prisma } from '../test-db';
import { BankService } from './bank.service';
import { BillsService } from './bills.service';
import { MoneyService } from './money.service';
import { WillService } from './will.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const a = person('a');
const b = person('b');
const players = [admin, a, b];
const members = {
    me: async (id: string) => players.find((p) => p.id === id) ?? null,
    member: (id: string) => ({ id, name: id, avatar: null }),
    isEdgerunner: () => true,
    isFixerRunner: () => false,
    admins: () => [],
    dm: async () => [],
} as unknown as MembersService;
const settings = { get: () => ({ guildId: '1', runnerRoles: CORE_ROLES, reminderHours: 8, confirmHours: 48 }) } as unknown as SettingsService;
const library = { exists: async () => true, pick: async () => null, refreshUsage: async () => {} } as unknown as LibraryService;
const posts = { sync: async () => ({ threadId: 'thread', overflowIds: [] }), askToConfirm: async () => {} } as unknown as GigPostService;
const input = (handle: string, living: string | null, lifestyle: string | null = null) =>
    ({ handle, slug: toSlug(handle), role: 'Solo', extraRoles: [], roleRanks: {}, imageId: null, artIds: [], tagline: null, living, lifestyle, customLiving: null, crewHomeId: null, fixerAlias: null, officeLocation: null, specialties: null, contact: null, bio: null }) as unknown as RunnerInput;

/** Well into January and February, everywhere */
const JAN = Date.UTC(2027, 0, 3);
const FEB = Date.UTC(2027, 1, 3);

describe('Rent accounts', () => {
    let bank: BankService;
    let downtime: DowntimeService;
    let sharing: SharingService;
    let runners: RunnersService;
    let money: MoneyService;
    let will: WillService;
    let bills: BillsService;
    /** Vex has a 6,000eb place for 3 and a 300eb lifestyle; Kit has a room in it for 2,000eb and a 300eb lifestyle */
    let vex: string;
    let kit: string;
    let room: string;
    /** Their primary accounts */
    let vexMain: string;
    let kitMain: string;

    const balance = (id: string) => bank.balance(id);
    const rent = async (user: Me, id: string) => (await bank.forRunner(user, id)).rent;
    const mine = async (id: string) => (await rent(admin, id))!.people.find((p) => p.runner.id === id)!.balance;
    const openRent = async () => (await bank.openRent(a, vex, { name: 'Apartment rent' })).rent!.account!.id;
    const month = (id: string, m: string) => prisma.downtimeEntry.findFirstOrThrow({ where: { runnerId: id, month: m, kind: 'monthly' } });

    beforeEach(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        (notify as unknown as { send: () => Promise<string[]> }).send = async () => [];
        bank = new BankService(prisma, { toUsers: () => {} } as never, notify);
        downtime = new DowntimeService(prisma, notify, { get: () => '' } as never, {} as never, bank);
        sharing = new SharingService(prisma, downtime);
        const gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify);
        will = new WillService(prisma, bank);
        runners = new RunnersService(prisma, members, settings, library, gigs, new CrewsService(prisma, members, gigs, notify, library), downtime, sharing);
        money = new MoneyService(bank, {} as never, {} as never, prisma);
        bills = new BillsService(prisma, bank, { active: async () => [] } as never);
        vex = (await runners.create(a, input('Vex', 'middle-3', 'low'))).id;
        kit = (await runners.create(b, input('Kit', null, 'low'))).id;
        room = (await sharing.offer(a, vex, { runnerId: kit, mode: 'fixed', value: 2000 })).home!.rooms[0].id;
        await sharing.accept(b, room, kit);
        // Their first months aren't what's tested
        await prisma.downtimeEntry.deleteMany();
        await prisma.runner.updateMany({ data: { downtimeGrantedFor: '2026-12' } });
        vexMain = (await bank.open(a, { runnerId: vex, name: 'Main', opening: 10_000 })).accounts[0].id;
        kitMain = (await bank.open(b, { runnerId: kit, name: 'Main', opening: 5000 })).accounts[0].id;
    });
    after(() => prisma.$disconnect());

    it('charges everyone as before without one', async () => {
        await downtime.run(JAN);
        assert.deepEqual([await balance(vexMain), await balance(kitMain)], [10_000 - 4300, 5000 - 2300]);
        const e = await month(kit, '2027-01');
        assert.deepEqual([e.rent, e.rentPart, e.payments, e.paidAccountId], [2300, null, null, kitMain]);
    });

    it("pays each share out of that runner's own money, and carries over what's extra", async () => {
        const id = await openRent();
        await bank.payRent(a, vex, { accountId: vexMain, amount: 5000 });
        await bank.payRent(b, kit, { accountId: kitMain, amount: 2000 });
        const view = (await rent(b, kit))!;
        assert.deepEqual([view.due, view.account?.balance, view.canManage, view.people.map((p) => [p.runner.handle, p.balance, p.due])], [6000, 7000, false, [['Vex', 5000, 4000], ['Kit', 2000, 2000]]]);
        await downtime.run(JAN);
        assert.deepEqual([await balance(id), await mine(vex), await mine(kit)], [1000, 1000, 0]);
        // The lifestyle came out of their own accounts
        assert.deepEqual([await balance(vexMain), await balance(kitMain)], [4700, 2700]);
        const e = await month(kit, '2027-01');
        assert.deepEqual([e.rent, e.rentPart, !!e.paidAt], [2300, 2000, true]);
        assert.equal((await downtime.month(b, kit, '2027-01')).start!.bill!.paidFrom, 'Apartment rent and Main');
    });

    it("never pays a share with someone else's money: a short one comes out of their primary, or they owe it", async () => {
        const id = await openRent();
        await bank.payRent(a, vex, { accountId: vexMain, amount: 9000 });
        await bank.payRent(b, kit, { accountId: kitMain, amount: 1500 });
        await downtime.run(JAN);
        // All of Kit's share came out of the primary, and none of the part paid in
        assert.deepEqual([await mine(kit), await balance(kitMain), await mine(vex)], [1500, 5000 - 1500 - 2000 - 300, 5000]);
        await downtime.run(FEB);
        // 1,200 left: enough for the lifestyle, not the rent
        assert.deepEqual([await balance(kitMain), await mine(kit), await mine(vex), await balance(id)], [900, 1500, 1000, 2500]);
        assert.deepEqual((await bank.forRunner(b, kit)).owed.map((o) => [o.month, o.amount, o.rent]), [['2027-02', 2000, 2000]]);
        assert.equal((await rent(a, vex))!.people[1].owed, 2000);
        const row = (await bills.view(admin, '2027-02', FEB)).rows.find((r) => r.who.slug === 'kit')!;
        assert.deepEqual([row.due, row.paid, row.status], [2300, 300, 'late']);
        // Paid later out of the rent account, once their own money there covers it
        await assert.rejects(downtime.payBill(b, kit, { month: '2027-02', accountId: id }, FEB), /1,500eb/);
        await bank.payRent(b, kit, { accountId: kitMain, amount: 500 });
        await downtime.payBill(b, kit, { month: '2027-02', accountId: id }, FEB);
        assert.deepEqual([(await bank.forRunner(b, kit)).owed, await mine(kit), await mine(vex)], [[], 0, 1000]);
    });

    it('pays an owed month in two goes, once each', async () => {
        const id = await openRent();
        await prisma.bankEntry.create({ data: { accountId: kitMain, amount: -5000, kind: 'admin' } });
        await downtime.run(JAN);
        assert.equal((await bank.forRunner(b, kit)).owed[0].amount, 2300);
        await prisma.bankEntry.create({ data: { accountId: kitMain, amount: 3000, kind: 'admin' } });
        await bank.payRent(b, kit, { accountId: kitMain, amount: 2000 });
        await downtime.payBill(b, kit, { month: '2027-01', accountId: id }, JAN);
        assert.deepEqual((await bank.forRunner(b, kit)).owed.map((o) => [o.amount, o.rent]), [[300, 0]]);
        await assert.rejects(downtime.payBill(b, kit, { month: '2027-01', accountId: id }, JAN), /is paid/);
        await downtime.payBill(b, kit, { month: '2027-01', accountId: kitMain }, JAN);
        assert.deepEqual([(await bank.forRunner(b, kit)).owed, await balance(kitMain)], [[], 700]);
        await assert.rejects(downtime.payBill(b, kit, { month: '2027-01', accountId: kitMain }, JAN), /paid already/);
    });

    it('lets whoever has the place pay in for the others, and nobody else', async () => {
        await openRent();
        await bank.payRent(a, vex, { accountId: vexMain, amount: 300, forId: kit });
        assert.deepEqual([await mine(vex), await mine(kit)], [0, 300]);
        await assert.rejects(bank.payRent(b, kit, { accountId: kitMain, amount: 300, forId: vex }), /Only whoever has the place/);
        await assert.rejects(bank.renameRent(b, vex, 'Mine now'), /Forbidden/);
        await assert.rejects(bank.closeRent(b, vex), /Forbidden/);
        // Nobody else sees it, or pays with it
        const stranger = (await runners.create(b, input('Zed', 'middle-3'))).id;
        const zedMain = (await bank.open(b, { runnerId: stranger, name: 'Main', opening: 100 })).accounts[0].id;
        await assert.rejects(bank.payRent(b, stranger, { accountId: zedMain, amount: 50 }), /no rent account/);
        const id = (await rent(b, kit))!.account!.id;
        await assert.rejects(bank.spend(b, id, { amount: 1, note: 'x', asRunnerId: kit }), /No such account/);
        await assert.rejects(bank.payingFrom(a, vex, id), /doesn't hold/);
        await assert.rejects(bank.history(b, stranger, { page: 1, size: 15, accountId: id }), /No such account/);
        assert.equal((await bank.history(b, kit, { page: 1, size: 15, accountId: id })).total, 1);
        await assert.rejects(bank.adjust(admin, id, { amount: 5, note: 'x' }, vex), /rent account/);
    });

    it('takes your own money back out, and no more than that', async () => {
        const id = await openRent();
        await bank.payRent(a, vex, { accountId: vexMain, amount: 1000 });
        await money.move(b, kit, { from: { kind: 'account', id: kitMain }, to: { kind: 'rent', id }, amount: 700, note: '' });
        await assert.rejects(money.move(b, kit, { from: { kind: 'rent', id }, to: { kind: 'account', id: kitMain }, amount: 701, note: '' }), /700eb/);
        await money.move(b, kit, { from: { kind: 'rent', id }, to: { kind: 'account', id: kitMain }, amount: 700, note: '' });
        assert.deepEqual([await balance(kitMain), await balance(id)], [5000, 1000]);
    });

    it("gives them back what's theirs when they move out, and everyone when it closes or the place goes", async () => {
        const id = await openRent();
        await bank.payRent(b, kit, { accountId: kitMain, amount: 1500 });
        await bank.payRent(a, vex, { accountId: vexMain, amount: 800 });
        await sharing.leave(b, room, kit);
        assert.deepEqual([await balance(kitMain), await balance(id), await rent(b, kit)], [5000, 800, null]);
        // The money that came back is in their history, with what went in
        assert.ok((await bank.history(b, kit, { page: 1, size: 15 })).entries.some((e) => /Back from Apartment rent/.test(e.note ?? '')));
        await bank.closeRent(a, vex);
        assert.deepEqual([await balance(vexMain), (await rent(a, vex))!.account], [10_000, null]);
        await openRent();
        await bank.payRent(a, vex, { accountId: vexMain, amount: 500 });
        await runners.setLiving(admin, vex, { living: null, lifestyle: null, customLiving: null, crewHomeId: null } as never);
        assert.equal(await balance(vexMain), 10_000);
        assert.equal(await prisma.bankAccount.count({ where: { closedAt: null, name: 'Apartment rent' } }), 0);
    });

    it('gives everyone theirs back when its main renter dies or is deleted', async () => {
        await openRent();
        await bank.payRent(b, kit, { accountId: kitMain, amount: 1500 });
        await bank.payRent(a, vex, { accountId: vexMain, amount: 800 });
        assert.equal((await will.view(a, vex)).estate, 10_000);
        await will.hold(vex, a);
        await runners.retire(a, vex, { status: 'dead', obituary: 'Gone.' } as never);
        assert.deepEqual([await balance(kitMain), await balance(vexMain)], [5000, 10_000]);
        assert.equal(await prisma.bankAccount.count({ where: { rentForId: { not: null } } }), 0);
    });

    it('gives a skipped month back where it came from', async () => {
        await openRent();
        await bank.payRent(b, kit, { accountId: kitMain, amount: 2000 });
        await downtime.run(JAN);
        await downtime.skip(b, kit, undefined, JAN);
        assert.deepEqual([await mine(kit), await balance(kitMain)], [2000, 3000]);
        const e = await month(kit, '2027-01');
        assert.deepEqual([e.rent, e.rentPart, e.payments, e.paidAt], [0, null, null, null]);
    });

    it('turns an account they hold into it, and shares out what was in it', async () => {
        const old = (await bank.open(a, { runnerId: vex, name: 'Apartment Bills', opening: 0 })).accounts.find((x) => x.name === 'Apartment Bills')!.id;
        await bank.adjust(admin, old, { amount: 3300, note: 'Test money' }, vex);
        await bank.invite(a, old, vex, kit);
        await bank.answer(b, old, kit, true);
        await bank.setBills(b, old, kit, true);
        await bank.setSplits(b, { runnerId: kit, splits: [{ to: { kind: 'account', id: old }, percent: 20 }] });
        const zed = (await runners.create(b, input('Zed', null))).id;
        await assert.rejects(bank.openRent(a, vex, { name: 'Rent', accountId: old, shares: [{ runnerId: vex, amount: 3000 }] }), /3,300eb/);
        await assert.rejects(bank.openRent(a, vex, { name: 'Rent', accountId: old, shares: [{ runnerId: zed, amount: 3300 }] }), /people living there/);
        // Zed holds it and lives elsewhere: turning it into this one would take it off them
        await bank.open(b, { runnerId: zed, name: 'Main', opening: 0 });
        await bank.invite(a, old, vex, zed);
        await bank.answer(b, old, zed, true);
        await assert.rejects(bank.openRent(a, vex, { name: 'Rent', accountId: old, shares: [{ runnerId: vex, amount: 3300 }] }), /doesn't live there/);
        await bank.leave(b, old, zed);
        await assert.rejects(bank.openRent(b, vex, { name: 'Rent', accountId: old, shares: [] }), /Forbidden/);
        await bank.openRent(a, vex, { name: 'Rent', accountId: old, shares: [{ runnerId: vex, amount: 1300 }, { runnerId: kit, amount: 2000 }] });
        await assert.rejects(bank.openRent(a, vex, { name: 'Again' }), /already/);
        assert.deepEqual([await balance(old), await mine(vex), await mine(kit)], [3300, 1300, 2000]);
        const view = await bank.forRunner(b, kit);
        assert.deepEqual([view.accounts.map((x) => x.name), view.splits], [['Main'], [{ to: { kind: 'rent', id: old }, percent: 20 }]]);
        // Only the money shared out, not what the account was before
        assert.equal((await bank.history(b, kit, { page: 1, size: 15, accountId: old })).total, 2);
    });

    it("sends gig pay to their own share, up to their part of the rent, and leaves it out of the bills account's goal", async () => {
        const id = await openRent();
        await bank.setSplits(b, { runnerId: kit, priority: [{ kind: 'rent', id }], splits: [] });
        await assert.rejects(bank.setSplits(b, { runnerId: kit, priority: [{ kind: 'rent', id: kitMain }], splits: [] }), /rent account/);
        const runner = await prisma.runner.findUniqueOrThrow({ where: { id: kit } });
        const done = await prisma.$transaction((tx) => bank.depositGig(tx, runner, 2500, { kind: 'gig', note: 'A job' }));
        assert.match(done!.label, /Apartment rent \(2,000eb\)/);
        assert.deepEqual([await mine(kit), await mine(vex), await balance(kitMain)], [2000, 0, 5500]);
        await bank.setBills(b, kitMain, kit, true);
        assert.equal((await bank.forRunner(b, kit)).accounts[0].goal, 300);
    });

    describe('in a place they own', () => {
        beforeEach(async () => {
            await prisma.$transaction(async (tx) => {
                const home = await adoptRunner(tx, vex);
                await tx.property.update({ where: { id: home!.id }, data: { owned: true } });
                await tx.runnerRoom.updateMany({ data: { mode: 'rest', value: null } });
                await writeRunner(tx, vex);
            });
        });

        it("charges a tenant once they've agreed, and it goes to the owner", async () => {
            assert.equal(await rent(a, vex), null);
            await assert.rejects(sharing.change(a, vex, room, { name: 'Bedroom 2', mode: 'percent', value: 10 }), /bought/);
            await sharing.change(a, vex, room, { name: 'Bedroom 2', mode: 'fixed', value: 700 });
            assert.equal(await rent(a, vex), null);
            await sharing.accept(b, room, kit);
            const view = (await rent(a, vex))!;
            assert.deepEqual([view.owned, view.due, view.people.map((p) => p.due)], [true, 700, [0, 700]]);
            // Without a rent account it comes out of theirs
            await downtime.run(JAN);
            assert.deepEqual([await balance(vexMain), await balance(kitMain)], [10_000 - 300 + 700, 5000 - 1000]);
            // Skipping gives back the rest, not what's the owner's
            await downtime.skip(b, kit, undefined, JAN);
            assert.deepEqual([await balance(vexMain), await balance(kitMain)], [10_400, 4300]);
            // With one, out of their money there
            await openRent();
            await bank.payRent(b, kit, { accountId: kitMain, amount: 1000 });
            await downtime.run(FEB);
            assert.deepEqual([await mine(kit), await balance(vexMain), await balance(kitMain)], [300, 10_400 - 300 + 700, 3000]);
        });

        it("pays the owner once a short tenant settles it, and never charges the owner for it", async () => {
            await sharing.change(a, vex, room, { name: 'Bedroom 2', mode: 'fixed', value: 700 });
            await sharing.accept(b, room, kit);
            await prisma.bankEntry.create({ data: { accountId: kitMain, amount: -4500, kind: 'admin' } });
            await downtime.run(JAN);
            assert.deepEqual([await balance(vexMain), await balance(kitMain)], [9700, 200]);
            await prisma.bankEntry.create({ data: { accountId: kitMain, amount: 800, kind: 'admin' } });
            await downtime.payBill(b, kit, { month: '2027-01', accountId: kitMain }, JAN);
            assert.deepEqual([await balance(vexMain), await balance(kitMain)], [10_400, 300]);
            // Changing nothing about where they live keeps what's charged
            await runners.setLiving(a, vex, { ...(await runners.get(a, vex)).downtime!, lifestyle: 'middle' } as never);
            assert.equal((await rent(b, kit))!.due, 700);
        });
    });
});
