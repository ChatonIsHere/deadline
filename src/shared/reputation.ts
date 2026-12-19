import { z } from 'zod';

// Reputation (Core p. 136): the GM awards a Level for a deed. A new deed only replaces a runner's
// Reputation if it's higher, except an uncool one (cowardice, betrayal), which replaces a good one
// whatever its Level, and then counts against them in a Facedown. Meeting someone new, they roll
// 1d10: under the runner's Reputation, they've heard of them.

export const MAX_REPUTATION = 10;

/** Who knows about you, by Level (Core p. 136) */
export const REPUTATION_REACH = [
    'Nobody yet.',
    'Anyone who was there.',
    'Your immediate friends.',
    'Co-workers and casual acquaintances.',
    'The whole local area.',
    'People beyond your area know your name.',
    'People beyond your area know you on sight.',
    'A news story or two.',
    'Regular headlines and screamsheets.',
    'Always on the screamsheets and TV.',
    'Known worldwide.',
];

/** What a deed does to their Reputation: a higher Level replaces it, an uncool one always does */
export function afterDeed(now: { level: number; uncool: boolean }, deed: { level: number; uncool: boolean }): { level: number; uncool: boolean; replaced: boolean } {
    const replaced = deed.uncool ? !now.uncool || deed.level > now.level : deed.level > now.level;
    return replaced ? { level: deed.level, uncool: deed.uncool, replaced } : { ...now, replaced };
}

const level = z.number().int().min(0).max(MAX_REPUTATION);

/** Their player starting it (once), or an admin correcting it */
export const reputationSetInput = z.object({ level, uncool: z.boolean().default(false), note: z.string().trim().max(200).default('') });
export type ReputationSetInput = z.input<typeof reputationSetInput>;

/** An admin awarding a deed */
export const reputationDeedInput = z.object({ level: level.min(1), deed: z.string().trim().min(1, 'Say what they did').max(200), uncool: z.boolean().default(false) });
export type ReputationDeedInput = z.input<typeof reputationDeedInput>;

export type ReputationKind = 'set' | 'deed' | 'correct';

export interface ReputationEntryView {
    id: string;
    kind: ReputationKind;
    level: number;
    note: string;
    uncool: boolean;
    /** The deed changed their Reputation */
    replaced: boolean;
    by: string | null;
    at: number;
}

export interface ReputationView {
    /** Null until it's tracked */
    level: number | null;
    /** Known for something uncool: it counts against them in a Facedown */
    uncool: boolean;
    entries: ReputationEntryView[];
}

/** "Have they heard of you?", rolled by Quinn */
export interface HeardRoll {
    roll: number;
    known: boolean;
}
