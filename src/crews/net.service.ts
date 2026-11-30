import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { analyse, blankDesign, floorCount, type NetCreateInput, netCrafter, netDesign, NET_HOUSE, type NetKind, type NetSaveInput, netSettings, type NetSummary, type NetView } from '../shared/net';
import { canDesignNet, canSeeInventory } from '../shared/permissions';
import type { CrewView, Me } from '../shared/schemas';
import { CrewsService } from './crews.service';
import { HqService } from './hq.service';

const INCLUDE = { vehicle: { select: { id: true, name: true, nickname: true } } } satisfies Prisma.NetArchitectureInclude;
type Row = Prisma.NetArchitectureGetPayload<{ include: typeof INCLUDE }>;

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/**
 * A crew's NET Architectures: the HQ's, and one for each vehicle that has one. The crew's players
 * see them; whoever keeps the hideout and the crew's Netrunners design them. The board prices and
 * checks a design (src/shared/net.ts) but doesn't move eddies: buying is recorded on trust.
 */
@Injectable()
export class NetService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly crews: CrewsService,
        private readonly hq: HqService,
    ) {}

    async list(user: Me, crewId: string): Promise<NetSummary[]> {
        await this.see(user, crewId);
        const rows = await this.prisma.netArchitecture.findMany({ where: { crewId }, include: INCLUDE, orderBy: [{ kind: 'asc' }, { createdAt: 'asc' }] });
        return rows.map((r) => this.summary(r));
    }

    async get(user: Me, crewId: string, netId: string): Promise<NetView> {
        await this.see(user, crewId);
        return this.toView(await this.row(crewId, netId));
    }

    async create(user: Me, crewId: string, input: NetCreateInput): Promise<NetView> {
        await this.design(user, crewId);
        if (input.kind === 'vehicle') {
            if (!input.vehicleId) throw new BadRequestException('Pick the vehicle.');
            const vehicle = await this.prisma.crewVehicle.findFirst({ where: { id: input.vehicleId, crewId } });
            if (!vehicle) throw new NotFoundException("That vehicle isn't the crew's.");
        }
        const row = await this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM crews WHERE id = ${crewId}::uuid FOR UPDATE`;
            if (input.kind === 'hq' && (await tx.netArchitecture.count({ where: { crewId, kind: 'hq' } }))) throw new ConflictException('The HQ already has a NET Architecture.');
            if (input.vehicleId && (await tx.netArchitecture.count({ where: { vehicleId: input.vehicleId } }))) throw new ConflictException('That vehicle already has a NET Architecture.');
            return tx.netArchitecture.create({
                data: {
                    crewId,
                    kind: input.kind,
                    vehicleId: input.kind === 'vehicle' ? input.vehicleId : null,
                    name: input.name,
                    design: blankDesign(input.kind),
                    settings: NET_HOUSE,
                    crafter: netCrafter.parse({}),
                    byName: user.name,
                },
                include: INCLUDE,
            });
        });
        return this.toView(row);
    }

    /** Saves the whole design. A design that fails the checks still saves, so work isn't lost; it just can't be marked bought. */
    async save(user: Me, crewId: string, netId: string, input: NetSaveInput): Promise<NetView> {
        const crew = await this.design(user, crewId);
        const row = await this.row(crewId, netId);
        if (row.updatedAt.getTime() !== input.updatedAt) throw new ConflictException('Someone else saved this design while you worked. Copy what you need and reload.');
        if (input.crafter.runnerId && !crew.members.some((m) => m.id === input.crafter.runnerId)) throw new BadRequestException("The crafter isn't in the crew.");
        if (row.kind !== 'vehicle' && input.design.floor0) throw new BadRequestException('Only a vehicle has floor 0.');
        const { count } = await this.prisma.netArchitecture.updateMany({
            where: { id: netId, updatedAt: row.updatedAt },
            data: { name: input.name, design: input.design, settings: input.settings, crafter: input.crafter, byName: user.name },
        });
        if (!count) throw new ConflictException('Someone else saved this design while you worked. Copy what you need and reload.');
        return this.toView(await this.row(crewId, netId));
    }

    /** Marks it bought (recorded on trust), so what's added later is priced on its own. Only a design that passes every check. */
    async markBought(user: Me, crewId: string, netId: string): Promise<NetView> {
        await this.design(user, crewId);
        const row = await this.row(crewId, netId);
        const { design, settings } = this.parts(row);
        const report = analyse(design, settings, { vehicle: row.kind === 'vehicle', bought: this.bought(row) });
        if (report.issues.length) throw new BadRequestException(`It doesn't pass the checks yet: ${report.issues[0].text}`);
        const paid = row.boughtDesign ? (report.sinceBought ?? 0) : report.total;
        if (row.boughtDesign && paid <= 0) throw new BadRequestException("Nothing's been added since it was bought.");
        await this.prisma.netArchitecture.update({
            where: { id: netId },
            data: { boughtDesign: design, boughtAt: new Date(), boughtBy: user.name, boughtTotal: (row.boughtTotal ?? 0) + paid },
        });
        const what = this.title(row);
        this.hq.post(user, crewId, row.boughtDesign ? `🖥️ NET: Added to ${what} for ${eb(paid)}.` : `🖥️ NET: Bought ${what}, ${report.floors} floors, for ${eb(paid)}.`);
        return this.toView(await this.row(crewId, netId));
    }

    /** Forgets it was bought, for a mistaken mark. */
    async clearBought(user: Me, crewId: string, netId: string): Promise<NetView> {
        await this.design(user, crewId);
        await this.row(crewId, netId);
        await this.prisma.netArchitecture.update({ where: { id: netId }, data: { boughtDesign: Prisma.DbNull, boughtAt: null, boughtBy: null, boughtTotal: null } });
        return this.toView(await this.row(crewId, netId));
    }

    async remove(user: Me, crewId: string, netId: string): Promise<void> {
        await this.design(user, crewId);
        await this.row(crewId, netId);
        await this.prisma.netArchitecture.delete({ where: { id: netId } });
    }

    private title(row: Row) {
        if (row.name) return row.name;
        return row.kind === 'hq' ? "the HQ's NET Architecture" : `the ${row.vehicle?.nickname || row.vehicle?.name || 'vehicle'}'s NET Architecture`;
    }

    /** The saved JSON read back under today's rules. Anything unreadable starts again blank. */
    private parts(row: Row) {
        const design = netDesign.safeParse(row.design);
        const settings = netSettings.safeParse(row.settings);
        const crafter = netCrafter.safeParse(row.crafter);
        return {
            design: design.success ? design.data : blankDesign(row.kind as NetKind),
            settings: settings.success ? settings.data : NET_HOUSE,
            crafter: crafter.success ? crafter.data : netCrafter.parse({}),
        };
    }

    private bought(row: Row) {
        const parsed = row.boughtDesign ? netDesign.safeParse(row.boughtDesign) : null;
        return parsed?.success ? parsed.data : null;
    }

    private summary(row: Row): NetSummary {
        const { design, settings } = this.parts(row);
        const report = analyse(design, settings, { vehicle: row.kind === 'vehicle', bought: this.bought(row) });
        return {
            id: row.id,
            kind: row.kind as NetKind,
            name: row.name,
            vehicle: row.vehicle,
            floors: floorCount(design),
            valid: !report.issues.length,
            total: report.total,
            bought: row.boughtAt ? { at: row.boughtAt.getTime(), by: row.boughtBy, total: row.boughtTotal ?? 0 } : null,
            updatedAt: row.updatedAt.getTime(),
        };
    }

    private toView(row: Row): NetView {
        return { ...this.summary(row), ...this.parts(row), boughtDesign: this.bought(row) };
    }

    private async row(crewId: string, netId: string): Promise<Row> {
        const row = await this.prisma.netArchitecture.findFirst({ where: { id: netId, crewId }, include: INCLUDE });
        if (!row) throw new NotFoundException('No such NET Architecture.');
        return row;
    }

    private async see(user: Me, crewId: string): Promise<CrewView> {
        const crew = await this.crews.get(crewId);
        if (!canSeeInventory(user, crew)) throw new ForbiddenException('Only the crew can see its NET Architectures.');
        return crew;
    }

    private async design(user: Me, crewId: string): Promise<CrewView> {
        const crew = await this.crews.get(crewId);
        if (!canDesignNet(user, crew)) throw new ForbiddenException(`Only the ${crew.ranks[0]} rank${crew.inventoryRank ? `, the ${crew.inventoryRank} rank` : ''} and the crew's Netrunners design its NET Architectures.`);
        return crew;
    }
}
