import type { Prisma } from '@prisma/client';
import { familyNow } from '../shared/motorpool';
import type { Db } from '../prisma/prisma.service';
import { isRentedKind, type RentedView } from '../shared/rented-parking';
import { stringList } from '../prisma/json';
import { CREW_LIVING, CUSTOM_LIVING, type CustomLiving, inVehicle, LIVING, ROOM_LIVING, SHARED_LIVING } from '../shared/downtime';
import { baseParking, hqOwnSpaces, hqSpaces } from '../shared/hq';
import { addSpaces, type Filled, type Parked, parkWith, type ParkingSpot, placeSpaces, savedSpaces, spaceCount, type Spaces } from '../shared/parking';
import type { VehicleView } from '../shared/schemas';
import { vehicleStats } from '../shared/vehicle-models';
import { VEHICLE_TYPES, type VehicleType } from '../shared/vehicles';

// Reading vehicles and parking, on their own so the HQ's and the runners' services can use them
// without depending on the garage's.

export const VEHICLE_INCLUDE = { photos: { orderBy: { position: 'asc' } }, parkingSub: { select: { cost: true } } } as const satisfies Prisma.VehicleInclude;
/** The Garage's own first, then as they came */
export const VEHICLE_ORDER = [{ garage: 'desc' }, { createdAt: 'asc' }] as const satisfies Prisma.VehicleOrderByWithRelationInput[];
type VehicleRow = Prisma.VehicleGetPayload<{ include: typeof VEHICLE_INCLUDE }>;

export const typeOf = (type: string): VehicleType => ((VEHICLE_TYPES as readonly string[]).includes(type) ? (type as VehicleType) : 'land');
/** Its type, or the book model's when nobody's said */
export const categoryOf = (v: { name: string; category: string }) => v.category || vehicleStats(v.name)?.category || '';

type RentedRow = { rentedKind: string | null; rentedUntil: Date | null; parkingSubId: string | null };
/** Whether it's in a rented space: one by the month, or one that hasn't run out */
export const rentedNow = (v: RentedRow, now = Date.now()) => isRentedKind(v.rentedKind) && (!!v.parkingSubId || (v.rentedUntil?.getTime() ?? 0) > now);
/** Ends what's rented for it, and the bill for it. `until`: it's still paid for until then */
export async function endRent(db: Db, v: { id: string; parkingSubId: string | null }, until: Date | null = null) {
    await db.vehicle.update({ where: { id: v.id }, data: { parkingSubId: null, rentedUntil: until, ...(!until && { rentedKind: null }) } });
    if (v.parkingSubId) await db.subscription.deleteMany({ where: { id: v.parkingSubId } });
}

function toRented(v: RentedRow & { parkingSub: { cost: number } | null }): RentedView | null {
    if (!rentedNow(v) || !isRentedKind(v.rentedKind)) return null;
    return { kind: v.rentedKind, until: v.parkingSubId ? null : v.rentedUntil!.getTime(), monthly: v.parkingSub?.cost ?? null };
}

export const toVehicle = (v: VehicleRow): VehicleView => ({
    id: v.id,
    name: v.name,
    category: categoryOf(v),
    nickname: v.nickname,
    upgrades: stringList(v.upgrades),
    motoUpgrades: stringList(v.motoUpgrades),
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
    street: v.street,
    rented: toRented(v),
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

/** Family Vehicles are with their Nomad only while they're out */
const WITH_THEM = { NOT: { family: true, familyState: { not: 'out' } } } as const satisfies Prisma.VehicleWhereInput;
/** Vehicles that take a space where their owner parks: not those kept on the street, or in a space rented for them */
const parks = () =>
    ({
        ...WITH_THEM,
        street: false,
        AND: [{ OR: [{ rentedKind: null }, { parkingSubId: null, OR: [{ rentedUntil: null }, { rentedUntil: { lte: new Date() } }] }] }],
    }) satisfies Prisma.VehicleWhereInput;
/** What parking goes by */
const PARKED = { id: true, name: true, category: true, type: true, crewId: true, runnerId: true } as const satisfies Prisma.VehicleSelect;
const toParked = (v: { id: string; name: string; category: string; type: string }): Parked => ({ id: v.id, type: typeOf(v.type), category: categoryOf(v) });

/** Somewhere to park, and what's parked there. */
export interface Parking {
    /** A crew's HQ, or null for a runner's own place */
    hq: { id: string; slug: string; name: string } | null;
    /** Null when nobody's said how many spaces there are */
    parking: number | null;
    used: number;
    /** The spaces by what they're for, and how many of each are taken */
    spaces: (Spaces & Filled)[];
    /** Vehicles without a space they fit in */
    out: string[];
    /** The place's own spaces as they were set, or null when they're its number of them for any vehicle */
    set: Spaces[] | null;
    /** That number */
    number: number | null;
}

function parkingIn(hq: Parking['hq'], spaces: Spaces[] | null, set: Spaces[] | null, number: number | null, vehicles: (Parked & { by?: string | null })[], spots: ParkingSpot[] = []): Parking {
    const { filled, out } = parkWith(spaces ?? [], vehicles, spots);
    return { hq, parking: spaces && spaceCount(spaces), used: vehicles.length, spaces: (spaces ?? []).map((s, i) => ({ ...s, ...filled[i] })), out: spaces ? out : [], set, number };
}

const HQ = { id: true, slug: true, name: true, hqLiving: true, hqRent: true, hqBeds: true, hqParking: true, hqSpaces: true, homes: { select: { living: true } } } as const satisfies Prisma.CrewSelect;

/** A crew's HQ's parking, and how much of it is taken: its own vehicles, then those of the runners living there. */
export async function crewParking(db: Db, crewId: string): Promise<Parking> {
    const [crew, vehicles, home, members] = await Promise.all([
        db.crew.findUniqueOrThrow({ where: { id: crewId }, select: HQ }),
        db.vehicle.findMany({ where: { OR: [{ crewId }, { runner: livesInHq(crewId) }], ...parks() }, select: PARKED, orderBy: [...VEHICLE_ORDER] }),
        db.property.findFirst({ where: { crewId, home: true }, select: { spots: true } }),
        db.crewMember.findMany({ where: { crewId }, select: { runnerId: true } }),
    ]);
    const { id, slug, name } = crew;
    const place = { living: crew.hqLiving, customRent: crew.hqRent, customBeds: crew.hqBeds, customParking: crew.hqParking };
    const own = [...vehicles.filter((v) => v.crewId), ...vehicles.filter((v) => !v.crewId)];
    // Spaces set aside for a member are theirs before anyone's
    const spots = ((home?.spots ?? []) as unknown as ParkingSpot[]).filter((s) => members.some((m) => m.runnerId === s.runnerId));
    return parkingIn({ id, slug, name }, hqSpaces(place, crew.homes, crew.hqSpaces), hqOwnSpaces(place, crew.hqSpaces), baseParking(place), own.map((v) => ({ ...toParked(v), by: v.runnerId })), spots);
}

/**
 * Where a runner parks: their own place's spaces, or the HQ's, shared with the crew, when they
 * live in one. `mine`: how many vehicles they have themselves. One they live in isn't parked anywhere.
 */
export async function runnerParking(
    db: Db,
    runner: { id: string; living: string | null; customLiving: Prisma.JsonValue; parkingSpaces: Prisma.JsonValue; crewHomeId: string | null; crewRoomId: string | null; homeVehicleId: string | null },
): Promise<Parking & { mine: number }> {
    const [all, mine, home, room] = await Promise.all([
        db.vehicle.findMany({ where: { runnerId: runner.id, ...parks() }, select: PARKED, orderBy: [...VEHICLE_ORDER] }),
        db.vehicle.count({ where: { runnerId: runner.id, ...WITH_THEM } }),
        runner.living === CREW_LIVING && runner.crewHomeId ? db.crewHome.findUnique({ where: { id: runner.crewHomeId }, select: { crewId: true } }) : null,
        runner.living === ROOM_LIVING && runner.crewRoomId ? db.crewRentShare.findUnique({ where: { id: runner.crewRoomId }, select: { account: { select: { crewId: true } } } }) : null,
    ]);
    const crewId = home?.crewId ?? room?.account.crewId;
    const vehicles = inVehicle(runner.living) ? all.filter((v) => v.id !== runner.homeVehicleId) : all;
    if (crewId) {
        // The rest of what's there is the crew's business
        const there = await crewParking(db, crewId);
        return { ...there, out: there.out.filter((id) => vehicles.some((v) => v.id === id)), set: null, mine };
    }
    if (runner.living === SHARED_LIVING) return { ...(await tenantParking(db, runner.id, vehicles.map(toParked))), mine };
    const own = runner.living === CUSTOM_LIVING ? (runner.customLiving as unknown as CustomLiving | null)?.parking : LIVING.find((l) => l.key === runner.living)?.parking;
    const number = own ?? 0;
    const set = savedSpaces(runner.parkingSpaces, runner.living, number);
    // Tenants with the use of it park there too; spaces that are a tenant's alone aren't the host's
    const { left, guests } = await hostSpaces(db, runner.id, placeSpaces(set, number) ?? []);
    const there = parkingIn(null, left, set, number, [...vehicles.map(toParked), ...guests]);
    return { ...there, out: there.out.filter((id) => vehicles.some((v) => v.id === id)), mine };
}

type HostRow = Prisma.RunnerGetPayload<{ select: { living: true; customLiving: true; parkingSpaces: true } }>;
function ownPlace(r: HostRow): Spaces[] {
    const number = (r.living === CUSTOM_LIVING ? (r.customLiving as unknown as CustomLiving | null)?.parking : LIVING.find((l) => l.key === r.living)?.parking) ?? 0;
    return placeSpaces(savedSpaces(r.parkingSpaces, r.living, number), number) ?? [];
}

/** So many spaces out of a place's, the most useful first, and what's left */
export function takeSpaces(spaces: readonly Spaces[], count: number): { taken: Spaces[]; left: Spaces[] } {
    const left = spaces.map((s) => ({ ...s }));
    let taken: Spaces[] = [];
    for (const kind of ['any', 'truck', 'car', 'compact', 'bike', 'air', 'sea'] as const) {
        const row = left.find((s) => s.kind === kind);
        const n = Math.min(count, row?.count ?? 0);
        if (!row || !n) continue;
        row.count -= n;
        count -= n;
        taken = addSpaces(taken, kind, n);
    }
    return { taken, left: left.filter((s) => s.count) };
}

/** A host's spaces without the ones that are tenants' alone, those by tenant, and the vehicles of tenants who share the rest */
async function hostSpaces(db: Db, hostId: string, spaces: Spaces[]): Promise<{ left: Spaces[]; theirs: Map<string, Spaces[]>; guests: Parked[] }> {
    const rooms = await db.runnerRoom.findMany({ where: { hostId, tenantId: { not: null }, OR: [{ parking: { gt: 0 } }, { parkingShared: true }] }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
    const theirs = new Map<string, Spaces[]>();
    let left = spaces;
    for (const r of rooms) {
        if (r.parkingShared) continue;
        const cut = takeSpaces(left, r.parking);
        theirs.set(r.tenantId!, cut.taken);
        left = cut.left;
    }
    const sharing = rooms.flatMap((r) => (r.parkingShared ? [r.tenantId!] : []));
    const guests = sharing.length ? await db.vehicle.findMany({ where: { runnerId: { in: sharing }, ...parks() }, select: PARKED, orderBy: [...VEHICLE_ORDER] }) : [];
    return { left, theirs, guests: guests.map(toParked) };
}

/** The vehicles parked at a runner's home or a crew's HQ, for what would fit somewhere else: theirs first */
export async function vehiclesOf(db: Db, owner: { kind: 'runners' | 'crews'; id: string }): Promise<(Parked & { name: string })[]> {
    const where = owner.kind === 'crews' ? { OR: [{ crewId: owner.id }, { runner: livesInHq(owner.id) }] } : { OR: [{ runnerId: owner.id }, { runner: { tenancy: { hostId: owner.id, parkingShared: true } } }] };
    const rows = await db.vehicle.findMany({ where: { ...where, ...parks() }, select: PARKED, orderBy: [...VEHICLE_ORDER] });
    return rows.map((v) => ({ ...toParked(v), name: v.name }));
}

/** Where a tenant parks: the spaces that came with their room, or the host's with everyone who shares them */
async function tenantParking(db: Db, tenantId: string, vehicles: Parked[]): Promise<Parking> {
    const room = await db.runnerRoom.findUnique({ where: { tenantId }, include: { host: { select: { living: true, customLiving: true, parkingSpaces: true } } } });
    if (!room) return parkingIn(null, [], null, 0, vehicles);
    const { left, theirs, guests } = await hostSpaces(db, room.hostId, ownPlace(room.host));
    if (!room.parkingShared) return parkingIn(null, theirs.get(tenantId) ?? [], null, room.parking, vehicles);
    const hosts = await db.vehicle.findMany({ where: { runnerId: room.hostId, ...parks() }, select: PARKED, orderBy: [...VEHICLE_ORDER] });
    const there = parkingIn(null, left, null, spaceCount(left), [...hosts.map(toParked), ...guests]);
    return { ...there, out: there.out.filter((id) => vehicles.some((v) => v.id === id)) };
}
