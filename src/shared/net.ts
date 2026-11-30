import { z } from 'zod';

// The NET Architecture designer: Cyberpunk RED's rules (core pp.209-217) with the table's house
// rules. Every house rule is a setting, so a design can follow RAW or the GM's rulings as they
// come in. Shared by the server (saving, marking bought) and the web app (building live).

// ---- Floors

export const MIN_FLOORS = 3;
export const MAX_FLOORS = 18;
/** House: a vehicle's architecture has to be portable. */
export const VEHICLE_MAX_FLOORS = 6;

export interface Tier {
    from: number;
    to: number;
    /** Most Control Nodes, or null for no limit */
    nodes: number | null;
    portable: boolean;
    /** Each floor's price at this tier */
    rate: number;
    category: string;
}

/** The purchase table (core p.217). */
export const TIERS: Tier[] = [
    { from: 3, to: 6, nodes: 2, portable: true, rate: 1_000, category: 'Very Expensive' },
    { from: 7, to: 12, nodes: 3, portable: false, rate: 5_000, category: 'Luxury' },
    { from: 13, to: 18, nodes: null, portable: false, rate: 10_000, category: 'Super Luxury' },
];

/** The tier a floor count (or a floor's own number) falls in. Under 3 counts as the first. */
export const tierOf = (floors: number): Tier => TIERS.find((t) => floors <= t.to) ?? TIERS[TIERS.length - 1];

// ---- What goes on them

/** DVs a Password, File or Control Node can have, and what each costs. */
export const NET_DVS = [6, 8, 10, 12] as const;
export const DV_PRICE: Record<number, number> = { 6: 500, 8: 1_000, 10: 5_000, 12: 10_000 };

export interface IceRule {
    key: string;
    name: string;
    type: 'Anti-Personnel' | 'Anti-Program';
    effect: string;
    price: number;
}

export const BLACK_ICE: IceRule[] = [
    { key: 'raven', name: 'Raven', type: 'Anti-Personnel', effect: 'Derezzes one Defender, then 1d6 brain damage', price: 50 },
    { key: 'wisp', name: 'Wisp', type: 'Anti-Personnel', effect: '1d6 brain damage, -1 NET Action next turn', price: 50 },
    { key: 'asp', name: 'Asp', type: 'Anti-Personnel', effect: 'Destroys one random program', price: 100 },
    { key: 'scorpion', name: 'Scorpion', type: 'Anti-Personnel', effect: '-1d6 MOVE for an hour', price: 100 },
    { key: 'skunk', name: 'Skunk', type: 'Anti-Personnel', effect: '-2 to Slide checks until derezzed; stacks', price: 100 },
    { key: 'hellhound', name: 'Hellhound', type: 'Anti-Personnel', effect: '2d6 brain damage, sets them on fire', price: 500 },
    { key: 'liche', name: 'Liche', type: 'Anti-Personnel', effect: '-1d6 INT, REF and DEX for an hour', price: 500 },
    { key: 'killer', name: 'Killer', type: 'Anti-Program', effect: '4d6 to a program; destroyed, not derezzed', price: 500 },
    { key: 'kraken', name: 'Kraken', type: 'Anti-Personnel', effect: "3d6 brain damage; can't go deeper or jack out safely next turn", price: 1_000 },
    { key: 'giant', name: 'Giant', type: 'Anti-Personnel', effect: '3d6 brain damage and unsafe jack-out, plus every Black ICE passed', price: 1_000 },
    { key: 'sabertooth', name: 'Sabertooth', type: 'Anti-Program', effect: '6d6 to a program; destroyed, not derezzed', price: 1_000 },
    { key: 'dragon', name: 'Dragon', type: 'Anti-Program', effect: 'As Sabertooth, with DEF 6 and REZ 30', price: 1_000 },
];

export interface DemonRule {
    key: string;
    name: string;
    rez: number;
    interface: number;
    actions: number;
    price: number;
}

/** Demons, all Combat Number 14. */
export const DEMONS: DemonRule[] = [
    { key: 'imp', name: 'Imp', rez: 15, interface: 3, actions: 2, price: 1_000 },
    { key: 'efreet', name: 'Efreet', rez: 25, interface: 4, actions: 3, price: 5_000 },
    { key: 'balron', name: 'Balron', rez: 30, interface: 7, actions: 4, price: 10_000 },
];

export interface ProgramRule {
    key: string;
    name: string;
    effect: string;
    price: number;
}

/** Deck programs, for spare-program downtime. */
export const PROGRAMS: ProgramRule[] = [
    { key: 'eraser', name: 'Eraser', effect: '+2 to Cloak checks', price: 20 },
    { key: 'see-ya', name: 'See Ya', effect: '+2 to Pathfinder checks', price: 20 },
    { key: 'shield', name: 'Shield', effect: "Stops the first non-Black-ICE attacker's brain damage", price: 20 },
    { key: 'worm', name: 'Worm', effect: '+2 to Backdoor checks', price: 50 },
    { key: 'armor', name: 'Armor', effect: '-4 brain damage while rezzed; once per netrun', price: 50 },
    { key: 'flak', name: 'Flak', effect: "Non-Black-ICE attackers' ATK drops to 0; once per netrun", price: 50 },
];

/** House, floor 0 only: modelled on Self-ICE (CEMK p.36). 1, 2 or 3 copies set the breach DV. */
export const DRIVE_ICE_PRICE = 500;
export const DRIVE_ICE_MAX = 3;
export const driveIceDv = (copies: number) => [0, 6, 8, 10][copies] ?? 0;

// ---- Crafting

export interface CraftCategory {
    name: string;
    /** The dearest price in it */
    upTo: number;
    dv: number;
    /** Time in days (a month is 28) */
    days: number;
    time: string;
    /** One category lower */
    materials: number;
}

/** Crafting by price category. Super Luxury takes a month per 10,000eb. */
export const CRAFT: CraftCategory[] = [
    { name: 'Cheap/Everyday', upTo: 20, dv: 9, days: 1 / 24, time: '1 hour', materials: 10 },
    { name: 'Costly', upTo: 50, dv: 13, days: 6 / 24, time: '6 hours', materials: 20 },
    { name: 'Premium', upTo: 100, dv: 17, days: 1, time: '1 day', materials: 50 },
    { name: 'Expensive', upTo: 500, dv: 21, days: 7, time: '1 week', materials: 100 },
    { name: 'Very Expensive', upTo: 1_000, dv: 24, days: 14, time: '2 weeks', materials: 500 },
    { name: 'Luxury', upTo: 5_000, dv: 29, days: 28, time: '1 month', materials: 1_000 },
    { name: 'Super Luxury', upTo: Infinity, dv: 29, days: 28, time: '1 month per 10,000eb', materials: 5_000 },
];

/** A month of downtime, for scheduling (house). */
export const MONTH_DAYS = 28;

export interface Craft {
    category: string;
    dv: number;
    days: number;
    materials: number;
}

/** What crafting something at this price takes. */
export function craftOf(price: number): Craft {
    const c = CRAFT.find((k) => price <= k.upTo)!;
    const days = c.upTo === Infinity ? MONTH_DAYS * Math.max(1, Math.ceil(price / 10_000)) : c.days;
    return { category: c.name, dv: c.dv, days, materials: c.materials };
}

/**
 * The chance a crafting roll beats the DV: base + LUCK + 1d10, where a 10 adds another d10 and
 * a 1 takes one away. Beating means going over.
 */
export function craftChance(base: number, luck: number, dv: number): number {
    const need = dv - base - luck;
    let hits = 0;
    for (let d = 1; d <= 10; d++) {
        for (let e = 1; e <= 10; e++) {
            const roll = d === 10 ? 10 + e : d === 1 ? 1 - e : d;
            if (roll > need) hits++;
        }
    }
    return hits / 100;
}

/** "12 hours", "1 day", "35.5 days". */
export function formatDays(days: number): string {
    if (days <= 0) return '0 days';
    if (days < 1) {
        const hours = Math.round(days * 24);
        return `${hours} hour${hours === 1 ? '' : 's'}`;
    }
    const d = Math.round(days * 100) / 100;
    return `${d} day${d === 1 ? '' : 's'}`;
}

// ---- Settings: house rules, each switchable to RAW

export const NET_SETTING_KEYS = ['tieredPricing', 'addFloorsLater', 'twoNodes', 'passwordBarriers', 'iceSharing', 'vehicleCap', 'floorZero', 'netrunnerCrafting', 'materials'] as const;
export type NetSettingKey = (typeof NET_SETTING_KEYS)[number];
export type NetSettings = Record<NetSettingKey, boolean>;

export const NET_SETTINGS: { key: NetSettingKey; name: string; house: string; raw: string; confirmed: boolean; note?: string }[] = [
    { key: 'tieredPricing', name: 'Floor pricing', house: "Each floor at its own tier's rate", raw: "Every floor at the architecture's tier rate", confirmed: true },
    { key: 'addFloorsLater', name: 'Add floors later', house: 'Allowed; pay only for the new floors', raw: 'Not allowed', confirmed: true },
    { key: 'twoNodes', name: 'Two nodes on one floor', house: "Allowed with a floor upgrade: +50% of its tier's rate", raw: 'Not allowed', confirmed: true },
    { key: 'passwordBarriers', name: 'Passwords', house: 'A barrier between floors', raw: 'Uses a floor', confirmed: true },
    { key: 'iceSharing', name: 'Black ICE shares a floor with a node or File', house: 'Allowed, no extra cost', raw: 'Not allowed', confirmed: false },
    { key: 'vehicleCap', name: 'Vehicle floor cap', house: '6 (it must be portable)', raw: 'None', confirmed: true },
    { key: 'floorZero', name: 'Floor 0 (vehicles)', house: "The vehicle's quickhack node and up to 3 Drive-ICE; the node doesn't count toward the limit", raw: 'None', confirmed: true },
    { key: 'netrunnerCrafting', name: 'Netrunners craft NET software', house: 'TECH + E/S Tech + Interface + 1d10', raw: "Techs only, with Maker", confirmed: true },
    { key: 'materials', name: 'Crafting materials', house: 'One price category lower', raw: 'One price category lower', confirmed: true, note: 'The default. Off if the GM waives them.' },
];

/** The table's rules. The unconfirmed one stays RAW until the GM rules on it. */
export const NET_HOUSE: NetSettings = {
    tieredPricing: true,
    addFloorsLater: true,
    twoNodes: true,
    passwordBarriers: true,
    iceSharing: false,
    vehicleCap: true,
    floorZero: true,
    netrunnerCrafting: true,
    materials: true,
};

// ---- A design

const key = z.string().trim().min(1).max(40);
const how = z.enum(['buy', 'craft']);
const dv = z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]);
const label = z.string().trim().max(60).default('');

export const netItem = z.discriminatedUnion('kind', [
    z.object({ id: key, kind: z.literal('node'), name: label, dv }),
    z.object({ id: key, kind: z.literal('file'), name: label, dv }),
    /** RAW: a Password on its own floor */
    z.object({ id: key, kind: z.literal('password'), dv }),
    z.object({ id: key, kind: z.literal('ice'), ice: z.enum(BLACK_ICE.map((i) => i.key) as [string, ...string[]]), how }),
    z.object({ id: key, kind: z.literal('demon'), demon: z.enum(DEMONS.map((d) => d.key) as [string, ...string[]]), how }),
]);
export type NetItem = z.infer<typeof netItem>;
export type NetItemKind = NetItem['kind'];

export const netFloor = z.object({
    id: key,
    items: z.array(netItem).max(8).default([]),
    /** House: upgraded to hold two Control Nodes */
    shared: z.boolean().default(false),
    /** House: a Password between this floor and the one above it */
    barrier: z.object({ id: key, dv }).nullable().default(null),
});
export type NetFloor = z.infer<typeof netFloor>;

export const netBranch = z.object({
    id: key,
    /** The main branch's floor a side branch splits off after. Null for the main branch. */
    from: z.number().int().min(1).max(MAX_FLOORS).nullable().default(null),
    floors: z.array(netFloor).max(MAX_FLOORS).default([]),
});
export type NetBranch = z.infer<typeof netBranch>;

export const netDesign = z.object({
    /** House, vehicles: floor 0, before every barrier and floor */
    floor0: z.object({ node: label, driveIce: z.number().int().min(0).max(DRIVE_ICE_MAX), how }).nullable().default(null),
    /** The main branch first, then any side branches */
    branches: z.array(netBranch).min(1).max(6),
    /** Spare deck programs to craft or buy */
    programs: z.array(z.object({ id: key, program: z.enum(PROGRAMS.map((p) => p.key) as [string, ...string[]]), how })).max(30).default([]),
});
export type NetDesign = z.infer<typeof netDesign>;

export const netSettings = z.object(Object.fromEntries(NET_SETTING_KEYS.map((k) => [k, z.boolean().default(NET_HOUSE[k])])) as Record<NetSettingKey, z.ZodDefault<z.ZodBoolean>>);

export const netCrafter = z.object({
    runnerId: z.uuid().nullable().default(null),
    /** TECH + E/S Tech + Interface (house), or a Tech's crafting base (RAW) */
    base: z.number().int().min(0).max(40).default(0),
    luck: z.number().int().min(0).max(20).default(0),
});
export type NetCrafter = z.infer<typeof netCrafter>;

/** A crew's HQ or vehicle, or a player's own. */
export const NET_KINDS = ['hq', 'vehicle', 'personal'] as const;
export type NetKind = (typeof NET_KINDS)[number];

/** Most architectures a player keeps of their own. */
export const MAX_OWN_NETS = 50;

export const netCreateInput = z.object({ kind: z.enum(['hq', 'vehicle']), vehicleId: z.uuid().nullable().default(null), name: z.string().trim().max(80).default('') });
export type NetCreateInput = z.infer<typeof netCreateInput>;

/** A player's own: what it's called, and whether it's for a vehicle (floor 0, 6 floors at most). */
export const netNewInput = z.object({ name: z.string().trim().max(80).default(''), vehicle: z.boolean().default(false) });
export type NetNewInput = z.infer<typeof netNewInput>;

export const netSaveInput = z.object({
    name: z.string().trim().max(80).default(''),
    design: netDesign,
    settings: netSettings,
    crafter: netCrafter,
    /** When the design you started from was saved, so two people can't overwrite each other */
    updatedAt: z.number().int(),
});
export type NetSaveInput = z.infer<typeof netSaveInput>;

export interface NetSummary {
    id: string;
    kind: NetKind;
    name: string;
    /** The crew vehicle it's for */
    vehicle: { id: string; name: string; nickname: string } | null;
    /** Built for a vehicle: floor 0 and the portable cap */
    forVehicle: boolean;
    crewId: string | null;
    /** Whose own it is */
    ownerName: string | null;
    /** The view-only link's token, for its owner while it's shared */
    shareToken: string | null;
    floors: number;
    valid: boolean;
    total: number;
    /** `total`: what the crew paid; `budget`: what the Server Room's budget covered of the HQ's first setup */
    bought: { at: number; by: string | null; total: number; budget: number | null } | null;
    updatedAt: number;
}

export interface NetView extends NetSummary {
    design: NetDesign;
    settings: NetSettings;
    crafter: NetCrafter;
    crafterName: string | null;
    /** What was bought, to price what's been added since */
    boughtDesign: NetDesign | null;
    /** Whether the one asking can change it */
    canEdit: boolean;
}

/** A new random ID for a floor or item. */
export const newNetId = () => Math.random().toString(36).slice(2, 10);

const floor = (): NetFloor => ({ id: newNetId(), items: [], shared: false, barrier: null });

/** A fresh design: three empty floors, and floor 0 for a vehicle. */
export function blankDesign(vehicle: boolean): NetDesign {
    return {
        floor0: vehicle ? { node: 'Vehicle controls', driveIce: 0, how: 'craft' } : null,
        branches: [{ id: newNetId(), from: null, floors: [floor(), floor(), floor()] }],
        programs: [],
    };
}

// ---- Reading a design

export const iceRule = (k: string) => BLACK_ICE.find((i) => i.key === k)!;
export const demonRule = (k: string) => DEMONS.find((d) => d.key === k)!;
export const programRule = (k: string) => PROGRAMS.find((p) => p.key === k)!;

/** Floors numbered the way the diagram reads: down the main branch, then each side branch in turn. */
export function floorNumbers(design: NetDesign): Map<string, number> {
    const numbers = new Map<string, number>();
    let n = 0;
    for (const b of design.branches) for (const f of b.floors) numbers.set(f.id, ++n);
    return numbers;
}

export const floorCount = (design: NetDesign) => design.branches.reduce((n, b) => n + b.floors.length, 0);

/** Where a floor sits, counting down from the entry: the main branch's floor N is level N, a side branch's first floor sits under the floor it splits from. */
export function levelOf(branch: NetBranch, index: number) {
    return (branch.from ?? 0) + index + 1;
}

export interface NetLine {
    /** Matches the same thing in the bought design, to price what's new */
    key: string;
    /** "3", "2-3" for a barrier, "0", or "spare" */
    floor: string;
    label: string;
    how: 'buy' | 'craft' | 'free';
    /** Price paid, or materials when crafted */
    cost: number;
    /** How many, for Drive-ICE */
    qty: number;
    craft: (Craft & { count: number }) | null;
}

export interface NetIssue {
    /** Which check, as numbered in the spec */
    check: number;
    text: string;
    floorId?: string;
}

export interface NetReport {
    floors: number;
    tier: Tier;
    portable: boolean;
    nodes: number;
    maxNodes: number | null;
    demons: number;
    maxDemons: number;
    maxFloors: number;
    lines: NetLine[];
    issues: NetIssue[];
    purchase: number;
    materials: number;
    total: number;
    /** Crafting time, in days */
    days: number;
    /** What's been added since it was bought, or null if it hasn't been */
    sinceBought: number | null;
}

export interface NetChange {
    kind: 'added' | 'removed' | 'changed';
    floor: string;
    label: string;
    /** What it was, for a change */
    was?: string;
    /** What it does to the cost and the crafting time (days) */
    cost: number;
    days: number;
}

const lineText = (l: NetLine) => (l.how === 'craft' ? `${l.label} (crafted)` : l.label);

/** What changed between two versions of a design, line by line, with what each change costs. */
export function changesBetween(before: NetReport, after: NetReport): NetChange[] {
    const old = new Map(before.lines.map((l) => [l.key, l]));
    const now = new Set(after.lines.map((l) => l.key));
    const changes: NetChange[] = [];
    for (const l of after.lines) {
        const o = old.get(l.key);
        const days = l.craft?.days ?? 0;
        if (!o) changes.push({ kind: 'added', floor: l.floor, label: lineText(l), cost: l.cost, days });
        else if (o.label !== l.label || o.cost !== l.cost || o.how !== l.how || o.floor !== l.floor)
            changes.push({ kind: 'changed', floor: l.floor, label: lineText(l), was: `${lineText(o)}${o.floor !== l.floor ? ` on ${o.floor}` : ''}`, cost: l.cost - o.cost, days: days - (o.craft?.days ?? 0) });
    }
    for (const o of before.lines) if (!now.has(o.key)) changes.push({ kind: 'removed', floor: o.floor, label: lineText(o), cost: -o.cost, days: -(o.craft?.days ?? 0) });
    return changes;
}

const ICE_PER_FLOOR = 3;
const NODES_PER_FLOOR = 2;

/** Prices, checks and the crafting list for a design under these rules. */
/** The same design with everything bought, nothing crafted. */
export function buyEverything(design: NetDesign): NetDesign {
    const d = structuredClone(design);
    if (d.floor0) d.floor0.how = 'buy';
    for (const b of d.branches) for (const f of b.floors) for (const i of f.items) if (i.kind === 'ice' || i.kind === 'demon') i.how = 'buy';
    for (const p of d.programs) p.how = 'buy';
    return d;
}

/**
 * Prices, checks and the crafting list for a design under these rules. `buyOnly`: a crew HQ's
 * initial setup, bought with the Server Room's budget, so nothing can be crafted.
 */
export function analyse(design: NetDesign, settings: NetSettings, opts: { vehicle: boolean; bought?: NetDesign | null; buyOnly?: boolean }): NetReport {
    const issues: NetIssue[] = [];
    const lines: NetLine[] = [];
    const numbers = floorNumbers(design);
    const floors = floorCount(design);
    const tier = tierOf(floors);
    const maxFloors = opts.vehicle && settings.vehicleCap ? VEHICLE_MAX_FLOORS : MAX_FLOORS;
    const rateOf = (n: number) => (settings.tieredPricing ? tierOf(n).rate : tier.rate);
    const materials = (c: Craft) => (settings.materials ? c.materials : 0);
    const iceCount = (f: NetFloor) => f.items.filter((i) => i.kind === 'ice').length;

    const buyOrCraft = (lineKey: string, where: string, name: string, price: number, mode: 'buy' | 'craft', multiplier = 1, qty = 1) => {
        if (mode === 'buy') lines.push({ key: lineKey, floor: where, label: name, how: 'buy', cost: price * multiplier * qty, qty, craft: null });
        else {
            const c = craftOf(price);
            lines.push({ key: lineKey, floor: where, label: name, how: 'craft', cost: materials(c) * qty, qty, craft: { ...c, days: c.days * qty, count: qty } });
        }
    };

    // Check 1: how many floors
    if (floors < MIN_FLOORS) issues.push({ check: 1, text: `An architecture has at least ${MIN_FLOORS} floors. This has ${floors}.` });
    if (floors > maxFloors)
        issues.push({ check: 1, text: opts.vehicle && settings.vehicleCap ? `A vehicle's architecture has to be portable: ${VEHICLE_MAX_FLOORS} floors at most. This has ${floors}.` : `An architecture has at most ${MAX_FLOORS} floors. This has ${floors}.` });
    if (opts.bought && !settings.addFloorsLater && floors > floorCount(opts.bought)) issues.push({ check: 1, text: `Floors can't be added after it's bought (RAW). It was bought with ${floorCount(opts.bought)}.` });

    // Floor 0, vehicles only
    if (design.floor0) {
        if (!opts.vehicle || !settings.floorZero) issues.push({ check: 8, text: opts.vehicle ? 'Floor 0 is a house rule that is switched off.' : 'Only a vehicle has floor 0.' });
        lines.push({ key: 'floor0-node', floor: '0', label: `Quickhack node${design.floor0.node ? `: ${design.floor0.node}` : ''}`, how: 'free', cost: 0, qty: 1, craft: null });
        if (design.floor0.driveIce > 0) buyOrCraft('drive-ice', '0', `Drive-ICE ×${design.floor0.driveIce} (breach DV${driveIceDv(design.floor0.driveIce)})`, DRIVE_ICE_PRICE, design.floor0.how, 1, design.floor0.driveIce);
    }

    let nodes = 0;
    let demons = 0;
    const main = design.branches[0];
    design.branches.forEach((b, bi) => {
        // Check 7: branches
        if (bi === 0 && b.from !== null) issues.push({ check: 7, text: "The main branch doesn't split off anything." });
        if (bi > 0) {
            if (b.from === null || b.from < 3) issues.push({ check: 7, text: 'No branch before floor 3 of the main branch.' });
            else if (b.from > main.floors.length) issues.push({ check: 7, text: `A branch splits off floor ${b.from}, but the main branch has ${main.floors.length}.` });
            if (!b.floors.length) issues.push({ check: 7, text: 'A side branch needs at least one floor.' });
            else if ((b.from ?? 0) + b.floors.length >= main.floors.length) issues.push({ check: 7, text: 'The main branch has to go deepest, so the architecture has a defined bottom. Make it longer or the side branch shorter.' });
        }

        b.floors.forEach((f, fi) => {
            const n = numbers.get(f.id)!;
            const where = String(n);
            const rate = rateOf(n);
            lines.push({ key: `floor:${f.id}`, floor: where, label: `Floor ${n}`, how: 'buy', cost: rate, qty: 1, craft: null });
            if (f.shared) {
                lines.push({ key: `shared:${f.id}`, floor: where, label: 'Shared-floor upgrade', how: 'buy', cost: rate / 2, qty: 1, craft: null });
                if (!settings.twoNodes) issues.push({ check: 3, text: `Floor ${n} has a shared-floor upgrade, but two nodes on one floor is switched off.`, floorId: f.id });
            }

            // Check 9: a Password between floors (house) or on its own floor (RAW)
            if (f.barrier) {
                const parent = bi > 0 ? main.floors[(b.from ?? 0) - 1] : undefined;
                const above = fi > 0 ? String(numbers.get(b.floors[fi - 1].id)) : bi === 0 ? (design.floor0 ? '0' : null) : parent ? String(numbers.get(parent.id)) : null;
                if (!settings.passwordBarriers) issues.push({ check: 9, text: `Floor ${n} has a Password barrier. By RAW a Password uses its own floor.`, floorId: f.id });
                else if (above === null) issues.push({ check: 9, text: `A Password sits between two floors. Nothing is above floor ${n}.`, floorId: f.id });
                lines.push({ key: `item:${f.barrier.id}`, floor: `${above ?? '?'}–${n}`, label: `Password DV${f.barrier.dv} (barrier)`, how: 'buy', cost: DV_PRICE[f.barrier.dv], qty: 1, craft: null });
            }

            const count = { node: 0, file: 0, password: 0, ice: iceCount(f), demon: 0 };
            for (const item of f.items) {
                if (item.kind === 'node') {
                    count.node++;
                    lines.push({ key: `item:${item.id}`, floor: where, label: `Control Node DV${item.dv}${item.name ? `: ${item.name}` : ''}`, how: 'buy', cost: DV_PRICE[item.dv], qty: 1, craft: null });
                } else if (item.kind === 'file') {
                    count.file++;
                    lines.push({ key: `item:${item.id}`, floor: where, label: `File DV${item.dv}${item.name ? `: ${item.name}` : ''}`, how: 'buy', cost: DV_PRICE[item.dv], qty: 1, craft: null });
                } else if (item.kind === 'password') {
                    count.password++;
                    lines.push({ key: `item:${item.id}`, floor: where, label: `Password DV${item.dv}`, how: 'buy', cost: DV_PRICE[item.dv], qty: 1, craft: null });
                } else if (item.kind === 'ice') {
                    const rule = iceRule(item.ice);
                    // RAW: stacked Black ICE costs double or triple each
                    buyOrCraft(`item:${item.id}`, where, count.ice > 1 && item.how === 'buy' ? `${rule.name} (×${count.ice} stacked)` : rule.name, rule.price, item.how, Math.min(count.ice, ICE_PER_FLOOR));
                } else {
                    count.demon++;
                    buyOrCraft(`item:${item.id}`, where, demonRule(item.demon).name, demonRule(item.demon).price, item.how);
                }
            }
            nodes += count.node;
            demons += count.demon;

            // Check 3: nodes on a floor, and one thing a floor
            if (count.node > NODES_PER_FLOOR) issues.push({ check: 3, text: `Floor ${n} has ${count.node} Control Nodes. A floor holds 2 at most.`, floorId: f.id });
            else if (count.node === 2 && !(settings.twoNodes && f.shared))
                issues.push({ check: 3, text: settings.twoNodes ? `Floor ${n} needs the shared-floor upgrade to hold two Control Nodes.` : `Floor ${n} has two Control Nodes. By RAW a floor holds one.`, floorId: f.id });
            if (count.file + count.password > 1 || (count.file + count.password > 0 && count.node > 0)) issues.push({ check: 3, text: `Floor ${n} holds one thing: a Password, a File or its Control Node${settings.twoNodes ? 's' : ''}.`, floorId: f.id });
            if (count.password && settings.passwordBarriers) issues.push({ check: 9, text: `Floor ${n} has a Password on it. With the house rule, Passwords go between floors.`, floorId: f.id });

            // Check 4: Black ICE sharing a floor
            if (count.ice && !settings.iceSharing && count.node + count.file + count.password + count.demon > 0)
                issues.push({ check: 4, text: `Floor ${n} has Black ICE with a ${count.demon ? 'Demon' : count.file ? 'File' : count.password ? 'Password' : 'Control Node'}. Black ICE goes on open floors unless ICE sharing is switched on.`, floorId: f.id });
            // Check 5: Black ICE per floor
            if (count.ice > ICE_PER_FLOOR) issues.push({ check: 5, text: `Floor ${n} has ${count.ice} Black ICE. A floor takes 3 at most.`, floorId: f.id });
            // Check 6: Demons per floor
            if (count.demon > 1) issues.push({ check: 6, text: `Floor ${n} has ${count.demon} Demons. One a floor at most.`, floorId: f.id });
        });
    });

    // Check 2: Control Nodes, floor 0's excluded
    if (tier.nodes !== null && nodes > tier.nodes) issues.push({ check: 2, text: `${floors} floors take ${tier.nodes} Control Nodes at most. This has ${nodes}.` });
    // Check 6: Demons in all
    const maxDemons = Math.max(1, Math.floor(floors / 6));
    if (demons > maxDemons) issues.push({ check: 6, text: `${floors} floors take ${maxDemons} Demon${maxDemons === 1 ? '' : 's'} at most (one per 6 floors). This has ${demons}.` });

    for (const p of design.programs) buyOrCraft(`program:${p.id}`, 'spare', programRule(p.program).name, programRule(p.program).price, p.how);

    // Check 10 (house): the initial setup is bought with the budget, not crafted
    const crafted = lines.filter((l) => l.how === 'craft');
    if (opts.buyOnly && crafted.length)
        issues.push({ check: 10, text: `The initial setup is bought with the Server Room's budget, so nothing is crafted: ${crafted.map((l) => l.label).join(', ')} ${crafted.length === 1 ? 'is' : 'are'} set to Craft.` });

    let sinceBought: number | null = null;
    if (opts.bought) {
        const before = new Map(analyse(opts.bought, settings, { vehicle: opts.vehicle }).lines.map((l) => [l.key, l.qty]));
        sinceBought = lines.reduce((sum, l) => sum + (l.qty ? (Math.max(0, l.qty - (before.get(l.key) ?? 0)) * l.cost) / l.qty : 0), 0);
    }

    const purchase = lines.filter((l) => l.how === 'buy').reduce((s, l) => s + l.cost, 0);
    const spent = lines.filter((l) => l.how === 'craft').reduce((s, l) => s + l.cost, 0);
    return {
        floors,
        tier,
        portable: floors <= VEHICLE_MAX_FLOORS,
        nodes,
        maxNodes: tier.nodes,
        demons,
        maxDemons,
        maxFloors,
        lines,
        issues,
        purchase,
        materials: spent,
        total: purchase + spent,
        days: lines.reduce((s, l) => s + (l.craft?.days ?? 0), 0),
        sinceBought,
    };
}
