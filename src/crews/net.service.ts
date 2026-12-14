import { randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
    analyse,
    blankDesign,
    floorCount,
    MAX_OWN_NETS,
    netCrafted,
    type NetCrafted,
    type NetCraftedInput,
    type NetCreateInput,
    netCrafter,
    netDesign,
    NET_HOUSE,
    type NetKind,
    type NetListed,
    type NetNewInput,
    type NetSaveInput,
    type NetSummary,
    type NetView,
} from '../shared/net';
import { SERVER_ROOM_BUDGET } from '../shared/hq';
import { canDesignNet, canSeeInventory } from '../shared/permissions';
import type { CrewView, Me } from '../shared/schemas';
import { CrewsService } from './crews.service';
import { HqService } from './hq.service';

const INCLUDE = { vehicle: { select: { id: true, name: true, nickname: true } } } satisfies Prisma.NetArchitectureInclude;
type Row = Prisma.NetArchitectureGetPayload<{ include: typeof INCLUDE }>;

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
const conflict = () => new ConflictException('Someone else saved this design while you worked. Copy what you need and reload.');

/**
 * NET Architectures. A player keeps their own: they make, save and change them, and can share a
 * view-only link that anyone signed in can open (and copy). A crew's are kept with the crew: its
 * HQ's and its vehicles'. The crew's players see those; whoever sets up its inventory and the crew's
 * Netrunners design them. The board prices and checks a design (src/shared/net.ts) but doesn't
 * move eddies.
 */
@Injectable()
export class NetService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly crews: CrewsService,
        private readonly hq: HqService,
    ) {}

    // ---- A player's own

    async mine(user: Me): Promise<NetSummary[]> {
        const rows = await this.prisma.netArchitecture.findMany({ where: { ownerId: user.id, crewId: null }, include: INCLUDE, orderBy: { updatedAt: 'desc' } });
        return rows.map((r) => this.summary(r, user));
    }

    async createOwn(user: Me, input: NetNewInput): Promise<NetView> {
        await this.roomFor(user);
        const row = await this.prisma.netArchitecture.create({
            data: { ownerId: user.id, ownerName: user.name, kind: 'personal', forVehicle: input.vehicle, name: input.name, design: blankDesign(input.vehicle), settings: NET_HOUSE, crafter: netCrafter.parse({}), byName: user.name },
            include: INCLUDE,
        });
        return this.toView(row, user, true);
    }

    /** A view-only link for one of their own. Shared again, it gets a new link and the old one stops working. */
    async share(user: Me, netId: string, on: boolean): Promise<NetView> {
        const row = await this.own(user, netId);
        const updated = await this.prisma.netArchitecture.update({ where: { id: row.id }, data: { shareToken: on ? randomBytes(12).toString('base64url') : null, updatedAt: row.updatedAt }, include: INCLUDE });
        return this.toView(updated, user, true);
    }

    /** What a shared link shows: anyone signed in can look, nobody can change it. */
    async shared(user: Me, token: string): Promise<NetView> {
        const row = await this.prisma.netArchitecture.findUnique({ where: { shareToken: token }, include: INCLUDE });
        if (!row) throw new NotFoundException("That link doesn't work any more. Ask for a new one.");
        return this.toView(row, user, row.ownerId === user.id);
    }

    /** Copies something they can see into their own: a shared link's, a crew's, or one of theirs. */
    async copy(user: Me, from: { netId?: string; token?: string }): Promise<NetView> {
        const row = from.token
            ? await this.prisma.netArchitecture.findUnique({ where: { shareToken: from.token }, include: INCLUDE })
            : await this.prisma.netArchitecture.findUnique({ where: { id: from.netId }, include: INCLUDE });
        if (!row) throw new NotFoundException('No such NET Architecture.');
        if (!from.token) await this.access(user, row);
        await this.roomFor(user);
        const { design } = this.parts(row);
        const copy = await this.prisma.netArchitecture.create({
            data: { ownerId: user.id, ownerName: user.name, kind: 'personal', forVehicle: row.forVehicle, name: `${this.title(row).replace(/^./, (l) => l.toUpperCase())} (copy)`.slice(0, 80), design, settings: NET_HOUSE, crafter: netCrafter.parse({}), byName: user.name },
            include: INCLUDE,
        });
        return this.toView(copy, user, true);
    }

    // ---- A crew's

    async list(user: Me, crewId: string): Promise<NetListed[]> {
        await this.crewFor(user, crewId);
        const rows = await this.prisma.netArchitecture.findMany({ where: { crewId }, include: INCLUDE, orderBy: [{ kind: 'asc' }, { createdAt: 'asc' }] });
        return rows.map((r) => ({ ...this.summary(r, user), design: this.parts(r).design }));
    }

    async create(user: Me, crewId: string, input: NetCreateInput): Promise<NetView> {
        const crew = await this.crewFor(user, crewId);
        if (!canDesignNet(user, crew)) throw this.designers(crew);
        if (input.kind === 'vehicle') {
            if (!input.vehicleId) throw new BadRequestException('Pick the vehicle.');
            const vehicle = await this.prisma.vehicle.findFirst({ where: { id: input.vehicleId, crewId } });
            if (!vehicle) throw new NotFoundException("That vehicle isn't the crew's.");
        }
        const vehicle = input.kind === 'vehicle';
        const row = await this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM crews WHERE id = ${crewId}::uuid FOR UPDATE`;
            if (input.kind === 'hq' && (await tx.netArchitecture.count({ where: { crewId, kind: 'hq' } }))) throw new ConflictException('The HQ already has a NET Architecture.');
            if (input.vehicleId && (await tx.netArchitecture.count({ where: { vehicleId: input.vehicleId } }))) throw new ConflictException('That vehicle already has a NET Architecture.');
            return tx.netArchitecture.create({
                data: { crewId, kind: input.kind, forVehicle: vehicle, vehicleId: vehicle ? input.vehicleId : null, name: input.name, design: blankDesign(vehicle), settings: NET_HOUSE, crafter: netCrafter.parse({}), byName: user.name },
                include: INCLUDE,
            });
        });
        return this.toView(row, user, true);
    }

    // ---- Either: `crewId` is the crew the request came through, or null for a player's own

    async get(user: Me, crewId: string | null, netId: string): Promise<NetView> {
        const row = await this.row(crewId, netId);
        const { edit } = await this.access(user, row);
        return this.toView(row, user, edit);
    }

    /** Saves the whole design. A design that fails the checks still saves, so work isn't lost; it just can't be marked bought. */
    async save(user: Me, crewId: string | null, netId: string, input: NetSaveInput): Promise<NetView> {
        const row = await this.row(crewId, netId);
        const { crew } = await this.editable(user, row);
        if (row.updatedAt.getTime() !== input.updatedAt) throw conflict();
        if (input.crafter.runnerId) {
            const theirs = crew ? crew.members.some((m) => m.id === input.crafter.runnerId) : await this.prisma.runner.count({ where: { id: input.crafter.runnerId, ownerId: row.ownerId } });
            if (!theirs) throw new BadRequestException(crew ? "The crafter isn't in the crew." : "The crafter isn't one of your runners.");
        }
        if (!row.forVehicle && input.design.floor0) throw new BadRequestException('Only a vehicle has floor 0.');
        const { count } = await this.prisma.netArchitecture.updateMany({
            where: { id: netId, updatedAt: row.updatedAt },
            data: { name: input.name, design: input.design, crafter: input.crafter, byName: user.name },
        });
        if (!count) throw conflict();
        return this.toView(await this.row(crewId, netId), user, true);
    }

    /**
     * Marks it bought, so what's added later is priced on its own. Only a design
     * that passes every check. A crew HQ's first setup comes out of the Server Room's budget: what's
     * left of it is lost, and anything over it is the crew's.
     */
    async markBought(user: Me, crewId: string | null, netId: string): Promise<NetView> {
        const row = await this.row(crewId, netId);
        await this.editable(user, row);
        const { design } = this.parts(row);
        const settings = NET_HOUSE;
        const setup = await this.inSetup(row);
        const report = analyse(design, settings, { vehicle: row.forVehicle, bought: this.bought(row), buyOnly: setup, crafted: this.crafted(row) });
        if (report.issues.length) throw new BadRequestException(`It doesn't pass the checks yet: ${report.issues[0].text}`);
        const budget = setup ? Math.min(report.total, SERVER_ROOM_BUDGET) : 0;
        const paid = (row.boughtDesign ? (report.sinceBought ?? 0) : report.total) - budget;
        if (row.boughtDesign && paid <= 0) throw new BadRequestException("Nothing's been added since it was bought.");
        await this.prisma.netArchitecture.update({
            where: { id: netId },
            data: { boughtDesign: design, boughtAt: new Date(), boughtBy: user.name, boughtTotal: (row.boughtTotal ?? 0) + paid, ...(setup && { setupBudget: budget }) },
        });
        if (row.crewId) {
            const what = this.title(row);
            const link = { tab: `net/${netId}`, label: 'Open the NET' };
            this.hq.post(
                user,
                row.crewId,
                setup
                    ? {
                          icon: '🖥️',
                          title: `Set up ${what}`,
                          lines: [`With the Server Room's ${eb(SERVER_ROOM_BUDGET)} budget${paid > 0 ? ' and money from the crew' : ''}.`],
                          fields: [{ name: 'Floors', value: String(report.floors) }, { name: 'From the budget', value: eb(budget) }, ...(paid > 0 ? [{ name: 'From the crew', value: eb(paid) }] : [])],
                          ...link,
                      }
                    : row.boughtDesign
                      ? { icon: '🖥️', title: `Added to ${what}`, fields: [{ name: 'Cost', value: eb(paid) }], ...link }
                      : { icon: '🖥️', title: `Bought ${what}`, fields: [{ name: 'Floors', value: String(report.floors) }, { name: 'Cost', value: eb(paid) }], ...link },
            );
        }
        return this.toView(await this.row(crewId, netId), user, true);
    }

    /** Forgets it was bought, for a mistaken mark. */
    async clearBought(user: Me, crewId: string | null, netId: string): Promise<NetView> {
        const row = await this.row(crewId, netId);
        await this.editable(user, row);
        await this.prisma.netArchitecture.update({ where: { id: netId }, data: { boughtDesign: Prisma.DbNull, boughtAt: null, boughtBy: null, boughtTotal: null, setupBudget: null } });
        return this.toView(await this.row(crewId, netId), user, true);
    }

    /**
     * Admins: these lines are crafted, or aren't after all. For work that's been paid for, with its
     * downtime and materials, away from the board: neither is taken here. Whoever has it open with
     * changes can still save them.
     */
    async markCrafted(user: Me, crewId: string | null, netId: string, { keys, crafted }: NetCraftedInput): Promise<NetView> {
        if (!user.isAdmin) throw new ForbiddenException('Only an admin marks things crafted.');
        const row = await this.row(crewId, netId);
        const { edit } = await this.access(user, row);
        if (await this.inSetup(row)) throw new BadRequestException("The HQ's first setup is bought with the Server Room's budget, not crafted.");
        const now = { ...this.crafted(row) };
        const lines = analyse(this.parts(row).design, NET_HOUSE, { vehicle: row.forVehicle }).lines.filter((l) => l.craft && keys.includes(l.key));
        if (!lines.length) throw new ConflictException("That's not something to craft any more. Reload to see what is.");
        for (const l of lines) {
            if (crafted) now[l.key] = { what: l.what, qty: l.qty };
            else delete now[l.key];
        }
        const { count } = await this.prisma.netArchitecture.updateMany({ where: { id: netId, updatedAt: row.updatedAt }, data: { crafted: now, updatedAt: row.updatedAt } });
        if (!count) throw conflict();
        return this.toView(await this.row(crewId, netId), user, edit);
    }

    async remove(user: Me, crewId: string | null, netId: string): Promise<void> {
        const row = await this.row(crewId, netId);
        await this.editable(user, row);
        await this.prisma.netArchitecture.delete({ where: { id: netId } });
    }

    // ---- Reading rows

    private title(row: Row) {
        if (row.name) return row.name;
        if (row.kind === 'hq') return "the HQ's NET Architecture";
        if (row.kind === 'vehicle') return `the ${row.vehicle?.nickname || row.vehicle?.name || 'vehicle'}'s NET Architecture`;
        return 'NET Architecture';
    }

    /** The saved JSON read back under today's rules. Anything unreadable starts again blank. */
    private parts(row: Row) {
        const design = netDesign.safeParse(row.design);
        const crafter = netCrafter.safeParse(row.crafter);
        return {
            design: design.success ? design.data : blankDesign(row.forVehicle),
            crafter: crafter.success ? crafter.data : netCrafter.parse({}),
        };
    }

    private crafted(row: Row): NetCrafted {
        return netCrafted.safeParse(row.crafted).data ?? {};
    }

    /** A crew HQ's first one, still to come out of the Server Room's budget */
    private async inSetup(row: Row): Promise<boolean> {
        return !row.boughtDesign && row.kind === 'hq' && !!row.crewId && (await this.prisma.crewImprovement.count({ where: { crewId: row.crewId, key: 'server-room' } })) > 0;
    }

    private bought(row: Row) {
        const parsed = row.boughtDesign ? netDesign.safeParse(row.boughtDesign) : null;
        return parsed?.success ? parsed.data : null;
    }

    private summary(row: Row, user: Me): NetSummary {
        const { design } = this.parts(row);
        const report = analyse(design, NET_HOUSE, { vehicle: row.forVehicle, bought: this.bought(row) });
        return {
            id: row.id,
            kind: row.kind as NetKind,
            name: row.name,
            vehicle: row.vehicle,
            forVehicle: row.forVehicle,
            crewId: row.crewId,
            ownerName: row.ownerName,
            shareToken: row.ownerId === user.id ? row.shareToken : null,
            floors: floorCount(design),
            valid: !report.issues.length,
            total: report.total,
            bought: row.boughtAt ? { at: row.boughtAt.getTime(), by: row.boughtBy, total: row.boughtTotal ?? 0, budget: row.setupBudget } : null,
            updatedAt: row.updatedAt.getTime(),
        };
    }

    private async toView(row: Row, user: Me, canEdit: boolean): Promise<NetView> {
        const parts = this.parts(row);
        const crafter = parts.crafter.runnerId ? await this.prisma.runner.findUnique({ where: { id: parts.crafter.runnerId }, select: { handle: true } }) : null;
        return { ...this.summary(row, user), ...parts, crafterName: crafter?.handle ?? null, crafted: this.crafted(row), boughtDesign: this.bought(row), canEdit };
    }

    /** A row, through the crew it's asked for under, or as a player's own. */
    private async row(crewId: string | null, netId: string): Promise<Row> {
        const row = await this.prisma.netArchitecture.findFirst({ where: { id: netId, crewId }, include: INCLUDE });
        if (!row) throw new NotFoundException('No such NET Architecture.');
        return row;
    }

    // ---- Who can do what

    /** Whether they can see it and change it. A crew's: its players see, its designers change. A player's own: theirs; admins can look. */
    private async access(user: Me, row: Row): Promise<{ edit: boolean; crew: CrewView | null }> {
        if (row.crewId) {
            const crew = await this.crewFor(user, row.crewId);
            return { edit: canDesignNet(user, crew), crew };
        }
        if (row.ownerId === user.id) return { edit: true, crew: null };
        if (user.isAdmin) return { edit: false, crew: null };
        throw new NotFoundException('No such NET Architecture.');
    }

    private async editable(user: Me, row: Row) {
        const access = await this.access(user, row);
        if (!access.edit) throw access.crew ? this.designers(access.crew) : new ForbiddenException('Only its owner can change it.');
        return access;
    }

    private async own(user: Me, netId: string): Promise<Row> {
        const row = await this.prisma.netArchitecture.findFirst({ where: { id: netId, crewId: null, ownerId: user.id }, include: INCLUDE });
        if (!row) throw new NotFoundException('No such NET Architecture.');
        return row;
    }

    private async roomFor(user: Me) {
        if ((await this.prisma.netArchitecture.count({ where: { ownerId: user.id, crewId: null } })) >= MAX_OWN_NETS) throw new BadRequestException(`You can keep ${MAX_OWN_NETS} NET Architectures. Delete one first.`);
    }

    private async crewFor(user: Me, crewId: string): Promise<CrewView> {
        const crew = await this.crews.get(crewId);
        if (!canSeeInventory(user, crew)) throw new ForbiddenException('Only the crew can see its NET Architectures.');
        return crew;
    }

    private designers(crew: CrewView) {
        return new ForbiddenException(`Only the ${crew.ranks[0]} rank${crew.inventoryRank ? `, the ${crew.inventoryRank} rank` : ''} and the crew's Netrunners design its NET Architectures.`);
    }
}
