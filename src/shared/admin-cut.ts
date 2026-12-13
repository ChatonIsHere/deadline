import { z } from 'zod';
import type { RunnerCard } from './schemas';

// DEADLINE's administrative cut: one runner, picked by the admins, is paid a percent of everything
// gigs paid their crews in the month. A base percent, more for each chunk of DT they spend on it
// that month, up to a maximum for the whole thing. Percents are stored in hundredths (150 is 1.5%).

/** The activity's ID among a runner's: it isn't one of the admins' list, and only the one runner has it */
export const CUT_ACTIVITY = '00000000-0000-4000-8000-00000000c077';

export interface CutRates {
    base: number;
    perChunk: number;
    chunkDt: number;
    max: number;
}
export const CUT_DEFAULTS: CutRates = { base: 100, perChunk: 50, chunkDt: 7, max: 300 };

/** The percent (in hundredths) for DT spent on it: only whole chunks count. */
export const cutPercent = (r: CutRates, dt: number) => Math.min(r.max, r.base + Math.floor(dt / r.chunkDt) * r.perChunk);

/** Whether another chunk of DT would add anything */
export const cutCanGrow = (r: CutRates, dt: number) => r.perChunk > 0 && cutPercent(r, dt) < r.max;

/** What it comes to, in whole eddies. The total can be past what a percent of hundredths stays exact at, so it's done in parts. */
export const cutOf = (total: number, percent: number) => Math.floor(total / 10_000) * percent + Math.floor(((total % 10_000) * percent) / 10_000);

/** 150 as "1.5%" */
export const percentText = (hundredths: number) => `${hundredths / 100}%`;

const percent = z
    .number({ error: 'Set the percent.' })
    .min(0)
    .max(100, '100% at most.')
    .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, 'Two decimal places at most.')
    .transform((n) => Math.round(n * 100));
/** As the form sends it: percents as people write them, 1.5 */
export const cutInput = z
    .object({
        runnerId: z.uuid().nullable(),
        base: percent,
        perChunk: percent,
        chunkDt: z.number({ error: 'Set the DT.' }).int().min(1, 'At least 1 DT.').max(999),
        max: percent,
    })
    .refine((c) => c.max >= c.base, 'The maximum can\'t be under the base.');
export type CutInput = z.infer<typeof cutInput>;

/** The month so far, for whoever gets the cut: what it would come to if the month ended now. */
export interface CutNow extends CutRates {
    /** Their month, "2026-12": it's paid when this turns over */
    month: string;
    /** Gigs completed since the last one was paid, and everything they paid their crews */
    gigs: number;
    total: number;
    dt: number;
    percent: number;
    eb: number;
}

export interface CutPayout {
    month: string;
    name: string;
    gigs: number;
    total: number;
    dt: number;
    percent: number;
    eb: number;
    /** The account it went into, when they bank */
    banked: string | null;
    /** Why nothing was paid */
    note: string | null;
}

/** The admins' view */
export interface CutView {
    runner: RunnerCard | null;
    rates: CutRates;
    now: CutNow | null;
    /** Newest first */
    payouts: CutPayout[];
}
