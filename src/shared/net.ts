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
    /** Time in working days, which is DT (a month is 28) */
    days: number;
    time: string;
    /** One category lower (Core p. 148; Cheap is 5eb, errata v1.25). Super Luxury: half the price. */
    materials: number | 'half';
}

/** Hours in a day of downtime (the table's ruling): 1 DT is a working day */
export const WORKDAY_HOURS = 12;

/** Crafting by price category. Super Luxury takes a month per 10,000eb. */
export const CRAFT: CraftCategory[] = [
    { name: 'Cheap', upTo: 10, dv: 9, days: 1 / WORKDAY_HOURS, time: '1 hour', materials: 5 },
    { name: 'Everyday', upTo: 20, dv: 9, days: 1 / WORKDAY_HOURS, time: '1 hour', materials: 10 },
    { name: 'Costly', upTo: 50, dv: 13, days: 6 / WORKDAY_HOURS, time: '6 hours', materials: 20 },
    { name: 'Premium', upTo: 100, dv: 17, days: 1, time: '1 day', materials: 50 },
    { name: 'Expensive', upTo: 500, dv: 21, days: 7, time: '1 week', materials: 100 },
    { name: 'Very Expensive', upTo: 1_000, dv: 24, days: 14, time: '2 weeks', materials: 500 },
    { name: 'Luxury', upTo: 5_000, dv: 29, days: 28, time: '1 month', materials: 1_000 },
    { name: 'Super Luxury', upTo: Infinity, dv: 29, days: 28, time: '1 month per 10,000eb', materials: 'half' },
];

/** A category's materials, for a table: "5eb", "Half the price" */
export const materialsText = (c: CraftCategory) => (c.materials === 'half' ? 'Half the price' : `${c.materials.toLocaleString('en-GB')}eb`);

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
    return { category: c.name, dv: c.dv, days, materials: c.materials === 'half' ? Math.ceil(price / 2) : c.materials };
}

/** "6 hours", "1 day", "35.5 days". */
export function formatDays(days: number): string {
    if (days <= 0) return '0 days';
    if (days < 1) {
        const hours = Math.round(days * WORKDAY_HOURS);
        return `${hours} hour${hours === 1 ? '' : 's'}`;
    }
    const d = Math.round(days * 100) / 100;
    return `${d} day${d === 1 ? '' : 's'}`;
}

// ---- The table's house rules. Every design follows them; the switches stay so the rules read
// plainly in analyse() and the tests can check the rules each one replaces.

const NET_SETTING_KEYS = ['tieredPricing', 'addFloorsLater', 'twoNodes', 'passwordBarriers', 'iceSharing', 'vehicleCap', 'floorZero', 'netrunnerCrafting', 'materials'] as const;
export type NetSettings = Record<(typeof NET_SETTING_KEYS)[number], boolean>;

/** The table's rules, which every design follows. */
export const NET_HOUSE: NetSettings = {
    tieredPricing: true,
    addFloorsLater: true,
    twoNodes: true,
    passwordBarriers: true,
    iceSharing: true,
    vehicleCap: true,
    floorZero: true,
    netrunnerCrafting: true,
    materials: true,
};

// ---- A design

const key = z.string().trim().min(1).max(40);
const how = z.enum(['buy', 'craft']);
const dv = z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]);
/** Control Nodes, Files and Passwords: bought unless picked to craft (designs from before the choice have none) */
const dvHow = how.optional();
const label = z.string().trim().max(60).default('');

export const netItem = z.discriminatedUnion('kind', [
    z.object({ id: key, kind: z.literal('node'), name: label, dv, how: dvHow }),
    z.object({ id: key, kind: z.literal('file'), name: label, dv, how: dvHow }),
    /** RAW: a Password on its own floor */
    z.object({ id: key, kind: z.literal('password'), dv, how: dvHow }),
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
    barrier: z.object({ id: key, dv, how: dvHow }).nullable().default(null),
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


/** Who crafts what's crafted: their DT shows against the time it takes. */
export const netCrafter = z.object({ runnerId: z.uuid().nullable().default(null) });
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

/** A crew's, as its NET tab lists them: with the design, to lay out. */
export interface NetListed extends NetSummary {
    design: NetDesign;
}

export interface NetView extends NetSummary {
    design: NetDesign;
    crafter: NetCrafter;
    crafterName: string | null;
    crafted: NetCrafted;
    /** What was bought, to price what's been added since */
    boughtDesign: NetDesign | null;
    /** Whether the one asking can change it */
    canEdit: boolean;
}

/**
 * What's been crafted, by its line's key: an admin marks it once the downtime and materials are
 * spent. `what` is what was made ("ice:wisp", "node:10"), so swapping it for something else is
 * work to do again; a new name isn't. `qty` is for Drive-ICE.
 */
export const netCrafted = z.record(z.string(), z.object({ what: z.string(), qty: z.number().int().min(1) }));
export type NetCrafted = z.infer<typeof netCrafted>;

export const netCraftedInput = z.object({ keys: z.array(z.string().min(1).max(80)).min(1).max(300), crafted: z.boolean() });
export type NetCraftedInput = z.infer<typeof netCraftedInput>;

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
    /** What's made when it's crafted, and how many of them already are (see NetCrafted) */
    what: string;
    made: number;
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
    /** What's left to craft: its time in days, and its materials */
    days: number;
    toSpend: number;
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

/** How much of a line is still to craft: 1 is all of it, 0 none. */
export const toCraft = (l: NetLine) => (l.craft ? 1 - l.made / l.qty : 0);
const daysLeft = (l: NetLine) => (l.craft?.days ?? 0) * toCraft(l);

/** What changed between two versions of a design, line by line, with what each change costs. */
export function changesBetween(before: NetReport, after: NetReport): NetChange[] {
    const old = new Map(before.lines.map((l) => [l.key, l]));
    const now = new Set(after.lines.map((l) => l.key));
    const changes: NetChange[] = [];
    for (const l of after.lines) {
        const o = old.get(l.key);
        const days = daysLeft(l);
        if (!o) changes.push({ kind: 'added', floor: l.floor, label: lineText(l), cost: l.cost, days });
        else if (o.label !== l.label || o.cost !== l.cost || o.how !== l.how || o.floor !== l.floor)
            changes.push({ kind: 'changed', floor: l.floor, label: lineText(l), was: `${lineText(o)}${o.floor !== l.floor ? ` on ${o.floor}` : ''}`, cost: l.cost - o.cost, days: days - daysLeft(o) });
    }
    for (const o of before.lines) if (!now.has(o.key)) changes.push({ kind: 'removed', floor: o.floor, label: lineText(o), cost: -o.cost, days: -daysLeft(o) });
    return changes;
}

const ICE_PER_FLOOR = 3;
/** Control Nodes and Files on one floor, with the shared-floor upgrade. */
const NODES_PER_FLOOR = 2;

/** Prices, checks and the crafting list for a design under these rules. */
/** The same design with everything bought, nothing crafted. */
export function buyEverything(design: NetDesign): NetDesign {
    const d = structuredClone(design);
    if (d.floor0) d.floor0.how = 'buy';
    for (const b of d.branches)
        for (const f of b.floors) {
            for (const i of f.items) i.how = 'buy';
            if (f.barrier) f.barrier.how = 'buy';
        }
    for (const p of d.programs) p.how = 'buy';
    return d;
}

/**
 * Prices, checks and the crafting list for a design under these rules. `buyOnly`: a crew HQ's
 * initial setup, bought with the Server Room's budget, so nothing can be crafted. `crafted`: what
 * has been made already, so its time and materials aren't to spend again.
 */
export function analyse(design: NetDesign, settings: NetSettings, opts: { vehicle: boolean; bought?: NetDesign | null; buyOnly?: boolean; crafted?: NetCrafted }): NetReport {
    const issues: NetIssue[] = [];
    const lines: NetLine[] = [];
    const numbers = floorNumbers(design);
    const floors = floorCount(design);
    const tier = tierOf(floors);
    const maxFloors = opts.vehicle && settings.vehicleCap ? VEHICLE_MAX_FLOORS : MAX_FLOORS;
    const rateOf = (n: number) => (settings.tieredPricing ? tierOf(n).rate : tier.rate);
    const materials = (c: Craft) => (settings.materials ? c.materials : 0);
    const iceCount = (f: NetFloor) => f.items.filter((i) => i.kind === 'ice').length;

    const buyOrCraft = (lineKey: string, what: string, where: string, name: string, price: number, mode: 'buy' | 'craft', multiplier = 1, qty = 1) => {
        if (mode === 'buy') lines.push({ key: lineKey, floor: where, label: name, how: 'buy', cost: price * multiplier * qty, qty, craft: null, what, made: 0 });
        else {
            const c = craftOf(price);
            const done = opts.crafted?.[lineKey];
            lines.push({ key: lineKey, floor: where, label: name, how: 'craft', cost: materials(c) * multiplier * qty, qty, craft: { ...c, days: c.days * qty, count: qty }, what, made: done?.what === what ? Math.min(done.qty, qty) : 0 });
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
        lines.push({ key: 'floor0-node', floor: '0', label: `Quickhack node${design.floor0.node ? `: ${design.floor0.node}` : ''}`, how: 'free', cost: 0, qty: 1, craft: null, what: '', made: 0 });
        if (design.floor0.driveIce > 0) buyOrCraft('drive-ice', 'drive-ice', '0', `Drive-ICE ×${design.floor0.driveIce} (breach DV${driveIceDv(design.floor0.driveIce)})`, DRIVE_ICE_PRICE, design.floor0.how, 1, design.floor0.driveIce);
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
            lines.push({ key: `floor:${f.id}`, floor: where, label: `Floor ${n}`, how: 'buy', cost: rate, qty: 1, craft: null, what: '', made: 0 });
            if (f.shared) {
                lines.push({ key: `shared:${f.id}`, floor: where, label: 'Shared-floor upgrade', how: 'buy', cost: rate / 2, qty: 1, craft: null, what: '', made: 0 });
                if (!settings.twoNodes) issues.push({ check: 3, text: `Floor ${n} has a shared-floor upgrade, but two nodes on one floor is switched off.`, floorId: f.id });
            }

            // Check 9: a Password between floors (house) or on its own floor (RAW)
            if (f.barrier) {
                const parent = bi > 0 ? main.floors[(b.from ?? 0) - 1] : undefined;
                // Before floor 1 it sits between the way in (or floor 0) and the first floor
                const above = fi > 0 ? String(numbers.get(b.floors[fi - 1].id)) : bi === 0 ? (design.floor0 ? '0' : 'entry') : parent ? String(numbers.get(parent.id)) : null;
                if (!settings.passwordBarriers) issues.push({ check: 9, text: `Floor ${n} has a Password barrier. By RAW a Password uses its own floor.`, floorId: f.id });
                else if (above === null) issues.push({ check: 9, text: `A Password sits between two floors. Nothing is above floor ${n}.`, floorId: f.id });
                buyOrCraft(`item:${f.barrier.id}`, `password:${f.barrier.dv}`, `${above ?? '?'}–${n}`, `Password DV${f.barrier.dv} (barrier)`, DV_PRICE[f.barrier.dv], f.barrier.how ?? 'buy');
            }

            const count = { node: 0, file: 0, password: 0, ice: iceCount(f), demon: 0 };
            for (const item of f.items) {
                if (item.kind === 'node') {
                    count.node++;
                    buyOrCraft(`item:${item.id}`, `node:${item.dv}`, where, `Control Node DV${item.dv}${item.name ? `: ${item.name}` : ''}`, DV_PRICE[item.dv], item.how ?? 'buy');
                } else if (item.kind === 'file') {
                    count.file++;
                    buyOrCraft(`item:${item.id}`, `file:${item.dv}`, where, `File DV${item.dv}${item.name ? `: ${item.name}` : ''}`, DV_PRICE[item.dv], item.how ?? 'buy');
                } else if (item.kind === 'password') {
                    count.password++;
                    buyOrCraft(`item:${item.id}`, `password:${item.dv}`, where, `Password DV${item.dv}`, DV_PRICE[item.dv], item.how ?? 'buy');
                } else if (item.kind === 'ice') {
                    const rule = iceRule(item.ice);
                    // RAW: stacked Black ICE costs double or triple each to buy; at this table its materials double or triple too when crafted
                    buyOrCraft(`item:${item.id}`, `ice:${item.ice}`, where, count.ice > 1 ? `${rule.name} (${count.ice} stacked, ×${Math.min(count.ice, ICE_PER_FLOOR)} ${item.how === 'buy' ? 'price' : 'materials'})` : rule.name, rule.price, item.how, Math.min(count.ice, ICE_PER_FLOOR));
                } else {
                    count.demon++;
                    buyOrCraft(`item:${item.id}`, `demon:${item.demon}`, where, demonRule(item.demon).name, demonRule(item.demon).price, item.how);
                }
            }
            nodes += count.node;
            demons += count.demon;

            // Check 3: nodes on a floor, and one thing a floor
            // House: Control Nodes and Files fill a floor one apiece; the shared-floor upgrade makes room for a second
            const held = count.node + count.file;
            const what = (k: number) => (count.file === 0 ? `${k} Control Nodes` : count.node === 0 ? `${k} Files` : 'a Control Node and a File');
            if (held > NODES_PER_FLOOR) issues.push({ check: 3, text: `Floor ${n} holds ${count.node} Control Node${count.node === 1 ? '' : 's'} and ${count.file} File${count.file === 1 ? '' : 's'}. Two at most, with the shared-floor upgrade.`, floorId: f.id });
            else if (held === 2 && !(settings.twoNodes && f.shared))
                issues.push({ check: 3, text: settings.twoNodes ? `Floor ${n} needs the shared-floor upgrade to hold ${what(2)}.` : `Floor ${n} holds ${what(2)}. By RAW a floor holds one.`, floorId: f.id });
            if (count.password && (count.file || count.node || count.password > 1)) issues.push({ check: 3, text: `Floor ${n}'s Password fills the floor (RAW).`, floorId: f.id });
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

    for (const p of design.programs) buyOrCraft(`program:${p.id}`, `program:${p.program}`, 'spare', programRule(p.program).name, programRule(p.program).price, p.how);

    // Check 10 (house): the initial setup is bought with the budget, not crafted
    const crafted = lines.filter((l) => l.how === 'craft');
    if (opts.buyOnly && crafted.length)
        issues.push({ check: 10, text: `The initial setup is bought with the Server Room's budget, so nothing is crafted: ${crafted.map((l) => l.label).join(', ')} ${crafted.length === 1 ? 'is' : 'are'} set to Craft.` });

    let sinceBought: number | null = null;
    if (opts.bought) {
        const before = new Map(analyse(opts.bought, settings, { vehicle: opts.vehicle }).lines.map((l) => [l.key, l.qty]));
        sinceBought = lines.reduce((sum, l) => sum + (l.qty ? (Math.max(0, l.qty - Math.max(before.get(l.key) ?? 0, l.made)) * l.cost) / l.qty : 0), 0);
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
        days: lines.reduce((s, l) => s + daysLeft(l), 0),
        toSpend: lines.reduce((s, l) => s + l.cost * toCraft(l), 0),
        sinceBought,
    };
}
