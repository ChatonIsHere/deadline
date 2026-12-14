import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import type { Prisma } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { stringList } from '../prisma/json';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { canManageCrew, canSeeInventory, isFounderRank } from '../shared/permissions';
import {
    isOpenPlan,
    MAX_OPEN_PLANS,
    type PlanCheckInput,
    type PlanDecideInput,
    type PlanInput,
    planItemName,
    type PlanNewInput,
    planOrder,
    type PlanOrderInput,
    type PlanStatus,
    planTotal,
    type PlansView,
    type PlanView,
    type PlanVoteInput,
    voteOutcome,
    votesNeeded,
} from '../shared/plans';
import type { CrewView, Me } from '../shared/schemas';
import { CrewsService } from './crews.service';
import { HqService } from './hq.service';

const INCLUDE = { items: { include: { account: { select: { name: true } } }, orderBy: { position: 'asc' } }, votes: { orderBy: { at: 'asc' } } } as const satisfies Prisma.CrewPlanInclude;
type Row = Prisma.CrewPlanGetPayload<{ include: typeof INCLUDE }>;

/** Over and done with ones the page shows */
const PAST_SHOWN = 50;
const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
const status = (row: { status: string }) => row.status as PlanStatus;

/**
 * A crew's projects (src/shared/plans.ts). Its players put them forward with their costs and vote:
 * one vote for each of their active runners, 75% of those to pass. Founders vote like anyone, and can
 * also settle one whatever the vote says. Approved ones queue in the order the runners picked, and
 * their costs are checked off one at a time, by founders or whoever put it forward. Only founders
 * pay a cost out of the projects account. Admins do what founders can.
 */
@Injectable()
export class PlansService {
    private readonly logger = new Logger(PlansService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly crews: CrewsService,
        private readonly hq: HqService,
        private readonly bank: BankService,
    ) {}

    async view(user: Me, crewId: string): Promise<PlansView> {
        return this.show(user, await this.crewFor(user, crewId));
    }

    async create(user: Me, crewId: string, { runnerId, ...input }: PlanNewInput): Promise<PlansView> {
        const crew = await this.crewFor(user, crewId);
        const runner = this.voting(user, crew, runnerId);
        await this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM crews WHERE id = ${crewId}::uuid FOR UPDATE`;
            if ((await tx.crewPlan.count({ where: { crewId, status: { in: ['voting', 'approved'] } } })) >= MAX_OPEN_PLANS) throw new BadRequestException(`A crew can have ${MAX_OPEN_PLANS} projects going at once. Finish one first.`);
            const plan = await tx.crewPlan.create({ data: { crewId, name: input.name, description: input.description, byUserId: user.id, byName: runner.handle } });
            await this.setItems(tx, plan, input);
        });
        this.putForward(user, crew, input, runner.id);
        return this.show(user, crew);
    }

    /** Changes what it is or costs. Votes were for what it was, so they're cleared and it goes back to the vote. Not once any of it has been dealt with. */
    async edit(user: Me, crewId: string, planId: string, input: PlanInput): Promise<PlansView> {
        const crew = await this.crewFor(user, crewId);
        await this.prisma.$transaction(async (tx) => {
            const plan = await this.lock(tx, crewId, planId);
            this.leads(user, crew, plan);
            if (status(plan) === 'done' || status(plan) === 'dropped' || plan.items.some((i) => i.doneAt)) throw new BadRequestException("Work on it has started, so it can't be changed. Put forward another project for what's extra.");
            await tx.crewPlanVote.deleteMany({ where: { planId } });
            await tx.crewPlanItem.deleteMany({ where: { planId } });
            await tx.crewPlan.update({ where: { id: planId }, data: { name: input.name, description: input.description, status: 'voting', version: { increment: 1 }, first: false, decidedAt: null, decidedBy: null, closedAt: null } });
            await this.setItems(tx, plan, input);
        });
        this.putForward(user, crew, input, undefined, true);
        return this.show(user, crew);
    }

    /** Takes it off the list for good. Not once any of it has been paid or checked off: that's a record of money. */
    async remove(user: Me, crewId: string, planId: string): Promise<PlansView> {
        const crew = await this.crewFor(user, crewId);
        await this.prisma.$transaction(async (tx) => {
            const plan = await this.lock(tx, crewId, planId);
            this.leads(user, crew, plan);
            if (plan.items.some((i) => i.doneAt)) throw new BadRequestException("Some of it is checked off, so it stays on record. A founder can drop it instead.");
            await tx.crewPlan.delete({ where: { id: planId } });
        });
        return this.show(user, crew);
    }

    async vote(user: Me, crewId: string, planId: string, { runnerId, yes, version }: PlanVoteInput): Promise<PlansView> {
        const crew = await this.crewFor(user, crewId);
        const { handle: name } = this.voting(user, crew, runnerId);
        const settled = await this.prisma.$transaction(async (tx) => {
            const plan = await this.lock(tx, crewId, planId);
            if (status(plan) !== 'voting') throw new ConflictException('The vote on it is over.');
            if (plan.version !== version) throw new ConflictException('It changed while you were reading it. Have another look before you vote.');
            await tx.crewPlanVote.upsert({ where: { planId_runnerId: { planId, runnerId } }, create: { planId, runnerId, crewId, name, yes }, update: { name, yes, at: new Date() } });
            return this.settle(tx, crew, planId);
        });
        if (settled) this.tellSettled(crew, settled);
        return this.show(user, crew);
    }

    /** A founder settles it whatever the vote says: approves one in the vote, turned down or dropped, turns one down, or drops an approved one. */
    async decide(user: Me, crewId: string, planId: string, { to }: PlanDecideInput): Promise<PlansView> {
        const crew = await this.founders(user, crewId);
        const plan = await this.prisma.$transaction(async (tx) => {
            const plan = await this.lock(tx, crewId, planId);
            const from = { approved: ['voting', 'declined', 'dropped'], declined: ['voting'], dropped: ['approved'] }[to];
            if (!from.includes(plan.status)) throw new ConflictException('It moved on while you were reading it. Have another look.');
            const now = new Date();
            await tx.crewPlan.update({ where: { id: planId }, data: { status: to, first: false, decidedAt: now, decidedBy: this.nameOf(user, crew), closedAt: to === 'approved' ? null : now } });
            return plan;
        });
        this.hq.post(user, crewId, {
            ...{
                approved: { icon: '✅', title: `Approved: ${plan.name}`, tone: 'green' as const },
                declined: { icon: '🚫', title: `Turned down: ${plan.name}`, tone: 'red' as const },
                dropped: { icon: '🚫', title: `Dropped: ${plan.name}`, tone: 'red' as const },
            }[to],
            lines: [to === 'dropped' ? 'No more work on it.' : "A founder's call, over the vote."],
            tab: 'projects',
        });
        return this.show(user, crew);
    }

    /** The order one of this player's runners wants the open ones done in. */
    async order(user: Me, crewId: string, { runnerId, plans }: PlanOrderInput): Promise<PlansView> {
        const crew = await this.crewFor(user, crewId);
        this.voting(user, crew, runnerId);
        const open = new Set((await this.prisma.crewPlan.findMany({ where: { crewId, status: { in: ['voting', 'approved'] } }, select: { id: true } })).map((p) => p.id));
        const wanted = [...new Set(plans)].filter((id) => open.has(id));
        await this.prisma.crewPlanOrder.upsert({ where: { crewId_runnerId: { crewId, runnerId } }, create: { crewId, runnerId, plans: wanted }, update: { plans: wanted } });
        return this.show(user, crew);
    }

    /** A founder puts one approved project ahead of the crew's order, or lets the order stand again. */
    async setFirst(user: Me, crewId: string, planId: string, first: boolean): Promise<PlansView> {
        const crew = await this.founders(user, crewId);
        await this.prisma.$transaction(async (tx) => {
            const plan = await this.lock(tx, crewId, planId);
            if (first && status(plan) !== 'approved') throw new BadRequestException('Only an approved project can go first.');
            await tx.crewPlan.updateMany({ where: { crewId, first: true }, data: { first: false } });
            if (first) await tx.crewPlan.update({ where: { id: planId }, data: { first } });
        });
        return this.show(user, crew);
    }

    /** Which of the crew's accounts projects are paid from. */
    async setAccount(user: Me, crewId: string, accountId: string | null): Promise<PlansView> {
        const crew = await this.founders(user, crewId);
        if (accountId) await this.bank.crewAccount(this.prisma, crewId, accountId);
        await this.prisma.crew.update({ where: { id: crewId }, data: { plansAccountId: accountId } });
        return this.show(user, crew);
    }

    /** Checks a cost off, paying it out of the projects account if a founder says so. The last one finishes the project. */
    async check(user: Me, crewId: string, planId: string, itemId: string, { paid, fromAccount }: PlanCheckInput): Promise<PlansView> {
        const crew = await this.crewFor(user, crewId);
        if (fromAccount && !canManageCrew(user, crew)) throw new ForbiddenException(`Only the ${crew.ranks[0]} rank pays out of the projects account.`);
        const byName = this.nameOf(user, crew);
        const { plan, item, spent, finished } = await this.prisma.$transaction(async (tx) => {
            const plan = await this.lock(tx, crewId, planId);
            this.leads(user, crew, plan);
            if (status(plan) !== 'approved') throw new BadRequestException('Only an approved project is worked on.');
            const item = plan.items.find((i) => i.id === itemId);
            if (!item) throw new NotFoundException("That isn't one of its costs.");
            if (item.doneAt) throw new ConflictException(`${item.name} is already checked off.`);
            let spent: Awaited<ReturnType<HqService['spend']>> | null = null;
            if (fromAccount && paid) {
                const { plansAccountId } = await tx.crew.findUniqueOrThrow({ where: { id: crewId }, select: { plansAccountId: true } });
                if (!plansAccountId) throw new BadRequestException('Pick an account for projects first.');
                spent = await this.hq.spend(tx, crewId, plansAccountId, paid, { note: `${plan.name}: ${planItemName(item)}`, byUserId: user.id, byName: user.name });
            }
            const now = new Date();
            await tx.crewPlanItem.update({ where: { id: itemId }, data: { doneAt: now, doneBy: byName, paid, accountId: spent?.account.id ?? null } });
            const finished = plan.items.every((i) => i.id === itemId || i.doneAt);
            if (finished) await tx.crewPlan.update({ where: { id: planId }, data: { status: 'done', first: false, closedAt: now } });
            return { plan, item, spent, finished };
        });
        if (spent) {
            await this.bank.tellCrews([crewId]);
            this.hq.post(user, crewId, null, undefined, { amount: paid, from: spent.account.name, to: null, note: `${plan.name}: ${planItemName(item)}`, balance: { account: spent.account.name, amount: spent.left } });
        }
        if (finished) {
            const total = plan.items.reduce((sum, i) => sum + (i.id === itemId ? paid : (i.paid ?? 0)), 0);
            this.hq.post(user, crewId, { icon: '🎉', title: `Finished: ${plan.name}`, fields: [{ name: 'Came to', value: eb(total) }, { name: 'Planned', value: eb(planTotal(plan.items)) }], tone: 'green', tab: 'projects' });
        }
        return this.show(user, crew);
    }

    /** Not dealt with after all. What an account paid goes back in, so that takes a founder. */
    async uncheck(user: Me, crewId: string, planId: string, itemId: string): Promise<PlansView> {
        const crew = await this.crewFor(user, crewId);
        const refunded = await this.prisma.$transaction(async (tx) => {
            const plan = await this.lock(tx, crewId, planId);
            this.leads(user, crew, plan);
            if (status(plan) !== 'approved' && status(plan) !== 'done') throw new BadRequestException("It isn't being worked on.");
            const item = plan.items.find((i) => i.id === itemId);
            if (!item?.doneAt) throw new ConflictException("That isn't checked off.");
            const refund = item.accountId ? (item.paid ?? 0) : 0;
            if (refund && !canManageCrew(user, crew)) throw new ForbiddenException(`It was paid out of the crew's money, so only the ${crew.ranks[0]} rank can undo it.`);
            if (refund) await this.hq.unspend(tx, crewId, item.accountId!, refund, { note: `Put back: ${plan.name}: ${planItemName(item)}`, byUserId: user.id, byName: user.name });
            await tx.crewPlanItem.update({ where: { id: itemId }, data: { doneAt: null, doneBy: null, paid: null, accountId: null } });
            if (status(plan) === 'done') await tx.crewPlan.update({ where: { id: planId }, data: { status: 'approved', closedAt: null } });
            return refund;
        });
        if (refunded) await this.bank.tellCrews([crewId]);
        return this.show(user, crew);
    }

    /** Who can vote changes as runners join, leave and retire, so what's in the vote is counted again now and then. */
    @Cron('*/5 * * * *')
    async recount() {
        const crewIds = (await this.prisma.crewPlan.findMany({ where: { status: 'voting', votes: { some: {} } }, distinct: ['crewId'], select: { crewId: true } })).map((p) => p.crewId);
        for (const crewId of crewIds) {
            try {
                const crew = await this.crews.get(crewId);
                const plans = await this.prisma.crewPlan.findMany({ where: { crewId, status: 'voting' }, select: { id: true } });
                for (const { id } of plans) {
                    const settled = await this.prisma.$transaction(async (tx) => {
                        const plan = await this.lock(tx, crewId, id).catch(() => null);
                        return plan && status(plan) === 'voting' ? this.settle(tx, crew, id) : null;
                    });
                    if (settled) this.tellSettled(crew, settled);
                }
            } catch (err) {
                this.logger.error(`Couldn't recount crew ${crewId}'s votes: ${err}`);
            }
        }
    }

    // ---- Helpers

    /** Approves or turns down one in the vote if its votes have settled it. Inside its lock. */
    private async settle(tx: Tx, crew: CrewView, planId: string): Promise<(Row & { to: 'approved' | 'declined' }) | null> {
        const plan = await tx.crewPlan.findUniqueOrThrow({ where: { id: planId }, include: INCLUDE });
        const voters = this.voters(crew);
        const votes = plan.votes.filter((v) => voters.has(v.runnerId));
        const yes = votes.filter((v) => v.yes).length;
        const to = voteOutcome(voters.size, yes, votes.length - yes);
        if (!to) return null;
        const now = new Date();
        await tx.crewPlan.update({ where: { id: planId }, data: { status: to, decidedAt: now, decidedBy: null, closedAt: to === 'declined' ? now : null } });
        return { ...plan, votes, to };
    }

    private tellSettled(crew: CrewView, plan: Row & { to: 'approved' | 'declined' }) {
        const yes = plan.votes.filter((v) => v.yes).length;
        this.hq.announce(crew, {
            ...(plan.to === 'approved' ? { icon: '✅', title: `Voted through: ${plan.name}`, tone: 'green' as const } : { icon: '🚫', title: `Voted down: ${plan.name}`, tone: 'red' as const }),
            fields: [
                { name: 'For', value: String(yes) },
                { name: 'Against', value: String(plan.votes.length - yes) },
                { name: 'Cost', value: eb(planTotal(plan.items)) },
            ],
            tab: 'projects',
        });
    }

    private putForward(user: Me, crew: CrewView, input: PlanInput, runnerId?: string, changed = false) {
        this.hq.post(
            user,
            crew.id,
            {
                icon: '🗳️',
                title: `${changed ? 'Changed, and back to the vote' : 'Up for a vote'}: ${input.name}`,
                lines: [`It needs ${votesNeeded(this.voters(crew).size)} of the crew's ${this.voters(crew).size} votes.`],
                fields: [{ name: 'Cost', value: eb(planTotal(input.items)) }],
                tone: 'cyan',
                tab: 'projects',
                label: 'Vote',
            },
            runnerId,
        );
    }

    private async setItems(tx: Tx, plan: { id: string; crewId: string }, input: PlanInput) {
        await tx.crewPlanItem.createMany({ data: input.items.map((i, position) => ({ planId: plan.id, crewId: plan.crewId, position, ...i })) });
    }

    /** The runners who can vote, by ID: the crew's active ones with a player. */
    private voters(crew: CrewView): Map<string, CrewView['members'][number]> {
        return new Map(crew.members.filter((m) => m.ownerId && m.status === 'active').map((m) => [m.id, m]));
    }

    /** This player's runner with a vote in the crew, or a refusal. Admins don't vote as other people's. */
    private voting(user: Me, crew: CrewView, runnerId: string) {
        const runner = this.voters(crew).get(runnerId);
        if (runner?.ownerId !== user.id) throw new ForbiddenException(`Pick one of your own active runners in ${crew.name}.`);
        return runner;
    }

    /** Who they act as: their founder runner, or their first. Admins outside the crew go by their own name. */
    private nameOf(user: Me, crew: CrewView): string {
        const mine = [...this.voters(crew).values()].filter((m) => m.ownerId === user.id);
        return (mine.find((m) => isFounderRank(crew, m.rank)) ?? mine[0])?.handle ?? user.name;
    }

    private async lock(tx: Tx, crewId: string, planId: string): Promise<Row> {
        await tx.$queryRaw`SELECT id FROM crew_plans WHERE id = ${planId}::uuid FOR UPDATE`;
        const plan = await tx.crewPlan.findFirst({ where: { id: planId, crewId }, include: INCLUDE });
        if (!plan) throw new NotFoundException('That project is gone.');
        return plan;
    }

    private async crewFor(user: Me, crewId: string): Promise<CrewView> {
        const crew = await this.crews.get(crewId);
        if (!canSeeInventory(user, crew)) throw new ForbiddenException('Only the crew can see its projects.');
        return crew;
    }

    private async founders(user: Me, crewId: string): Promise<CrewView> {
        const crew = await this.crewFor(user, crewId);
        if (!canManageCrew(user, crew)) throw new ForbiddenException(`Only the ${crew.ranks[0]} rank does that.`);
        return crew;
    }

    /** Whoever put it forward (while they're in the crew), founders and admins */
    private leads(user: Me, crew: CrewView, plan: { byUserId: string }) {
        if (plan.byUserId !== user.id && !canManageCrew(user, crew)) throw new ForbiddenException(`Only whoever put it forward and the ${crew.ranks[0]} rank do that.`);
    }

    private async show(user: Me, crew: CrewView): Promise<PlansView> {
        const crewId = crew.id;
        const [open, past, orders, row] = await Promise.all([
            this.prisma.crewPlan.findMany({ where: { crewId, status: { in: ['voting', 'approved'] } }, include: INCLUDE, orderBy: { createdAt: 'asc' } }),
            this.prisma.crewPlan.findMany({ where: { crewId, status: { notIn: ['voting', 'approved'] } }, include: INCLUDE, orderBy: { closedAt: 'desc' }, take: PAST_SHOWN }),
            this.prisma.crewPlanOrder.findMany({ where: { crewId } }),
            this.prisma.crew.findUniqueOrThrow({ where: { id: crewId }, select: { plansAccount: true } }),
        ]);
        const voters = this.voters(crew);
        const lists = orders.filter((o) => voters.has(o.runnerId)).map((o) => ({ runnerId: o.runnerId, plans: stringList(o.plans) }));
        const mine = [...voters.values()].filter((m) => m.ownerId === user.id);
        const approved = open.filter((p) => status(p) === 'approved').sort((a, b) => (a.decidedAt?.getTime() ?? 0) - (b.decidedAt?.getTime() ?? 0));
        const order = planOrder(approved.map((p) => p.id), lists.map((l) => l.plans));
        const queue = order.map((id) => approved.find((p) => p.id === id)!).sort((a, b) => Number(b.first) - Number(a.first));
        const account = row.plansAccount && !row.plansAccount.closedAt ? row.plansAccount : null;
        const openIds = new Set(open.map((p) => p.id));
        return {
            account: account && { id: account.id, name: account.name, balance: account.shown || canManageCrew(user, crew) ? await this.bank.crewBalance(account.id) : null },
            mine: mine.map((m) => ({ id: m.id, name: m.handle })),
            voters: voters.size,
            needed: votesNeeded(voters.size),
            plans: [...open.filter((p) => status(p) === 'voting'), ...queue, ...past].map((p) => this.toView(user, voters, p)),
            myOrders: Object.fromEntries(lists.filter((l) => mine.some((m) => m.id === l.runnerId)).map((l) => [l.runnerId, l.plans.filter((id) => openIds.has(id))])),
            orders: lists.filter((l) => l.plans.some((id) => openIds.has(id))).length,
        };
    }

    private toView(user: Me, voters: Map<string, CrewView['members'][number]>, p: Row): PlanView {
        const voting = status(p) === 'voting';
        // In the vote, only those who can still vote count; after it, the votes as they were
        const votes = voting ? p.votes.filter((v) => voters.has(v.runnerId)) : p.votes;
        return {
            id: p.id,
            name: p.name,
            description: p.description,
            status: status(p),
            version: p.version,
            by: p.byName,
            mine: p.byUserId === user.id,
            at: p.createdAt.getTime(),
            decidedAt: p.decidedAt?.getTime() ?? null,
            decidedBy: p.decidedBy,
            closedAt: p.closedAt?.getTime() ?? null,
            first: p.first && isOpenPlan(status(p)),
            items: p.items.map((i) => ({ id: i.id, name: i.name, reason: i.reason, cost: i.cost, quantity: i.quantity, done: i.doneAt && { at: i.doneAt.getTime(), by: i.doneBy ?? '', paid: i.paid ?? 0, account: i.account?.name ?? null } })),
            votes: {
                yes: votes.filter((v) => v.yes).map((v) => v.name),
                no: votes.filter((v) => !v.yes).map((v) => v.name),
                waiting: voting ? [...voters.values()].filter((m) => !votes.some((v) => v.runnerId === m.id)).map((m) => m.handle) : [],
            },
            myVotes: Object.fromEntries(votes.filter((v) => voters.get(v.runnerId)?.ownerId === user.id).map((v) => [v.runnerId, v.yes])),
        };
    }
}
