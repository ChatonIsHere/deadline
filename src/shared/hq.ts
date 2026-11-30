import { LIVING, type Living } from './downtime';

// Crew headquarters, from No Place Like Home (R. Talsorian's base building DLC), with the
// campaign's own rules: rent from the living table, and crew accommodation.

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
            { level: 0, for: 'all', text: "The crew owns a Compact Groundcar. It takes Vehicle Upgrades but can't be sold or benefit from Moto. If it's Destroyed Beyond Repair, the Garage (and its Upgrade) is lost." },
            { level: 1, for: ['Nomad'], text: 'With every vehicle at full HP, spend a week of downtime to re-spec Moto choices: swap Vehicle Upgrades, or whole vehicles.' },
        ],
    },
    {
        key: 'lockup',
        name: 'Lockup',
        blurb: 'A soundproof cell for a prisoner.',
        upgrades: 1,
        benefits: [
            { level: 0, for: 'all', text: 'Holds one prisoner. They need BODY 13 or more to break out.' },
            { level: 1, for: 'all', text: 'Three separate cells.' },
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
            { level: 1, for: ['Medtech'], text: 'Use Science (Chemistry) to Upgrade, Fabricate and Invent street drugs as a Tech with Maker (CP:R p.148), with Expertise equal to Medical Tech.' },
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
            { level: 0, for: 'all', text: 'The HQ costs one category lower on the living table (a Coffin or Cube Hotel drops to 100eb). Only the cost: not what the place gives.' },
            { level: 1, for: 'all', text: 'Each Upgrade adds a bed without raising the rent, up to double the beds the place started with.' },
        ],
    },
    {
        key: 'server-room',
        name: 'Server Room',
        blurb: 'The HQ gets its own NET Architecture.',
        upgrades: 1,
        benefits: [
            { level: 0, for: 'all', text: `A NET Architecture and home security from Home Security 2045 (CP:R p.217), worth ${SERVER_ROOM_BUDGET.toLocaleString('en-GB')}eb. None of it can be resold or removed, and unspent money is lost.` },
            { level: 1, for: ['Netrunner'], text: 'Use Electronics/Security Tech to Upgrade, Fabricate and Invent cyberdecks, hardware and programs as a Tech with Maker (CP:R p.148), with Expertise equal to Interface.' },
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

/** What the HQ is: a place on the living table, or its own rent and beds. */
export interface HqPlace {
    living: string | null;
    customRent: number | null;
    customBeds: number | null;
}

export const placeOf = (hq: HqPlace): Living | null => LIVING.find((l) => l.key === hq.living) ?? null;

/** Beds the HQ started with: its place's occupants, or its own number. */
export const baseBeds = (hq: HqPlace): number | null => (hq.living === 'custom' ? hq.customBeds : (placeOf(hq)?.occupants ?? null));

/** The HQ's rent before any reduction. */
export const baseRent = (hq: HqPlace): number => (hq.living === 'custom' ? (hq.customRent ?? 0) : (placeOf(hq)?.rent ?? 0));

/**
 * One category lower on the living table: the next cheaper rent. A Coffin (or Cube) Hotel, or
 * anything under it, drops to 100eb. No rent stays no rent.
 */
export function reducedRent(rent: number): number {
    if (rent <= 0) return 0;
    if (rent <= 500) return Math.min(rent, 100);
    const rents = [...new Set(LIVING.map((l) => l.rent))].sort((a, b) => b - a);
    return rents.find((r) => r < rent) ?? 100;
}

/** How many times an improvement can be Upgraded. Rent Reduction: until the beds have doubled. */
export const maxUpgrades = (key: string, hq: HqPlace): number => (key === 'rent-reduction' ? (baseBeds(hq) ?? 0) : (improvementRule(key)?.upgrades ?? 0));

/** The Morale Boost benefits a crew has at this many Upgrades, without the ones later levels replaced. */
export function moraleBenefits(upgrades: number) {
    const got = MORALE_LEVELS.filter((m) => m.level <= upgrades);
    const replaced = new Set(got.flatMap((m) => (m.replaces ? [m.replaces] : [])));
    return got.filter((m) => !replaced.has(m.level));
}

/** The monthly Humanity roll a Morale Boost gives, or null below its first Upgrade. */
export function moraleRestore(upgrades: number): { dice: string; roll: (d6: () => number) => number } | null {
    if (upgrades >= 9) return { dice: 'best of 2d6', roll: (d6) => Math.max(d6(), d6()) };
    if (upgrades >= 4) return { dice: '1d6', roll: (d6) => d6() };
    if (upgrades >= 1) return { dice: '1d6/2', roll: (d6) => Math.floor(d6() / 2) };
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
