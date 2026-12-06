import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { DowntimeActivity, Prisma, Runner } from '@prisma/client';
import { rankMap, stringList } from '../prisma/json';
import { type Db, PrismaService } from '../prisma/prisma.service';
import type { ActivityInput, DowntimeActivityView, Me, RunnerActivity } from '../shared/schemas';

const INCLUDE = { crews: { select: { crewId: true } }, players: { select: { userId: true } } } as const satisfies Prisma.DowntimeActivityInclude;
type Row = Prisma.DowntimeActivityGetPayload<{ include: typeof INCLUDE }>;
const ORDER = [{ position: 'asc' }, { createdAt: 'asc' }] satisfies Prisma.DowntimeActivityOrderByWithRelationInput[];

const view = (a: Row): DowntimeActivityView => ({
    id: a.id,
    name: a.name,
    description: a.description,
    dt: a.dt,
    note: a.note,
    role: a.role,
    bands: { low: a.bandLow, mid: a.bandMid, high: a.bandHigh },
    audience: a.audience,
    crewIds: a.crews.map((c) => c.crewId),
    playerIds: a.players.map((p) => p.userId),
    builtIn: a.builtIn,
    dice: a.dice,
    rollUse: a.rollUse,
});

/** What a rank in a role gives: the band for 1-4, 5-7 or 8-10. */
const bandFor = (a: Pick<DowntimeActivity, 'bandLow' | 'bandMid' | 'bandHigh'>, rank: number | null) => (rank === null ? null : rank <= 4 ? a.bandLow : rank <= 7 ? a.bandMid : a.bandHigh);

/**
 * The activities a runner can pick on their downtime panel: everyone's, their crews', their
 * player's, and of those set for a role, the ones for roles they have, with what their rank
 * gives. A plain function, like perksOf, so downtime needn't depend on this service.
 */
export async function activitiesFor(db: Db, r: Pick<Runner, 'id' | 'ownerId' | 'role' | 'extraRoles' | 'roleRanks'>): Promise<RunnerActivity[]> {
    if (!r.ownerId) return [];
    const crewIds = (await db.crewMember.findMany({ where: { runnerId: r.id }, select: { crewId: true } })).map((c) => c.crewId);
    const roles = [r.role, ...stringList(r.extraRoles)];
    const ranks = rankMap(r.roleRanks);
    const rows = await db.downtimeActivity.findMany({
        where: {
            AND: [
                { OR: [{ audience: 'everyone' }, { audience: 'crews', crews: { some: { crewId: { in: crewIds } } } }, { audience: 'players', players: { some: { userId: r.ownerId } } }] },
                { OR: [{ role: null }, { role: { in: roles } }] },
            ],
        },
        orderBy: ORDER,
    });
    return rows.map((a) => {
        const rank = a.role ? (ranks[a.role] ?? null) : null;
        const banded = !!(a.bandLow || a.bandMid || a.bandHigh);
        return { id: a.id, name: a.name, description: a.description, dt: a.dt, note: a.note, role: a.role, rank, band: a.role ? bandFor(a, rank) : a.bandLow, needsRank: !!a.role && banded && rank === null, dice: a.dice, rollUse: a.rollUse };
    });
}

/** Admins' list of downtime activities: making, editing, ordering and deleting them, built-in ones included. */
@Injectable()
export class ActivitiesService {
    constructor(private readonly prisma: PrismaService) {}

    async list(user: Pick<Me, 'isAdmin'>): Promise<DowntimeActivityView[]> {
        this.admin(user);
        return (await this.prisma.downtimeActivity.findMany({ include: INCLUDE, orderBy: ORDER })).map(view);
    }

    async create(user: Pick<Me, 'isAdmin'>, input: ActivityInput): Promise<DowntimeActivityView> {
        this.admin(user);
        const last = await this.prisma.downtimeActivity.aggregate({ _max: { position: true } });
        const row = await this.prisma.downtimeActivity.create({ data: { ...this.fields(input), position: (last._max.position ?? -1) + 1, ...this.audience(input) }, include: INCLUDE });
        return view(row);
    }

    async update(user: Pick<Me, 'isAdmin'>, id: string, input: ActivityInput): Promise<DowntimeActivityView> {
        this.admin(user);
        await this.row(id);
        const row = await this.prisma.$transaction(async (tx) => {
            await tx.downtimeActivityCrew.deleteMany({ where: { activityId: id } });
            await tx.downtimeActivityPlayer.deleteMany({ where: { activityId: id } });
            return tx.downtimeActivity.update({ where: { id }, data: { ...this.fields(input), ...this.audience(input) }, include: INCLUDE });
        });
        return view(row);
    }

    async remove(user: Pick<Me, 'isAdmin'>, id: string): Promise<void> {
        this.admin(user);
        await this.row(id);
        await this.prisma.downtimeActivity.delete({ where: { id } });
    }

    /** Puts them in this order. Any left out keep theirs, after these. */
    async reorder(user: Pick<Me, 'isAdmin'>, ids: string[]): Promise<DowntimeActivityView[]> {
        this.admin(user);
        await this.prisma.$transaction(ids.map((id, position) => this.prisma.downtimeActivity.updateMany({ where: { id }, data: { position } })));
        return this.list(user);
    }

    private fields(input: ActivityInput) {
        return { name: input.name, description: input.description, dt: input.dt, note: input.note, role: input.role || null, bandLow: input.bands.low, bandMid: input.bands.mid, bandHigh: input.bands.high, audience: input.audience, dice: input.dice, rollUse: input.rollUse };
    }

    /** The crews or players it's for, when it isn't for everyone */
    private audience(input: ActivityInput) {
        return {
            crews: { create: input.audience === 'crews' ? [...new Set(input.crewIds)].map((crewId) => ({ crewId })) : [] },
            players: { create: input.audience === 'players' ? [...new Set(input.playerIds)].map((userId) => ({ userId })) : [] },
        };
    }

    private admin(user: Pick<Me, 'isAdmin'>) {
        if (!user.isAdmin) throw new ForbiddenException();
    }

    private async row(id: string) {
        const row = await this.prisma.downtimeActivity.findUnique({ where: { id } });
        if (!row) throw new NotFoundException('No such activity.');
        return row;
    }
}
