import { z } from 'zod';
import { PRICE_CATEGORIES } from './compendium/types';
import type { Entry } from './compendium/types';
import { HOMEBREW_KINDS, type HomebrewKind } from './compendium/homebrew';
import type { InventorRole } from './inventions';
import { craftOf } from './net';

// A runner's projects: inventing something, making or fitting it, making what's in the compendium,
// fitting one of the book's own upgrades, or anything else they cost and time themselves. Several
// run at once. What one costs is put in first, by the runner or whoever they invite, then its DT,
// the runner's only. One with a DV stops halfway for its roll (Core p. 149). A crew's own voted
// projects are something else (plans.ts), and so is a Rockerboy's Studio project, which is a crew's
// row (CrewProject) this page shows too.

/** invent: a priced invention. make: items, or doses. fit: an upgrade, to an item. custom: their own costs and DT, no roll */
export const PROJECT_KINDS = ['invent', 'make', 'fit', 'custom'] as const;
export type ProjectKind = (typeof PROJECT_KINDS)[number];
export type ProjectStatus = 'open' | 'done' | 'dropped';

/** Most a runner can have going at once */
export const MAX_PROJECTS = 20;
export const MAX_INVITES = 20;
export const MAX_COSTS = 40;
export const MAX_MONEY = 100_000_000;
export const MAX_PROJECT_DT = 10_000;
/** A Studio project goes a week at a time */
export const STUDIO_WEEK = 7;

export interface ProjectContainer {
    owner: { kind: 'runners' | 'crews'; id: string };
    id: string;
    name: string;
}

/** What's being done, as it was worked out when it started: a later change to a price doesn't move it */
export interface ProjectSpec {
    /** Who does it: a Tech, or a Medtech or Netrunner who makes things as one */
    as?: InventorRole;
    /** What's added to the d10: "TECH + Cybertech + Fabrication" */
    bonus?: string;
    /** The price category it goes by */
    category?: string;
    /** Eb of materials by the rules, whatever was paid */
    materials?: number;
    /** Items or doses it makes */
    yields?: number;
    /** What one is called, when it isn't the thing itself: "dose" */
    unit?: string;
    /** Fitting: what it's fitted to, and that item's price */
    item?: string;
    itemPrice?: number;
    /** What it is, for the inventory */
    description?: string;
    container?: ProjectContainer;
    /** In the compendium, for one that's made from there */
    entry?: { kind: HomebrewKind; id: string };
}

export interface ProjectCostView {
    name: string;
    cost: number;
    quantity: number;
}
export interface ProjectPaymentView {
    id: string;
    /** Who put it in, by the name they had */
    by: string;
    runnerId: string | null;
    /** The account it came out of: only for whoever's it is */
    account: string | null;
    amount: number;
    at: number;
    returned: boolean;
    mine: boolean;
}
export interface ProjectEventView {
    id: string;
    /** start, money, back, need, invite, edit, dt, roll, done, drop */
    action: string;
    by: string;
    note: string | null;
    at: number;
}

export interface ProjectView {
    id: string;
    runner: { id: string; slug: string; handle: string; ownerId: string | null };
    kind: ProjectKind;
    name: string;
    description: string;
    status: ProjectStatus;
    spec: ProjectSpec;
    inventionId: string | null;
    /** Eb it needs in all, and what's in so far */
    money: number;
    given: number;
    dtNeed: number;
    dtPut: number;
    /** What to beat, or null when there's no roll */
    dv: number | null;
    /** How many are being made, each its own roll, and how many of them have worked */
    quantity: number;
    worked: number;
    /** Every roll's made and worked (or there are none) */
    rolled: boolean;
    /** What was added to the last rolls, to start from when some are tried again */
    bonus: number | null;
    failures: number;
    costs: ProjectCostView[];
    payments: ProjectPaymentView[];
    invites: { id: string; slug: string; handle: string }[];
    /** Its player or an admin; or a player whose runner is asked to help pay */
    access: 'runner' | 'helper';
    version: number;
    createdAt: number;
    closedAt: number | null;
    /** Only when it's asked for on its own, and not to helpers */
    history?: ProjectEventView[];
}

/** A Rockerboy's project in their crew's Upgraded Studio: +2 for each week */
export interface StudioProjectView {
    id: string;
    runnerId: string;
    crew: { id: string; slug: string; name: string };
    name: string;
    weeks: number;
}

export interface ProjectsList {
    projects: ProjectView[];
    studio: StudioProjectView[];
}

type Sums = Pick<ProjectView, 'money' | 'given' | 'dtNeed' | 'dtPut' | 'rolled' | 'dv' | 'failures' | 'quantity' | 'worked'>;

/** What it needs is all in */
export const funded = (p: Pick<Sums, 'money' | 'given'>) => p.given >= p.money;
/** The DT it stops at for its rolls: halfway, rounded up */
export const projectHalf = (p: Pick<Sums, 'dtNeed'>) => Math.ceil(p.dtNeed / 2);
/** DT that can go in now: none until it's paid for, then up to its roll, then the rest */
export const dtRoom = (p: Sums) => (funded(p) ? Math.max(0, (p.rolled ? p.dtNeed : projectHalf(p)) - p.dtPut) : 0);
export const rollDue = (p: Sums) => !p.rolled && funded(p) && p.dtPut >= projectHalf(p);
/** Work's gone into it, so what was paid is spent. Until then it goes back to whoever put it in. */
export const begun = (p: Pick<Sums, 'dtPut' | 'failures' | 'rolled' | 'dv'>) => p.dtPut > 0 || p.failures > 0 || (p.dv !== null && p.rolled);
/** Nothing left to put in or roll */
export const complete = (p: Sums) => funded(p) && p.rolled && p.dtPut >= p.dtNeed;
/** Rolls still to make */
export const projectRolls = (p: Pick<Sums, 'rolled' | 'quantity' | 'worked'>) => (p.rolled ? 0 : p.quantity - p.worked);

/** "3 × Shock Glove", "6 doses of Glow": what making it makes */
export function madeText(p: Pick<ProjectView, 'name' | 'spec'>): string {
    const n = p.spec.yields ?? 1;
    if (p.spec.unit) return `${n} ${p.spec.unit}${n === 1 ? '' : 's'} of ${p.name}`;
    return n === 1 ? p.name : `${n.toLocaleString('en-GB')} × ${p.name}`;
}
/** "Inventing Ghost Coating", "Fitting +1 slot to Tetra Deck" */
export function projectTitle(p: Pick<ProjectView, 'kind' | 'name' | 'spec'>): string {
    if (p.kind === 'invent') return `Inventing ${p.name}`;
    if (p.kind === 'make') return `Making ${madeText(p)}`;
    if (p.kind === 'fit') return `Fitting ${p.name}${p.spec.item ? ` to ${p.spec.item}` : ''}`;
    return p.name;
}

// ---- The book's own upgrades, and making what's in the compendium

/** Upgrade Expertise's list (Core p. 148). A vehicle upgrade goes by its own price, 1,000eb; the rest by the item's */
export const BOOK_UPGRADES = [
    { key: 'humanity', name: 'Lower Humanity Loss', on: 'Non-borgware cyberware with typical HL 2d6 or more', text: 'HL reduced by 1d6.' },
    { key: 'slot', name: '+1 slot', on: 'Anything that already has slots of that type', text: 'One more option, attachment, Program/Hardware slot, etc. of a type it already has (cyberdeck, cyberarm, weapon attachments…).' },
    { key: 'simplify', name: 'Simplify', on: 'Any item', text: 'Every future full repair takes half the time.' },
    { key: 'conceal', name: 'Concealable', on: "One-handed weapon that normally can't be concealed", text: 'Can now be concealed.' },
    { key: 'excellent', name: 'Excellent Quality', on: 'Average (Standard) Quality weapon', text: 'Becomes Excellent Quality: +1 to Attack Checks with it.' },
    { key: 'attachment', name: 'Attachment slot', on: 'Exotic Weapon', text: 'Gains a weapon Attachment Slot (Exotics normally have none).' },
    { key: 'ammo', name: 'Non-Basic ammo', on: 'Exotic Weapon', text: 'Can fire one variety of Non-Basic Ammunition of its ammunition type.' },
    { key: 'sp', name: '+1 SP', on: 'Item that already has SP', text: 'SP up by 1.' },
    { key: 'vehicle', name: 'Vehicle upgrade', on: 'Vehicle', text: 'One Nomad upgrade that needs only Moto Rank 1. Counts as 1,000eb (Very Expensive).', price: 1_000 },
] as const satisfies readonly { key: string; name: string; on: string; text: string; price?: number }[];
export type BookUpgrade = (typeof BOOK_UPGRADES)[number]['key'];
const UPGRADE_KEYS = BOOK_UPGRADES.map((u) => u.key) as [BookUpgrade, ...BookUpgrade[]];
export const bookUpgrade = (key: BookUpgrade): { name: string; on: string; text: string; price?: number } => BOOK_UPGRADES.find((u) => u.key === key)!;

/** Goes in the garage, not in a container */
export const noContainer = (kind: string) => kind === 'vehicles' || kind === 'vehicle-upgrades';

/** The price making it goes by: its category's as printed, or its own */
const craftPrice = (e: Pick<Entry, 'cost' | 'price'>) => (e.price && e.price !== 'Super Luxury' ? PRICE_CATEGORIES[e.price] : (e.cost ?? (e.price ? PRICE_CATEGORIES[e.price] : 0)));
/**
 * Whether it can be made with Fabrication: a thing with a price. Pharmaceuticals aren't, since a
 * Medtech synthesizes those by their own rule, nor is anything paid for by the month or room.
 */
export const canMake = (e: Pick<Entry, 'cost' | 'price' | 'unit' | 'category'>) => craftPrice(e) > 0 && e.category !== 'Pharmaceutical' && !/month|subscription|per (room|city|minute)/.test(e.unit ?? '');
/** How many its price buys: 10 for "per 10 rounds" or "a box of 10" */
const perPrice = (unit: string | undefined) => Number(/^(?:per |a )?(?:(?:pack|box|drum) of )?(\d+)\b/.exec(unit ?? '')?.[1] ?? 1);

const wholeDt = (days: number) => Math.max(1, Math.ceil(days - 1e-9));
/** What making `n` lots of something in the compendium takes. A lot is what its price buys. */
export function planEntry(e: Pick<Entry, 'cost' | 'price' | 'unit'>, n: number) {
    const c = craftOf(craftPrice(e));
    return { dv: c.dv, dt: wholeDt(c.days * n), materials: c.materials * n, yields: n * perPrice(e.unit), category: c.category };
}
/** What fitting one of the book's upgrades takes: the item's category and price, or a vehicle upgrade's own */
export function planUpgrade(key: BookUpgrade, itemPrice: number | null) {
    const price = bookUpgrade(key).price ?? itemPrice;
    if (!price) return null;
    const c = craftOf(price);
    return { dv: c.dv, dt: wholeDt(c.days), materials: price, category: c.category };
}
/** The TECH Skill that repairs, and so makes, what's in a table, when it's always the same one */
export const TABLE_SKILL: Partial<Record<HomebrewKind, string>> = { weapons: 'Weaponstech', ammo: 'Weaponstech', attachments: 'Weaponstech', cyberware: 'Cybertech', drugs: 'Basic Tech', programs: 'Electronics/Security Tech', hardware: 'Electronics/Security Tech' };

// ---- Input

const money = z.number().int().min(0, 'Enter 0 or more.').max(MAX_MONEY);
const amount = z.number().int().min(1, 'Put in 1eb or more.').max(MAX_MONEY);
const payFirst = {
    /** What it comes to, when that isn't what the board makes it (parts scavenged, a discount): 0 is paid already */
    money: money.nullish(),
    /** Put in as it starts */
    pay: z.object({ accountId: z.uuid(), amount }).nullish(),
};
const container = z.object({ owner: z.object({ kind: z.enum(['runners', 'crews']), id: z.uuid() }), id: z.uuid() }).nullable().default(null);
const quantity = z.number().int().min(1, 'Make 1 or more.').max(50, '50 at once at most.').default(1);
const itemPrice = z.number().int().min(1, "Give the item's price.").max(MAX_MONEY).nullable().default(null);
const item = z.string().trim().max(120).nullable().default(null);

const custom = {
    name: z.string().trim().min(1, 'Name it.').max(80),
    description: z.string().trim().max(2000).default(''),
    dt: z.number().int().min(0).max(MAX_PROJECT_DT),
    costs: z
        .array(z.object({ name: z.string().trim().min(1, 'Name each cost.').max(80), cost: money, quantity: z.number().int().min(1).max(999).default(1) }))
        .max(MAX_COSTS)
        .default([]),
};
export const costsTotal = (costs: Pick<ProjectCostView, 'cost' | 'quantity'>[]) => costs.reduce((sum, c) => sum + c.cost * c.quantity, 0);
const something = (i: { dt: number; costs: { cost: number; quantity: number }[] }, ctx: z.RefinementCtx) => {
    if (!i.dt && !costsTotal(i.costs)) ctx.addIssue({ code: 'custom', message: 'Give it some DT, a cost, or both.' });
    if (costsTotal(i.costs) > MAX_MONEY) ctx.addIssue({ code: 'custom', message: 'That costs too much for one project.' });
};

/** Starting one: from an invention, the compendium, the book's upgrades, or their own. (Inventing starts when its price is taken.) */
export const projectStart = z.discriminatedUnion('from', [
    z.object({ from: z.literal('invention'), inventionId: z.uuid(), quantity, item, itemPrice, container, ...payFirst }),
    z.object({ from: z.literal('entry'), runnerId: z.uuid(), kind: z.enum(HOMEBREW_KINDS), id: z.string().max(120), quantity, container, ...payFirst }),
    z.object({ from: z.literal('upgrade'), runnerId: z.uuid(), upgrade: z.enum(UPGRADE_KEYS), /** Which vehicle upgrade */ which: z.string().trim().max(80).default(''), item, itemPrice, ...payFirst }),
    z.object({ from: z.literal('custom'), runnerId: z.uuid(), ...custom, pay: payFirst.pay }).superRefine(something),
]);
export type ProjectStart = z.infer<typeof projectStart>;
/** As it's sent, before defaults */
export type ProjectStartRaw = z.input<typeof projectStart>;

const version = z.number().int();
export const projectEdit = z.object({ version, ...custom }).superRefine(something);
export type ProjectEdit = z.infer<typeof projectEdit>;
export const projectNeed = z.object({ version, money });
export type ProjectNeed = z.infer<typeof projectNeed>;
export const projectPay = z.object({ runnerId: z.uuid(), accountId: z.uuid(), amount });
export type ProjectPay = z.infer<typeof projectPay>;
export const projectInvite = z.object({ runnerId: z.uuid() });
export const projectAnswer = z.object({ version, note: z.string().trim().max(1000).default('') });
export type ProjectAnswer = z.infer<typeof projectAnswer>;
/** One runner's DT over several at once: all of it goes in, or none does */
export const projectDt = z.object({
    runnerId: z.uuid(),
    puts: z.array(z.object({ id: z.uuid(), version, amount: z.number().int().min(1, 'Put in 1 DT or more.').max(MAX_PROJECT_DT) })).max(MAX_PROJECTS).default([]),
    /** Studio projects, by week */
    studio: z.array(z.object({ id: z.uuid(), weeks: z.number().int().min(1).max(52) })).max(MAX_PROJECTS).default([]),
});
export type ProjectDt = z.infer<typeof projectDt>;
