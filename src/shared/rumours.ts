import { z } from 'zod';

// Media rumours (Core p. 151): at least twice a week the GM secretly rolls Credibility + 1d10 for
// each Media. Beat a rumour's Passive DV and they hear it, as much of it as they beat. Here the
// admins keep the rumours, each told at up to four levels of detail; twice a week the board asks
// each Media's player to roll (or Quinn rolls), adds their Credibility, and tells them the one
// rumour with the highest DV they beat that they haven't heard that much of.

export const RUMOUR_LEVELS = ['vague', 'typical', 'substantial', 'detailed'] as const;
export type RumourLevel = (typeof RUMOUR_LEVELS)[number];

export const RUMOUR_LEVEL: Record<RumourLevel, { label: string; dv: number; gives: string }> = {
    vague: { label: 'Vague', dv: 7, gives: 'hazy: the bare minimum to start hunting the truth behind it' },
    typical: { label: 'Typical', dv: 9, gives: 'enough to know where to go next' },
    substantial: { label: 'Substantial', dv: 11, gives: 'concrete leads: names, places, times' },
    detailed: { label: 'Detailed', dv: 13, gives: 'something that, once verified, could be evidence in a published story' },
};

export const MAX_RUMOUR_TEXT = 1000;
export const MEDIA_ROLE = 'Media';

export type RumourTexts = Partial<Record<RumourLevel, string>>;

/** A rumour's texts as saved: only the levels it has, trimmed */
export function readTexts(value: unknown): RumourTexts {
    const out: RumourTexts = {};
    if (!value || typeof value !== 'object') return out;
    for (const l of RUMOUR_LEVELS) {
        const t = (value as Record<string, unknown>)[l];
        if (typeof t === 'string' && t.trim()) out[l] = t.trim();
    }
    return out;
}

/** The highest level of a rumour that `total` beats (beating is more than the DV), if it has one */
export function levelBeaten(texts: RumourTexts, total: number): RumourLevel | null {
    let best: RumourLevel | null = null;
    for (const l of RUMOUR_LEVELS) if (texts[l] && total > RUMOUR_LEVEL[l].dv) best = l;
    return best;
}

/** What's been heard of a rumour at a level: that level and every one under it that it has */
export const heardTexts = (texts: RumourTexts, level: RumourLevel) => RUMOUR_LEVELS.slice(0, RUMOUR_LEVELS.indexOf(level) + 1).flatMap((l) => (texts[l] ? [{ level: l, text: texts[l]! }] : []));

/**
 * Which rumour a check tells, of those a runner can hear: the one with the highest level beaten
 * that's more than they've heard of it, the oldest first on a tie.
 */
export function pickRumour<R extends { id: string; texts: RumourTexts; heard: RumourLevel | null }>(rumours: R[], total: number): { rumour: R; level: RumourLevel } | null {
    let best: { rumour: R; level: RumourLevel } | null = null;
    for (const r of rumours) {
        const level = levelBeaten(r.texts, total);
        if (!level || (r.heard && RUMOUR_LEVELS.indexOf(level) <= RUMOUR_LEVELS.indexOf(r.heard))) continue;
        if (!best || RUMOUR_LEVELS.indexOf(level) > RUMOUR_LEVELS.indexOf(best.level)) best = { rumour: r, level };
    }
    return best;
}

const text = z.string().trim().max(MAX_RUMOUR_TEXT).default('');

export const rumourInput = z
    .object({
        /** For the admins: what it's about */
        title: z.string().trim().min(1, 'Give it a title').max(120),
        texts: z.object({ vague: text, typical: text, substantial: text, detailed: text }),
        /** Who can hear it: these Media runners, or none for every one */
        runnerIds: z.array(z.uuid()).max(50).default([]),
        active: z.boolean().default(true),
    })
    .refine((r) => RUMOUR_LEVELS.some((l) => r.texts[l]), { message: 'Write it at one level of detail at least', path: ['texts'] });
export type RumourInput = z.input<typeof rumourInput>;

/** A check's roll: typed in, or none for Quinn to roll */
export const rumourRollInput = z.object({ roll: z.number().int().min(1).max(10).nullable().default(null) });
export type RumourRollInput = z.input<typeof rumourRollInput>;

export interface RumourView {
    id: string;
    title: string;
    texts: RumourTexts;
    runnerIds: string[];
    active: boolean;
    /** Who's heard it, and how much */
    heard: { runnerId: string; handle: string; level: RumourLevel; at: number }[];
    at: number;
}

export interface HeardRumourView {
    id: string;
    level: RumourLevel;
    texts: { level: RumourLevel; text: string }[];
    at: number;
}

export interface RumourCheckView {
    id: string;
    at: number;
    /** Rolled: the d10, their Credibility, and what it told them */
    roll: number | null;
    credibility: number;
    told: { rumourId: string; level: RumourLevel } | null;
    quinn: boolean;
}

/** A Media runner's rumours: checks to roll, and what they've heard */
export interface RunnerRumoursView {
    credibility: number;
    checks: RumourCheckView[];
    heard: HeardRumourView[];
}
