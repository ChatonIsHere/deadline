import type { Runner } from '@prisma/client';
import { shareDues } from '../crews/rent-shares';
import type { Db } from '../prisma/prisma.service';
import { bedroomsOf, CUSTOM_LIVING, type CustomLiving, livingFor, type SharedChoice } from '../shared/downtime';
import type { RentShareMode } from '../shared/schemas';

// Shared living: a runner lets the spare bedrooms of their place to other runners, each for a share
// of the rent. Each tenant's share is their rent, paid at their own month start, and the host pays
// what the shares leave. It comes out of the account they pay bills from, like anyone's rent, or
// their own money in the place's rent account when it has one (bank/rent-account.ts): players' months
// turn over at noon on the 1st on their own clocks, so nobody's share is paid with anyone else's.
// A bought place has no rent: its owner can charge an amount for a room, which is paid to them.

/** The key the host's own part goes under when the rent is split */
const HOST = 'host';

/** A custom place as saved (places saved before parking was asked have none; bedrooms, see bedroomsOf) */
export const asCustom = (value: unknown): CustomLiving | null => (value ? { parking: 0, ...(value as Omit<CustomLiving, 'parking'>) } : null);

/** The place a host lives in, as its rooms read it: its numbers, its whole rent and bedrooms. Null where there's nothing to let. */
export function hostPlace(host: Pick<Runner, 'living' | 'customLiving'>) {
    const custom = host.living === CUSTOM_LIVING ? asCustom(host.customLiving) : null;
    const bedrooms = bedroomsOf(host.living, custom);
    const place = livingFor(host.living, custom);
    return place && bedrooms > 1 ? { ...place, bedrooms } : null;
}

/** A room's share as saved */
export interface RoomRule {
    id: string;
    mode: string;
    value: number | null;
}

/** Parking that comes with rooms: how many spaces are set aside for tenants, and what's left of the host's */
export const spareParking = (spaces: number, rooms: { parking: number; parkingShared: boolean }[]) => spaces - rooms.reduce((n, r) => n + (r.parkingShared ? 0 : r.parking), 0);

/**
 * The host's part of the rent and each let room's: the rooms' shares as a crew's rent shares are
 * worked out (fixed amounts, then percents, then what's left split evenly among the "rest" shares),
 * with the host always one of the "rest" shares, the first, so the odd eddies are theirs.
 */
export function roomParts(rent: number, lets: RoomRule[], owned = false): { host: number; parts: Map<string, number> } {
    // Bought: no rent to split, only what the owner charges for each room
    if (owned) return { host: 0, parts: new Map(lets.map((r) => [r.id, r.mode === 'fixed' ? (r.value ?? 0) : 0])) };
    const parts = shareDues(rent, [{ id: HOST, mode: 'rest', value: null }, ...lets.map((r) => ({ id: r.id, mode: r.mode as RentShareMode, value: r.value }))]);
    return { host: parts.get(HOST) ?? 0, parts };
}

/** Which of these runners own the home they live in */
export const homeOwners = async (db: Db, runnerIds: string[]) =>
    new Set((await db.property.findMany({ where: { runnerId: { in: runnerIds }, home: true, owned: true }, select: { runnerId: true } })).map((p) => p.runnerId!));

/** Rooms in the order their shares are worked out: oldest first */
export const ROOM_ORDER = [{ createdAt: 'asc' as const }, { id: 'asc' as const }];

/**
 * For each of these runners who shares a place: a tenant's room (the host's place, their part as
 * their rent) or a host's own part of the rent. Only rooms someone lives in count; an offer
 * costs nobody anything until it's taken.
 */
export async function sharingOf(db: Db, runnerIds: string[]): Promise<Map<string, { shared: SharedChoice | null; rentPart: number | null }>> {
    const out = new Map<string, { shared: SharedChoice | null; rentPart: number | null }>();
    if (!runnerIds.length) return out;
    const ids = new Set(runnerIds);
    const mine = await db.runnerRoom.findMany({ where: { tenantId: { not: null }, OR: [{ tenantId: { in: runnerIds } }, { hostId: { in: runnerIds } }] }, select: { hostId: true } });
    const hostIds = [...new Set(mine.map((r) => r.hostId))];
    if (!hostIds.length) return out;
    const [hosts, lets, owners] = await Promise.all([
        db.runner.findMany({ where: { id: { in: hostIds } }, select: { id: true, handle: true, living: true, customLiving: true } }),
        db.runnerRoom.findMany({ where: { hostId: { in: hostIds }, tenantId: { not: null } }, orderBy: ROOM_ORDER }),
        homeOwners(db, hostIds),
    ]);
    for (const host of hosts) {
        const place = hostPlace(host);
        if (!place) continue;
        const theirs = lets.filter((r) => r.hostId === host.id);
        const { host: own, parts } = roomParts(place.rent, theirs, owners.has(host.id));
        if (ids.has(host.id)) out.set(host.id, { shared: null, rentPart: own });
        for (const r of theirs) {
            if (!ids.has(r.tenantId!)) continue;
            out.set(r.tenantId!, { shared: { host: host.handle, room: r.name, place: { label: place.label, dtMonth: place.dtMonth, dtGig: place.dtGig, humanity: place.humanity }, part: parts.get(r.id) ?? 0, landlordId: owners.has(host.id) ? host.id : null }, rentPart: null });
        }
    }
    return out;
}
