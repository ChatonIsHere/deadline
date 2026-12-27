import { z } from 'zod';
import { type AccessRule, accessInput, type Rights } from './access';
import { type FileOwner, ownerInput } from './files';
import { IMPROVEMENTS, type ImprovementKey } from './hq';
import type { RoomPurpose } from './properties';
import { type CrewItem, MAX_ITEM_QUANTITY } from './schemas';

// Inventories: what crews keep at their HQ and runners where they live. Things go in containers,
// containers go in rooms, and who can see, store and take is set on each container.

/** The room everyone has. A container whose room is gone shows here. */
export const MAIN_ROOM = 'main';
/** The key of a room in a property a runner can use */
export const placeKey = (roomId: string) => `place:${roomId}`;

/** HQ Improvements that are a room. The others are something done to the place, or to the rent. */
export const ROOM_IMPROVEMENTS = ['garage', 'lockup', 'lounge', 'medbay', 'server-room', 'studio', 'training-area', 'workshop', 'workstation'] as const satisfies readonly ImprovementKey[];
export type RoomImprovement = (typeof ROOM_IMPROVEMENTS)[number];
export const isRoomImprovement = (key: string): key is RoomImprovement => (ROOM_IMPROVEMENTS as readonly string[]).includes(key);
export const improvementRoom = (key: RoomImprovement) => IMPROVEMENTS.find((i) => i.key === key)!.name;

/**
 * The usual kinds of container, suggested in the order listed. The key is what's saved, so it never
 * changes; any other kind is saved as typed. "other" is for old ones, from before kinds were typed.
 */
export const CONTAINER_KINDS = {
    shelves: 'Shelves',
    cabinet: 'Cabinet',
    drawers: 'Drawers',
    locker: 'Locker',
    safe: 'Safe',
    crate: 'Crate',
    'ammo-box': 'Ammo box',
    'gun-rack': 'Gun rack',
    'armor-stand': 'Armor stand',
    workbench: 'Workbench',
    'tool-chest': 'Tool chest',
    'medical-fridge': 'Medical fridge',
    'medicine-cabinet': 'Medicine cabinet',
    fridge: 'Fridge',
    'server-rack': 'Server rack',
    desk: 'Desk',
    wardrobe: 'Wardrobe',
    bag: 'Bag',
    trunk: 'Trunk',
    glovebox: 'Glovebox',
    other: 'Something else',
} as const;
export type ContainerKind = keyof typeof CONTAINER_KINDS;
const isKnown = (kind: string): kind is ContainerKind => Object.hasOwn(CONTAINER_KINDS, kind);
/** A kind as it's shown */
export const kindName = (kind: string): string => (isKnown(kind) ? CONTAINER_KINDS[kind] : kind);
/** A kind as it's saved: one of the usual ones' keys, by its name or key in any case, or what was typed */
export function kindKey(typed: string): string {
    const text = typed.trim().replace(/\s+/g, ' ');
    const lower = text.toLowerCase();
    return (Object.keys(CONTAINER_KINDS) as ContainerKind[]).find((k) => k === lower || CONTAINER_KINDS[k].toLowerCase() === lower) ?? text;
}

/** What a new container in a room is likely to be */
export const usualKind = (room: Pick<InventoryRoom, 'key' | 'purposes'>): ContainerKind => {
    if (room.key.startsWith('vehicle:')) return 'trunk';
    const usual: Partial<Record<string, ContainerKind>> = { bedroom: 'wardrobe', kitchen: 'fridge', bathroom: 'medicine-cabinet', office: 'desk', garage: 'tool-chest', lockup: 'locker', lounge: 'fridge', medbay: 'medical-fridge', 'server-room': 'server-rack', 'training-area': 'gun-rack', workshop: 'workbench', workstation: 'workbench' };
    return [room.key, ...(room.purposes ?? [])].map((k) => usual[k]).find(Boolean) ?? 'shelves';
};

/** What everyone in the crew can do with a new container unless whoever makes it says otherwise. */
export const DEFAULT_ACCESS: AccessRule[] = [{ to: 'everyone', can: ['see', 'store', 'take'] }];

/** A place containers go: "main", an HQ Improvement's key, "place:<id>" for a room of a property, "room:<id>" for one they named, or "vehicle:<id>". */
export interface InventoryRoom {
    key: string;
    name: string;
    kind: 'main' | 'improvement' | 'place' | 'room' | 'vehicle';
    /** A runner's: the property it's in. A room of one, or their main one where they live */
    place?: { id: string; name: string };
    /** What a property's room is for */
    purposes?: RoomPurpose[];
}

/** A room by its name, and the place it's in when it's in one */
export const roomLabel = (r: Pick<InventoryRoom, 'name' | 'place'>) => (r.place ? `${r.name}, ${r.place.name}` : r.name);

export interface InventoryContainer {
    id: string;
    /** The key of the room it's in */
    room: string;
    /** A key of CONTAINER_KINDS, or one they typed */
    kind: string;
    name: string;
    note: string;
    /** Part of its vehicle: it can't be removed, or moved to another room */
    fixed: boolean;
    /** What the one looking can do with it. They can see it, or store in it, or it isn't listed */
    can: Rights;
    /** A crew's: who can do what, for those who can change it. Null for everyone else */
    access: AccessRule[] | null;
    /** Null when they can store in it without seeing what's there */
    items: CrewItem[] | null;
}

export interface InventoryView {
    rooms: InventoryRoom[];
    containers: InventoryContainer[];
    /** Whether they can put new containers in */
    canBuild: boolean;
    /** Whether they can add rooms: not in a runner's when they live in an HQ, where they have a bedroom */
    canAddRooms: boolean;
}

/** Somewhere something can be moved to: their own, a crew of theirs, or a runner of theirs in this crew. */
export interface InventoryPlace {
    owner: FileOwner;
    name: string;
    containers: { id: string; name: string; room: string }[];
    /** Rooms and vehicles with nowhere to put it, for those who can add a container: moving something there adds one */
    rooms: { key: string; name: string; /** What it'd be */ kind: ContainerKind }[];
}

/**
 * What the history tells. Things: stored and taken, changed (renamed or described anew), and moved
 * out of one container into another, which each have a line. And containers: added, removed with
 * what was in them, and gone along with a vehicle.
 */
export const LOG_ACTIONS = ['stored', 'took', 'changed', 'out', 'in', 'added', 'removed', 'left'] as const;
export type LogAction = (typeof LOG_ACTIONS)[number];

/** How many lines of it come at a time */
export const LOG_PAGE = 30;

export interface InventoryLogEntry {
    id: string;
    action: LogAction;
    container: string;
    /** For a container that went, how many things it had is the quantity, and there's no item */
    item: string;
    quantity: number;
    /** What it was before a change */
    was: string;
    /** Where it went or came from. Empty when that's somewhere they aren't told about */
    other: string;
    by: string;
    at: number;
}

export interface InventoryLogView {
    entries: InventoryLogEntry[];
    /** Whether there's more, after the last of these */
    more: boolean;
}

const name = (max: number) => z.string().trim().min(1, 'Give it a name.').max(max);

export const roomInput = z.object({ name: name(60) });

/** A room's key, as a container is put in one */
const roomKey = z.string().max(60);
export const containerInput = z.object({
    room: roomKey,
    kind: z.string().trim().min(1, 'Say what kind it is.').max(40).transform(kindKey),
    name: name(60),
    note: z.string().trim().max(300).default(''),
    /** A crew's. Left out: DEFAULT_ACCESS */
    access: accessInput.optional(),
});
export type ContainerInput = z.infer<typeof containerInput>;
/** Only what's sent changes. */
export const containerPatch = containerInput.partial().extend({ note: z.string().trim().max(300).optional() });
export type ContainerPatch = z.infer<typeof containerPatch>;

/** Which part of the history: one container's or everything's, from the newest or on from a line. */
export const logQuery = z.object({ container: z.uuid().optional(), after: z.uuid().optional() });
export type LogQuery = z.infer<typeof logQuery>;

export const itemMove = z.object({
    quantity: z.number().int().min(1, 'At least one').max(MAX_ITEM_QUANTITY),
    /** A container, or a room that gets one for it */
    to: z.union([z.object({ owner: ownerInput, container: z.uuid() }), z.object({ owner: ownerInput, room: roomKey })]),
});
export type ItemMove = z.infer<typeof itemMove>;
