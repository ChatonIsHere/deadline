import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import type { Runner, Subscription } from '@prisma/client';
import { zonesOf } from '../auth/zones';
import { owedOf } from '../bank/rent-account';
import { BankService } from '../bank/bank.service';
import { ChatsService } from '../chats/chats.service';
import { rankMap } from '../prisma/json';
import { PrismaService } from '../prisma/prisma.service';
import { periodAt, periodName, periodStart } from '../shared/downtime';
import type { Me } from '../shared/schemas';
import { addMonths, daysUnpaid, freeBecause, GRACE_DAYS, MAX_SUBSCRIPTIONS, monthlySubscriptions, type SubscriptionInput, type SubscriptionPeriod, type SubscriptionsView, type SubscriptionView } from '../shared/subscriptions';

const DAY = 24 * 60 * 60 * 1000;

/**
 * A runner's subscriptions (shared/subscriptions.ts), which the month start puts on their bill,
 * and the clock on a bill that isn't paid: past the week's grace, DEADLINE tells their player each
 * day it's a Death Save until they pay. A month they can still skip (no game the month before, and
 * no DT spent from it) needs paying by nobody, so it runs no clock.
 */
@Injectable()
export class SubscriptionsService {
    private readonly logger = new Logger(SubscriptionsService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
        @Optional() private readonly chats?: ChatsService,
    ) {}

    private async managed(user: Me, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!runner.ownerId) throw new BadRequestException('NPCs have no subscriptions.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        return runner;
    }

    async view(user: Me, runnerId: string): Promise<SubscriptionsView> {
        const runner = await this.managed(user, runnerId);
        const rows = await this.prisma.subscription.findMany({ where: { runnerId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
        const zone = (await zonesOf(this.prisma, [runner.ownerId!])).get(runner.ownerId!)!;
        const next = addMonths(periodAt(Date.now(), zone), 1);
        const lifestyle = runner.foundLifestyle ?? runner.lifestyle;
        const exec = rankMap(runner.roleRanks).Exec ?? 0;
        return {
            subscriptions: rows.map((s): SubscriptionView => ({ id: s.id, entry: s.entry, name: s.name, cost: s.cost, period: s.period as SubscriptionPeriod, covered: s.covered, note: s.note, free: freeBecause(s, lifestyle, exec), paidThrough: s.paidThrough })),
            nextMonth: monthlySubscriptions(rows, next, lifestyle, exec),
        };
    }

    async add(user: Me, runnerId: string, input: SubscriptionInput): Promise<SubscriptionsView> {
        const runner = await this.managed(user, runnerId);
        if ((await this.prisma.subscription.count({ where: { runnerId } })) >= MAX_SUBSCRIPTIONS) throw new BadRequestException(`${MAX_SUBSCRIPTIONS} subscriptions at most.`);
        await this.prisma.subscription.create({ data: { runnerId, entry: input.entry ?? null, name: input.name, cost: input.cost, period: input.period, covered: input.covered ?? false, note: input.note ?? '' } });
        this.bank.tell([runner.ownerId]);
        return this.view(user, runnerId);
    }

    private async own(runnerId: string, id: string): Promise<Subscription> {
        const row = await this.prisma.subscription.findFirst({ where: { id, runnerId } });
        if (!row) throw new NotFoundException('No such subscription.');
        return row;
    }

    async edit(user: Me, runnerId: string, id: string, input: SubscriptionInput): Promise<SubscriptionsView> {
        const runner = await this.managed(user, runnerId);
        const row = await this.own(runnerId, id);
        // Made yearly, or a year's cost changed: what it's paid through stands
        await this.prisma.subscription.update({ where: { id: row.id }, data: { name: input.name, cost: input.cost, period: input.period, covered: input.covered ?? false, note: input.note ?? '', paidThrough: input.period === 'year' ? row.paidThrough : null } });
        this.bank.tell([runner.ownerId]);
        return this.view(user, runnerId);
    }

    async remove(user: Me, runnerId: string, id: string): Promise<SubscriptionsView> {
        const runner = await this.managed(user, runnerId);
        const row = await this.own(runnerId, id);
        const zone = (await zonesOf(this.prisma, [runner.ownerId!])).get(runner.ownerId!)!;
        await this.prisma.$transaction(async (tx) => {
            // A vehicle's parking lasts out the month it's paid for
            await tx.vehicle.updateMany({ where: { parkingSubId: row.id }, data: { rentedUntil: new Date(periodStart(addMonths(periodAt(Date.now(), zone), 1), zone)) } });
            await tx.subscription.delete({ where: { id: row.id } });
        });
        this.bank.tell([runner.ownerId]);
        return this.view(user, runnerId);
    }

    /** Bills past the week's grace: a Death Save a day, told once a day, until they're paid (or skipped) */
    @Cron('7 * * * *')
    async starving(now = Date.now()): Promise<number> {
        const owed = await this.prisma.downtimeEntry.findMany({
            where: { kind: 'monthly', billed: true, paidAt: null, rent: { gt: 0 }, createdAt: { lte: new Date(now - GRACE_DAYS * DAY) }, runner: { status: 'active', ownerId: { not: null } } },
            include: { runner: true },
            orderBy: { createdAt: 'asc' },
        });
        let told = 0;
        for (const e of owed) {
            // Told in the last day already (an hour's slack, so the hourly check doesn't slip a day)
            if (e.starvingAt && now - e.starvingAt.getTime() < DAY - 60 * 60 * 1000) continue;
            if (await this.canSkip(e)) continue;
            const { count } = await this.prisma.downtimeEntry.updateMany({ where: { id: e.id, starvingAt: e.starvingAt }, data: { starvingAt: new Date(now) } });
            if (!count) continue;
            told++;
            const days = daysUnpaid(e.createdAt.getTime(), now);
            const r = e.runner;
            this.chats
                ?.system(r.ownerId!, '', [], {
                    icon: '💀',
                    title: `${r.handle}'s ${periodName(e.month)} bills are unpaid`,
                    lines: [`${days} days now: past the week's grace, it's a death save every day until it's paid. roll one today.`],
                    fields: [{ name: 'Owed', value: `${owedOf(e).total.toLocaleString('en-GB')}eb` }],
                    tone: 'red',
                    link: { label: 'Pay it', path: `/runners/${r.slug}/bank` },
                })
                .catch((err) => this.logger.warn(`Couldn't tell ${r.ownerId} about unpaid bills: ${err}`));
        }
        return told;
    }

    /** Still the runner's month, with no game the month before and no DT spent: it can be skipped, so it needn't be paid */
    private async canSkip(e: { runnerId: string; month: string; skippable: boolean }): Promise<boolean> {
        if (!e.skippable) return false;
        return !(await this.prisma.downtimeEntry.count({ where: { runnerId: e.runnerId, month: e.month, kind: 'spend' } }));
    }
}
