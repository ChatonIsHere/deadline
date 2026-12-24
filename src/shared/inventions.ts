import { z } from 'zod';
import { type EntryData, type EntryField, entryFields, type EntryValue, HOMEBREW_KINDS, type HomebrewKind, readField } from './compendium/homebrew';
import { CHECK_DIE, type QuinnRoll } from './dice';
import { craftOf } from './net';

// Inventions: a player proposes one for a runner, an admin edits it and sends it back or prices
// it, round and round until the player accepts the price. Then the runner invents it (their DT,
// and the roll the book asks for) or, commissioned from an NPC Tech, simply has it. Known, it's a
// schematic in their files, and its player can put it in the compendium.
//
// The rules: Core Rulebook pp. 148–149 (Invention, Upgrade and Fabrication Expertise), Invented
// Tech Upgrades DLC v1.1 (the Thermometer, Cost #1 and Cost #2, buying from NPC Techs), and No
// Place Like Home p. 5 (an Upgraded Medbay or Server Room lets a Medtech or Netrunner invent as a
// Tech). What it is, is a compendium entry of one of the homebrew tables (a drug is one in
// "drugs", a program one in "programs"), so it goes in the compendium as it is.

/** Invented by the runner, or commissioned from an NPC Tech who already knows how (the DLC's way, upgrades only) */
export const INVENTION_ROUTES = ['invent', 'commission'] as const;
export type InventionRoute = (typeof INVENTION_ROUTES)[number];

/** Who invents it: a Tech, or a Medtech or Netrunner their crew's Upgraded Medbay or Server Room lets make things as one */
export const INVENTOR_ROLES = ['Tech', 'Medtech', 'Netrunner'] as const;
export type InventorRole = (typeof INVENTOR_ROLES)[number];

/**
 * sent: waiting for an admin. returned: an admin sent it back to change. priced: an admin set its
 * price, for the player to accept or send back. accepted: the runner's inventing it. known: they
 * know how to make it. declined and withdrawn: finished with, kept to read.
 */
export const INVENTION_STATUSES = ['sent', 'returned', 'priced', 'accepted', 'known', 'declined', 'withdrawn'] as const;
export type InventionStatus = (typeof INVENTION_STATUSES)[number];
/** Still being worked out between the player and the admins */
export const OPEN_STATUSES: readonly InventionStatus[] = ['sent', 'returned', 'priced'];
export const isOpen = (s: InventionStatus) => OPEN_STATUSES.includes(s);
/** Waiting on its player: to change it, or to take the price */
export const playersTurn = (s: InventionStatus) => s === 'returned' || s === 'priced';

/** Most inventions one player can have open at once */
export const MAX_OPEN = 10;
export const MAX_NOTE = 1000;
export const MAX_REFS = 6;

/**
 * The price categories an invention can be, with the DV and time to invent it (Core p. 149). An
 * upgrade can be Premium (the DLC's Mild); anything else starts at Expensive (Core p. 149). Super
 * Luxury takes a month per 10,000eb, rounded up (the table's ruling). Heat is the DLC's Thermometer.
 */
export const CATEGORIES = [
    {
        key: 'premium',
        name: 'Premium',
        price: 100,
        dv: 17,
        dt: 1,
        time: '1 day',
        heat: 'Mild',
    },
    {
        key: 'expensive',
        name: 'Expensive',
        price: 500,
        dv: 21,
        dt: 7,
        time: '1 week',
        heat: 'Medium',
    },
    {
        key: 'very-expensive',
        name: 'Very Expensive',
        price: 1_000,
        dv: 24,
        dt: 14,
        time: '2 weeks',
        heat: 'Hot',
    },
    {
        key: 'luxury',
        name: 'Luxury',
        price: 5_000,
        dv: 29,
        dt: 28,
        time: '1 month',
        heat: 'Extra Hot',
    },
    {
        key: 'super-luxury',
        name: 'Super Luxury',
        price: 10_000,
        dv: 29,
        dt: 28,
        time: '1 month per 10,000eb',
        heat: 'Diablo',
    },
] as const;
export type CategoryKey = (typeof CATEGORIES)[number]['key'];
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key) as [CategoryKey, ...CategoryKey[]];
export const categoryOf = (key: CategoryKey): Category => CATEGORIES.find((c) => c.key === key)!;
export const SUPER_LUXURY_FROM = 10_000;
/** A month of downtime */
export const MONTH_DT = 28;

/** The cheapest it can be: Premium for an upgrade, Expensive for anything else */
export const lowestCategory = (upgrade: boolean): CategoryKey => (upgrade ? 'premium' : 'expensive');
export const categoriesFor = (upgrade: boolean) => CATEGORIES.slice(upgrade ? 0 : 1);

/** The TECH Skills a Tech repairs (and so invents and upgrades) with (Core pp. 139–142, FAQ v1.3) */
export const REPAIR_SKILLS = ['Basic Tech', 'Cybertech', 'Electronics/Security Tech', 'Weaponstech', 'Land Vehicle Tech', 'Sea Vehicle Tech', 'Air Vehicle Tech', 'Medical Tech'] as const;

/** The Skill that usually repairs what's in a table, to start from */
export const SKILL_FOR: Record<HomebrewKind, (typeof REPAIR_SKILLS)[number]> = {
    'weapons': 'Weaponstech',
    'ammo': 'Weaponstech',
    'attachments': 'Weaponstech',
    'armor': 'Basic Tech',
    'cyberware': 'Cybertech',
    'gear': 'Basic Tech',
    'drugs': 'Basic Tech',
    'vehicles': 'Land Vehicle Tech',
    'drones': 'Electronics/Security Tech',
    'vehicle-upgrades': 'Land Vehicle Tech',
    'programs': 'Electronics/Security Tech',
    'hardware': 'Electronics/Security Tech',
};

/** The tables a Medtech with an Upgraded Medbay, and a Netrunner with an Upgraded Server Room, can invent in (No Place Like Home p. 5) */
const ROLE_TABLES: Record<Exclude<InventorRole, 'Tech'>, { improvement: string; tables: HomebrewKind[] }> = {
    Medtech: { improvement: 'medbay', tables: ['drugs'] },
    Netrunner: { improvement: 'server-room', tables: ['programs', 'hardware'] },
};

/** What a runner can invent as: each role, and the tables it can invent in. A Tech can invent anything. */
export function inventsAs(roles: string[], improvements: { key: string; upgrades: number }[]): { as: InventorRole; tables: readonly HomebrewKind[] }[] {
    const out: { as: InventorRole; tables: readonly HomebrewKind[] }[] = [];
    if (roles.includes('Tech')) out.push({ as: 'Tech', tables: HOMEBREW_KINDS });
    for (const as of ['Medtech', 'Netrunner'] as const) {
        const { improvement, tables } = ROLE_TABLES[as];
        if (roles.includes(as) && improvements.some((i) => i.key === improvement && i.upgrades >= 1)) out.push({ as, tables });
    }
    return out;
}

/** Why they can't invent as that role in that table, or nothing when they can */
export function inventProblem(as: InventorRole, table: HomebrewKind, can: ReturnType<typeof inventsAs>): string | null {
    const role = can.find((c) => c.as === as);
    if (as === 'Tech') return role ? null : 'Only a Tech can invent that. Commission an upgrade from an NPC Tech instead.';
    const { tables } = ROLE_TABLES[as];
    if (!role) return as === 'Medtech' ? 'A Medtech needs their crew to have an Upgraded Medbay to invent.' : 'A Netrunner needs their crew to have an Upgraded Server Room to invent.';
    return tables.includes(table) ? null : as === 'Medtech' ? 'A Medtech invents street drugs.' : 'A Netrunner invents cyberdecks, hardware and programs.';
}

/** What's added to the d10 to invent it */
export function inventionBonus(as: InventorRole, skill: string | undefined, interfaceRank: number | null): string {
    if (as === 'Medtech') return 'TECH + Science (Chemistry) + Medical Tech';
    if (as === 'Netrunner') return `TECH + Electronics/Security Tech + Interface${interfaceRank ? ` (${interfaceRank})` : ''}`;
    return `TECH + ${skill || 'repair Skill'} + Invention`;
}
/** The whole roll, from what's added to it */
export const checkRoll = (bonus: string) => `${bonus} + ${CHECK_DIE}`;
/** A Check works when it beats the DV */
export const beats = (total: number, dv: number) => total > dv;

// ---- What they write

/** What the proposal says beside the entry itself: what it goes in, how it works, its downsides */
const PROPOSAL: Record<string, EntryField> = {
    fits: {
        key: 'fits',
        label: 'Goes in',
        type: 'line',
        required: true,
        max: 200,
        placeholder: 'e.g. Any firearm',
        help: 'what it can be fitted to. an item takes one upgrade, invented ones included.',
    },
    skill: {
        key: 'skill',
        label: 'Repair Skill',
        type: 'choice',
        required: true,
        options: REPAIR_SKILLS,
        help: 'the TECH Skill that repairs it, or the item it upgrades. it goes in the roll.',
    },
    how: {
        key: 'how',
        label: 'How it works',
        type: 'text',
        required: true,
        max: 2000,
        help: 'the mechanism, in tech that exists in the 2070s. the book says to be as precise as you can.',
    },
    downsides: {
        key: 'downsides',
        label: 'Downsides',
        type: 'text',
        max: 1000,
        help: 'what it costs to use. a real downside can bring the price down a step.',
    },
};

/** The fields of the proposal itself, for one like this */
export function proposalFields(i: { upgrade: boolean; route: InventionRoute; as: InventorRole | null }): EntryField[] {
    return [...(i.upgrade ? [PROPOSAL.fits] : []), ...(i.route === 'invent' && i.as === 'Tech' ? [PROPOSAL.skill] : []), PROPOSAL.how, PROPOSAL.downsides];
}

/** What it is, as its table's entry: all of the table's fields but the price, which an admin sets */
export const thingFields = (table: HomebrewKind): EntryField[] => entryFields(table).filter((f) => f.key !== 'cost' && f.key !== 'unit');

/** An item it's compared with: something like it, and why */
export interface InventionRef {
    name: string;
    /** A compendium link ("/compendium/weapons/heavy-pistol"), when it's one from there */
    link: string | null;
    why: string;
}

const ref = z.object({
    name: z.string().trim().min(1, 'Name each item.').max(80),
    link: z
        .string()
        .max(200)
        .regex(/^\/compendium\/[a-z-]+\/[a-z0-9-]+$/)
        .nullable(),
    why: z.string().trim().max(200),
});

/** Checks and tidies one set of fields: what's kept, and what's wrong by field */
function readFields(fields: EntryField[], raw: Record<string, unknown>): { data: EntryData; errors: Record<string, string> } {
    const data: EntryData = {};
    const errors: Record<string, string> = {};
    for (const f of fields) {
        const { value, error } = readField(f, raw[f.key]);
        if (error) errors[f.key] = error;
        else if (value !== undefined) data[f.key] = value;
    }
    return { data, errors };
}

/** The kind of thing, fixed once it's sent */
export const inventionShape = z.object({
    route: z.enum(INVENTION_ROUTES),
    /** Who invents it. Null when it's commissioned. */
    as: z.enum(INVENTOR_ROLES).nullable(),
    /** An upgrade to an item, or a new item */
    upgrade: z.boolean(),
    table: z.enum(HOMEBREW_KINDS),
});
export type InventionShape = z.infer<typeof inventionShape>;

/** What it says: the entry, the proposal around it, what it's compared with and a sketch */
const contents = z.object({
    data: z.record(z.string(), z.unknown()),
    proposal: z.record(z.string(), z.unknown()),
    refs: z.array(ref).max(MAX_REFS, `${MAX_REFS} items at most.`),
    imageId: z.uuid().nullable(),
});
export interface InventionContents {
    data: EntryData;
    proposal: EntryData;
    refs: InventionRef[];
    imageId: string | null;
}

/** Everything wrong with what it says, by field ("data.name", "proposal.how", "refs") */
export function readContents(shape: InventionShape, raw: z.infer<typeof contents>): { contents: InventionContents; errors: Record<string, string> } {
    const thing = readFields(thingFields(shape.table), raw.data);
    const proposal = readFields(proposalFields(shape), raw.proposal);
    const errors: Record<string, string> = {
        ...Object.fromEntries(Object.entries(thing.errors).map(([k, v]) => [`data.${k}`, v])),
        ...Object.fromEntries(Object.entries(proposal.errors).map(([k, v]) => [`proposal.${k}`, v])),
    };
    if (!raw.refs.length) errors.refs = 'Name at least one item it compares with.';
    return {
        contents: {
            data: thing.data,
            proposal: proposal.data,
            refs: raw.refs,
            imageId: raw.imageId,
        },
        errors,
    };
}

/** Its label, for an error from the server */
function labelOf(shape: InventionShape, key: string): string {
    const [part, field] = key.split('.');
    if (part === 'refs') return 'Compared with';
    const fields = part === 'data' ? thingFields(shape.table) : proposalFields(shape);
    return fields.find((f) => f.key === field)?.label ?? field;
}

const checked = <T extends z.infer<typeof contents> & { shape: InventionShape }>(input: T, ctx: z.RefinementCtx) => {
    const { contents: read, errors } = readContents(input.shape, input);
    for (const [key, message] of Object.entries(errors))
        ctx.addIssue({
            code: 'custom',
            path: key.split('.'),
            message: `${labelOf(input.shape, key)}: ${message}`,
        });
    return read;
};

/** Proposing one for a runner */
export const inventionInput = contents
    .extend({
        runnerId: z.uuid(),
        shape: inventionShape,
        note: z.string().trim().max(MAX_NOTE).default(''),
    })
    .transform((input, ctx) => {
        if (input.shape.route === 'commission' && (!input.shape.upgrade || input.shape.as))
            ctx.addIssue({
                code: 'custom',
                message: 'Only upgrades are commissioned from NPC Techs.',
            });
        if (input.shape.route === 'invent' && !input.shape.as) ctx.addIssue({ code: 'custom', message: 'Say who invents it.' });
        return {
            runnerId: input.runnerId,
            shape: input.shape,
            note: input.note,
            ...checked(input, ctx),
        };
    });
export type InventionInput = z.infer<typeof inventionInput>;

// ---- The admins' side

/** NPC Techs sell a commissioned upgrade as a kit for the runner's own Tech to fit, fit it themselves, or either */
export const OFFERS = ['kit', 'install', 'both'] as const;
export type Offer = (typeof OFFERS)[number];
export const OFFER_TEXT: Record<Offer, string> = {
    kit: 'Sells it as a kit',
    install: 'Fits it',
    both: 'Sells it as a kit or fits it',
};

/**
 * What an admin sets: its category, and the price that goes with it (the category's own unless
 * they change it: an item's price, or an upgrade's Cost #2, which the DLC halves when it takes two
 * to work). A street drug's dose has a price of its own. An upgrade's Cost #1 and the DV to fit it
 * are the item's unless they say otherwise. A commission says who sells it, and how.
 */
export const inventionPricing = z.object({
    category: z.enum(CATEGORY_KEYS),
    price: z.number().int().min(1, 'A price of 1eb or more.').max(100_000_000),
    dose: z.number().int().min(1).max(1_000_000).nullable().default(null),
    cost1: z.string().trim().max(120).nullable().default(null),
    installDv: z.number().int().min(1).max(40).nullable().default(null),
    npc: z.string().trim().max(80).nullable().default(null),
    offer: z.enum(OFFERS).nullable().default(null),
    /** A street drug's doses from one batch: one Fabrication Check's time and materials (the table's ruling: the admin sets it) */
    batch: z.number().int().min(1).max(100).nullable().default(null),
    /** A commission's blueprint: whether the NPC Tech hands it over too, and what extra they want for it (none: it comes with it). An invention's own always comes. */
    blueprint: z.boolean().default(false),
    blueprintCost: z.number().int().min(1).max(100_000_000).nullable().default(null),
});
export type InventionPricing = z.infer<typeof inventionPricing>;

/** What's wrong with a price for one like this, or nothing */
export function pricingProblem(shape: InventionShape, p: InventionPricing): string | null {
    const lowest = CATEGORY_KEYS.indexOf(lowestCategory(shape.upgrade));
    if (CATEGORY_KEYS.indexOf(p.category) < lowest) return shape.upgrade ? 'An upgrade is Premium at the lowest.' : 'An invention is Expensive at the lowest.';
    if (p.category === 'super-luxury' && p.price < SUPER_LUXURY_FROM) return 'Super Luxury is 10,000eb or more.';
    if (shape.table === 'drugs' && !shape.upgrade && !p.dose) return 'Give a price for a dose.';
    if (shape.table === 'drugs' && !shape.upgrade && !p.batch) return 'Say how many doses a batch makes.';
    if (shape.route === 'commission' && (!p.npc || !p.offer)) return 'Say which NPC Tech sells it, and how.';
    if (p.blueprintCost && !p.blueprint) return 'A cost for the blueprint needs the blueprint to come with it.';
    return null;
}

/** DT to invent it: the category's time, a month per 10,000eb for Super Luxury */
export function inventionDt(p: Pick<InventionPricing, 'category' | 'price'>): number {
    return p.category === 'super-luxury' ? MONTH_DT * Math.max(1, Math.ceil(p.price / SUPER_LUXURY_FROM)) : categoryOf(p.category).dt;
}
/** The DT put in by the time they find out whether it works: halfway, rounded up (Core p. 149) */
export const halfwayDt = (p: Pick<InventionPricing, 'category' | 'price'>) => Math.ceil(inventionDt(p) / 2);

/** Materials to make one with Fabrication: a category below its own (Core p. 148), half its price for Super Luxury */
const FABRICATION: Record<CategoryKey, number> = {
    'premium': 50,
    'expensive': 100,
    'very-expensive': 500,
    'luxury': 1_000,
    'super-luxury': 0,
};
export const fabricationMaterials = (p: Pick<InventionPricing, 'category' | 'price'>) => (p.category === 'super-luxury' ? Math.ceil(p.price / 2) : FABRICATION[p.category]);

// ---- Making and fitting

/**
 * Once it's known, the runner makes it (Fabrication: a new item, or batches of a street drug) or
 * fits it to an item (Upgrade Expertise). The table's rulings: each item, or batch of doses, is its
 * own roll with the same bonus, all made halfway through as when inventing; each that fails loses
 * its part of that half, keeps its materials and is tried again; time is whole DT for the lot,
 * rounded up; and what's made goes in a container they pick.
 */
export const JOB_KINDS = ['make', 'fit'] as const;
export type JobKind = (typeof JOB_KINDS)[number];
/** Most made at once */
export const MAX_BATCH = 50;

/**
 * Whether the runner has its blueprint: always for one they invented, and for a commission only
 * when the admin who priced it had the NPC Tech hand it over. Without it there's no schematic, and
 * nothing to make or fit from.
 */
export const hasBlueprint = (i: { route: InventionRoute; pricing: Pick<InventionPricing, 'blueprint'> | null }) => i.route === 'invent' || !!i.pricing?.blueprint;

/** Fitting needs Upgrade Expertise; making, Fabrication. Medtechs and Netrunners use the same stand-ins as for inventing. */
export const jobKindOf = (i: { upgrade: boolean }): JobKind => (i.upgrade ? 'fit' : 'make');

/** What's added to the d10 to make or fit it */
export function jobBonus(as: InventorRole, kind: JobKind, skill: string | undefined, interfaceRank: number | null): string {
    if (as !== 'Tech') return inventionBonus(as, skill, interfaceRank);
    return `TECH + ${skill || 'repair Skill'} + ${kind === 'fit' ? 'Upgrade' : 'Fabrication'}`;
}

/** Who makes or fits it: its inventor's role, or a Tech for a commissioned one (fitting a kit) */
export const makerRole = (i: { route: InventionRoute; as: InventorRole | null }): InventorRole => (i.route === 'commission' ? 'Tech' : (i.as ?? 'Tech'));

/** Why the runner can't make or fit it (as their role, in its table), or nothing when they can */
export function makeProblem(as: InventorRole, table: HomebrewKind, kind: JobKind, can: ReturnType<typeof inventsAs>): string | null {
    const verb = kind === 'fit' ? 'fit' : 'make';
    const role = can.find((c) => c.as === as);
    if (as === 'Tech') return role ? null : `Only a Tech can ${verb} it.`;
    if (!role) return as === 'Medtech' ? `A Medtech needs their crew's Upgraded Medbay to ${verb} it.` : `A Netrunner needs their crew's Upgraded Server Room to ${verb} it.`;
    return role.tables.includes(table) ? null : `Only a Tech can ${verb} it.`;
}

/**
 * Paying for it from the bank: the account, or none when it's paid already or they don't bank, and
 * what it came to when that isn't what the board makes it (parts scavenged, a Fixer's discount)
 */
const paying = {
    accountId: z.uuid().nullish(),
    paid: z.number().int().min(0, 'Enter 0 or more.').max(100_000_000).nullish(),
};
export type Paying = { accountId?: string | null; paid?: number | null };

/** Starting a job: how many (items, or batches of doses), or the item it's fitted to and that item's price, and where what's made goes */
export const jobInput = z.object({
    version: z.number().int(),
    quantity: z.number().int().min(1, 'Make 1 or more.').max(MAX_BATCH, `${MAX_BATCH} at once at most.`).default(1),
    item: z.string().trim().max(120).nullable().default(null),
    itemPrice: z.number().int().min(1, "Give the item's price.").max(100_000_000).nullable().default(null),
    container: z
        .object({ owner: z.object({ kind: z.enum(['runners', 'crews']), id: z.uuid() }), id: z.uuid() })
        .nullable()
        .default(null),
    ...paying,
});
export type JobInput = z.infer<typeof jobInput>;

/** What a job takes: the DV, whole DT for the lot, materials in eb, and how many it makes */
export interface JobPlan {
    dv: number;
    dt: number;
    materials: number;
    /** Items or doses made: 0 when fitting */
    yields: number;
    /** The price category of what's made, or of the item it's fitted to */
    category: string;
}

/** What making some, or fitting it, takes. Null when something's missing to work it out. */
export function planJob(i: InventionShape & { pricing: InventionPricing }, input: Pick<JobInput, 'quantity' | 'itemPrice'>): JobPlan | null {
    const p = i.pricing;
    const days = (d: number) => Math.max(1, Math.ceil(d - 1e-9));
    if (i.upgrade) {
        // Upgrade Expertise: the item's category for DV and time; Cost #1 is its price, Cost #2 the upgrade's (DLC)
        if (!input.itemPrice) return null;
        const c = craftOf(input.itemPrice);
        return { dv: p.installDv ?? c.dv, dt: days(c.days), materials: input.itemPrice + p.price, yields: 0, category: c.category };
    }
    const n = input.quantity;
    if (i.table === 'drugs') {
        // Each batch of doses is a Check at the dose's price category
        const c = craftOf(p.dose ?? p.price);
        return { dv: c.dv, dt: days(c.days * n), materials: c.materials * n, yields: n * (p.batch ?? 1), category: c.category };
    }
    const cat = categoryOf(p.category);
    return { dv: cat.dv, dt: days(inventionDt(p) * n), materials: fabricationMaterials(p) * n, yields: n, category: cat.name };
}
/**
 * What's to pay when a job starts: its materials. A commission bought as a kit had Cost #2 paid
 * with it, so fitting it the first time is Cost #1 only (Invented Tech Upgrades p. 3).
 */
export const jobCost = (i: InventionShape & { pricing: InventionPricing; made: number }, plan: JobPlan) => (i.route === 'commission' && i.upgrade && i.pricing.offer !== 'install' && i.made === 0 ? plan.materials - i.pricing.price : plan.materials);

/**
 * What taking a commission's price comes to: Cost #2, Cost #1 as well when the NPC Tech fits it
 * (and the admin gave it as a number), and the blueprint. A drug's is a batch of doses.
 */
export function commissionCost(i: InventionShape & { pricing: InventionPricing }): number {
    const p = i.pricing;
    const cost1 = i.upgrade && p.offer === 'install' ? Number(/^(\d+)\s*(eb)?$/i.exec((p.cost1 ?? '').replace(/,/g, ''))?.[1] ?? 0) : 0;
    return (i.table === 'drugs' && !i.upgrade && p.dose ? p.dose * (p.batch ?? 1) : p.price) + cost1 + (p.blueprint ? (p.blueprintCost ?? 0) : 0);
}
export const jobHalfway = (plan: { dt: number }) => Math.ceil(plan.dt / 2);
/** Rolls still to make: one for each being made that hasn't worked yet */
export const rollsLeft = (job: Pick<InventionJob, 'quantity' | 'worked' | 'rolled'>) => (job.rolled ? 0 : job.quantity - (job.worked ?? 0));
/** DT lost when some of the rolls fail: their part of the half, in whole DT */
export const lostDt = (half: number, quantity: number, failed: number) => Math.ceil((half * failed) / quantity);

/** One under way: what's being done, what it takes, how far it's got, and where what's made goes */
export interface InventionJob extends JobPlan {
    kind: JobKind;
    quantity: number;
    item: string | null;
    itemPrice: number | null;
    dtPut: number;
    /** Every roll's made, and worked */
    rolled: boolean;
    /** How many of them have worked so far, while others are tried again */
    worked?: number;
    /** What they added to the last rolls, to start from when some are tried again */
    bonus?: number;
    failures: number;
    container: { owner: { kind: 'runners' | 'crews'; id: string }; id: string; name: string } | null;
    by: string;
    startedAt: number;
    /** Paid for from this account when it started. Missing on ones from before the bank paid */
    paid?: { accountId: string; name: string; amount: number } | null;
}
/** Stopped before anything's gone into it, what was paid comes back */
export const refundable = (job: InventionJob) => !!job.paid && !job.dtPut && !job.rolled && !job.failures;

/** "3 doses", "2 Stun Bunnies": what a job makes, for lines and the inventory */
export const yieldsText = (i: { table: HomebrewKind }, n: number) => (i.table === 'drugs' ? `${n} dose${n === 1 ? '' : 's'}` : `${n}`);

/** "Very Expensive (Hot)" for an upgrade, "Very Expensive" for anything else */
export const categoryText = (key: CategoryKey, upgrade: boolean) => (upgrade ? `${categoryOf(key).name} (${categoryOf(key).heat})` : categoryOf(key).name);

// ---- Changes and answers

/** A change: what it says now, and the version it was made from. */
const edit = contents.extend({
    version: z.number().int(),
    note: z.string().trim().max(MAX_NOTE).default(''),
    /**
     * send: its player sends it (back) to the admins. save: an admin saves it as it is (to a known
     * one, its player is told). return: an admin sends it back to its player to change. price: an
     * admin sets its price, for its player to accept.
     */
    action: z.enum(['send', 'save', 'return', 'price']),
    pricing: inventionPricing.nullable().default(null),
});
/** Checked against its shape, which only the server knows: see readEdit */
export const inventionEdit = edit;
export type InventionEditRaw = z.infer<typeof inventionEdit>;

/** A change, checked against what it is: what to keep, or what's wrong */
export function readEdit(shape: InventionShape, raw: InventionEditRaw): { contents: InventionContents; problem: string | null } {
    const { contents: read, errors } = readContents(shape, raw);
    const [first] = Object.entries(errors);
    if (first)
        return {
            contents: read,
            problem: `${labelOf(shape, first[0])}: ${first[1]}`,
        };
    if (raw.action === 'return' && !raw.note) return { contents: read, problem: 'Say what to change, so they can.' };
    if (raw.action === 'price' && !raw.pricing) return { contents: read, problem: 'Set its price.' };
    const priced = raw.pricing && pricingProblem(shape, raw.pricing);
    return { contents: read, problem: priced || null };
}

export const inventionAnswer = z.object({
    version: z.number().int(),
    note: z.string().trim().max(MAX_NOTE).default(''),
});
export type InventionAnswer = z.infer<typeof inventionAnswer>;
/** Taking the price: a commission is paid for then */
export const inventionAccept = inventionAnswer.extend(paying);
export type InventionAccept = z.infer<typeof inventionAccept>;
export const inventionDecline = inventionAnswer.extend({
    note: z.string().trim().min(1, 'Say why.').max(MAX_NOTE),
});
export type InventionDecline = z.infer<typeof inventionDecline>;
/** Putting DT into inventing it */
export const inventionProgress = z.object({
    version: z.number().int(),
    amount: z.number().int().min(1, 'Put in 1 DT or more.').max(10_000),
});
export type InventionProgress = z.infer<typeof inventionProgress>;
const bonus = z.number().int().min(-50, "That bonus is too low.").max(100, "That bonus is too high.");
/** The rolls they made, halfway through: what they add to every one, and what each d10 came to (with its extra die, and anything just for it) */
export const inventionRolled = z.object({
    version: z.number().int(),
    bonus,
    rolls: z.array(z.number().int().min(-50).max(100)).min(1, 'Enter what you rolled.').max(MAX_BATCH),
});
export type InventionRolled = z.infer<typeof inventionRolled>;
/** Asking Quinn to roll them */
export const inventionQuinn = z.object({ bonus });
export type InventionQuinn = z.infer<typeof inventionQuinn>;
/** What Quinn rolled, and what each Check's d10 came to, without the bonus */
export interface InventionDice extends QuinnRoll {
    checks: number[];
}

// ---- What the board shows

/** One thing that happened to it, newest last */
export interface InventionEvent {
    id: string;
    /** create, send, save, return, price, accept, decline, withdraw, progress, roll, publish; and making or fitting it: make, fit, work (DT put in), check (its roll), made, fitted, drop */
    action: string;
    by: string;
    admin: boolean;
    note: string | null;
    /** What it said after, when this changed it */
    contents: (InventionContents & { pricing: InventionPricing | null }) | null;
    at: number;
}

export interface InventionView extends InventionShape, InventionContents {
    id: string;
    runner: {
        id: string;
        slug: string;
        handle: string;
        ownerId: string | null;
    };
    /** Who proposed it */
    by: string;
    status: InventionStatus;
    pricing: InventionPricing | null;
    /** The runner's Interface rank, for a Netrunner's roll */
    interfaceRank: number | null;
    /** DT put into inventing it, the roll halfway's result (null until it's made), and how many tries failed */
    dtPut: number;
    rolled: boolean;
    failures: number;
    /** In the compendium, when its player put it there */
    compendium: { kind: HomebrewKind; slug: string } | null;
    /** Making or fitting it, while one's under way, and how many times it's been made or fitted */
    job: InventionJob | null;
    made: number;
    /** Its schematic in the runner's files, while it's there */
    fileId: string | null;
    version: number;
    /** When it was last sent to the admins */
    sentAt: number | null;
    updatedAt: number;
    /** Only when it's asked for on its own */
    history?: InventionEvent[];
}

/** What a runner can invent as, for the form */
export interface InventsAs {
    can: { as: InventorRole; tables: HomebrewKind[] }[];
}

export interface InventionsList {
    inventions: InventionView[];
}

/** One field's value as text, for what changed */
export const valueText = (v: EntryValue | undefined) => (v === undefined || v === '' ? 'nothing' : v === true ? 'yes' : v === false ? 'no' : Array.isArray(v) ? v.join(', ') : typeof v === 'number' ? v.toLocaleString('en-GB') : v);

/** Its name, whatever's in it */
export const nameOf = (i: { data: unknown }) => String((i.data as EntryData | null)?.name ?? 'An invention');

/** "Upgrade for Any firearm", "Drug": what it makes, for its schematic. `tableOne` is its table's word for one. */
export function makesText(i: InventionShape & { proposal: EntryData }, tableOne: string): string {
    return i.upgrade ? `Upgrade for ${String(i.proposal.fits ?? 'an item')}` : tableOne.charAt(0).toUpperCase() + tableOne.slice(1);
}
