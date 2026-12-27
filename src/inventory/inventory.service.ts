import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { InventoryContainer as ContainerRow, InventoryItem as ItemRow, Runner } from '@prisma/client';
import { config } from '../config';
import { CrewsService } from '../crews/crews.service';
import { checkCount } from '../limits';
import { type Db, PrismaService, type Tx } from '../prisma/prisma.service';
import { type AccessRule, ALL_RIGHTS, crewRights, type Grant, liveRules, readRules, type Rights, ruleProblem } from '../shared/access';
import { CREW_LIVING, ROOM_LIVING } from '../shared/downtime';
import type { FileOwner } from '../shared/files';
import {
    CONTAINER_KINDS,
    type ContainerInput,
    type ContainerPatch,
    DEFAULT_ACCESS,
    improvementRoom,
    type InventoryPlace,
    type InventoryLogView,
    type InventoryRoom,
    type InventoryView,
    isRoomImprovement,
    type ItemMove,
    LOG_PAGE,
    type LogAction,
    type LogQuery,
    MAIN_ROOM,
    placeKey,
    ROOM_IMPROVEMENTS,
    roomLabel,
    usualKind,
} from '../shared/inventory';
import { canKeepInventory, canManageCrew, canSeeInventory, isFounderRank } from '../shared/permissions';
import { type CrewItem, type CrewItemInput, type CrewView, MAX_ITEM_QUANTITY, type Me } from '../shared/schemas';
import { VEHICLE_ORDER } from '../garage/vehicles';
import { adoptPlaces, usableRooms } from '../properties/homes';
import { ownedBy, rulesJson, writeLog } from './containers';

/** Whose things they are, as the one asking has them. */
interface Stock {
    owner: FileOwner;
    name: string;
    /** Null for a runner's */
    crew: CrewView | null;
    /** A runner's: where they live */
    living: string | null;
    runner: Pick<Runner, 'id' | 'living' | 'crewRoomId' | 'crewHomeId'> | null;
    canBuild: boolean;
    canAddRooms: boolean;
}

const gone = () => new NotFoundException("It's not there any more.");
/** Puts something in a container already checked, as part of a transaction. */
export type PutIn = (tx: Tx, input: CrewItemInput) => Promise<void>;

const most = (n: number) => `${n.toLocaleString('en-GB')} of one thing`;

/**
 * What crews keep at their HQ, and runners where they live: things in containers, in rooms. A
 * crew's rooms are its main one, the HQ Improvements that are rooms, its vehicles and any it names.
 * Who can see, store and take is set on each container (src/shared/access.ts); founders and admins
 * can always, and nobody's told about one they can't use. Founders, and a rank they can pick
 * (`inventoryRank`), add rooms and containers. A runner's are their player's alone: the rooms of
 * every property they can use (properties/homes.ts usableRooms), ones they name, and their vehicles.
 * Their main room is their bedroom where they live. What's in a room they can't use any more is there.
 */
@Injectable()
export class InventoryService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly crews: CrewsService,
    ) {}

    async show(user: Me, owner: FileOwner): Promise<InventoryView> {
        const stock = await this.stock(user, owner);
        if (stock.runner) await adoptPlaces(this.prisma, stock.runner);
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
                kind: row.kind,
                name: row.name,
                note: row.note,
                fixed: isFixed(row),
                can,
                access: stock.crew && can.manage ? liveRules(stock.crew, readRules(row.access)) : null,
                items: can.see ? row.items.sort(byName).map(toItem) : null,
            }))
            .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true }));
        // A room with nothing in it for them could be one they aren't meant to know about
        const used = new Set(seen.map((c) => c.room));
        return { rooms: stock.canBuild ? rooms : rooms.filter((r) => r.kind === 'main' || used.has(r.key)), containers: seen, canBuild: stock.canBuild, canAddRooms: stock.canAddRooms };
    }

    /**
     * What's been stored, taken and moved, newest first. They're told about the containers they can
     * see into; founders, admins and a runner's player about the ones that are gone as well. A move
     * from one to another they can see is one line, unless it's one container they're asking about.
     */
    async history(user: Me, owner: FileOwner, { container, after }: LogQuery): Promise<InventoryLogView> {
        const stock = await this.stock(user, owner);
        if (container) await this.container(user, owner, container, 'see');
        const rows = await this.prisma.inventoryContainer.findMany({ where: ownedBy(owner), select: { id: true, name: true, access: true } });
        const known = new Map(rows.filter((c) => Object.values(this.rights(user, stock, c)).some(Boolean)).map((c) => [c.id, c.name]));
        const open = rows.filter((c) => this.rights(user, stock, c).see).map((c) => c.id);
        const all = !stock.crew || canManageCrew(user, stock.crew);
        const found = await this.prisma.inventoryLog.findMany({
            where: {
                ...ownedBy(owner),
                ...(container ? { containerId: container } : { ...(!all && { containerId: { in: open } }), OR: [{ action: { not: 'in' } }, { otherId: null }, ...(all ? [] : [{ otherId: { notIn: open } }])] }),
            },
            orderBy: [{ at: 'desc' }, { id: 'desc' }],
            take: LOG_PAGE + 1,
            ...(after && { cursor: { id: after }, skip: 1 }),
        });
        return {
            more: found.length > LOG_PAGE,
            entries: found.slice(0, LOG_PAGE).map((l) => ({
                id: l.id,
                action: l.action as LogAction,
                container: (l.containerId && known.get(l.containerId)) || l.containerName,
                item: l.item,
                quantity: l.quantity,
                was: l.was,
                // Somewhere in this inventory they can't use stays between those who can
                other: !l.otherId || all ? ((l.otherId && known.get(l.otherId)) || l.otherName) : (known.get(l.otherId) ?? ''),
                by: l.byName,
                at: l.at.getTime(),
            })),
        };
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
        const data = await this.newContainer(user, stock, input);
        await this.prisma.$transaction((tx) => this.create(tx, user, owner, data));
        return this.show(user, owner);
    }

    /** One more of theirs, if there's room for it and they can have these rules. */
    private async newContainer(user: Me, stock: Stock, { room, access, ...fields }: ContainerInput) {
        const owned = ownedBy(stock.owner);
        if (!user.isAdmin) checkCount(await this.prisma.inventoryContainer.count({ where: { ...owned, vehicleSlot: null } }), config.MAX_CONTAINERS, `${config.MAX_CONTAINERS} containers at most.`);
        return { ...owned, ...fields, ...(await this.placed(stock, room)), access: rulesJson(stock.crew ? this.withMaker(user, stock.crew, this.checked(stock.crew, access ?? DEFAULT_ACCESS)) : []) };
    }

    private async create(tx: Tx, user: Me, owner: FileOwner, data: Awaited<ReturnType<InventoryService['newContainer']>>): Promise<ContainerRow> {
        const container = await tx.inventoryContainer.create({ data });
        await writeLog(tx, user, owner, { action: 'added', container });
        return container;
    }

    async saveContainer(user: Me, owner: FileOwner, containerId: string, input: ContainerPatch): Promise<InventoryView> {
        const { stock, row } = await this.container(user, owner, containerId, 'manage');
        const { room, access, ...fields } = input;
        if (isFixed(row) && room !== undefined && room !== `vehicle:${row.vehicleId}`) throw new BadRequestException(`${row.name} is part of its vehicle. It stays there.`);
        await this.prisma.inventoryContainer.updateMany({
            where: { id: containerId, ...ownedBy(owner) },
            data: { ...fields, ...(room !== undefined && (await this.placed(stock, room))), ...(access && stock.crew && { access: rulesJson(this.checked(stock.crew, access)) }) },
        });
        return this.show(user, owner);
    }

    /** With everything in it. */
    async removeContainer(user: Me, owner: FileOwner, containerId: string): Promise<InventoryView> {
        const { row } = await this.container(user, owner, containerId, 'manage');
        if (isFixed(row)) throw new BadRequestException(`${row.name} is part of its vehicle. It goes when the vehicle or its upgrade does.`);
        await this.prisma.$transaction(async (tx) => {
            const { _sum } = await tx.inventoryItem.aggregate({ where: { containerId }, _sum: { quantity: true } });
            const { count } = await tx.inventoryContainer.deleteMany({ where: { id: containerId, ...ownedBy(owner) } });
            if (count) await writeLog(tx, user, owner, { action: 'removed', container: { id: null, name: row.name }, quantity: _sum.quantity ?? 0 });
        });
        return this.show(user, owner);
    }

    // What's in them

    /** Puts something in. The same name and description again adds to what's there. */
    async store(user: Me, owner: FileOwner, containerId: string, input: CrewItemInput): Promise<InventoryView> {
        const put = await this.storing(user, owner, containerId);
        await this.prisma.$transaction((tx) => put(tx, input));
        return this.show(user, owner);
    }

    /** Checks they can put things in a container, and gives back the putting, for a transaction that does more than that. */
    async storing(user: Me, owner: FileOwner, containerId: string): Promise<PutIn> {
        const { row } = await this.container(user, owner, containerId, 'store');
        return async (tx, input) => {
            await this.putIn(tx, user, owner, containerId, input);
            await writeLog(tx, user, owner, { action: 'stored', container: row, item: input.name, quantity: input.quantity });
        };
    }

    /** A new name, count or description: as good as taking it out and putting something else in. */
    async saveItem(user: Me, owner: FileOwner, itemId: string, input: CrewItemInput): Promise<InventoryView> {
        const { container } = await this.item(user, owner, itemId, ['take', 'store']);
        await this.prisma.$transaction(async (tx) => {
            const was = await this.held(tx, owner, itemId);
            if (!was) throw gone();
            await tx.inventoryItem.updateMany({ where: { id: itemId, ...ownedBy(owner) }, data: { ...input, byUserId: user.id, byName: user.name } });
            const more = input.quantity - was.quantity;
            if (was.name !== input.name || was.description !== input.description)
                await writeLog(tx, user, owner, { action: 'changed', container, item: input.name, quantity: input.quantity, was: `${was.quantity.toLocaleString('en-GB')} ${was.name}` });
            // Only the count: so many more, or fewer
            else if (more) await writeLog(tx, user, owner, { action: more > 0 ? 'stored' : 'took', container, item: was.name, quantity: Math.abs(more) });
        });
        return this.show(user, owner);
    }

    /** Takes some out (negative) or puts more in, from whatever is there now, so two people at once both count. */
    async count(user: Me, owner: FileOwner, itemId: string, by: number): Promise<InventoryView> {
        const { container, name } = await this.item(user, owner, itemId, [by < 0 ? 'take' : 'store']);
        const count = await this.prisma.$transaction(async (tx) => {
            const { count } = await tx.inventoryItem.updateMany({
                where: { id: itemId, ...ownedBy(owner), quantity: { gte: 1 - by, lte: MAX_ITEM_QUANTITY - by } },
                data: { quantity: { increment: by }, byUserId: user.id, byName: user.name },
            });
            if (count) await writeLog(tx, user, owner, { action: by < 0 ? 'took' : 'stored', container, item: name, quantity: Math.abs(by) });
            return count;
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
        const { container } = await this.item(user, owner, itemId, ['take']);
        await this.prisma.$transaction(async (tx) => {
            const item = await this.held(tx, owner, itemId);
            if (!item) return;
            await tx.inventoryItem.deleteMany({ where: { id: itemId, ...ownedBy(owner) } });
            await writeLog(tx, user, owner, { action: 'took', container, item: item.name, quantity: item.quantity });
        });
        return this.show(user, owner);
    }

    /** Where they can move things from here: their own containers, and between a crew and their runner in it. */
    async places(user: Me, owner: FileOwner): Promise<InventoryPlace[]> {
        const owners = [owner, ...(await this.linked(user, owner))];
        return Promise.all(
            owners.map(async (o) => {
                const [{ name }, view] = [await this.stock(user, o), await this.show(user, o)];
                const names = new Map(view.rooms.map((r) => [r.key, roomLabel(r)]));
                const open = view.containers.filter((c) => c.can.store);
                const used = new Set(open.map((c) => c.room));
                return {
                    owner: o,
                    name,
                    containers: open.map((c) => ({ id: c.id, name: c.name, room: names.get(c.room) ?? '' })),
                    rooms: view.canBuild ? view.rooms.filter((r) => !used.has(r.key)).map((r) => ({ key: r.key, name: roomLabel(r), kind: usualKind(r) })) : [],
                };
            }),
        );
    }

    /**
     * Some or all of something to another container, or to a room or vehicle, which gets one for it.
     * In the same crew, that's for whoever could use the one it came from, so nothing's let out by moving it.
     */
    async move(user: Me, owner: FileOwner, itemId: string, { quantity, to }: ItemMove): Promise<InventoryView> {
        const item = await this.item(user, owner, itemId, ['take']);
        if ('container' in to && to.container === item.containerId) throw new BadRequestException("It's in there already.");
        const same = to.owner.kind === owner.kind && to.owner.id === owner.id;
        if (!same && !(await this.linked(user, owner)).some((o) => o.kind === to.owner.kind && o.id === to.owner.id)) throw new ForbiddenException('Things move between a crew and your runners in it.');
        const { stock: there, row } = 'container' in to ? await this.container(user, to.owner, to.container, 'store') : { stock: await this.builder(user, to.owner), row: null };
        const room = 'room' in to ? await this.room(there, to.room) : null;
        const kind = room && usualKind(room);
        const made = 'room' in to && kind ? await this.newContainer(user, there, { room: to.room, kind, name: CONTAINER_KINDS[kind], note: '', access: same && there.crew ? liveRules(there.crew, readRules(item.container.access)) : undefined }) : null;
        const here = same ? null : await this.stock(user, owner);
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
            const into = row ?? (await this.create(tx, user, to.owner, made!));
            await this.putIn(tx, user, to.owner, into.id, { name: item.name, description: item.description, quantity });
            // Between a crew and a runner, each is told whose it went to or came from, not which container
            const what = { item: item.name, quantity };
            await writeLog(tx, user, owner, { action: 'out', container: item.container, ...what, other: here ? { id: null, name: there.name } : into });
            await writeLog(tx, user, to.owner, { action: 'in', container: into, ...what, other: here ? { id: null, name: here.name } : item.container });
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

    /** Something as it is now, kept that way until the transaction's done, so the history says what it was. */
    private async held(tx: Tx, owner: FileOwner, itemId: string): Promise<ItemRow | null> {
        await tx.$queryRaw`SELECT id FROM crew_items WHERE id = ${itemId}::uuid FOR UPDATE`;
        return tx.inventoryItem.findFirst({ where: { id: itemId, ...ownedBy(owner) } });
    }

    private async putIn(tx: Tx, user: Me, owner: FileOwner, containerId: string, input: CrewItemInput) {
        // One at a time in a container, so the same thing twice at once ends up as one line
        const held = await tx.$queryRaw<unknown[]>`SELECT id FROM inventory_containers WHERE id = ${containerId}::uuid FOR UPDATE`;
        if (!held.length || !(await tx.inventoryContainer.count({ where: { id: containerId, ...ownedBy(owner) } }))) throw new NotFoundException("That container isn't there any more.");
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

    private async rooms(db: Db, { owner, crew, living, runner, canAddRooms }: Stock): Promise<InventoryRoom[]> {
        const [improvements, named, vehicles, usable] = await Promise.all([
            crew ? db.crewImprovement.findMany({ where: { crewId: owner.id }, select: { key: true } }) : [],
            canAddRooms || crew ? db.inventoryRoom.findMany({ where: ownedBy(owner), orderBy: { createdAt: 'asc' } }) : [],
            db.vehicle.findMany({ where: ownedBy(owner), select: { id: true, name: true, nickname: true }, orderBy: [...VEHICLE_ORDER] }),
            runner ? usableRooms(db, runner) : null,
        ]);
        const bought = new Set(improvements.map((i) => i.key).filter(isRoomImprovement));
        const home = usable?.places.find((p) => p.livesIn);
        const at = home && { place: { id: home.id, name: home.name } };
        const bedroom = usable?.rooms.find((r) => r.home && r.room.beds)?.room;
        const inPlaces = (usable?.rooms ?? [])
            .filter((r) => r.room !== bedroom)
            .map(({ property, room, home }) => ({ home, key: placeKey(room.id), name: room.name, kind: 'place' as const, place: { id: property.id, name: property.name }, purposes: room.purposes }));
        const show = ({ home: _, ...r }: (typeof inPlaces)[number]): InventoryRoom => r;
        return [
            { key: MAIN_ROOM, name: crew ? 'Main room' : (bedroom?.name ?? mainRoom(living)), kind: 'main', ...at, ...(bedroom && { purposes: bedroom.purposes }) },
            ...inPlaces.filter((r) => r.home).map(show),
            ...ROOM_IMPROVEMENTS.filter((k) => bought.has(k)).map((k) => ({ key: k, name: improvementRoom(k), kind: 'improvement' as const })),
            ...named.map((r) => ({ key: `room:${r.id}`, name: r.name, kind: 'room' as const, ...at })),
            ...inPlaces.filter((r) => !r.home).map(show),
            ...vehicles.map((v) => ({ key: `vehicle:${v.id}`, name: v.nickname || v.name, kind: 'vehicle' as const })),
        ];
    }

    private async room(stock: Stock, key: string): Promise<InventoryRoom> {
        const room = (await this.rooms(this.prisma, stock)).find((r) => r.key === key);
        if (!room) throw new BadRequestException("That room isn't there any more.");
        return room;
    }

    /** A room's key as a container's columns hold it. */
    private async placed(stock: Stock, key: string): Promise<{ roomKey: string; roomId: string | null; vehicleId: string | null }> {
        await this.room(stock, key);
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

    private async item(user: Me, owner: FileOwner, itemId: string, needs: Grant[]): Promise<ItemRow & { container: ContainerRow }> {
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
            return { owner, name: crew.name, crew, living: null, runner: null, canBuild, canAddRooms: canBuild };
        }
        const runner = await this.prisma.runner.findUnique({ where: { id: owner.id }, select: { id: true, handle: true, ownerId: true, living: true, crewRoomId: true, crewHomeId: true } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException(`Only ${runner.handle}'s player can see their inventory.`);
        return { owner, name: runner.handle, crew: null, living: runner.living, runner, canBuild: true, canAddRooms: !inHq(runner.living) && !homeless(runner.living) };
    }
}

const inHq = (living: string | null) => living === CREW_LIVING || living === ROOM_LIVING;
const homeless = (living: string | null) => !!living?.startsWith('homeless');
const mainRoom = (living: string | null) => (inHq(living) ? 'Bedroom' : homeless(living) ? 'Belongings' : 'Main room');

/** Part of a vehicle that's still there (containers.ts stockVehicle) */
const isFixed = (c: ContainerRow) => !!(c.vehicleId && c.vehicleSlot);

/** The room a container shows in: its own while that's still there, or the main one. */
function roomOf(c: ContainerRow, keys: ReadonlySet<string>): string {
    const key = c.roomId ? `room:${c.roomId}` : c.vehicleId ? `vehicle:${c.vehicleId}` : c.roomKey;
    return keys.has(key) ? key : MAIN_ROOM;
}

const byName = (a: ItemRow, b: ItemRow) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || a.createdAt.getTime() - b.createdAt.getTime();
const toItem = (i: ItemRow): CrewItem => ({ id: i.id, name: i.name, quantity: i.quantity, description: i.description, by: i.byName, at: i.updatedAt.getTime() });
