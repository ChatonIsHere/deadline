import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Runner } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { perksFor, perksOf } from '../crews/hq-perks';
import { toCard } from '../gigs/gigs.service';
import { writeLog } from '../inventory/containers';
import { PrismaService } from '../prisma/prisma.service';
import { livingFor } from '../shared/downtime';
import { type BedroomView, FURNISHING_EFFECTS, furnishingInput, type FurnishingInput, type FurnishingView, hasBedroom, MAX_FURNISHINGS } from '../shared/furnishings';
import type { Me } from '../shared/schemas';
import { atHandle } from '../shared/slug';
import { placesOf, roomsOf } from '../properties/homes';
import { choiceOf } from './living';

const INCLUDE = { container: { include: { _count: { select: { items: true } } } } } as const;

/**
 * A runner's bedroom (shared/furnishings.ts): what they've furnished it with. Their player and
 * admins. A furnishing can be paid for from their bank, and a few make an inventory container.
 */
@Injectable()
export class FurnishingsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
    ) {}

    async view(user: Me, runnerId: string): Promise<BedroomView> {
        const runner = await this.managed(user, runnerId);
        const [perks, rows, tenancy, lets] = await Promise.all([
            perksOf(this.prisma, [runner]),
            this.prisma.furnishing.findMany({ where: { runnerId }, include: INCLUDE, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }),
            this.prisma.runnerRoom.findUnique({ where: { tenantId: runnerId }, select: { hostId: true } }),
            this.prisma.runnerRoom.findMany({ where: { hostId: runnerId, tenantId: { not: null } }, include: { tenant: true } }),
        ]);
        const choice = choiceOf(runner, perksFor(perks, runnerId));
        const place = hasBedroom(runner.living) ? (livingFor(choice.living, choice.customLiving, choice.crewHome, choice.shared)?.label ?? null) : null;
        // Who else lives there: the host and the other tenants, or their own tenants
        const housemates = tenancy
            ? await this.prisma.runner.findMany({ where: { OR: [{ id: tenancy.hostId }, { tenancy: { hostId: tenancy.hostId } }], id: { not: runnerId }, status: 'active' }, orderBy: { handle: 'asc' } })
            : lets.map((r) => r.tenant!);
        const rooms = await this.rooms(runner);
        const furnishings = rows.map((f) => view(f, rooms));
        return { rooms, place, housemates: housemates.map(toCard), furnishings, spent: furnishings.reduce((sum, f) => sum + f.cost, 0) };
    }

    /**
     * A furnishing in. Paid from one of their accounts when one's picked (only what's in it), or
     * not at all (bought already). A Hidden Compartment or Fire Safe goes in their inventory too.
     */
    async add(user: Me, runnerId: string, input: FurnishingInput): Promise<BedroomView> {
        const body = furnishingInput.parse(input);
        const runner = await this.managed(user, runnerId);
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        if (!hasBedroom(runner.living)) throw new BadRequestException(`${runner.handle} has no bedroom: set where they live first.`);
        const effect = body.entry ? FURNISHING_EFFECTS[body.entry] : undefined;
        await this.checkRoom(runner, body.propertyId, body.roomId);
        await this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM runners WHERE id = ${runnerId}::uuid FOR UPDATE`;
            if ((await tx.furnishing.count({ where: { runnerId } })) >= MAX_FURNISHINGS) throw new BadRequestException(`${MAX_FURNISHINGS} furnishings at most. Take something out first.`);
            if (body.accountId && body.cost > 0) {
                const account = await this.bank.payingFrom(user, runnerId, body.accountId, tx);
                if (account) await this.bank.debit(tx, account.id, body.cost, { kind: 'spend', note: `Furnishing: ${body.name}`, runnerId, byName: atHandle(runner), byUserId: user.id });
            }
            let containerId: string | null = null;
            if (effect?.container) {
                const container = await tx.inventoryContainer.create({ data: { runnerId, crewId: null, kind: effect.container.kind, name: effect.container.name, note: effect.container.note } });
                await writeLog(tx, user, { kind: 'runners', id: runnerId }, { action: 'added', container });
                containerId = container.id;
            }
            await tx.furnishing.create({ data: { runnerId, entry: body.entry, name: body.name, cost: body.cost, note: body.note, containerId, propertyId: body.roomId ? body.propertyId : null, roomId: body.propertyId ? body.roomId : null, byUserId: user.id } });
        });
        if (body.accountId && body.cost > 0) await this.bank.tellHolders([body.accountId], [user.id]);
        return this.view(user, runnerId);
    }

    /** A furnishing out, with nothing back for it. One that's a container has to be empty first. */
    async remove(user: Me, runnerId: string, furnishingId: string): Promise<BedroomView> {
        await this.managed(user, runnerId);
        const row = await this.prisma.furnishing.findFirst({ where: { id: furnishingId, runnerId }, include: INCLUDE });
        if (!row) throw new NotFoundException('That furnishing is gone.');
        if (row.container && row.container._count.items) throw new BadRequestException(`Empty the ${row.container.name} first: it has ${row.container._count.items} thing${row.container._count.items === 1 ? '' : 's'} in it.`);
        await this.prisma.$transaction(async (tx) => {
            if (row.container) {
                await writeLog(tx, user, { kind: 'runners', id: runnerId }, { action: 'removed', container: row.container });
                await tx.inventoryContainer.deleteMany({ where: { id: row.container.id, runnerId } });
            }
            await tx.furnishing.delete({ where: { id: row.id } });
        });
        return this.view(user, runnerId);
    }

    /** Puts a furnishing in a room, or takes it out of one to put somewhere later. */
    async place(user: Me, runnerId: string, furnishingId: string, { propertyId, roomId }: { propertyId: string | null; roomId: string | null }): Promise<BedroomView> {
        const runner = await this.managed(user, runnerId);
        await this.checkRoom(runner, propertyId, roomId);
        const { count } = await this.prisma.furnishing.updateMany({ where: { id: furnishingId, runnerId }, data: { propertyId: roomId ? propertyId : null, roomId: propertyId ? roomId : null } });
        if (!count) throw new NotFoundException('That furnishing is gone.');
        return this.view(user, runnerId);
    }

    private async checkRoom(runner: Runner, propertyId: string | null, roomId: string | null) {
        if (!propertyId || !roomId) return;
        if (!(await this.rooms(runner)).some((r) => r.propertyId === propertyId && r.roomId === roomId)) throw new BadRequestException("That room isn't theirs to furnish.");
    }

    /** Rooms they can furnish: every one of their own places but a tenant's bedroom, and where they live at someone else's, the shared ones and their bedroom */
    private async rooms(runner: Runner): Promise<BedroomView['rooms']> {
        const places = await placesOf(this.prisma, runner);
        const [lets, tenancy, share] = await Promise.all([
            this.prisma.runnerRoom.findMany({ where: { hostId: runner.id, tenantId: { not: null } }, select: { name: true } }),
            this.prisma.runnerRoom.findUnique({ where: { tenantId: runner.id }, select: { name: true } }),
            runner.crewRoomId ? this.prisma.crewRentShare.findUnique({ where: { id: runner.crewRoomId }, select: { room: true } }) : null,
        ]);
        const same = (a: string, b?: string | null) => a.toLowerCase() === b?.toLowerCase();
        return places.flatMap((p) => {
            const own = p.runnerId === runner.id;
            const bedroom = own ? null : p.crewId ? share?.room : tenancy?.name;
            return roomsOf(p)
                .filter((r) => (r.beds ? (own ? !p.home || !lets.some((l) => same(l.name, r.name)) : same(r.name, bedroom)) : !r.for.length || own || r.for.includes(runner.id)))
                .map((r) => ({ propertyId: p.id, place: p.name, roomId: r.id, name: r.name, bedroom: r.beds > 0 }));
        });
    }

    private async managed(user: Me, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner || !runner.ownerId) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        return runner;
    }
}

function view(f: { propertyId: string | null; roomId: string | null; id: string; entry: string | null; name: string; cost: number; note: string; createdAt: Date; container: { id: string; name: string; _count: { items: number } } | null }, rooms: BedroomView['rooms']): FurnishingView {
    const room = rooms.find((r) => r.propertyId === f.propertyId && r.roomId === f.roomId);
    const effect = f.entry ? FURNISHING_EFFECTS[f.entry] : undefined;
    return {
        id: f.id,
        entry: f.entry,
        name: f.name,
        cost: f.cost,
        note: f.note,
        room: room ? { propertyId: room.propertyId, roomId: room.roomId, name: room.name, place: room.place } : null,
        effect: effect?.effect ?? (effect?.container ? `kept in their inventory: ${f.container?.name ?? effect.container.name}.` : null),
        container: f.container && { id: f.container.id, name: f.container.name, items: f.container._count.items },
        at: f.createdAt.getTime(),
    };
}
