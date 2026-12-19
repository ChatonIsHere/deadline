import { z } from 'zod';
import { fromWallTime, wallTime } from './time';

// A Nomad's Family Motorpool (Core pp. 161–162). Only one Family Vehicle out at a time; a swap
// arrives the following morning, if the Family is close by. A destroyed one the Family fully
// repairs in a week for 500eb. From Moto Rank 10 all of them can be out at once, and new
// upgrades cost 1,000eb each.

export const NOMAD_ROLE = 'Nomad';
export const FAMILY_REPAIR_COST = 500;
export const FAMILY_REPAIR_DAYS = 7;
export const FAMILY_HEAD_RANK = 10;
export const FAMILY_UPGRADE_COST = 1000;
/** When "the following morning" is */
export const MORNING_HOUR = 8;

export type FamilyState = 'home' | 'out' | 'coming' | 'repair';

export interface FamilyView {
    state: FamilyState;
    /** When a coming one arrives, or a repair's done */
    ready: number | null;
}

/** Where a Family Vehicle is now: a swap that's arrived is out, a repair that's done is home */
export function familyNow(state: string, ready: Date | null, now = Date.now()): FamilyView {
    const at = ready?.getTime() ?? null;
    if (state === 'out') return at && at > now ? { state: 'coming', ready: at } : { state: 'out', ready: null };
    if (state === 'repair' && at && at > now) return { state: 'repair', ready: at };
    return { state: 'home', ready: null };
}

/** The following morning, where they are */
export function nextMorning(now: number, tz: string): number {
    const w = wallTime(now, tz);
    const tomorrow = new Date(Date.UTC(w.year, w.month - 1, w.day + 1));
    return fromWallTime({ year: tomorrow.getUTCFullYear(), month: tomorrow.getUTCMonth() + 1, day: tomorrow.getUTCDate(), hour: MORNING_HOUR, minute: 0 }, tz);
}

export const repairInput = z.object({ accountId: z.uuid().nullable().default(null) });
export type RepairInput = z.input<typeof repairInput>;
