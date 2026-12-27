import { fromWallTime, NIGHT_CITY_TZ, wallTime } from './time';

// Downtime (DT) from where a character lives and how they live, by the campaign's house rules.

export interface Living {
    key: string;
    label: string;
    /** Most people who can live there. Null for nowhere in particular. */
    occupants: number | null;
    dtMonth: number;
    dtGig: number;
    rent: number;
    humanity: number;
    parking: number;
    price: number;
}

const place = (key: string, label: string, occupants: number | null, dtMonth: number, dtGig: number, rent: number, humanity: number, parking: number, price: number): Living => ({
    key,
    label,
    occupants,
    dtMonth,
    dtGig,
    rent,
    humanity,
    parking,
    price,
});

export const LIVING: Living[] = [
    place('homeless-wild', 'Homeless in the wild', null, 7, 3, 0, -1, 0, 0),
    place('homeless-streets', 'Homeless in the streets', null, 7, 3, 0, -1, 0, 0),
    place('homeless-vehicle', 'Homeless in a vehicle', 1, 7, 4, 0, -1, 0, 0),
    place('vehicle', 'Living in a vehicle', 1, 14, 5, 0, 0, 0, 0),
    place('coffin', 'Cube hotel room', 1, 10, 4, 500, -1, 0, 10_000),
    place('low-1', 'Low class, 1 occupant', 1, 14, 5, 1_000, 0, 0, 15_000),
    place('low-2', 'Low class, 2 occupants', 2, 14, 5, 1_500, 0, 0, 22_500),
    place('low-3', 'Low class, 3 occupants', 3, 14, 5, 2_000, 0, 0, 30_000),
    place('middle-2', 'Middle class, 2 occupants', 2, 21, 8, 4_000, 3, 1, 75_000),
    place('middle-3', 'Middle class, 3 occupants', 3, 21, 8, 6_000, 3, 1, 105_000),
    place('middle-4', 'Middle class, 4 occupants', 4, 21, 8, 8_000, 3, 2, 135_000),
    place('high-3', 'High class, 3 occupants', 3, 28, 11, 10_000, 7, 3, 225_000),
    place('high-4', 'High class, 4 occupants', 4, 28, 11, 12_000, 7, 4, 300_000),
    place('high-5', 'High class, 5 occupants', 5, 28, 11, 14_000, 7, 5, 375_000),
];

export interface Lifestyle {
    key: string;
    label: string;
    dtMonth: number;
    dtGig: number;
    cost: number;
    humanity: number;
}

export const LIFESTYLES: Lifestyle[] = [
    { key: 'squalid', label: 'Squalid', dtMonth: 1, dtGig: 1, cost: 100, humanity: -1 },
    { key: 'low', label: 'Low class', dtMonth: 3, dtGig: 2, cost: 300, humanity: 0 },
    { key: 'middle', label: 'Middle class', dtMonth: 6, dtGig: 3, cost: 600, humanity: 0 },
    { key: 'high', label: 'High class', dtMonth: 9, dtGig: 4, cost: 1_500, humanity: 1 },
    { key: 'upper', label: 'Upper crust', dtMonth: 12, dtGig: 5, cost: 2_500, humanity: 2 },
];

/** The living option for a shared or owned place, with its own numbers. */
export const CUSTOM_LIVING = 'custom';

/** The living option for accommodation claimed in a crew's HQ: its place's numbers, with no rent (the crew owns it). */
export const CREW_LIVING = 'crew';

/**
 * The living option for a room in a crew's HQ: the HQ's own place on the living table, with no
 * rent of their own (the room's share of the HQ rent is paid through the crew's rent account).
 * They move in by accepting the founders' offer of the room.
 */
export const ROOM_LIVING = 'room';

/**
 * The living option for a bedroom in another runner's place: the host's place's numbers, with
 * their share of its rent as their rent. They move in by accepting the host's offer of the room
 * (shared/sharing.ts).
 */
export const SHARED_LIVING = 'shared';

/** A bedroom someone lives in at another runner's place, as the living tables read it. */
export interface SharedChoice {
    /** The host's alias */
    host: string;
    /** The room's name, "Bedroom 2" */
    room: string;
    /** The host's place: what it gives everyone living there */
    place: { label: string; dtMonth: number; dtGig: number; humanity: number };
    /** Their part of its rent a month, before any discount of their own */
    part: number;
    /** The host owns the place: the part is what they charge for the room, and it goes to them */
    landlordId?: string | null;
}

/** Claimed crew accommodation (or an HQ room they live in), as the living tables read it. */
export interface CrewHomeChoice {
    /** The place on the table it is */
    living: string;
    crew: string;
    /** An HQ room: its name */
    room?: string;
    /** What the HQ gives, when it isn't a place on the table */
    gives?: PlaceGives | null;
}

/** What living somewhere gives */
export interface PlaceGives {
    label: string;
    dtMonth: number;
    dtGig: number;
    humanity: number;
}

/** Custom living can't do better than the best place on the table, or worse on humanity than the worst. */
export const CUSTOM_LIMITS = { dtMonth: 28, dtGig: 11, minHumanity: -1, maxHumanity: 7, rent: 1_000_000, parking: 50, bedrooms: 10 };

export interface CustomLiving {
    name: string;
    dtMonth: number;
    dtGig: number;
    rent: number;
    humanity: number;
    /** Vehicles they can keep there */
    parking: number;
    /** Bedrooms, for letting the others to other runners. Places saved before this was asked have 1 */
    bedrooms?: number;
}

export interface LivingChoice {
    living: string | null;
    lifestyle: string | null;
    customLiving: CustomLiving | null;
    /** When living is "crew": the crew accommodation they claimed. Gone (null) counts as nowhere. */
    crewHome?: CrewHomeChoice | null;
    /** Found resources: the lifestyle is one they came by, so it costs nothing */
    lifestyleFree?: boolean;
    /** When living is "shared": the bedroom they live in at another runner's place. Gone (null) counts as nowhere. */
    shared?: SharedChoice | null;
    /** A host letting rooms in their place: their own part of its rent, what the tenants' shares leave */
    rentPart?: number | null;
    /** Rent on places they have besides the one they live in */
    otherRent?: number;
}

/** What a living choice gives, or null if none is set. */
export function livingFor(living: string | null, custom: CustomLiving | null, crewHome?: CrewHomeChoice | null, shared?: SharedChoice | null): Pick<Living, 'label' | 'dtMonth' | 'dtGig' | 'rent' | 'humanity'> | null {
    if (living === SHARED_LIVING) return shared ? { ...shared.place, label: sharedLabel(shared), rent: shared.part } : null;
    if (living === CUSTOM_LIVING) return custom && { label: custom.name, dtMonth: custom.dtMonth, dtGig: custom.dtGig, rent: custom.rent, humanity: custom.humanity };
    if (living === CREW_LIVING || living === ROOM_LIVING) {
        const place = crewHome && (crewHome.gives ?? LIVING.find((l) => l.key === crewHome.living));
        const label = crewHome?.room && living === ROOM_LIVING ? `${crewHome.crew} HQ, ${crewHome.room}: ${place?.label}` : `${crewHome?.crew} HQ: ${place?.label}`;
        return place ? { label, dtMonth: place.dtMonth, dtGig: place.dtGig, rent: 0, humanity: place.humanity } : null;
    }
    return LIVING.find((l) => l.key === living) ?? null;
}

/** "Vex's place, Bedroom 2: Middle class, 3 occupants" */
export const sharedLabel = (s: Pick<SharedChoice, 'host' | 'room' | 'place'>) => `${s.host}'s place, ${s.room}: ${s.place.label}`;

/**
 * How many bedrooms a place has, for letting all but one to other runners: a place on the table
 * has one for each occupant it's for, a custom place as many as it says. Anywhere else (nowhere,
 * a vehicle, crew accommodation, someone else's room) has none to let: 0.
 */
export function bedroomsOf(living: string | null, custom: CustomLiving | null): number {
    if (living === CUSTOM_LIVING) return custom ? (custom.bedrooms ?? 1) : 0;
    const place = LIVING.find((l) => l.key === living);
    return place && place.rent > 0 && place.occupants ? place.occupants : 0;
}

/**
 * Where a new runner starts: a cube hotel, the first month free. Anywhere else, that place's rent
 * for the first month is due when they move in. Lifestyle starts with the next month either way.
 */
export const FREE_START = 'coffin';

/** Living rough: no place, and no rent. In a vehicle takes an enclosed one of theirs (shared/vehicles.ts, `sleepable`). */
export const ROUGH = ['homeless-wild', 'homeless-streets', 'homeless-vehicle'] as const;
export const VEHICLE_LIVING = 'homeless-vehicle';
/** A vehicle of theirs that's fitted to live in (shared/vehicles.ts, `livable`): a home, with no rent */
export const VEHICLE_HOME = 'vehicle';
export const inVehicle = (living: string | null) => living === VEHICLE_HOME || living === VEHICLE_LIVING;
export const isRough = (living: string | null) => (ROUGH as readonly string[]).includes(living ?? '');

/** Percent off rent and off lifestyle, set by admins (see DiscountsService). */
export interface Discount {
    rent: number;
    lifestyle: number;
}
export const NO_DISCOUNT: Discount = { rent: 0, lifestyle: 0 };

/** "20% off rent and lifestyle", "50% off rent", or null for no discount. */
export function discountText({ rent, lifestyle }: Discount): string | null {
    if (!rent && !lifestyle) return null;
    if (rent === lifestyle) return `${rent}% off rent and lifestyle`;
    return [rent && `${rent}% off rent`, lifestyle && `${lifestyle}% off lifestyle`].filter(Boolean).join(', ');
}

/** A cost with a percent off, in whole eb. The odd fraction stays on the cost, so a discount never comes to more than its percent. */
export const lessPercent = (cost: number, percent: number) => cost - Math.floor((cost * percent) / 100);

/**
 * What a character's living situation and lifestyle add up to, with any discount taken off.
 * Either one unset counts as nothing. `rent` and `lifestyle` are the two parts of `due`.
 */
export function totals({ living, lifestyle, customLiving, crewHome, lifestyleFree, shared, rentPart, otherRent = 0 }: LivingChoice, discount: Discount = NO_DISCOUNT) {
    const home = livingFor(living, customLiving, crewHome, shared);
    const style = LIFESTYLES.find((l) => l.key === lifestyle);
    // A host letting rooms pays their own part of the rent; the tenants pay theirs
    const own = home && rentPart != null && living !== SHARED_LIVING ? Math.min(rentPart, home.rent) : (home?.rent ?? 0);
    // Admins' discounts are off the city's prices: what a runner who owns the place charges is theirs in full
    const charged = living === SHARED_LIVING && shared?.landlordId ? own : 0;
    const rent = lessPercent(own - charged + otherRent, discount.rent) + charged;
    const lifestyleCost = lifestyleFree ? 0 : lessPercent(style?.cost ?? 0, discount.lifestyle);
    return {
        dtMonth: (home?.dtMonth ?? 0) + (style?.dtMonth ?? 0),
        dtGig: (home?.dtGig ?? 0) + (style?.dtGig ?? 0),
        due: rent + lifestyleCost,
        rent,
        lifestyle: lifestyleCost,
        humanity: (home?.humanity ?? 0) + (style?.humanity ?? 0),
    };
}
export type Totals = ReturnType<typeof totals>;

/** How much of `rent` is for the home they live in (the rest is their other places'), and the runner who owns it when it goes to them */
export function homeRent(choice: LivingChoice, discount: Discount = NO_DISCOUNT): { amount: number; landlordId: string | null } {
    const landlordId = (choice.living === SHARED_LIVING && choice.shared?.landlordId) || null;
    return { amount: totals({ ...choice, lifestyle: null, otherRent: 0 }, discount).rent, landlordId };
}

/** Whether a character has a living situation or lifestyle at all. */
export const hasLiving = (c: LivingChoice) => !!livingFor(c.living, c.customLiving, c.crewHome, c.shared) || !!c.otherRent || LIFESTYLES.some((l) => l.key === c.lifestyle);

/** What a character's lifestyle costs a month, before any crew Morale Boost. */
export const lifestyleCost = (lifestyle: string | null) => LIFESTYLES.find((l) => l.key === lifestyle)?.cost ?? 0;

/** The zone a month turns over in for someone who hasn't picked one. */
export const DEFAULT_TZ = NIGHT_CITY_TZ;

const key = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;

/**
 * Which DT month it is for a player, as "2026-11". It moves over at noon on the 1st on their
 * own clock. Keys sort in date order, so a later month is simply a greater string.
 */
export function periodAt(ms: number, tz: string): string {
    const w = wallTime(ms, tz);
    if (w.day === 1 && w.hour < 12) return w.month === 1 ? key(w.year - 1, 12) : key(w.year, w.month - 1);
    return key(w.year, w.month);
}

/** When a DT month starts on a player's clock: noon on the 1st. */
export function periodStart(period: string, tz: string): number {
    const [year, month] = period.split('-').map(Number);
    return fromWallTime({ year, month, day: 1, hour: 12, minute: 0 }, tz);
}

export function previousPeriod(period: string): string {
    const [year, month] = period.split('-').map(Number);
    return month === 1 ? key(year - 1, 12) : key(year, month - 1);
}

export function nextPeriod(period: string): string {
    const [year, month] = period.split('-').map(Number);
    return month === 12 ? key(year + 1, 1) : key(year, month + 1);
}

/** Whether an HQ owes rent for `period`: from the month after it was given rent (`rentFrom`). */
export const rentStarted = (rentFrom: string | null, period: string) => !rentFrom || period >= rentFrom;

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-11" as "November". */
export const periodName = (period: string) => MONTH_NAMES[Number(period.split('-')[1]) - 1];

/** "+3" or "-1" or "0". */
export const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
