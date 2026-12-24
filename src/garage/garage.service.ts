import { stringList } from '../prisma/json';
import { checkVehicleHome, pullParking } from '../properties/homes';
import { inVehicle, SHARED_LIVING, VEHICLE_HOME } from '../shared/downtime';
import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, type OnApplicationBootstrap, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ChatsService } from '../chats/chats.service';
import { config } from '../config';
import { CrewsService } from '../crews/crews.service';
import { MembersService } from '../discord/members.service';
import { FilesService } from '../files/files.service';
import { toCard } from '../gigs/gigs.service';
import { carryContainers, emptyVehicle, stockVehicle } from '../inventory/containers';
import { LibraryService } from '../library/library.service';
import { checkCount } from '../limits';
import { PrismaService } from '../prisma/prisma.service';
import type { FileOwner } from '../shared/files';
import { baseParking } from '../shared/hq';
import { spacesFor, type SpacesInput } from '../shared/parking';
import { canKeepInventory, canSeeInventory } from '../shared/permissions';
import type { ChatNoticeView, GarageView, Me, VehicleInput } from '../shared/schemas';
import { GARAGE_TYPE } from '../shared/vehicles';
import { crewParking, endRent, livesInHq, rentedNow, runnerParking, toVehicle, VEHICLE_INCLUDE, VEHICLE_ORDER } from './vehicles';

const whose = (o: FileOwner) => (o.kind === 'crews' ? { crewId: o.id, runnerId: null } : { crewId: null, runnerId: o.id });
const photoRows = (imageIds: string[]) => imageIds.map((imageId, position) => ({ imageId, position }));
/** Upgrades through Moto are ones fitted, to a Family Vehicle (Core p. 161). Not said: as they were */
const viaMoto = (v: Pick<VehicleInput, 'upgrades' | 'motoUpgrades' | 'family'>, before: string[] = []) => (v.family ? (v.motoUpgrades ?? before).filter((u) => v.upgrades.includes(u)) : []);

const gone = (o: FileOwner) => new NotFoundException(o.kind === 'crews' ? "That vehicle isn't the crew's any more." : "That vehicle isn't theirs any more.");

/** Whose garage it is, as the one asking has it. */
interface Garage {
    owner: FileOwner;
    name: string;
    slug: string;
    /** The player behind a runner's. Null for crews */
    playerId: string | null;
    canKeep: boolean;
}

/**
 * The vehicles crews and runners keep, and where they're parked. A crew's players see its own; the
 * inventory's keepers look after them. A runner's are their player's. Runners living in an HQ park
 * in its spaces, so the crew sees those vehicles there, without their notes. A vehicle can go from
 * a runner to a crew they're in and back, with what's on its onboard Agent and NET Architecture,
 * and what's kept in it.
 */
@Injectable()
export class GarageService implements OnApplicationBootstrap {
    private readonly logger = new Logger(GarageService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly crews: CrewsService,
        private readonly library: LibraryService,
        private readonly files: FilesService,
        private readonly members: MembersService,
        @Optional() private readonly chats?: ChatsService,
    ) {}

    /** Vehicles from before they had somewhere to keep things get it. Those that have theirs are left alone. */
    async onApplicationBootstrap() {
        const vehicles = await this.prisma.vehicle.findMany({ select: { id: true, name: true } });
        // One that can't be done doesn't stop the board starting: it's done next time, or when it's saved
        for (const v of vehicles) await this.prisma.$transaction((tx) => stockVehicle(tx, v.id)).catch((err: unknown) => this.logger.error(`Couldn't give ${v.name} its containers: ${err}`));
    }

    async show(user: Me, owner: FileOwner): Promise<GarageView> {
        const garage = await this.garage(user, owner);
        const crew = owner.kind === 'crews';
        const runner = crew ? null : await this.prisma.runner.findUniqueOrThrow({ where: { id: owner.id } });
        const [rows, { hq, parking, used, spaces, out, set, number }, residents] = await Promise.all([
            this.prisma.vehicle.findMany({ where: whose(owner), include: VEHICLE_INCLUDE, orderBy: [...VEHICLE_ORDER] }),
            runner ? runnerParking(this.prisma, runner) : crewParking(this.prisma, owner.id),
            crew ? this.prisma.runner.findMany({ where: { ...livesInHq(owner.id), vehicles: { some: {} } }, include: { vehicles: { include: VEHICLE_INCLUDE, orderBy: [...VEHICLE_ORDER] } }, orderBy: { handle: 'asc' } }) : [],
        ]);
        return {
            parking,
            used,
            spaces,
            out,
            own: { set, number, canSet: garage.canKeep && (crew || !hq) },
            hq: crew ? null : hq,
            canKeep: garage.canKeep,
            vehicles: rows.map(toVehicle),
            home: runner?.homeVehicleId && inVehicle(runner.living) ? { vehicleId: runner.homeVehicleId, living: runner.living! } : null,
            // Their notes are between them and their player. What they keep somewhere else isn't there
            residents: residents.map((r) => ({ runner: toCard(r), vehicles: r.vehicles.filter((v) => !v.street && !rentedNow(v)).map((v) => ({ ...toVehicle(v), note: '' })) })).filter((r) => r.vehicles.length > 0),
        };
    }

    /** Says what the place's spaces are for, and how many there are. Null: its own number of them, for any vehicle. */
    async setSpaces(user: Me, owner: FileOwner, { spaces }: SpacesInput): Promise<GarageView> {
        await this.keep(user, owner);
        if (owner.kind === 'crews') {
            const { hqLiving: living, hqRent: customRent, hqBeds: customBeds, hqParking: customParking } = await this.prisma.crew.findUniqueOrThrow({ where: { id: owner.id } });
            await this.prisma.crew.update({ where: { id: owner.id }, data: { hqSpaces: spaces ? { for: spacesFor(living, baseParking({ living, customRent, customBeds, customParking })), spaces } : Prisma.DbNull } });
        } else {
            const runner = await this.prisma.runner.findUniqueOrThrow({ where: { id: owner.id } });
            const { hq, number } = await runnerParking(this.prisma, runner);
            if (runner.living === SHARED_LIVING) throw new BadRequestException(`${runner.handle} parks at someone else's place. Its spaces are theirs to change.`);
            if (hq) throw new BadRequestException(`${runner.handle} parks at ${hq.name}'s HQ. Its spaces are the crew's to change.`);
            await this.prisma.runner.update({ where: { id: owner.id }, data: { parkingSpaces: spaces ? { for: spacesFor(runner.living, number), spaces } : Prisma.DbNull } });
        }
        await this.prisma.$transaction((tx) => pullParking(tx, owner));
        return this.show(user, owner);
    }

    async add(user: Me, owner: FileOwner, input: VehicleInput): Promise<GarageView> {
        await this.keep(user, owner);
        const { photoIds, ...fields } = input;
        await this.checkPhotos(photoIds, []);
        if (!user.isAdmin) await this.roomFor(owner);
        await this.prisma.$transaction(async (tx) => {
            const { id } = await tx.vehicle.create({ data: { ...whose(owner), ...fields, motoUpgrades: viaMoto(input), byName: user.name, photos: { create: photoRows(photoIds) } } });
            await stockVehicle(tx, id);
        });
        await this.library.refreshUsage(photoIds);
        return this.show(user, owner);
    }

    /** The Garage's groundcar stays a Compact Groundcar; which model it is, and everything else, can change. */
    async save(user: Me, owner: FileOwner, vehicleId: string, input: VehicleInput): Promise<GarageView> {
        await this.keep(user, owner);
        const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, ...whose(owner) }, include: VEHICLE_INCLUDE });
        if (!vehicle) throw gone(owner);
        const { photoIds, ...fields } = input;
        const had = vehicle.photos.map((p) => p.imageId);
        await this.checkPhotos(photoIds, had);
        await this.prisma.$transaction(async (tx) => {
            await tx.vehicle.update({
                where: { id: vehicleId },
                data: { ...fields, motoUpgrades: viaMoto(input, stringList(vehicle.motoUpgrades)), ...(!fields.family && { familyState: 'home', familyReady: null }), category: vehicle.garage ? GARAGE_TYPE : input.category, byName: user.name, photos: { deleteMany: {}, create: photoRows(photoIds) } },
            });
            await stockVehicle(tx, vehicleId);
        });
        await this.library.refreshUsage([...photoIds, ...had]);
        await this.checkHome(user, owner);
        return this.show(user, owner);
    }

    async remove(user: Me, owner: FileOwner, vehicleId: string): Promise<GarageView> {
        await this.keep(user, owner);
        const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, ...whose(owner) }, include: VEHICLE_INCLUDE });
        if (vehicle?.garage) throw this.stays("If it's destroyed beyond repair, say so on the Garage.");
        if (vehicle) {
            await this.prisma.$transaction(async (tx) => {
                await endRent(tx, vehicle);
                await emptyVehicle(tx, vehicleId);
                await tx.vehicle.delete({ where: { id: vehicleId } });
            });
            await this.library.refreshUsage(vehicle.photos.map((p) => p.imageId));
            await this.checkHome(user, owner);
        }
        return this.show(user, owner);
    }

    /**
     * Hands a vehicle to a crew its runner is in, or to one of the crew's runners. What's on it
     * goes too: files on its onboard Agent, its NET Architecture, which becomes the player's own,
     * and its containers (src/inventory/containers.ts).
     */
    async give(user: Me, owner: FileOwner, vehicleId: string, to: FileOwner): Promise<GarageView> {
        const from = await this.keep(user, owner);
        if (to.kind === owner.kind) throw new BadRequestException('A vehicle goes from a runner to their crew, or from a crew to one of its runners.');
        const [crewId, runnerId] = owner.kind === 'crews' ? [owner.id, to.id] : [to.id, owner.id];
        const member = await this.prisma.crewMember.findUnique({ where: { crewId_runnerId: { crewId, runnerId } }, include: { runner: true, crew: { select: { name: true, slug: true } } } });
        if (!member) throw new BadRequestException(to.kind === 'crews' ? `${from.name} isn't in that crew.` : `They aren't in ${from.name}.`);
        const { runner, crew } = member;
        // An NPC has no player to keep it
        if (!runner.ownerId) throw new BadRequestException(`${runner.handle} has no player to keep it.`);
        if (to.kind === 'runners' && runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        if (!user.isAdmin) await this.roomFor(to);
        const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, ...whose(owner) }, include: { net: { select: { id: true, name: true } } } });
        if (!vehicle) throw gone(owner);
        if (vehicle.garage) throw this.stays("It can't be given away.");
        const called = vehicle.nickname || vehicle.name;
        const giving = owner.kind === 'crews' ? await this.crews.get(owner.id) : null;
        await this.prisma.$transaction(async (tx) => {
            await this.files.carry(tx, user, owner, to, vehicleId, vehicle.net?.id ?? null);
            await carryContainers(tx, user, { id: vehicleId, called }, owner, to, giving);
            if (vehicle.net) {
                await tx.netArchitecture.updateMany({
                    where: { id: vehicle.net.id },
                    data: { crewId: null, vehicleId: null, kind: 'personal', ownerId: runner.ownerId, ownerName: runner.ownerId && this.members.member(runner.ownerId).name, name: vehicle.net.name || called },
                });
            }
            await endRent(tx, vehicle);
            // updateMany: it doesn't say whose the row was or is, so the pages of both refresh (live/changes.ts)
            await tx.vehicle.updateMany({ where: { id: vehicleId }, data: { ...whose(to), street: false, byName: user.name } });
            // For any they couldn't take along
            await stockVehicle(tx, vehicleId);
        });
        this.say(user, to.kind === 'crews' ? { crewId } : { playerId: runner.ownerId }, {
            icon: '🚗',
            title: to.kind === 'crews' ? `${runner.handle} gave the crew a vehicle` : `${crew.name} gave ${runner.handle} a vehicle`,
            lines: [`**${called}**`],
            fields: [],
            tone: 'cyan',
            link: { label: to.kind === 'crews' ? 'Open the garage' : 'Open vehicles', path: `/${to.kind}/${to.kind === 'crews' ? `${crew.slug}/garage` : `${runner.slug}/vehicles`}` },
        });
        await this.checkHome(user, owner);
        return this.show(user, owner);
    }

    /** Someone living in a vehicle that's gone, or isn't fit for it now, is somewhere else (checkVehicleHome), and told */
    private async checkHome(user: Me, owner: FileOwner) {
        const now = owner.kind === 'runners' ? await checkVehicleHome(this.prisma, owner.id) : null;
        if (!now) return;
        const r = await this.prisma.runner.findUniqueOrThrow({ where: { id: owner.id } });
        this.say(user, { playerId: r.ownerId }, {
            icon: '📦',
            title: now.living === VEHICLE_HOME ? `${r.handle} lives in ${now.vehicle} now` : now.vehicle ? `${r.handle} is homeless, in ${now.vehicle}` : `${r.handle} is on the streets`,
            lines: ["The vehicle they were living in is gone, or isn't fit for it now."],
            fields: [],
            tone: now.living === VEHICLE_HOME ? 'cyan' : 'red',
            link: { label: 'Open lifestyle', path: `/runners/${r.slug}/downtime#property` },
        });
    }

    private say(user: Me, to: { crewId?: string; playerId?: string | null }, notice: ChatNoticeView) {
        const said = to.crewId ? this.chats?.announce(to.crewId, notice) : to.playerId && to.playerId !== user.id ? this.chats?.system(to.playerId, '', [], notice) : null;
        said?.catch((err: unknown) => this.logger.warn(`Couldn't tell anyone about a vehicle: ${err}`));
    }

    private stays(then: string) {
        return new BadRequestException(`The Garage's groundcar stays with the Garage. ${then}`);
    }

    private async roomFor(owner: FileOwner) {
        checkCount(await this.prisma.vehicle.count({ where: whose(owner) }), config.MAX_VEHICLES, `${config.MAX_VEHICLES} vehicles at most.`);
    }

    /** New pictures have to be uploads that are still there. */
    private async checkPhotos(photoIds: string[], had: string[]) {
        for (const id of photoIds) if (!had.includes(id) && !(await this.library.exists(id))) throw new BadRequestException('A picture is gone. Upload it again.');
    }

    private async keep(user: Me, owner: FileOwner): Promise<Garage> {
        const garage = await this.garage(user, owner);
        if (!garage.canKeep) throw new ForbiddenException("Only whoever sets up the crew's inventory can change its vehicles.");
        return garage;
    }

    private async garage(user: Me, owner: FileOwner): Promise<Garage> {
        if (owner.kind === 'crews') {
            const crew = await this.crews.get(owner.id);
            if (!canSeeInventory(user, crew)) throw new ForbiddenException("Only the crew can see what's in its garage.");
            return { owner, name: crew.name, slug: crew.slug, playerId: null, canKeep: canKeepInventory(user, crew) };
        }
        const runner = await this.prisma.runner.findUnique({ where: { id: owner.id }, select: { handle: true, slug: true, ownerId: true } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException(`Only ${runner.handle}'s player can see their vehicles.`);
        return { owner, name: runner.handle, slug: runner.slug, playerId: runner.ownerId, canKeep: true };
    }
}
