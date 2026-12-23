import { z } from 'zod';
import type { VehicleType } from './vehicles';

// Parking a runner rents for a vehicle, at Night City 2045's prices (pp. 18, 204, 279). The book
// has most of them by the hour and the day: a month is 30 days of it.

const MONTH_DAYS = 30;

interface RentedSpace {
    label: string;
    /** Where the vehicle is, in the middle of a line */
    where: string;
    /** Eb a day. Null: let by the month */
    day: number | null;
    month: number;
    types: readonly VehicleType[];
    source: string;
}
const daily = (label: string, where: string, day: number, types: readonly VehicleType[], source: string): RentedSpace => ({ label, where, day, month: day * MONTH_DAYS, types, source });

/** The key is what's saved, so it never changes. */
export const RENTED_SPACES = {
    lot: daily('Lot or garage', 'in a rented lot or garage', 50, ['land'], 'Night City 2045 p.18'),
    secure: daily('Secure garage', 'in a rented secure garage', 100, ['land', 'air'], 'Night City 2045 p.204'),
    pad: daily('AV pad', 'on a rented pad', 100, ['air'], 'Night City 2045 p.18'),
    berth: { label: 'Berth', where: 'in a rented berth', day: null, month: 1000, types: ['sea'], source: 'Night City 2045 p.279' },
} as const satisfies Record<string, RentedSpace>;
export type RentedKind = keyof typeof RENTED_SPACES;
const KINDS = Object.keys(RENTED_SPACES) as [RentedKind, ...RentedKind[]];
export const rentedSpace = (kind: RentedKind): RentedSpace => RENTED_SPACES[kind];
export const isRentedKind = (kind: string | null): kind is RentedKind => !!kind && (KINDS as string[]).includes(kind);
/** The spaces a vehicle can go in */
export const spacesToRent = (type: VehicleType): RentedKind[] => KINDS.filter((k) => rentedSpace(k).types.includes(type));

export const MAX_RENTED_DAYS = 60;

/** A space for so many days, paid now, or every month until it's stopped */
export const rentSpaceInput = z
    .object({
        kind: z.enum(KINDS),
        /** Null: every month */
        days: z.number().int().min(1, 'At least a day.').max(MAX_RENTED_DAYS, `${MAX_RENTED_DAYS} days at most.`).nullable(),
        /** What pays for it now, or none when it's paid off the board */
        accountId: z.uuid().nullable().default(null),
    })
    .refine((r) => r.days === null || rentedSpace(r.kind).day !== null, { message: 'A berth is let by the month.', path: ['days'] });
export type RentSpaceInput = z.input<typeof rentSpaceInput>;

export const streetInput = z.object({ street: z.boolean() });
export type StreetInput = z.infer<typeof streetInput>;

const DAY = 86_400_000;
/** What's paid now: the days asked for, or for one by the month, the days left before the next month's bill */
export function rentNow(kind: RentedKind, days: number | null, now: number, nextMonth: number): number {
    const { day, month } = rentedSpace(kind);
    if (days !== null) return (day ?? 0) * days;
    return Math.min(month, Math.round((month / MONTH_DAYS) * Math.ceil((nextMonth - now) / DAY)));
}

/** A space a vehicle has, for its page */
export interface RentedView {
    kind: RentedKind;
    /** When it runs out. Null while it's by the month */
    until: number | null;
    /** Eb a month on the runner's bill, or null */
    monthly: number | null;
}
