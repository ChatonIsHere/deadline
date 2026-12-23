import { z } from 'zod';
import type { VehicleType } from './vehicles';

// Parking: what each space takes, and which vehicles fit in what there is.

/** What a space can be for, in the order the picker lists them. The key is what's saved, so it never changes. */
export const SPACE_KINDS = {
    any: { label: 'Any vehicle', takes: 'land, sea or air, or two bikes' },
    bike: { label: 'Roadbike', takes: 'bikes, scooters and boards, one to a space' },
    compact: { label: 'Compact Groundcar', takes: 'compacts, or two bikes' },
    car: { label: 'Groundcar', takes: 'any car, or two bikes' },
    truck: { label: 'Truck or van', takes: 'anything that drives, or two bikes' },
    air: { label: 'Air vehicle', takes: 'AVs, gyros and helicopters' },
    sea: { label: 'Sea vehicle', takes: 'boats, jetskis and submarines' },
} as const;
export type SpaceKind = keyof typeof SPACE_KINDS;

/** So many spaces for one kind of vehicle */
export interface Spaces {
    kind: SpaceKind;
    count: number;
}

/** Most spaces a place can have */
export const MAX_SPACES = 50;

const spaces = z
    .array(z.object({ kind: z.enum(Object.keys(SPACE_KINDS) as [SpaceKind, ...SpaceKind[]]), count: z.number().int().min(1, 'At least one space').max(MAX_SPACES) }))
    .max(Object.keys(SPACE_KINDS).length)
    .refine((rows) => new Set(rows.map((r) => r.kind)).size === rows.length, 'Each kind goes in once.')
    .refine((rows) => spaceCount(rows) <= MAX_SPACES, `${MAX_SPACES} spaces at most.`);
/** What the spaces are for, or null: the place's own number, for any vehicle */
export const spacesInput = z.object({ spaces: spaces.nullable() });
export type SpacesInput = z.infer<typeof spacesInput>;

export const spaceCount = (rows: readonly Spaces[]) => rows.reduce((n, r) => n + r.count, 0);

/**
 * Spaces are kept with the place they were set for and how much parking it had, so moving
 * somewhere else, or giving the place another number, starts again from that.
 */
export const spacesFor = (living: string | null, parking: number | null) => `${living ?? ''}:${parking ?? ''}`;
const saved = z.object({ for: z.string(), spaces });

/** What was set for this place, or null when nothing was. */
export function savedSpaces(value: unknown, living: string | null, parking: number | null): Spaces[] | null {
    const read = saved.safeParse(value);
    return read.success && read.data.for === spacesFor(living, parking) ? read.data.spaces : null;
}

/** A place's own spaces: what was set, or its number of them for any vehicle. Null when nobody's said. */
export const placeSpaces = (set: Spaces[] | null, parking: number | null): Spaces[] | null => set ?? (parking === null ? null : parking ? [{ kind: 'any', count: parking }] : []);

/** The same spaces with more of one kind */
export function addSpaces(rows: readonly Spaces[], kind: SpaceKind, count: number): Spaces[] {
    if (!count) return [...rows];
    return rows.some((r) => r.kind === kind) ? rows.map((r) => (r.kind === kind ? { kind, count: r.count + count } : r)) : [...rows, { kind, count }];
}

const SIZES = { bike: 1, compact: 2, car: 3, truck: 4 } as const;

/** How big a space something that drives takes, going by its type. Null when that doesn't say. */
function sizeOf(category: string): number | null {
    if (/bike|cycle|scooter|skate|board/i.test(category)) return SIZES.bike;
    if (/compact/i.test(category)) return SIZES.compact;
    if (/truck|\bvan\b|\bbus\b|lorry|train|punknaught|\btank\b/i.test(category)) return SIZES.truck;
    return /car\b/i.test(category) ? SIZES.car : null;
}

export interface Parked {
    id: string;
    type: VehicleType;
    category: string;
}

/** Whether a vehicle can go in a space. One whose type says nothing about its size gets the benefit of the doubt. */
export function fits(kind: SpaceKind, v: Pick<Parked, 'type' | 'category'>): boolean {
    if (kind === 'any') return true;
    if (kind === 'air' || kind === 'sea') return v.type === kind;
    const size = v.type === 'land' ? sizeOf(v.category) : undefined;
    return size !== undefined && (size === null || size <= SIZES[kind]);
}

/** Spaces that take the least first, so a bike goes in a bike's before a car's */
const TIGHTEST: SpaceKind[] = ['bike', 'compact', 'car', 'truck', 'air', 'sea', 'any'];
/** The order anything but a bike is given spaces in: first those that leave bikes the most room */
const FOR_THE_REST: SpaceKind[] = ['air', 'sea', 'bike', 'compact', 'car', 'truck', 'any'];
/** How many roadbikes fit in a space: two in one for anything bigger */
export const bikesIn = (kind: SpaceKind): number => (kind === 'air' || kind === 'sea' ? 0 : kind === 'bike' ? 1 : 2);
const isBike = (v: Pick<Parked, 'type' | 'category'>) => v.type === 'land' && sizeOf(v.category) === SIZES.bike;

/** What's parked in each row of spaces. `bikes`: the roadbikes in its spaces for something bigger, and how many fit in those */
export interface Filled {
    taken: number;
    bikes: { parked: number; fit: number } | null;
}

/** Parks as many as can be, the first ones first, two bikes to a bigger space: how much of each kind of space is taken, and who's left without one. */
export function park(rows: readonly Spaces[], vehicles: readonly Parked[]): { filled: Filled[]; out: string[] } {
    const slots = rows.flatMap((r, row) => Array.from({ length: r.count }, () => ({ kind: r.kind, row })));
    const by = (order: SpaceKind[]) => slots.map((_, i) => i).sort((a, b) => order.indexOf(slots[a].kind) - order.indexOf(slots[b].kind));
    const [tightest, forTheRest] = [by(TIGHTEST), by(FOR_THE_REST)];
    // Which space each vehicle that isn't a bike goes in, or null when they don't all fit. Going
    // through the spaces in order takes the ones bikes can't use, or lose the least by, first.
    const arrange = (rest: readonly Parked[]): Map<number, number> | null => {
        const spaceOf = new Map<number, number>();
        const fill = (slot: number, tried: Set<number>): boolean => {
            for (const [i, v] of rest.entries()) {
                if (tried.has(i) || !fits(slots[slot].kind, v)) continue;
                tried.add(i);
                const there = spaceOf.get(i);
                if (there !== undefined && !fill(there, tried)) continue;
                spaceOf.set(i, slot);
                return true;
            }
            return false;
        };
        for (const slot of forTheRest) if (spaceOf.size < rest.length) fill(slot, new Set());
        return spaceOf.size === rest.length ? spaceOf : null;
    };
    const rest: Parked[] = [];
    const out: string[] = [];
    let bikes = 0;
    let used = new Set<number>();
    for (const v of vehicles) {
        const bike = isBike(v);
        const there = bike ? used : new Set(arrange([...rest, v])?.values());
        const room = slots.reduce((n, s, i) => n + (there.has(i) ? 0 : bikesIn(s.kind)), 0);
        if ((!bike && !there.size) || room < bikes + (bike ? 1 : 0)) {
            out.push(v.id);
            continue;
        }
        if (bike) bikes++;
        else rest.push(v);
        used = there;
    }
    const filled = rows.map((): Filled => ({ taken: 0, bikes: null }));
    for (const i of used) filled[slots[i].row].taken++;
    for (const i of tightest) {
        const { kind, row } = slots[i];
        const n = used.has(i) ? 0 : Math.min(bikes, bikesIn(kind));
        if (!n) continue;
        bikes -= n;
        filled[row].taken++;
        if (kind !== 'bike') filled[row].bikes = { parked: (filled[row].bikes?.parked ?? 0) + n, fit: (filled[row].bikes?.fit ?? 0) + bikesIn(kind) };
    }
    return { filled, out };
}

/** The spaces as they're shown: one that bikes share is two for roadbikes, and no longer one of its own kind */
export function shownSpaces(rows: readonly (Spaces & Filled)[]): (Spaces & { taken: number })[] {
    const shared = rows.reduce((n, r) => ({ parked: n.parked + (r.bikes?.parked ?? 0), fit: n.fit + (r.bikes?.fit ?? 0) }), { parked: 0, fit: 0 });
    const shown = rows.map(({ kind, count, taken, bikes }) => {
        const gone = (bikes?.fit ?? 0) / bikesIn('any');
        return kind === 'bike' ? { kind, count: count + shared.fit, taken: taken + shared.parked } : { kind, count: count - gone, taken: taken - gone };
    });
    if (shared.fit && !rows.some((r) => r.kind === 'bike')) shown.push({ kind: 'bike', count: shared.fit, taken: shared.parked });
    return shown.filter((r) => r.count > 0);
}

const both = (a: Filled, b: Filled): Filled => ({
    taken: a.taken + b.taken,
    bikes: a.bikes && b.bikes ? { parked: a.bikes.parked + b.bikes.parked, fit: a.bikes.fit + b.bikes.fit } : (a.bikes ?? b.bikes),
});

/** Parking set aside for a runner */
export interface ParkingSpot {
    runnerId: string;
    kind: SpaceKind;
    count: number;
}

/** The same with some spaces set aside: a runner's vehicles go in theirs first, and nobody else's do. What doesn't fit there takes its chances with the rest. */
export function parkWith(rows: readonly Spaces[], vehicles: readonly (Parked & { by?: string | null })[], spots: readonly ParkingSpot[]): { filled: Filled[]; out: string[] } {
    const pool = rows.map((r) => ({ ...r }));
    const filled = rows.map((): Filled => ({ taken: 0, bikes: null }));
    const parked = new Set<string>();
    for (const runnerId of new Set(spots.map((s) => s.runnerId))) {
        const own: { row: number; kind: SpaceKind; count: number }[] = [];
        for (const s of spots.filter((x) => x.runnerId === runnerId)) {
            const row = pool.findIndex((p) => p.kind === s.kind);
            const count = Math.min(s.count, pool[row]?.count ?? 0);
            if (!count) continue;
            pool[row].count -= count;
            own.push({ row, kind: s.kind, count });
        }
        const theirs = vehicles.filter((v) => v.by === runnerId);
        const there = park(own, theirs);
        own.forEach((s, i) => (filled[s.row] = both(filled[s.row], there.filled[i])));
        for (const v of theirs) if (!there.out.includes(v.id)) parked.add(v.id);
    }
    const rest = park(pool, vehicles.filter((v) => !parked.has(v.id)));
    return { filled: filled.map((f, i) => both(f, rest.filled[i])), out: rest.out };
}
