import { randomInt } from 'node:crypto';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import type { NightMarket, Runner } from '@prisma/client';
import { ChatsService } from '../chats/chats.service';
import { rankMap, stringList } from '../prisma/json';
import { PrismaService } from '../prisma/prisma.service';
import {
    FIXER_ROLE,
    GOODS,
    MIDNIGHT_MARKET_RANK,
    type MarketRolls,
    NIGHT_MARKET_RANK,
    type NightMarketEdit,
    type NightMarketInput,
    type NightMarketsView,
    type NightMarketView,
    rollMarket,
} from '../shared/night-market';
import type { Me } from '../shared/schemas';

const isFixer = (r: Pick<Runner, 'role' | 'extraRoles'>) => r.role === FIXER_ROLE || stringList(r.extraRoles).includes(FIXER_ROLE);
const rankOf = (r: Pick<Runner, 'roleRanks'>) => rankMap(r.roleRanks)[FIXER_ROLE] ?? 0;
const monthOf = (now: number) => new Date(now).toISOString().slice(0, 7);
const toView = (m: NightMarket): NightMarketView => ({
    id: m.id,
    month: m.month,
    name: m.name,
    where: m.where,
    rolls: m.rolls as unknown as MarketRolls,
    midnightItems: m.midnightItems,
    note: m.note,
    posted: !!m.postedAt,
    at: m.createdAt.getTime(),
});

/**
 * A Fixer's Night Markets (shared/night-market.ts): once a month from Operator Rank 5 the board
 * rolls one, and the Fixer can post it to their crews' chats. Their player and admins.
 */
@Injectable()
export class NightMarketService {
    private readonly logger = new Logger(NightMarketService.name);

    constructor(
        private readonly prisma: PrismaService,
        @Optional() private readonly chats?: ChatsService,
    ) {}

    private async fixer(user: Me, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        if (!isFixer(runner)) throw new BadRequestException('Only Fixers set up Night Markets.');
        return runner;
    }

    async view(user: Me, runnerId: string, now = Date.now()): Promise<NightMarketsView> {
        const runner = await this.fixer(user, runnerId);
        const month = monthOf(now);
        const rows = await this.prisma.nightMarket.findMany({ where: { runnerId }, orderBy: { month: 'desc' }, take: 6 });
        const current = rows.find((m) => m.month === month);
        const rank = rankOf(runner);
        return { rank, month, current: current ? toView(current) : null, past: rows.filter((m) => m !== current).map(toView), canSetUp: rank >= NIGHT_MARKET_RANK && !current };
    }

    /** This month's, rolled by the board; with a Midnight Market inside it from Rank 9 */
    async setUp(user: Me, runnerId: string, input: NightMarketInput, now = Date.now(), die = (sides: number) => randomInt(1, sides + 1)): Promise<NightMarketsView> {
        const runner = await this.fixer(user, runnerId);
        const rank = rankOf(runner);
        if (rank < NIGHT_MARKET_RANK) throw new BadRequestException(`A Fixer sets up Night Markets from Operator Rank ${NIGHT_MARKET_RANK}.`);
        const rolls = rollMarket(die, rank >= MIDNIGHT_MARKET_RANK);
        try {
            await this.prisma.nightMarket.create({ data: { runnerId, month: monthOf(now), name: input.name ?? '', where: input.where ?? '', rolls: rolls as object } });
        } catch {
            throw new ConflictException(`${runner.handle} has set up this month's already.`);
        }
        return this.view(user, runnerId, now);
    }

    async edit(user: Me, runnerId: string, id: string, input: NightMarketEdit): Promise<NightMarketsView> {
        await this.fixer(user, runnerId);
        const { count } = await this.prisma.nightMarket.updateMany({ where: { id, runnerId }, data: { name: input.name ?? '', where: input.where ?? '', midnightItems: input.midnightItems ?? '', note: input.note ?? '' } });
        if (!count) throw new NotFoundException('No such Night Market.');
        return this.view(user, runnerId);
    }

    /** Taken down: for mistakes. It can be set up again this month */
    async remove(user: Me, runnerId: string, id: string): Promise<NightMarketsView> {
        await this.fixer(user, runnerId);
        await this.prisma.nightMarket.deleteMany({ where: { id, runnerId } });
        return this.view(user, runnerId);
    }

    /** Posted in the chats of every crew the Fixer is in: what's on the shelves, and where */
    async post(user: Me, runnerId: string, id: string): Promise<{ crews: number }> {
        const runner = await this.fixer(user, runnerId);
        const m = await this.prisma.nightMarket.findFirst({ where: { id, runnerId } });
        if (!m) throw new NotFoundException('No such Night Market.');
        if (!this.chats) throw new BadRequestException("Chats aren't set up on this board.");
        const crews = await this.prisma.crewMember.findMany({ where: { runnerId }, select: { crewId: true } });
        if (!crews.length) throw new BadRequestException(`${runner.handle} isn't in a crew.`);
        const rolls = m.rolls as unknown as MarketRolls;
        const notice = {
            icon: '🏮',
            title: `night market: ${m.name || `${runner.handle}'s`}`,
            lines: [`${runner.handle} has a night market set up${m.where ? `: ${m.where}` : ''}.`, ...(rolls.midnight ? [`there's a midnight market inside it, by invitation.`] : [])],
            fields: rolls.goods.map((g) => ({ name: GOODS[g.goods].label, value: g.items.map((i) => i.text).join('\n') })),
            tone: 'yellow' as const,
            link: null,
        };
        for (const c of crews) await this.chats.announce(c.crewId, notice).catch((err) => this.logger.warn(`Couldn't post to crew ${c.crewId}'s chat: ${err}`));
        await this.prisma.nightMarket.update({ where: { id }, data: { postedAt: new Date() } });
        return { crews: crews.length };
    }
}
