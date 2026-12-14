import { z } from 'zod';
import { BLACK_ICE, driveIceDv, iceRule, NET_DVS, newNetId } from './net';

// A runner's Neuroport as a NET Architecture: what gets in a Netrunner's way between Jacking In
// and Quickhacking them. Bare, it's one floor. Self-ICE puts Passwalls over it, and a Firewall
// Port, a connected Cyberdeck's Black ICE and a Camlink Headset add floors (Edgerunners Mission
// Kit, The Jacket, Corgo's 77 Collection). Its owner puts them in any order, but the bottom floor
// stays at the bottom. Shared by the server (saving) and the web app (building live).

/** Most installations of Self-ICE. An Integrated Netstation is one of them. */
export const SELF_ICE_MAX = 3;
/** The Holophone's Control Node, on the bottom floor with the Quickhack node */
export const HOLOPHONE_DV = 10;
/** Most floors borrowed from a deck, and most drones synced: far past what anyone has */
const MAX_EXTRA = 12;

export const NEUROPORT_PRICES = { selfIce: 500, firewall: 1_000, camlink: 1_000, netstation: 5_000 } as const;

const key = z.string().min(1).max(40);
const ice = z.enum(BLACK_ICE.map((i) => i.key) as [string, ...string[]]);

export const neuroportPart = z.discriminatedUnion('kind', [
    z.object({
        id: key,
        kind: z.literal('passwall'),
        from: z.enum(['self-ice', 'netstation']),
        /** Its Firewall Port: a floor for one Black ICE (null while it's empty), before the Passwall or after it */
        firewall: z.object({ ice: ice.nullable(), side: z.enum(['front', 'behind']) }).nullable(),
    }),
    /** A floor for Black ICE on the Cyberdeck they're connected to */
    z.object({ id: key, kind: z.literal('deck'), ice }),
    /** A drone synced through a Camlink Headset: its Control Node. The book gives those no DV. */
    z.object({ id: key, kind: z.literal('camlink'), name: z.string().trim().max(60), dv: z.union(NET_DVS.map((dv) => z.literal(dv))).nullable() }),
]);
export type NeuroportPart = z.infer<typeof neuroportPart>;
export type Passwall = Extract<NeuroportPart, { kind: 'passwall' }>;

const count = (parts: NeuroportPart[], kind: NeuroportPart['kind']) => parts.filter((p) => p.kind === kind).length;

export const neuroportDesign = z
    .object({
        /** From the entry down, without the bottom floor */
        parts: z.array(neuroportPart).max(SELF_ICE_MAX + MAX_EXTRA * 2),
        /** Whether they're connected to their Cyberdeck: its Black ICE is only there while they are */
        deck: z.boolean(),
    })
    .refine((d) => count(d.parts, 'passwall') <= SELF_ICE_MAX, `${SELF_ICE_MAX} installations of Self-ICE at most.`)
    .refine((d) => d.parts.filter((p) => p.kind === 'passwall' && p.from === 'netstation').length <= 1, 'One Integrated Netstation at most.')
    .refine((d) => count(d.parts, 'deck') <= MAX_EXTRA, `${MAX_EXTRA} Black ICE from a Cyberdeck at most.`)
    .refine((d) => count(d.parts, 'camlink') <= MAX_EXTRA, `${MAX_EXTRA} drones at most.`);
export type NeuroportDesign = z.infer<typeof neuroportDesign>;

export const neuroportInput = z.object({ on: z.boolean().optional(), design: neuroportDesign.optional() }).refine((i) => i.on !== undefined || i.design, 'Nothing to change.');
export type NeuroportInput = z.infer<typeof neuroportInput>;

export interface NeuroportView {
    /** Whether the runner has a Neuroport tab: their player turns it on */
    on: boolean;
    design: NeuroportDesign;
}

/** A Neuroport with nothing added */
export const BARE_NEUROPORT: NeuroportDesign = { parts: [], deck: true };

/** A saved one. Anything that isn't one is a bare Neuroport. */
export const savedNeuroport = (saved: unknown): NeuroportDesign => neuroportDesign.safeParse(saved).data ?? BARE_NEUROPORT;

export function newPart(what: 'self-ice' | 'netstation' | 'deck' | 'camlink'): NeuroportPart {
    const id = newNetId();
    if (what === 'deck') return { id, kind: 'deck', ice: 'raven' };
    if (what === 'camlink') return { id, kind: 'camlink', name: '', dv: null };
    return { id, kind: 'passwall', from: what, firewall: null };
}

/** A level of it, from the entry down. Passwalls sit between floors, so they've no number. */
export type NeuroportRow =
    | { id: string; type: 'passwall'; dv: number }
    | { id: string; type: 'floor'; number: number; contents: { text: string; tone: 'plain' | 'ice' | 'muted' }[]; dv: number | null };

export interface NeuroportReport {
    rows: NeuroportRow[];
    floors: number;
    passwalls: number;
    /** Every Passwall's DV to Breach. 0 with none. */
    breachDv: number;
    /** What it cost, without the deck and its Black ICE */
    lines: { name: string; count: number; price: number }[];
    total: number;
}

export function neuroportReport({ parts, deck }: NeuroportDesign): NeuroportReport {
    const walls = parts.filter((p) => p.kind === 'passwall');
    const breachDv = driveIceDv(walls.length);
    const rows: NeuroportRow[] = [];
    let floors = 0;
    const floor = (id: string, contents: Extract<NeuroportRow, { type: 'floor' }>['contents'], dv: number | null = null) => rows.push({ id, type: 'floor', number: ++floors, contents, dv });
    for (const p of parts) {
        if (p.kind === 'deck') {
            if (deck) floor(p.id, [{ text: iceRule(p.ice).name, tone: 'ice' }, { text: 'From the Cyberdeck', tone: 'muted' }]);
        } else if (p.kind === 'camlink') {
            floor(p.id, [{ text: `Control Node: ${p.name || 'drone'}`, tone: 'plain' }], p.dv);
        } else {
            const { firewall } = p;
            const port = () => firewall && floor(`${p.id}-port`, [firewall.ice ? { text: iceRule(firewall.ice).name, tone: 'ice' } : { text: 'Empty', tone: 'muted' }, { text: 'Firewall Port', tone: 'muted' }]);
            if (firewall?.side === 'front') port();
            rows.push({ id: p.id, type: 'passwall', dv: breachDv });
            if (firewall?.side === 'behind') port();
        }
    }
    floor('bottom', [{ text: 'Control Node: Holophone', tone: 'plain' }, { text: 'Quickhack node', tone: 'plain' }], HOLOPHONE_DV);

    const ports = walls.flatMap((w) => w.firewall ?? []);
    const bought = new Map<string, number>();
    for (const { ice: k } of ports) if (k) bought.set(k, (bought.get(k) ?? 0) + 1);
    const lines = [
        { name: 'Self-ICE', count: walls.filter((w) => w.from === 'self-ice').length, price: NEUROPORT_PRICES.selfIce },
        { name: 'Integrated Netstation', count: walls.filter((w) => w.from === 'netstation').length, price: NEUROPORT_PRICES.netstation },
        { name: 'Firewall Port', count: ports.length, price: NEUROPORT_PRICES.firewall },
        ...[...bought].map(([k, n]) => ({ name: iceRule(k).name, count: n, price: iceRule(k).price })),
        // One headset, however many drones
        { name: 'Camlink Headset', count: parts.some((p) => p.kind === 'camlink') ? 1 : 0, price: NEUROPORT_PRICES.camlink },
    ].filter((l) => l.count);
    return { rows, floors, passwalls: walls.length, breachDv, lines, total: lines.reduce((sum, l) => sum + l.count * l.price, 0) };
}
