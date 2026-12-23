import { LIVING, type Living, type PlaceGives } from './downtime';
import { addSpaces, placeSpaces, savedSpaces, type Spaces } from './parking';

// Crew headquarters, from No Place Like Home (R. Talsorian's base building DLC), with the
// campaign's own rules: rent from the living table or the property listings, and crew accommodation.

/** Every Improvement and Upgrade costs the same. */
export const HQ_COST = 40;

/** A week of downtime, in DT. Practising, studio weeks and a garage re-spec each take one. */
export const WEEK_DT = 7;

/** Crew accommodation costs its price on the living table, less this. Upgrading it doesn't get the discount again. */
export const HOME_DISCOUNT = 5_000;

/** The HQ's own budget for its NET Architecture, from the Server Room. */
export const SERVER_ROOM_BUDGET = 20_000;

/** Who a benefit is for: anyone in the crew, or members with one of these roles. */
export type Audience = 'all' | string[];

export interface Benefit {
    /** 0 with the Improvement, 1 once Upgraded (Morale Boost and Rent Reduction count further) */
    level: number;
    for: Audience;
    text: string;
    /** About the HQ itself (a car, cells, its NET, its rent), not something a member gets: the HQ pages show it, a runner's own list doesn't */
    hq?: true;
}

export interface ImprovementRule {
    key: ImprovementKey;
    name: string;
    /** What it is, in a line */
    blurb: string;
    benefits: Benefit[];
    /** How many times it can be Upgraded. Rent Reduction's depends on the HQ's beds (see maxUpgrades). */
    upgrades: number;
}

export const IMPROVEMENT_KEYS = [
    'evidence-wall',
    'garage',
    'lockup',
    'lounge',
    'medbay',
    'morale-boost',
    'rent-reduction',
    'server-room',
    'studio',
    'training-area',
    'workshop',
    'workstation',
] as const;
export type ImprovementKey = (typeof IMPROVEMENT_KEYS)[number];

/** Skills a Training Area can Practice. */
export const PRACTICE_SKILLS = ['Athletics', 'Archery', 'Autofire', 'Brawling', 'Evasion', 'Handgun', 'Heavy Weapons', 'Martial Arts', 'Melee Weapon', 'Shoulder Arms'];

/** The Morale Boost Upgrade table. A later level can replace an earlier one's benefit. */
export const MORALE_LEVELS: { level: number; text: string; replaces?: number }[] = [
    { level: 1, text: 'At the start of every month, each crew member restores 1d6/2 Humanity, up to their maximum.' },
    { level: 2, text: 'Crew members heal as if their BODY were 1 higher. Stacks with the Medbay.' },
    { level: 3, text: 'The crew (Exec Improved Team Members too) gets +1 LUCK.' },
    { level: 4, text: 'At the start of every month, each crew member restores 1d6 Humanity, up to their maximum.', replaces: 1 },
    { level: 5, text: 'Fixers get +2 to Trading Checks to raise pay per person. Everyone else can haggle pay up 20% as a Fixer with Operator 5, without the bonus.' },
    { level: 6, text: 'Hustling (CP:R p.381): roll twice on the Hustle table and take either.' },
    { level: 7, text: 'The crew (Exec Improved Team Members too) gets another +1 LUCK.' },
    { level: 8, text: 'Hustling (CP:R p.381): roll twice on the Hustle table and get both.', replaces: 6 },
    { level: 9, text: 'At the start of every month, each crew member rolls 1d6 twice and restores the higher in Humanity, up to their maximum.', replaces: 4 },
    { level: 10, text: 'Choose your own: a benefit made with the GM for this crew.' },
];

export const IMPROVEMENTS: ImprovementRule[] = [
    {
        key: 'evidence-wall',
        name: 'Evidence Wall',
        blurb: 'Strings, pins and photos for working a case.',
        upgrades: 1,
        benefits: [
            { level: 0, for: ['Lawman', 'Media'], text: '+2 to Composition, Criminology, Cryptography, Deduction, Education, Forgery, Library Search and Photograph/Film Checks on ongoing investigations.' },
            { level: 1, for: ['Lawman'], text: 'The investigation bonus is +3.' },
            { level: 1, for: ['Media'], text: 'Credibility Rank counts 1 higher for Believability on stories worked on at the wall.' },
        ],
    },
    {
        key: 'garage',
        name: 'Garage',
        blurb: 'Comes with a Compact Groundcar the crew owns.',
        upgrades: 1,
        benefits: [
            { level: 0, for: 'all', hq: true, text: "The crew owns a Compact Groundcar. It takes Vehicle Upgrades but can't be sold or benefit from Moto. If it's Destroyed Beyond Repair, the Garage (and its Upgrade) is lost." },
            { level: 1, for: ['Nomad'], text: 'With every vehicle at full HP, spend a week of downtime to re-spec Moto choices: swap Vehicle Upgrades, or whole vehicles.' },
        ],
    },
    {
        key: 'lockup',
        name: 'Lockup',
        blurb: 'A soundproof cell for a prisoner.',
        upgrades: 1,
        benefits: [
            { level: 0, for: 'all', hq: true, text: 'Holds one prisoner. They need BODY 13 or more to break out.' },
            { level: 1, for: 'all', hq: true, text: 'Three separate cells.' },
            { level: 1, for: ['Lawman'], text: '+2 to Interrogation on a prisoner held at least a day.' },
        ],
    },
    {
        key: 'lounge',
        name: 'Lounge',
        blurb: 'Somewhere to take a meeting.',
        upgrades: 1,
        benefits: [
            { level: 0, for: ['Fixer'], text: '+2 to Bribery, Bureaucracy, Business, Conversation, Human Perception, Persuasion and Trading in meetings held there.' },
            { level: 1, for: ['Fixer', 'Media'], text: '+2 to set up an in-person meeting with Contacts and Clients (Fixers) or Access and Sources (Medias).' },
        ],
    },
    {
        key: 'medbay',
        name: 'Medbay',
        blurb: 'Beds, monitors and a locked drug cabinet.',
        upgrades: 1,
        benefits: [
            { level: 0, for: 'all', text: 'Crew members heal as if their BODY were 2 higher.' },
            { level: 0, for: ['Medtech'], text: '+2 to First Aid, Paramedic and Surgery Checks in the Medbay.' },
            { level: 1, for: ['Medtech'], text: 'Use Science (Chemistry) to Upgrade, Fabricate and Invent street drugs as a Tech with Maker (CP:R p.148), with Expertise equal to Medical Tech. With a Workshop too, they get its benefits as a Tech does.' },
        ],
    },
    {
        key: 'morale-boost',
        name: 'Morale Boost',
        blurb: 'Pool tables, murals, a sauna: making the place theirs.',
        upgrades: 10,
        benefits: [{ level: 0, for: 'all', text: "Each crew member's monthly Lifestyle costs 50eb less." }],
    },
    {
        key: 'rent-reduction',
        name: 'Rent Reduction',
        blurb: 'A better deal on the HQ.',
        upgrades: 0,
        benefits: [
            { level: 0, for: 'all', hq: true, text: 'The HQ costs one category lower: the next cheaper place on the living table (a listed property: the one below the place it\'s taken as, so a Luxury Penthouse costs what High class for four does; a Coffin or Cube Hotel drops to 100eb). Only the cost: not what the place gives.' },
            { level: 1, for: 'all', hq: true, text: 'Each Upgrade adds a bed without raising the rent, up to double the beds the place started with.' },
        ],
    },
    {
        key: 'server-room',
        name: 'Server Room',
        blurb: 'The HQ gets its own NET Architecture.',
        upgrades: 1,
        benefits: [
            { level: 0, for: 'all', hq: true, text: `A NET Architecture and home security from Home Security 2045 (CP:R p.217), worth ${SERVER_ROOM_BUDGET.toLocaleString('en-GB')}eb. None of it can be resold or removed, and unspent money is lost.` },
            { level: 1, for: ['Netrunner'], text: 'Use Electronics/Security Tech to Upgrade, Fabricate and Invent cyberdecks, hardware and programs as a Tech with Maker (CP:R p.148), with Expertise equal to Interface. With a Workshop too, they get its benefits as a Tech does.' },
        ],
    },
    {
        key: 'studio',
        name: 'Studio',
        blurb: 'Gear and quiet for making art.',
        upgrades: 1,
        benefits: [
            { level: 0, for: ['Rockerboy'], text: '+2 to Acting, Composition, Play Instrument, Paint/Draw/Sculpt and Photograph/Film inside the Studio.' },
            { level: 1, for: ['Rockerboy'], text: 'A week of downtime on a project gives +2 to the Checks to make it, stacking each week, until it is done, abandoned, or a 1 is rolled.' },
        ],
    },
    {
        key: 'training-area',
        name: 'Training Area',
        blurb: 'Mats, targets and a heavy bag.',
        upgrades: 1,
        benefits: [
            { level: 0, for: 'all', text: `A week of downtime Practices one of ${PRACTICE_SKILLS.join(', ')}: +1 to it until the crew next earns IP from a gig, or they Practice again.` },
            { level: 1, for: ['Solo'], text: 'Practice two skills at once.' },
        ],
    },
    {
        key: 'workshop',
        name: 'Workshop',
        blurb: 'Benches, tools and parts bins.',
        upgrades: 1,
        benefits: [
            { level: 0, for: ['Tech'], text: 'Time spent on Upgrade, Fabrication or Invention Expertise in the Workshop also counts toward a second project.' },
            { level: 1, for: ['Tech'], text: 'And toward a third.' },
        ],
    },
    {
        key: 'workstation',
        name: 'Workstation',
        blurb: "An Exec's Team Member becomes part of the crew.",
        upgrades: 1,
        benefits: [
            { level: 0, for: ['Exec'], text: 'One Team Member, picked when it is bought, is a full crew member: gains IP with the Exec and an equal share of pay.' },
            { level: 1, for: ['Exec'], text: "The Team Member stays loyal no matter what, unless the Exec betrays them. If the upgraded Workstation is lost, it has to be restored before the crew buys anything else, or they leave." },
        ],
    },
];

export const improvementRule = (key: string) => IMPROVEMENTS.find((i) => i.key === key);

/** What the HQ is: a place it can be (HQ_PLACES), or its own rent, beds and parking. */
export interface HqPlace {
    living: string | null;
    customRent: number | null;
    /** Its own beds and parking, or what the founders gave a listed property (null: the listing's own) */
    customBeds: number | null;
    customParking?: number | null;
}

/** A place an HQ can be, with what it costs and holds. Listed properties also have their listing. */
export interface HqLocation {
    key: string;
    label: string;
    rent: number;
    beds: number | null;
    parking: number | null;
    /** A listed property: its parking is a start, and the founders can change it */
    entered?: boolean;
    /** An open building (a unit, motel or factory): it has no bedrooms until they're built, as many as the founders build */
    open?: boolean;
    /** A listed property: the living table's place it's taken as (nearest its rent), for its beds, parking and Rent Reduction */
    like?: string;
    /** To buy outright */
    price: number;
    /** From the property listings: HQ potential out of 5, its line and what's there */
    stars?: number;
    blurb?: string;
    features?: string[];
}

/**
 * A listed property, taken as the living table's place `like` for its beds and parking (unless `parking` is given), for
 * Rent Reduction and for what living in one of its rooms is like. An open one starts with no beds: they're built.
 */
const listing = (key: string, label: string, price: number, rent: number, stars: number, like: string, blurb: string, features: string[], open?: { parking: number }): HqLocation => {
    const same = LIVING.find((l) => l.key === like)!;
    return { key, label, rent, beds: open ? 0 : same.occupants, parking: open?.parking ?? same.parking, entered: true, ...(open && { open: true }), like, price, stars, blurb, features };
};

/**
 * Properties that are only HQs, from the campaign's listings. Each is taken as the living table's
 * place nearest its rent (a Luxury Penthouse at 15,000eb is like High class for five): it has that
 * place's beds, and starts with its parking, which the founders can change. Rent Reduction takes it
 * to the place below that one (High class for four, 12,000eb). The open buildings (the Industrial Unit,
 * Abandoned Motel and Abandoned Factory) start with no beds and no limit: the founders say how many
 * they've built. The industrial ones have no parking, the motel a lot for 20. The Cargo Container costs
 * the same as Low class for one and holds the same, so it is that place (see CARGO_CONTAINER).
 */
export const HQ_LISTINGS: HqLocation[] = [
    listing('studio-apartment', 'Studio Apartment', 25_000, 1_500, 2, 'low-2', "A private space in the heart of the city. Not much room, but it's yours.", ['Living/bedroom', 'Kitchenette', 'Bathroom', 'Utilities', 'Security']),
    listing('two-bedroom-apartment', 'Two-Bedroom Apartment', 35_000, 2_500, 3, 'low-3', 'More space. More options. A solid choice for growing crews.', ['2 bedrooms', 'Living area', 'Kitchen', 'Bathroom', 'Security']),
    listing('industrial-unit', 'Industrial Unit', 50_000, 3_500, 4, 'middle-2', 'Real space. Real work. No neighbours complaining.', ['Open floor space', 'Office', 'Bathroom', 'Storage', 'Loading door'], { parking: 0 }),
    listing('abandoned-motel', 'Abandoned Motel', 75_000, 5_000, 5, 'middle-3', 'Half the rooms are empty. The other half should be.', ['Reception area', 'Multiple rooms', "Manager's office", 'Laundry', 'Parking lot'], { parking: 20 }),
    listing('upscale-conapt', 'Upscale Conapt', 85_000, 7_500, 4, 'middle-4', "Better security. Better views. Because you're worth it.", ['Multiple rooms', 'Lounge', 'Kitchen', '2+ bathrooms', 'Enhanced security']),
    listing('abandoned-factory', 'Abandoned Factory', 100_000, 7_500, 5, 'middle-4', 'Large. Flexible. Full of potential.', ['Factory floor', 'Offices', 'Storage', 'Loading bay', 'Rooftop/underground access'], { parking: 0 }),
    listing('luxury-penthouse', 'Luxury Penthouse', 500_000, 15_000, 5, 'high-5', 'High above the chaos. Still in Night City.', ['Multiple bedrooms', 'Large lounge', 'Private garage', 'Medbay/workshop', 'Premium security']),
];

/** The listing's Cargo Container: the same price, rent and room as Low class for one, so merged into it. */
const CARGO_CONTAINER = {
    key: 'low-1',
    label: 'Cargo Container',
    stars: 1,
    blurb: 'Compact. Secure. Affordable. Perfect for runners just getting started.',
    features: ['Living space', 'Basic bathroom', 'Utilities', 'Minimal storage', 'Basic security'],
};

/** Everywhere an HQ can be: the living table's places with rent, then the listed properties. */
export const HQ_PLACES: HqLocation[] = [
    ...LIVING.filter((l) => l.rent > 0).map((l): HqLocation => {
        const place = { key: l.key, label: l.label, rent: l.rent, beds: l.occupants, parking: l.parking, price: l.price };
        if (l.key !== CARGO_CONTAINER.key) return place;
        const { label, ...listed } = CARGO_CONTAINER;
        return { ...place, ...listed, label: `${l.label} (${label})` };
    }),
    ...HQ_LISTINGS,
];

/** Most beds the founders can give an HQ: an open building has no limit but this one, to keep the number sane. */
export const MAX_HQ_BEDS = 500;

/** Whether the founders set the HQ's beds: its own place, or an open building (which starts with none). */
export const bedsEntered = (living: string | null) => living === 'custom' || (!!living && HQ_PLACES.some((l) => l.key === living && l.open));

/** Whether the founders set the HQ's parking: its own place, or a listed property (which starts with its own). */
export const parkingEntered = (living: string | null) => living === 'custom' || (!!living && HQ_PLACES.some((l) => l.key === living && l.entered));

export const placeOf = (hq: Pick<HqPlace, 'living'>): HqLocation | null => HQ_PLACES.find((l) => l.key === hq.living) ?? null;

/** Beds the HQ started with: its place's, or its own number (an open building: what the founders have built, none until they say). */
export const baseBeds = (hq: HqPlace): number | null => {
    if (hq.living === 'custom') return hq.customBeds;
    const place = placeOf(hq);
    return place?.open ? (hq.customBeds ?? place.beds) : (place?.beds ?? hq.customBeds);
};

/** The HQ's parking, the same way: its place's, or its own number. */
export const baseParking = (hq: HqPlace): number | null => {
    if (hq.living === 'custom') return hq.customParking ?? null;
    const place = placeOf(hq);
    return place?.entered ? (hq.customParking ?? place.parking) : (place?.parking ?? null);
};

/** What the founders said the place's own spaces are for, `set` being the crew's hqSpaces. Null: nothing. */
export const hqOwnSpaces = (hq: HqPlace, set: unknown): Spaces[] | null => savedSpaces(set, hq.living, baseParking(hq));

/** Everywhere to park at the HQ: the place's, and what comes with accommodation installed there. Null when nobody's said. */
export const hqSpaces = (hq: HqPlace, homes: { living: string }[], set: unknown): Spaces[] | null => {
    const own = placeSpaces(hqOwnSpaces(hq, set), baseParking(hq));
    const installed = homes.reduce((sum, h) => sum + (LIVING.find((l) => l.key === h.living)?.parking ?? 0), 0);
    return own === null && !installed ? null : addSpaces(own ?? [], 'any', installed);
};

/**
 * What living in one of the HQ's rooms is like: the HQ's place on the living table (a listed
 * property counts as the place it's taken as). None for an HQ of its own numbers, or none yet:
 * it has no place to give a room.
 */
export const roomPlace = (hqLiving: string | null): string | null => LIVING.find((l) => l.key === hqLiving)?.key ?? HQ_LISTINGS.find((l) => l.key === hqLiving)?.like ?? null;

/** What living in one of the HQ's rooms gives: its own numbers (`gives`, from its property), or its place on the living table's. Null: nowhere set. */
export function roomGives(hqLiving: string | null, gives: unknown): PlaceGives | null {
    if (gives) return gives as PlaceGives;
    const place = LIVING.find((l) => l.key === roomPlace(hqLiving));
    return place ? { label: place.label, dtMonth: place.dtMonth, dtGig: place.dtGig, humanity: place.humanity } : null;
}

/** The HQ's rent before any reduction. */
export const baseRent = (hq: HqPlace): number => (hq.living === 'custom' ? (hq.customRent ?? 0) : (placeOf(hq)?.rent ?? 0));

const LIVING_RENTS = [...new Set(LIVING.map((l) => l.rent))].sort((a, b) => b - a);

/**
 * One category lower: the next cheaper rent on the living table. A listed property goes one below
 * the living table's place it's taken as (a Luxury Penthouse, like High class for five at 14,000eb,
 * drops to High class for four's 12,000eb). A Coffin (or Cube) Hotel, or anything under it, drops
 * to 100eb. No rent stays no rent.
 */
export function reducedRent(rent: number, living?: string | null): number {
    if (rent <= 0) return 0;
    if (rent <= 500) return Math.min(rent, 100);
    const like = HQ_LISTINGS.find((l) => l.key === living)?.like;
    const from = like ? (LIVING.find((l) => l.key === like)?.rent ?? rent) : rent;
    return LIVING_RENTS.find((r) => r < from) ?? 100;
}

/** How many times an improvement can be Upgraded. Rent Reduction: until the beds have doubled. */
export const maxUpgrades = (key: string, hq: HqPlace): number => (key === 'rent-reduction' ? (baseBeds(hq) ?? 0) : (improvementRule(key)?.upgrades ?? 0));

/** The Morale Boost benefits a crew has at this many Upgrades, without the ones later levels replaced. */
export function moraleBenefits(upgrades: number) {
    const got = MORALE_LEVELS.filter((m) => m.level <= upgrades);
    const replaced = new Set(got.flatMap((m) => (m.replaces ? [m.replaces] : [])));
    return got.filter((m) => !replaced.has(m.level));
}

/** The monthly Humanity roll a Morale Boost gives, for the player to make, or null below its first Upgrade. */
export function moraleRestore(upgrades: number): string | null {
    if (upgrades >= 9) return 'best of 2d6';
    if (upgrades >= 4) return '1d6';
    if (upgrades >= 1) return '1d6/2';
    return null;
}

/** LUCK from Morale Boost Upgrades 3 and 7. */
export const moraleLuck = (upgrades: number) => (upgrades >= 7 ? 2 : upgrades >= 3 ? 1 : 0);

/** Lifestyle a Morale Boost takes off each member's month. */
export const MORALE_SAVING = 50;

/** Places crew accommodation can be: anywhere on the living table with a price. */
export const HOME_PLACES = LIVING.filter((l) => l.price > 0);

/** What installing accommodation costs: its price less the discount. */
export const installCost = (place: Living) => Math.max(0, place.price - HOME_DISCOUNT);

/** What moving accommodation up to a better place costs: the difference in price, no discount. */
export const upgradeCost = (from: Living, to: Living) => to.price - from.price;

/** Whether someone with these roles gets a benefit. */
export const isFor = (benefit: Pick<Benefit, 'for'>, roles: string[]) => benefit.for === 'all' || benefit.for.some((r) => roles.includes(r));

/** Every role among a crew's active runners. */
export const crewRoles = (members: { role: string; extraRoles: string[]; status: string }[]) => [...new Set(members.filter((m) => m.status === 'active').flatMap((m) => [m.role, ...m.extraRoles]))];

/** Shown and sold whatever the crew is: their Upgrades build on each other, or help everyone. */
const ALWAYS_OFFERED: string[] = ['morale-boost', 'rent-reduction'];

/**
 * Upgrades that let a role make things as a Tech: with one, that role gets the Workshop's
 * benefits as a Tech does.
 */
export const MAKES_AS_TECH: { key: ImprovementKey; level: number; role: string }[] = [
    { key: 'server-room', level: 1, role: 'Netrunner' },
    { key: 'medbay', level: 1, role: 'Medtech' },
];

/**
 * Roles as one Improvement sees them, given what the HQ has: in the Workshop, a Netrunner counts
 * as a Tech once the Server Room is Upgraded, a Medtech once the Medbay is (MAKES_AS_TECH). Everywhere else, the roles as they are.
 */
export function rolesFor(key: string, roles: string[], improvements: { key: string; upgrades: number }[]): string[] {
    if (key !== 'workshop' || roles.includes('Tech')) return roles;
    const asTech = MAKES_AS_TECH.some((m) => roles.includes(m.role) && improvements.some((i) => i.key === m.key && i.upgrades >= m.level));
    return asTech ? [...roles, 'Tech'] : roles;
}

/** Whether anyone in a crew with these roles can use an Improvement at all. The Evidence Wall is no use without a Lawman or Media. */
export const canUseImprovement = (rule: ImprovementRule, roles: string[]) => ALWAYS_OFFERED.includes(rule.key) || rule.benefits.some((b) => isFor(b, roles));

/** Whether anyone can use what its Upgrade adds. A Server Room Upgrade is for Netrunners, a Garage Upgrade for Nomads. */
export const canUseUpgrade = (rule: ImprovementRule, roles: string[]) => ALWAYS_OFFERED.includes(rule.key) || rule.benefits.some((b) => b.level >= 1 && isFor(b, roles));

/** Who an Improvement (or its Upgrade) is for, as "Lawmen and Medias". */
export function whoFor(rule: ImprovementRule, upgrade: boolean) {
    const roles = [...new Set(rule.benefits.filter((b) => !upgrade || b.level >= 1).flatMap((b) => (b.for === 'all' ? [] : b.for)))];
    const who = roles.map((r) => (r.endsWith('man') ? `${r.slice(0, -3)}men` : `${r}s`)).join(' and ') || 'nobody';
    return rule.key === 'workshop' ? `${who}, and Netrunners and Medtechs with an Upgraded Server Room or Medbay` : who;
}
