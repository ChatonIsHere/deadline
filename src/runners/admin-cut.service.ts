import { BadRequestException, ForbiddenException, Injectable, Logger, Optional } from '@nestjs/common';
import type { AdminCut, Runner } from '@prisma/client';
import { zonesOf } from '../auth/zones';
import { BankService } from '../bank/bank.service';
import { ChatsService } from '../chats/chats.service';
import { config } from '../config';
import { cutMessage } from '../discord/gig-embed';
import { EmojiService } from '../discord/emoji.service';
import { NotifyService } from '../discord/notify.service';
import { toCard } from '../gigs/gigs.service';
import { type Db, PrismaService } from '../prisma/prisma.service';
import { CUT_ACTIVITY, CUT_DEFAULTS, type CutInput, type CutNow, type CutRates, cutCanGrow, cutOf, cutPercent, type CutView, percentText } from '../shared/admin-cut';
import { periodAt, periodName, periodStart, previousPeriod } from '../shared/downtime';
import type { Me, RunnerActivity } from '../shared/schemas';
import { eb } from '../shared/money';

const ratesOf = (row: AdminCut | null): CutRates => (row ? { base: row.base, perChunk: row.perChunk, chunkDt: row.chunkDt, max: row.max } : CUT_DEFAULTS);
const cutRow = (db: Db) => db.adminCut.findUnique({ where: { id: 1 } });

/**
 * Everything gigs paid their crews between two moments, by when the money went out: what each
 * runner got times how many went, or the pot. Not runners' own extras, and not a fixer's cut.
 */
async function gigPay(db: Db, since: Date, until: Date): Promise<{ gigs: number; total: number }> {
    const rows = await db.gig.findMany({
        where: { status: 'completed', paidAt: { gt: since, lte: until } },
        select: { id: true, operation: true, operationId: true, rewardEb: true, splitPay: true, rewards: { select: { share: true } }, _count: { select: { slots: { where: { userId: { not: null } } } } } },
    });
    // An Operation has no slots of its own: what it paid is what each runner got of it. It counts once, teams and all
    const paid = (g: (typeof rows)[number]) => (g.operation ? g.rewards.reduce((sum, r) => sum + (r.share ?? 0), 0) : (g.rewardEb ?? 0) * (g.splitPay ? 1 : g._count.slots));
    return { gigs: new Set(rows.map((g) => g.operationId ?? g.id)).size, total: rows.reduce((sum, g) => sum + paid(g), 0) };
}

/** A month of it for a runner: gigs since the last payout (or the month's start, after a gap), and the DT they put in. */
async function cutMonth(db: Db, rates: CutRates, runnerId: string, month: string, tz: string, until: Date): Promise<CutNow & { since: Date }> {
    const last = await db.adminCutPayout.findFirst({ where: { month: { lt: month } }, orderBy: { month: 'desc' }, select: { until: true } });
    const start = periodStart(month, tz);
    const since = new Date(last ? Math.max(start, last.until.getTime()) : start);
    const [pay, spent] = await Promise.all([gigPay(db, since, until), db.downtimeEntry.aggregate({ where: { runnerId, month, adminCut: true }, _sum: { amount: true } })]);
    const dt = -(spent._sum.amount ?? 0);
    const percent = cutPercent(rates, dt);
    return { ...rates, month, ...pay, dt, percent, eb: cutOf(pay.total, percent), since };
}

/** What the cut comes to so far for a runner, or null when they aren't the one who gets it. */
export async function cutFor(db: Db, runnerId: string, month: string, tz: string, now: number): Promise<CutNow | null> {
    const row = await cutRow(db);
    if (row?.runnerId !== runnerId) return null;
    const { since: _, ...view } = await cutMonth(db, ratesOf(row), runnerId, month, tz, new Date(now));
    return view;
}

/** The activity that raises it, for the one runner who has it. */
export async function cutActivity(db: Db, runnerId: string): Promise<RunnerActivity | null> {
    const row = await cutRow(db);
    if (row?.runnerId !== runnerId || !row.perChunk) return null;
    return {
        id: CUT_ACTIVITY,
        name: 'DEADLINE admin work',
        description: `Gigs, payouts and the fixers' paperwork. It pays nothing now: each ${row.chunkDt} DT adds ${percentText(row.perChunk)} to your cut of the month's gigs, up to ${percentText(row.max)}, paid when the month turns over.`,
        dt: row.chunkDt,
        note: 'DEADLINE admin work',
        role: null,
        rank: null,
        band: null,
        needsRank: false,
        dice: null,
        rollUse: 'none',
    };
}

/** Refuses DT on the cut that isn't a chunk, or that would add nothing. Call with the runner locked. */
export async function checkCutSpend(db: Db, runnerId: string, month: string, amount: number) {
    const rates = ratesOf(await cutRow(db));
    if (amount !== rates.chunkDt) throw new BadRequestException(`It takes ${rates.chunkDt} DT at a time.`);
    const { _sum } = await db.downtimeEntry.aggregate({ where: { runnerId, month, adminCut: true }, _sum: { amount: true } });
    if (!cutCanGrow(rates, -(_sum.amount ?? 0))) throw new BadRequestException(`Your cut is at its maximum this month: ${percentText(rates.max)}.`);
}

/**
 * DEADLINE's administrative cut (shared/admin-cut.ts): who gets it and how much, set by the
 * admins, and paying it when that runner's month turns over, before their living costs come out.
 * Each month is paid once, and each gig counts in one month.
 */
@Injectable()
export class AdminCutService {
    private readonly logger = new Logger(AdminCutService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
        private readonly notify: NotifyService,
        private readonly emoji: EmojiService,
        @Optional() private readonly chats?: ChatsService,
    ) {}

    async view(user: Pick<Me, 'isAdmin'>, now = Date.now()): Promise<CutView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const row = await cutRow(this.prisma);
        const [runner, payouts] = await Promise.all([row?.runnerId ? this.prisma.runner.findUnique({ where: { id: row.runnerId } }) : null, this.prisma.adminCutPayout.findMany({ orderBy: { month: 'desc' }, take: 24 })]);
        const tz = runner && (await this.zone(runner));
        return {
            runner: runner && toCard(runner),
            rates: ratesOf(row),
            now: runner && tz ? await cutFor(this.prisma, runner.id, periodAt(now, tz), tz, now) : null,
            payouts: payouts.map((p) => ({ month: p.month, name: p.name, gigs: p.gigs, total: Number(p.total), dt: p.dt, percent: p.percent, eb: p.eb, banked: p.banked, note: p.note })),
        };
    }

    /** Someone new gets the whole of the month they're picked in, with their own DT. */
    async save(user: Pick<Me, 'isAdmin'>, { runnerId, ...rates }: CutInput, now = Date.now()): Promise<CutView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const before = await cutRow(this.prisma);
        let fromMonth = before?.fromMonth ?? null;
        if (runnerId !== (before?.runnerId ?? null)) {
            fromMonth = null;
            if (runnerId) {
                const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
                if (!runner?.ownerId) throw new BadRequestException("Pick a player's runner.");
                if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
                fromMonth = periodAt(now, await this.zone(runner));
            }
        }
        const data = { runnerId, fromMonth, ...rates };
        await this.prisma.adminCut.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
        return this.view(user, now);
    }

    /** Pays the month that's just ended for whoever gets the cut, once. Safe to call as often as you like. */
    async pay(now = Date.now()): Promise<void> {
        const row = await cutRow(this.prisma);
        if (!row?.runnerId || !row.fromMonth) return;
        const runner = await this.prisma.runner.findUnique({ where: { id: row.runnerId } });
        if (!runner?.ownerId) return;
        const tz = await this.zone(runner);
        const month = previousPeriod(periodAt(now, tz));
        if (month < row.fromMonth || (await this.paid(this.prisma, month))) return;

        const done = await this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM admin_cut WHERE id = 1 FOR UPDATE`;
            if (await this.paid(tx, month)) return null;
            const { since, ...m } = await cutMonth(tx, ratesOf(row), runner.id, month, tz, new Date(now));
            const around = runner.status === 'active';
            const amount = around ? m.eb : 0;
            const into = amount ? await this.bank.depositGig(tx, runner, amount, { kind: 'gig', note: `DEADLINE's cut, ${periodName(month)}`, byName: 'DEADLINE' }) : null;
            await tx.adminCutPayout.create({
                data: { month, runnerId: runner.id, name: runner.handle, since, until: new Date(now), gigs: m.gigs, total: m.total, dt: m.dt, percent: m.percent, eb: amount, banked: into?.label ?? null, note: around ? null : `${runner.handle} is ${runner.status}` },
            });
            return { ...m, eb: amount, into };
        });
        if (!done?.eb) return;
        if (done.into) {
            await this.bank.tellHolders(done.into.accountIds, [runner.ownerId]);
            if (done.into.crewIds.length) await this.bank.tellCrews(done.into.crewIds);
        }
        await this.tell(runner, done, done.into?.label ?? null);
    }

    /** That month, or a later one (a change of timezone can't go back over one) */
    private async paid(db: Db, month: string) {
        return !!(await db.adminCutPayout.count({ where: { month: { gte: month } } }));
    }

    private async zone(runner: Pick<Runner, 'ownerId'>) {
        return (await zonesOf(this.prisma, [runner.ownerId])).get(runner.ownerId!)!;
    }

    private async tell(runner: Runner, cut: CutNow, banked: string | null) {
        const path = `/runners/${runner.slug}/${banked ? 'bank' : 'downtime'}`;
        await this.notify.send('payouts', [runner.ownerId], cutMessage(runner.handle, cut, banked, this.emoji.get, `${config.PUBLIC_URL}${path}`)).catch((err) => this.logger.error(`Couldn't DM ${runner.handle}'s cut: ${err}`));
        await this.chats
            ?.system(runner.ownerId!, '', [], {
                icon: '🗃️',
                title: `DEADLINE's cut: ${periodName(cut.month)}`,
                lines: [`**${runner.handle}** gets ${percentText(cut.percent)} of the ${eb(cut.total)} that ${cut.gigs === 1 ? '1 gig' : `${cut.gigs} gigs`} paid out.`],
                fields: [{ name: 'Cut', value: eb(cut.eb) }, { name: banked ? 'Deposited to' : 'Not banked', value: banked ?? 'on your sheet' }],
                tone: 'green',
                link: { label: banked ? 'Open bank' : 'Open lifestyle', path },
            })
            .catch((err) => this.logger.error(`Couldn't tell ${runner.handle} about their cut: ${err}`));
    }
}
