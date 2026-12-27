import { randomUUID } from 'node:crypto';
import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Prisma, type Property, type Runner } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { ChatsService } from '../chats/chats.service';
import { config } from '../config';
import { CrewsService } from '../crews/crews.service';
import { HqService } from '../crews/hq.service';
import { rentSharesProblem } from '../crews/rent-shares';
import { linked, NotifyService } from '../discord/notify.service';
import { voice } from '../discord/voice';
import { toCard } from '../gigs/gigs.service';
import { livesInHq, vehiclesOf } from '../garage/vehicles';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { DowntimeService } from '../runners/downtime.service';
import { ROOM_ORDER, roomParts } from '../runners/sharing';
import { SharingService } from '../runners/sharing.service';
import { CUSTOM_LIMITS, inVehicle, ROOM_LIVING, SHARED_LIVING } from '../shared/downtime';
import { improvementRule } from '../shared/hq';
import { spaceCount } from '../shared/parking';
import { canManageCrew, canSeeInventory } from '../shared/permissions';
import {
    type BedroomClassInput,
    bedroomClassInput,
    bedroomCount,
    betterClass,
    classCost,
    fullPrice,
    type InstallBedroomInput,
    installBedroomInput,
    installedValue,
    KEEPER_PURPOSES,
    MAX_PROPERTIES,
    MAX_PROPERTY_ROOMS,
    movePropertyInput,
    type MovePropertyInput,
    needsRoom,
    type ParkingSpotsInput,
    type PropertiesView,
    type PropertyAdminInput,
    type PropertyRoom,
    propertyRoomsInput,
    type PropertyRoomsInput,
    type PropertySaleView,
    type PropertyView,
    ROOM_CLASSES,
    type RoomClass,
    suitsImprovement,
    takePropertyInput,
    type TakePropertyInput,
} from '../shared/properties';
import type { ChatNoticeView, Me, RentShareMode, RunnerCard } from '../shared/schemas';
import { atHandle } from '../shared/slug';
import { livable } from '../shared/vehicles';
import { adoptCrew, adoptRunner, afterMove, cityMonth, fromTemplate, hqResidents, json, letGo, nameBedrooms, owesRent, ownSpaces, parkingOf, roomsOf, spotsOf, tenantsOf, vehiclesWith, writeCrew, writeRunner } from './homes';
import { PropertiesService } from './properties.service';
import { eb } from '../shared/money';

/** Whose properties: a runner's or a crew's */
export interface Holder {
    kind: 'runners' | 'crews';
    id: string;
}
interface Holding extends Holder {
    /** Their handle, or the crew's name */
    name: string;
    path: string;
    runner: Runner | null;
    movedFor: string | null;
    canManage: boolean;
}

const whose = (h: Holder) => (h.kind === 'crews' ? { crewId: h.id } : { runnerId: h.id });
const holderOf = (p: Property): Holder => (p.crewId ? { kind: 'crews', id: p.crewId } : { kind: 'runners', id: p.runnerId! });
const ORDER = [{ home: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }] satisfies Prisma.PropertyOrderByWithRelationInput[];

/** Who has to be told, once it's saved */
interface Out {
    rooms: { name: string; tenant: Runner | null }[];
    /** HQ residents moved out */
    residents: Runner[];
}
const nobody = (): Out => ({ rooms: [], residents: [] });

/**
 * The places runners and crews have (shared/properties.ts): renting and buying them, moving, handing
 * one over, selling, and who has which rooms and parking. A runner's player runs theirs, a crew's
 * founders its own. Rent comes out with the rest of the month's, on the 1st.
 */
@Injectable()
export class HoldingsService {
    private readonly logger = new Logger(HoldingsService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly templates: PropertiesService,
        private readonly bank: BankService,
        private readonly crews: CrewsService,
        private readonly hq: HqService,
        private readonly downtime: DowntimeService,
        private readonly sharing: SharingService,
        private readonly notify: NotifyService,
        @Optional() private readonly chats?: ChatsService,
    ) {}

    async view(user: Me, holder: Holder, now = Date.now()): Promise<PropertiesView> {
        const h = await this.holding(user, holder);
        await this.adopt(h);
        const [rows, places, residents, vehicles, installCosts] = await Promise.all([this.prisma.property.findMany({ where: whose(h), orderBy: ORDER }), h.canManage ? this.templates.toTake(h.kind) : [], this.residents(h), vehiclesOf(this.prisma, h), this.templates.installCosts()]);
        const people = h.kind === 'crews' ? (await this.crews.get(h.id)).members.filter((m) => m.status === 'active') : [toCard(h.runner!), ...residents];
        // The place a tenant or an HQ's resident lives in, which isn't theirs to change
        let livingIn: PropertiesView['livingIn'] = null;
        let handover: PropertiesView['handover'] = null;
        if (h.runner?.living === SHARED_LIVING) {
            const room = await this.prisma.runnerRoom.findUnique({ where: { tenantId: h.id }, include: { host: true } });
            const home = room && (await this.prisma.$transaction((tx) => adoptRunner(tx, room.hostId)));
            if (home) livingIn = { property: (await this.show(user, [home]))[0], whose: room.host.handle, path: `/runners/${room.host.slug}` };
            if (home?.handoverToId === h.id) handover = { id: home.id, name: home.name, from: toCard(room!.host) };
        } else if (h.runner?.living === ROOM_LIVING && h.runner.crewRoomId) {
            const share = await this.prisma.crewRentShare.findUnique({ where: { id: h.runner.crewRoomId }, include: { account: { include: { crew: true } } } });
            const home = share && (await this.prisma.$transaction((tx) => adoptCrew(tx, share.account.crewId)));
            if (home) livingIn = { property: (await this.show(user, [home]))[0], whose: `${share.account.crew.name}'s HQ`, path: `/crews/${share.account.crew.slug}` };
        }
        const vehicleHomes = h.runner ? (await vehiclesWith(this.prisma, h.id)).map((v) => ({ id: v.id, name: v.name, livable: livable(v), current: inVehicle(h.runner!.living) && h.runner!.homeVehicleId === v.id })) : [];
        return { properties: await this.show(user, rows), canManage: h.canManage, starting: !!h.runner && !h.runner.downtimeGrantedFor, vehicleHomes, movedThisMonth: h.movedFor === cityMonth(now), residents, people, vehicles, livingIn, handover, places, installCosts };
    }

    /** Rents or buys a place, and moves in when asked. Money for it comes out now; rent starts on the next 1st. */
    async take(user: Me, holder: Holder, input: TakePropertyInput, now = Date.now()): Promise<PropertiesView> {
        const body = takePropertyInput.parse(input);
        const h = await this.managed(user, holder);
        await this.adopt(h);
        const t = (await this.templates.toTake(h.kind, user.isAdmin)).find((x) => x.id === body.templateId);
        if (!t) throw new BadRequestException("That place isn't there to take now.");
        const buying = body.how === 'buy';
        if ((buying ? t.price : t.rent) === null) throw new BadRequestException(buying ? `${t.name} isn't for sale.` : `${t.name} can't be rented.`);
        if (body.home) this.checkMonth(user, h, now);
        else if (h.kind === 'runners' && !h.runner!.living) throw new BadRequestException(`${h.name} has nowhere to live: move in.`);
        await this.checkRent(user, h, now);
        const out = nobody();
        const before = h.runner;
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, h);
            if ((await tx.property.count({ where: whose(h) })) >= MAX_PROPERTIES) throw new BadRequestException(`${MAX_PROPERTIES} properties at most. Let one go first.`);
            if (buying) await this.pay(tx, user, h, body.accountId, t.price!, `Bought: ${t.name}`);
            const made = await tx.property.create({ data: { ...whose(h), ...fromTemplate(t), owned: buying } });
            if (body.home) await this.settleIn(tx, user, h, made, body, out, now);
            else await this.write(tx, h, now);
        });
        await this.after(user, h, before, out, body.home ? `${h.name} moved to a smaller place` : null);
        if (h.kind === 'crews') {
            this.hq.post(user, h.id, {
                icon: '🏢',
                title: buying ? `Bought ${t.name}` : `Rented ${t.name}`,
                lines: [body.home ? 'It is the HQ from now.' : 'It is another of the crew’s places: the HQ stays where it is.'],
                fields: [{ name: buying ? 'Price' : 'Rent a month', value: eb(buying ? t.price! : t.rent!) }],
                tab: 'property',
            });
        }
        return this.view(user, holder, now);
    }

    /** Buys the place they rent. It's the same place, so it's no move. */
    async buy(user: Me, id: string, accountId: string | null, now = Date.now()): Promise<PropertiesView> {
        const { p, h } = await this.mine(user, id);
        if (p.owned) throw new BadRequestException(`${p.name} is theirs already.`);
        if (p.price === null) throw new BadRequestException(`${p.name} isn't for sale.`);
        await this.checkRent(user, h, now);
        const tenants = h.kind === 'runners' && p.home ? await this.prisma.runnerRoom.findMany({ where: { hostId: h.id, tenantId: { not: null } }, include: { tenant: true } }) : [];
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, h);
            const { count } = await tx.property.updateMany({ where: { id, owned: false }, data: { owned: true, handoverToId: null } });
            if (!count) throw new BadRequestException(`${p.name} is theirs already.`);
            await this.pay(tx, user, h, accountId, p.price!, `Bought: ${p.name}`);
            // No rent, so nothing to share
            if (tenants.length) await tx.runnerRoom.updateMany({ where: { hostId: h.id }, data: { mode: 'rest', value: null, askMode: null, askValue: null } });
            await this.write(tx, h, now);
        });
        await afterMove(this.prisma, await this.everyone(h));
        if (h.kind === 'runners') await this.bank.tellHome(h.id);
        for (const r of tenants) this.sharing.tell(user, r.tenant!, { icon: '🏠', title: `No more rent at ${h.name}'s place`, lines: [`${h.name} bought the place, so ${r.tenant!.handle}'s room, ${r.name}, has no rent from now.`], fields: [], tone: 'green', link: null });
        if (h.kind === 'crews') this.hq.post(user, h.id, { icon: '🏢', title: `Bought ${p.name}`, lines: ['It has no rent from now.'], fields: [{ name: 'Price', value: eb(p.price) }], tab: 'property' });
        return this.view(user, h, now);
    }

    /** Moves into another place they have already. */
    async move(user: Me, id: string, input: MovePropertyInput, now = Date.now()): Promise<PropertiesView> {
        const body = movePropertyInput.parse(input);
        const { p, h } = await this.mine(user, id);
        if (p.home) throw new BadRequestException(h.kind === 'crews' ? `${p.name} is the HQ already.` : `${h.name} lives there already.`);
        if (h.kind === 'runners' && !bedroomCount(roomsOf(p))) throw new BadRequestException(`${p.name} has no bedrooms.`);
        this.checkMonth(user, h, now);
        await this.checkRent(user, h, now);
        const out = nobody();
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, h);
            await this.settleIn(tx, user, h, p, body, out, now);
        });
        await this.after(user, h, h.runner, out, `${h.name} moved to a smaller place`);
        if (h.kind === 'crews') this.hq.post(user, h.id, { icon: '🚚', title: `The HQ moved to ${p.name}`, lines: ['Improvements wait to be put in its rooms.'], tab: 'property' });
        return this.view(user, h, now);
    }

    /** Stops renting a place. Their home, and everyone who lives there moves out with them. One they own is sold instead; admins can take it away. */
    async leave(user: Me, id: string, now = Date.now()): Promise<PropertiesView> {
        const { p, h } = await this.mine(user, id);
        if (p.owned && !user.isAdmin) throw new BadRequestException(`${p.name} is theirs: put it up for sale.`);
        await this.checkRent(user, h, now);
        const out = await this.giveUp(user, h, p, now);
        await this.after(user, h, null, out, `${h.name} left the place`);
        return this.view(user, h, now);
    }

    /** Asks a tenant to take the place over as its main renter, or takes the question back (null). */
    async handover(user: Me, id: string, runnerId: string | null): Promise<PropertiesView> {
        const { p, h } = await this.mine(user, id);
        if (h.kind === 'crews' || !p.home) throw new BadRequestException("Only a runner's home can be handed over, to someone who lives there.");
        if (p.owned) throw new BadRequestException(`${p.name} is theirs, not rented: it can be sold.`);
        const room = runnerId ? await this.prisma.runnerRoom.findFirst({ where: { hostId: h.id, tenantId: runnerId }, include: { tenant: true } }) : null;
        if (runnerId && !room) throw new BadRequestException("They don't have a room there.");
        await this.prisma.property.update({ where: { id }, data: { handoverToId: runnerId } });
        if (room) {
            const { parts } = await this.parts(h.id, p.rent ?? 0);
            this.sharing.tell(user, room.tenant!, {
                icon: '🔑',
                title: `${h.name} wants ${room.tenant!.handle} to take over their place`,
                lines: [`${room.tenant!.handle} would be the main renter of ${p.name}: its rent is theirs to share out, and ${h.name} stays on in a room until they move out. ${room.tenant!.handle} pays ${eb(parts.get(room.id) ?? 0)} of its ${eb(p.rent ?? 0)} now.`, 'Say yes or no on their Home page.'],
                fields: [],
                tone: 'cyan',
                link: { label: 'Open home', path: `/runners/${room.tenant!.slug}/bedroom#property` },
            });
        }
        return this.view(user, h);
    }

    /** The tenant's answer. Yes: they swap, and what everyone else pays stays as near as it can. */
    async answerHandover(user: Me, id: string, yes: boolean): Promise<PropertiesView> {
        const p = await this.prisma.property.findUnique({ where: { id }, include: { runner: true, handoverTo: true } });
        const to = p?.handoverTo;
        if (!p?.runner || !to || (!user.isAdmin && to.ownerId !== user.id)) throw new NotFoundException("That isn't offered to them now.");
        const host = p.runner;
        if (!yes) {
            await this.prisma.property.update({ where: { id }, data: { handoverToId: null } });
            this.sharing.tell(user, host, { icon: '🔑', title: `${to.handle} said no`, lines: [`${to.handle} doesn't want to take over ${p.name}.`], fields: [], tone: 'cyan', link: null });
            return this.view(user, { kind: 'runners', id: to.id });
        }
        await this.prisma.$transaction(async (tx) => {
            // One order, so two at once can't wait on each other
            for (const runnerId of [host.id, to.id].sort()) await this.lock(tx, { kind: 'runners', id: runnerId });
            const now = await tx.property.findUnique({ where: { id } });
            const rooms = await tx.runnerRoom.findMany({ where: { hostId: host.id }, orderBy: ROOM_ORDER });
            const theirs = rooms.find((r) => r.tenantId === to.id);
            if (!now?.home || now.runnerId !== host.id || now.handoverToId !== to.id || !theirs) throw new BadRequestException("That isn't offered to them now.");
            if ((await tx.property.count({ where: { runnerId: to.id } })) >= MAX_PROPERTIES) throw new BadRequestException(`${MAX_PROPERTIES} properties at most. Let one go first.`);
            const { host: own } = roomParts(now.rent ?? 0, rooms.filter((r) => r.tenantId));
            // The old renter pays what they did, unless it was an even part like the new one's
            const share = theirs.mode === 'rest' ? { mode: 'rest', value: null } : { mode: 'fixed', value: own };
            await tx.runnerRoom.update({ where: { id: theirs.id }, data: { hostId: to.id, tenantId: host.id, ...share, askMode: null, askValue: null, moved: false } });
            await tx.runnerRoom.updateMany({ where: { hostId: host.id }, data: { hostId: to.id } });
            await tx.property.update({ where: { id }, data: { runnerId: to.id, handoverToId: null } });
            await tx.runner.update({ where: { id: host.id }, data: { living: SHARED_LIVING, customLiving: Prisma.DbNull, parkingSpaces: Prisma.DbNull, crewHomeId: null, crewRoomId: null } });
            await writeRunner(tx, host.id);
            await writeRunner(tx, to.id);
            // Its rent account goes with it, and what's in it is still whoever's it was
            await tx.bankAccount.updateMany({ where: { rentForId: host.id, closedAt: null }, data: { rentForId: to.id } });
        });
        await afterMove(this.prisma, [host.id, to.id, ...(await tenantsOf(this.prisma, to.id))]);
        await this.bank.tellHome(to.id, [host.id]);
        this.sharing.tell(user, host, { icon: '🔑', title: `${to.handle} took the place over`, lines: [`${to.handle} is the main renter of ${p.name} now. ${host.handle} has a room there, and can move out of it whenever they like.`], fields: [], tone: 'green', link: { label: 'Open home', path: `/runners/${host.slug}/bedroom#property` } });
        return this.view(user, { kind: 'runners', id: to.id });
    }

    // Selling a place that's theirs: the admins say what it goes for

    async sell(user: Me, id: string, input: { accountId?: string | null; note?: string }): Promise<PropertiesView> {
        const { p, h } = await this.mine(user, id);
        if (!p.owned) throw new BadRequestException(`${p.name} is rented: leave it instead.`);
        const accountId = input.accountId ?? null;
        if (h.kind === 'crews') await this.bank.crewAccount(this.prisma, h.id, accountId);
        else await this.bank.payingFrom(user, h.id, accountId);
        const { count } = await this.prisma.property.updateMany({ where: { id, sellAskedAt: null }, data: { sellAskedAt: new Date(), sellAccountId: accountId, sellNote: input.note ?? '', sellById: user.id } });
        if (!count) throw new BadRequestException(`${p.name} is up for sale already.`);
        const full = fullPrice({ price: p.price, installed: installedValue(await this.templates.installCosts(), roomsOf(p)) });
        void this.notify
            .toAdmins('approvals', linked(voice.saleWaiting(h.name, p.name, full === null ? null : eb(full)), 'Open sales', `${config.PUBLIC_URL}/admin/properties`))
            .catch((err) => this.logger.error(`Couldn't tell the admins about a sale: ${err}`));
        return this.view(user, h);
    }

    async unsell(user: Me, id: string): Promise<PropertiesView> {
        const { h } = await this.mine(user, id, true);
        await this.prisma.property.update({ where: { id }, data: { sellAskedAt: null, sellAccountId: null, sellNote: '', sellById: null } });
        return this.view(user, h);
    }

    /** Every order to sell, oldest first. Admins. */
    async sales(user: Me): Promise<PropertySaleView[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        const rows = await this.prisma.property.findMany({ where: { sellAskedAt: { not: null } }, include: { runner: true, crew: true }, orderBy: { sellAskedAt: 'asc' } });
        const ids = rows.flatMap((p) => (p.sellAccountId ? [p.sellAccountId] : []));
        const [costs, accounts, crewAccounts] = await Promise.all([this.templates.installCosts(), this.prisma.bankAccount.findMany({ where: { id: { in: ids } } }), this.prisma.crewAccount.findMany({ where: { id: { in: ids } } })]);
        return Promise.all(
            rows.map(async (p) => ({
                id: p.id,
                name: p.name,
                whose: p.runner?.handle ?? p.crew!.name,
                path: p.runner ? `/runners/${p.runner.slug}` : `/crews/${p.crew!.slug}`,
                price: p.price,
                installed: installedValue(costs, roomsOf(p)),
                note: p.sellNote,
                account: [...accounts, ...crewAccounts].find((a) => a.id === p.sellAccountId)?.name ?? null,
                home: p.home,
                residents: p.home ? (await this.residents(holderOf(p))).length : 0,
                at: p.sellAskedAt!.getTime(),
            })),
        );
    }

    /** An admin finishes a sale: the money goes in and the place goes, or (no amount) it's turned down. */
    async finishSale(user: Me, id: string, amount: number | null, now = Date.now()): Promise<PropertySaleView[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        const { p, h } = await this.mine(user, id, true);
        if (!p.sellAskedAt) throw new BadRequestException("That isn't up for sale now.");
        if (amount === null) {
            await this.unsell(user, id);
            await this.tellHolder(user, h, p.sellById, { icon: '🏢', title: `${p.name} isn't sold`, lines: [`The admins turned the sale down: ${h.name} still has it.`], fields: [], tone: 'red', link: null });
            return this.sales(user);
        }
        let into: string | null = null;
        const out = await this.giveUp(user, h, p, now, async (tx) => {
            if (!amount) return;
            const note = `Sold: ${p.name}`;
            if (h.kind === 'crews') {
                const open = p.sellAccountId && (await tx.crewAccount.count({ where: { id: p.sellAccountId, crewId: h.id, closedAt: null } }));
                const account = await this.bank.crewAccount(tx, h.id, open ? p.sellAccountId : null);
                await this.bank.creditCrew(tx, account, amount, { note, byUserId: user.id, byName: user.name });
                into = account.name;
                return;
            }
            const entry = { kind: 'income' as const, note, runnerId: h.id, byName: user.name, byUserId: user.id };
            const holder = p.sellAccountId ? await tx.bankHolder.findFirst({ where: { accountId: p.sellAccountId, runnerId: h.id, account: { closedAt: null } }, include: { account: true } }) : null;
            if (holder) await tx.bankEntry.create({ data: { accountId: holder.accountId, amount, ...entry } });
            into = holder?.account.name ?? (await this.bank.depositPrimary(tx, h.id, amount, entry))?.name ?? null;
        });
        if (h.kind === 'crews') await this.bank.tellCrews([h.id]);
        else await this.bank.tellHolders([], [h.runner!.ownerId]);
        await this.after(user, h, null, out, `${h.name} sold the place`);
        await this.tellHolder(user, h, p.sellById, { icon: '🏢', title: `Sold ${p.name}`, lines: [into ? `The money is in ${into}.` : 'It is theirs to spend off the board.'], fields: [{ name: 'Sold for', value: eb(amount) }], tone: 'green', link: null });
        if (h.kind === 'crews') this.hq.post(user, h.id, { icon: '🏢', title: `Sold ${p.name}`, fields: [{ name: 'Sold for', value: eb(amount) }], tab: 'property' });
        return this.sales(user);
    }

    // What's in it

    /**
     * Names its rooms, says what they're for and sets them aside for people. An open building's can be
     * built and taken out; anywhere else, only admins add rooms or change its bedrooms.
     */
    async setRooms(user: Me, id: string, input: PropertyRoomsInput, now = Date.now()): Promise<PropertiesView> {
        const { p, h } = await this.mine(user, id);
        const body = propertyRoomsInput.parse(input);
        const before = roomsOf(p);
        const changed = () => new BadRequestException('Someone else changed the rooms. Reload and try again.');
        // One built or taken out since the form was opened isn't in it, and would go the other way
        if (body.had && (body.had.length !== before.length || before.some((b) => !body.had!.includes(b.id)))) throw changed();
        const build = p.open || user.isAdmin;
        const people = new Set(h.kind === 'crews' ? (await this.crews.get(h.id)).members.map((m) => m.id) : [h.id, ...(p.home ? await tenantsOf(this.prisma, h.id) : [])]);
        const rooms: PropertyRoom[] = body.rooms.map((r) => {
            const was = before.find((b) => b.id === r.id);
            if (r.id && !was) throw changed();
            if (!was && !build) throw new BadRequestException(`${p.name} isn't an open building: its rooms are the ones it has.`);
            if (p.open && p.crewId && !user.isAdmin && r.beds > (was?.beds ?? 0)) throw new BadRequestException(`Install ${r.name} instead: a bedroom here is paid for, and has a class.`);
            if (was && !build && was.beds !== r.beds) throw new BadRequestException(`${was.name} can't be made ${r.beds ? 'a bedroom' : 'anything but a bedroom'}: only an open building's bedrooms are built.`);
            const most = Math.max(KEEPER_PURPOSES, was?.purposes.length ?? 0);
            if (!user.isAdmin && r.purposes.length > most) throw new BadRequestException(`A room can be for ${most} things at once.`);
            return { id: was?.id ?? randomUUID(), name: r.name, purposes: r.purposes, beds: r.beds, note: r.note, for: r.beds ? [] : r.for.filter((x) => people.has(x)), ...(r.beds && was?.class && { class: was.class }) };
        });
        if (new Set(rooms.map((r) => r.id)).size !== rooms.length) throw new BadRequestException('Each room goes in once.');
        const gone = before.filter((b) => !rooms.some((r) => r.id === b.id));
        if (gone.length && !build) throw new BadRequestException(`${p.name} isn't an open building: its rooms stay.`);
        const names = rooms.flatMap((r) => (r.beds ? [r.name.toLowerCase()] : []));
        if (new Set(names).size !== names.length) throw new BadRequestException('Give each bedroom its own name.');
        if (h.kind === 'runners' && !names.length) throw new BadRequestException('It needs a bedroom.');
        if (h.kind === 'runners' && bedroomCount(rooms) > CUSTOM_LIMITS.bedrooms) throw new BadRequestException(`${CUSTOM_LIMITS.bedrooms} bedrooms at most.`);
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, h);
            const now_ = await tx.property.findUnique({ where: { id } });
            if (!now_ || JSON.stringify(roomsOf(now_)) !== JSON.stringify(before)) throw changed();
            if (p.home) {
                const let_ = h.kind === 'crews' ? await tx.crewRentShare.findMany({ where: { room: { not: null }, account: { crewId: h.id, closedAt: null } } }) : (await tx.runnerRoom.findMany({ where: { hostId: h.id } })).map((r) => ({ ...r, room: r.name }));
                const extra = h.kind === 'crews' ? ((await tx.crewImprovement.findUnique({ where: { crewId_key: { crewId: h.id, key: 'rent-reduction' } } }))?.upgrades ?? 0) : -1;
                if (bedroomCount(rooms) + extra < let_.length) throw new BadRequestException(`${let_.length} of its bedrooms are let or shared out. Take them back first.`);
                // Someone's room goes by its bedroom's name
                for (const r of rooms) {
                    const was = before.find((b) => b.id === r.id);
                    if (!r.beds || !was || was.name === r.name) continue;
                    const theirs = let_.filter((s) => s.room!.toLowerCase() === was.name.toLowerCase()).map((s) => s.id);
                    if (h.kind === 'crews') await tx.crewRentShare.updateMany({ where: { id: { in: theirs } }, data: { room: r.name } });
                    else await tx.runnerRoom.updateMany({ where: { id: { in: theirs } }, data: { name: r.name } });
                }
            }
            for (const i of h.kind === 'crews' ? await tx.crewImprovement.findMany({ where: { crewId: h.id, roomId: { in: before.map((b) => b.id) } } }) : []) {
                const room = rooms.find((r) => r.id === i.roomId);
                // Nowhere for it now: it waits for a room, and works meanwhile
                if (!room || !suitsImprovement(room, i.key)) await tx.crewImprovement.update({ where: { crewId_key: { crewId: h.id, key: i.key } }, data: { roomId: null } });
            }
            if (gone.length) await tx.furnishing.updateMany({ where: { propertyId: id, roomId: { in: gone.map((r) => r.id) } }, data: { propertyId: null, roomId: null } });
            await tx.property.update({ where: { id }, data: { name: body.name, rooms: json(rooms) } });
            await this.write(tx, h, now);
        });
        await afterMove(this.prisma, await this.everyone(h));
        return this.view(user, h, now);
    }

    /** Installs a bedroom in a crew's open building, at the class they pick, paid from one of its accounts. */
    async installBedroom(user: Me, id: string, input: InstallBedroomInput, now = Date.now()): Promise<PropertiesView> {
        const body = installBedroomInput.parse(input);
        const { h } = await this.installing(user, id);
        let name = '';
        let cost = 0;
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, h);
            const p = await tx.property.findUniqueOrThrow({ where: { id } });
            const rooms = roomsOf(p);
            name = p.name;
            if (rooms.length >= MAX_PROPERTY_ROOMS) throw new BadRequestException(`${MAX_PROPERTY_ROOMS} rooms at most.`);
            if (rooms.some((r) => r.beds && r.name.toLowerCase() === body.name.toLowerCase())) throw new BadRequestException('Give each bedroom its own name.');
            cost = await this.payClass(tx, user, h, body, null, `Installed: ${body.name}, ${ROOM_CLASSES[body.class].label}`);
            await tx.property.update({ where: { id }, data: { rooms: json([...rooms, { id: randomUUID(), name: body.name, purposes: ['bedroom'], beds: 1, note: '', for: [], class: body.class } satisfies PropertyRoom]) } });
            await this.write(tx, h, now);
        });
        await afterMove(this.prisma, await this.everyone(h));
        this.hq.post(user, h.id, { icon: '🛏️', title: `Installed ${body.name}`, lines: [`A ${ROOM_CLASSES[body.class].label} bedroom in ${name}.`], fields: [{ name: 'Cost', value: eb(cost) }], tab: 'property' });
        return this.view(user, h, now);
    }

    /** Takes an installed bedroom up to a better class for the difference. An admin can put it at any, down too. This month's DT and Humanity follow for whoever lives in it. */
    async setBedroomClass(user: Me, id: string, roomId: string, input: BedroomClassInput, now = Date.now()): Promise<PropertiesView> {
        const body = bedroomClassInput.parse(input);
        const { h } = await this.installing(user, id);
        let was: PropertyRoom | undefined;
        let cost = 0;
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, h);
            const rooms = roomsOf(await tx.property.findUniqueOrThrow({ where: { id } }));
            was = rooms.find((r) => r.id === roomId && r.beds);
            if (!was) throw new BadRequestException('That bedroom is gone.');
            if (was.class === body.class || (!user.isAdmin && !betterClass(was.class, body.class))) throw new BadRequestException('Pick a better class than it is now.');
            cost = await this.payClass(tx, user, h, body, was, `Upgraded: ${was.name}, ${ROOM_CLASSES[body.class].label}`);
            await tx.property.update({ where: { id }, data: { rooms: json(rooms.map((r) => (r.id === roomId ? { ...r, class: body.class } : r))) } });
            await this.write(tx, h, now);
        });
        await afterMove(this.prisma, await this.everyone(h));
        const better = betterClass(was!.class, body.class);
        this.hq.post(user, h.id, {
            icon: '🛏️',
            title: `${was!.name} is ${ROOM_CLASSES[body.class].label} now`,
            fields: [...(was!.class ? [{ name: 'Was', value: ROOM_CLASSES[was!.class].label }] : []), ...(better ? [{ name: 'Cost', value: eb(cost) }] : [])],
            tab: 'property',
        });
        return this.view(user, h, now);
    }

    /** A place whose bedrooms are installed: a crew's open building */
    private async installing(user: Me, id: string) {
        const { p, h } = await this.mine(user, id);
        if (!p.open || h.kind !== 'crews') throw new BadRequestException(`${p.name} isn't a crew's open building: its bedrooms are the ones it has.`);
        return { p, h };
    }

    /** Pays for a bedroom's class at what they were shown it costs. What it came to. */
    private async payClass(tx: Tx, user: Me, h: Holding, body: { class: RoomClass; cost: number; accountId?: string | null }, was: Pick<PropertyRoom, 'class' | 'beds'> | null, note: string): Promise<number> {
        const cost = betterClass(was?.class, body.class) ? classCost(await this.templates.installCosts(), was?.class, body.class) * (was?.beds ?? 1) : 0;
        if (cost !== body.cost) throw new BadRequestException(`That costs ${eb(cost)} now. Look again before paying.`);
        await this.pay(tx, user, h, body.accountId ?? null, cost, note);
        return cost;
    }

    /** Sets a crew's parking aside for its members. */
    async setSpots(user: Me, id: string, { spots }: ParkingSpotsInput): Promise<PropertiesView> {
        const { p, h } = await this.mine(user, id);
        if (h.kind !== 'crews') throw new BadRequestException("A tenant's parking comes with their room: change it there.");
        const members = new Set((await this.crews.get(h.id)).members.map((m) => m.id));
        if (spots.some((s) => !members.has(s.runnerId))) throw new BadRequestException("Only the crew's runners can have a space.");
        const own = ownSpaces(parkingOf(p));
        for (const kind of new Set(spots.map((s) => s.kind))) {
            const wanted = spots.filter((s) => s.kind === kind).reduce((n, s) => n + s.count, 0);
            const has = own.find((s) => s.kind === kind)?.count ?? 0;
            if (wanted > has) throw new BadRequestException(`There ${has === 1 ? 'is' : 'are'} ${has} of that kind of space, and that sets aside ${wanted}.`);
        }
        await this.prisma.property.update({ where: { id }, data: { spots: json(spots) } });
        return this.view(user, h);
    }

    /** Puts an Improvement in a room it suits, or takes it out of one (null: it waits, and works meanwhile). */
    async placeImprovement(user: Me, id: string, key: string, roomId: string | null): Promise<PropertiesView> {
        const { p, h } = await this.mine(user, id);
        const rule = improvementRule(key);
        if (h.kind !== 'crews' || !p.home || !rule || !needsRoom(key)) throw new BadRequestException("That doesn't go in a room of the HQ.");
        if (roomId) {
            const room = roomsOf(p).find((r) => r.id === roomId);
            if (!room) throw new BadRequestException('That room is gone.');
            if (!suitsImprovement(room, key)) throw new BadRequestException(`The ${rule.name} can't go in ${room.name}. Say what the room is for first.`);
        }
        const { count } = await this.prisma.crewImprovement.updateMany({ where: { crewId: h.id, key }, data: { roomId } });
        if (!count) throw new NotFoundException("The HQ doesn't have that.");
        return this.view(user, h);
    }

    /** An admin changes a place's numbers. Where people live there, their month goes by them from now. */
    async adjust(user: Me, id: string, input: PropertyAdminInput, now = Date.now()): Promise<PropertiesView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const { h } = await this.mine(user, id);
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, h);
            await tx.property.update({ where: { id }, data: { ...input, parking: json(input.parking) } });
            await this.write(tx, h, now);
        });
        await afterMove(this.prisma, await this.everyone(h));
        return this.view(user, h, now);
    }

    // Moving

    /** Out of their old home and into this one, inside a transaction: who comes along, and what the rooms and columns say after. */
    private async settleIn(tx: Tx, user: Me, h: Holding, to: Property, { bring, keepOld }: { bring?: string[]; keepOld?: boolean }, out: Out, now: number) {
        const coming = new Set(bring ?? []);
        const beds = bedroomCount(roomsOf(to));
        const old = await tx.property.findFirst({ where: { ...whose(h), home: true } });
        const names = h.kind === 'crews' ? await this.bringResidents(tx, h.id, coming, beds, out) : await this.bringTenants(tx, h.runner!, coming, beds, to, out);
        if (old) await letGo(tx, old, keepOld);
        await tx.property.update({ where: { id: to.id }, data: { home: true, rooms: json(nameBedrooms(roomsOf(to), names)) } });
        const moved = old && !user.isAdmin ? cityMonth(now) : undefined;
        if (h.kind === 'crews') {
            await tx.crewImprovement.updateMany({ where: { crewId: h.id }, data: { roomId: null } });
            await writeCrew(tx, h.id, now);
            if (moved) await tx.crew.update({ where: { id: h.id }, data: { hqMovedFor: moved } });
            return;
        }
        // An HQ room they had is empty again
        if (h.runner!.crewRoomId) await tx.crewRentShare.updateMany({ where: { id: h.runner!.crewRoomId, runnerId: h.id, room: { not: null } }, data: { runnerId: null } });
        await writeRunner(tx, h.id);
        if (moved) await tx.runner.update({ where: { id: h.id }, data: { homeMovedFor: moved } });
    }

    /** A host's tenants and offers in the new place. Those not coming move out. The names of the rooms that go with them. */
    private async bringTenants(tx: Tx, host: Runner, coming: Set<string>, beds: number, to: Property, out: Out): Promise<string[]> {
        const rooms = await tx.runnerRoom.findMany({ where: { hostId: host.id }, include: { tenant: true }, orderBy: ROOM_ORDER });
        const stay = rooms.filter((r) => r.tenantId && coming.has(r.tenantId));
        const space = Math.min(CUSTOM_LIMITS.bedrooms, beds) - 1;
        if (stay.length > space) throw new BadRequestException(`${to.name} has room for ${Math.max(0, space)} besides ${host.handle}. Pick who comes along.`);
        const problem = to.owned ? null : rentSharesProblem(to.rent ?? 0, stay.map((r) => ({ id: r.id, mode: r.mode as RentShareMode, value: r.value })));
        if (problem) throw new BadRequestException(`${problem} Change the shares first.`);
        const offers = rooms.filter((r) => !r.tenantId).slice(0, space - stay.length);
        const gone = rooms.filter((r) => !stay.includes(r) && !offers.includes(r));
        await tx.runnerRoom.deleteMany({ where: { id: { in: gone.map((r) => r.id) } } });
        const tenants = gone.flatMap((r) => (r.tenantId ? [r.tenantId] : []));
        if (tenants.length) await tx.runner.updateMany({ where: { id: { in: tenants }, living: SHARED_LIVING }, data: { living: null } });
        if (to.owned) await tx.runnerRoom.updateMany({ where: { hostId: host.id }, data: { mode: 'rest', value: null, askMode: null, askValue: null } });
        // Parking that came with a room is only what the new place has
        const spaces = spaceCount(ownSpaces(parkingOf(to)));
        let left = spaces;
        for (const r of [...stay, ...offers]) {
            const parking = r.parkingShared ? r.parking : Math.min(r.parking, left);
            if (!r.parkingShared) left -= parking;
            if (parking !== r.parking) await tx.runnerRoom.update({ where: { id: r.id }, data: { parking } });
        }
        out.rooms.push(...gone.filter((r) => r.tenant));
        return [...stay, ...offers].map((r) => r.name);
    }

    /** The same for a crew's HQ rooms: residents who come, then rooms offered and empty while there's space for them. */
    private async bringResidents(tx: Tx, crewId: string, coming: Set<string>, beds: number, out: Out): Promise<string[]> {
        const shares = await tx.crewRentShare.findMany({ where: { room: { not: null }, account: { crewId, closedAt: null } }, include: { residents: true }, orderBy: { position: 'asc' } });
        const stay = shares.filter((s) => s.residents.some((r) => coming.has(r.id)));
        if (stay.length > beds) throw new BadRequestException(`The new place sleeps ${beds}. Pick who comes along.`);
        const rest = shares.filter((s) => !s.residents.length).sort((a, b) => Number(!!b.offeredToId || !!b.runnerId) - Number(!!a.offeredToId || !!a.runnerId));
        const kept = [...stay, ...rest.slice(0, beds - stay.length)];
        const gone = shares.filter((s) => !kept.includes(s));
        const leaving = gone.flatMap((s) => s.residents);
        await tx.runner.updateMany({ where: { id: { in: leaving.map((r) => r.id) } }, data: { living: null, crewRoomId: null } });
        // Whoever paid for a room there still pays their part of the rent, without the room
        for (const s of gone) {
            if (s.runnerId) await tx.crewRentShare.update({ where: { id: s.id }, data: { room: null, offeredToId: null } });
            else await tx.crewRentShare.delete({ where: { id: s.id } });
        }
        out.residents.push(...leaving);
        return kept.map((s) => s.room!);
    }

    /** A place goes: left, or sold. Everyone living there moves out. */
    private async giveUp(user: Me, h: Holding, p: Property, now: number, also?: (tx: Tx) => Promise<void>): Promise<Out> {
        const out = nobody();
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, h);
            const there = await tx.property.findUnique({ where: { id: p.id } });
            if (!there || (also && !there.sellAskedAt)) throw new BadRequestException(`${p.name} is gone already.`);
            await also?.(tx);
            if (there.home) {
                if (h.kind === 'crews') await this.bringResidents(tx, h.id, new Set(), 0, out);
                else await this.bringTenants(tx, h.runner!, new Set(), 1, there, out);
            }
            await letGo(tx, { id: p.id, owned: false });
            if (there.home && h.kind === 'crews') await tx.crewImprovement.updateMany({ where: { crewId: h.id }, data: { roomId: null } });
            if (there.home && h.kind === 'runners') await tx.runner.update({ where: { id: h.id }, data: { living: null, customLiving: Prisma.DbNull, parkingSpaces: Prisma.DbNull, ...(!user.isAdmin && { homeMovedFor: cityMonth(now) }) } });
            await this.write(tx, h, now);
            if (there.home && h.kind === 'crews' && !user.isAdmin) await tx.crew.update({ where: { id: h.id }, data: { hqMovedFor: cityMonth(now) } });
        });
        return out;
    }

    /** Once it's saved: tenants asked to stay or told they're out, a first month started, and everyone's month put right. */
    private async after(user: Me, h: Holding, before: Runner | null, out: Out, why: string | null) {
        if (h.kind === 'runners') {
            let runner = await this.prisma.runner.findUniqueOrThrow({ where: { id: h.id } });
            const home = await this.home(h);
            if (before && home) await this.sharing.moved(user, before, runner, before.living !== runner.living || why !== null);
            if (home && !runner.downtimeGrantedFor) {
                runner = await this.prisma.runner.update({ where: { id: h.id }, data: { downtimeGrantedFor: await this.downtime.startMonth(runner.ownerId!) } });
                await this.downtime.startFirstMonth(runner);
            }
            if (why) this.sharing.tellOut(user, runner, out.rooms, why);
        } else {
            await this.bank.tellCrews([h.id]);
            for (const r of out.residents) this.sharing.tell(user, r, { icon: '📦', title: `Moved out of ${h.name}'s HQ`, lines: [`${h.name}'s HQ moved or went, and there's no room in it for ${r.handle} now. Find them somewhere to live on their Home page.`], fields: [], tone: 'red', link: { label: 'Open home', path: `/runners/${r.slug}/bedroom#property` } });
        }
        await afterMove(this.prisma, [...(await this.everyone(h)), ...out.rooms.map((r) => r.tenant?.id), ...out.residents.map((r) => r.id)]);
        if (h.kind === 'runners') await this.bank.tellHome(h.id, [h.id, ...out.rooms.map((r) => r.tenant?.id ?? null)]);
    }

    // Helpers

    private write = (tx: Tx, h: Holder, now: number) => (h.kind === 'crews' ? writeCrew(tx, h.id, now) : writeRunner(tx, h.id));
    private adopt = (h: Holder) => this.prisma.$transaction((tx) => (h.kind === 'crews' ? adoptCrew(tx, h.id) : adoptRunner(tx, h.id)));
    private home = (h: Holder) => this.prisma.property.findFirst({ where: { ...whose(h), home: true } });

    /** The runner, or the HQ's residents, and tenants: whoever's month goes by the place */
    private async everyone(h: Holder): Promise<string[]> {
        return h.kind === 'crews' ? hqResidents(this.prisma, h.id) : [h.id, ...(await tenantsOf(this.prisma, h.id))];
    }

    private async residents(h: Holder): Promise<RunnerCard[]> {
        const ids = (await this.everyone(h)).filter((id) => id !== h.id);
        return (await this.prisma.runner.findMany({ where: { id: { in: ids } }, orderBy: { handle: 'asc' } })).map(toCard);
    }

    private checkMonth(user: Me, h: Holding, now: number) {
        if (user.isAdmin || h.movedFor !== cityMonth(now)) return;
        throw new BadRequestException(`${h.name} has moved this month already. They can again from the 1st, or an admin can move them.`);
    }

    /** A crew's rent this month is what it was on the 1st: paid before anything changes it. */
    private async checkRent(user: Me, h: Holding, now: number) {
        if (h.kind === 'crews' && !user.isAdmin && (await owesRent(this.prisma, h.id, this.hq.rentDiscount(h.id), now))) throw new BadRequestException(`Pay this month's rent first: ${h.name} still owes it.`);
    }

    private async pay(tx: Tx, user: Me, h: Holding, accountId: string | null, price: number, note: string) {
        if (!price) return;
        if (h.kind === 'crews') {
            if (accountId) await this.hq.spend(tx, h.id, accountId, price, { note, byUserId: user.id, byName: user.name });
            else if (!user.isAdmin) throw new BadRequestException('Pick which of the crew’s accounts pays for it.');
            return;
        }
        // An admin can say it's paid already
        if (!accountId && user.isAdmin) return;
        const account = await this.bank.payingFrom(user, h.id, accountId, tx);
        if (account) await this.bank.debit(tx, account.id, price, { kind: 'spend', note, runnerId: h.id, byName: atHandle(h.runner!), byUserId: user.id });
    }

    private async parts(hostId: string, rent: number) {
        return roomParts(rent, await this.prisma.runnerRoom.findMany({ where: { hostId, tenantId: { not: null } }, orderBy: ROOM_ORDER }));
    }

    private async tellHolder(user: Me, h: Holding, askedBy: string | null, notice: ChatNoticeView) {
        const to = h.runner?.ownerId ?? askedBy;
        if (!to || to === user.id) return;
        this.chats?.system(to, '', [], notice).catch((err) => this.logger.warn(`Couldn't tell ${to} about a sale: ${err}`));
    }

    private async lock(tx: Tx, h: Holder) {
        if (h.kind === 'crews') await tx.$queryRaw`SELECT id FROM crews WHERE id = ${h.id}::uuid FOR UPDATE`;
        else await tx.$queryRaw`SELECT id FROM runners WHERE id = ${h.id}::uuid FOR UPDATE`;
    }

    /** Whose it is, for anyone who can see it: a runner's player, a crew's members, admins */
    private async holding(user: Me, holder: Holder): Promise<Holding> {
        if (holder.kind === 'crews') {
            const crew = await this.crews.get(holder.id);
            if (!canSeeInventory(user, crew)) throw new ForbiddenException('Only the crew can see inside its HQ.');
            const { hqMovedFor } = await this.prisma.crew.findUniqueOrThrow({ where: { id: holder.id }, select: { hqMovedFor: true } });
            return { ...holder, name: crew.name, path: `/crews/${crew.slug}`, runner: null, movedFor: hqMovedFor, canManage: canManageCrew(user, crew) };
        }
        const runner = await this.prisma.runner.findUnique({ where: { id: holder.id } });
        if (!runner?.ownerId) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        return { ...holder, name: runner.handle, path: `/runners/${runner.slug}`, runner, movedFor: runner.homeMovedFor, canManage: runner.status === 'active' };
    }

    private async managed(user: Me, holder: Holder): Promise<Holding> {
        const h = await this.holding(user, holder);
        if (h.canManage) return h;
        throw h.runner ? new BadRequestException(`${h.name} is ${h.runner.status}.`) : new ForbiddenException(`Only ${h.name}'s founders run its property.`);
    }

    /** `selling`: an admin settles a sale whoever has it, even a runner who's retired or dead since they asked. */
    private async mine(user: Me, id: string, selling = false): Promise<{ p: Property; h: Holding }> {
        const p = await this.prisma.property.findUnique({ where: { id } });
        if (!p) throw new NotFoundException('That property is gone.');
        const h = selling && user.isAdmin ? await this.holding(user, holderOf(p)) : await this.managed(user, holderOf(p));
        await this.adopt(h);
        const now = await this.prisma.property.findUnique({ where: { id } });
        if (!now) throw new NotFoundException('That property is gone.');
        return { p: now, h };
    }

    /** Properties as someone sees them, with who and what is in each room */
    private async show(user: Me, rows: Property[]): Promise<PropertyView[]> {
        const out: PropertyView[] = [];
        const costs = await this.templates.installCosts();
        for (const p of rows) {
            const [sleepers, improvements, furnishings] = await Promise.all([
                this.sleepers(p),
                p.crewId && p.home ? this.prisma.crewImprovement.findMany({ where: { crewId: p.crewId, roomId: { not: null } } }) : [],
                this.prisma.furnishing.findMany({ where: { propertyId: p.id }, include: { runner: true }, orderBy: { createdAt: 'asc' } }),
            ]);
            const rooms = roomsOf(p);
            const spots = spotsOf(p);
            const ids = [...new Set([...rooms.flatMap((r) => r.for), ...spots.map((s) => s.runnerId), ...(p.handoverToId ? [p.handoverToId] : [])])];
            // Whoever's left the crew or the place isn't in them any more
            const cards = new Map((await this.prisma.runner.findMany({ where: { id: { in: ids }, status: 'active', ...(p.crewId && { memberships: { some: { crewId: p.crewId } } }) } })).map((r) => [r.id, toCard(r)]));
            const inRoom = new Map<string, RunnerCard[]>();
            const spare = new Map(rooms.map((r) => [r.id, r.beds]));
            for (const s of sleepers) {
                const room = rooms.find((r) => r.name.toLowerCase() === s.room?.toLowerCase() && spare.get(r.id)! > 0) ?? rooms.find((r) => spare.get(r.id)! > 0 && !sleepers.some((x) => x.room?.toLowerCase() === r.name.toLowerCase()));
                if (!room) continue;
                spare.set(room.id, spare.get(room.id)! - 1);
                inRoom.set(room.id, [...(inRoom.get(room.id) ?? []), s.runner]);
            }
            out.push({
                id: p.id,
                name: p.name,
                description: p.description,
                source: p.source,
                open: p.open,
                installs: p.open && !!p.crewId,
                installed: installedValue(costs, rooms),
                rent: p.rent,
                price: p.price,
                dtMonth: p.dtMonth,
                dtGig: p.dtGig,
                humanity: p.humanity,
                owned: p.owned,
                home: p.home,
                rooms: rooms.map((r) => ({
                    ...r,
                    for: r.for.flatMap((id) => cards.get(id) ?? []),
                    sleeps: inRoom.get(r.id) ?? [],
                    improvements: improvements.filter((i) => i.roomId === r.id).map((i) => improvementRule(i.key)?.name ?? i.key),
                    furnishings: furnishings.filter((f) => f.roomId === r.id).map((f) => ({ id: f.id, name: f.name, by: toCard(f.runner), mine: f.runner.ownerId === user.id })),
                })),
                parking: parkingOf(p),
                spots: spots.flatMap((s) => (cards.has(s.runnerId) ? [{ runner: cards.get(s.runnerId)!, kind: s.kind, count: s.count }] : [])),
                selling: p.sellAskedAt?.getTime() ?? null,
                handoverTo: p.handoverToId ? (cards.get(p.handoverToId) ?? null) : null,
            });
        }
        return out;
    }

    /** Who sleeps there and in which bedroom: tenants and residents by their room's name, and its main renter in one that's left */
    private async sleepers(p: Property): Promise<{ runner: RunnerCard; room: string | null }[]> {
        if (!p.home) return [];
        if (p.crewId) {
            const there = await this.prisma.runner.findMany({ where: { ...livesInHq(p.crewId), living: ROOM_LIVING }, include: { crewRoom: { select: { room: true } } } });
            return there.map((r) => ({ runner: toCard(r), room: r.crewRoom?.room ?? null }));
        }
        const [host, rooms] = await Promise.all([this.prisma.runner.findUniqueOrThrow({ where: { id: p.runnerId! } }), this.prisma.runnerRoom.findMany({ where: { hostId: p.runnerId!, tenantId: { not: null } }, include: { tenant: true }, orderBy: ROOM_ORDER })]);
        return [...rooms.map((r) => ({ runner: toCard(r.tenant!), room: r.name })), { runner: toCard(host), room: null }];
    }
}
