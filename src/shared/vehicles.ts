import { VEHICLE_HOME, VEHICLE_LIVING } from './downtime';

// Vehicles: what they move through, and how speed reads. The book models' stats are in vehicle-models.ts,
// apart, so the forms that need them load them and nothing else does.

export const VEHICLE_TYPES = ['land', 'sea', 'air'] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];
export const VEHICLE_TYPE_NAMES: Record<VehicleType, string> = { land: 'Land', sea: 'Sea', air: 'Air' };

/** What the Garage's groundcar always is, whatever model the crew says it is. */
export const GARAGE_TYPE = 'Compact Groundcar';

type Fitted = { category: string; upgrades: readonly string[] };

/** No glass all round, so nowhere to sleep in (Core p. 378) */
const OPEN = ['Roadbike', 'Superbike', 'Scooter', 'Bicycle', 'Skates & boards', 'Jetski', 'Speedboat', 'Small boat', 'Gyrocopter'];
/** Enclosed, but not what Housing Capacity goes in: groundcars, AVs, Cabin Cruisers, Yachts and Aerozeps (Core p. 165) */
const NO_HOUSING = ['Helicopter', 'Submarine', 'Train', 'Spaceplane'];

/**
 * Whether someone can live in it: Housing Capacity's bed, toilet, shower and kitchen, or what's built on
 * it. The big boats and Aerozeps have rooms as they come. A type of the player's own is taken at its word.
 */
export const livable = (v: Fitted) =>
    ['Cabin Cruiser', 'Yacht', 'Aerozep'].includes(v.category) || (![...OPEN, ...NO_HOUSING].includes(v.category) && v.upgrades.some((u) => /housing capacity|campervan conversion|camper trailer|(luxury|complex) vehicle room/i.test(u)));

/** Whether someone with nowhere to live can sleep in it: anything enclosed. A Bicycle's Enclosure will do. */
export const sleepable = (v: Fitted) => livable(v) || !OPEN.includes(v.category) || v.upgrades.some((u) => /^enclosure/i.test(u));

/**
 * Where someone living in a vehicle is once their vehicles are these (the ones with them, oldest first):
 * in the same one while it's still fit, homeless in it if it can only be slept in now, or else in
 * another of theirs, or on the streets.
 */
export function vehicleHome<T extends Fitted & { id: string }>(vehicles: readonly T[], living: string, id: string | null): { living: string; vehicle: T | null } {
    const now = vehicles.find((v) => v.id === id);
    if (now && living === VEHICLE_HOME && livable(now)) return { living, vehicle: now };
    if (now && sleepable(now)) return { living: VEHICLE_LIVING, vehicle: now };
    const home = living === VEHICLE_HOME && vehicles.find(livable);
    if (home) return { living, vehicle: home };
    const bed = vehicles.find(sleepable);
    return bed ? { living: VEHICLE_LIVING, vehicle: bed } : { living: 'homeless-streets', vehicle: null };
}

/** Pictures a vehicle can have. */
export const MAX_VEHICLE_PHOTOS = 6;

/** Narrative speed as the books print it: "100 mph / 161 kph". */
export const narrativeSpeed = (mph: number) => `${mph} mph / ${Math.round(mph * 1.609344)} kph`;
