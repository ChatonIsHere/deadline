import { z } from 'zod';
import type { VehicleType } from './vehicles';

// Parking: what each space takes, and which vehicles fit in what there is.

/** What a space can be for, in the order the picker lists them. The key is what's saved, so it never changes. */
export const SPACE_KINDS = {
    any: { label: 'Any vehicle', takes: 'land, sea or air' },
    bike: { label: 'Roadbike', takes: 'bikes, scooters and boards' },
    compact: { label: 'Compact Groundcar', takes: 'compacts, or a bike' },
    car: { label: 'Groundcar', takes: 'any car, or a bike' },
    truck: { label: 'Truck or van', takes: 'anything that drives' },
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

/** Parks as many as can be, the first ones first: how many of each kind of space is taken, and who's left without one. */
export function park(rows: readonly Spaces[], vehicles: readonly Parked[]): { taken: number[]; out: string[] } {
    const slots = rows.flatMap((r, row) => Array.from({ length: r.count }, () => ({ kind: r.kind, row }))).sort((a, b) => TIGHTEST.indexOf(a.kind) - TIGHTEST.indexOf(b.kind));
    const inSlot: (Parked | null)[] = slots.map(() => null);
    // Finds it a space, moving whoever's in one to another they fit if that makes room
    const place = (v: Parked, tried: Set<number>): boolean => {
        for (const [i, s] of slots.entries()) {
            if (tried.has(i) || !fits(s.kind, v)) continue;
            tried.add(i);
            const there = inSlot[i];
            if (there && !place(there, tried)) continue;
            inSlot[i] = v;
            return true;
        }
        return false;
    };
    const out = vehicles.filter((v) => !place(v, new Set())).map((v) => v.id);
    const taken = rows.map(() => 0);
    inSlot.forEach((v, i) => v && taken[slots[i].row]++);
    return { taken, out };
}

/** Parking set aside for a runner */
export interface ParkingSpot {
    runnerId: string;
    kind: SpaceKind;
    count: number;
}

/** The same with some spaces set aside: a runner's vehicles go in theirs first, and nobody else's do. What doesn't fit there takes its chances with the rest. */
export function parkWith(rows: readonly Spaces[], vehicles: readonly (Parked & { by?: string | null })[], spots: readonly ParkingSpot[]): { taken: number[]; out: string[] } {
    const pool = rows.map((r) => ({ ...r }));
    const taken = rows.map(() => 0);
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
        own.forEach((s, i) => (taken[s.row] += there.taken[i]));
        for (const v of theirs) if (!there.out.includes(v.id)) parked.add(v.id);
    }
    const rest = park(pool, vehicles.filter((v) => !parked.has(v.id)));
    return { taken: taken.map((n, i) => n + rest.taken[i]), out: rest.out };
}
