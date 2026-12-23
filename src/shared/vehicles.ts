// Vehicles: what they move through, and how speed reads. The book models' stats are in vehicle-models.ts,
// apart, so the forms that need them load them and nothing else does.

export const VEHICLE_TYPES = ['land', 'sea', 'air'] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];
export const VEHICLE_TYPE_NAMES: Record<VehicleType, string> = { land: 'Land', sea: 'Sea', air: 'Air' };

/** What the Garage's groundcar always is, whatever model the crew says it is. */
export const GARAGE_TYPE = 'Compact Groundcar';

/**
 * Whether someone can live in it: Housing Capacity's bed, toilet, shower and kitchen, or what's built on
 * it. The big boats and Aerozeps have rooms as they come.
 */
export const livable = (v: { category: string; upgrades: readonly string[] }) =>
    ['Cabin Cruiser', 'Yacht', 'Aerozep'].includes(v.category) || v.upgrades.some((u) => /housing capacity|campervan conversion|camper trailer|(luxury|complex) vehicle room/i.test(u));

/** Pictures a vehicle can have. */
export const MAX_VEHICLE_PHOTOS = 6;

/** Narrative speed as the books print it: "100 mph / 161 kph". */
export const narrativeSpeed = (mph: number) => `${mph} mph / ${Math.round(mph * 1.609344)} kph`;
