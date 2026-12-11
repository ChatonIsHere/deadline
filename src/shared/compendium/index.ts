// The compendium's kinds, their columns, and helpers. Big: import it lazily on the client.

import { AMMO } from './ammo';
import { ARMOR } from './armor';
import { ATTACHMENTS } from './attachments';
import { BOOKS, type BookId } from './books';
import { CORGO77 } from './corgo77';
import { CRITICAL_INJURIES } from './critical-injuries';
import { DEFENCES } from './defences';
import { CYBERWARE } from './cyberware';
import { DRONES } from './drones';
import { DRUGS } from './drugs';
import { FACTIONS } from './factions';
import { GEAR } from './gear';
import { HARDWARE } from './hardware';
import { HOUSING } from './housing';
import { LORE } from './lore';
import { MARTIAL_ARTS } from './martial-arts';
import { MUSIC } from './music';
import { NET_ARCHITECTURES } from './net-architectures';
import { NPCS } from './npcs';
import { NPCS_2045 } from './npcs-2045';
import { NPCS_ADVENTURES } from './npcs-adventures';
import { NPCS_MISSIONS } from './npcs-missions';
import { NPCS_PREGENS } from './npcs-pregens';
import { PAPERS } from './papers';
import { PEOPLE } from './people';
import { PLACES } from './places';
import { PROGRAMS } from './programs';
import { QUICKHACKS } from './quickhacks';
import { SERVICES } from './services';
import { SKILLS } from './skills';
import { SPELLS } from './spells';
import { PRICE_CATEGORIES, type Entry, type Kind, type PriceCategory } from './types';
import { VEHICLE_UPGRADES } from './vehicle-upgrades';
import { VEHICLES } from './vehicles';
import { WEAPONS } from './weapons';

export * from './types';
export { ADDONS, BOOKS, type Book, type BookId, hiddenAddons } from './books';

export interface Column<E extends Entry = Entry> {
    label: string;
    /** Text (inline markup allowed) or a number; undefined shows a dash */
    value: (e: E) => string | number | undefined;
    /** A number column: centred, sorted as numbers */
    num?: boolean;
    /** Sort by this instead of value */
    sort?: (e: E) => string | number;
}

export const COMPENDIUM_GROUPS = ['Weapons & armour', 'Chrome', 'Gear', 'Vehicles', 'NET', 'People', 'Night City', 'Rules'] as const;

export interface KindInfo<E extends Entry = Entry> {
    kind: E['kind'];
    title: string;
    /** One of them: "weapon" */
    one: string;
    group: (typeof COMPENDIUM_GROUPS)[number];
    blurb: string;
    entries: E[];
    /** Columns after the name and category, before cost and source */
    columns: Column<E>[];
}

type Of<K extends Kind> = Extract<Entry, { kind: K }>;
const kind = <K extends Kind>(info: KindInfo<Of<K>> & { kind: K }) => info as unknown as KindInfo;

const yes = (b: boolean) => (b ? 'Yes' : 'No');

/** The add-on books' entries of one kind (see books.ts: hidden until an admin turns the book on) */
const ADDON_ENTRIES: Entry[] = [...CORGO77];
const addon = <K extends Kind>(k: K) => ADDON_ENTRIES.filter((e): e is Of<K> => e.kind === k);

export const KINDS: KindInfo[] = [
    kind<'weapons'>({
        kind: 'weapons',
        title: 'Weapons',
        one: 'weapon',
        group: 'Weapons & armour',
        blurb: 'Every gun, blade, bow and exotic: the Core types and every named model.',
        entries: [...WEAPONS, ...addon('weapons')],
        columns: [
            { label: 'DMG', value: (e) => e.dmg },
            { label: 'ROF', value: (e) => e.rof, num: true },
            { label: 'Mag', value: (e) => e.mag, num: true },
            { label: 'Hands', value: (e) => e.hands, num: true },
            { label: 'Conceal', value: (e) => yes(e.concealable) },
            { label: 'Skill', value: (e) => e.skill },
        ],
    }),
    kind<'ammo'>({ kind: 'ammo', title: 'Ammunition', one: 'ammunition', group: 'Weapons & armour', blurb: 'Rounds, shells, arrows, grenades and rockets.', entries: [...AMMO, ...addon('ammo')], columns: [{ label: 'Fits', value: (e) => e.fits.join(', ') }] }),
    kind<'attachments'>({
        kind: 'attachments',
        title: 'Attachments',
        one: 'attachment',
        group: 'Weapons & armour',
        blurb: 'Scopes, magazines, underbarrels and the rest.',
        entries: [...ATTACHMENTS, ...addon('attachments')],
        columns: [
            { label: 'Fits', value: (e) => e.fits },
            { label: 'Slots', value: (e) => e.slots, num: true },
        ],
    }),
    kind<'armor'>({
        kind: 'armor',
        title: 'Armour & shields',
        one: 'armour',
        group: 'Weapons & armour',
        blurb: 'Body and head armour, armoured fashion and shields.',
        entries: [...ARMOR, ...addon('armor')],
        columns: [
            { label: 'SP', value: (e) => e.sp, num: true },
            { label: 'Penalty', value: (e) => (e.penalty ? `−${e.penalty}` : '0'), num: true, sort: (e) => e.penalty },
            { label: 'Worn', value: (e) => e.location },
            { label: 'HP', value: (e) => e.hp, num: true },
        ],
    }),
    kind<'cyberware'>({
        kind: 'cyberware',
        title: 'Cyberware',
        one: 'cyberware',
        group: 'Chrome',
        blurb: 'Every piece of chrome: fashionware to borgware, with Humanity Loss and where it goes in.',
        entries: [...CYBERWARE, ...addon('cyberware')],
        columns: [
            { label: 'Install', value: (e) => e.install },
            { label: 'HL', value: (e) => e.hl, num: true, sort: (e) => humanityAverage(e.hl) },
            { label: 'Slots', value: (e) => e.slots ?? (e.holds ? `holds ${e.holds}` : undefined), num: true, sort: (e) => e.slots ?? 0 },
            { label: 'Needs', value: (e) => e.needs },
        ],
    }),
    kind<'gear'>({ kind: 'gear', title: 'Gear', one: 'item', group: 'Gear', blurb: 'Tools, electronics, fashion, apps, food, pets and everything else.', entries: [...GEAR, ...SERVICES, ...PAPERS, ...addon('gear')], columns: [] }),
    kind<'drugs'>({
        kind: 'drugs',
        title: 'Drugs & drinks',
        one: 'drug',
        group: 'Gear',
        blurb: 'Pharmaceuticals, street drugs, poisons, combat chemistry and drinks.',
        entries: [...DRUGS, ...addon('drugs')],
        columns: [
            { label: 'Effect', value: (e) => e.primary },
            { label: 'Secondary', value: (e) => e.secondary },
            { label: 'Lasts', value: (e) => e.duration },
        ],
    }),
    kind<'vehicles'>({
        kind: 'vehicles',
        title: 'Vehicles',
        one: 'vehicle',
        group: 'Vehicles',
        blurb: 'Cars, bikes, boats, AVs and everything else that moves people.',
        entries: [...VEHICLES, ...addon('vehicles')],
        columns: [
            { label: 'Medium', value: (e) => e.medium },
            { label: 'SDP', value: (e) => e.sdp || undefined, num: true, sort: (e) => e.sdp },
            // 0 where the book prints none
            { label: 'SP', value: (e) => e.sp || undefined, num: true, sort: (e) => e.sp ?? 0 },
            { label: 'Seats', value: (e) => e.seats, num: true },
            { label: 'Combat speed', value: (e) => e.combatSpeed, num: true },
            { label: 'Top speed', value: (e) => e.topSpeed },
        ],
    }),
    kind<'drones'>({ kind: 'drones', title: 'Drones', one: 'drone', group: 'Vehicles', blurb: 'Drones, remotes and robots, with their stat lines.', entries: [...DRONES, ...DEFENCES, ...addon('drones')], columns: [{ label: 'Stats', value: (e) => e.stats }] }),
    kind<'vehicle-upgrades'>({ kind: 'vehicle-upgrades', title: 'Vehicle upgrades', one: 'upgrade', group: 'Vehicles', blurb: 'Upgrades for vehicles and drones, on the market and from Nomads.', entries: [...VEHICLE_UPGRADES, ...addon('vehicle-upgrades')], columns: [{ label: 'Fits', value: (e) => e.fits }] }),
    kind<'programs'>({
        kind: 'programs',
        title: 'Programs & Black ICE',
        one: 'program',
        group: 'NET',
        blurb: 'Boosters, Defenders, Attackers and every Black ICE.',
        entries: [...PROGRAMS, ...addon('programs')],
        columns: [
            { label: 'PER', value: (e) => e.per, num: true },
            { label: 'SPD', value: (e) => e.spd, num: true },
            { label: 'ATK', value: (e) => e.atk, num: true },
            { label: 'DEF', value: (e) => e.def, num: true },
            { label: 'REZ', value: (e) => e.rez, num: true },
        ],
    }),
    kind<'hardware'>({ kind: 'hardware', title: 'Cyberdecks & hardware', one: 'hardware', group: 'NET', blurb: 'Cyberdecks and the hardware that goes in them.', entries: [...HARDWARE, ...addon('hardware')], columns: [{ label: 'Slots', value: (e) => e.slots, num: true }] }),
    kind<'npcs'>({
        kind: 'npcs',
        title: 'NPCs',
        one: 'NPC',
        group: 'People',
        blurb: 'Ready-to-run stat blocks: mooks, lieutenants, mini-bosses, everyday people and creatures.',
        entries: [...NPCS, ...NPCS_2045, ...NPCS_ADVENTURES, ...NPCS_MISSIONS, ...NPCS_PREGENS, ...addon('npcs')],
        columns: [
            { label: 'Level', value: (e) => e.level },
            { label: 'Role', value: (e) => e.role },
            { label: 'HP', value: (e) => e.hp, num: true },
            { label: 'SP', value: (e) => `${e.armor.head}/${e.armor.body}`, num: true, sort: (e) => e.armor.body },
            { label: 'REF', value: (e) => e.stats.REF || undefined, num: true, sort: (e) => e.stats.REF },
        ],
    }),
    kind<'people'>({ kind: 'people', title: 'People', one: 'person', group: 'People', blurb: "Night City's names without a stat block: fixers, public figures, media and the people everyone knows.", entries: PEOPLE, columns: [{ label: 'Role', value: (e) => e.role }] }),
    kind<'quickhacks'>({
        kind: 'quickhacks',
        title: 'Quickhacks',
        one: 'quickhack',
        group: 'NET',
        blurb: "The Mission Kit's quickhacks, and the table's vehicle quickhacks.",
        entries: QUICKHACKS,
        columns: [
            { label: 'DV', value: (e) => e.dv, num: true },
            { label: 'Lasts', value: (e) => e.duration },
        ],
    }),
    kind<'net-architectures'>({
        kind: 'net-architectures',
        title: 'NET Architectures',
        one: 'NET Architecture',
        group: 'NET',
        blurb: 'Architectures printed ready to run, floor by floor.',
        entries: NET_ARCHITECTURES,
        columns: [
            { label: 'Difficulty', value: (e) => e.difficulty },
            { label: 'Floors', value: (e) => e.floors.length, num: true },
        ],
    }),
    kind<'factions'>({
        kind: 'factions',
        title: 'Factions',
        one: 'faction',
        group: 'Night City',
        blurb: 'Gangs, corporations and brands, cops and security firms, organised crime and the Nomad families.',
        entries: FACTIONS,
        columns: [
            { label: 'Base', value: (e) => e.base },
            { label: 'Leader', value: (e) => e.leader },
            { label: 'Business', value: (e) => e.business },
        ],
    }),
    kind<'places'>({
        kind: 'places',
        title: 'Places',
        one: 'place',
        group: 'Night City',
        blurb: "Night City's districts and what's in them: bars, clinics, shops, landmarks and hideouts.",
        entries: PLACES,
        columns: [
            { label: 'District', value: (e) => e.district },
            { label: 'Security', value: (e) => e.security },
        ],
    }),
    kind<'housing'>({
        kind: 'housing',
        title: 'Housing',
        one: 'home',
        group: 'Night City',
        blurb: 'Places to live, from the street to a corporate mansion, with safehouses and odd lodgings.',
        entries: HOUSING,
        columns: [
            { label: 'Buy', value: (e) => (e.buy == null ? undefined : `${e.buy.toLocaleString('en-GB')}eb`), sort: (e) => e.buy ?? Infinity },
            { label: 'Downtime', value: (e) => e.dt },
            { label: 'Where', value: (e) => e.where },
        ],
    }),
    kind<'music'>({
        kind: 'music',
        title: 'Music & radio',
        one: 'music',
        group: 'Night City',
        blurb: 'Artists and bands to 2045, the genres of the Dark Future, and the radio stations.',
        entries: MUSIC,
        columns: [
            { label: 'Genre', value: (e) => e.genre },
            { label: 'Active', value: (e) => e.active },
        ],
    }),
    kind<'lore'>({ kind: 'lore', title: 'Slang & lore', one: 'lore', group: 'Night City', blurb: 'Streetslang, urban legends, and the crimes the law cares about with their sentences.', entries: LORE, columns: [] }),
    kind<'spells'>({
        kind: 'spells',
        title: 'Elflines spells',
        one: 'spell',
        group: 'Night City',
        blurb: "Elflines Online's spells, for the game in the game.",
        entries: SPELLS,
        columns: [
            { label: 'Range', value: (e) => e.range },
            { label: 'HP cost', value: (e) => e.hpCost },
            { label: 'Damage', value: (e) => e.damage },
            { label: 'Element', value: (e) => e.element },
        ],
    }),
    kind<'skills'>({
        kind: 'skills',
        title: 'Skills',
        one: 'Skill',
        group: 'Rules',
        blurb: 'Every Skill: the STAT it uses, whether it costs double, and what it covers.',
        entries: SKILLS,
        columns: [
            { label: 'STAT', value: (e) => e.stat },
            { label: '×2', value: (e) => (e.x2 ? '×2' : undefined) },
            { label: 'Basic', value: (e) => (e.basic ? 'Basic' : undefined) },
        ],
    }),
    kind<'martial-arts'>({
        kind: 'martial-arts',
        title: 'Martial Arts',
        one: 'form',
        group: 'Rules',
        blurb: 'The Martial Arts forms, each its own Skill, with their special moves.',
        entries: MARTIAL_ARTS,
        columns: [{ label: 'Moves', value: (e) => e.moves.map((m) => m.name).join(', ') }],
    }),
    kind<'critical-injuries'>({
        kind: 'critical-injuries',
        title: 'Critical Injuries',
        one: 'Critical Injury',
        group: 'Rules',
        blurb: 'Critical Injuries to the body and the head: what each does, and how to fix it.',
        entries: CRITICAL_INJURIES,
        columns: [
            { label: '2d6', value: (e) => e.roll, num: true, sort: (e) => Number(e.roll) },
            { label: 'Quick Fix', value: (e) => e.quickFix },
            { label: 'Treatment', value: (e) => e.treatment },
        ],
    }),
];

export const KIND_BY_ID = Object.fromEntries(KINDS.map((k) => [k.kind, k])) as Record<Kind, KindInfo>;

export const compendiumUrl = (kind?: Kind, id?: string) => (kind ? `/compendium/${kind}${id ? `/${id}` : ''}` : '/compendium');

/** The entry by kind and id */
export const findEntry = (kind: Kind, id: string): Entry | undefined => KIND_BY_ID[kind]?.entries.find((e) => e.id === id);

/** Shown by default: printed (or reprinted) in a book the campaign uses */
export const inPlay = (e: Entry) => e.sources.some((s) => BOOKS[s.book].inPlay);

/** Whether an entry shows, with these add-on books off: one from only those is hidden */
export const shown = (e: Entry, hidden: ReadonlySet<BookId>) => !hidden.size || e.sources.some((s) => !hidden.has(s.book));

/** The tag on anything above the campaign's level (Solo of Fortune), which players clear with the GM first */
export const CHECK_WITH_GM = 'Check with GM';

/** Whether an entry comes from a book that says to clear it with the GM (Solo of Fortune's GM WARNING) */
export const checkWithGm = (e: Entry) => e.sources.some((s) => (BOOKS[s.book] as { checkWithGm?: boolean }).checkWithGm);

/** "50eb (Costly)", "500eb", "Costly", or undefined */
export function priceText(e: Entry): string | undefined {
    if (e.cost === 0) return `Free${e.unit ? ` (${e.unit})` : ''}`;
    const eb = e.cost != null ? `${e.cost.toLocaleString('en-GB')}eb` : e.price ? `${PRICE_CATEGORIES[e.price].toLocaleString('en-GB')}eb` : undefined;
    // No eb price: what's printed instead ("500gp in game"), if anything
    if (!eb) return e.unit;
    const cat = e.price ?? category(e.cost);
    return `${eb}${cat ? ` (${cat})` : ''}${e.unit ? ` ${e.unit}` : ''}`;
}

/** The price one cost per line, for tables: "20eb (Everyday) Basic or Rubber", "50eb (Costly) loaded with AP…" */
export const priceLines = (e: Entry): string[] => priceText(e)?.split('; ') ?? [];

/** The category a price falls in, when it's exactly one */
const category = (eb?: number): PriceCategory | undefined => (eb == null ? undefined : (Object.entries(PRICE_CATEGORIES).find(([, v]) => v === eb)?.[0] as PriceCategory | undefined));

/** For sorting: what it costs, or what its category means */
export const costOf = (e: Entry) => e.cost ?? (e.price ? PRICE_CATEGORIES[e.price] : Infinity);

/** "BC p. 102" */
export const sourceText = (s: { book: BookId; page?: string }) => `${BOOKS[s.book].tag}${s.page ? ` p. ${s.page}` : ''}`;

/** Average of a Humanity Loss like "2d6" or "4", for sorting */
export function humanityAverage(hl: string): number {
    const m = /^(\d+)d(\d+)(?:\s*\+\s*(\d+))?/.exec(hl.trim());
    if (m) return (Number(m[1]) * (Number(m[2]) + 1)) / 2 + Number(m[3] ?? 0);
    const n = Number.parseFloat(hl);
    return Number.isNaN(n) ? 0 : n;
}

/** Every entry, for search and suggestions */
export const ALL_ENTRIES: Entry[] = KINDS.flatMap((k) => k.entries);
