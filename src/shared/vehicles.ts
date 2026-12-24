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

/** Somewhere to keep things that's part of a vehicle. The slot is what's saved, so it never changes */
export interface VehicleStorage {
    slot: string;
    kind: string;
    name: string;
    note: string;
}

/** How many Smuggling Upgrades are fitted ("Smuggling Upgrade ×2" is two), or a bicycle's Smuggling Compartment */
const smuggling = (upgrades: readonly string[]) =>
    upgrades.filter((u) => /smuggling (upgrade|compartment)/i.test(u)).reduce((n, u) => n + Math.min(10, Math.max(1, Number(/[×x]\s*(\d+)|(\d+)\s*[×x]/i.exec(u)?.slice(1).find(Boolean) ?? 1))), 0);

/** An upgrade as it's saved, "Onboard Machine Gun ×2 (Autoloader)", in its parts. Glass someone wrote as 30 HP is two of it */
export function readUpgrade(u: string): { name: string; count: number; rest: string } {
    const m = /^(.+?)(?:\s*[×x]\s*(\d+))?\s*(\(.*\))?$/i.exec(u.trim());
    if (!m) return { name: u, count: 1, rest: '' };
    const glass = isGlass(m[1]) && /\b(15|30) HP\b/i.exec(m[3] ?? '');
    return { name: m[1], count: glass ? Number(glass[1]) / 15 : Math.max(1, Number(m[2] ?? 1)), rest: glass ? '' : (m[3] ?? '') };
}
const isGlass = (name: string) => name.toLowerCase() === 'bulletproof glass';
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const written = (name: string, count: number, rest = '') => [name, count > 1 && `×${count}`, rest].filter(Boolean).join(' ');

/** An upgrade as it's shown: Bulletproof Glass says its HP, Thin or, fitted twice, Thick (Core p. 162) */
export function upgradeText(u: string, category: string): string {
    const { name, count, rest } = readUpgrade(u);
    const hp = !isGlass(name) || rest ? rest : category === 'Bicycle' ? '(7 HP)' : count > 1 ? '(Thick, 30 HP)' : '(Thin, 15 HP)';
    return written(name, count, hp);
}

/** How many of an upgrade are fitted */
export const fittedCount = (fitted: readonly string[], name: string) => fitted.map(readUpgrade).reduce((n, u) => n + (same(u.name, name) ? u.count : 0), 0);

/** An upgrade fitted as well as these: the same one again counts up ("Smuggling Upgrade ×2") */
export function fitUpgrade(fitted: readonly string[], added: string): string[] {
    const more = readUpgrade(added);
    const at = more.rest ? -1 : fitted.findIndex((u) => same(readUpgrade(u).name, more.name) && !readUpgrade(u).rest);
    return at < 0 ? [...fitted, added] : fitted.map((u, i) => (i === at ? written(readUpgrade(u).name, readUpgrade(u).count + more.count) : u));
}

/** One fewer of an upgrade. Null: that was the last */
export function lessUpgrade(u: string): string | null {
    const { name, count, rest } = readUpgrade(u);
    return count > 1 ? written(name, count - 1, rest) : null;
}

/** What a book model comes with, joining what's fitted: whichever has more of the same one */
export const joinUpgrades = (fitted: readonly string[], book: readonly string[]): string[] =>
    book.reduce<string[]>((all, u) => {
        const { name, count, rest } = readUpgrade(u);
        const at = all.findIndex((x) => x === u || (!rest && !readUpgrade(x).rest && same(readUpgrade(x).name, name)));
        return at < 0 ? [...all, u] : all.map((x, i) => (i === at && readUpgrade(x).count < count ? u : x));
    }, [...fitted]);

/**
 * What a vehicle has to keep things in: a trunk if it's enclosed, and a hidden compartment for each
 * Smuggling Upgrade, on any vehicle (Core p. 163). A type of the player's own is enclosed unless it says bike.
 */
export function vehicleStorage(v: Fitted & { type: string }): VehicleStorage[] {
    const open = OPEN.includes(v.category) || /bike|cycle|scooter|skate/i.test(v.category);
    const bicycle = v.category === 'Bicycle';
    return [
        ...(open ? [] : [{ slot: 'trunk', kind: 'trunk', name: v.type === 'land' ? 'Trunk' : 'Cargo hold', note: '' }]),
        ...Array.from({ length: Math.min(20, smuggling(v.upgrades)) }, (_, n) => ({
            slot: `smuggling-${n + 1}`,
            kind: 'Hidden compartment',
            name: n ? `Smuggling compartment ${n + 1}` : 'Smuggling compartment',
            note: `${bicycle ? '2.5 × 15 cm, in the frame' : 'One large hidden compartment'}. Finding it: DV17 Conceal/Reveal Object.`,
        })),
    ];
}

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
