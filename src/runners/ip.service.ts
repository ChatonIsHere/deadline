import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Runner } from '@prisma/client';
import { rankMap, stringList } from '../prisma/json';
import { type Db, PrismaService, type Tx } from '../prisma/prisma.service';
import { roleCost } from '../shared/ip';
import type { IpSetInput, IpSpendInput, IpView, Me } from '../shared/schemas';

type Actor = Pick<Me, 'id' | 'isAdmin'>;

/** A runner's Improvement Points and their latest changes. For their player and admins. */
export async function ipView(db: Db, r: Pick<Runner, 'id' | 'ip' | 'ipEarned'>): Promise<IpView> {
    const entries = await db.ipEntry.findMany({ where: { runnerId: r.id }, orderBy: { createdAt: 'desc' }, take: 15, include: { gig: { select: { id: true, name: true } } } });
    return {
        current: r.ip,
        earned: r.ipEarned,
        entries: entries.map((e) => ({ id: e.id, amount: e.amount, kind: e.kind, note: e.note, gig: e.gig, at: e.createdAt.getTime() })),
    };
}

/**
 * A completed gig's IP, in the debrief's transaction: to each runner tracking theirs, onto what
 * they have and what they've earned. Runners who haven't started tracking get nothing recorded:
 * what they set when they start counts it. Once per gig.
 */
export async function creditGigIp(tx: Tx, gig: { id: string; name: string }, amounts: Map<string, number>, byUserId: string) {
    for (const [runnerId, amount] of amounts) {
        if (amount <= 0) continue;
        const { count } = await tx.runner.updateMany({ where: { id: runnerId, ip: { not: null } }, data: { ip: { increment: amount }, ipEarned: { increment: amount } } });
        if (count) await tx.ipEntry.create({ data: { runnerId, amount, kind: 'gig', gigId: gig.id, note: gig.name, createdBy: byUserId } });
    }
}

/**
 * Improvement Points: their player sets what the runner has to start tracking, then spends it
 * (on anything, with a note, or on a role's next rank, which goes up with it). Completed gigs add
 * theirs. Once it's set, only admins correct it.
 */
@Injectable()
export class ImprovementService {
    constructor(private readonly prisma: PrismaService) {}

    /** Starting to track it (their player, once) or correcting it (admins). */
    async set(user: Actor, runnerId: string, { current, earned }: IpSetInput) {
        await this.prisma.$transaction(async (tx) => {
            const runner = await this.lock(tx, user, runnerId);
            const started = runner.ip !== null;
            if (started && !user.isAdmin) throw new ForbiddenException('Only an admin can correct it once it is set.');
            // Players starting out set what they have, which is all they've earned as far as the board knows
            const total = user.isAdmin && earned !== undefined ? earned : started ? Math.max(runner.ipEarned! + (current - runner.ip!), current) : current;
            if (runner.ip === current && runner.ipEarned === total) return;
            await tx.runner.update({ where: { id: runnerId }, data: { ip: current, ipEarned: total } });
            await tx.ipEntry.create({
                data: { runnerId, amount: current - (runner.ip ?? 0), kind: started ? 'correct' : 'set', note: started ? `Corrected to ${current}, ${total} earned` : `Started at ${current}`, createdBy: user.id },
            });
        });
    }

    /**
     * Spending: never more than they have. Raising a role's rank, to any rank above, costs 60 × the
     * new rank, and the rank goes up. A role with no rank set yet (runners from before ranks) can
     * have any rank bought outright, for the same: the cost is the rank's alone.
     */
    async spend(user: Actor, runnerId: string, input: IpSpendInput) {
        await this.prisma.$transaction(async (tx) => {
            const runner = await this.lock(tx, user, runnerId);
            if (runner.ip === null) throw new BadRequestException('Set their IP first.');
            if (input.kind === 'spend') {
                if (input.amount > runner.ip) throw new BadRequestException(`${runner.handle} has ${runner.ip} IP.`);
                await tx.runner.update({ where: { id: runnerId }, data: { ip: runner.ip - input.amount } });
                await tx.ipEntry.create({ data: { runnerId, amount: -input.amount, kind: 'spend', note: input.note, createdBy: user.id } });
                return;
            }
            const roles = [runner.role, ...stringList(runner.extraRoles)];
            if (!roles.includes(input.role)) throw new BadRequestException(`${runner.handle} isn't a ${input.role}.`);
            const ranks = rankMap(runner.roleRanks);
            const rank = ranks[input.role];
            if (!rank && !input.rank) throw new BadRequestException(`Pick the ${input.role} rank to buy.`);
            if (rank >= 10) throw new BadRequestException(`${runner.handle} is ${input.role} 10 already.`);
            const to = input.rank ?? rank + 1;
            if (rank && to <= rank) throw new BadRequestException(`${runner.handle} is ${input.role} ${rank} already.`);
            const cost = roleCost(to);
            if (cost > runner.ip) throw new BadRequestException(`${input.role} ${to} costs ${cost} IP. ${runner.handle} has ${runner.ip}.`);
            await tx.runner.update({ where: { id: runnerId }, data: { ip: runner.ip - cost, roleRanks: { ...ranks, [input.role]: to } } });
            await tx.ipEntry.create({ data: { runnerId, amount: -cost, kind: 'role', note: rank ? `${input.role} ${rank} → ${to}` : `${input.role} ${to}, bought outright`, createdBy: user.id } });
        });
    }

    /** The runner, locked for the change: their player's or any for admins, and not an NPC. */
    private async lock(tx: Tx, user: Actor, runnerId: string): Promise<Runner> {
        await tx.$queryRaw`SELECT id FROM runners WHERE id = ${runnerId}::uuid FOR UPDATE`;
        const runner = await tx.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!runner.ownerId) throw new BadRequestException('NPCs have no IP.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        return runner;
    }
}
