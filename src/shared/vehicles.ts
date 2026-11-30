// Vehicles: what kind they are, and the book vehicles' stats, so picking a model fills them in.

export const VEHICLE_TYPES = ['land', 'sea', 'air'] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];
export const VEHICLE_TYPE_NAMES: Record<VehicleType, string> = { land: 'Land', sea: 'Sea', air: 'Air' };

/** Pictures a crew vehicle can have. */
export const MAX_VEHICLE_PHOTOS = 6;

export interface VehicleStats {
    name: string;
    type: VehicleType;
    /** Structural Damage Points: the vehicle's HP */
    sdp: number;
    /** Armour, where it has any (Armored Chassis is SP13) */
    sp: number | null;
    /** Combat speed: its MOVE in combat */
    combatSpeed: number;
    /** Narrative speed: top speed in mph */
    topSpeed: number;
}

/**
 * The book vehicles, from the quick reference's vehicle tables: Core Rulebook pp. 189–191,
 * Interface RED vol. 4 (Zonda Metrocar) and Black Chrome pp. 57–84.
 */
export const VEHICLE_STATS: VehicleStats[] = [
    { name: 'Zonda Metrocar', type: 'land', sdp: 25, sp: null, combatSpeed: 10, topSpeed: 30 },
    { name: 'Roadbike', type: 'land', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'Compact Groundcar', type: 'land', sdp: 50, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'Jetski', type: 'sea', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 60 },
    { name: 'Gyrocopter', type: 'air', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'High Performance Groundcar', type: 'land', sdp: 50, sp: null, combatSpeed: 40, topSpeed: 200 },
    { name: 'Speedboat', type: 'sea', sdp: 50, sp: null, combatSpeed: 20, topSpeed: 60 },
    { name: 'Helicopter', type: 'air', sdp: 60, sp: null, combatSpeed: 40, topSpeed: 200 },
    { name: 'Superbike', type: 'land', sdp: 35, sp: null, combatSpeed: 60, topSpeed: 300 },
    { name: 'Cabin Cruiser', type: 'sea', sdp: 60, sp: null, combatSpeed: 10, topSpeed: 15 },
    { name: 'AV-4', type: 'air', sdp: 100, sp: null, combatSpeed: 40, topSpeed: 200 },
    { name: 'Super Groundcar', type: 'land', sdp: 50, sp: null, combatSpeed: 60, topSpeed: 300 },
    { name: 'Yacht', type: 'sea', sdp: 100, sp: null, combatSpeed: 10, topSpeed: 15 },
    { name: 'AV-9', type: 'air', sdp: 60, sp: null, combatSpeed: 60, topSpeed: 300 },
    { name: 'Aerozep', type: 'air', sdp: 100, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'SH-45 Patroller', type: 'air', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'SH-45 Patroller Law', type: 'air', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'Tanson Bellhop', type: 'air', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'Dayton TDT 004', type: 'air', sdp: 80, sp: null, combatSpeed: 40, topSpeed: 200 },
    { name: 'Zetatech Destination', type: 'air', sdp: 100, sp: null, combatSpeed: 40, topSpeed: 200 },
    { name: 'Zetatech AeroVox', type: 'air', sdp: 120, sp: null, combatSpeed: 40, topSpeed: 200 },
    { name: 'Zetatech AeroCop', type: 'air', sdp: 120, sp: 13, combatSpeed: 40, topSpeed: 200 },
    { name: 'Zetatech Herakles', type: 'air', sdp: 120, sp: 13, combatSpeed: 40, topSpeed: 200 },
    { name: 'Tanson JetBoy Hoverboard', type: 'land', sdp: 10, sp: null, combatSpeed: 15, topSpeed: 30 },
    { name: 'Zonda Molly 1K', type: 'land', sdp: 50, sp: null, combatSpeed: 20, topSpeed: 60 },
    { name: 'AmeriCar EconoCompact', type: 'land', sdp: 50, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'Makigai Ebi', type: 'land', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'The Harvey 100', type: 'land', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'The Harriet 100', type: 'land', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'AmeriCar Family Star Van', type: 'land', sdp: 50, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: "Yang's Wheels Rickshaw", type: 'land', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'The Harvey Merc', type: 'land', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'Diego Motors Range Trike', type: 'land', sdp: 55, sp: 13, combatSpeed: 20, topSpeed: 100 },
    { name: 'Diego Motors Chupacabra', type: 'land', sdp: 70, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'The Grundy', type: 'land', sdp: 70, sp: 13, combatSpeed: 20, topSpeed: 100 },
    { name: 'Militech Gorgon Security Van', type: 'land', sdp: 50, sp: 13, combatSpeed: 20, topSpeed: 100 },
    { name: 'The Zacatzontli (the Zac)', type: 'land', sdp: 70, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'Zonda Sliver', type: 'land', sdp: 35, sp: null, combatSpeed: 20, topSpeed: 100 },
    { name: 'Highway Master Artemis', type: 'land', sdp: 35, sp: 13, combatSpeed: 20, topSpeed: 100 },
    { name: 'TetraCorp Badger Corporate Bus', type: 'land', sdp: 70, sp: 13, combatSpeed: 20, topSpeed: 100 },
    { name: 'Kaukaz Volkhov', type: 'land', sdp: 55, sp: 13, combatSpeed: 20, topSpeed: 100 },
    { name: 'The Paladin 500', type: 'land', sdp: 50, sp: 13, combatSpeed: 40, topSpeed: 200 },
    { name: 'Quadra Thunder-X', type: 'land', sdp: 50, sp: 13, combatSpeed: 40, topSpeed: 200 },
    { name: 'Zonda Parallax Cybercycle', type: 'land', sdp: 35, sp: 13, combatSpeed: 60, topSpeed: 300 },
    { name: 'Street King Combat Vehicle', type: 'land', sdp: 70, sp: 13, combatSpeed: 40, topSpeed: 200 },
    { name: 'TetraCorp America MegaHauler', type: 'land', sdp: 200, sp: 13, combatSpeed: 20, topSpeed: 100 },
];

/** A name as matching sees it: no case, accents or symbols. */
const key = (name: string) =>
    name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();

/** A book vehicle's stats by its model name, if it's one. */
export const vehicleStats = (name: string): VehicleStats | undefined => VEHICLE_STATS.find((v) => key(v.name) === key(name));

/** Narrative speed as the books print it: "100 mph / 161 kph". */
export const narrativeSpeed = (mph: number) => `${mph} mph / ${Math.round(mph * 1.609344)} kph`;
