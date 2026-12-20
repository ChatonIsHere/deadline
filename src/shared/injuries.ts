import { z } from 'zod';
import { CRITICAL_INJURIES } from './compendium/critical-injuries';

// Critical Injuries between sessions (Core pp. 187–188, 221–226). A Quick Fix only lasts the day;
// Treatment removes one for good. A hospital charges a visit by the highest DV it needed (DV10
// 50eb, DV13 100eb, DV15 500eb, DV17+ 1,000eb) and does the rest for nothing, plus 100eb a night
// in a bed. Trauma Team Executive includes Surgery. A Medtech can Treat any of them, no materials.

export const MAX_OPEN_INJURIES = 30;
export const BED_NIGHT = 100;
export const MAX_NIGHTS = 60;
/** Treated ones stay on the card this long */
export const TREATED_DAYS = 30;

/** What a hospital charges for a visit whose highest DV is this */
export const hospitalPrice = (dv: number) => (dv >= 17 ? 1000 : dv >= 15 ? 500 : dv >= 13 ? 100 : 50);

/** The DVs a typed injury can need, as the hospital prices them */
export const DVS = [10, 13, 15, 17] as const;

const dvsIn = (text: string) => [...text.matchAll(/DV\s?(\d+)/g)].map((m) => Number(m[1]));

/**
 * The DV a hospital works to for one of the book's: its Treatment at the easiest skill that does
 * it, or its Quick Fix when that's permanent. 17 for anything it can't read.
 */
export function bookDv(id: string): number {
    const c = CRITICAL_INJURIES.find((i) => i.id === id);
    if (!c) return 17;
    const dvs = dvsIn(c.treatment).length ? dvsIn(c.treatment) : dvsIn(c.quickFix);
    return dvs.length ? Math.min(...dvs) : 17;
}

export const TREATMENTS = {
    hospital: 'At a hospital',
    'trauma-team': 'Trauma Team Executive',
    medtech: 'By a Medtech',
    paid: 'Paid already, or free',
} as const;
export type TreatedBy = keyof typeof TREATMENTS;

/** Hospital: the visit's highest DV plus beds. Trauma Team Executive includes the Surgery, not the beds. */
export function treatmentCost(how: TreatedBy, dvs: number[], nights: number): number {
    const beds = nights * BED_NIGHT;
    if (how === 'hospital') return (dvs.length ? hospitalPrice(Math.max(...dvs)) : 0) + beds;
    if (how === 'trauma-team') return beds;
    return 0;
}

export const injuryInput = z.object({
    /** One of the book's, "broken-arm", or null for one typed */
    injury: z
        .string()
        .max(60)
        .refine((id) => CRITICAL_INJURIES.some((c) => c.id === id), 'Pick an injury')
        .nullable()
        .default(null),
    /** For one typed */
    name: z.string().trim().max(80).default(''),
    location: z.enum(['Body', 'Head']).default('Body'),
    /** For one typed: the DV its Treatment needs */
    dv: z.number().int().min(10).max(30).default(13),
    note: z.string().trim().max(300).default(''),
    /** The gig they got it on, if it was one */
    gigId: z.uuid().nullable().default(null),
});
export type InjuryInput = z.input<typeof injuryInput>;

export const treatInput = z.object({
    ids: z.array(z.uuid()).min(1, 'Pick what was treated').max(MAX_OPEN_INJURIES),
    how: z.enum(['hospital', 'trauma-team', 'medtech', 'paid']),
    nights: z.number().int().min(0).max(MAX_NIGHTS).default(0),
    /** The Medtech, or the hospital */
    who: z.string().trim().max(60).default(''),
    accountId: z.uuid().nullable().default(null),
});
export type TreatInput = z.input<typeof treatInput>;

export interface InjuryView {
    id: string;
    /** The book's injury, or null for one typed */
    injury: string | null;
    name: string;
    location: 'Body' | 'Head';
    /** What it does, from the book */
    effect: string;
    quickFix: string;
    treatment: string;
    /** The DV a hospital charges it at */
    dv: number;
    note: string;
    gig: { id: string; name: string } | null;
    since: number;
    treated: { at: number; how: TreatedBy; who: string; cost: number } | null;
}

export interface InjuriesView {
    open: InjuryView[];
    /** Treated in the last TREATED_DAYS days */
    treated: InjuryView[];
    /** They have Trauma Team Executive, which includes Surgery */
    executiveCover: boolean;
    /** Medtechs in their crews, for who treated it */
    medtechs: string[];
    /** Their last few finished gigs, to say where it happened */
    gigs: { id: string; name: string }[];
}
