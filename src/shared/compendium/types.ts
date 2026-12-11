// The compendium: every item, program, vehicle and NPC in the books, as data. The compendium page
// lists them; the quick reference builds its item tables from them; forms offer them as suggestions
// (never a fixed list: anything typed is still fine).
//
// Text fields take the quick reference's inline markup: `a roll`, **bold**, *emphasis*,
// [a link](/reference/combat#ranged) or [an item](/compendium/weapons/heavy-pistol), {tone|a tag}.
// Descriptions are in our own words, never the book's.

import type { BookId } from './books';

/** Core's price categories (p. 377), plus Interface RED vol. 3's Dirt Cheap */
export const PRICE_CATEGORIES = {
    'Dirt Cheap': 5,
    Cheap: 10,
    Everyday: 20,
    Costly: 50,
    Premium: 100,
    Expensive: 500,
    'Very Expensive': 1000,
    Luxury: 5000,
    'Super Luxury': 10000,
} as const;
export type PriceCategory = keyof typeof PRICE_CATEGORIES;

/** Where an entry is printed: the book, and the printed page (or range, "112–113") */
export interface Source {
    book: BookId;
    page?: string;
}

interface Base {
    /** Unique within its kind, lowercase-with-dashes: the URL /compendium/<kind>/<id> */
    id: string;
    name: string;
    /** The kind's own grouping: "Heavy Pistol", "Neuralware", "Fashion", "Ganger"... */
    category: string;
    /** Price in eb, as printed; leave out when the book gives none */
    cost?: number;
    /** The price category as printed (it may not match cost: Black Chrome and Going Quiet price some on purpose) */
    price?: PriceCategory;
    /** What the price is for, when it isn't one: "per 10 rounds", "a month", "per dose" */
    unit?: string;
    /** Keywords: Exotic, Smart, Excellent, Borgware, Concealable, Black ICE... */
    tags?: string[];
    /** What it does, in our own words. Rules text, terse. */
    text: string;
    /** First is where it's from; any more are reprints or errata */
    sources: Source[];
    /** Corrections applied to the printed text: "Weapon Rebalance (July 2026): no longer Exotic; magazine 35" */
    errata?: string;
    /** Other names it goes by, for search and suggestions */
    aka?: string[];
}

export interface Weapon extends Base {
    kind: 'weapons';
    /** Core weapon type it counts as: "Medium Pistol", "Assault Rifle", "Heavy Melee Weapon"... (also category) */
    type: string;
    skill: string;
    dmg: string;
    /** Rate of fire */
    rof: number;
    /** Magazine: rounds, or left out for melee/thrown */
    mag?: number;
    hands: 1 | 2;
    concealable: boolean;
    quality?: 'Poor' | 'Standard' | 'Excellent';
    /** Attachment slots, when not the type's usual */
    slots?: number;
    /** Ammunition it loads: "Heavy Pistol", "Arrow", "Grenade" */
    ammo?: string;
}

export interface Ammo extends Base {
    kind: 'ammo';
    /** What loads it: ["Heavy Pistol", "Very Heavy Pistol"] or ["Any"] */
    fits: string[];
}

export interface Attachment extends Base {
    kind: 'attachments';
    /** What it fits: "Any ranged weapon", "Pistols and SMGs", "Melee" */
    fits: string;
    /** Attachment slots it takes */
    slots: number;
}

export interface Armor extends Base {
    kind: 'armor';
    sp: number;
    /** Penalty to REF, DEX and MOVE */
    penalty: number;
    /** Where it's worn; shields are held */
    location: 'Body' | 'Head' | 'Body or head' | 'Shield';
    /** Shields: HP */
    hp?: number;
}

export interface Cyberware extends Base {
    kind: 'cyberware';
    /** Where it's installed */
    install: 'Mall' | 'Clinic' | 'Hospital' | 'N/A' | string;
    /** Humanity Loss as printed: "2d6", "7", "0", "4d6" */
    hl: string;
    /** Option slots it takes in its foundation, when it's an option */
    slots?: number;
    /** The foundation it goes in, or what it needs: "Cyberarm", "Neural Link", "Cybereye" */
    needs?: string;
    /** It's a foundation with this many option slots */
    holds?: number;
}

export interface Gear extends Base {
    kind: 'gear';
}

export interface Drug extends Base {
    kind: 'drugs';
    /** What a dose does while it lasts */
    primary: string;
    /** The DV to resist addiction or side effects, and what failing does */
    secondary?: string;
    duration?: string;
}

export interface Vehicle extends Base {
    kind: 'vehicles';
    /** Structural Damage Points */
    sdp: number;
    sp?: number;
    seats?: number;
    /** MOVE in combat */
    combatSpeed?: number;
    /** Top speed, as printed: "100 mph (161 kph)" */
    topSpeed?: string;
    /** Land, Sea, Air, Drone */
    medium: 'Land' | 'Sea' | 'Air' | 'Space';
    /** The upgrades, attachments and enhancements it comes with, as the book lists them: "Bulletproof Glass ×2", "Security Upgrade (Complex)" */
    fitted?: string[];
}

export interface Drone extends Base {
    kind: 'drones';
    /** Stat line as printed (drones vary a lot): "SDP 20, MOVE 6, Combat Number 12..." */
    stats: string;
}

export interface VehicleUpgrade extends Base {
    kind: 'vehicle-upgrades';
    /** What it can go on */
    fits: string;
}

export interface Program extends Base {
    kind: 'programs';
    /** Booster, Defender, Attacker (Anti-Program / Anti-Personnel), Black ICE (category says which) */
    atk: number;
    def: number;
    rez: number;
    /** Black ICE: PER and SPD */
    per?: number;
    spd?: number;
}

export interface Hardware extends Base {
    kind: 'hardware';
    /** Cyberdeck slots it takes, or a deck's slots (category says which) */
    slots?: number;
}

export interface Npc extends Base {
    kind: 'npcs';
    /** Mook, Lieutenant, Mini-Boss, Boss... and Hardened */
    level?: string;
    role?: string;
    stats: { INT: number; REF: number; DEX: number; TECH: number; COOL: number; WILL: number; LUCK?: number; MOVE: number; BODY: number; EMP: number };
    hp: number;
    seriouslyWounded: number;
    deathSave: number;
    /** SP head / body */
    armor: { head: number; body: number; text?: string };
    weapons: string[];
    /** "Brawling 8, Handgun 12..." with bases */
    skills: string;
    gear?: string;
    cyberware?: string;
    /** Role Abilities and specials */
    abilities?: string;
}

/** A martial art form, with its special moves */
export interface MartialArt extends Base {
    kind: 'martial-arts';
    moves: { name: string; needs: string; roll: string; effect: string }[];
}

/** A Skill: the STAT it's rolled with; category is the Skill list's group (Awareness, Body...) */
export interface Skill extends Base {
    kind: 'skills';
    stat: string;
    /** Costs double to raise (×2) */
    x2?: boolean;
    /** A basic Skill: every character starts with at least 2 */
    basic?: boolean;
}

/** A Critical Injury; category is where (Body or Head) */
export interface CriticalInjury extends Base {
    kind: 'critical-injuries';
    /** Its 2d6 result on the table */
    roll: string;
    /** Quick Fix: who can, and the DV */
    quickFix: string;
    /** Treatment: who can, and the DV */
    treatment: string;
}

/** A quickhack (Mission Kit) or a vehicle quickhack */
export interface Quickhack extends Base {
    kind: 'quickhacks';
    dv: string;
    duration?: string;
}

/** A NET Architecture, printed ready to run */
export interface NetArchitecture extends Base {
    kind: 'net-architectures';
    /** Its difficulty: "Basic (DV6)", "Standard (DV8)"... */
    difficulty?: string;
    /** Floors from the top (the lobby first) down, as printed: "Password DV8", "Hellhound" */
    floors: string[];
    /** What its Control Nodes run, and the like */
    controls?: string;
}

/** Somewhere to live; cost is the rent (unit "a month") */
export interface Housing extends Base {
    kind: 'housing';
    /** Price to buy outright */
    buy?: number;
    /** Downtime it gives: "12 DT a month, 2 a gig" */
    dt?: string;
    /** Where it's found */
    where?: string;
}

/** A gang, corporation, brand, security firm, crime outfit or Nomad family; category says which */
export interface Faction extends Base {
    kind: 'factions';
    /** Where they're based, or their turf */
    base?: string;
    leader?: string;
    /** What they do or sell */
    business?: string;
}

/** Someone in Night City without a stat block: public figures, fixers, media personalities */
export interface Person extends Base {
    kind: 'people';
    /** What they are: "Fixer", "Media", "Councillor" */
    role?: string;
}

/** A district, or a place in one */
export interface Place extends Base {
    kind: 'places';
    district?: string;
    /** Night City 2045's Security Code */
    security?: string;
}

/** An artist or band, a genre, or a radio station; category says which */
export interface Music extends Base {
    kind: 'music';
    genre?: string;
    /** Years active, as printed */
    active?: string;
    /** Tracks to name-drop */
    tracks?: string;
}

/** An Elflines Online spell */
export interface Spell extends Base {
    kind: 'spells';
    range: string;
    hpCost: string;
    damage?: string;
    element?: string;
    /** What enhancing it does */
    enhanced?: string;
}

/** Streetslang, urban legends, crimes and their sentences, and other things worth knowing; category says which */
export interface Lore extends Base {
    kind: 'lore';
}

export type Entry = Weapon | Ammo | Attachment | Armor | Cyberware | Gear | Drug | Vehicle | Drone | VehicleUpgrade | Program | Hardware | Npc | MartialArt | Skill | CriticalInjury | Quickhack | NetArchitecture | Housing | Faction | Person | Place | Music | Spell | Lore;

export type Kind = Entry['kind'];
