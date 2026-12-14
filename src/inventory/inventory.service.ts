import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { InventoryContainer as ContainerRow, InventoryItem as ItemRow } from '@prisma/client';
import { config } from '../config';
import { CrewsService } from '../crews/crews.service';
import { checkCount } from '../limits';
import { type Db, PrismaService, type Tx } from '../prisma/prisma.service';
import { type AccessRule, ALL_RIGHTS, crewRights, type Grant, liveRules, readRules, type Rights, ruleProblem } from '../shared/access';
import { CREW_LIVING, ROOM_LIVING } from '../shared/downtime';
import type { FileOwner } from '../shared/files';
import {
    type ContainerInput,
    containerKind,
    type ContainerPatch,
    DEFAULT_ACCESS,
    improvementRoom,
    type InventoryPlace,
    type InventoryRoom,
    type InventoryView,
    isRoomImprovement,
    type ItemMove,
    MAIN_ROOM,
    ROOM_IMPROVEMENTS,
} from '../shared/inventory';
import { canKeepInventory, canManageCrew, canSeeInventory, isFounderRank } from '../shared/permissions';
import { type CrewItem, type CrewItemInput, type CrewView, MAX_ITEM_QUANTITY, type Me } from '../shared/schemas';
import { VEHICLE_ORDER } from '../garage/vehicles';
import { ownedBy, rulesJson } from './containers';

/** Whose things they are, as the one asking has them. */
interface Stock {
    owner: FileOwner;
    name: string;
    /** Null for a runner's */
    crew: CrewView | null;
    /** A runner's: where they live */
    living: string | null;
    canBuild: boolean;
    canAddRooms: boolean;
}

const gone = () => new NotFoundException("It's not there any more.");
const most = (n: number) => `${n.toLocaleString('en-GB')} of one thing`;

/**
 * What crews keep at their HQ, and runners where they live: things in containers, in rooms. A
 * crew's rooms are its main one, the HQ Improvements that are rooms, its vehicles and any it names.
 * Who can see, store and take is set on each container (src/shared/access.ts); founders and admins
 * can always, and nobody's told about one they can't use. Founders, and a rank they can pick
 * (`inventoryRank`), add rooms and containers. A runner's are their player's alone.
 */
@Injectable()
export class InventoryService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly crews: CrewsService,
    ) {}

    async show(user: Me, owner: FileOwner): Promise<InventoryView> {
        const stock = await this.stock(user, owner);
        const [rooms, containers] = await Promise.all([
            this.rooms(this.prisma, stock),
            this.prisma.inventoryContainer.findMany({ where: ownedBy(owner), include: { items: true }, orderBy: { createdAt: 'asc' } }),
        ]);
        const keys = new Set(rooms.map((r) => r.key));
        const seen = containers
            .map((c) => ({ row: c, can: this.rights(user, stock, c) }))
            .filter(({ can }) => can.see || can.store)
            .map(({ row, can }) => ({
                id: row.id,
                room: roomOf(row, keys),
                kind: containerKind(row.kind),
                name: row.name,
                note: row.note,
                can,
                access: stock.crew && can.manage ? liveRules(stock.crew, readRules(row.access)) : null,
                items: can.see ? row.items.sort(byName).map(toItem) : null,
            }))
            .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true }));
        // A room with nothing in it for them could be one they aren't meant to know about
        const used = new Set(seen.map((c) => c.room));
        return { rooms: stock.canBuild ? rooms : rooms.filter((r) => r.kind === 'main' || used.has(r.key)), containers: seen, canBuild: stock.canBuild, canAddRooms: stock.canAddRooms };
    }

    // Rooms

    async addRoom(user: Me, owner: FileOwner, name: string): Promise<InventoryView> {
        await this.roomKeeper(user, owner);
        if (!user.isAdmin) checkCount(await this.prisma.inventoryRoom.count({ where: ownedBy(owner) }), config.MAX_INVENTORY_ROOMS, `${config.MAX_INVENTORY_ROOMS} rooms of your own at most.`);
        await this.prisma.inventoryRoom.create({ data: { ...ownedBy(owner), name } });
        return this.show(user, owner);
    }

    async renameRoom(user: Me, owner: FileOwner, roomId: string, name: string): Promise<InventoryView> {
        await this.roomKeeper(user, owner);
        const { count } = await this.prisma.inventoryRoom.updateMany({ where: { id: roomId, ...ownedBy(owner) }, data: { name } });
        if (!count) throw new NotFoundException("That room isn't there any more.");
        return this.show(user, owner);
    }

    /** Its containers go to the main room. */
    async removeRoom(user: Me, owner: FileOwner, roomId: string): Promise<InventoryView> {
        await this.roomKeeper(user, owner);
        await this.prisma.inventoryRoom.deleteMany({ where: { id: roomId, ...ownedBy(owner) } });
        return this.show(user, owner);
    }

    // Containers

    async addContainer(user: Me, owner: FileOwner, input: ContainerInput): Promise<InventoryView> {
        const stock = await this.builder(user, owner);
        if (!user.isAdmin) checkCount(await this.prisma.inventoryContainer.count({ where: ownedBy(owner) }), config.MAX_CONTAINERS, `${config.MAX_CONTAINERS} containers at most.`);
        const { room, access, ...fields } = input;
        await this.prisma.inventoryContainer.create({
            data: { ...ownedBy(owner), ...fields, ...(await this.placed(stock, room)), access: rulesJson(stock.crew ? this.withMaker(user, stock.crew, this.checked(stock.crew, access ?? DEFAULT_ACCESS)) : []) },
        });
        return this.show(user, owner);
    }

    async saveContainer(user: Me, owner: FileOwner, containerId: string, input: ContainerPatch): Promise<InventoryView> {
        const { stock } = await this.container(user, owner, containerId, 'manage');
        const { room, access, ...fields } = input;
        await this.prisma.inventoryContainer.updateMany({
            where: { id: containerId, ...ownedBy(owner) },
            data: { ...fields, ...(room !== undefined && (await this.placed(stock, room))), ...(access && stock.crew && { access: rulesJson(this.checked(stock.crew, access)) }) },
        });
        return this.show(user, owner);
    }

    /** With everything in it. */
    async removeContainer(user: Me, owner: FileOwner, containerId: string): Promise<InventoryView> {
        await this.container(user, owner, containerId, 'manage');
        await this.prisma.inventoryContainer.deleteMany({ where: { id: containerId, ...ownedBy(owner) } });
        return this.show(user, owner);
    }

    // What's in them

    /** Puts something in. The same name and description again adds to what's there. */
    async store(user: Me, owner: FileOwner, containerId: string, input: CrewItemInput): Promise<InventoryView> {
        await this.container(user, owner, containerId, 'store');
        await this.prisma.$transaction((tx) => this.putIn(tx, user, owner, containerId, input));
        return this.show(user, owner);
    }

    /** A new name, count or description: as good as taking it out and putting something else in. */
    async saveItem(user: Me, owner: FileOwner, itemId: string, input: CrewItemInput): Promise<InventoryView> {
        await this.item(user, owner, itemId, ['take', 'store']);
        const { count } = await this.prisma.inventoryItem.updateMany({ where: { id: itemId, ...ownedBy(owner) }, data: { ...input, byUserId: user.id, byName: user.name } });
        if (!count) throw gone();
        return this.show(user, owner);
    }

    /** Takes some out (negative) or puts more in, from whatever is there now, so two people at once both count. */
    async count(user: Me, owner: FileOwner, itemId: string, by: number): Promise<InventoryView> {
        await this.item(user, owner, itemId, [by < 0 ? 'take' : 'store']);
        const { count } = await this.prisma.inventoryItem.updateMany({
            where: { id: itemId, ...ownedBy(owner), quantity: { gte: 1 - by, lte: MAX_ITEM_QUANTITY - by } },
            data: { quantity: { increment: by }, byUserId: user.id, byName: user.name },
        });
        if (!count) {
            const item = await this.prisma.inventoryItem.findFirst({ where: { id: itemId, ...ownedBy(owner) } });
            if (!item) throw gone();
            if (item.quantity + by < 1) throw new BadRequestException(`There's ${item.quantity} of it. Remove it to take the lot.`);
            throw new BadRequestException(`${most(MAX_ITEM_QUANTITY)} at most.`);
        }
        return this.show(user, owner);
    }

    async removeItem(user: Me, owner: FileOwner, itemId: string): Promise<InventoryView> {
        await this.item(user, owner, itemId, ['take']);
        await this.prisma.inventoryItem.deleteMany({ where: { id: itemId, ...ownedBy(owner) } });
        return this.show(user, owner);
    }

    /** Where they can move things from here: their own containers, and between a crew and their runner in it. */
    async places(user: Me, owner: FileOwner): Promise<InventoryPlace[]> {
        const owners = [owner, ...(await this.linked(user, owner))];
        return Promise.all(
            owners.map(async (o) => {
                const [{ name }, view] = [await this.stock(user, o), await this.show(user, o)];
                const rooms = new Map(view.rooms.map((r) => [r.key, r.name]));
                return { owner: o, name, containers: view.containers.filter((c) => c.can.store).map((c) => ({ id: c.id, name: c.name, room: rooms.get(c.room) ?? '' })) };
            }),
        );
    }

    /** Some or all of something to another container. */
    async move(user: Me, owner: FileOwner, itemId: string, { quantity, to }: ItemMove): Promise<InventoryView> {
        const item = await this.item(user, owner, itemId, ['take']);
        if (to.container === item.containerId) throw new BadRequestException("It's in there already.");
        const same = to.owner.kind === owner.kind && to.owner.id === owner.id;
        if (!same && !(await this.linked(user, owner)).some((o) => o.kind === to.owner.kind && o.id === to.owner.id)) throw new ForbiddenException('Things move between a crew and your runners in it.');
        await this.container(user, to.owner, to.container, 'store');
        await this.prisma.$transaction(async (tx) => {
            const where = { id: itemId, ...ownedBy(owner) };
            // All of it goes, or what's left is counted from what's there now
            const { count: all } = await tx.inventoryItem.deleteMany({ where: { ...where, quantity } });
            if (!all) {
                const { count: some } = await tx.inventoryItem.updateMany({ where: { ...where, quantity: { gt: quantity } }, data: { quantity: { decrement: quantity }, byUserId: user.id, byName: user.name } });
                if (!some) {
                    const now = await tx.inventoryItem.findFirst({ where });
                    throw now ? new BadRequestException(`There's only ${now.quantity.toLocaleString('en-GB')} of it.`) : gone();
                }
            }
            await this.putIn(tx, user, to.owner, to.container, { name: item.name, description: item.description, quantity });
        });
        return this.show(user, owner);
    }

    /** Founders pick a rank to set up rooms and containers with them, or none. */
    async setRank(user: Me, crewId: string, rank: string | null): Promise<CrewView> {
        const crew = await this.crews.get(crewId);
        if (!canManageCrew(user, crew)) throw new ForbiddenException();
        if (rank !== null && !crew.ranks.includes(rank)) throw new BadRequestException('No such rank.');
        // The founders do anyway
        const inventoryRank = rank !== null && isFounderRank(crew, rank) ? null : rank;
        await this.prisma.crew.update({ where: { id: crewId }, data: { inventoryRank } });
        return this.crews.get(crewId);
    }

    private async putIn(tx: Tx, user: Me, owner: FileOwner, containerId: string, input: CrewItemInput) {
        // One at a time in a container, so the same thing twice at once ends up as one line
        const held = await tx.$queryRaw<unknown[]>`SELECT id FROM inventory_containers WHERE id = ${containerId}::uuid FOR UPDATE`;
        if (!held.length) throw new NotFoundException("That container isn't there any more.");
        const by = { byUserId: user.id, byName: user.name };
        const same = await tx.inventoryItem.findFirst({ where: { containerId, name: { equals: input.name, mode: 'insensitive' }, description: input.description } });
        if (same) {
            const { count } = await tx.inventoryItem.updateMany({ where: { id: same.id, ...ownedBy(owner), quantity: { lte: MAX_ITEM_QUANTITY - input.quantity } }, data: { quantity: { increment: input.quantity }, ...by } });
            if (!count) throw new BadRequestException(`A container holds ${most(MAX_ITEM_QUANTITY)} at most.`);
            return;
        }
        if (!user.isAdmin) checkCount(await tx.inventoryItem.count({ where: ownedBy(owner) }), config.MAX_CREW_ITEMS, `${config.MAX_CREW_ITEMS} different things at most.`);
        await tx.inventoryItem.create({ data: { containerId, ...ownedBy(owner), ...input, ...by } });
    }

    /** A crew's runners of theirs, or the crews a runner is in: whose containers things can go to and from. */
    private async linked(user: Me, owner: FileOwner): Promise<FileOwner[]> {
        const rows = await this.prisma.crewMember.findMany({
            where: owner.kind === 'crews' ? { crewId: owner.id, runner: { ownerId: user.id, status: 'active' } } : { runnerId: owner.id, runner: { status: 'active' } },
            select: { crewId: true, runnerId: true },
        });
        return rows.map((m) => (owner.kind === 'crews' ? { kind: 'runners', id: m.runnerId } : { kind: 'crews', id: m.crewId }));
    }

    private async rooms(db: Db, { owner, crew, living, canAddRooms }: Stock): Promise<InventoryRoom[]> {
        const [improvements, named, vehicles] = await Promise.all([
            crew ? db.crewImprovement.findMany({ where: { crewId: owner.id }, select: { key: true } }) : [],
            canAddRooms || crew ? db.inventoryRoom.findMany({ where: ownedBy(owner), orderBy: { createdAt: 'asc' } }) : [],
            db.vehicle.findMany({ where: ownedBy(owner), select: { id: true, name: true, nickname: true }, orderBy: [...VEHICLE_ORDER] }),
        ]);
        const bought = new Set(improvements.map((i) => i.key).filter(isRoomImprovement));
        return [
            { key: MAIN_ROOM, name: crew ? 'Main room' : mainRoom(living), kind: 'main' },
            ...ROOM_IMPROVEMENTS.filter((k) => bought.has(k)).map((k) => ({ key: k, name: improvementRoom(k), kind: 'improvement' as const })),
            ...named.map((r) => ({ key: `room:${r.id}`, name: r.name, kind: 'room' as const })),
            ...vehicles.map((v) => ({ key: `vehicle:${v.id}`, name: v.nickname || v.name, kind: 'vehicle' as const })),
        ];
    }

    /** A room's key as a container's columns hold it. */
    private async placed(stock: Stock, key: string): Promise<{ roomKey: string; roomId: string | null; vehicleId: string | null }> {
        if (!(await this.rooms(this.prisma, stock)).some((r) => r.key === key)) throw new BadRequestException("That room isn't there any more.");
        const [kind, id] = key.split(':');
        if (kind === 'room') return { roomKey: MAIN_ROOM, roomId: id, vehicleId: null };
        if (kind === 'vehicle') return { roomKey: MAIN_ROOM, roomId: null, vehicleId: id };
        return { roomKey: key, roomId: null, vehicleId: null };
    }

    private checked(crew: CrewView, rules: AccessRule[]): AccessRule[] {
        const problem = ruleProblem(crew, rules);
        if (problem) throw new BadRequestException(problem);
        return rules;
    }

    /** Someone who makes a container can always use it: their rank does, unless the rules let them already. */
    private withMaker(user: Me, crew: CrewView, rules: AccessRule[]): AccessRule[] {
        if (crewRights(user, crew, rules).manage || !crew.inventoryRank) return rules;
        const to = `rank:${crew.inventoryRank}`;
        return [...rules.filter((r) => r.to !== to), { to, can: ['see', 'store', 'take', 'manage'] }];
    }

    private rights(user: Me, { crew }: Stock, row: Pick<ContainerRow, 'access'>): Rights {
        return crew ? crewRights(user, crew, readRules(row.access)) : ALL_RIGHTS;
    }

    /** One of theirs, if they can do this with it. One they can't see or store in isn't there as far as they're told. */
    private async container(user: Me, owner: FileOwner, containerId: string, need: Grant): Promise<{ stock: Stock; row: ContainerRow }> {
        const stock = await this.stock(user, owner);
        const row = await this.prisma.inventoryContainer.findFirst({ where: { id: containerId, ...ownedBy(owner) } });
        const can = row && this.rights(user, stock, row);
        if (!row || !can || !(can.see || can.store)) throw new NotFoundException("That container isn't there any more.");
        this.allow(can, need, row.name);
        return { stock, row };
    }

    private async item(user: Me, owner: FileOwner, itemId: string, needs: Grant[]): Promise<ItemRow> {
        const stock = await this.stock(user, owner);
        const item = await this.prisma.inventoryItem.findFirst({ where: { id: itemId, ...ownedBy(owner) }, include: { container: true } });
        const can = item && this.rights(user, stock, item.container);
        if (!item || !can?.see) throw gone();
        for (const need of needs) this.allow(can, need, item.container.name);
        return item;
    }

    private allow(can: Rights, need: Grant, name: string) {
        if (can[need]) return;
        throw new ForbiddenException(need === 'store' ? `You can't put things in ${name}.` : need === 'take' ? `You can't take things out of ${name}.` : `You can't change ${name}.`);
    }

    private async builder(user: Me, owner: FileOwner): Promise<Stock> {
        const stock = await this.stock(user, owner);
        if (!stock.canBuild) throw new ForbiddenException(stock.crew?.inventoryRank ? `Only the ${stock.crew.ranks[0]} and ${stock.crew.inventoryRank} ranks set up rooms and containers.` : `Only the ${stock.crew?.ranks[0]} rank sets up rooms and containers.`);
        return stock;
    }

    private async roomKeeper(user: Me, owner: FileOwner): Promise<Stock> {
        const stock = await this.builder(user, owner);
        if (!stock.canAddRooms) throw new BadRequestException(inHq(stock.living) ? `${stock.name} has a bedroom at the HQ. More rooms are for a place of their own.` : `${stock.name} has nowhere to have rooms.`);
        return stock;
    }

    private async stock(user: Me, owner: FileOwner): Promise<Stock> {
        if (owner.kind === 'crews') {
            const crew = await this.crews.get(owner.id);
            if (!canSeeInventory(user, crew)) throw new ForbiddenException("Only the crew can see what's in its inventory.");
            const canBuild = canKeepInventory(user, crew);
            return { owner, name: crew.name, crew, living: null, canBuild, canAddRooms: canBuild };
        }
        const runner = await this.prisma.runner.findUnique({ where: { id: owner.id }, select: { handle: true, ownerId: true, living: true } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException(`Only ${runner.handle}'s player can see their inventory.`);
        return { owner, name: runner.handle, crew: null, living: runner.living, canBuild: true, canAddRooms: !inHq(runner.living) && !homeless(runner.living) };
    }
}

const inHq = (living: string | null) => living === CREW_LIVING || living === ROOM_LIVING;
const homeless = (living: string | null) => !!living?.startsWith('homeless');
const mainRoom = (living: string | null) => (inHq(living) ? 'Bedroom' : homeless(living) ? 'Belongings' : 'Main room');

/** The room a container shows in: its own while that's still there, or the main one. */
function roomOf(c: ContainerRow, keys: ReadonlySet<string>): string {
    const key = c.roomId ? `room:${c.roomId}` : c.vehicleId ? `vehicle:${c.vehicleId}` : c.roomKey;
    return keys.has(key) ? key : MAIN_ROOM;
}

const byName = (a: ItemRow, b: ItemRow) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || a.createdAt.getTime() - b.createdAt.getTime();
const toItem = (i: ItemRow): CrewItem => ({ id: i.id, name: i.name, quantity: i.quantity, description: i.description, by: i.byName, at: i.updatedAt.getTime() });
