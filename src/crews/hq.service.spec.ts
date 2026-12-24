import { emptyDb, prisma } from '../test-db';
import { BankService } from '../bank/bank.service';
import type { LiveService } from '../live/live.service';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it, mock } from 'node:test';
import type { Client } from 'discord.js';
import { PrefsService } from '../auth/prefs.service';
import type { EmojiService } from '../discord/emoji.service';
import type { GigPostService } from '../discord/gig-post.service';
import type { MembersService } from '../discord/members.service';
import { NotifyService } from '../discord/notify.service';
import { GigsService } from '../gigs/gigs.service';
import type { LibraryService } from '../library/library.service';
import { DowntimeService } from '../runners/downtime.service';
import type { SettingsService } from '../settings/settings.service';
import type { Me } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import { CrewsService } from './crews.service';

import { HqService } from './hq.service';
import { perksOf } from './hq-perks';
import { livingFor } from '../shared/downtime';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const [a, b] = [person('a'), person('b')];

/** Mid-November in Night City, and just after noon on 1 December there (UTC-8). */
const OCT = new Date('2026-10-15T20:00:00Z').getTime();
const NOV = new Date('2026-11-15T20:00:00Z').getTime();
const DEC = new Date('2026-12-01T20:05:00Z').getTime();

/** Runs with the clock at `now`, for what reads the time itself (the crew page's rent warning). */
async function at<T>(now: number, run: () => Promise<T>): Promise<T> {
    mock.timers.enable({ apis: ['Date'], now });
    try {
        return await run();
    } finally {
        mock.timers.reset();
    }
}

let dms: { kind: string; users: string[]; title?: string }[] = [];
const members = { member: (id: string) => ({ id, name: id, avatar: null }), isEdgerunner: () => true, isFixerRunner: () => false, admins: () => [], dm: async () => [] } as unknown as MembersService;
const posts = { sync: async () => ({ threadId: 'thread', overflowIds: [] }) } as unknown as GigPostService;
const settings = { get: () => ({ guildId: '1', reminderHours: 8, confirmHours: 48 }) } as unknown as SettingsService;
const library = { exists: async () => true, pick: async () => null, refreshUsage: async () => {} } as unknown as LibraryService;
const emoji = { get: () => '' } as unknown as EmojiService;

describe('HqService', () => {
    let crews: CrewsService;
    let hq: HqService;
    let downtime: DowntimeService;
    let crewId: string;
    let ids: Record<string, string>;

    const addRunner = async (ownerId: string, handle: string, data: object = {}) =>
        (ids[handle] = (await prisma.runner.create({ data: { ownerId, handle, role: 'Solo', slug: toSlug(handle), ...data } })).id);
    const giveIp = (amount: number) => prisma.crewHqEntry.create({ data: { crewId, amount, byName: 'admin' } });
    const balance = async () => (await crews.get(crewId)).hqIp;

    beforeEach(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        (notify as unknown as { send: (kind: string, users: string[], message?: { embeds?: { title?: string }[] }) => Promise<string[]> }).send = async (kind, users, message) => {
            dms.push({ kind, users, ...(message?.embeds?.[0]?.title && { title: message.embeds[0].title }) });
            return users;
        };
        const gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify);
        crews = new CrewsService(prisma, members, gigs, notify, library);
        const bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        downtime = new DowntimeService(prisma, notify, emoji, { isReady: () => true } as unknown as Client, bank);
        hq = new HqService(prisma, crews, downtime, library, notify, bank);
        dms = [];
        ids = {};
        await addRunner('a', 'Ace', { living: 'low-1', lifestyle: 'low', downtimeGrantedFor: '2026-11' });
        await addRunner('b', 'Bix', { role: 'Nomad', living: 'low-1', lifestyle: 'middle', downtimeGrantedFor: '2026-11' });
        crewId = (await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.Ace })).id;
        await crews.addMember(admin, crewId, ids.Bix);
    });

    after(() => prisma.$disconnect());

    describe('Improvements', () => {
        // An empty shell of a place: Improvements go in rooms
        beforeEach(() => prisma.crew.update({ where: { id: crewId }, data: { hqLiving: 'custom', hqRent: 0 } }));

        it('takes HQ IP once, from founders only, and the Garage brings its groundcar', async () => {
            await giveIp(100);
            await assert.rejects(hq.buy(b, crewId, 'garage', { level: 0 }), /Only the Founder rank runs the HQ/);
            const view = await hq.buy(a, crewId, 'garage', { level: 0 });
            assert.deepEqual(
                view.improvements.map((i) => [i.key, i.upgrades]),
                [['garage', 0]],
            );
            assert.deepEqual(
                view.vehicles.map((v) => [v.name, v.garage]),
                [['Compact Groundcar', true]],
            );
            assert.equal(await balance(), 60);
            // The same click twice
            await assert.rejects(hq.buy(a, crewId, 'garage', { level: 0 }), /already at that/);
            await hq.buy(a, crewId, 'garage', { level: 1 });
            await assert.rejects(hq.buy(a, crewId, 'garage', { level: 2 }), /can't be Upgraded any further/);
            await assert.rejects(hq.buy(a, crewId, 'medbay', { level: 0 }), /Moxes has 20 HQ IP/);
            const log = (await crews.get(crewId)).hqLog.map((e) => [e.amount, e.note]);
            assert.deepEqual(log.slice(0, 2), [
                [-40, 'HQ: Garage Upgrade'],
                [-40, 'HQ: Garage'],
            ]);
        });

        it("keeps the Garage's groundcar until it's destroyed, and the Garage goes with it", async () => {
            await giveIp(40);
            const { vehicles } = await hq.buy(a, crewId, 'garage', { level: 0 });
            // It comes with the book's stats
            const car = vehicles[0];
            assert.deepEqual([car.name, car.category, car.type, car.sdp, car.sp, car.seats, car.combatSpeed, car.topSpeed, car.photos], ['Compact Groundcar', 'Compact Groundcar', 'land', 50, null, 4, 20, 100, []]);
            const gone = await hq.destroyGarage(a, crewId);
            assert.deepEqual([gone.improvements, gone.vehicles], [[], []]);
            assert.equal(await balance(), 0);
        });

        it('only sells what someone in the crew can use', async () => {
            await giveIp(200);
            // Ace is a Solo and Bix a Nomad: no Lawman, Media or Netrunner
            await assert.rejects(hq.buy(a, crewId, 'evidence-wall', { level: 0 }), /Nobody in Moxes can use the Evidence Wall: it's for Lawmen and Medias/);
            await hq.buy(a, crewId, 'server-room', { level: 0 });
            await assert.rejects(hq.buy(a, crewId, 'server-room', { level: 1 }), /Server Room Upgrade: it's for Netrunners/);
            // Three cells help anyone, Lawman or not
            await hq.buy(a, crewId, 'lockup', { level: 0 });
            await hq.buy(a, crewId, 'lockup', { level: 1 });
            assert.equal(await balance(), 80);
        });

        it('stops all buying while an upgraded Workstation is lost', async () => {
            await giveIp(200);
            await prisma.runner.update({ where: { id: ids.Ace }, data: { extraRoles: ['Exec'] } });
            await hq.buy(a, crewId, 'workstation', { level: 0, note: 'Hiro' });
            await assert.rejects(hq.improvement(a, crewId, 'workstation', { lost: true }), /Only an upgraded Workstation/);
            await hq.buy(a, crewId, 'workstation', { level: 1 });
            await hq.improvement(a, crewId, 'workstation', { lost: true });
            await assert.rejects(hq.buy(a, crewId, 'medbay', { level: 0 }), /Restore it/);
            await hq.improvement(a, crewId, 'workstation', { lost: false });
            await hq.buy(a, crewId, 'medbay', { level: 0 });
        });

        it('only shows the HQ to the crew and admins', async () => {
            await assert.rejects(hq.view(person('c'), crewId), /Only the crew/);
            await hq.view(b, crewId);
            await hq.view(admin, crewId);
        });
    });

    describe('rent', () => {
        it('comes from the place, one category cheaper with Rent Reduction, and is marked paid each month', async () => {
            await giveIp(200);
            await assert.rejects(hq.buy(a, crewId, 'rent-reduction', { level: 0 }), /needs an HQ with rent/);
            let view = await hq.details(a, crewId, { name: 'The Den', location: 'Watson', description: '', living: 'low-2', customRent: null, customBeds: null, customParking: null, imageId: null }, OCT);
            assert.deepEqual([view.rent, view.beds, view.rentPaid, view.rentFrom], [{ base: 1500, due: 1500, discount: 0 }, 2, true, '2026-11']);
            assert.equal((await hq.view(a, crewId, NOV)).rentPaid, false);
            assert.equal((await at(NOV, () => crews.get(crewId))).rentOverdue, true);

            view = await hq.buy(a, crewId, 'rent-reduction', { level: 0 }, NOV);
            assert.deepEqual(view.rent, { base: 1500, due: 1000, discount: 0 });
            // Each Upgrade is a bed, up to double what the place had
            await hq.buy(a, crewId, 'rent-reduction', { level: 1 }, NOV);
            view = await hq.buy(a, crewId, 'rent-reduction', { level: 2 }, NOV);
            assert.equal(view.beds, 4);
            await assert.rejects(hq.buy(a, crewId, 'rent-reduction', { level: 3 }, NOV), /already doubled/);

            await assert.rejects(hq.payRent(b, crewId, { fromFund: false }, NOV));
            view = await hq.payRent(a, crewId, { fromFund: false }, NOV);
            assert.deepEqual([view.rentPaid, view.payments[0].amount], [true, 1000]);
            await assert.rejects(hq.payRent(a, crewId, { fromFund: false }, NOV), /already paid/);
            assert.equal((await at(NOV, () => crews.get(crewId))).rentOverdue, false);
        });

        it('starts the month after the HQ is given rent, and over again if it is cleared and set again', async () => {
            const den = { name: 'The Den', location: '', description: '', living: 'custom' as const, customRent: 600, customBeds: 2, customParking: null, imageId: null };
            let view = await hq.details(a, crewId, den, NOV);
            assert.deepEqual([view.rentPaid, view.rentFrom], [true, '2026-12']);
            assert.equal((await at(NOV, () => crews.get(crewId))).rentOverdue, false);
            await assert.rejects(hq.payRent(a, crewId, { fromFund: false }, NOV), /starts in December/);
            // A new place or rent doesn't move it
            view = await hq.details(a, crewId, { ...den, customRent: 900 }, NOV);
            assert.equal(view.rentFrom, '2026-12');
            assert.equal((await hq.view(a, crewId, DEC)).rentPaid, false);
            assert.equal((await at(DEC, () => crews.get(crewId))).rentOverdue, true);
            // No rent, then rent again: next month
            await hq.details(a, crewId, { ...den, living: null, customRent: null, customBeds: null }, DEC);
            view = await hq.details(a, crewId, den, DEC);
            assert.deepEqual([view.rentPaid, view.rentFrom], [true, '2027-01']);
        });

        it('reminds founders once at the turn of the Night City month, unless it is paid', async () => {
            await hq.details(a, crewId, { name: '', location: '', description: '', living: 'custom', customRent: 600, customBeds: 2, customParking: null, imageId: null }, NOV);
            await hq.remind(NOV);
            assert.equal(dms.length, 0);
            await hq.remind(DEC);
            await hq.remind(DEC);
            assert.deepEqual(dms, [{ kind: 'crewRent', users: ['a'], title: 'Rent due // December' }]);
        });
    });

    describe('crew fund', () => {
        const JAN = new Date('2027-01-01T20:05:00Z').getTime();
        const rent600 = { name: '', location: '', description: '', living: 'custom' as const, customRent: 600, customBeds: 2, customParking: null, imageId: null };

        it('takes money from any member, as their runner, and pays rent from it when a founder asks', async () => {
            await hq.details(a, crewId, rent600, OCT);
            await assert.rejects(hq.donate(b, crewId, { runnerId: ids.Ace, amount: 100 }), /members put money in its accounts/);
            await assert.rejects(hq.donate(person('c'), crewId, { runnerId: ids.Bix, amount: 100 }), /members put money in its accounts/);
            await hq.donate(b, crewId, { runnerId: ids.Bix, amount: 400 }, NOV);
            let view = await hq.donate(a, crewId, { runnerId: ids.Ace, amount: 100 }, NOV);
            assert.deepEqual([view.fund.balance, view.fund.entries.map((e) => [e.amount, e.by])], [500, [[100, '@ace'], [400, '@bix']]]);
            await assert.rejects(hq.payRent(a, crewId, { fromFund: true }, NOV), /crew fund has 500eb. The rent is 600eb/i);
            await hq.donate(b, crewId, { runnerId: ids.Bix, amount: 200 }, NOV);
            await assert.rejects(hq.payRent(b, crewId, { fromFund: true }, NOV));
            view = await hq.payRent(a, crewId, { fromFund: true }, NOV);
            assert.deepEqual([view.rentPaid, view.fund.balance, view.fund.entries[0].amount, view.fund.entries[0].note], [true, 100, -600, 'Rent, November']);
            await assert.rejects(hq.payRent(a, crewId, { fromFund: true }, NOV), /already paid/);
            assert.equal((await hq.view(a, crewId, NOV)).fund.balance, 100);
            // Only founders take money out, and only what's there
            await assert.rejects(hq.withdraw(b, crewId, { amount: 50, note: 'Ammo' }), /Members take money out to one of their own runners/);
            await assert.rejects(hq.withdraw(b, crewId, { amount: 50, note: 'Ammo', toRunnerId: ids.Bix }), /isn't one of the crew's open accounts/);
            await assert.rejects(hq.withdraw(a, crewId, { amount: 150, note: 'Ammo' }), /crew fund has 100eb/i);
            view = await hq.withdraw(a, crewId, { amount: 60, note: 'Ammo' }, NOV);
            assert.deepEqual([view.fund.balance, view.fund.entries[0].amount, view.fund.entries[0].note], [40, -60, 'Ammo']);
        });

        it('asks for rent on places a crew has without an HQ', async () => {
            await prisma.crew.update({ where: { id: crewId }, data: { hqLiving: null, hqOtherRent: 500 } });
            await hq.donate(b, crewId, { runnerId: ids.Bix, amount: 700 }, NOV);
            await hq.remind(DEC);
            assert.equal((await hq.view(a, crewId, DEC)).fund.balance, 200);
            assert.deepEqual(dms.map((d) => d.kind), ['crewRent']);
        });

        it('keeps the rent account open while anyone is ahead or behind on their share', async () => {
            const rent = (await hq.openAccount(a, crewId, { name: 'Rent', goal: null })).accounts[1];
            await prisma.crewAccount.updateMany({ where: { crewId }, data: { bills: false } });
            await prisma.crewAccount.update({ where: { id: rent.id }, data: { bills: true } });
            const share = await prisma.crewRentShare.create({ data: { crewAccountId: rent.id, runnerId: ids.Bix, mode: 'rest' } });
            await prisma.crewFundEntry.create({ data: { crewId, accountId: rent.id, amount: 150, shareRunnerId: ids.Bix } });
            await assert.rejects(hq.closeAccount(admin, crewId, rent.id), /Bix is 150eb ahead/);
            await prisma.crewFundEntry.create({ data: { crewId, accountId: rent.id, amount: -200, shareRunnerId: ids.Bix } });
            await assert.rejects(hq.closeAccount(admin, crewId, rent.id), /Bix is 50eb behind/);
            await prisma.crewFundEntry.create({ data: { crewId, accountId: rent.id, amount: 50, shareRunnerId: ids.Bix } });
            await prisma.crewRentShare.update({ where: { id: share.id }, data: { room: 'Den' } });
            await prisma.runner.update({ where: { id: ids.Bix }, data: { crewRoomId: share.id } });
            await assert.rejects(hq.closeAccount(admin, crewId, rent.id), /Bix lives in a room/);
            await prisma.runner.update({ where: { id: ids.Bix }, data: { crewRoomId: null } });
            await hq.closeAccount(admin, crewId, rent.id);
            assert.ok((await prisma.crewAccount.findUniqueOrThrow({ where: { id: rent.id } })).closedAt);
        });

        it('pays the rent on the 1st when the fund covers it, and says so; otherwise says it is due', async () => {
            await hq.details(a, crewId, rent600, NOV);
            await hq.donate(b, crewId, { runnerId: ids.Bix, amount: 700 }, NOV);
            await hq.remind(DEC);
            let view = await hq.view(a, crewId, DEC);
            assert.deepEqual([view.rentPaid, view.fund.balance, view.payments[0].by], [true, 100, 'Crew fund']);
            await hq.remind(JAN);
            view = await hq.view(a, crewId, JAN);
            assert.deepEqual([view.rentPaid, view.fund.balance], [false, 100]);
            assert.deepEqual(
                dms.map((d) => d.title),
                ['Rent paid // December', 'Rent due // January'],
            );
        });
    });

    describe('rent shares, and what members see and take', () => {
        const rent10k = { name: '', location: '', description: '', living: 'custom' as const, customRent: 10_000, customBeds: 4, customParking: null, imageId: null };
        const rest = (runnerId: string) => ({ runnerId, mode: 'rest' as const, value: null });
        const [c, d] = [person('c'), person('d')];

        /** A crew of four (Ace founding) with a 10,000eb rent and a rent account apart from the primary. */
        async function fourWithRent() {
            await addRunner('c', 'Cy');
            await addRunner('d', 'Dee');
            await crews.addMember(admin, crewId, ids.Cy);
            await crews.addMember(admin, crewId, ids.Dee);
            await hq.details(a, crewId, rent10k, OCT);
            const rent = (await hq.openAccount(a, crewId, { name: 'Rent', goal: null })).accounts[1];
            await hq.patchAccount(a, crewId, rent.id, { bills: true });
            return rent.id;
        }

        it('shows members only the accounts founders show them, with a weekly limit only while shown', async () => {
            const fund = (await hq.view(a, crewId)).accounts[0];
            const petty = (await hq.openAccount(a, crewId, { name: 'Petty cash', goal: null })).accounts[1];
            await hq.donate(a, crewId, { runnerId: ids.Ace, amount: 100, crewAccountId: fund.id });
            await hq.donate(a, crewId, { runnerId: ids.Ace, amount: 900, crewAccountId: petty.id });
            // Everything starts hidden from members
            let view = await hq.view(b, crewId);
            assert.deepEqual([view.accounts, view.fund.balance, view.fund.entries], [[], 0, []]);
            await assert.rejects(hq.donate(b, crewId, { runnerId: ids.Bix, amount: 10, crewAccountId: petty.id }), /isn't one of the crew's open accounts/);
            await assert.rejects(hq.patchAccount(a, crewId, petty.id, { memberLimit: 300 }), /Show Petty cash to members first/);
            await assert.rejects(hq.patchAccount(b, crewId, petty.id, { shown: true }), /Only the Founder rank/);
            await hq.patchAccount(a, crewId, petty.id, { shown: true, memberLimit: 300 });
            view = await hq.view(b, crewId);
            assert.deepEqual(view.accounts.map((x) => [x.name, x.balance, x.memberLimit, x.memberLeft]), [['Petty cash', 900, 300, 300]]);
            assert.deepEqual([view.fund.balance, view.fund.entries.map((e) => e.amount)], [900, [900]]);
            // Founders see all of it, and no limit of their own
            view = await hq.view(a, crewId);
            assert.deepEqual(view.accounts.map((x) => [x.name, x.shown, x.memberLeft]), [['Crew fund', false, null], ['Petty cash', true, null]]);
            assert.equal(view.fund.balance, 1000);
            // Hiding it takes the limit off
            view = await hq.patchAccount(a, crewId, petty.id, { shown: false });
            assert.deepEqual(view.accounts.map((x) => [x.shown, x.memberLimit]), [[false, null], [false, null]]);
        });

        it("lets members take out up to the week's limit, as their own runners, from shown accounts only", async () => {
            const fund = (await hq.view(a, crewId)).accounts[0];
            await hq.donate(a, crewId, { runnerId: ids.Ace, amount: 1000 });
            await assert.rejects(hq.withdraw(b, crewId, { amount: 50, note: 'Ammo', toRunnerId: ids.Bix }), /isn't one of the crew's open accounts/);
            await hq.patchAccount(a, crewId, fund.id, { shown: true });
            await assert.rejects(hq.withdraw(b, crewId, { amount: 50, note: 'Ammo', toRunnerId: ids.Bix }), /Members can't take money out of Crew fund/);
            await hq.patchAccount(a, crewId, fund.id, { memberLimit: 300 });
            await assert.rejects(hq.withdraw(b, crewId, { amount: 50, note: 'Ammo', toRunnerId: ids.Ace }), /their own runners/);
            let view = await hq.withdraw(b, crewId, { amount: 200, note: 'Ammo', toRunnerId: ids.Bix });
            assert.deepEqual([view.accounts[0].balance, view.accounts[0].memberLeft, view.fund.entries[0].by], [800, 100, '@bix']);
            await assert.rejects(hq.withdraw(b, crewId, { amount: 150, note: 'Ammo', toRunnerId: ids.Bix }), /You can take out 100eb more this week/);
            await hq.withdraw(b, crewId, { amount: 100, note: 'Ammo', toRunnerId: ids.Bix });
            await assert.rejects(hq.withdraw(b, crewId, { amount: 1, note: 'Ammo', toRunnerId: ids.Bix }), /taken out this week's 300eb from Crew fund/);
            // Founders take what they like
            await hq.withdraw(a, crewId, { amount: 400, note: 'Rent' });
            // A week on, the limit's back
            await prisma.crewFundEntry.updateMany({ where: { amount: { lt: 0 } }, data: { createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) } });
            view = await hq.view(b, crewId);
            assert.deepEqual([view.accounts[0].balance, view.accounts[0].memberLeft], [300, 300]);
            await hq.withdraw(b, crewId, { amount: 300, note: 'Ammo', toRunnerId: ids.Bix });
        });

        it('are set by founders, for crew members, within the rent, on a rent account that is not the primary', async () => {
            await hq.details(a, crewId, rent10k, OCT);
            await assert.rejects(hq.setRentShares(a, crewId, { shares: [rest(ids.Ace)] }), /Make an account the rent one \(not the primary\) first/);
            const rent = (await hq.openAccount(a, crewId, { name: 'Rent', goal: null })).accounts[1];
            await hq.patchAccount(a, crewId, rent.id, { bills: true });
            await assert.rejects(hq.setRentShares(b, crewId, { shares: [rest(ids.Bix)] }), /Only the Founder rank/);
            await addRunner('c', 'Cy');
            await assert.rejects(hq.setRentShares(a, crewId, { shares: [rest(ids.Cy)] }), /Only runners in the crew/);
            await assert.rejects(hq.setRentShares(a, crewId, { shares: [rest(ids.Ace), rest(ids.Ace)] }), /one share/);
            await assert.rejects(hq.setRentShares(a, crewId, { shares: [{ runnerId: ids.Ace, mode: 'fixed', value: 8000 }, { runnerId: ids.Bix, mode: 'percent', value: 30 }] }), /11,000eb, more than the 10,000eb rent/);
            const view = await hq.setRentShares(a, crewId, { shares: [{ runnerId: ids.Ace, mode: 'fixed', value: 6000 }, rest(ids.Bix)] });
            assert.deepEqual(view.shares.map((s) => [s.runner?.handle, s.mode, s.value, s.due, s.balance]), [['Ace', 'fixed', 6000, 6000, 0], ['Bix', 'rest', null, 4000, 0]]);
            // Members see their own
            assert.deepEqual((await hq.view(b, crewId)).shares.map((s) => [s.runner?.handle, s.due]), [['Bix', 4000]]);
            // An empty list takes them off
            assert.deepEqual((await hq.setRentShares(a, crewId, { shares: [] })).shares, []);
        });

        it("charges each share its part of the rent, carrying credit over and showing what's owed", async () => {
            const rent = await fourWithRent();
            await hq.donate(a, crewId, { runnerId: ids.Ace, amount: 700, crewAccountId: rent });
            await hq.setRentShares(a, crewId, { shares: [rest(ids.Ace), rest(ids.Bix), rest(ids.Cy), rest(ids.Dee)] });
            // Money put in before shares stays unassigned; a runner with a share pays into it, even into a hidden rent account
            await hq.donate(a, crewId, { runnerId: ids.Ace, amount: 3000, crewAccountId: rent });
            await hq.donate(b, crewId, { runnerId: ids.Bix, amount: 3000, crewAccountId: rent });
            await hq.donate(c, crewId, { runnerId: ids.Cy, amount: 2500, crewAccountId: rent });
            await hq.donate(d, crewId, { runnerId: ids.Dee, amount: 1500, crewAccountId: rent });
            let view = await hq.view(a, crewId, NOV);
            assert.deepEqual(view.shares.map((s) => [s.runner?.handle, s.due, s.balance]), [['Ace', 2500, 3000], ['Bix', 2500, 3000], ['Cy', 2500, 2500], ['Dee', 2500, 1500]]);
            assert.equal(view.unassigned, 700);
            view = await hq.payRent(a, crewId, { fromFund: true }, NOV);
            assert.deepEqual(view.shares.map((s) => [s.runner?.handle, s.balance]), [['Ace', 500], ['Bix', 500], ['Cy', 0], ['Dee', -1000]]);
            assert.deepEqual([view.unassigned, view.accounts[1].balance], [700, 700]);
            assert.deepEqual(view.fund.entries.slice(0, 4).map((e) => [e.amount, e.note]).sort(), [
                [-2500, "Rent, November (Ace's share)"],
                [-2500, "Rent, November (Bix's share)"],
                [-2500, "Rent, November (Cy's share)"],
                [-2500, "Rent, November (Dee's share)"],
            ]);
            // Bix sees only theirs, and none of the unassigned money
            view = await hq.view(b, crewId, NOV);
            assert.deepEqual([view.shares.map((s) => [s.runner?.handle, s.balance]), view.unassigned, view.accounts.length], [[['Bix', 500]], 0, 0]);
        });

        it('takes rent the shares leave out of the unassigned money, and the pot must cover all of it', async () => {
            const rent = await fourWithRent();
            await hq.setRentShares(a, crewId, { shares: [{ runnerId: ids.Ace, mode: 'percent', value: 50 }] });
            await hq.donate(a, crewId, { runnerId: ids.Ace, amount: 5000, crewAccountId: rent });
            await assert.rejects(hq.payRent(a, crewId, { fromFund: true }, NOV), /Rent has 5,000eb. The rent is 10,000eb/);
            await prisma.crewFundEntry.create({ data: { crewId, accountId: rent, amount: 6000, byName: 'admin' } });
            const view = await hq.payRent(a, crewId, { fromFund: true }, NOV);
            assert.deepEqual([view.shares.map((s) => s.balance), view.unassigned], [[0], 1000]);
        });

        it("lets founders take money out of a chosen share or the unassigned money, never below nothing", async () => {
            const rent = await fourWithRent();
            const fund = (await hq.view(a, crewId)).accounts[0].id;
            await hq.setRentShares(a, crewId, { shares: [rest(ids.Ace), rest(ids.Bix)] });
            await hq.donate(b, crewId, { runnerId: ids.Bix, amount: 300, crewAccountId: rent });
            await prisma.crewFundEntry.create({ data: { crewId, accountId: rent, amount: 200, byName: 'admin' } });
            await assert.rejects(hq.withdraw(a, crewId, { amount: 301, note: 'Oops', crewAccountId: rent, shareRunnerId: ids.Bix }), /Bix's share has 300eb/);
            await assert.rejects(hq.withdraw(a, crewId, { amount: 1, note: 'Oops', crewAccountId: rent, shareRunnerId: ids.Ace }), /Ace's share has 0eb/);
            await assert.rejects(hq.withdraw(a, crewId, { amount: 201, note: 'Oops', crewAccountId: rent }), /Rent has 200eb that's no one's share/);
            await assert.rejects(hq.withdraw(a, crewId, { amount: 1, note: 'Oops', crewAccountId: rent, shareRunnerId: ids.Cy }), /doesn't have a share/);
            await assert.rejects(hq.withdraw(a, crewId, { amount: 1, note: 'Oops', crewAccountId: fund, shareRunnerId: ids.Bix }), /no rent shares/);
            let view = await hq.withdraw(a, crewId, { amount: 100, note: 'Refund', crewAccountId: rent, shareRunnerId: ids.Bix, toRunnerId: ids.Bix });
            assert.deepEqual([view.shares.map((s) => s.balance), view.unassigned], [[0, 200], 200]);
            view = await hq.moveBetween(a, crewId, { from: rent, to: fund, amount: 150, note: '', shareRunnerId: ids.Bix });
            assert.deepEqual([view.shares.map((s) => s.balance), view.unassigned, view.accounts[0].balance], [[0, 50], 200, 150]);
            // Money moved in by founders is no one's
            view = await hq.moveBetween(a, crewId, { from: fund, to: rent, amount: 150, note: '' });
            assert.deepEqual([view.shares.map((s) => s.balance), view.unassigned], [[0, 50], 350]);
        });

        it('lets admins put an account right, in a share or not, never below nothing', async () => {
            const rent = await fourWithRent();
            const fund = (await hq.view(a, crewId)).accounts[0].id;
            const admin = { ...a, id: 'boss', name: 'Boss', isAdmin: true };
            await hq.setRentShares(a, crewId, { shares: [rest(ids.Ace), rest(ids.Bix)] });
            await assert.rejects(hq.adjustAccount(a, crewId, fund, { amount: 5, note: 'Mine' }), /Forbidden/);
            let view = await hq.adjustAccount(admin, crewId, fund, { amount: 500, note: 'From the sheet' });
            assert.equal(view.accounts[0].balance, 500);
            const said = await prisma.crewFundEntry.findFirstOrThrow({ where: { accountId: fund, amount: 500 } });
            assert.deepEqual([said.note, said.byName, said.byUserId, said.shareRunnerId], ['From the sheet', 'Boss', 'boss', null]);
            view = await hq.adjustAccount(admin, crewId, rent, { amount: 300, note: 'Paid by hand', shareRunnerId: ids.Bix });
            view = await hq.adjustAccount(admin, crewId, rent, { amount: 200, note: 'Float' });
            assert.deepEqual([view.shares.map((s) => s.balance), view.unassigned], [[0, 300], 200]);
            await assert.rejects(hq.adjustAccount(admin, crewId, fund, { amount: -501, note: 'Oops' }), /500eb/);
            await assert.rejects(hq.adjustAccount(admin, crewId, rent, { amount: -301, note: 'Oops', shareRunnerId: ids.Bix }), /Bix's share has 300eb/);
            await assert.rejects(hq.adjustAccount(admin, crewId, rent, { amount: -201, note: 'Oops' }), /200eb that's no one's share/);
            await assert.rejects(hq.adjustAccount(admin, crewId, rent, { amount: 1, note: 'Oops', shareRunnerId: ids.Cy }), /doesn't have a share/);
            await assert.rejects(hq.adjustAccount(admin, crewId, fund, { amount: 1, note: 'Oops', shareRunnerId: ids.Bix }), /no rent shares/);
            view = await hq.adjustAccount(admin, crewId, rent, { amount: -100, note: 'Too much', shareRunnerId: ids.Bix });
            assert.deepEqual([view.shares.map((s) => s.balance), view.unassigned], [[0, 200], 200]);
            // A share that owes can be paid off
            await prisma.crewFundEntry.create({ data: { crewId, accountId: rent, amount: -50, shareRunnerId: ids.Ace } });
            view = await hq.adjustAccount(admin, crewId, rent, { amount: 50, note: 'Settled', shareRunnerId: ids.Ace });
            assert.equal(view.shares[0].balance, 0);
        });

        it('never lets members take money out of a rent account with shares, even shown with a limit', async () => {
            const rent = await fourWithRent();
            await hq.setRentShares(a, crewId, { shares: [rest(ids.Ace), rest(ids.Bix)] });
            await hq.donate(b, crewId, { runnerId: ids.Bix, amount: 1200, crewAccountId: rent });
            await hq.patchAccount(a, crewId, rent, { shown: true, memberLimit: 300 });
            const view = await hq.view(b, crewId, NOV);
            assert.deepEqual(view.accounts.map((x) => [x.name, x.memberLimit, x.memberLeft]), [['Rent', null, null]]);
            await assert.rejects(hq.withdraw(b, crewId, { amount: 100, note: 'Mine', crewAccountId: rent, toRunnerId: ids.Bix }), /Money only goes into the rent shares in Rent/);
            // Shares off, the limit applies again
            await hq.setRentShares(a, crewId, { shares: [] });
            await hq.withdraw(b, crewId, { amount: 100, note: 'Mine', crewAccountId: rent, toRunnerId: ids.Bix });
        });

        it("leaves a share's money unassigned when its runner leaves the crew", async () => {
            const rent = await fourWithRent();
            await hq.setRentShares(a, crewId, { shares: [rest(ids.Ace), rest(ids.Bix)] });
            await hq.donate(b, crewId, { runnerId: ids.Bix, amount: 1200, crewAccountId: rent });
            await crews.removeMember(b, crewId, ids.Bix);
            const view = await hq.view(a, crewId, NOV);
            assert.deepEqual([view.shares.map((s) => [s.runner?.handle, s.due]), view.unassigned], [[['Ace', 10_000]], 1200]);
        });
    });

    describe('HQ rooms', () => {
        const [c, d] = [person('c'), person('d')];
        /** An HQ that's Middle class for 4 (8,000eb rent), Cy and Dee in the crew too, and a rent account apart from the primary. */
        async function middleHq() {
            await addRunner('c', 'Cy');
            await addRunner('d', 'Dee');
            await crews.addMember(admin, crewId, ids.Cy);
            await crews.addMember(admin, crewId, ids.Dee);
            await hq.details(a, crewId, { name: '', location: '', description: '', living: 'middle-4', customRent: null, customBeds: null, customParking: null, imageId: null }, OCT);
            const rent = (await hq.openAccount(a, crewId, { name: 'Rent', goal: null })).accounts[1];
            await hq.patchAccount(a, crewId, rent.id, { bills: true });
            return rent.id;
        }
        const room = (room: string, runnerId: string | null, id?: string) => ({ id, room, runnerId, mode: 'rest' as const, value: null });
        const runner = (id: string) => prisma.runner.findUniqueOrThrow({ where: { id } });

        it("are offered to a runner, give the HQ's place once they move in, and sit beside plain shares", async () => {
            const rent = await middleHq();
            let view = await hq.setRentShares(a, crewId, { shares: [room('Loft', ids.Ace), room('Back room', null), { runnerId: ids.Bix, mode: 'fixed', value: 2000 }] });
            assert.deepEqual(
                view.shares.map((s) => [s.room, s.runner?.handle ?? null, s.offeredTo?.handle ?? null, s.resident, s.due]),
                [
                    ['Loft', null, 'Ace', false, 3000],
                    ['Back room', null, null, false, 3000],
                    [null, 'Bix', null, false, 2000],
                ],
            );
            const [loft, back, bixShare] = view.shares.map((s) => s.id);
            // Ace sees the offer; Dee can't take it
            assert.deepEqual((await hq.perks(a, ids.Ace)).rooms.map((r) => [r.room, r.place.label, r.due, r.resident]), [['Loft', 'Middle class, 4 occupants', 3000, false]]);
            await assert.rejects(hq.moveIn(d, crewId, loft, ids.Dee), /isn't offered to them/);
            await assert.rejects(hq.moveIn(d, crewId, loft, ids.Ace), /No such runner/);
            const perks = await hq.moveIn(a, crewId, loft, ids.Ace);
            assert.deepEqual(perks.rooms.map((r) => [r.room, r.resident]), [['Loft', true]]);
            const ace = await runner(ids.Ace);
            assert.deepEqual([ace.living, ace.crewRoomId], ['room', loft]);
            const home = (await perksOf(prisma, [ace])).get(ids.Ace)!.crewHome;
            assert.deepEqual(home, { living: 'middle-4', crew: 'Moxes', room: 'Loft' });
            // Middle class for 4's DT and humanity, no rent of their own: it's paid through the room
            assert.deepEqual(livingFor('room', null, home), { label: 'Moxes HQ, Loft: Middle class, 4 occupants', dtMonth: 21, dtGig: 8, rent: 0, humanity: 3 });
            view = await hq.view(a, crewId);
            assert.deepEqual(view.shares.map((s) => [s.room, s.runner?.handle ?? null, s.resident]), [['Loft', 'Ace', true], ['Back room', null, false], [null, 'Bix', false]]);

            // Bix's plain share becomes a room: offered to them, still paying meanwhile, and declining leaves it so
            view = await hq.setRentShares(a, crewId, { shares: [room('Loft', ids.Ace, loft), room('Back room', null, back), { id: bixShare, room: 'Cellar', runnerId: ids.Bix, mode: 'fixed', value: 2000 }] });
            assert.deepEqual(view.shares.map((s) => [s.room, s.runner?.handle ?? null, s.offeredTo?.handle ?? null]), [['Loft', 'Ace', null], ['Back room', null, null], ['Cellar', 'Bix', 'Bix']]);
            await hq.declineRoom(b, crewId, bixShare, ids.Bix);
            assert.deepEqual((await hq.view(a, crewId)).shares.map((s) => s.offeredTo), [null, null, null]);

            // The rent: each runner's part out of their share, the empty room's out of the unassigned money
            await hq.donate(a, crewId, { runnerId: ids.Ace, amount: 3000, crewAccountId: rent });
            await hq.donate(b, crewId, { runnerId: ids.Bix, amount: 2000, crewAccountId: rent });
            await prisma.crewFundEntry.create({ data: { crewId, accountId: rent, amount: 3000, byName: 'admin' } });
            view = await hq.payRent(a, crewId, { fromFund: true }, NOV);
            assert.deepEqual([view.shares.map((s) => s.balance), view.unassigned, view.accounts[1].balance], [[0, 0, 0], 0, 0]);
        });

        it('moves someone out when their room goes to someone else or goes, and never gives a runner two', async () => {
            await middleHq();
            let view = await hq.setRentShares(a, crewId, { shares: [room('Loft', ids.Ace)] });
            const loft = view.shares[0].id;
            await hq.moveIn(a, crewId, loft, ids.Ace);
            await assert.rejects(hq.setRentShares(a, crewId, { shares: [room('Loft', ids.Ace, loft), room('Den', ids.Ace)] }), /one share or room/);
            await assert.rejects(hq.setRentShares(a, crewId, { shares: [room('Loft', ids.Ace, loft), room('loft', ids.Bix)] }), /its own name/);
            view = await hq.setRentShares(a, crewId, { shares: [room('Loft', ids.Cy, loft)] });
            assert.deepEqual(view.shares.map((s) => [s.runner?.handle ?? null, s.offeredTo?.handle ?? null]), [[null, 'Cy']]);
            assert.deepEqual([(await runner(ids.Ace)).living, (await runner(ids.Ace)).crewRoomId], [null, null]);
            await hq.moveIn(c, crewId, loft, ids.Cy);
            await hq.setRentShares(a, crewId, { shares: [] });
            assert.deepEqual([(await runner(ids.Cy)).living, (await runner(ids.Cy)).crewRoomId], [null, null]);
        });

        it("empties a runner's room when they leave the crew, and needs a place on the living table", async () => {
            await middleHq();
            const view = await hq.setRentShares(a, crewId, { shares: [room('Loft', ids.Bix), room('Den', null)] });
            await hq.moveIn(b, crewId, view.shares[0].id, ids.Bix);
            await crews.removeMember(b, crewId, ids.Bix);
            assert.deepEqual((await hq.view(a, crewId)).shares.map((s) => [s.room, s.runner]), [['Loft', null], ['Den', null]]);
            assert.deepEqual([(await runner(ids.Bix)).living, (await runner(ids.Bix)).crewRoomId], [null, null]);
            await hq.details(a, crewId, { name: '', location: '', description: '', living: 'custom', customRent: 5000, customBeds: 3, customParking: null, imageId: null }, OCT);
            await assert.rejects(hq.setRentShares(a, crewId, { shares: [room('Loft', null)] }), /needs an HQ with bedrooms/);
        });
    });

    describe('crew accommodation', () => {
        it('installs for the price less 5,000eb, and upgrades for the difference', async () => {
            let view = await hq.installHome(a, crewId, 'low-1');
            assert.equal(view.homes[0].paid, 10_000);
            view = await hq.upgradeHome(a, crewId, view.homes[0].id, 'middle-2');
            assert.deepEqual([view.homes[0].living, view.homes[0].paid], ['middle-2', 70_000]);
            await assert.rejects(hq.upgradeHome(a, crewId, view.homes[0].id, 'low-3'), /better place/);
            await assert.rejects(hq.installHome(b, crewId, 'low-1'));
        });

        it("counts as owned: the place's DT and humanity, no rent", async () => {
            const { homes } = await hq.installHome(a, crewId, 'middle-2');
            await prisma.runner.update({ where: { id: ids.Bix }, data: { living: 'crew', crewHomeId: homes[0].id } });
            const perks = await hq.perks(b, ids.Bix);
            assert.deepEqual(
                perks.homes.map((h) => [h.label, h.taken, h.occupants]),
                [['Moxes HQ: Middle class, 2 occupants', 0, 2]],
            );
            const view = await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id: ids.Bix } }), NOV);
            // Middle class place (21 DT, 0eb, +3) and Middle class lifestyle (6 DT, 600eb)
            assert.deepEqual(view.totals, { dtMonth: 27, dtGig: 11, due: 600, rent: 0, lifestyle: 600, humanity: 3 });
            // Leaving the crew gives the bed back
            await crews.removeMember(admin, crewId, ids.Bix);
            const after = await prisma.runner.findUniqueOrThrow({ where: { id: ids.Bix } });
            assert.deepEqual([after.living, after.crewHomeId], [null, null]);
        });
    });

    describe("members' downtime", () => {
        // An empty shell of a place: Improvements go in rooms
        beforeEach(() => prisma.crew.update({ where: { id: crewId }, data: { hqLiving: 'custom', hqRent: 0 } }));

        it('Practices one skill for a week of DT, and a Solo two once Upgraded', async () => {
            await giveIp(80);
            await prisma.downtimeEntry.create({ data: { runnerId: ids.Ace, month: '2026-11', amount: 20, kind: 'admin' } });
            await assert.rejects(hq.practice(a, crewId, ids.Ace, ['Handgun'], NOV), /doesn't have a Training Area/);
            await hq.buy(a, crewId, 'training-area', { level: 0 });
            await assert.rejects(hq.practice(a, crewId, ids.Ace, ['Handgun', 'Evasion'], NOV), /one skill at a time/);
            await assert.rejects(hq.practice(b, crewId, ids.Ace, ['Handgun'], NOV));
            await hq.practice(a, crewId, ids.Ace, ['Handgun'], NOV);
            await hq.buy(a, crewId, 'training-area', { level: 1 });
            const view = await hq.practice(a, crewId, ids.Ace, ['Handgun', 'Evasion'], NOV);
            assert.deepEqual(
                view.practices.map((p) => [p.runner.handle, p.skills]),
                [['Ace', ['Handgun', 'Evasion']]],
            );
            assert.equal((await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id: ids.Ace } }), NOV)).balance, 6);
            await assert.rejects(hq.practice(a, crewId, ids.Ace, ['Handgun'], NOV), /DT/);
        });

        it('lets a Nomad re-spec in the upgraded Garage', async () => {
            await giveIp(80);
            await prisma.downtimeEntry.create({ data: { runnerId: ids.Bix, month: '2026-11', amount: 7, kind: 'admin' } });
            await hq.buy(a, crewId, 'garage', { level: 0 });
            await assert.rejects(hq.respec(b, crewId, ids.Bix, NOV), /Garage Upgraded/);
            await hq.buy(a, crewId, 'garage', { level: 1 });
            await assert.rejects(hq.respec(a, crewId, ids.Ace, NOV), /for Nomads/);
            await hq.respec(b, crewId, ids.Bix, NOV);
        });

        it('jails up to the cells the Lockup has', async () => {
            await giveIp(40);
            await assert.rejects(hq.jail(a, crewId, { name: 'Gonk', note: '' }), /doesn't have a Lockup/);
            await hq.buy(a, crewId, 'lockup', { level: 0 });
            const { prisoners } = await hq.jail(a, crewId, { name: 'Gonk', note: '' });
            await assert.rejects(hq.jail(a, crewId, { name: 'Other', note: '' }), /one cell/);
            assert.deepEqual((await hq.release(a, crewId, prisoners[0].id)).prisoners, []);
        });

        it("Morale Boost takes 50eb off Lifestyle and says what to roll for each member's monthly Humanity", async () => {
            await giveIp(200);
            await hq.buy(a, crewId, 'morale-boost', { level: 0 });
            for (const level of [1, 2, 3, 4]) await hq.buy(a, crewId, 'morale-boost', { level });
            await downtime.run(DEC);
            const entry = await prisma.downtimeEntry.findFirstOrThrow({ where: { runnerId: ids.Ace, kind: 'monthly' } });
            // Low place 1,000 + low lifestyle 300, less 50
            assert.deepEqual([entry.rent, entry.moraleSaved, entry.restore, entry.restoreDice], [1250, 50, null, '1d6']);
            await giveIp(40);
            await hq.buy(a, crewId, 'lockup', { level: 0 });
            const perks = await hq.perks(a, ids.Ace);
            assert.equal(perks.crews[0].luck, 1);
            // What they get, not what the HQ has: the Lockup's cell isn't theirs
            assert.ok(perks.crews[0].benefits.some((x) => x.improvement === 'Morale Boost'));
            assert.ok(!perks.crews[0].benefits.some((x) => x.improvement === 'Lockup'));
            // Upgrade 4's roll replaces Upgrade 1's
            assert.ok(!perks.crews[0].benefits.some((x) => x.text.includes('1d6/2')));
        });
    });
});
