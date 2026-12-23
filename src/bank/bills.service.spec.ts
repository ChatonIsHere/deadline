import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { NotifyService } from '../discord/notify.service';
import type { LiveService } from '../live/live.service';
import type { Me } from '../shared/schemas';
import { BankService } from './bank.service';
import { BillsService } from './bills.service';
import { LoansService } from './loans.service';

const admin = { id: 'admin', isAdmin: true } as Me;
/** Mid-December in Night City */
const NOW = new Date('2026-12-15T20:00:00Z').getTime();
const DAY = 86_400_000;

describe('BillsService', () => {
    let bills: BillsService;
    const live = { toUsers: () => {} } as unknown as LiveService;
    const notify = { fire: () => {} } as unknown as NotifyService;
    const runner = (handle: string, data: object = {}) => prisma.runner.create({ data: { ownerId: 'a', handle, slug: handle.toLowerCase(), role: 'Solo', living: 'low-1', lifestyle: 'low', downtimeGrantedFor: '2026-12', ...data } });
    const account = async (runnerIds: string[], name: string, amount: number, bills = false) => {
        const acc = await prisma.bankAccount.create({ data: { name, holders: { create: runnerIds.map((runnerId) => ({ runnerId, primary: !bills, bills })) } } });
        if (amount) await prisma.bankEntry.create({ data: { accountId: acc.id, amount, kind: 'opening' } });
        return acc.id;
    };
    const month = (runnerId: string, data: object) => prisma.downtimeEntry.create({ data: { runnerId, month: '2026-12', amount: 0, kind: 'monthly', rent: 1000, createdAt: new Date(NOW - 2 * DAY), ...data } });
    const show = async (at = '2026-12') => (await bills.view(admin, at, NOW)).rows.map((r) => [r.who.name, r.kind, r.paid, r.due, r.status, r.note]);

    beforeEach(async () => {
        await emptyDb();
        const bank = new BankService(prisma, live, notify);
        bills = new BillsService(prisma, bank, new LoansService(prisma, bank, notify));
    });
    after(() => prisma.$disconnect());

    it('is for admins, a month at a time', async () => {
        await assert.rejects(bills.view({ isAdmin: false }, undefined, NOW), /Forbidden/);
        await assert.rejects(bills.view(admin, '2026-13', NOW), /isn't a month/);
        const r = await runner('Ash');
        await month(r.id, { month: '2026-11' });
        // It opens on the next 1st
        const view = await bills.view(admin, undefined, NOW);
        assert.deepEqual([view.month, view.current, view.months], ['2027-01', '2026-12', ['2027-01', '2026-12', '2026-11']]);
        assert.deepEqual(await show(), []);
    });

    it("says who's paid, unpaid or late, and that by hand is settled", async () => {
        const [a, b, c, d, e] = [await runner('Ash'), await runner('Bex'), await runner('Cal'), await runner('Dex'), await runner('Eli')];
        await month(a.id, { billed: true, paidAt: new Date(NOW) });
        await month(b.id, { billed: true });
        await month(c.id, { billed: true, createdAt: new Date(NOW - 8 * DAY) });
        await month(d.id, {});
        // Skipped: nothing due
        await month(e.id, { rent: 0 });
        assert.deepEqual(await show(), [
            ['Cal', 'living', 0, 1000, 'late', null],
            ['Bex', 'living', 0, 1000, 'unpaid', null],
            ['Dex', 'living', 1000, 1000, 'settled', 'By hand'],
            ['Ash', 'living', 1000, 1000, 'paid', null],
        ]);
        // What's still owed is there with next month's, which each of them has as well
        const next = (await bills.view(admin, '2027-01', NOW)).rows;
        assert.deepEqual(next.filter((r) => r.from).map((r) => [r.who.name, r.status, r.from]), [['Cal', 'late', '2026-12'], ['Bex', 'unpaid', '2026-12']]);
        assert.equal(next.filter((r) => !r.from).length, 5);
    });

    it("next month's against what's in the account, never the same money twice", async () => {
        const [a, b, c] = [await runner('Ash'), await runner('Bex'), await runner('Cal')];
        await runner('Dex');
        await runner('Gone', { status: 'retired' });
        await runner('Npc', { ownerId: null });
        const due = (await bills.view(admin, '2027-01', NOW)).rows[0].due;
        assert.ok(due > 0);
        // Shared, with enough for one of them and a bit
        await account([a.id, b.id], 'Joint', due + 10);
        // The bills account is short, the primary covers it
        await account([c.id], 'Rent', 5, true);
        await account([c.id], 'Main', due);
        assert.deepEqual(await show('2027-01'), [
            ['Bex', 'living', 10, due, 'short', 'Joint has 10eb'],
            ['Dex', 'living', null, due, 'byHand', null],
            ['Ash', 'living', due, due, 'covered', 'From Joint'],
            ['Cal', 'living', due, due, 'covered', 'From Main'],
        ]);
    });

    it("crews' HQ rent: this month's, when it starts, and next month's with each share", async () => {
        const [a, b] = [await runner('Ash', { living: null, lifestyle: null }), await runner('Bex', { living: null, lifestyle: null })];
        const crew = await prisma.crew.create({ data: { name: 'Rust', slug: 'rust', ownerId: 'a', ranks: ['Founder'], hqLiving: 'custom', hqRent: 1000, hqBeds: 2, members: { create: [{ runnerId: a.id, rank: 'Founder' }, { runnerId: b.id, rank: 'Founder' }] } } });
        await prisma.crewAccount.create({ data: { crewId: crew.id, name: 'Fund', primary: true, bills: false } });
        const rent = await prisma.crewAccount.create({ data: { crewId: crew.id, name: 'Rent', primary: false, bills: true } });
        await prisma.crewRentShare.createMany({ data: [{ crewAccountId: rent.id, runnerId: a.id, mode: 'fixed', value: 600 }, { crewAccountId: rent.id, runnerId: b.id, mode: 'rest', position: 1 }] });
        await prisma.crewFundEntry.create({ data: { crewId: crew.id, accountId: rent.id, amount: 600, shareRunnerId: a.id } });
        await prisma.crewFundEntry.create({ data: { crewId: crew.id, accountId: rent.id, amount: 150, shareRunnerId: b.id } });
        assert.deepEqual(await show(), [['Rust', 'rent', 0, 1000, 'unpaid', 'Rent has 750eb']]);
        assert.deepEqual(await show('2027-01'), [
            ['Rust', 'rent', 0, 1000, 'unpaid', 'Rent has 750eb'],
            ['Bex', 'share', 150, 400, 'short', null],
            ['Rust', 'rent', 750, 1000, 'short', 'Rent has 750eb'],
            ['Ash', 'share', 600, 600, 'covered', null],
        ]);
        await prisma.crewRentPayment.create({ data: { crewId: crew.id, period: '2026-12', amount: 900 } });
        assert.deepEqual(await show(), [['Rust', 'rent', 900, 900, 'paid', null]]);
        // Its rent starts next month: nothing for this one
        await prisma.crewRentPayment.deleteMany();
        await prisma.crew.update({ where: { id: crew.id }, data: { rentFrom: '2027-01' } });
        assert.deepEqual(await show(), []);
    });

    it('loans being paid off, and the ones behind', async () => {
        const [a, b] = [await runner('Ash'), await runner('Bex')];
        const lend = await account([a.id], 'Lend', 0);
        const loan = (startedAt: Date, status: 'active' | 'repaid' = 'active') =>
            prisma.loan.create({
                data: { accountId: lend, borrowerId: b.id, status, amount: 400, interest: 0, termWeeks: 4, repayment: 'weekly', startedAt, entries: { create: [{ kind: 'principal', amount: 400 }, { kind: 'repayment', amount: -100 }] } },
            });
        await loan(new Date(NOW - 8 * DAY));
        await loan(new Date(NOW - 8 * DAY), 'repaid');
        const late = await loan(new Date(NOW - 20 * DAY));
        assert.deepEqual((await show()).map((r) => r.slice(0, 5)), [
            ['Bex', 'loan', 100, 400, 'late'],
            ['Bex', 'loan', 100, 400, 'paying'],
        ]);
        await prisma.loan.delete({ where: { id: late.id } });
        assert.equal((await show())[0][5], '100eb due 21 Dec');
        assert.equal((await show('2027-01')).filter((r) => r[1] === 'loan').length, 1);
    });
});
