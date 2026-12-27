import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Prisma, type Runner, type RunnerRoom } from '@prisma/client';
import { ChatsService } from '../chats/chats.service';
import { rentSharesProblem } from '../crews/rent-shares';
import { toCard } from '../gigs/gigs.service';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { CUSTOM_LIVING, SHARED_LIVING } from '../shared/downtime';
import { type ChatNoticeView, type LetRoomView, type Me, type RentShareMode, roomOfferInput, type RoomOfferInput, roomShareInput, type RoomShareInput, type SharingView } from '../shared/schemas';
import { closeRentAccount } from '../bank/rent-account';
import { adoptRunner, afterMove, json, nameBedrooms, ownSpaces, parkingOf, roomsOf } from '../properties/homes';
import { spaceCount } from '../shared/parking';
import { DowntimeService } from './downtime.service';
import { asCustom, homeOwners, hostPlace, ROOM_ORDER, roomParts, spareParking } from './sharing';
import { eb } from '../shared/money';

const ROOM_INCLUDE = { host: true, tenant: true, offeredTo: true } satisfies Prisma.RunnerRoomInclude;
type RoomRow = Prisma.RunnerRoomGetPayload<{ include: typeof ROOM_INCLUDE }>;
type Place = NonNullable<ReturnType<typeof hostPlace>> & { /** Bought: no rent to split, but the owner can charge for a room */ owned: boolean };

/** Where a runner lives, as their living columns hold it */
type Where = Pick<Runner, 'living' | 'customLiving'>;

/**
 * Shared living (shared/sharing.ts): a runner with a place of more than one bedroom offers the
 * others to other runners for a share of its rent. The tenant moves in by accepting; a new share
 * the host asks for, or the host moving, waits on the tenant to take it or move out.
 */
@Injectable()
export class SharingService {
    private readonly logger = new Logger(SharingService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly downtime: DowntimeService,
        @Optional() private readonly chats?: ChatsService,
    ) {}

    /** A runner's shared living, both ways. Their player and admins. */
    async view(user: Me, runnerId: string): Promise<SharingView> {
        const runner = await this.managed(user, runnerId);
        const [let_, tenancy, offers] = await Promise.all([
            this.prisma.runnerRoom.findMany({ where: { hostId: runnerId }, include: ROOM_INCLUDE, orderBy: ROOM_ORDER }),
            this.prisma.runnerRoom.findUnique({ where: { tenantId: runnerId }, include: ROOM_INCLUDE }),
            this.prisma.runnerRoom.findMany({ where: { offeredToId: runnerId }, include: ROOM_INCLUDE, orderBy: ROOM_ORDER }),
        ]);
        const place = await this.placeOf(runner);
        const property = place && (await adoptRunner(this.prisma, runnerId));
        const views = await this.views([...let_, ...(tenancy ? [tenancy] : []), ...offers]);
        const home = place && {
            label: place.label,
            bedrooms: place.bedrooms,
            rent: place.rent,
            part: roomParts(place.rent, let_.filter((r) => r.tenantId), place.owned).host,
            owned: place.owned,
            spaces: property ? spaceCount(ownSpaces(parkingOf(property))) : 0,
            rooms: let_.map((r) => views.get(r.id)!),
        };
        return { home, room: tenancy && runner.living === SHARED_LIVING ? views.get(tenancy.id)! : null, offers: offers.map((r) => views.get(r.id)!) };
    }

    /** The host offers a bedroom to another runner, for a share of the rent. */
    async offer(user: Me, hostId: string, input: RoomOfferInput): Promise<SharingView> {
        const body = roomOfferInput.parse(input);
        const host = await this.managed(user, hostId);
        if (host.status !== 'active') throw new BadRequestException(`${host.handle} is ${host.status}.`);
        const place = await this.placeOf(host);
        if (!place) throw new BadRequestException(`${host.handle} needs a place with more than one bedroom to let one.`);
        if (body.runnerId === hostId) throw new BadRequestException('Pick someone else to offer the room to.');
        const runner = await this.prisma.runner.findUnique({ where: { id: body.runnerId } });
        if (!runner?.ownerId) throw new BadRequestException("That runner can't live anywhere: they're an NPC.");
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        const room = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, hostId);
            const rooms = await tx.runnerRoom.findMany({ where: { hostId }, orderBy: ROOM_ORDER });
            if (rooms.some((r) => r.tenantId === runner.id || r.offeredToId === runner.id)) throw new BadRequestException(`${runner.handle} has a room here already, or is offered one.`);
            if (rooms.length >= place.bedrooms - 1) throw new BadRequestException(`${place.label} has ${place.bedrooms} bedrooms: ${host.handle}'s and ${place.bedrooms - 1} to let, all let or offered.`);
            const name = body.name || nextName(rooms);
            if (rooms.some((r) => r.name.toLowerCase() === name.toLowerCase())) throw new BadRequestException('Give each room its own name.');
            this.checkShares(place, rooms.filter((r) => r.tenantId), { mode: body.mode, value: body.value ?? null });
            await this.checkParking(tx, hostId, rooms, body.parking);
            await this.nameRooms(tx, hostId, [...rooms.map((r) => r.name), name]);
            return tx.runnerRoom.create({ data: { hostId, name, offeredToId: runner.id, mode: body.mode, value: body.mode === 'rest' ? null : body.value, parking: body.parking, parkingShared: body.parkingShared }, include: ROOM_INCLUDE });
        });
        const view = (await this.views([room])).get(room.id)!;
        this.tell(user, runner, {
            icon: '🛏️',
            title: `A room at ${host.handle}'s place`,
            lines: [`${host.handle} offered ${runner.handle} ${room.name} in their ${place.label}, for ${eb(view.part)} a month${place.owned ? '' : ' of its rent'}.`, 'Move in or decline it on their Home page.'],
            fields: [{ name: 'Their share', value: shareText(room.mode, room.value) }],
            tone: 'cyan',
            link: homeLink(runner),
        });
        return this.view(user, hostId);
    }

    /**
     * The host changes a room's name or share. An offer changes there and then. Someone living
     * there is asked to take the new share or move out, and pays the old one until they answer;
     * setting it back to what it was takes the question back.
     */
    async change(user: Me, hostId: string, roomId: string, input: RoomShareInput): Promise<SharingView> {
        const body = roomShareInput.parse(input);
        const host = await this.managed(user, hostId);
        const place = await this.placeOf(host);
        if (!place) throw new BadRequestException(`${host.handle}'s place has no bedrooms to let.`);
        const value = body.mode === 'rest' ? null : (body.value ?? null);
        const { room, asked } = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, hostId);
            const rooms = await tx.runnerRoom.findMany({ where: { hostId }, orderBy: ROOM_ORDER });
            const room = rooms.find((r) => r.id === roomId);
            if (!room) throw new NotFoundException('That room is gone.');
            if (rooms.some((r) => r.id !== roomId && r.name.toLowerCase() === body.name.toLowerCase())) throw new BadRequestException('Give each room its own name.');
            this.checkShares(place, rooms.filter((r) => r.tenantId && r.id !== roomId), { mode: body.mode, value });
            await this.checkParking(tx, hostId, rooms.filter((r) => r.id !== roomId), body.parking);
            await this.nameRooms(tx, hostId, rooms.map((r) => (r.id === roomId ? body.name : r.name)), { from: room.name, to: body.name });
            const parking = { parking: body.parking, parkingShared: body.parkingShared };
            const same = room.mode === body.mode && room.value === value;
            const data = !room.tenantId || same ? { name: body.name, ...parking, mode: body.mode, value, askMode: null, askValue: null } : { name: body.name, ...parking, askMode: body.mode, askValue: value };
            const updated = await tx.runnerRoom.update({ where: { id: roomId }, data, include: ROOM_INCLUDE });
            return { room: updated, asked: !!room.tenantId && !same && (room.askMode !== body.mode || room.askValue !== value) };
        });
        if (asked && room.tenant) {
            const view = (await this.views([room])).get(room.id)!;
            this.tell(user, room.tenant, {
                icon: '🛏️',
                title: `A new share of the rent at ${host.handle}'s place`,
                lines: [`${host.handle} wants ${room.tenant.handle}'s share of the rent to be ${eb(view.ask!.part)} a month, from ${eb(view.part)}. Until they answer, it stays as it is.`, 'Take it or move out on their Home page.'],
                fields: [{ name: 'New share', value: shareText(room.askMode!, room.askValue) }],
                tone: 'cyan',
                link: homeLink(room.tenant),
            });
        }
        return this.view(user, hostId);
    }

    /** The host takes back an offer, or has the tenant move out (their living is unset, and they're told). */
    async remove(user: Me, hostId: string, roomId: string): Promise<SharingView> {
        const host = await this.managed(user, hostId);
        const room = await this.prisma.runnerRoom.findFirst({ where: { id: roomId, hostId }, include: ROOM_INCLUDE });
        if (!room) throw new NotFoundException('That room is gone.');
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, hostId);
            await tx.runnerRoom.deleteMany({ where: { id: roomId } });
            if (room.tenantId) await tx.runner.updateMany({ where: { id: room.tenantId, living: SHARED_LIVING }, data: { living: null } });
        });
        await afterMove(this.prisma, [room.tenantId]);
        if (room.tenantId) await this.downtime.rentChanged(hostId, [room.tenantId]);
        const who = room.tenant ?? room.offeredTo;
        if (who) {
            this.tell(
                user,
                who,
                room.tenant
                    ? { icon: '📦', title: `Moved out of ${host.handle}'s place`, lines: [`${host.handle} gave ${who.handle}'s room, ${room.name}, back to the place. Find them somewhere to live on their Home page.`], fields: [], tone: 'red', link: homeLink(who) }
                    : { icon: '🛏️', title: `No room at ${host.handle}'s place`, lines: [`${host.handle} took back the offer of ${room.name} to ${who.handle}.`], fields: [], tone: 'cyan', link: null },
            );
        }
        return this.view(user, hostId);
    }

    /**
     * The runner says yes: to an offer (they move in, and anywhere they lived before is left), to
     * a new share (it's theirs from now), or to the host's new place (they stay).
     */
    async accept(user: Me, roomId: string, runnerId: string): Promise<SharingView> {
        const runner = await this.managed(user, runnerId);
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        const room = await this.prisma.runnerRoom.findUnique({ where: { id: roomId }, include: ROOM_INCLUDE });
        if (!room || (room.offeredToId !== runnerId && room.tenantId !== runnerId)) throw new BadRequestException("That room isn't offered to them now.");
        const place = await this.placeOf(room.host);
        if (!place) throw new BadRequestException(`${room.host.handle}'s place has no bedrooms to let now.`);
        let movedIn = false;
        let lines: string[];
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, room.hostId);
            const now = await tx.runnerRoom.findUnique({ where: { id: roomId } });
            if (!now) throw new NotFoundException('That room is gone.');
            if (now.tenantId === runnerId) {
                const rooms = await tx.runnerRoom.findMany({ where: { hostId: room.hostId, tenantId: { not: null }, id: { not: roomId } } });
                if (now.askMode) this.checkShares(place, rooms, { mode: now.askMode, value: now.askValue });
                await tx.runnerRoom.update({ where: { id: roomId }, data: { ...(now.askMode ? { mode: now.askMode, value: now.askValue } : {}), askMode: null, askValue: null, moved: false } });
                return;
            }
            if (now.offeredToId !== runnerId) throw new BadRequestException("That room isn't offered to them now.");
            if (await tx.runnerRoom.count({ where: { hostId: runnerId } })) throw new BadRequestException(`${runner.handle} lets rooms in their own place. Take back the offers and see the tenants out first.`);
            const rooms = await tx.runnerRoom.findMany({ where: { hostId: room.hostId, tenantId: { not: null } } });
            this.checkShares(place, rooms, { mode: now.mode, value: now.value });
            // Out of anywhere they lived before: another runner's room, or an HQ room or bed
            await tx.runnerRoom.deleteMany({ where: { tenantId: runnerId } });
            if (runner.crewRoomId) await tx.crewRentShare.updateMany({ where: { id: runner.crewRoomId, runnerId, room: { not: null } }, data: { runnerId: null } });
            await tx.runnerRoom.update({ where: { id: roomId }, data: { tenantId: runnerId, offeredToId: null, askMode: null, askValue: null, moved: false } });
            await tx.runner.update({ where: { id: runnerId }, data: { living: SHARED_LIVING, customLiving: Prisma.DbNull, crewHomeId: null, crewRoomId: null } });
            // Their own place is let go (one they own stays theirs)
            await adoptRunner(tx, runnerId);
            movedIn = true;
        });
        // The first time they live anywhere, their months start
        if (movedIn && !runner.downtimeGrantedFor) {
            const month = await this.downtime.startMonth(runner.ownerId!);
            const updated = await this.prisma.runner.update({ where: { id: runnerId }, data: { downtimeGrantedFor: month } });
            await this.downtime.startFirstMonth(updated);
        }
        if (movedIn) await afterMove(this.prisma, [runnerId]);
        await this.downtime.rentChanged(room.hostId);
        lines = movedIn ? [`${runner.handle} moved into ${room.name} at ${room.host.handle}'s place.`] : room.askMode ? [`${runner.handle} took the new share of the rent for ${room.name}.`] : [`${runner.handle} is staying on in ${room.name} at ${room.host.handle}'s new place.`];
        this.tell(user, room.host, { icon: '🛏️', title: movedIn ? `${runner.handle} moved in` : `${runner.handle} is staying`, lines, fields: [], tone: 'green', link: homeLink(room.host) });
        return this.view(user, runnerId);
    }

    /** The runner says no: to an offer (it goes), or, living there, they move out (their living is unset). */
    async leave(user: Me, roomId: string, runnerId: string): Promise<SharingView> {
        const runner = await this.managed(user, runnerId);
        const room = await this.prisma.runnerRoom.findUnique({ where: { id: roomId }, include: ROOM_INCLUDE });
        if (!room || (room.offeredToId !== runnerId && room.tenantId !== runnerId)) throw new BadRequestException("That room isn't theirs or offered to them.");
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, room.hostId);
            await tx.runnerRoom.deleteMany({ where: { id: roomId } });
            if (room.tenantId === runnerId) await tx.runner.updateMany({ where: { id: runnerId, living: SHARED_LIVING }, data: { living: null } });
        });
        const living = room.tenantId === runnerId;
        if (living) {
            await afterMove(this.prisma, [runnerId]);
            await this.downtime.rentChanged(room.hostId, [runnerId]);
        }
        this.tell(user, room.host, {
            icon: '📦',
            title: living ? `${runner.handle} moved out` : `${runner.handle} declined the room`,
            lines: [living ? `${runner.handle} moved out of ${room.name}. It's free to offer again.` : `${runner.handle} said no to ${room.name}.`],
            fields: [],
            tone: 'cyan',
            link: homeLink(room.host),
        });
        return this.view(user, runnerId);
    }

    /**
     * Before a runner's living changes: a host can't move somewhere with fewer bedrooms than their
     * rooms let and offered need (theirs and one each), and a runner keeps a bedroom at someone
     * else's place only by keeping living there ("shared"), not by picking it.
     */
    async checkMove(runner: Runner, next: Where) {
        if (next.living === SHARED_LIVING && (runner.living !== SHARED_LIVING || !(await this.prisma.runnerRoom.count({ where: { tenantId: runner.id } })))) {
            throw new BadRequestException("Move into a room at someone's place by accepting their offer of it.");
        }
        const rooms = await this.prisma.runnerRoom.findMany({ where: { hostId: runner.id }, include: { tenant: true, offeredTo: true } });
        if (!rooms.length) return;
        // The place they own is still that place: what they charge for its rooms stands
        const owned = samePlace(runner, next) && (await homeOwners(this.prisma, [runner.id])).has(runner.id);
        const home = hostPlace(next);
        const place = home && { ...home, owned };
        const room = place ? place.bedrooms - 1 : 0;
        if (rooms.length <= room) {
            if (place) this.checkShares(place, rooms.filter((r) => r.tenantId));
            return;
        }
        const who = rooms.map((r) => (r.tenant ?? r.offeredTo)!.handle).join(', ');
        throw new BadRequestException(
            room
                ? `The new place has room for ${room} besides ${runner.handle}, and ${rooms.length} rooms are let or offered (${who}). Take back an offer or have someone move out first.`
                : `${runner.handle} lets rooms to ${who}. Take back the offers and have them move out first.`,
        );
    }

    /**
     * After a runner's living changed. Someone who stopped living in another runner's room moves
     * out of it. A host who moved somewhere else takes their tenants along: each is asked to stay
     * or move out (their share stays as it was), and is told.
     */
    async moved(user: Me, before: Runner, after: Runner, elsewhere = false) {
        if (before.living === SHARED_LIVING && after.living !== SHARED_LIVING) {
            const room = await this.prisma.runnerRoom.findUnique({ where: { tenantId: after.id }, include: { host: true } });
            if (room) {
                await this.prisma.runnerRoom.deleteMany({ where: { id: room.id } });
                await this.downtime.rentChanged(room.hostId, [after.id]);
                this.tell(user, room.host, { icon: '📦', title: `${after.handle} moved out`, lines: [`${after.handle} moved out of ${room.name}. It's free to offer again.`], fields: [], tone: 'cyan', link: homeLink(room.host) });
            }
        }
        if (!elsewhere && samePlace(before, after)) return;
        const lets = await this.prisma.runnerRoom.findMany({ where: { hostId: after.id, tenantId: { not: null } }, include: ROOM_INCLUDE, orderBy: ROOM_ORDER });
        if (!lets.length) return;
        await this.prisma.runnerRoom.updateMany({ where: { id: { in: lets.map((r) => r.id) } }, data: { moved: true } });
        const views = await this.views(lets);
        const place = hostPlace(after)!;
        for (const r of lets) {
            this.tell(user, r.tenant!, {
                icon: '🚚',
                title: `${after.handle} moved`,
                lines: [`${after.handle} moved to a ${place.label}, and ${r.tenant!.handle}'s room, ${r.name}, comes with them: ${eb(views.get(r.id)!.part)} a month of its rent.`, 'Stay or move out on their Home page.'],
                fields: [],
                tone: 'cyan',
                link: homeLink(r.tenant!),
            });
        }
    }

    /**
     * A runner retired, died or was deleted: a host's tenants move out (they're told) and their
     * offers go; a tenant's room is free again (the host is told). Offers to them go too.
     */
    async gone(user: Me, runner: Runner) {
        const [lets, tenancy] = await Promise.all([this.prisma.runnerRoom.findMany({ where: { hostId: runner.id }, include: ROOM_INCLUDE }), this.prisma.runnerRoom.findUnique({ where: { tenantId: runner.id }, include: { host: true } })]);
        await this.prisma.$transaction(async (tx) => {
            await closeRentAccount(tx, runner.id, `${runner.handle} isn't around any more`);
            await tx.runnerRoom.deleteMany({ where: { OR: [{ hostId: runner.id }, { tenantId: runner.id }, { offeredToId: runner.id }] } });
            const tenants = lets.flatMap((r) => (r.tenantId ? [r.tenantId] : []));
            if (tenants.length) await tx.runner.updateMany({ where: { id: { in: tenants }, living: SHARED_LIVING }, data: { living: null } });
            if (runner.living === SHARED_LIVING) await tx.runner.update({ where: { id: runner.id }, data: { living: null } });
        });
        await afterMove(this.prisma, [runner.id, ...lets.map((r) => r.tenantId)]);
        await this.downtime.rentChanged(tenancy?.hostId ?? runner.id, [runner.id, ...lets.map((r) => r.tenantId)]);
        this.tellOut(user, runner, lets, `${runner.handle} isn't around any more`);
        if (tenancy) this.tell(user, tenancy.host, { icon: '📦', title: `${runner.handle} moved out`, lines: [`${runner.handle} isn't around any more: ${tenancy.name} is free to offer again.`], fields: [], tone: 'cyan', link: homeLink(tenancy.host) });
    }

    /** Tells tenants they've had to move out, and why ("Vex moved to a smaller place") */
    tellOut(user: Me, host: Pick<Runner, 'handle'>, rooms: { name: string; tenant: Runner | null }[], why: string) {
        for (const { name, tenant } of rooms) {
            if (!tenant) continue;
            this.tell(user, tenant, { icon: '📦', title: `Moved out of ${host.handle}'s place`, lines: [`${why}, and ${tenant.handle} has had to move out of ${name}. Find them somewhere to live on their Home page.`], fields: [], tone: 'red', link: homeLink(tenant) });
        }
    }

    /** Tenants' own parking can't come to more than the place has */
    private async checkParking(tx: Tx, hostId: string, others: { parking: number; parkingShared: boolean }[], wanted: number) {
        if (!wanted) return;
        const property = await adoptRunner(tx, hostId);
        const has = property ? spaceCount(ownSpaces(parkingOf(property))) : 0;
        const left = Math.max(0, spareParking(has, others));
        if (wanted > left) throw new BadRequestException(has ? `The place has ${has} parking space${has === 1 ? '' : 's'}, ${left} not set aside for someone already.` : 'The place has no parking.');
    }

    /** The property's bedrooms go by the names of the rooms let in it */
    private async nameRooms(tx: Tx, hostId: string, names: string[], renamed?: { from: string; to: string }) {
        const property = await adoptRunner(tx, hostId);
        if (!property) return;
        const rooms = roomsOf(property).map((r) => (renamed && r.beds && r.name.toLowerCase() === renamed.from.toLowerCase() ? { ...r, name: renamed.to } : r));
        await tx.property.update({ where: { id: property.id }, data: { rooms: json(nameBedrooms(rooms, names)) } });
    }

    /** Rooms as their host, tenant or the one offered see them, with each one's part of the rent now (an offer's as if it were taken). */
    private async views(rooms: RoomRow[]): Promise<Map<string, LetRoomView>> {
        const hostIds = [...new Set(rooms.map((r) => r.hostId))];
        const lets = hostIds.length ? await this.prisma.runnerRoom.findMany({ where: { hostId: { in: hostIds }, tenantId: { not: null } }, orderBy: ROOM_ORDER }) : [];
        const owners = await homeOwners(this.prisma, hostIds);
        const out = new Map<string, LetRoomView>();
        for (const r of rooms) {
            const owned = owners.has(r.hostId);
            const place = hostPlace(r.host);
            const theirs = lets.filter((l) => l.hostId === r.hostId);
            const rent = place?.rent ?? 0;
            const with_ = r.tenantId ? theirs : [...theirs, r];
            const part = roomParts(rent, with_, owned).parts.get(r.id) ?? 0;
            const ask = r.askMode ? { mode: r.askMode as RentShareMode, value: r.askValue, part: roomParts(rent, with_.map((l) => (l.id === r.id ? { id: l.id, mode: r.askMode!, value: r.askValue } : l)), owned).parts.get(r.id) ?? 0 } : null;
            out.set(r.id, {
                id: r.id,
                name: r.name,
                host: toCard(r.host),
                tenant: r.tenant && toCard(r.tenant),
                offeredTo: r.offeredTo && toCard(r.offeredTo),
                mode: r.mode as RentShareMode,
                value: r.value,
                parking: r.parking,
                parkingShared: r.parkingShared,
                part,
                ask,
                moved: r.moved,
                place: place ? { label: place.label, dtMonth: place.dtMonth, dtGig: place.dtGig, humanity: place.humanity, rent, owned } : { label: 'Nowhere to let', dtMonth: 0, dtGig: 0, humanity: 0, rent: 0, owned: false },
            });
        }
        return out;
    }

    /** Whether the shares of the rooms let, with one more (or changed), fit the rent: the fixed amounts and percents can't come to more. */
    private checkShares(place: Place, lets: Pick<RunnerRoom, 'id' | 'mode' | 'value'>[], extra?: { mode: string; value: number | null }) {
        if (place.owned) {
            if ([...lets, ...(extra ? [extra] : [])].some((r) => r.mode === 'percent')) throw new BadRequestException("A bought place has no rent to take a percent of. Set an amount a month.");
            return;
        }
        const rules = [...lets, ...(extra ? [{ id: 'new', ...extra }] : [])].map((r) => ({ id: r.id, mode: r.mode as RentShareMode, value: r.value }));
        const problem = rentSharesProblem(place.rent, rules);
        if (problem) throw new BadRequestException(problem);
    }

    /** Where a host lives, when it has bedrooms to let */
    private async placeOf(host: Runner): Promise<Place | null> {
        const place = hostPlace(host);
        return place && { ...place, owned: (await homeOwners(this.prisma, [host.id])).has(host.id) };
    }

    /** A runner their player (or an admin) can act for */
    private async managed(user: Me, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        return runner;
    }

    /** One host's rooms at a time */
    private async lock(tx: Tx, hostId: string) {
        await tx.$queryRaw`SELECT id FROM runners WHERE id = ${hostId}::uuid FOR UPDATE`;
    }

    /** A DEADLINE notice to a runner's player, unless they're the one who did it */
    tell(user: Me, runner: Pick<Runner, 'ownerId' | 'status'>, notice: ChatNoticeView) {
        if (!this.chats || !runner.ownerId || runner.ownerId === user.id || runner.status !== 'active') return;
        this.chats.system(runner.ownerId, '', [], notice).catch((err) => this.logger.warn(`Couldn't tell ${runner.ownerId} about a shared room: ${err}`));
    }
}

/** "Bedroom 2", or the next number free: the host's is Bedroom 1 */
function nextName(rooms: { name: string }[]): string {
    const taken = new Set(rooms.map((r) => r.name.toLowerCase()));
    for (let n = 2; ; n++) if (!taken.has(`bedroom ${n}`)) return `Bedroom ${n}`;
}

/** "a third of the rent", for a notice */
export function shareText(mode: string, value: number | null): string {
    if (mode === 'fixed') return `${eb(value ?? 0)} a month`;
    if (mode === 'percent') return `${value ?? 0}% of the rent`;
    return 'an even part of what the fixed shares leave';
}

/** Same place: the same spot on the table, or the same custom place */
function samePlace(a: Where, b: Where): boolean {
    if (a.living !== b.living) return false;
    return a.living !== CUSTOM_LIVING || JSON.stringify(asCustom(a.customLiving)) === JSON.stringify(asCustom(b.customLiving));
}

const homeLink = (r: Pick<Runner, 'slug'>) => ({ label: 'Open home', path: `/runners/${r.slug}/bedroom#property` });
