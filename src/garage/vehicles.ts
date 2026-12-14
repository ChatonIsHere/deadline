import type { Prisma } from '@prisma/client';
import type { Db } from '../prisma/prisma.service';
import { stringList } from '../prisma/json';
import { CREW_LIVING, CUSTOM_LIVING, type CustomLiving, LIVING, ROOM_LIVING } from '../shared/downtime';
import { hqParking } from '../shared/hq';
import type { VehicleView } from '../shared/schemas';
import { vehicleStats } from '../shared/vehicle-models';
import { VEHICLE_TYPES, type VehicleType } from '../shared/vehicles';

// Reading vehicles and parking, on their own so the HQ's and the runners' services can use them
// without depending on the garage's.

export const VEHICLE_INCLUDE = { photos: { orderBy: { position: 'asc' } } } as const satisfies Prisma.VehicleInclude;
/** The Garage's own first, then as they came */
export const VEHICLE_ORDER = [{ garage: 'desc' }, { createdAt: 'asc' }] as const satisfies Prisma.VehicleOrderByWithRelationInput[];
type VehicleRow = Prisma.VehicleGetPayload<{ include: typeof VEHICLE_INCLUDE }>;

export const toVehicle = (v: VehicleRow): VehicleView => ({
    id: v.id,
    name: v.name,
    category: v.category || vehicleStats(v.name)?.category || '',
    nickname: v.nickname,
    upgrades: stringList(v.upgrades),
    note: v.note,
    type: (VEHICLE_TYPES as readonly string[]).includes(v.type) ? (v.type as VehicleType) : 'land',
    sdp: v.sdp,
    sp: v.sp,
    seats: v.seats ?? vehicleStats(v.name)?.seats ?? null,
    combatSpeed: v.combatSpeed,
    topSpeed: v.topSpeed,
    photos: v.photos.map((p) => p.imageId),
    garage: v.garage,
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

const HQ = { id: true, slug: true, name: true, hqLiving: true, hqRent: true, hqBeds: true, hqParking: true, homes: { select: { living: true } } } as const satisfies Prisma.CrewSelect;

/** A crew's HQ's parking, and how much of it is taken: its own vehicles, and those of the runners living there. */
export async function crewParking(db: Db, crewId: string): Promise<{ hq: { id: string; slug: string; name: string }; parking: number | null; used: number }> {
    const [crew, used] = await Promise.all([db.crew.findUniqueOrThrow({ where: { id: crewId }, select: HQ }), db.vehicle.count({ where: { OR: [{ crewId }, { runner: livesInHq(crewId) }] } })]);
    const { id, slug, name } = crew;
    return { hq: { id, slug, name }, parking: hqParking({ living: crew.hqLiving, customRent: crew.hqRent, customBeds: crew.hqBeds, customParking: crew.hqParking }, crew.homes), used };
}

/**
 * Where a runner parks: their own place's spaces, or the HQ's, shared with the crew, when they
 * live in one. `mine`: how many vehicles they have themselves.
 */
export async function runnerParking(db: Db, runner: { id: string; living: string | null; customLiving: Prisma.JsonValue; crewHomeId: string | null; crewRoomId: string | null }) {
    const [mine, home, room] = await Promise.all([
        db.vehicle.count({ where: { runnerId: runner.id } }),
        runner.living === CREW_LIVING && runner.crewHomeId ? db.crewHome.findUnique({ where: { id: runner.crewHomeId }, select: { crewId: true } }) : null,
        runner.living === ROOM_LIVING && runner.crewRoomId ? db.crewRentShare.findUnique({ where: { id: runner.crewRoomId }, select: { account: { select: { crewId: true } } } }) : null,
    ]);
    const crewId = home?.crewId ?? room?.account.crewId;
    if (crewId) return { ...(await crewParking(db, crewId)), mine };
    const own = runner.living === CUSTOM_LIVING ? (runner.customLiving as unknown as CustomLiving | null)?.parking : LIVING.find((l) => l.key === runner.living)?.parking;
    return { hq: null, parking: own ?? 0, used: mine, mine };
}
