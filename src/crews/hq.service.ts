import { atHandle } from '../shared/slug';
import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import type { Prisma } from '@prisma/client';
import { Client } from 'discord.js';
import { BankService, type RentShareState } from '../bank/bank.service';
import { ChatsService } from '../chats/chats.service';
import { config } from '../config';
import { rentDueMessage, rentFromFundMessage, unpaidRentMessage, type UnpaidRent } from '../discord/crew-messages';
import { NotifyService } from '../discord/notify.service';
import { toCard } from '../gigs/gigs.service';
import { emptyVehicle, stockVehicle } from '../inventory/containers';
import { LibraryService } from '../library/library.service';
import type { Tx } from '../prisma/prisma.service';
import { stringList } from '../prisma/json';
import { PrismaService } from '../prisma/prisma.service';
import { DowntimeService } from '../runners/downtime.service';
import { CUSTOM_LIVING, LIVING, nextPeriod, periodAt, periodName, rentStarted, ROOM_LIVING } from '../shared/downtime';
import {
    baseBeds,
    hqSpaces,
    bedsEntered,
    canUseImprovement,
    canUseUpgrade,
    rolesFor,
    crewRoles,
    baseRent,
    HOME_PLACES,
    HQ_COST,
    IMPROVEMENT_KEYS,
    IMPROVEMENTS,
    type ImprovementKey,
    improvementRule,
    installCost,
    isFor,
    maxUpgrades,
    moraleBenefits,
    moraleLuck,
    parkingEntered,
    placeOf,
    PRACTICE_SKILLS,
    reducedRent,
    roomGives,
    upgradeCost,
    WEEK_DT,
    whoFor,
} from '../shared/hq';
import { spaceCount } from '../shared/parking';
import { canKeepInventory, canManageCrew, canSeeInventory, isFounderRank } from '../shared/permissions';
import { type BuyInput, type ChatMoneyView, type ChatNoticeView, type CrewAccountPatch, type CrewAccountView, type CrewAdjustInput, type CrewHqView, type CrewIncomeInput, type CrewMoveInput, type CrewView, type FundInput, type FundWithdrawInput, type HqDetailsInput, type ImprovementInput, MAX_CREW_ACCOUNTS, type Me, type CrewRentShareView, type RentInput, type RentSharesInput, rentSharesInput, type NoticeTone, type RunnerHqPerks } from '../shared/schemas';
import { DiscountsService } from '../settings/discounts.service';
import { NIGHT_CITY_TZ } from '../shared/time';
import { vehicleStats } from '../shared/vehicle-models';
import { GARAGE_TYPE } from '../shared/vehicles';
import { toVehicle, VEHICLE_INCLUDE, VEHICLE_ORDER } from '../garage/vehicles';
import { adoptCrew, adoptRunner, afterMove, cityMonth, hqResidents, json, nameBedrooms, roomsOf, writeCrew } from '../properties/homes';
import { bedroomCount, needsRoom, roomForImprovement, suitsImprovement } from '../shared/properties';
import { CrewsService, hqRent } from './crews.service';
import { HQ_ROOMS, hqHasRooms, hqRoomGives } from './hq-perks';
import { rentCharged, rentSharesProblem, shareDues, type ShareCharged } from './rent-shares';
import { eb } from '../shared/money';

/** The Garage's groundcar, with its book stats */
const GARAGE_CAR = vehicleStats(GARAGE_TYPE)!;

const HQ_INCLUDE = {
    improvements: { orderBy: { createdAt: 'asc' } },
    homes: { include: { runners: true }, orderBy: { createdAt: 'asc' } },
    vehicles: { include: VEHICLE_INCLUDE, orderBy: [...VEHICLE_ORDER] },
    rentPayments: { orderBy: { period: 'desc' }, take: 12 },
    fundEntries: { include: { account: { select: { name: true } } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 20 },
    prisoners: { orderBy: { since: 'asc' } },
    practices: { include: { runner: true }, orderBy: { createdAt: 'desc' } },
    projects: { include: { runner: true }, orderBy: { createdAt: 'asc' } },
} as const satisfies Prisma.CrewInclude;
type HqRow = Prisma.CrewGetPayload<{ include: typeof HQ_INCLUDE }> & { accounts: CrewAccountView[] };

/** The Night City month, which crew rent runs on. */
export const rentMonth = (now = Date.now()) => periodAt(now, NIGHT_CITY_TZ);

const fundEntry = (e: { id: string; amount: number; note: string | null; byName: string | null; account: { name: string }; createdAt: Date }) => ({ id: e.id, amount: e.amount, note: e.note, by: e.byName, account: e.account.name, at: e.createdAt.getTime() });
const shareView = (owed: number) => (s: RentShareState['rows'][number]): CrewRentShareView => ({
    id: s.id,
    room: s.room,
    runner: s.runner && toCard(s.runner),
    resident: s.resident,
    offeredTo: s.offeredTo && toCard(s.offeredTo),
    mode: s.mode,
    value: s.value,
    due: s.due,
    balance: s.balance,
    owed,
});

const rolesOf = (r: { role: string; extraRoles: Prisma.JsonValue }) => [r.role, ...stringList(r.extraRoles)];
/** Where the crew's income split put money, for a money card: "Rent 300eb, Main 700eb", or "into Main" */
const partsLine = (parts: { account: { name: string }; amount: number }[]) =>
    parts.length > 1 ? parts.map((p) => `${p.account.name} ${p.amount.toLocaleString('en-GB')}eb`).join(', ') : parts.length ? `into ${parts[0].account.name}` : '';

/** A notice about the crew's HQ, opening one of the crew page's tabs ("bank", "improvements"). */
export interface HqNotice {
    icon: string;
    title: string;
    lines?: string[];
    fields?: { name: string; value: string }[];
    tone?: NoticeTone;
    tab?: string;
    label?: string;
}
const hqNotice = (slug: string, n: HqNotice): ChatNoticeView => ({
    icon: n.icon,
    title: n.title,
    lines: n.lines ?? [],
    fields: n.fields ?? [],
    tone: n.tone ?? 'yellow',
    link: n.tab ? { label: n.label ?? 'Open', path: `/crews/${slug}/${n.tab}` } : null,
});
const TAB_LABEL: Record<string, string> = { bank: 'Open crew banking', improvements: 'Open improvements', property: 'Open property', living: 'Open living', overview: 'Open the HQ', projects: 'Open projects' };

/**
 * Crew headquarters (No Place Like Home, shared/hq.ts). The crew's players see it, and admins.
 * Founders (and admins) set it up, buy Improvements and Upgrades with HQ IP, install crew
 * accommodation and mark rent paid. The inventory's keepers look after prisoners. Vehicles are GarageService's.
 * Members use the Training Area, Studio and Garage with their own runners' downtime.
 * What founders do is posted in the crew's chat as their character.
 */
@Injectable()
export class HqService {
    private readonly logger = new Logger(HqService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly crews: CrewsService,
        private readonly downtime: DowntimeService,
        private readonly library: LibraryService,
        private readonly notify: NotifyService,
        private readonly bank: BankService,
        @Optional() private readonly chats?: ChatsService,
        @Optional() @Inject(Client) private readonly client?: Client,
        @Optional() private readonly discounts?: DiscountsService,
    ) {}

    async view(user: Me, crewId: string, now = Date.now()): Promise<CrewHqView> {
        const crew = await this.crews.get(crewId);
        if (!canSeeInventory(user, crew)) throw new ForbiddenException("Only the crew can see inside its HQ.");
        return this.show(user, crewId, now);
    }

    /** Name, place, description and picture. Founders and admins. */
    async details(user: Me, crewId: string, input: HqDetailsInput, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        const before = await this.row(crewId);
        if (input.imageId && input.imageId !== before.hqImageId && !(await this.library.exists(input.imageId))) throw new BadRequestException('That picture is gone. Upload it again.');
        const custom = input.living === CUSTOM_LIVING;
        // The crew's property is where its place is kept: picking another here moves the HQ, once a month like any move
        const home = await this.prisma.$transaction((tx) => adoptCrew(tx, crewId));
        const moving = !!input.living && input.living !== before.hqLiving;
        if (moving && home && !user.isAdmin && before.hqMovedFor === cityMonth(now)) throw new BadRequestException(`${before.name} has moved its HQ this month already. It can again from the 1st, or an admin can move it.`);
        const data = {
            hqName: input.name,
            hqLocation: input.location,
            hqDescription: input.description,
            hqLiving: input.living,
            hqRent: custom ? (input.customRent ?? 0) : null,
            // An open building's bedrooms are installed on the Property tab
            hqBeds: !bedsEntered(input.living) ? null : custom || user.isAdmin ? input.customBeds : moving ? 0 : before.hqBeds,
            hqParking: parkingEntered(input.living) ? input.customParking : null,
            hqImageId: input.imageId,
        };
        // Rent starts being asked for next month, not the moment it's set: from the month after
        // the HQ first has rent, and again from scratch if it's ever cleared and set again
        const discount = this.rentDiscount(crewId);
        const rentNow = hqRent({ ...data, hqOwned: before.hqOwned && input.living === before.hqLiving, hqOtherRent: before.hqOtherRent }, before.improvements, discount).due > 0;
        const rentBefore = hqRent(before, before.improvements, discount).due > 0;
        const rentFrom = !rentNow ? null : rentBefore ? before.rentFrom : nextPeriod(rentMonth(now));
        await this.prisma.crew.update({ where: { id: crewId }, data: { ...data, rentFrom, ...(rentNow && !before.rentRemindedFor && { rentRemindedFor: rentMonth(now) }), ...(moving && home && !user.isAdmin && { hqMovedFor: cityMonth(now) }) } });
        await this.prisma.$transaction(async (tx) => {
            const place = await adoptCrew(tx, crewId);
            if (place?.id !== home?.id) await writeCrew(tx, crewId, now);
        });
        await afterMove(this.prisma, await hqResidents(this.prisma, crewId));
        await this.library.refreshUsage([input.imageId, before.hqImageId]);
        return this.show(user, crewId, now);
    }

    /**
     * Buys an Improvement (level 0) or its next Upgrade with the crew's HQ IP. `level` is what
     * the founder saw, so a double click can't buy twice. The Garage comes with its groundcar.
     */
    async buy(user: Me, crewId: string, key: string, { level, note, roomId }: BuyInput, now = Date.now()): Promise<CrewHqView> {
        const crew = await this.found(user, crewId);
        const rule = improvementRule(key);
        if (!rule) throw new NotFoundException('No such Improvement.');
        let left = 0;
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, crewId);
            const row = await tx.crew.findUniqueOrThrow({ where: { id: crewId }, include: { improvements: true } });
            const place = { living: row.hqLiving, customRent: row.hqRent, customBeds: row.hqBeds };
            const lostStation = row.improvements.find((i) => i.key === 'workstation' && i.lost);
            if (lostStation) throw new BadRequestException('The upgraded Workstation is lost. Restore it before buying anything else.');
            const have = row.improvements.find((i) => i.key === key);
            const next = have ? have.upgrades + 1 : 0;
            if (level !== next) throw new ConflictException(have ? `${rule.name} is already at that. Refresh to see it.` : `${rule.name} isn't bought yet.`);
            if (have && have.upgrades >= maxUpgrades(key, place)) {
                throw new BadRequestException(key === 'rent-reduction' ? (baseBeds(place) ? `The HQ's beds are already doubled.` : 'Set how many beds the HQ has first.') : `${rule.name} can't be Upgraded any further.`);
            }
            if (key === 'rent-reduction' && !have && baseRent(place) <= 0) throw new BadRequestException("Rent Reduction needs an HQ with rent. Set the HQ's place first.");
            const { _sum } = await tx.crewHqEntry.aggregate({ where: { crewId }, _sum: { amount: true } });
            const balance = _sum.amount ?? 0;
            if (balance < HQ_COST) throw new BadRequestException(`${crew.name} has ${balance} HQ IP. ${rule.name} costs ${HQ_COST}.`);
            left = balance - HQ_COST;

            // Nothing nobody in the crew can use
            const roles = rolesFor(key, crewRoles(crew.members), row.improvements);
            if (!have && !canUseImprovement(rule, roles)) throw new BadRequestException(`Nobody in ${crew.name} can use the ${rule.name}: it's for ${whoFor(rule, false)}.`);
            if (have && !canUseUpgrade(rule, roles)) throw new BadRequestException(`Nobody in ${crew.name} can use the ${rule.name} Upgrade: it's for ${whoFor(rule, true)}.`);

            // Its room: the one picked, or the best there is
            let room: string | null = null;
            if (!have && needsRoom(key)) {
                const home = await adoptCrew(tx, crewId);
                const rooms = home ? roomsOf(home) : [];
                const taken = row.improvements.map((i) => i.roomId);
                const picked = roomId ? rooms.find((r) => r.id === roomId && suitsImprovement(r, key)) : roomForImprovement(rooms, key, taken);
                if (!picked) throw new BadRequestException(roomId ? `The ${rule.name} can't go in that room.` : home ? `The ${rule.name} needs a room for it. Say what one of the HQ's rooms is for on its Property tab first.` : `The ${rule.name} needs a room, and the crew has no HQ yet.`);
                room = picked.id;
            }

            const what = !have ? rule.name : rule.upgrades > 1 || key === 'rent-reduction' ? `${rule.name} Upgrade ${next}` : `${rule.name} Upgrade`;
            await tx.crewHqEntry.create({ data: { crewId, amount: -HQ_COST, note: `HQ: ${what}`, byUserId: user.id, byName: user.name } });
            if (have) await tx.crewImprovement.update({ where: { crewId_key: { crewId, key } }, data: { upgrades: next, ...(note !== undefined && { note }) } });
            else await tx.crewImprovement.create({ data: { crewId, key, note: note ?? '', roomId: room } });
            if (key === 'garage' && !have) await stockVehicle(tx, (await tx.vehicle.create({ data: { crewId, ...GARAGE_CAR, garage: true, byName: user.name } })).id);
        });
        const after = await this.row(crewId);
        const upgrades = after.improvements.find((i) => i.key === key)!.upgrades;
        this.post(user, crewId, {
            icon: '🏗️',
            title: upgrades ? `Upgraded the ${rule.name}${upgrades > 1 ? ` (${upgrades})` : ''}` : `Bought the ${rule.name}`,
            lines: [rule.blurb],
            fields: [
                { name: 'Cost', value: `${HQ_COST} HQ IP` },
                { name: 'HQ IP left', value: String(left) },
            ],
            tab: 'improvements',
        });
        return this.show(user, crewId, now, after);
    }

    /** A picture, the note (Workstation's Team Member, Morale Boost's own tenth), or an upgraded Workstation lost or restored. */
    async improvement(user: Me, crewId: string, key: string, input: ImprovementInput, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        const have = await this.prisma.crewImprovement.findUnique({ where: { crewId_key: { crewId, key } } });
        if (!have) throw new NotFoundException("The HQ doesn't have that.");
        if (input.lost !== undefined && (key !== 'workstation' || !have.upgrades)) throw new BadRequestException('Only an upgraded Workstation can be lost and restored.');
        if (input.imageId && input.imageId !== have.imageId && !(await this.library.exists(input.imageId))) throw new BadRequestException('That picture is gone. Upload it again.');
        await this.prisma.crewImprovement.update({ where: { crewId_key: { crewId, key } }, data: { imageId: input.imageId, note: input.note, lost: input.lost } });
        if (input.imageId !== undefined) await this.library.refreshUsage([input.imageId, have.imageId]);
        if (input.lost !== undefined && input.lost !== have.lost)
            this.post(
                user,
                crewId,
                input.lost
                    ? { icon: '🏗️', title: 'The Workstation is lost', lines: ['Nothing else can be bought until it is restored.'], tone: 'red', tab: 'improvements' }
                    : { icon: '🏗️', title: 'The Workstation is restored', tone: 'green', tab: 'improvements' },
            );
        return this.show(user, crewId, now);
    }

    /** The groundcar Destroyed Beyond Repair: the Garage and its Upgrade go with it, and nothing is refunded. */
    async destroyGarage(user: Me, crewId: string, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        const garage = await this.prisma.crewImprovement.findUnique({ where: { crewId_key: { crewId, key: 'garage' } } });
        if (!garage) throw new NotFoundException("The HQ doesn't have a Garage.");
        const photos = (await this.prisma.vehiclePhoto.findMany({ where: { vehicle: { crewId, garage: true } }, select: { imageId: true } })).map((p) => p.imageId);
        await this.prisma.$transaction(async (tx) => {
            for (const v of await tx.vehicle.findMany({ where: { crewId, garage: true }, select: { id: true } })) await emptyVehicle(tx, v.id);
            await tx.vehicle.deleteMany({ where: { crewId, garage: true } });
            await tx.crewImprovement.delete({ where: { crewId_key: { crewId, key: 'garage' } } });
        });
        await this.library.refreshUsage([garage.imageId, ...photos]);
        this.post(user, crewId, { icon: '🏗️', title: 'The Garage is gone', lines: ["Its groundcar was destroyed beyond repair, and the Garage with it. Nothing is refunded."], tone: 'red', tab: 'improvements' });
        return this.show(user, crewId, now);
    }

    /**
     * This Night City month's rent: out of one of the crew's accounts, out of a bank account one
     * of the founder's runners in the crew holds, or marked paid. Founders and admins.
     */
    async payRent(user: Me, crewId: string, input: RentInput, now = Date.now()): Promise<CrewHqView> {
        const crew = await this.found(user, crewId);
        const row = await this.row(crewId);
        const { due } = hqRent(row, row.improvements, this.rentDiscount(crewId));
        if (due <= 0) throw new BadRequestException('The HQ has no rent to pay.');
        const period = rentMonth(now);
        if (!rentStarted(row.rentFrom, period)) throw new BadRequestException(`Nothing to pay yet: the HQ's rent starts in ${periodName(row.rentFrom!)}.`);
        const paid = "This month's rent is already paid.";
        if (await this.prisma.crewRentPayment.findUnique({ where: { crewId_period: { crewId, period } } })) throw new ConflictException(paid);
        try {
            if (input.accountId) {
                const accountId = input.accountId;
                // A founder's runner in the crew who holds it (admins: any member who does)
                const holders = await this.prisma.bankHolder.findMany({ where: { accountId, account: { closedAt: null } }, include: { account: true } });
                const runner = crew.members.find((m) => m.status === 'active' && holders.some((h) => h.runnerId === m.id) && (user.isAdmin || (m.ownerId === user.id && isFounderRank(crew, m.rank))));
                if (!runner) throw new ForbiddenException(`Pay from an account one of your ${crew.ranks[0]} runners holds.`);
                const name = holders[0].account.name;
                await this.prisma.$transaction(async (tx) => {
                    await this.bank.debit(tx, accountId, due, { kind: 'rent', note: `${crew.name} HQ rent, ${periodName(period)}`, runnerId: runner.id, byName: atHandle(runner), byUserId: user.id, crewId });
                    await tx.crewRentPayment.create({ data: { crewId, period, amount: due, byUserId: user.id, byName: atHandle(runner) } });
                });
                this.bank.tell(await this.holdersOf(accountId));
                this.post(user, crewId, { icon: '🏠', title: `Rent paid: ${periodName(period)}`, fields: [{ name: 'Rent', value: eb(due) }, { name: 'From', value: `${runner.handle}'s ${name}` }], tab: 'bank' }, runner.id);
            } else if (input.crewAccountId || input.fromFund) {
                const paid = await this.rentFromAccount(crewId, input.crewAccountId ?? null, due, period, { userId: user.id, name: user.name });
                if (paid.left === null) throw new BadRequestException(`${paid.account.name} has ${eb(paid.balance)}. The rent is ${eb(due)}.`);
                await this.bank.tellCrews([crewId]);
                this.post(user, crewId, this.rentPaidNotice(due, period, paid.account.name, paid.left, paid.charged));
                this.tellShares(crew, period, paid.account.name, paid.charged);
            } else {
                await this.prisma.crewRentPayment.create({ data: { crewId, period, amount: due, byUserId: user.id, byName: user.name } });
                this.post(user, crewId, { icon: '🏠', title: `Rent paid: ${periodName(period)}`, lines: ['Marked paid: no money moved on the board.'], fields: [{ name: 'Rent', value: eb(due) }], tab: 'bank' });
            }
        } catch (err) {
            if ((err as { code?: string }).code === 'P2002') throw new ConflictException(paid);
            throw err;
        }
        return this.show(user, crewId, now);
    }

    // The crew's accounts: any member puts money in; founders take it out and run them. Rent comes out of the bills one.

    /** A member puts money in one of the crew's accounts (its primary unless they pick), as one of their runners in the crew. A runner who banks pays from one of their accounts. */
    async donate(user: Me, crewId: string, input: FundInput, now = Date.now()): Promise<CrewHqView> {
        const crew = await this.crews.get(crewId);
        const runner = crew.members.find((m) => m.id === input.runnerId && m.ownerId === user.id && m.status === 'active');
        if (!runner) throw new ForbiddenException(`Only ${crew.name}'s members put money in its accounts, as one of their runners in the crew.`);
        const account = await this.bank.payingFrom(user, runner.id, input.accountId);
        // No account picked: the crew as a whole, through its income split
        if (!input.crewAccountId) {
            const parts = await this.prisma.$transaction(async (tx) => {
                if (account) await this.bank.debit(tx, account.id, input.amount, { kind: 'crewDonation', note: `Into ${crew.name}`, runnerId: runner.id, byName: atHandle(runner), byUserId: user.id, crewId });
                return this.bank.creditCrewIncome(tx, crewId, input.amount, { runnerId: runner.id, byName: atHandle(runner), byUserId: user.id });
            });
            await this.bank.tellCrews([crewId], account ? await this.holdersOf(account.id) : []);
            this.post(user, crewId, null, runner.id, { amount: input.amount, from: null, to: crew.name, note: partsLine(parts), balance: null });
            return this.show(user, crewId, now);
        }
        const into = await this.bank.crewAccount(this.prisma, crewId, input.crewAccountId);
        const shareRunnerId = await this.into(user, crew, into, runner.id, !!input.crewAccountId, false);
        await this.prisma.$transaction(async (tx) => {
            if (account) await this.bank.debit(tx, account.id, input.amount, { kind: 'crewDonation', note: `Into ${crew.name}'s ${into.name}`, runnerId: runner.id, byName: atHandle(runner), byUserId: user.id, crewId });
            await this.bank.creditCrew(tx, into, input.amount, { runnerId: runner.id, byName: atHandle(runner), byUserId: user.id, shareRunnerId });
        });
        await this.bank.tellCrews([crewId], account ? await this.holdersOf(account.id) : []);
        const balance = await this.bank.crewBalance(into.id);
        this.post(user, crewId, null, runner.id, { amount: input.amount, from: null, to: into.name, note: '', balance: { account: into.name, amount: balance } });
        return this.show(user, crewId, now);
    }

    /**
     * A founder takes money out of one of the crew's accounts (its primary unless they pick),
     * saying what for. Only what's in it, and out of the rent account while it has shares, out of
     * the share picked (or the unassigned money). Given to one of the crew's runners, it goes into
     * their primary account when they bank. A member takes money out to one of their own runners,
     * from an account shown to them with a weekly limit, up to what's left of it this week.
     */
    async withdraw(user: Me, crewId: string, input: FundWithdrawInput, now = Date.now(), within?: (tx: Prisma.TransactionClient) => Promise<void>): Promise<CrewHqView> {
        const crew = await this.crews.get(crewId);
        const founder = canManageCrew(user, crew);
        if (!canSeeInventory(user, crew)) throw new ForbiddenException(`Only the ${crew.ranks[0]} rank runs the HQ.`);
        const to = input.toRunnerId ? crew.members.find((m) => m.id === input.toRunnerId) : null;
        if (input.toRunnerId && !to) throw new BadRequestException("That runner isn't in the crew.");
        if (!founder && (!to || to.ownerId !== user.id)) throw new ForbiddenException('Members take money out to one of their own runners in the crew.');
        if (!founder && to!.status !== 'active') throw new BadRequestException(`${to!.handle} is ${to!.status}.`);
        const from = await this.bank.crewAccount(this.prisma, crewId, input.crewAccountId);
        const { left, banked } = await this.prisma.$transaction(async (tx) => {
            // What has to be saved with it or not at all (a request it pays)
            await within?.(tx);
            const note = to ? `${input.note} (to ${to.handle})` : input.note;
            if (!founder) await this.memberTake(tx, user, from, input.amount);
            const shareRunnerId = await this.outOfShare(tx, from, input.amount, founder ? (input.shareRunnerId ?? null) : null);
            const left = await this.bank.debitCrew(tx, from, input.amount, { note, byUserId: user.id, byName: founder ? user.name : atHandle(to!), runnerId: founder ? null : to!.id, shareRunnerId });
            const banked = to ? await this.bank.depositPrimary(tx, to.id, input.amount, { kind: 'crewWithdrawal', note: `From ${crew.name}'s ${from.name}: ${input.note}`, byName: user.name, byUserId: user.id, crewId }) : null;
            return { left, banked };
        });
        await this.bank.tellCrews([crewId], banked ? await this.holdersOf(banked.id) : []);
        if (to && banked) this.bank.told(to, input.amount, banked.name, `${crew.name}'s ${from.name}`, input.note, user.id);
        this.post(user, crewId, null, founder ? undefined : to!.id, { amount: input.amount, from: from.name, to: to?.handle ?? null, note: input.note, balance: { account: from.name, amount: left } });
        return this.show(user, crewId, now);
    }

    /**
     * Money into a crew from one of the player's runners' accounts, from their bank page, with a
     * reference the crew keeps: into the account picked, or the crew's primary. Members and
     * outsiders alike (paying a crew for a job); only members pick which account.
     */
    async payIn(user: Me, crewId: string, input: { runnerId: string; accountId: string; amount: number; note: string; crewAccountId?: string | null; share?: boolean }): Promise<void> {
        const crew = await this.crews.get(crewId);
        const runner = await this.prisma.runner.findUnique({ where: { id: input.runnerId } });
        if (!runner || (!user.isAdmin && runner.ownerId !== user.id)) throw new ForbiddenException();
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        const member = crew.members.some((m) => m.id === runner.id);
        if (input.crewAccountId && !member) throw new ForbiddenException(`Only ${crew.name}'s members pick which of its accounts money goes into.`);
        const account = (await this.bank.payingFrom(user, runner.id, input.accountId))!;
        const ref = input.note ? `: ${input.note}` : '';
        // No account picked (sent to the crew, or contributed): the crew as a whole, through its income split
        if (!input.crewAccountId) {
            const parts = await this.prisma.$transaction(async (tx) => {
                await this.bank.debit(tx, account.id, input.amount, { kind: 'crewDonation', note: `Into ${crew.name}${ref}`, runnerId: runner.id, byName: atHandle(runner), byUserId: user.id, crewId });
                return this.bank.creditCrewIncome(tx, crewId, input.amount, { note: input.note || null, runnerId: runner.id, byName: atHandle(runner), byUserId: user.id });
            });
            await this.bank.tellCrews([crewId], await this.holdersOf(account.id));
            const split = partsLine(parts);
            this.post(user, crewId, null, member ? runner.id : undefined, { amount: input.amount, from: member ? null : runner.handle, to: crew.name, note: [input.note, split].filter(Boolean).join(' · '), balance: null });
            return;
        }
        const into = await this.bank.crewAccount(this.prisma, crewId, input.crewAccountId);
        const shareRunnerId = await this.into(user, crew, into, runner.id, !!input.crewAccountId, !!input.share);
        await this.prisma.$transaction(async (tx) => {
            await this.bank.debit(tx, account.id, input.amount, { kind: 'crewDonation', note: `Into ${crew.name}'s ${into.name}${ref}`, runnerId: runner.id, byName: atHandle(runner), byUserId: user.id, crewId });
            await this.bank.creditCrew(tx, into, input.amount, { note: input.note || null, runnerId: runner.id, byName: atHandle(runner), byUserId: user.id, shareRunnerId });
        });
        await this.bank.tellCrews([crewId], await this.holdersOf(account.id));
        const balance = await this.bank.crewBalance(into.id);
        this.post(user, crewId, null, member ? runner.id : undefined, { amount: input.amount, from: member ? null : runner.handle, to: into.name, note: input.note, balance: { account: into.name, amount: balance } });
    }

    /**
     * A founder's runner moves money out of one of the crew's accounts into one of its own, from
     * its bank page. Only what's in it (out of the rent account while it has shares, only the
     * unassigned money: founders pick a share in the HQ). A member's runner the same, out of an
     * account shown to them with a weekly limit, up to what's left of it this week.
     */
    async payOut(user: Me, crewAccountId: string, input: { runnerId: string; accountId: string; amount: number; note: string }): Promise<void> {
        const from = await this.prisma.crewAccount.findFirst({ where: { id: crewAccountId, closedAt: null } });
        if (!from) throw new NotFoundException('No such crew account.');
        const crew = await this.crews.get(from.crewId);
        const runner = crew.members.find((m) => m.id === input.runnerId);
        if (!runner || (!user.isAdmin && runner.ownerId !== user.id)) throw new ForbiddenException(`Only ${crew.name}'s members take money out of its accounts.`);
        const founder = user.isAdmin || isFounderRank(crew, runner.rank);
        const account = (await this.bank.payingFrom(user, runner.id, input.accountId))!;
        const ref = input.note ? `: ${input.note}` : '';
        const left = await this.prisma.$transaction(async (tx) => {
            if (!founder) await this.memberTake(tx, user, from, input.amount);
            const shareRunnerId = await this.outOfShare(tx, from, input.amount, null);
            const left = await this.bank.debitCrew(tx, from, input.amount, { note: `${input.note || 'Transfer'} (to ${atHandle(runner)})`, runnerId: runner.id, byName: atHandle(runner), byUserId: user.id, shareRunnerId });
            await tx.bankEntry.create({ data: { accountId: account.id, amount: input.amount, kind: 'crewWithdrawal', note: `From ${crew.name}'s ${from.name}${ref}`, runnerId: runner.id, byName: atHandle(runner), byUserId: user.id, crewId: crew.id } });
            return left;
        });
        await this.bank.tellCrews([crew.id], await this.holdersOf(account.id));
        this.post(user, crew.id, null, runner.id, { amount: input.amount, from: from.name, to: runner.handle, note: input.note, balance: { account: from.name, amount: left } });
    }

    /** Pays a project's cost out of one of the crew's accounts. Out of the rent account while it has shares, only money that's no one's share. Founders only: whoever calls it checks. What's left. */
    async spend(tx: Tx, crewId: string, accountId: string, amount: number, entry: { note: string; byUserId: string; byName: string }): Promise<{ account: { id: string; name: string }; left: number }> {
        const account = await this.bank.crewAccount(tx, crewId, accountId);
        const shareRunnerId = await this.outOfShare(tx, account, amount, null);
        return { account, left: await this.bank.debitCrew(tx, account, amount, { ...entry, shareRunnerId }) };
    }

    /** Puts it back: into the account it came from, or the crew's primary if that's closed. */
    async unspend(tx: Tx, crewId: string, accountId: string, amount: number, entry: { note: string; byUserId: string; byName: string }) {
        const open = await tx.crewAccount.count({ where: { id: accountId, crewId, closedAt: null } });
        await this.bank.creditCrew(tx, await this.bank.crewAccount(tx, crewId, open ? accountId : null), amount, entry);
    }

    /** A founder moves money between two of the crew's accounts. */
    async moveBetween(user: Me, crewId: string, input: CrewMoveInput, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        if (input.from === input.to) throw new BadRequestException('Pick two different accounts.');
        const from = await this.bank.crewAccount(this.prisma, crewId, input.from);
        const to = await this.bank.crewAccount(this.prisma, crewId, input.to);
        const ref = input.note ? `: ${input.note}` : '';
        await this.prisma.$transaction(async (tx) => {
            const shareRunnerId = await this.outOfShare(tx, from, input.amount, input.shareRunnerId ?? null);
            await this.bank.debitCrew(tx, from, input.amount, { note: `To ${to.name}${ref}`, byUserId: user.id, byName: user.name, shareRunnerId });
            await this.bank.creditCrew(tx, to, input.amount, { note: `From ${from.name}${ref}`, byUserId: user.id, byName: user.name });
        });
        await this.bank.tellCrews([crewId]);
        return this.show(user, crewId, now);
    }

    /**
     * Admins: money in or out of one of the crew's accounts, and why. In the rent account while
     * it has shares it counts toward the share picked, or no one's. Can't take it below nothing.
     */
    async adjustAccount(user: Me, crewId: string, accountId: string, input: CrewAdjustInput, now = Date.now()): Promise<CrewHqView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const account = await this.bank.crewAccount(this.prisma, crewId, accountId);
        await this.prisma.$transaction(async (tx) => {
            // Money in can go to a share that owes, so only money out needs it to be there
            const shareRunnerId = await this.outOfShare(tx, account, input.amount < 0 ? -input.amount : null, input.shareRunnerId ?? null);
            const entry = { note: input.note, byUserId: user.id, byName: user.name, shareRunnerId };
            if (input.amount < 0) await this.bank.debitCrew(tx, account, -input.amount, entry);
            else await this.bank.creditCrew(tx, account, input.amount, entry);
        });
        await this.bank.tellCrews([crewId]);
        return this.show(user, crewId, now);
    }

    /**
     * Founders set how money coming in to the crew as a whole is divided: priority accounts filled
     * to their goals in order, then percents of what's left; the primary gets the rest. Only the
     * crew's open accounts, not the primary; priority ones need a goal.
     */
    async setIncome(user: Me, crewId: string, input: CrewIncomeInput, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        const priority = input.priority ?? [];
        const splits = input.splits ?? [];
        const ids = [...priority, ...splits.map((s) => s.accountId)];
        const accounts = await this.prisma.crewAccount.findMany({ where: { id: { in: ids }, crewId, closedAt: null } });
        const views = (await this.bank.crewAccountViews([crewId])).get(crewId) ?? [];
        for (const id of ids) {
            const a = accounts.find((x) => x.id === id);
            if (!a) throw new BadRequestException("That isn't one of the crew's open accounts.");
            if (a.primary) throw new BadRequestException(`${a.name} is the primary: it gets what the split leaves. Pick other accounts.`);
        }
        for (const id of priority) if (views.find((v) => v.id === id)?.goal == null) throw new BadRequestException(`${accounts.find((x) => x.id === id)!.name} needs a goal to be filled first.`);
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, crewId);
            await tx.crewIncomeSplit.deleteMany({ where: { crewId } });
            const rows = [
                ...priority.map((crewAccountId, position) => ({ crewId, crewAccountId, kind: 'priority' as const, position, percent: null })),
                ...splits.map((s, position) => ({ crewId, crewAccountId: s.accountId, kind: 'percent' as const, position, percent: s.percent })),
            ];
            if (rows.length) await tx.crewIncomeSplit.createMany({ data: rows });
        });
        await this.bank.tellCrews([crewId]);
        return this.show(user, crewId, now);
    }

    /** A founder keeps one of the crew's accounts on their own bank tab (and in its Transfer dialog), or takes it off. Only matters while it isn't shown to members. */
    async pin(user: Me, crewId: string, accountId: string, pinned: boolean, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        const account = await this.bank.crewAccount(this.prisma, crewId, accountId);
        if (pinned) await this.prisma.crewAccountPin.upsert({ where: { userId_crewAccountId: { userId: user.id, crewAccountId: account.id } }, create: { userId: user.id, crewAccountId: account.id }, update: {} });
        else await this.prisma.crewAccountPin.deleteMany({ where: { userId: user.id, crewAccountId: account.id } });
        this.bank.tell([user.id]);
        return this.show(user, crewId, now);
    }

    /** A founder opens another account for the crew, empty. */
    async openAccount(user: Me, crewId: string, input: { name: string; goal: number | null }, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, crewId);
            const open = await tx.crewAccount.count({ where: { crewId, closedAt: null } });
            if (open >= MAX_CREW_ACCOUNTS) throw new BadRequestException(`A crew can have ${MAX_CREW_ACCOUNTS} accounts open at most.`);
            await tx.crewAccount.create({ data: { crewId, name: input.name, goal: input.goal, primary: !open, bills: !open } });
        });
        await this.bank.tellCrews([crewId]);
        return this.show(user, crewId, now);
    }

    /**
     * A founder renames one of the crew's accounts, sets what it's saving up to, makes it the
     * primary (money sent to the crew) or bills (HQ rent) one, shows it to members or hides it, or
     * sets what each member may take out of it a week (only while it's shown: hiding it takes the
     * limit off).
     */
    async patchAccount(user: Me, crewId: string, accountId: string, input: CrewAccountPatch, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        const account = await this.bank.crewAccount(this.prisma, crewId, accountId);
        const shown = input.shown ?? account.shown;
        if (input.memberLimit != null && !shown) throw new BadRequestException(`Show ${account.name} to members first: the limit is what they can take out of it.`);
        const limit = input.shown === false ? { memberLimit: null } : input.memberLimit !== undefined ? { memberLimit: input.memberLimit } : {};
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, crewId);
            if (input.primary) {
                await tx.crewAccount.updateMany({ where: { crewId, primary: true }, data: { primary: false } });
                // The primary gets what the income split leaves, so it isn't in it
                await tx.crewIncomeSplit.deleteMany({ where: { crewAccountId: account.id } });
            }
            if (input.bills) await tx.crewAccount.updateMany({ where: { crewId, bills: true }, data: { bills: false } });
            await tx.crewAccount.update({
                where: { id: account.id },
                data: {
                    ...(input.name !== undefined && { name: input.name }),
                    ...(input.goal !== undefined && { goal: input.goal }),
                    ...(input.primary && { primary: true }),
                    ...(input.bills && { bills: true }),
                    ...(input.shown !== undefined && { shown: input.shown }),
                    ...limit,
                },
            });
        });
        await this.bank.tellCrews([crewId]);
        return this.show(user, crewId, now);
    }

    /**
     * Closes one of the crew's accounts. A crew always keeps one open. Founders close only an
     * empty one; admins close any, and what's left in it is written off. Its primary or bills
     * role moves to the oldest account left, and gig pay shares for it go to runners' primaries.
     * The rent account stays open while anyone's ahead or behind on their share, or lives in a
     * room on it: closing would lose what they're owed, or owe.
     */
    async closeAccount(user: Me, crewId: string, accountId: string, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        const account = await this.bank.crewAccount(this.prisma, crewId, accountId);
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, crewId);
            await this.bank.lockCrewAccount(tx, account.id);
            const others = await tx.crewAccount.findMany({ where: { crewId, closedAt: null, id: { not: account.id } }, orderBy: { createdAt: 'asc' } });
            if (!others.length) throw new BadRequestException(`${account.name} is the crew's only account. A crew keeps one open.`);
            const shares = await tx.crewRentShare.findMany({ where: { crewAccountId: account.id, runnerId: { not: null } }, include: { runner: { select: { handle: true } }, residents: { select: { handle: true } } } });
            const living = shares.flatMap((s) => s.residents.map((r) => r.handle));
            if (living.length) throw new BadRequestException(`${living.join(', ')} ${living.length === 1 ? 'lives' : 'live'} in a room that's paid for from ${account.name}. Move them out first.`);
            const standing: string[] = [];
            for (const s of shares) {
                const has = await this.bank.shareBalance(tx, account.id, s.runnerId);
                if (has) standing.push(`${s.runner!.handle} is ${eb(Math.abs(has))} ${has > 0 ? 'ahead' : 'behind'}`);
            }
            if (standing.length) throw new BadRequestException(`${account.name} can't close until everyone's rent share is at 0eb: ${standing.join(', ')}.`);
            const balance = await this.bank.crewBalance(account.id, tx);
            if (balance && !user.isAdmin) throw new BadRequestException(`${account.name} has ${eb(balance)}. Move it out first: only an empty account can close.`);
            if (balance) await this.bank.creditCrew(tx, account, -balance, { note: 'Written off when the account closed', byUserId: user.id, byName: user.name });
            await tx.crewAccount.update({ where: { id: account.id }, data: { closedAt: new Date(), primary: false, bills: false } });
            await tx.paySplit.deleteMany({ where: { crewAccountId: account.id } });
            await tx.crewIncomeSplit.deleteMany({ where: { crewAccountId: account.id } });
            await tx.crewAccountPin.deleteMany({ where: { crewAccountId: account.id } });
            await tx.crew.updateMany({ where: { id: crewId, plansAccountId: account.id }, data: { plansAccountId: null } });
            if (!others.some((o) => o.primary)) {
                await tx.crewAccount.update({ where: { id: others[0].id }, data: { primary: true } });
                await tx.crewIncomeSplit.deleteMany({ where: { crewAccountId: others[0].id } });
            }
            if (!others.some((o) => o.bills)) await tx.crewAccount.update({ where: { id: others[0].id }, data: { bills: true } });
        });
        await this.bank.tellCrews([crewId]);
        return this.show(user, crewId, now);
    }

    /** The players of an account's holders, to tell their bank pages. */
    private async holdersOf(accountId: string): Promise<(string | null)[]> {
        return (await this.prisma.bankHolder.findMany({ where: { accountId }, include: { runner: { select: { ownerId: true } } } })).map((h) => h.runner.ownerId);
    }

    /** The admins' percent off the crew's HQ rent. */
    rentDiscount(crewId: string): number {
        return this.discounts?.crewRent(crewId) ?? 0;
    }

    /**
     * Pays a month's rent out of one of the crew's accounts (its bills one unless picked), if it
     * covers it: the payment and the money out together. Out of the rent account while it has
     * shares, each share's part comes out of that share (which can go below nothing: they owe)
     * and the rest out of the unassigned money. `left` is what's left in it, or null if it's
     * short. Throws P2002 if the month's already paid.
     */
    private async rentFromAccount(crewId: string, picked: string | null, due: number, period: string, by: { userId: string | null; name: string | null }) {
        return this.prisma.$transaction(async (tx) => {
            const account = await this.bank.crewAccount(tx, crewId, picked, 'bills');
            await this.bank.lockCrewAccount(tx, account.id);
            const balance = await this.bank.crewBalance(account.id, tx);
            if (balance < due) return { account, left: null, balance };
            // Nobody at the month start: the account paid it
            const byName = by.name ?? account.name;
            await tx.crewRentPayment.create({ data: { crewId, period, amount: due, byUserId: by.userId, byName } });
            const note = `Rent, ${periodName(period)}`;
            const shares = (await this.bank.hasShares(tx, account)) ? ((await this.bank.rentShares([crewId], tx)).get(crewId)?.shares ?? []) : [];
            const state = shares.length ? (await this.bank.rentShares([crewId], tx)).get(crewId) : undefined;
            // Every share's part, empty rooms' too: theirs comes out of the unassigned money with the rest
            const parts = shareDues(due, (state?.rows ?? []).map((s) => ({ id: s.id, mode: s.mode, value: s.value })));
            let rest = due;
            for (const s of shares) {
                const part = parts.get(s.id) ?? 0;
                if (part <= 0) continue;
                await this.bank.creditCrew(tx, account, -part, { note: `${note} (${s.runner.handle}'s share)`, byUserId: by.userId, byName, shareRunnerId: s.runner.id });
                rest -= part;
            }
            if (rest > 0) await this.bank.creditCrew(tx, account, -rest, { note, byUserId: by.userId, byName });
            const charged = shares.length
                ? rentCharged(
                      shares.map((s) => ({ runnerId: s.runner.id, handle: s.runner.handle, ownerId: s.runner.status === 'active' ? s.runner.ownerId : null, slug: s.runner.slug, part: parts.get(s.id) ?? 0, before: s.balance })),
                      state?.unassigned ?? 0,
                      rest,
                  )
                : null;
            return { account, left: balance - due, balance, charged };
        });
    }

    // Crew accommodation: a place from the living table, installed for its price less HOME_DISCOUNT

    async installHome(user: Me, crewId: string, living: string, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        const place = HOME_PLACES.find((l) => l.key === living);
        if (!place) throw new BadRequestException('Pick a place on the living table.');
        const home = await this.prisma.$transaction((tx) => adoptCrew(tx, crewId));
        if (home?.open) throw new BadRequestException('An open building has bedrooms installed instead, on the Property tab.');
        const cost = installCost(place);
        await this.prisma.crewHome.create({ data: { crewId, living, paid: cost, byName: user.name } });
        this.post(user, crewId, { icon: '🛏️', title: `Crew accommodation: ${place.label}`, lines: ["Crew members can claim it on their runner's Property card."], fields: [{ name: 'Cost', value: eb(cost) }], tab: 'living' });
        return this.show(user, crewId, now);
    }

    /** Moves accommodation up to a better place, paying the difference in price (no discount this time). */
    async upgradeHome(user: Me, crewId: string, homeId: string, living: string, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        const home = await this.prisma.crewHome.findFirst({ where: { id: homeId, crewId }, include: { runners: true } });
        if (!home) throw new NotFoundException("That accommodation isn't in the HQ.");
        const from = HOME_PLACES.find((l) => l.key === home.living)!;
        const to = HOME_PLACES.find((l) => l.key === living);
        if (!to || to.price <= from.price) throw new BadRequestException('Pick a better place than it is now.');
        if (to.occupants !== null && home.runners.length > to.occupants) throw new BadRequestException(`${home.runners.length} runners live there. ${to.label} has room for ${to.occupants}.`);
        const cost = upgradeCost(from, to);
        await this.prisma.crewHome.update({ where: { id: homeId }, data: { living, paid: home.paid + cost } });
        this.post(user, crewId, { icon: '🛏️', title: `Crew accommodation upgraded: ${to.label}`, fields: [{ name: 'Was', value: from.label }, { name: 'Cost', value: eb(cost) }], tab: 'living' });
        return this.show(user, crewId, now);
    }

    /** Takes accommodation out. Whoever lived there has nowhere set until they pick again. */
    async removeHome(user: Me, crewId: string, homeId: string, now = Date.now()): Promise<CrewHqView> {
        await this.found(user, crewId);
        const home = await this.prisma.crewHome.findFirst({ where: { id: homeId, crewId } });
        if (!home) throw new NotFoundException("That accommodation isn't in the HQ.");
        await this.prisma.$transaction([this.prisma.runner.updateMany({ where: { crewHomeId: homeId }, data: { crewHomeId: null, living: null } }), this.prisma.crewHome.delete({ where: { id: homeId } })]);
        return this.show(user, crewId, now);
    }

    // The Lockup: one cell, three once Upgraded

    async jail(user: Me, crewId: string, input: { name: string; note: string }, now = Date.now()): Promise<CrewHqView> {
        await this.keep(user, crewId);
        const row = await this.row(crewId);
        const lockup = row.improvements.find((i) => i.key === 'lockup');
        if (!lockup) throw new BadRequestException("The HQ doesn't have a Lockup.");
        const cells = lockup.upgrades ? 3 : 1;
        if (row.prisoners.length >= cells) throw new BadRequestException(cells === 1 ? 'The Lockup has one cell, and someone is in it.' : 'All three cells are taken.');
        await this.prisma.crewPrisoner.create({ data: { crewId, ...input } });
        return this.show(user, crewId, now);
    }

    async release(user: Me, crewId: string, prisonerId: string, now = Date.now()): Promise<CrewHqView> {
        await this.keep(user, crewId);
        await this.prisma.crewPrisoner.deleteMany({ where: { id: prisonerId, crewId } });
        return this.show(user, crewId, now);
    }

    // What members do with their own runners' downtime

    /** A week of DT at the Training Area: +1 to one skill (two for a Solo, once Upgraded) until the crew next earns IP. */
    async practice(user: Me, crewId: string, runnerId: string, skills: string[], now = Date.now()): Promise<CrewHqView> {
        const { crew, runner, improvement } = await this.member(user, crewId, runnerId, 'training-area');
        const picked = [...new Set(skills)];
        if (picked.some((s) => !PRACTICE_SKILLS.includes(s))) throw new BadRequestException(`The Training Area covers ${PRACTICE_SKILLS.join(', ')}.`);
        const most = improvement.upgrades && rolesOf(runner).includes('Solo') ? 2 : 1;
        if (picked.length > most) throw new BadRequestException(most === 1 ? 'Practice one skill at a time.' : 'Practice two skills at most.');
        await this.downtime.spend(user, runnerId, { amount: WEEK_DT, note: `Practice at ${crew.name} HQ: ${picked.join(', ')}` }, now);
        await this.prisma.crewPractice.upsert({ where: { runnerId }, create: { runnerId, crewId, skills: picked }, update: { crewId, skills: picked, createdAt: new Date(now) } });
        return this.show(user, crewId, now);
    }

    /** A Rockerboy starts a project in the upgraded Studio. Each week on it is +2. */
    async startProject(user: Me, crewId: string, runnerId: string, name: string, now = Date.now()): Promise<CrewHqView> {
        const { runner, improvement } = await this.member(user, crewId, runnerId, 'studio');
        if (!improvement.upgrades) throw new BadRequestException('Projects need the Studio Upgraded.');
        if (!rolesOf(runner).includes('Rockerboy')) throw new BadRequestException('Studio projects are for Rockerboys.');
        await this.prisma.crewProject.create({ data: { crewId, runnerId, name } });
        return this.show(user, crewId, now);
    }

    /** Another week on a project: a week of DT for another +2. */
    async projectWeek(user: Me, crewId: string, projectId: string, now = Date.now()): Promise<CrewHqView> {
        const project = await this.prisma.crewProject.findFirst({ where: { id: projectId, crewId } });
        if (!project) throw new NotFoundException('That project is over.');
        const { crew } = await this.member(user, crewId, project.runnerId, 'studio');
        await this.downtime.spend(user, project.runnerId, { amount: WEEK_DT, note: `Studio week at ${crew.name} HQ: ${project.name}` }, now);
        await this.prisma.crewProject.update({ where: { id: projectId }, data: { weeks: { increment: 1 } } });
        return this.show(user, crewId, now);
    }

    /** Done, abandoned, or a 1 was rolled and the bonus is gone. The runner's player, founders or admins. */
    async endProject(user: Me, crewId: string, projectId: string, how: 'done' | 'fumble' | 'abandon', now = Date.now()): Promise<CrewHqView> {
        const project = await this.prisma.crewProject.findFirst({ where: { id: projectId, crewId }, include: { runner: true } });
        if (!project) throw new NotFoundException('That project is over.');
        const crew = await this.crews.get(crewId);
        if (project.runner.ownerId !== user.id && !canManageCrew(user, crew)) throw new ForbiddenException();
        await this.prisma.crewProject.delete({ where: { id: projectId } });
        if (how === 'done') this.post(user, crewId, { icon: '🎵', title: `${project.runner.handle} finished "${project.name}"`, lines: [`In the Studio, after ${project.weeks} week${project.weeks === 1 ? '' : 's'}.`], tone: 'green' }, project.runner.id);
        return this.show(user, crewId, now);
    }

    /** A Nomad re-specs their Moto choices in the upgraded Garage: a week of DT. */
    async respec(user: Me, crewId: string, runnerId: string, now = Date.now()): Promise<CrewHqView> {
        const { crew, runner, improvement } = await this.member(user, crewId, runnerId, 'garage');
        if (!improvement.upgrades) throw new BadRequestException('Re-specs need the Garage Upgraded.');
        if (!rolesOf(runner).includes('Nomad')) throw new BadRequestException('Re-specs are for Nomads.');
        await this.downtime.spend(user, runnerId, { amount: WEEK_DT, note: `Moto re-spec in ${crew.name}'s Garage` }, now);
        this.post(user, crewId, { icon: '🔧', title: `${runner.handle} re-specced their rides`, lines: ['A week of downtime in the Garage.'] }, runner.id);
        return this.show(user, crewId, now);
    }

    /** What a runner gets from their crews' HQs, and accommodation they could claim. Their player and admins. */
    async perks(user: Me, runnerId: string, now = Date.now()): Promise<RunnerHqPerks> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId }, include: { practice: { include: { crew: true } }, projects: { include: { crew: true } } } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        const roles = rolesOf(runner);
        const memberships = await this.prisma.crewMember.findMany({ where: { runnerId }, include: { crew: { include: { improvements: true, properties: HQ_ROOMS.properties, homes: { include: { _count: { select: { runners: true } } } }, rentPayments: { where: { period: rentMonth(now) } } } } } });
        // Rooms offered to them, and the one they live in, in their crews' rent accounts as they stand
        const states = await this.bank.rentShares(memberships.map((m) => m.crewId));
        const rooms: RunnerHqPerks['rooms'] = memberships.flatMap(({ crew }) => {
            const state = states.get(crew.id);
            if (!state) return [];
            return state.rows
                .filter((r) => r.room && (r.offeredTo?.id === runnerId || (r.resident && r.runner?.id === runnerId)))
                .flatMap((r) => {
                    const place = hqRoomGives(crew, r.room);
                    return place ? [{ id: r.id, crew: { id: crew.id, slug: crew.slug, name: crew.name }, room: r.room!, place, due: r.due, resident: r.resident && r.runner?.id === runnerId }] : [];
                });
        });
        return {
            rooms,
            crews: memberships.map(({ crew }) => {
                const benefits: RunnerHqPerks['crews'][number]['benefits'] = [];
                for (const rule of IMPROVEMENTS) {
                    const have = crew.improvements.find((i) => i.key === rule.key);
                    if (!have) continue;
                    // What this runner gets, for anyone or for their roles: not what the HQ itself has (its car, cells, NET)
                    for (const b of rule.benefits) if (b.level <= have.upgrades && isFor(b, rolesFor(rule.key, roles, crew.improvements)) && !b.hq) benefits.push({ improvement: rule.name, upgraded: b.level > 0, text: b.text });
                    if (rule.key === 'morale-boost') {
                        for (const m of moraleBenefits(have.upgrades)) benefits.push({ improvement: rule.name, upgraded: true, text: m.level === 10 && have.note ? have.note : m.text });
                    }
                    if (rule.key === 'workstation' && have.note && roles.includes('Exec')) benefits.push({ improvement: rule.name, upgraded: false, text: `Improved Team Member: ${have.note}` });
                }
                const morale = crew.improvements.find((i) => i.key === 'morale-boost');
                return {
                    crew: { id: crew.id, slug: crew.slug, name: crew.name },
                    benefits,
                    luck: morale ? moraleLuck(morale.upgrades) : 0,
                    rentPaid: hqRent(crew, crew.improvements, this.rentDiscount(crew.id)).due <= 0 || crew.rentPayments.length > 0 || !rentStarted(crew.rentFrom, rentMonth(now)),
                };
            }),
            practice: runner.practice ? { crew: runner.practice.crew.name, skills: stringList(runner.practice.skills), at: runner.practice.createdAt.getTime() } : null,
            projects: runner.projects.map((p) => ({ crew: p.crew.name, name: p.name, weeks: p.weeks })),
            homes: memberships.flatMap(({ crew }) =>
                crew.homes.map((h) => {
                    const place = LIVING.find((l) => l.key === h.living)!;
                    return { id: h.id, crew: crew.name, living: h.living, label: `${crew.name} HQ: ${place.label}`, taken: h._count.runners - (runner.crewHomeId === h.id ? 1 : 0), occupants: place.occupants ?? 0 };
                }),
            ),
        };
    }

    /**
     * At the turn of the Night City month (noon on the 1st), a crew's rent comes out of its bills
     * account if that covers it (nothing comes out of the others), and founders get a DM saying
     * so. Otherwise they get a DM that it's due.
     * Once a month per crew; marking rent paid on the HQ page clears the warning.
     */
    @Cron('*/5 * * * *')
    async tick() {
        if (!this.client?.isReady()) return;
        try {
            await this.remind();
        } catch (err) {
            this.logger.error(`Rent reminders failed: ${err}`);
        }
    }

    async remind(now = Date.now()) {
        const period = rentMonth(now);
        const crews = await this.prisma.crew.findMany({
            where: { AND: [{ OR: [{ hqLiving: { not: null } }, { hqOtherRent: { gt: 0 } }] }, { OR: [{ rentRemindedFor: null }, { rentRemindedFor: { lt: period } }] }] },
            include: { improvements: true, rentPayments: { where: { period } }, members: { include: { runner: true } } },
        });
        const unpaid: UnpaidRent[] = [];
        for (const crew of crews) {
            const { due } = hqRent(crew, crew.improvements, this.rentDiscount(crew.id));
            const { count } = await this.prisma.crew.updateMany({ where: { id: crew.id, rentRemindedFor: crew.rentRemindedFor }, data: { rentRemindedFor: period } });
            if (!count || due <= 0 || crew.rentPayments.length || !rentStarted(crew.rentFrom, period)) continue;
            const ranks = stringList(crew.ranks);
            const founders = [...new Set(crew.members.filter((m) => isFounderRank({ ranks }, m.rank) && m.runner.ownerId && m.runner.status === 'active').map((m) => m.runner.ownerId!))];
            const what = crew.hqName || (crew.hqLiving ? `${crew.name} HQ` : `${crew.name}'s places`);
            const paid = await this.rentFromAccount(crew.id, null, due, period, { userId: null, name: null }).catch((err) => {
                // Paid some other way since the list was read
                if ((err as { code?: string }).code === 'P2002') return undefined;
                throw err;
            });
            if (paid === undefined) continue;
            if (paid.left !== null) {
                await this.bank.tellCrews([crew.id]);
                const notice = this.rentPaidNotice(due, period, paid.account.name, paid.left, paid.charged);
                this.announce(crew, { ...notice, lines: ['Paid on the 1st.', ...(notice.lines ?? [])] });
                this.tellShares(crew, period, paid.account.name, paid.charged);
            } else {
                this.announce(crew, {
                    icon: '🏠',
                    title: `Rent due: ${periodName(period)}`,
                    lines: [`${paid.account.name} has ${eb(paid.balance)} of it: ${eb(due - paid.balance)} short. A founder pays it once it's covered.`],
                    fields: [{ name: 'Rent', value: eb(due) }],
                    tone: 'red',
                    tab: 'bank',
                });
                unpaid.push({ name: crew.name, kind: 'crew', due, period, why: `${paid.account.name} has ${eb(paid.balance)} of it`, path: `/crews/${crew.slug}/bank` });
            }
            const short = paid.charged?.shares.filter((s) => s.after < 0) ?? [];
            const owing = short.length ? `Short: ${short.map((s) => `${s.handle} owes ${eb(-s.after)}`).join(', ')}. Credit in ${paid.account.name} covered it until they pay in.` : undefined;
            const message =
                paid.left === null ? rentDueMessage(crew, what, due, period, config.PUBLIC_URL, paid.balance, paid.account.name) : rentFromFundMessage(crew, what, due, period, paid.left, config.PUBLIC_URL, paid.account.name, owing);
            await this.notify.send('crewRent', founders, message).catch((err) => this.logger.error(`Couldn't tell ${crew.name}'s founders about the rent: ${err}`));
        }
        // Admins hear about HQ rent that didn't come out (a warning for now, nothing locked out)
        if (unpaid.length) await this.notify.toAdmins('unpaidRent', unpaidRentMessage(unpaid, config.PUBLIC_URL)).catch((err) => this.logger.error(`Couldn't tell the admins about unpaid HQ rent: ${err}`));
    }

    // Helpers

    /**
     * Says what happened in the crew's chat, quietly, as a notice (or a money card) from the
     * player's runner there: the one picked, else their founder runner, else any. Admins outside
     * the crew say nothing.
     */
    post(user: Me, crewId: string, notice: HqNotice | null, asRunnerId?: string, money?: ChatMoneyView) {
        void (async () => {
            const chat = await this.prisma.chat.findUnique({ where: { crewId } });
            if (!chat || !this.chats) return;
            const crew = await this.crews.get(crewId);
            const mine = crew.members.filter((m) => m.ownerId === user.id && m.status === 'active');
            const as = mine.find((m) => m.id === asRunnerId) ?? mine.find((m) => isFounderRank(crew, m.rank)) ?? mine[0];
            if (!as) return;
            const view = notice ? hqNotice(crew.slug, { ...notice, label: notice.label ?? (notice.tab ? TAB_LABEL[notice.tab] : undefined) }) : null;
            await this.chats.send(user, chat.id, { asRunnerId: as.id, body: '', imageIds: [], stickerIds: [], money, notice: view }, { quiet: true });
        })().catch((err) => this.logger.warn(`Couldn't post to crew ${crewId}'s chat: ${err}`));
    }

    /** A notice from DEADLINE in the crew's chat, for what nobody did by hand. */
    announce(crew: { id: string; slug: string }, notice: HqNotice) {
        if (!this.chats) return;
        this.chats.announce(crew.id, hqNotice(crew.slug, { ...notice, label: notice.label ?? (notice.tab ? TAB_LABEL[notice.tab] : undefined) })).catch((err) => this.logger.warn(`Couldn't post to crew ${crew.id}'s chat: ${err}`));
    }

    /** The crew chat's notice for rent paid out of one of the crew's accounts: with shares, whether any came up short (not who). */
    private rentPaidNotice(due: number, period: string, account: string, left: number, charged: ReturnType<typeof rentCharged> | null): HqNotice {
        const lines: string[] = [];
        if (charged) {
            const short = charged.shares.filter((s) => s.after < 0).length;
            lines.push('Each rent share paid its part.');
            if (charged.owed > 0)
                lines.push(
                    `${short ? `${short === 1 ? 'One share was' : `${short} shares were`} short, so ` : "The part no share covers ran past the unassigned money, so "}${eb(charged.owed)} of it came out of other members' credit. It's owed back to ${account} as it's paid in.`,
                );
        }
        return { icon: '🏠', title: `Rent paid: ${periodName(period)}`, lines, fields: [{ name: 'Rent', value: eb(due) }, { name: 'From', value: account }, { name: 'Left in it', value: eb(left) }], tab: 'bank' };
    }

    /**
     * After rent comes out of the shares: a notice in their DEADLINE chat for each player whose
     * share came up short (what it owes, and that others' credit covered it), and for each whose
     * credit is covering for them (it stays theirs, but isn't all in the account until it's paid in).
     */
    private tellShares(crew: { id: string; slug: string; name: string }, period: string, account: string, charged: ReturnType<typeof rentCharged> | null) {
        if (!charged || charged.owed <= 0 || !this.chats) return;
        const chats = this.chats;
        const month = periodName(period);
        const bank = (s: ShareCharged) => ({ label: 'Open banking', path: `/runners/${s.slug}/bank` });
        const notices: [string, ChatNoticeView][] = [];
        for (const s of charged.shares) {
            if (!s.ownerId) continue;
            if (s.after < 0)
                notices.push([
                    s.ownerId,
                    {
                        icon: '⚠️',
                        title: `Rent share short: ${crew.name}`,
                        lines: [
                            `${s.handle}'s part of ${month}'s rent was ${eb(s.part)}, and their share had ${eb(Math.max(0, s.before))}${s.before < 0 ? ` (it already owed ${eb(-s.before)})` : ''}. It owes ${eb(-s.after)}.`,
                            `The rent went through because other members' credit in ${account} covered it. Paying ${eb(-s.after)} into the share puts that back.`,
                        ],
                        fields: [
                            { name: 'Owes', value: eb(-s.after) },
                            { name: 'Part a month', value: eb(s.part) },
                        ],
                        tone: 'red',
                        link: bank(s),
                    },
                ]);
            else if (s.after > 0)
                notices.push([
                    s.ownerId,
                    {
                        icon: '🛡️',
                        title: `Your rent credit is covering others: ${crew.name}`,
                        lines: [
                            `${s.handle}'s share has ${eb(s.after)} in credit after ${month}'s rent.`,
                            `Some of the crew's shares came up ${eb(charged.owed)} short, and the rent was paid with credit in ${account}, so it holds that much less than the credit in it until they pay in. Your credit stays yours, and goes toward your next rent.`,
                        ],
                        fields: [{ name: 'Your credit', value: eb(s.after) }],
                        tone: 'cyan',
                        link: bank(s),
                    },
                ]);
        }
        for (const [userId, notice] of notices) chats.system(userId, '', [], notice).catch((err) => this.logger.warn(`Couldn't tell ${userId} about ${crew.name}'s rent shares: ${err}`));
    }

    /**
     * Founders set who covers what part of the HQ rent: shares of the rent account (it has to be
     * one other than the primary), a percent, a fixed amount or an even part of what's left each.
     * Only the crew's runners, once each. What each put in before stays theirs; an empty list takes
     * the shares off (and everything in the account is unassigned again).
     *
     * A share with a room name is a room in the HQ, giving the HQ's place on the living table.
     * Who it's for is offered it (a DEADLINE notice) until they move in; someone paying it as a
     * plain share already keeps paying meanwhile. Someone living in a room that goes, or that's
     * given to someone else, moves out (their living is unset, and they're told).
     */
    async setRentShares(user: Me, crewId: string, input: RentSharesInput, now = Date.now()): Promise<CrewHqView> {
        const crew = await this.found(user, crewId);
        const rows = rentSharesInput.parse(input).shares;
        const wanted = rows.flatMap((s) => (s.runnerId ? [s.runnerId] : []));
        if (wanted.some((id) => !crew.members.some((m) => m.id === id))) throw new BadRequestException('Only runners in the crew can have a share of the rent.');
        if (new Set(wanted).size !== wanted.length) throw new BadRequestException('Each runner can only have one share or room.');
        const account = await this.prisma.crewAccount.findFirst({ where: { crewId, closedAt: null, bills: true, primary: false } });
        if (!account) throw new BadRequestException('Make an account the rent one (not the primary) first.');
        const row = await this.prisma.crew.findUniqueOrThrow({ where: { id: crewId }, include: { improvements: true, properties: HQ_ROOMS.properties } });
        if (rows.some((s) => s.room) && !hqHasRooms(row)) throw new BadRequestException("The crew needs an HQ with bedrooms first.");
        const home = await this.prisma.$transaction((tx) => adoptCrew(tx, crewId));
        const beds = (home ? bedroomCount(roomsOf(home)) : 0) + (row.improvements.find((i) => i.key === 'rent-reduction')?.upgrades ?? 0);
        const wants = rows.filter((s) => s.room).length;
        if (home && wants > beds) throw new BadRequestException(`The HQ sleeps ${beds}, and that's ${wants} rooms.`);
        const names = rows.flatMap((s) => (s.room ? [s.room.toLowerCase()] : []));
        if (new Set(names).size !== names.length) throw new BadRequestException('Give each room its own name.');
        const problem = rentSharesProblem(
            hqRent(row, row.improvements, this.rentDiscount(crewId)).due,
            rows.map((s, i) => ({ id: s.id ?? `new:${i}`, mode: s.mode, value: s.value ?? null })),
        );
        if (problem) throw new BadRequestException(problem);

        const { movedOut, offered } = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, crewId);
            const existing = await tx.crewRentShare.findMany({ where: { crewAccountId: account.id }, include: { residents: { select: { id: true } } } });
            if (rows.some((s) => s.id && !existing.some((e) => e.id === s.id))) throw new BadRequestException('Someone else changed the shares. Reload and try again.');
            // Its bedrooms go by the rooms' names
            if (home) {
                const renamed = rows.flatMap((s) => {
                    const from = existing.find((e) => e.id === s.id)?.room?.toLowerCase();
                    return from && s.room && from !== s.room.toLowerCase() ? [{ from, to: s.room }] : [];
                });
                const rooms = roomsOf(home).map((r) => ({ ...r, name: (r.beds && renamed.find((x) => x.from === r.name.toLowerCase())?.to) || r.name }));
                await tx.property.update({ where: { id: home.id }, data: { rooms: json(nameBedrooms(rooms, rows.flatMap((s) => (s.room ? [s.room] : [])))) } });
            }
            const movedOut: string[] = [];
            const offered: string[] = [];
            const moveOut = (ids: string[]) => movedOut.push(...ids);
            // Rooms and shares that go: anyone living in one moves out
            const gone = existing.filter((e) => !rows.some((s) => s.id === e.id));
            for (const e of gone) moveOut(e.residents.map((r) => r.id));
            await tx.crewRentShare.deleteMany({ where: { id: { in: gone.map((e) => e.id) } } });
            // Nobody on the ones that stay for a moment, so a runner can move from one to another
            await tx.crewRentShare.updateMany({ where: { crewAccountId: account.id }, data: { runnerId: null } });
            for (const [position, s] of rows.entries()) {
                const was = existing.find((e) => e.id === s.id);
                const resident = was?.residents[0]?.id ?? null;
                let runnerId = s.runnerId;
                let offeredToId: string | null = null;
                if (s.room) {
                    // Who lives there stays; anyone else is offered it, and pays it meanwhile only if they did already
                    if (resident && resident !== s.runnerId) moveOut(was!.residents.map((r) => r.id));
                    if (s.runnerId && resident !== s.runnerId) {
                        offeredToId = s.runnerId;
                        runnerId = was?.runnerId === s.runnerId ? s.runnerId : null;
                        if (was?.offeredToId !== s.runnerId) offered.push(s.runnerId);
                    }
                } else if (resident) moveOut(was!.residents.map((r) => r.id));
                const data = { room: s.room, runnerId, offeredToId, mode: s.mode, value: s.mode === 'rest' ? null : (s.value ?? null), position };
                if (was) await tx.crewRentShare.update({ where: { id: was.id }, data });
                else await tx.crewRentShare.create({ data: { ...data, crewAccountId: account.id } });
            }
            if (movedOut.length) await tx.runner.updateMany({ where: { id: { in: movedOut }, crewRoom: { crewAccountId: account.id } }, data: { crewRoomId: null, living: null } });
            await tx.runner.updateMany({ where: { id: { in: movedOut }, crewRoomId: null, living: ROOM_LIVING }, data: { living: null } });
            return { movedOut, offered };
        });
        await afterMove(this.prisma, movedOut);
        await this.bank.tellCrews([crewId]);
        await this.tellRooms(crew, offered, movedOut);
        return this.show(user, crewId, now);
    }

    /** A DEADLINE notice to the players of runners offered a room, and of those moved out of one. */
    private async tellRooms(crew: CrewView, offered: string[], movedOut: string[]) {
        if (!this.chats || (!offered.length && !movedOut.length)) return;
        const chats = this.chats;
        const runners = await this.prisma.runner.findMany({ where: { id: { in: [...offered, ...movedOut] }, status: 'active', ownerId: { not: null } }, include: { roomOffers: { where: { account: { crewId: crew.id } } } } });
        for (const r of runners) {
            const room = r.roomOffers[0]?.room;
            const notice: ChatNoticeView = offered.includes(r.id)
                ? {
                      icon: '🛏️',
                      title: `A room at ${crew.name}'s HQ`,
                      lines: [`${crew.name}'s founders offered ${r.handle} ${room ? `"${room}"` : 'a room'} in the HQ. Moving in sets where they live, and its rent is paid through the crew's rent account.`, 'Move in or decline it on their Property card.'],
                      fields: room ? [{ name: 'Room', value: room }] : [],
                      tone: 'cyan',
                      link: { label: 'Open lifestyle', path: `/runners/${r.slug}/downtime#property` },
                  }
                : {
                      icon: '📦',
                      title: `Moved out of ${crew.name}'s HQ`,
                      lines: [`${crew.name}'s founders gave ${r.handle}'s room to someone else, or took it away. Find them somewhere to live on their Property card.`],
                      fields: [],
                      tone: 'red',
                      link: { label: 'Open lifestyle', path: `/runners/${r.slug}/downtime#property` },
                  };
            chats.system(r.ownerId!, '', [], notice).catch((err) => this.logger.warn(`Couldn't tell ${r.ownerId} about a room at ${crew.name}: ${err}`));
        }
    }

    /**
     * A runner offered an HQ room moves in (their player, or an admin): their living becomes the
     * room, which they pay for through its share. Living in another room, they move out of it; a
     * plain share they had in this crew's rent becomes the room (what they put in carries over).
     */
    async moveIn(user: Me, crewId: string, roomId: string, runnerId: string): Promise<RunnerHqPerks> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner || (!user.isAdmin && runner.ownerId !== user.id)) throw new NotFoundException('No such runner.');
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        const crew = await this.prisma.crew.findUnique({ where: { id: crewId }, select: { ...HQ_ROOMS, members: { where: { runnerId }, select: { runnerId: true } } } });
        if (!crew?.members.length) throw new BadRequestException(`${runner.handle} isn't in that crew.`);
        if (!hqHasRooms(crew)) throw new BadRequestException("The crew has no HQ with bedrooms now.");
        const lets = await this.prisma.runnerRoom.findMany({ where: { OR: [{ hostId: runnerId }, { tenantId: runnerId }] }, include: { host: true } });
        if (lets.some((r) => r.hostId === runnerId)) throw new BadRequestException(`${runner.handle} lets rooms in their own place. Take back the offers and see the tenants out first, or hand the place over.`);
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, crewId);
            const room = await tx.crewRentShare.findFirst({ where: { id: roomId, room: { not: null }, account: { crewId, closedAt: null } } });
            if (!room || room.offeredToId !== runnerId) throw new BadRequestException("That room isn't offered to them now.");
            // Out of the room they're in now (in this crew or another): it's empty again
            if (runner.crewRoomId && runner.crewRoomId !== room.id) await tx.crewRentShare.updateMany({ where: { id: runner.crewRoomId, runnerId }, data: { runnerId: null } });
            // A plain share (or another room they pay) in this rent account folds into the room
            await tx.crewRentShare.deleteMany({ where: { crewAccountId: room.crewAccountId, runnerId, id: { not: room.id }, room: null } });
            await tx.crewRentShare.updateMany({ where: { crewAccountId: room.crewAccountId, runnerId, id: { not: room.id } }, data: { runnerId: null } });
            await tx.crewRentShare.update({ where: { id: room.id }, data: { runnerId, offeredToId: null } });
            await tx.runner.update({ where: { id: runnerId }, data: { living: ROOM_LIVING, crewRoomId: room.id, crewHomeId: null } });
            // Anywhere else they lived is left: a room at someone's place, or their own (one they own stays theirs)
            await tx.runnerRoom.deleteMany({ where: { tenantId: runnerId } });
            await adoptRunner(tx, runnerId);
        });
        // The first time they live anywhere, their months start
        if (!runner.downtimeGrantedFor && runner.ownerId) {
            const updated = await this.prisma.runner.update({ where: { id: runnerId }, data: { downtimeGrantedFor: await this.downtime.startMonth(runner.ownerId) } });
            await this.downtime.startFirstMonth(updated);
        }
        await afterMove(this.prisma, [runnerId]);
        for (const r of lets) {
            const notice: ChatNoticeView = { icon: '📦', title: `${runner.handle} moved out`, lines: [`${runner.handle} moved out of ${r.name}. It's free to offer again.`], fields: [], tone: 'cyan', link: null };
            if (r.host.ownerId && r.host.ownerId !== user.id) this.chats?.system(r.host.ownerId, '', [], notice).catch((err) => this.logger.warn(`Couldn't tell ${r.host.ownerId} about their room: ${err}`));
        }
        await this.bank.tellCrews([crewId]);
        return this.perks(user, runnerId);
    }

    /** No to an HQ room offered to a runner: it stays as it was, without the offer. */
    async declineRoom(user: Me, crewId: string, roomId: string, runnerId: string): Promise<RunnerHqPerks> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner || (!user.isAdmin && runner.ownerId !== user.id)) throw new NotFoundException('No such runner.');
        const { count } = await this.prisma.crewRentShare.updateMany({ where: { id: roomId, offeredToId: runnerId, account: { crewId } }, data: { offeredToId: null } });
        if (!count) throw new BadRequestException("That room isn't offered to them now.");
        await this.bank.tellCrews([crewId]);
        return this.perks(user, runnerId);
    }

    /**
     * Where money put into a crew account counts: in the rent account, the runner's share if they
     * have one there (`share`: they have to). A member who isn't a founder only picks an account
     * shown to them, or the rent account if they have a share in it.
     */
    private async into(user: Me, crew: CrewView, into: { id: string; name: string; shown: boolean }, runnerId: string, picked: boolean, share: boolean): Promise<string | null> {
        const has = await this.bank.shareIn(this.prisma, into.id, runnerId);
        if (share && !has) throw new BadRequestException(`That isn't a share of ${crew.name}'s rent you have.`);
        if (picked && !has && !into.shown && !canManageCrew(user, crew)) throw new BadRequestException("That isn't one of the crew's open accounts.");
        return has ? runnerId : null;
    }

    /**
     * Inside the account's lock: money out of the rent account while it has shares comes out of
     * the share picked (null: the unassigned money), which can't go below nothing. No amount: only
     * that the share's there, for money in. What to tag the entry with.
     */
    private async outOfShare(tx: Tx, account: { id: string; name: string; bills: boolean; primary: boolean }, amount: number | null, pick: string | null): Promise<string | null> {
        await this.bank.lockCrewAccount(tx, account.id);
        if (!(await this.bank.hasShares(tx, account))) {
            if (pick) throw new BadRequestException(`${account.name} has no rent shares.`);
            return null;
        }
        const share = pick ? await tx.crewRentShare.findUnique({ where: { crewAccountId_runnerId: { crewAccountId: account.id, runnerId: pick } }, include: { runner: { select: { handle: true } } } }) : null;
        if (pick && !share) throw new BadRequestException("That runner doesn't have a share of the rent.");
        if (amount === null) return pick;
        const has = await this.bank.shareBalance(tx, account.id, pick);
        if (has < amount) throw new BadRequestException(share ? `${share.runner?.handle}'s share has ${eb(Math.max(0, has))}.` : `${account.name} has ${eb(Math.max(0, has))} that's no one's share.`);
        return pick;
    }

    /**
     * A member (not a founder) takes money out only of an account shown to them with a weekly
     * limit, up to what's left of it, and never out of the rent account while it has shares (money
     * only goes into a share). Takes the account's lock, so two at once can't both pass.
     */
    private async memberTake(tx: Tx, user: Me, account: { id: string; name: string; bills: boolean; primary: boolean; shown: boolean; memberLimit: number | null }, amount: number) {
        await this.bank.lockCrewAccount(tx, account.id);
        if (!account.shown) throw new BadRequestException("That isn't one of the crew's open accounts.");
        if (await this.bank.hasShares(tx, account)) throw new ForbiddenException(`Money only goes into the rent shares in ${account.name}: founders take it out.`);
        if (account.memberLimit === null) throw new ForbiddenException(`Members can't take money out of ${account.name}.`);
        const taken = (await this.bank.takenThisWeek(user.id, [account.id], Date.now(), tx)).get(account.id) ?? 0;
        const left = Math.max(0, account.memberLimit - taken);
        if (amount > left) throw new BadRequestException(left ? `You can take out ${eb(left)} more this week.` : `You've taken out this week's ${eb(account.memberLimit)} from ${account.name}.`);
    }

    private async found(user: Me, crewId: string): Promise<CrewView> {
        const crew = await this.crews.get(crewId);
        if (!canManageCrew(user, crew)) throw new ForbiddenException(`Only the ${crew.ranks[0]} rank runs the HQ.`);
        return crew;
    }

    private async keep(user: Me, crewId: string): Promise<CrewView> {
        const crew = await this.crews.get(crewId);
        if (!canKeepInventory(user, crew)) throw new ForbiddenException(`Only the ${crew.ranks[0]}${crew.inventoryRank ? ` and ${crew.inventoryRank}` : ''} rank${crew.inventoryRank ? 's look' : ' looks'} after the HQ.`);
        return crew;
    }

    /** A runner of the user's (any, for admins) in the crew, active, and the Improvement they're using. */
    private async member(user: Me, crewId: string, runnerId: string, key: ImprovementKey) {
        const crew = await this.crews.get(crewId);
        const card = crew.members.find((m) => m.id === runnerId);
        if (!card) throw new BadRequestException("That runner isn't in the crew.");
        if (!user.isAdmin && card.ownerId !== user.id) throw new ForbiddenException();
        if (card.status !== 'active') throw new BadRequestException(`${card.handle} is ${card.status}.`);
        const improvement = await this.prisma.crewImprovement.findUnique({ where: { crewId_key: { crewId, key } } });
        if (!improvement) throw new BadRequestException(`The HQ doesn't have a ${improvementRule(key)!.name}.`);
        const runner = await this.prisma.runner.findUniqueOrThrow({ where: { id: runnerId } });
        return { crew, runner, improvement };
    }

    private async lock(tx: Tx, crewId: string) {
        await tx.$queryRaw`SELECT id FROM crews WHERE id = ${crewId}::uuid FOR UPDATE`;
    }

    private async row(crewId: string): Promise<HqRow> {
        const row = await this.prisma.crew.findUnique({ where: { id: crewId }, include: HQ_INCLUDE });
        if (!row) throw new NotFoundException('No such crew.');
        return { ...row, accounts: (await this.bank.crewAccountViews([crewId])).get(crewId) ?? [] };
    }

    /**
     * The HQ as this player sees it: founders and admins every account, all the rent shares and
     * the unassigned money; members the accounts shown to them (with what they can still take out
     * this week), their money, and their own runners' shares.
     */
    private async show(user: Me, crewId: string, now: number, row?: HqRow): Promise<CrewHqView> {
        const [crew, c, shares] = await Promise.all([this.crews.get(crewId), row ?? this.row(crewId), this.bank.rentShares([crewId])]);
        const state = shares.get(crewId);
        const view = this.toView(c, now);
        if (canManageCrew(user, crew)) {
            const [income, pins] = await Promise.all([
                this.prisma.crewIncomeSplit.findMany({ where: { crewId, account: { closedAt: null, primary: false } }, orderBy: [{ position: 'asc' }, { id: 'asc' }] }),
                this.prisma.crewAccountPin.findMany({ where: { userId: user.id, account: { crewId } }, select: { crewAccountId: true } }),
            ]);
            const pinned = new Set(pins.map((p) => p.crewAccountId));
            return {
                ...view,
                accounts: view.accounts.map((a) => ({ ...a, pinned: pinned.has(a.id) })),
                shares: state?.rows.map(shareView(state.owed)) ?? [],
                unassigned: state?.unassigned ?? 0,
                income: { priority: income.filter((r) => r.kind === 'priority').map((r) => r.crewAccountId), splits: income.filter((r) => r.kind === 'percent' && r.percent).map((r) => ({ accountId: r.crewAccountId, percent: r.percent! })) },
            };
        }
        const mine = new Set(crew.members.filter((m) => m.ownerId === user.id).map((m) => m.id));
        // Nothing comes out of the rent account while it has shares, whatever its limit
        const sharesIn = state?.shares.length ? state.account.id : null;
        const accounts = c.accounts.filter((a) => a.shown).map((a) => (a.id === sharesIn ? { ...a, memberLimit: null } : a));
        const ids = accounts.map((a) => a.id);
        const [taken, entries] = await Promise.all([
            this.bank.takenThisWeek(user.id, accounts.filter((a) => a.memberLimit !== null).map((a) => a.id)),
            this.prisma.crewFundEntry.findMany({ where: { crewId, accountId: { in: ids } }, include: { account: { select: { name: true } } }, orderBy: [{ createdAt: 'desc' }, { seq: 'desc' }], take: 20 }),
        ]);
        return {
            ...view,
            fund: { balance: accounts.reduce((sum, a) => sum + a.balance, 0), entries: entries.map(fundEntry) },
            accounts: accounts.map((a) => ({ ...a, memberLeft: a.memberLimit === null ? null : Math.max(0, a.memberLimit - (taken.get(a.id) ?? 0)) })),
            shares: state?.rows.filter((s) => (s.runner && mine.has(s.runner.id)) || (s.offeredTo && mine.has(s.offeredTo.id))).map(shareView(state.owed)) ?? [],
            unassigned: 0,
            income: { priority: [], splits: [] },
        };
    }

    /** Everything, as founders see it (see show). */
    private toView(c: HqRow, now: number): CrewHqView {
        const place = { living: c.hqLiving, customRent: c.hqRent, customBeds: c.hqBeds, customParking: c.hqParking };
        const rent = hqRent(c, c.improvements, this.rentDiscount(c.id));
        const reduction = c.improvements.find((i) => i.key === 'rent-reduction');
        const beds = baseBeds(place);
        const spaces = hqSpaces(place, c.homes, c.hqSpaces);
        const month = rentMonth(now);
        return {
            name: c.hqName,
            location: c.hqLocation,
            description: c.hqDescription,
            living: c.hqLiving,
            customRent: c.hqRent,
            customBeds: c.hqBeds,
            customParking: c.hqParking,
            owned: c.hqOwned,
            otherRent: c.hqOtherRent,
            gives: roomGives(c.hqLiving, c.hqGives),
            imageId: c.hqImageId,
            rent,
            beds: beds === null ? null : beds + (reduction?.upgrades ?? 0),
            parking: spaces && spaceCount(spaces),
            rentMonth: month,
            rentPaid: rent.due <= 0 || c.rentPayments.some((p) => p.period === month) || !rentStarted(c.rentFrom, month),
            rentFrom: c.rentFrom,
            payments: c.rentPayments.map((p) => ({ period: p.period, amount: p.amount, by: p.byName, at: p.createdAt.getTime() })),
            fund: { balance: c.accounts.reduce((sum, a) => sum + a.balance, 0), entries: c.fundEntries.map(fundEntry) },
            accounts: c.accounts,
            shares: [],
            unassigned: 0,
            income: { priority: [], splits: [] },
            improvements: c.improvements
                .filter((i) => (IMPROVEMENT_KEYS as readonly string[]).includes(i.key))
                .map((i) => ({ key: i.key as ImprovementKey, upgrades: i.upgrades, imageId: i.imageId, note: i.note, lost: i.lost, roomId: i.roomId, at: i.createdAt.getTime() })),
            homes: c.homes.map((h) => ({ id: h.id, living: h.living, paid: h.paid, claimedBy: h.runners.map(toCard), by: h.byName })),
            vehicles: c.vehicles.map(toVehicle),
            prisoners: c.prisoners.map((p) => ({ id: p.id, name: p.name, note: p.note, since: p.since.getTime() })),
            practices: c.practices.map((p) => ({ runner: toCard(p.runner), skills: stringList(p.skills), at: p.createdAt.getTime() })),
            projects: c.projects.map((p) => ({ id: p.id, runner: toCard(p.runner), name: p.name, weeks: p.weeks, at: p.createdAt.getTime() })),
        };
    }
}
