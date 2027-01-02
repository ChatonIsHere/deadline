import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { Client } from 'discord.js';
import { BankService } from '../bank/bank.service';
import type { EmojiService } from '../discord/emoji.service';
import type { NotifyService } from '../discord/notify.service';
import type { LiveService } from '../live/live.service';
import { CUT_ACTIVITY, cutInput, cutOf, cutPercent } from '../shared/admin-cut';
import type { Me } from '../shared/schemas';
import { AdminCutService, cutFor } from './admin-cut.service';
import { DowntimeService } from './downtime.service';

const person = (id: string, isAdmin = false) => ({ id, name: id, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const a = person('a');
const admin = person('admin', true);

/** In the default zone (PST is UTC-8) */
const at = (iso: string) => new Date(iso).getTime();
const DEC_10 = at('2026-12-10T20:00:00Z');
const JAN = at('2027-01-01T20:00:00Z');
const FEB = at('2027-02-01T20:00:00Z');
const RATES = { base: 100, perChunk: 50, chunkDt: 7, max: 300 };

describe('AdminCutService', () => {
    let cut: AdminCutService;
    let downtime: DowntimeService;
    let sent: { user: string; kind: string; message: { embeds: { data: { title?: string } }[] } }[] = [];
    let n = 0;

    const runner = (ownerId: string | null, data: object = {}) => {
        n++;
        return prisma.runner.create({ data: { ownerId, handle: `R${n}`, slug: `r${n}`, role: 'Solo', downtimeGrantedFor: '2026-12', ...data } });
    };
    /** A finished gig: what it paid, to how many, and when */
    const gig = async (rewardEb: number | null, people: number, when: number, data: object = {}) => {
        const g = await prisma.gig.create({ data: { name: 'Job', fixerName: 'F', location: 'Here', brief: 'b', pay: 1, createdBy: 'x', status: 'completed', rewardEb, completedAt: new Date(when), paidAt: new Date(when), ...data } });
        for (let i = 0; i < people; i++) {
            const r = await runner(`p${i}`);
            await prisma.gigSlot.create({ data: { gigId: g.id, userId: `p${i}`, runnerId: r.id, position: i } });
        }
        // Nobody in this one
        await prisma.gigSlot.create({ data: { gigId: g.id, position: 99 } });
        return g;
    };
    const bankFor = async (runnerId: string) => {
        const account = await prisma.bankAccount.create({ data: { name: 'Main', holders: { create: { runnerId, primary: true } } } });
        return async () => (await prisma.bankEntry.aggregate({ where: { accountId: account.id }, _sum: { amount: true } }))._sum.amount ?? 0;
    };
    const give = (runnerId: string | null, now = DEC_10, rates = RATES) => cut.save(admin, { runnerId, ...rates }, now);
    const dt = (runnerId: string, amount: number, month = '2026-12') => prisma.downtimeEntry.create({ data: { runnerId, month, amount, kind: 'admin' } });
    const work = (runnerId: string, now = DEC_10, amount = 7, user = a) => downtime.spend(user, runnerId, { amount, note: 'admin work', activityId: CUT_ACTIVITY }, now);

    beforeEach(async () => {
        await emptyDb();
        sent = [];
        const notify = {
            send: async (kind: string, users: string[], message: never) => {
                for (const user of users) sent.push({ user, kind, message });
                return users;
            },
            toAdmins: async () => [],
        } as unknown as NotifyService;
        const emoji = { get: () => '' } as unknown as EmojiService;
        const bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        cut = new AdminCutService(prisma, bank, notify, emoji);
        downtime = new DowntimeService(prisma, notify, emoji, { isReady: () => true } as unknown as Client, bank, undefined, undefined, cut);
    });
    after(() => prisma.$disconnect());

    it('works out the percent by whole chunks, up to the maximum for the lot', () => {
        assert.deepEqual([0, 6, 7, 13, 14, 28, 70].map((d) => cutPercent(RATES, d)), [100, 100, 150, 150, 200, 300, 300]);
        assert.equal(cutOf(84_000, 200), 1_680);
        assert.equal(cutOf(999, 100), 9);
        assert.equal(cutOf(2_000_000_001, 333), 66_600_000);
    });

    it('takes percents as people write them', () => {
        const ok = cutInput.parse({ runnerId: null, base: 1, perChunk: 0.55, chunkDt: 7, max: 3 });
        assert.deepEqual([ok.base, ok.perChunk, ok.max], [100, 55, 300]);
        assert.ok(!cutInput.safeParse({ runnerId: null, base: 4, perChunk: 0.5, chunkDt: 7, max: 3 }).success);
        assert.ok(!cutInput.safeParse({ runnerId: null, base: 1.005, perChunk: 0.5, chunkDt: 7, max: 3 }).success);
    });

    it("pays the month's crew pay once, leaving out runners' extras and fixers' cuts", async () => {
        const r = await runner('a');
        const balance = await bankFor(r.id);
        const job = await gig(1_000, 3, DEC_10, { fixerCutEb: 5_000 });
        const on = await prisma.gigSlot.findFirstOrThrow({ where: { gigId: job.id, runnerId: { not: null } } });
        await prisma.gigReward.create({ data: { gigId: job.id, runnerId: on.runnerId!, eb: 50_000 } });
        await gig(7_000, 2, DEC_10, { splitPay: true });
        await gig(null, 2, DEC_10);
        await gig(90_000, 1, DEC_10, { status: 'cancelled', completedAt: null, paidAt: null });
        // Picked part way through: the whole month still counts
        await gig(2_000, 1, at('2026-12-02T20:00:00Z'));
        await give(r.id);
        await dt(r.id, 14);
        await work(r.id);
        await work(r.id);

        await cut.pay(JAN - 60_000);
        assert.equal(await balance(), 0);
        await cut.pay(JAN);
        await cut.pay(JAN + 300_000);
        // 3,000 + 7,000 + 2,000 at 2%
        assert.equal(await balance(), 240);
        assert.deepEqual(sent.map((s) => [s.user, s.kind]), [['a', 'payouts']]);
        const [p] = (await cut.view(admin, JAN)).payouts;
        assert.deepEqual([p.month, p.gigs, p.total, p.dt, p.percent, p.eb, p.banked], ['2026-12', 4, 12_000, 14, 200, 240, 'Main']);
    });

    it('counts a gig in the month it was completed, and only once', async () => {
        const r = await runner('a');
        const balance = await bankFor(r.id);
        await give(r.id);
        await gig(100_000, 1, at('2026-11-30T20:00:00Z'));
        await gig(10_000, 1, DEC_10);
        // Paid a few minutes late: one finished in between goes in December, not January too
        await gig(20_000, 1, JAN + 60_000);
        await cut.pay(JAN + 240_000);
        assert.equal(await balance(), 300);
        await gig(40_000, 1, JAN + 86_400_000);
        await cut.pay(FEB);
        assert.equal(await balance(), 700);
    });

    it('counts an Operation once: what each team was paid, when it was, and what it paid them all', async () => {
        const r = await runner('a');
        await give(r.id, DEC_10, { ...RATES, base: 10 });
        const op = await gig(1000, 0, DEC_10 - 1000, { operation: true, paidAt: new Date(DEC_10) });
        const team = { operationId: op.id, teamName: 'Alpha' };
        await gig(50, 2, DEC_10, team);
        // Finished, with its pay still waiting
        await gig(900, 1, DEC_10, { ...team, paidAt: null });
        for (const share of [1000, 1000]) await prisma.gigReward.create({ data: { gigId: op.id, runnerId: (await runner(null)).id, share } });
        const now = await cutFor(prisma, r.id, '2026-12', 'UTC', DEC_10 + 1000);
        assert.deepEqual([now?.gigs, now?.total], [1, 2100]);
    });

    it("doesn't pay for months before they were picked, or one it was nobody's", async () => {
        const r = await runner('a');
        const balance = await bankFor(r.id);
        await gig(10_000, 1, at('2026-11-20T20:00:00Z'));
        await give(r.id);
        await cut.pay(DEC_10);
        assert.equal(await prisma.adminCutPayout.count(), 0);
        await cut.pay(JAN);
        await give(null, JAN + 1000);
        await gig(50_000, 1, JAN + 86_400_000);
        await cut.pay(FEB);
        // Picked again in February: January's isn't added on
        await give(r.id, FEB + 1000);
        await gig(5_000, 1, FEB + 86_400_000);
        await cut.pay(at('2027-03-01T20:00:00Z'));
        assert.equal(await balance(), 50);
    });

    it("goes to whoever has it at the turnover, on their own DT", async () => {
        const [first, second] = [await runner('a'), await runner('b')];
        const [one, two] = [await bankFor(first.id), await bankFor(second.id)];
        await give(first.id);
        await dt(first.id, 7);
        await work(first.id);
        await gig(10_000, 1, DEC_10);
        await give(second.id, DEC_10 + 1000);
        await cut.pay(JAN);
        assert.deepEqual([await one(), await two()], [0, 100]);
    });

    it('is there for the living costs that day', async () => {
        const r = await runner('a', { living: 'low-1', lifestyle: 'low' });
        const balance = await bankFor(r.id);
        await give(r.id);
        await gig(150_000, 1, DEC_10);
        const now = Date.now;
        Date.now = () => JAN;
        try {
            await downtime.tick();
        } finally {
            Date.now = now;
        }
        // 1,500 in, 1,300 out
        assert.equal(await balance(), 200);
    });

    it('tells one who does not bank, and pays nothing to one who is retired', async () => {
        const r = await runner('a');
        await give(r.id);
        await gig(10_000, 1, DEC_10);
        await cut.pay(JAN);
        assert.deepEqual((await cut.view(admin, JAN)).payouts.map((p) => [p.eb, p.banked]), [[100, null]]);
        assert.equal(sent.length, 1);
        await prisma.runner.update({ where: { id: r.id }, data: { status: 'retired' } });
        await gig(10_000, 1, JAN + 86_400_000);
        await cut.pay(FEB);
        const [p] = (await cut.view(admin, FEB)).payouts;
        assert.deepEqual([p.month, p.eb, p.note], ['2027-01', 0, `${r.handle} is retired`]);
        assert.equal(sent.length, 1);
    });

    it('gives the activity to that runner only, a chunk at a time, until it would add nothing', async () => {
        const [r, other] = [await runner('a'), await runner('b')];
        await give(r.id, DEC_10, { ...RATES, max: 200 });
        await dt(r.id, 40);
        await dt(other.id, 40);
        const names = async (id: string) => (await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id } }), DEC_10)).activities.map((x) => x.name);
        assert.deepEqual(await names(r.id), ['DEADLINE admin work']);
        assert.deepEqual(await names(other.id), []);
        await assert.rejects(work(other.id, DEC_10, 7, person('b')), /No such activity/);
        await assert.rejects(work(r.id, DEC_10, 8), /7 DT at a time/);
        await work(r.id);
        await work(r.id);
        await assert.rejects(work(r.id), /maximum this month: 2%/);
        await gig(10_000, 2, DEC_10 - 1000);
        const view = await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id: r.id } }), DEC_10);
        assert.deepEqual([view.balance, view.cut?.dt, view.cut?.percent, view.cut?.total, view.cut?.eb], [26, 14, 200, 20_000, 400]);
        assert.equal((await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id: other.id } }), DEC_10)).cut, null);
    });

    it('is the admins\' to see and set, for a player\'s active runner', async () => {
        const [npc, gone] = [await runner(null), await runner('a', { status: 'dead' })];
        await assert.rejects(cut.view(a));
        await assert.rejects(cut.save(a, { runnerId: null, ...RATES }));
        await assert.rejects(give(npc.id), /player's runner/);
        await assert.rejects(give(gone.id), /is dead/);
    });
});
