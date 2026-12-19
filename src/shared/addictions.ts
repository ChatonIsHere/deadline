import { z } from 'zod';

// Addictions (Core pp. 227–229, 230). When a drug's Primary Effect ends, fail WILL + Resist
// Torture/Drugs + 1d10 against its Secondary DV and the Secondary Effect is permanent: addicted
// until therapy. Addiction therapy (1,000eb at a hospital, or a Medtech's DV15 Medical Tech with
// 500eb of materials) frees them of one, and for a year after they automatically fail rolls
// against that drug's Secondary Effect.

export const MAX_ADDICTIONS = 20;
export const AUTO_FAIL_DAYS = 365;
export const THERAPY: Record<'hospital' | 'medtech' | 'paid', { label: string; cost: number }> = {
    hospital: { label: 'At a hospital', cost: 1000 },
    medtech: { label: "A Medtech's, with their materials", cost: 500 },
    paid: { label: 'Paid already, or free', cost: 0 },
};
export type TherapyKind = keyof typeof THERAPY;

/** Till when a cured addiction auto-fails the drug's saves */
export const autoFailUntil = (curedAt: Date) => new Date(curedAt.getTime() + AUTO_FAIL_DAYS * 86_400_000);

export const addictionInput = z.object({
    /** The compendium's drug, "drugs/black-lace", or null for one typed */
    entry: z
        .string()
        .max(120)
        .regex(/^drugs\/[a-z0-9-]+$/)
        .nullable()
        .default(null),
    name: z.string().trim().min(1, 'Name the drug').max(80),
    /** What it does to them: the book's Secondary Effect, filled in for a drug from it */
    effect: z.string().trim().max(500).default(''),
    note: z.string().trim().max(300).default(''),
});
export type AddictionInput = z.input<typeof addictionInput>;

export const cureInput = z.object({
    how: z.enum(['hospital', 'medtech', 'paid']).default('paid'),
    accountId: z.uuid().nullable().default(null),
});
export type CureInput = z.input<typeof cureInput>;

export interface AddictionView {
    id: string;
    entry: string | null;
    name: string;
    effect: string;
    note: string;
    since: number;
    /** Cured by therapy */
    curedAt: number | null;
    /** Saves against it auto-fail until */
    autoFailUntil: number | null;
}
