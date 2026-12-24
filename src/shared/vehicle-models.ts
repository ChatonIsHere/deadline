import { C77_ICONICS } from './compendium/corgo77/iconics';
import { C77_VEHICLES } from './compendium/corgo77/vehicles';
import type { Entry, Vehicle } from './compendium/types';
import { VEHICLE_UPGRADES } from './compendium/vehicle-upgrades';
import { VEHICLES } from './compendium/vehicles';
import type { VehicleType } from './vehicles';

// The book models, from the compendium, so picking a model fills in its type, medium and stats.

export interface VehicleStats {
    /** The model: "AmeriCar EconoCompact", or one of Core's own types, "Compact Groundcar" */
    name: string;
    /** Its type: "Compact Groundcar", "Superbike", "AV-4"... */
    category: string;
    type: VehicleType;
    /** Structural Damage Points: the vehicle's HP */
    sdp: number;
    /** Armour, where it has any (Armored Chassis is SP13) */
    sp: number | null;
    /** Seats, driver's included; none where the book counts by the room or the crew */
    seats: number | null;
    /** Combat speed: its MOVE in combat */
    combatSpeed: number | null;
    /** Narrative speed: top speed in mph */
    topSpeed: number | null;
    /** The upgrades it comes with: "Bulletproof Glass ×2" */
    upgrades: string[];
}

/** Top speed in mph from the book's "100 mph (161 kph)"; none where it varies ("12, 20 or 30 mph by BODY") */
const mphOf = (printed?: string) => {
    const m = printed && /^([\d,]+) mph/.exec(printed);
    return m ? Number(m[1].replace(/,/g, '')) : null;
};

const toStats = (v: Vehicle): VehicleStats => ({
    name: v.name,
    category: v.category ?? '',
    type: v.medium === 'Sea' ? 'sea' : v.medium === 'Land' ? 'land' : 'air',
    sdp: v.sdp,
    sp: v.sp ?? null,
    seats: v.seats ?? null,
    combatSpeed: v.combatSpeed ?? null,
    topSpeed: mphOf(v.topSpeed),
    upgrades: v.fitted ?? [],
});

const isVehicle = (e: Entry): e is Vehicle => e.kind === 'vehicles';

const BOOK_VEHICLES = [...VEHICLES, ...C77_VEHICLES.filter(isVehicle), ...C77_ICONICS.filter(isVehicle)];

/** Every book vehicle: Core's types first, then the named models of every book, Corgo's 77 included (its suggestions hide with the add-on). */
export const VEHICLE_STATS: VehicleStats[] = BOOK_VEHICLES.map(toStats);

/** The types there are, for suggestions: Core's order first, as the books list them */
export const VEHICLE_CATEGORIES: string[] = [...new Set(VEHICLE_STATS.map((v) => v.category).filter(Boolean))];

/** A name as matching sees it: no case, accents or symbols. */
const key = (name: string) =>
    name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();

/** By name, and by the other names a model goes by ("The Zac"); the first book's where two share one */
const BY_NAME = new Map<string, VehicleStats>();
BOOK_VEHICLES.forEach((v, i) => {
    for (const name of [v.name, ...(v.aka ?? [])]) if (!BY_NAME.has(key(name))) BY_NAME.set(key(name), VEHICLE_STATS[i]);
});

/** A book vehicle's stats by its model name, if it's one. */
export const vehicleStats = (name: string): VehicleStats | undefined => BY_NAME.get(key(name));

/**
 * How many of an upgrade a vehicle can have, as the books say: one, unless it stacks. No limit on
 * those that aren't the books'. What a model comes with can go past it.
 */
export function upgradeLimit(name: string, category: string): number {
    const known = VEHICLE_UPGRADES.filter((u) => u.name.toLowerCase() === name.toLowerCase());
    const part = category === 'Bicycle' ? 'Bicycle upgrade' : category === 'Punknaught' ? 'Punknaught part' : '';
    const u = known.find((k) => k.category === part) ?? known[0];
    if (!u) return Infinity;
    // Rooms, and mounts for as many gunners
    if (ROOMS.includes(u.id) && ['Cabin Cruiser', 'Yacht', 'Aerozep'].includes(category)) return Infinity;
    // A Groundcar with Housing Capacity takes more mounts too: that's theirs to judge
    if (u.id === 'vehicle-heavy-weapon-mount' && /groundcar/i.test(category)) return Infinity;
    if (/except on bikes/.test(u.fits ?? '') && /bike|bicycle|scooter|jetski|gyrocopter/i.test(category)) return 1;
    if (u.tags?.includes('Up to ×2')) return 2;
    return u.tags?.includes('Stacks') || / Stacks\./.test(u.text) ? Infinity : 1;
}
const ROOMS = ['housing-capacity', 'vehicle-heavy-weapon-mount'];
