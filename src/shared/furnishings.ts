import { z } from 'zod';
import type { RunnerCard } from './schemas';

// A runner's bedroom: what they've furnished it with, from the compendium's home gear (Home in the
// gear list, the books' and players' approved own) or anything they type. Mostly flavour; a few
// entries do something the board keeps track of. Furnishings are theirs: they go where they go.

/** What a furnishing does beyond being there, by its compendium entry ("gear/<id>") */
export interface FurnishingEffect {
    /** A place to keep things: it's added to their inventory, in their main room, and goes with the furnishing */
    container?: { kind: string; name: string; note: string };
    /** A line on the bedroom tab saying what it does */
    effect?: string;
}

export const FURNISHING_EFFECTS: Record<string, FurnishingEffect> = {
    'gear/hidden-compartment': { container: { kind: 'Hidden compartment', name: 'Hidden compartment', note: '6 × 12 × 3 inches, in a piece of furniture. Finding it: DV15 Conceal/Reveal Object.' } },
    'gear/fire-safe': { container: { kind: 'safe', name: 'Fire safe', note: '1 ft fireproof lockbox, Thick Steel (50 HP). Lock: DV15 Pick Lock.' } },
    'gear/soundproofing': { effect: 'soundproofed: listening through the walls takes Amplified Hearing or something like it.' },
};

/** Somewhere with a bedroom to furnish: anywhere they've set to live but sleeping rough or in a vehicle */
export const hasBedroom = (living: string | null) => !!living && living !== 'vehicle' && !living.startsWith('homeless');

/** The most furnishings in one bedroom */
export const MAX_FURNISHINGS = 40;
export const MAX_FURNISHING_NAME = 80;
export const MAX_FURNISHING_NOTE = 300;
export const MAX_FURNISHING_COST = 1_000_000;

/** Furnishing a bedroom. `entry` is its compendium entry ("gear/soundproofing"), or none for their own. `accountId`: what pays for it, or none when it's paid for already (or they don't bank) */
export const furnishingInput = z.object({
    entry: z
        .string()
        .regex(/^[a-z-]+\/[\w-]+$/)
        .nullable()
        .default(null),
    name: z.string().trim().min(1, 'Name it').max(MAX_FURNISHING_NAME),
    cost: z.number().int().min(0).max(MAX_FURNISHING_COST).default(0),
    note: z.string().trim().max(MAX_FURNISHING_NOTE).default(''),
    accountId: z.uuid().nullable().default(null),
    /** Where it goes. None: it waits to be put somewhere */
    propertyId: z.uuid().nullable().default(null),
    roomId: z.uuid().nullable().default(null),
});
export type FurnishingInput = z.input<typeof furnishingInput>;

export interface FurnishingView {
    id: string;
    entry: string | null;
    name: string;
    cost: number;
    note: string;
    /** What it does, from FURNISHING_EFFECTS */
    effect: string | null;
    /** The room it's in. Null: waiting to be put somewhere */
    room: { propertyId: string; roomId: string; name: string; place: string } | null;
    /** The inventory container it is, while it's there */
    container: { id: string; name: string; items: number } | null;
    at: number;
}

/** A runner's bedroom tab: where it is, who else lives there, and what's in it. Their player and admins. */
export interface BedroomView {
    /** "Vex's place, Bedroom 2: Middle class, 3 occupants", or null with nowhere to live */
    place: string | null;
    /** Others living in the same place: the host and other tenants, or the tenants of their own */
    housemates: RunnerCard[];
    furnishings: FurnishingView[];
    /** The rooms they can furnish: their own places', and the shared ones and their bedroom where they live */
    rooms: { propertyId: string; place: string; roomId: string; name: string; bedroom: boolean }[];
    /** What it all cost */
    spent: number;
}
