import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { LiveService } from '../live/live.service';
import type { NotifyService } from '../discord/notify.service';
import type { Me, MoneySeriesQuery } from '../shared/schemas';
import { BankService } from './bank.service';
import { balanceSeries, dayStart } from './series';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true });
const [a, b] = [person('a'), person('b')];
const live = { toUsers: () => {}, isViewing: () => false, changed: () => {} } as unknown as LiveService;

/** Noon UTC on 6 December 2026, "now" for every test */
const NOW = Date.UTC(2026, 11, 6, 12);
const DAY = 86_400_000;
const at = (daysAgo: number, hourUtc = 12) => new Date(Date.UTC(2026, 11, 6 - daysAgo, hourUtc));
const q = (range: MoneySeriesQuery['range'], tz = 'UTC'): MoneySeriesQuery => ({ range, tz });

describe('money over time', () => {
    let bank: BankService;
    let runnerId: string;
    let main: string;
    let stash: string;
    /** Everything put in the runner's accounts, as made */
    let ledger: { accountId: string; amount: number; at: Date }[];

    const account = async (name: string, colour: number, closed = false) => {
        const id = (await prisma.bankAccount.create({ data: { name, closedAt: closed ? at(50) : null } })).id;
        await prisma.bankHolder.create({ data: { accountId: id, runnerId, colour, primary: colour === 0 } });
        return id;
    };
    const entry = async (accountId: string, amount: number, when: Date) => {
        await prisma.bankEntry.create({ data: { accountId, amount, kind: 'admin', createdAt: when } });
        ledger.push({ accountId, amount, at: when });
    };
    /** What the ledger says an account (or all of them) held by an instant */
    const heldBy = (end: number, accountId?: string) => ledger.filter((e) => e.at.getTime() < end && (!accountId || e.accountId === accountId)).reduce((sum, e) => sum + e.amount, 0);

    beforeEach(async () => {
        await emptyDb();
        bank = new BankService(prisma, live, {} as NotifyService);
        ledger = [];
        runnerId = (await prisma.runner.create({ data: { ownerId: 'a', handle: 'Vex', role: 'Solo', slug: 'vex' } })).id;
        main = await account('Main', 0);
        stash = await account('Stash', 3);
        await entry(main, 1000, at(200)); // long before the 30 and 90 day ranges
        await entry(main, -150, at(40));
        await entry(stash, 400, at(20));
        await entry(main, 250, at(10, 1));
        await entry(main, -75, at(10, 23));
        await entry(stash, -100, at(3));
        await entry(main, 60, at(0, 9));
    });

    after(async () => {
        await prisma.$disconnect();
    });

    it('gives each day the balance the ledger has at its end, per account and in total', async () => {
        const series = await bank.runnerSeries(a, runnerId, q('90'), NOW);
        assert.deepEqual(
            series.accounts.map((x) => [x.name, x.colour, x.closed]),
            [
                ['Main', 0, false],
                ['Stash', 3, false],
            ],
        );
        assert.equal(series.days.length, 90);
        for (const d of series.days) {
            const end = Date.parse(`${d.day}T00:00:00Z`) + DAY;
            assert.deepEqual(d.balances, [heldBy(end, main), heldBy(end, stash)], d.day);
            assert.equal(d.total, heldBy(end), d.day);
        }
        // Today ends where the bank page's balances are
        const today = series.days.at(-1)!;
        assert.equal(today.day, '2026-12-06');
        assert.deepEqual(today.balances, [await bank.balance(main), await bank.balance(stash)]);
    });

    it('keeps to the range: the last N days with what came before as the start, or since the first entry', async () => {
        const thirty = await bank.runnerSeries(a, runnerId, q('30'), NOW);
        assert.equal(thirty.days.length, 30);
        assert.equal(thirty.days[0].day, '2026-11-07');
        // Everything before the range is in the first day's balance
        assert.deepEqual(thirty.days[0].balances, [850, 0]);
        assert.equal((await bank.runnerSeries(a, runnerId, q('365'), NOW)).days.length, 365);
        const all = await bank.runnerSeries(a, runnerId, q('all'), NOW);
        assert.equal(all.days.length, 201);
        assert.equal(all.days[0].day, '2026-05-20');
        assert.deepEqual(all.days[0].balances, [1000, 0]);
    });

    it("counts days on the viewer's clock", async () => {
        // 23:00 UTC ten days ago is the next morning in Tokyo, so that day ends 75 higher there
        const utc = await bank.runnerSeries(a, runnerId, q('30', 'UTC'), NOW);
        const tokyo = await bank.runnerSeries(a, runnerId, q('30', 'Asia/Tokyo'), NOW);
        const day = '2026-11-26';
        assert.equal(utc.days.find((d) => d.day === day)!.balances[0], 850 + 250 - 75);
        assert.equal(tokyo.days.find((d) => d.day === day)!.balances[0], 850 + 250);
        assert.equal(tokyo.days.at(-1)!.day, '2026-12-06');
    });

    it('leaves out closed accounts that held and moved nothing in the range, and keeps ones that did', async () => {
        await account('Old', 1, true);
        const spent = await account('Spent', 2, true);
        await entry(spent, 300, at(25));
        await entry(spent, -300, at(24));
        const names = (await bank.runnerSeries(a, runnerId, q('30'), NOW)).accounts.map((x) => x.name);
        assert.deepEqual(names, ['Main', 'Stash', 'Spent']);
    });

    it("is for the runner's player and admins only", async () => {
        await assert.rejects(bank.runnerSeries(b, runnerId, q('30'), NOW), /No such runner/);
        assert.equal((await bank.runnerSeries(admin, runnerId, q('30'), NOW)).days.length, 30);
    });

    describe('a crew', () => {
        let crewId: string;
        beforeEach(async () => {
            crewId = (await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'a', ranks: ['Boss'] } })).id;
            await prisma.crewMember.create({ data: { crewId, runnerId, rank: 'Boss' } });
            const pot = (await prisma.crewAccount.create({ data: { crewId, name: 'Pot', primary: true, createdAt: at(60) } })).id;
            const rent = (await prisma.crewAccount.create({ data: { crewId, name: 'Rent', bills: true, createdAt: at(59) } })).id;
            await prisma.crewFundEntry.create({ data: { crewId, accountId: pot, amount: 500, createdAt: at(45) } });
            await prisma.crewFundEntry.create({ data: { crewId, accountId: rent, amount: 200, createdAt: at(5) } });
            await prisma.crewFundEntry.create({ data: { crewId, accountId: pot, amount: -120, createdAt: at(2) } });
        });

        it("adds up its accounts' entries day by day, primary first", async () => {
            const series = await bank.crewSeries(a, crewId, q('30'), NOW);
            assert.deepEqual(series.accounts.map((x) => [x.name, x.colour]), [
                ['Pot', 0],
                ['Rent', 1],
            ]);
            assert.deepEqual(series.days[0].balances, [500, 0]);
            assert.deepEqual(series.days.at(-1)!.balances, [380, 200]);
            assert.equal(series.days.at(-1)!.total, await bank.crewTotal(crewId));
        });

        it("is for its members' players and admins", async () => {
            await assert.rejects(bank.crewSeries(b, crewId, q('30'), NOW), /Only the crew/);
            assert.equal((await bank.crewSeries(admin, crewId, q('30'), NOW)).days.length, 30);
        });
    });
});

describe('balanceSeries', () => {
    it('is empty of days only when asked from tomorrow, and starts each day at local midnight', () => {
        const from = Date.UTC(2026, 11, 7);
        assert.deepEqual(balanceSeries([], new Map(), [], from, 'UTC', NOW).days, []);
        assert.equal(dayStart(Date.UTC(2026, 6, 1), 'Europe/London'), Date.UTC(2026, 5, 30, 23));
    });
});
