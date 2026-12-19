import type { Prisma } from '@prisma/client';
import { familyNow } from '../shared/motorpool';
import type { Db } from '../prisma/prisma.service';
import { stringList } from '../prisma/json';
import { CREW_LIVING, CUSTOM_LIVING, type CustomLiving, LIVING, ROOM_LIVING } from '../shared/downtime';
import { baseParking, hqOwnSpaces, hqSpaces } from '../shared/hq';
import { park, type Parked, placeSpaces, savedSpaces, spaceCount, type Spaces } from '../shared/parking';
import type { VehicleView } from '../shared/schemas';
import { vehicleStats } from '../shared/vehicle-models';
import { VEHICLE_TYPES, type VehicleType } from '../shared/vehicles';

// Reading vehicles and parking, on their own so the HQ's and the runners' services can use them
// without depending on the garage's.

export const VEHICLE_INCLUDE = { photos: { orderBy: { position: 'asc' } } } as const satisfies Prisma.VehicleInclude;
/** The Garage's own first, then as they came */
export const VEHICLE_ORDER = [{ garage: 'desc' }, { createdAt: 'asc' }] as const satisfies Prisma.VehicleOrderByWithRelationInput[];
type VehicleRow = Prisma.VehicleGetPayload<{ include: typeof VEHICLE_INCLUDE }>;

const typeOf = (type: string): VehicleType => ((VEHICLE_TYPES as readonly string[]).includes(type) ? (type as VehicleType) : 'land');
/** Its type, or the book model's when nobody's said */
const categoryOf = (v: { name: string; category: string }) => v.category || vehicleStats(v.name)?.category || '';

export const toVehicle = (v: VehicleRow): VehicleView => ({
    id: v.id,
    name: v.name,
    category: categoryOf(v),
    nickname: v.nickname,
    upgrades: stringList(v.upgrades),
    note: v.note,
    type: typeOf(v.type),
    sdp: v.sdp,
    sp: v.sp,
    seats: v.seats ?? vehicleStats(v.name)?.seats ?? null,
    combatSpeed: v.combatSpeed,
    topSpeed: v.topSpeed,
    photos: v.photos.map((p) => p.imageId),
    garage: v.garage,
    family: v.family ? familyNow(v.familyState, v.familyReady) : null,
    by: v.byName,
    at: v.updatedAt.getTime(),
});

/** Runners living in a crew's HQ: in a room of it, or in accommodation installed there. */
export const livesInHq = (crewId: string) =>
    ({
        status: 'active',
        OR: [
            { living: CREW_LIVING, crewHome: { crewId } },
            { living: ROOM_LIVING, crewRoom: { account: { crewId } } },
        ],
    }) satisfies Prisma.RunnerWhereInput;

/** What parking goes by */
/** Family Vehicles take a space only while they're out with their Nomad */
const PARKS = { NOT: { family: true, familyState: { not: 'out' } } } as const satisfies Prisma.VehicleWhereInput;
const PARKED = { id: true, name: true, category: true, type: true, crewId: true } as const satisfies Prisma.VehicleSelect;
const toParked = (v: { id: string; name: string; category: string; type: string }): Parked => ({ id: v.id, type: typeOf(v.type), category: categoryOf(v) });

/** Somewhere to park, and what's parked there. */
export interface Parking {
    /** A crew's HQ, or null for a runner's own place */
    hq: { id: string; slug: string; name: string } | null;
    /** Null when nobody's said how many spaces there are */
    parking: number | null;
    used: number;
    /** The spaces by what they're for, and how many of each are taken */
    spaces: (Spaces & { taken: number })[];
    /** Vehicles without a space they fit in */
    out: string[];
    /** The place's own spaces as they were set, or null when they're its number of them for any vehicle */
    set: Spaces[] | null;
    /** That number */
    number: number | null;
}

function parkingIn(hq: Parking['hq'], spaces: Spaces[] | null, set: Spaces[] | null, number: number | null, vehicles: Parked[]): Parking {
    const { taken, out } = park(spaces ?? [], vehicles);
    return { hq, parking: spaces && spaceCount(spaces), used: vehicles.length, spaces: (spaces ?? []).map((s, i) => ({ ...s, taken: taken[i] })), out: spaces ? out : [], set, number };
}

const HQ = { id: true, slug: true, name: true, hqLiving: true, hqRent: true, hqBeds: true, hqParking: true, hqSpaces: true, homes: { select: { living: true } } } as const satisfies Prisma.CrewSelect;

/** A crew's HQ's parking, and how much of it is taken: its own vehicles, then those of the runners living there. */
export async function crewParking(db: Db, crewId: string): Promise<Parking> {
    const [crew, vehicles] = await Promise.all([
        db.crew.findUniqueOrThrow({ where: { id: crewId }, select: HQ }),
        db.vehicle.findMany({ where: { OR: [{ crewId }, { runner: livesInHq(crewId) }], ...PARKS }, select: PARKED, orderBy: [...VEHICLE_ORDER] }),
    ]);
    const { id, slug, name } = crew;
    const place = { living: crew.hqLiving, customRent: crew.hqRent, customBeds: crew.hqBeds, customParking: crew.hqParking };
    const own = [...vehicles.filter((v) => v.crewId), ...vehicles.filter((v) => !v.crewId)];
    return parkingIn({ id, slug, name }, hqSpaces(place, crew.homes, crew.hqSpaces), hqOwnSpaces(place, crew.hqSpaces), baseParking(place), own.map(toParked));
}

/**
 * Where a runner parks: their own place's spaces, or the HQ's, shared with the crew, when they
 * live in one. `mine`: how many vehicles they have themselves.
 */
export async function runnerParking(
    db: Db,
    runner: { id: string; living: string | null; customLiving: Prisma.JsonValue; parkingSpaces: Prisma.JsonValue; crewHomeId: string | null; crewRoomId: string | null },
): Promise<Parking & { mine: number }> {
    const [vehicles, home, room] = await Promise.all([
        db.vehicle.findMany({ where: { runnerId: runner.id, ...PARKS }, select: PARKED, orderBy: [...VEHICLE_ORDER] }),
        runner.living === CREW_LIVING && runner.crewHomeId ? db.crewHome.findUnique({ where: { id: runner.crewHomeId }, select: { crewId: true } }) : null,
        runner.living === ROOM_LIVING && runner.crewRoomId ? db.crewRentShare.findUnique({ where: { id: runner.crewRoomId }, select: { account: { select: { crewId: true } } } }) : null,
    ]);
    const crewId = home?.crewId ?? room?.account.crewId;
    const mine = vehicles.length;
    if (crewId) {
        // The rest of what's there is the crew's business
        const there = await crewParking(db, crewId);
        return { ...there, out: there.out.filter((id) => vehicles.some((v) => v.id === id)), set: null, mine };
    }
    const own = runner.living === CUSTOM_LIVING ? (runner.customLiving as unknown as CustomLiving | null)?.parking : LIVING.find((l) => l.key === runner.living)?.parking;
    const number = own ?? 0;
    const set = savedSpaces(runner.parkingSpaces, runner.living, number);
    return { ...parkingIn(null, placeSpaces(set, number), set, number, vehicles.map(toParked)), mine };
}
