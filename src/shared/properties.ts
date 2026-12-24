import { z } from 'zod';
import { CUSTOM_LIMITS, LIVING, type PlaceGives } from './downtime';
import { HOME_DISCOUNT, HQ_LISTINGS, type ImprovementKey } from './hq';
import type { RunnerCard } from './schemas';
import type { VehicleType } from './vehicles';
import { MAX_SPACES, type ParkingSpot, SPACE_KINDS, type SpaceKind } from './parking';

export type { ParkingSpot };

// Properties: the places runners live in and crews make their HQ. Admins keep the templates
// they're made from: the rooms, the parking, what it costs and what living there gives.

/** What a room can be for, in the order the picker lists them. The key is what's saved, so it never changes. An HQ Improvement's room has the Improvement's own key. */
export const ROOM_PURPOSES = {
    bedroom: 'Bedroom',
    living: 'Living space',
    kitchen: 'Kitchen',
    dining: 'Dining',
    bathroom: 'Bathroom',
    laundry: 'Laundry',
    storage: 'Storage',
    office: 'Office',
    entertainment: 'Entertainment',
    outdoor: 'Outdoors',
    open: 'Open floor',
    access: 'Way in',
    garage: 'Garage',
    lockup: 'Lockup',
    lounge: 'Lounge',
    medbay: 'Medbay',
    'server-room': 'Server room',
    studio: 'Studio',
    'training-area': 'Training area',
    workshop: 'Workshop',
    workstation: 'Workstation',
} as const;
export type RoomPurpose = keyof typeof ROOM_PURPOSES;
const PURPOSES = Object.keys(ROOM_PURPOSES) as [RoomPurpose, ...RoomPurpose[]];

/** Whose a parking space is: the place's own, the building's (shared with its neighbours), or just the street */
export const PARKING_ACCESS = { private: 'Private', shared: 'Shared building', street: 'Street' } as const;
export type ParkingAccess = keyof typeof PARKING_ACCESS;
const ACCESS = Object.keys(PARKING_ACCESS) as [ParkingAccess, ...ParkingAccess[]];

export const PROPERTY_TAKERS = { both: 'Runners and crews', runners: 'Runners', crews: 'Crews' } as const;
export type PropertyTakers = keyof typeof PROPERTY_TAKERS;
const TAKERS = Object.keys(PROPERTY_TAKERS) as [PropertyTakers, ...PropertyTakers[]];

export const MAX_TEMPLATE_ROOMS = 40;
export const MAX_ROOM_COUNT = 50;
export const MAX_ROOM_PURPOSES = 6;
export const MAX_PROPERTY_PRICE = 100_000_000;

/** So many of one kind of room. A room can be for several things at once (a medbay that's also the workshop). */
export interface TemplateRoom {
    name: string;
    count: number;
    purposes: RoomPurpose[];
    /** How many people have their bedroom in each: 0 unless it's a bedroom */
    beds: number;
    note: string;
}

/** So many parking spaces of one kind */
export interface TemplateParking {
    kind: SpaceKind;
    access: ParkingAccess;
    count: number;
    note: string;
}

const eb = z.number().int().min(0).max(MAX_PROPERTY_PRICE);

const roomInput = z
    .object({
        name: z.string().trim().min(1, 'Name each room.').max(60),
        count: z.number().int().min(1, 'At least one of each room.').max(MAX_ROOM_COUNT),
        purposes: z.array(z.enum(PURPOSES)).min(1, 'Say what each room is for.').max(MAX_ROOM_PURPOSES),
        beds: z.number().int().min(0).max(10),
        note: z.string().trim().max(200).default(''),
    })
    .refine((r) => new Set(r.purposes).size === r.purposes.length, 'A room has each purpose once.')
    .refine((r) => r.purposes.includes('bedroom') === r.beds > 0, 'A bedroom sleeps at least one, and nothing else sleeps anyone.');

const parkingInput = z.object({
    kind: z.enum(Object.keys(SPACE_KINDS) as [SpaceKind, ...SpaceKind[]]),
    access: z.enum(ACCESS),
    count: z.number().int().min(1, 'At least one space.').max(MAX_SPACES),
    note: z.string().trim().max(200).default(''),
});

export const propertyTemplateInput = z
    .object({
        name: z.string().trim().min(1, 'Name it.').max(80),
        description: z.string().trim().max(1500).default(''),
        /** Where it's from: "CP:R p.379" */
        source: z.string().trim().max(120).default(''),
        takers: z.enum(TAKERS),
        /** Any number of rooms can be built in it */
        open: z.boolean(),
        /** Whether anyone can take it now. Off: those who have it keep it */
        listed: z.boolean(),
        /** Eb a month. None: it can't be rented */
        rent: eb.nullable(),
        /** To buy outright. None: it can't be bought */
        price: eb.nullable(),
        dtMonth: z.number().int().min(0).max(CUSTOM_LIMITS.dtMonth),
        dtGig: z.number().int().min(0).max(CUSTOM_LIMITS.dtGig),
        humanity: z.number().int().min(CUSTOM_LIMITS.minHumanity).max(CUSTOM_LIMITS.maxHumanity),
        rooms: z.array(roomInput).max(MAX_TEMPLATE_ROOMS),
        parking: z.array(parkingInput).max(20),
    })
    .refine((t) => t.rent !== null || t.price !== null, { message: 'Give it a rent, a price or both.', path: ['rent'] })
    .refine((t) => t.parking.reduce((n, p) => n + p.count, 0) <= MAX_SPACES, { message: `${MAX_SPACES} parking spaces at most.`, path: ['parking'] })
    .refine((t) => t.takers === 'crews' || bedroomsIn(t.rooms) > 0, { message: 'Only crews can take a place with no bedrooms.', path: ['takers'] });
export type PropertyTemplateInput = z.infer<typeof propertyTemplateInput>;

export interface PropertyTemplateView extends PropertyTemplateInput {
    id: string;
    /** One the board came with: it can be changed, unlisted and put back as it was, but not deleted */
    builtIn: boolean;
    /** Whether a built-in one is still as it came */
    changed: boolean;
}

/** One that can be taken, and the living table's (or a listing's) key it's kept by */
export interface PlaceToTake extends PropertyTemplateView {
    key: string | null;
}

export const propertyOrderInput = z.object({ ids: z.array(z.uuid()).max(500) });

/** How many people can have a bedroom there */
export const bedroomsIn = (rooms: readonly Pick<TemplateRoom, 'count' | 'beds'>[]) => rooms.reduce((n, r) => n + r.count * r.beds, 0);

/** Its parking spaces, the street's left out: those are nobody's */
export const spacesIn = (parking: readonly Pick<TemplateParking, 'access' | 'count'>[]) => parking.reduce((n, p) => n + (p.access === 'street' ? 0 : p.count), 0);

/** The rooms an HQ Improvement could go in */
export const roomsFor = (rooms: readonly TemplateRoom[], purpose: RoomPurpose) => rooms.filter((r) => r.purposes.includes(purpose));

const room = (name: string, purposes: RoomPurpose | RoomPurpose[], extra: Partial<Pick<TemplateRoom, 'count' | 'beds' | 'note'>> = {}): TemplateRoom => {
    const list = Array.isArray(purposes) ? purposes : [purposes];
    return { name, count: 1, purposes: list, beds: list.includes('bedroom') ? 1 : 0, note: '', ...extra };
};
const spaces = (count: number, access: ParkingAccess, kind: SpaceKind = 'any', note = ''): TemplateParking => ({ kind, access, count, note });

const LOW = [room('Living space', 'living'), room('Basic bathroom', 'bathroom'), room('Storage', 'storage'), room('Kitchenette', 'kitchen')];
const MIDDLE = [room('Living room', 'living'), room('Bathroom', 'bathroom', { count: 2 }), room('Storage', 'storage'), room('Laundry room', 'laundry'), room('Kitchen', 'kitchen'), room('Dining room', 'dining'), room('Balcony', 'outdoor')];
const HIGH = [room('Living room', 'living'), room('Second living room', 'living'), room('Bathroom', 'bathroom', { count: 2 }), room('Storage room', 'storage'), room('Laundry room', 'laundry'), room('Kitchen', 'kitchen'), room('Dining room', 'dining'), room('Balcony', 'outdoor')];
/** Bedrooms, one of them the master suite */
const suite = (beds: number) => [room('Master suite', 'bedroom'), room('Bedroom', 'bedroom', { count: beds - 1 })];

type Extras = Pick<PropertyTemplateInput, 'description' | 'source' | 'rooms' | 'parking'> & Partial<Pick<PropertyTemplateInput, 'takers' | 'open' | 'name'>>;

const home = (key: string, extras: Extras): [string, PropertyTemplateInput] => {
    const l = LIVING.find((p) => p.key === key)!;
    return [key, { name: l.label, takers: 'both', open: false, listed: true, rent: l.rent, price: l.price, dtMonth: l.dtMonth, dtGig: l.dtGig, humanity: l.humanity, ...extras }];
};
/** A listed property: living there gives what the living table's place it's taken as does */
const listed = (key: string, extras: Extras): [string, PropertyTemplateInput] => {
    const h = HQ_LISTINGS.find((p) => p.key === key)!;
    const l = LIVING.find((p) => p.key === h.like)!;
    return [key, { name: h.label, takers: 'crews', open: false, listed: true, rent: h.rent, price: h.price, dtMonth: l.dtMonth, dtGig: l.dtGig, humanity: l.humanity, ...extras }];
};

const LOW_TEXT = 'A basic apartment in a building nobody looks after: somewhere to sit, a kitchenette, a basic bathroom and room for your things, behind a door that locks. No parking comes with it, so a car stays on the street.';
const MIDDLE_TEXT = 'A comfortable apartment in a building that looks after itself: two bathrooms, a full kitchen, a dining room, your own laundry and a small balcony. Cars go in the building garage. Close to what a Corp gives its Execs, without the Corp listening in.';
const HIGH_TEXT = "A luxury apartment over two floors: a master suite, two living rooms, a dining room and a balcony with a view worth paying for. The building's garage has a pad on the roof for an AV.";

/**
 * The places the board comes with, by key: the living table's, then the HQ listings. The words are
 * the board's own, going by Core's housing (CP:R p.378-380), and the rooms are what the table settled on.
 */
export const DEFAULT_TEMPLATES: ReadonlyMap<string, PropertyTemplateInput> = new Map([
    home('coffin', {
        description: 'A windowless cell with a strong lock and a bed, desk and screen that fold out of the wall. There’s room for you and about a backpack. The shower and toilet are down the hall, shared with the whole floor, and two people in a cube never sleep well.',
        source: 'CP:R p.378',
        rooms: [room('Cube', 'bedroom')],
        parking: [],
    }),
    home('low-1', { description: LOW_TEXT, source: 'Living table, after CP:R p.379', rooms: [room('Bedroom', 'bedroom'), ...LOW], parking: [] }),
    home('low-2', { description: LOW_TEXT, source: 'Living table, after CP:R p.379', rooms: [room('Bedroom', 'bedroom', { count: 2 }), ...LOW], parking: [] }),
    home('low-3', { description: LOW_TEXT, source: 'Living table, after CP:R p.379', rooms: [room('Bedroom', 'bedroom', { count: 3 }), ...LOW], parking: [] }),
    home('middle-2', { description: MIDDLE_TEXT, source: 'Living table, after CP:R p.379', rooms: [room('Bedroom', 'bedroom', { count: 2 }), ...MIDDLE], parking: [spaces(1, 'shared')] }),
    home('middle-3', { description: MIDDLE_TEXT, source: 'Living table, after CP:R p.379', rooms: [room('Bedroom', 'bedroom', { count: 3 }), ...MIDDLE], parking: [spaces(1, 'shared')] }),
    home('middle-4', { description: MIDDLE_TEXT, source: 'Living table, after CP:R p.379', rooms: [room('Bedroom', 'bedroom', { count: 4 }), ...MIDDLE], parking: [spaces(2, 'shared')] }),
    home('high-3', { description: HIGH_TEXT, source: 'Living table, after CP:R p.379', rooms: [...suite(3), ...HIGH], parking: [spaces(2, 'shared'), spaces(1, 'shared', 'air', 'Roof pad')] }),
    home('high-4', { description: HIGH_TEXT, source: 'Living table, after CP:R p.379', rooms: [...suite(4), ...HIGH], parking: [spaces(3, 'shared'), spaces(1, 'shared', 'air', 'Roof pad')] }),
    home('high-5', { description: HIGH_TEXT, source: 'Living table, after CP:R p.379', rooms: [...suite(5), ...HIGH], parking: [spaces(4, 'shared'), spaces(1, 'shared', 'air', 'Roof pad')] }),
    listed('studio-apartment', {
        description: 'One room to live and sleep in, with a kitchenette and a bathroom with its own shower. It’s in the heart of the city and there isn’t much of it, but it’s yours.',
        source: 'Homes for Runners, CP:R p.379',
        takers: 'both',
        rooms: [room('Living/bedroom', ['bedroom', 'living'], { beds: 2 }), room('Bathroom with shower', 'bathroom'), room('Kitchenette', 'kitchen'), room('Storage', 'storage')],
        parking: [],
    }),
    listed('two-bedroom-apartment', {
        description: 'Two real bedrooms, a living room, a full kitchen and laundry you don’t have to share. A third can sleep in the box room, if nobody minds. A solid start for a crew that’s growing.',
        source: 'Homes for Runners, CP:R p.379',
        takers: 'both',
        rooms: [room('Bedroom', 'bedroom', { count: 2 }), room('Box room', 'bedroom', { note: 'Or the living area' }), room('Living room', 'living'), room('Bathroom', 'bathroom'), room('Laundry', 'laundry'), room('Full kitchen', 'kitchen'), room('Storage', 'storage')],
        parking: [],
    }),
    listed('industrial-unit', {
        description: 'Concrete floor, high roof and a loading bay big enough to drive into. There’s an office, a bathroom and storage. Nobody’s meant to live here, so bedrooms are yours to install, and no neighbours means no complaints.',
        source: 'Homes for Runners',
        open: true,
        rooms: [room('Open floor space', 'open'), room('Office', 'office'), room('Bathroom', 'bathroom'), room('Storage', 'storage'), room('Loading bay', 'access')],
        parking: [],
    }),
    listed('abandoned-motel', {
        description: 'Reception, a manager’s office, a laundry and rows of guest rooms nobody’s slept in for years. Install as many bedrooms in them as you like. The lot outside holds twenty.',
        source: 'Homes for Runners',
        open: true,
        rooms: [room('Reception area', 'living'), room('Manager’s office', 'office'), room('Laundry', 'laundry'), room('Bathroom', 'bathroom'), room('Guest rooms', 'open', { note: 'To be refurbished' })],
        parking: [spaces(20, 'private', 'any', 'Open lot')],
    }),
    listed('upscale-conapt', {
        description: 'Two floors, a master suite, a lounge and a second living room, a dining room and a balcony. The security is better and so are the neighbours. Its spaces are in the building’s garage.',
        source: 'Homes for Runners, CP:R p.379',
        takers: 'both',
        rooms: [...suite(4), room('Lounge', ['living', 'lounge']), room('Second living room', 'living'), room('Bathroom', 'bathroom', { count: 2 }), room('Full kitchen', 'kitchen'), room('Dining room', 'dining'), room('Balcony', 'outdoor'), room('Storage room', 'storage'), room('Laundry room', 'laundry')],
        parking: [spaces(2, 'shared')],
    }),
    listed('abandoned-factory', {
        description: 'A whole factory floor with offices, storage and a loading bay, and ways in from the roof and below. It’s enormous, and yours to fit out: install as many bedrooms as you like.',
        source: 'Homes for Runners',
        open: true,
        rooms: [room('Factory floor', 'open'), room('Offices', 'office'), room('Storage', 'storage'), room('Bathroom', 'bathroom'), room('Loading bay', 'access'), room('Rooftop', 'outdoor')],
        parking: [],
    }),
    listed('luxury-penthouse', {
        description: 'The top two floors of a tower, reached by your own elevator. There’s a master suite and four more bedrooms, all unfurnished, a large lounge, a palatial dining room, a room fitted out as both medbay and workshop, and a private roof with an infinity pool and a helipad. The garage is yours alone, with room to work on what’s in it.',
        source: 'Homes for Runners, CP:R p.380',
        takers: 'both',
        rooms: [
            ...suite(5),
            room('Large lounge', ['living', 'lounge']),
            room('Second living room', 'living'),
            room('Bathroom', 'bathroom', { count: 2 }),
            room('Storage room', 'storage'),
            room('Full kitchen', 'kitchen'),
            room('Palatial dining room', 'dining'),
            room('Entertainment room', 'entertainment'),
            room('Medbay/workshop', ['medbay', 'workshop']),
            room('Private garage', 'garage', { note: 'Room for a vehicle workshop' }),
            room('Private roof', 'outdoor', { note: 'Infinity pool and BBQ' }),
            room('Laundry room', 'laundry'),
        ],
        parking: [spaces(5, 'private', 'any', 'Garage, good-sized spaces'), spaces(1, 'private', 'air', 'Helipad')],
    }),
]);

// Places taken: a property is its template copied when someone took it, so changing the template never changes it.

/** The most properties a runner or crew can have at once */
export const MAX_PROPERTIES = 6;
/** The most rooms one can have: an open building can be built up to it */
export const MAX_PROPERTY_ROOMS = 100;

// Bedrooms in a crew's open building are installed, each at a class of living. All places of a class count as its cheapest.

const roomClass = (key: string, label: string) => {
    const places = LIVING.filter((l) => l.key === key || l.key.startsWith(`${key}-`));
    const { price, dtMonth, dtGig, humanity } = places.reduce((a, b) => (b.price < a.price ? b : a));
    return { label, price, dtMonth, dtGig, humanity };
};
/** The classes a bedroom can be, worst first. The key is what's saved, so it never changes. */
export const ROOM_CLASSES = { cube: roomClass('coffin', 'Cube hotel'), low: roomClass('low', 'Low class'), middle: roomClass('middle', 'Middle class'), high: roomClass('high', 'High class') } as const;
export type RoomClass = keyof typeof ROOM_CLASSES;
export const CLASS_KEYS = Object.keys(ROOM_CLASSES) as [RoomClass, ...RoomClass[]];

/** What installing a bedroom of each class costs, as admins set it */
export type InstallCosts = Record<RoomClass, number>;
/** To start with: what the class's cheapest place costs to buy, less 5,000eb */
export const INSTALL_COSTS = Object.fromEntries(CLASS_KEYS.map((k) => [k, Math.max(0, ROOM_CLASSES[k].price - HOME_DISCOUNT)])) as InstallCosts;

/** Installing a bedroom, or taking one up from the class it is: the difference. Down costs nothing. */
export const classCost = (costs: InstallCosts, from: RoomClass | null | undefined, to: RoomClass) => Math.max(0, costs[to] - (from ? costs[from] : 0));
export const betterClass = (from: RoomClass | null | undefined, to: RoomClass) => !from || CLASS_KEYS.indexOf(to) > CLASS_KEYS.indexOf(from);

/** What installed bedrooms add to what a place is worth: each what its class costs to install now, whoever lives (or lived) in it */
export const installedValue = (costs: InstallCosts, rooms: readonly Pick<PropertyRoom, 'class' | 'beds'>[]) => rooms.reduce((n, r) => n + (r.class ? costs[r.class] * r.beds : 0), 0);
/** A place's full price, its installed bedrooms counted. Null: none set */
export const fullPrice = (p: { price: number | null; installed: number }) => (p.price === null && !p.installed ? null : (p.price ?? 0) + p.installed);

/** What living in a bedroom of that class gives */
export function classGives(key: RoomClass): PlaceGives {
    const { label, dtMonth, dtGig, humanity } = ROOM_CLASSES[key];
    return { label, dtMonth, dtGig, humanity };
}

/** One room of a property */
export interface PropertyRoom {
    id: string;
    name: string;
    purposes: RoomPurpose[];
    beds: number;
    note: string;
    /** Runners it's set aside for. Nobody: everyone's (a bedroom's are its tenants, kept with the rent) */
    for: string[];
    /** A bedroom installed in a crew's open building: the class it is. None: it gives what the building does */
    class?: RoomClass;
}

/** A template's rooms, one by one: "Bedroom" four times over is Bedroom 1 to 4 */
export function roomsFrom(rooms: readonly TemplateRoom[], newId: () => string): PropertyRoom[] {
    return rooms.flatMap(({ name, count, purposes, beds, note }) => Array.from({ length: count }, (_, i) => ({ id: newId(), name: count > 1 ? `${name} ${i + 1}` : name, purposes: [...purposes], beds, note, for: [] })));
}

/** How many bedrooms it has, as sharing and rent count them: one to a person */
export const bedroomCount = (rooms: readonly Pick<PropertyRoom, 'beds'>[]) => rooms.reduce((n, r) => n + r.beds, 0);

/** Which room each Improvement can go in: one that's for it (or near enough), or any open floor. Morale Boost and Rent Reduction are about the whole place. */
const IMPROVEMENT_ROOMS: Record<ImprovementKey, RoomPurpose[] | null> = {
    'evidence-wall': ['office', 'workstation', 'living', 'storage', 'open'],
    garage: ['garage', 'open'],
    lockup: ['lockup', 'storage', 'open'],
    lounge: ['lounge', 'living', 'open'],
    medbay: ['medbay', 'open'],
    'morale-boost': null,
    'rent-reduction': null,
    'server-room': ['server-room', 'open'],
    studio: ['studio', 'open'],
    'training-area': ['training-area', 'open'],
    workshop: ['workshop', 'open'],
    workstation: ['workstation', 'office', 'open'],
};
export const needsRoom = (key: string) => !!IMPROVEMENT_ROOMS[key as ImprovementKey];
export const suitsImprovement = (room: Pick<PropertyRoom, 'purposes'>, key: string) => room.purposes.some((p) => IMPROVEMENT_ROOMS[key as ImprovementKey]?.includes(p));

/** The best room for an Improvement: the one most plainly for it, and the emptiest of those */
export function roomForImprovement<T extends Pick<PropertyRoom, 'id' | 'purposes'>>(rooms: readonly T[], key: string, taken: readonly (string | null)[] = []): T | null {
    const want = IMPROVEMENT_ROOMS[key as ImprovementKey] ?? [];
    const rank = (r: T) => Math.min(...r.purposes.map((p) => (want.includes(p) ? want.indexOf(p) : Infinity)));
    const used = (r: T) => taken.filter((id) => id === r.id).length;
    return [...rooms].filter((r) => rank(r) < Infinity).sort((a, b) => rank(a) - rank(b) || used(a) - used(b))[0] ?? null;
}

/** What its keepers can make a room that isn't a bedroom for: this many things at once (more only if it came that way) */
export const KEEPER_PURPOSES = 2;

const propertyRoom = z
    .object({
        /** None: a new room */
        id: z.uuid().optional(),
        name: z.string().trim().min(1, 'Name each room.').max(60),
        purposes: z.array(z.enum(PURPOSES)).min(1, 'Say what each room is for.').max(MAX_ROOM_PURPOSES),
        beds: z.number().int().min(0).max(10),
        note: z.string().trim().max(200).default(''),
        for: z.array(z.uuid()).max(30).default([]),
    })
    .refine((r) => new Set(r.purposes).size === r.purposes.length, 'A room has each purpose once.')
    .refine((r) => r.purposes.includes('bedroom') === r.beds > 0, 'A bedroom sleeps at least one, and nothing else sleeps anyone.');
export const propertyRoomsInput = z.object({ name: z.string().trim().min(1, 'Name it.').max(80), rooms: z.array(propertyRoom).max(MAX_PROPERTY_ROOMS), /** The rooms it had when the form was opened */ had: z.array(z.string()).max(MAX_PROPERTY_ROOMS).optional() });
export type PropertyRoomsInput = z.input<typeof propertyRoomsInput>;

export const installCostsInput = z
    .object(Object.fromEntries(CLASS_KEYS.map((k) => [k, eb])) as Record<RoomClass, typeof eb>)
    .refine((c) => CLASS_KEYS.every((k, i) => !i || c[k] >= c[CLASS_KEYS[i - 1]]), 'A better class costs at least what the one below it does.');

/** Installing a bedroom, or changing one's class. `cost` is what they were shown, so a price changed meanwhile isn't paid unseen */
const classInput = z.object({ class: z.enum(CLASS_KEYS), cost: eb, accountId: z.uuid().nullable().default(null) });
export const installBedroomInput = classInput.extend({ name: z.string().trim().min(1, 'Name the bedroom.').max(60) });
export type InstallBedroomInput = z.input<typeof installBedroomInput>;
export const bedroomClassInput = classInput;
export type BedroomClassInput = z.input<typeof bedroomClassInput>;

export const parkingSpotsInput = z.object({
    spots: z.array(z.object({ runnerId: z.uuid(), kind: z.enum(Object.keys(SPACE_KINDS) as [SpaceKind, ...SpaceKind[]]), count: z.number().int().min(1, 'At least one space.').max(MAX_SPACES) })).max(60),
});
export type ParkingSpotsInput = z.infer<typeof parkingSpotsInput>;

/** An admin changing a place someone has: any of its numbers */
export const propertyAdminInput = z.object({
    rent: eb.nullable(),
    price: eb.nullable(),
    owned: z.boolean(),
    dtMonth: z.number().int().min(0).max(CUSTOM_LIMITS.dtMonth),
    dtGig: z.number().int().min(0).max(CUSTOM_LIMITS.dtGig),
    humanity: z.number().int().min(CUSTOM_LIMITS.minHumanity).max(CUSTOM_LIMITS.maxHumanity),
    parking: z
        .array(parkingInput)
        .max(20)
        .refine((rows) => rows.reduce((n, p) => n + p.count, 0) <= MAX_SPACES, `${MAX_SPACES} parking spaces at most.`),
});
export type PropertyAdminInput = z.infer<typeof propertyAdminInput>;

/** Taking a place */
export const takePropertyInput = z.object({
    templateId: z.uuid(),
    how: z.enum(['rent', 'buy']),
    /** Buying: the bank (or crew) account it's paid from. None: paid already, for admins, or a runner who doesn't bank */
    accountId: z.uuid().nullable().default(null),
    /** Move in: it's their home, or the HQ, from now */
    home: z.boolean(),
    /** Moving out of a rented place: keep renting it too */
    keepOld: z.boolean().default(false),
    /** Moving with tenants or HQ residents: who comes along. The rest move out */
    bring: z.array(z.uuid()).max(100).default([]),
});
export type TakePropertyInput = z.input<typeof takePropertyInput>;
export const movePropertyInput = z.object({ keepOld: z.boolean().default(false), bring: z.array(z.uuid()).max(100).default([]) });
export type MovePropertyInput = z.input<typeof movePropertyInput>;
export const buyPropertyInput = z.object({ accountId: z.uuid().nullable().default(null) });
export const sellPropertyInput = z.object({ accountId: z.uuid().nullable().default(null), note: z.string().trim().max(300).default('') });
export type SellPropertyInput = z.input<typeof sellPropertyInput>;
export const handoverInput = z.object({ runnerId: z.uuid().nullable() });
/** An admin finishing a sale: what it sold for. None: turned down, and they keep it */
export const saleInput = z.object({ amount: eb.nullable() });
export const improvementRoomInput = z.object({ roomId: z.uuid().nullable() });
export const furnishingRoomInput = z.object({ propertyId: z.uuid().nullable(), roomId: z.uuid().nullable() });

export interface PropertyRoomView extends Omit<PropertyRoom, 'for'> {
    for: RunnerCard[];
    /** A bedroom: who sleeps there */
    sleeps: RunnerCard[];
    /** HQ Improvements in it */
    improvements: string[];
    furnishings: { id: string; name: string; by: RunnerCard; mine: boolean }[];
}

export interface PropertyView {
    id: string;
    name: string;
    description: string;
    source: string;
    open: boolean;
    /** A crew's open building: its bedrooms are installed, each at a class that says what living in it gives */
    installs: boolean;
    /** What its installed bedrooms are worth, on top of its price */
    installed: number;
    rent: number | null;
    price: number | null;
    dtMonth: number;
    dtGig: number;
    humanity: number;
    owned: boolean;
    home: boolean;
    rooms: PropertyRoomView[];
    parking: TemplateParking[];
    spots: { runner: RunnerCard; kind: SpaceKind; count: number }[];
    /** Up for sale since */
    selling: number | null;
    /** A tenant asked to take it over */
    handoverTo: RunnerCard | null;
}

/** The places a runner or crew has, and what the one looking can do with them */
export interface PropertiesView {
    properties: PropertyView[];
    /** Can take, move, change and sell them: the runner's player, the crew's founders, admins */
    canManage: boolean;
    /** They've moved this month already: not again until the next (admins can) */
    movedThisMonth: boolean;
    /** Everyone who'd have to come along or move out if the home or HQ moved */
    residents: RunnerCard[];
    /** Who rooms and parking can be set aside for */
    people: RunnerCard[];
    /** What's parked there, to see what a new place has no space for */
    vehicles: { id: string; name: string; type: VehicleType; category: string }[];
    /** A runner who has never lived anywhere: the first place's rent is due when they move in (none for a cube hotel) */
    starting: boolean;
    /** Vehicles of theirs they could sleep in, those fitted to live in (`livable`), and the one they do (`current`) */
    vehicleHomes: { id: string; name: string; livable: boolean; current: boolean }[];
    /** Another runner's place this one lives in, or their crew's HQ */
    livingIn: { property: PropertyView; whose: string; path: string } | null;
    /** Asked to take over as main renter of the place they live in */
    handover: { id: string; name: string; from: RunnerCard } | null;
    /** What can be taken now */
    places: PlaceToTake[];
    installCosts: InstallCosts;
}

/** An order to sell, as admins see it */
export interface PropertySaleView {
    id: string;
    name: string;
    whose: string;
    path: string;
    /** What it costs to buy */
    price: number | null;
    /** What its installed bedrooms are worth, on top */
    installed: number;
    note: string;
    account: string | null;
    home: boolean;
    residents: number;
    at: number;
}
