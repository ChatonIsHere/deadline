import { Prisma, type Runner, type WillGift } from '@prisma/client';
import type { FilesService } from '../files/files.service';
import { categoryOf, endRent, VEHICLE_INCLUDE } from '../garage/vehicles';
import { carryContainers, ownedBy, rulesJson, stockVehicle, writeLog } from '../inventory/containers';
import type { Db, Tx } from '../prisma/prisma.service';
import { json, roomsOf, writeCrew, writeRunner } from '../properties/homes';
import { KIND_BY_ID } from '../shared/compendium';
import type { HomebrewKind } from '../shared/compendium/homebrew';
import { fileName, type FileKind, type FileOwner } from '../shared/files';
import { nameOf } from '../shared/inventions';
import { DEFAULT_ACCESS, kindName, MAIN_ROOM, placeKey } from '../shared/inventory';
import { MAX_PROPERTIES } from '../shared/properties';
import type { Me } from '../shared/schemas';
import { ALL_FILES, type Belonging, type EstateDo } from '../shared/will';
import { BadRequestException } from '@nestjs/common';

// What a runner has besides money: finding it, and handing it over once they're dead and an admin
// has said where it goes (WillService). Not here, as they aren't anyone's to have: what's rented,
// chrome that's in them, a Nomad's Family Vehicles and an Exec's team.

/** Everything a runner has that can change hands */
export interface Estate {
    /** `inside`: what it goes along with, unless the will says something else */
    things: (Belonging & { inside: string | null; empty?: boolean })[];
    /** Files and folders by the one they're in, to tell which is deepest */
    folderOf: Map<string, string | null>;
    /** Files at the top of their drives, not on a storage or a vehicle that goes as a whole */
    loose: string[];
}

const some = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;
const LISTED = 5;
/** "Knife, 50 × Ammo and 3 more" */
function contents(items: { name: string; quantity: number }[]): string {
    if (!items.length) return 'Empty';
    const names = items.slice(0, LISTED).map((i) => (i.quantity > 1 ? `${i.quantity.toLocaleString('en-GB')} × ${i.name}` : i.name));
    return items.length > LISTED ? `${names.join(', ')} and ${items.length - LISTED} more` : names.join(', ');
}

export async function estateOf(db: Db, runnerId: string): Promise<Estate> {
    const [vehicles, containers, storages, files, properties, inventions, furnishings] = await Promise.all([
        db.vehicle.findMany({ where: { runnerId, family: false }, orderBy: { createdAt: 'asc' } }),
        db.inventoryContainer.findMany({ where: { runnerId }, include: { items: { orderBy: { name: 'asc' } }, furnishing: { select: { id: true } } }, orderBy: { createdAt: 'asc' } }),
        db.fileStorage.findMany({ where: { runnerId, main: false }, orderBy: { createdAt: 'asc' } }),
        db.storedFile.findMany({ where: { runnerId }, select: { id: true, type: true, name: true, folderId: true, nodeId: true }, orderBy: { name: 'asc' } }),
        db.property.findMany({ where: { runnerId, owned: true }, orderBy: { createdAt: 'asc' } }),
        db.invention.findMany({ where: { runnerId, status: 'known' }, orderBy: { createdAt: 'asc' } }),
        db.furnishing.findMany({ where: { runnerId, containerId: null }, orderBy: { createdAt: 'asc' } }),
    ]);
    const going = new Map(vehicles.map((v) => [v.id, v.nickname || v.name || 'Vehicle']));
    const places = new Map(properties.map((p) => [p.id, p.name]));
    const folderOf = new Map(files.map((f) => [f.id, f.folderId]));
    const byId = new Map(files.map((f) => [f.id, f]));
    /** Where a file's drive is, up through its folders */
    const nodeOf = (id: string): string | null => {
        const seen = new Set<string>();
        let at = byId.get(id);
        while (at?.folderId && !seen.has(at.id)) {
            seen.add(at.id);
            at = byId.get(at.folderId);
        }
        return at?.nodeId ?? null;
    };
    const devices = new Map(storages.map((s) => [s.id, s.name]));
    const on = (node: string) => files.filter((f) => f.type !== 'folder' && nodeOf(f.id) === node).length;
    const loose = files.filter((f) => !f.folderId && !devices.has(f.nodeId ?? '') && !going.has(f.nodeId ?? ''));
    const looseFiles = files.filter((f) => f.type !== 'folder' && !devices.has(nodeOf(f.id) ?? '') && !going.has(nodeOf(f.id) ?? '')).length;

    const things: Estate['things'] = [
        ...containers.flatMap((c) => {
            const vehicle = c.vehicleId && going.has(c.vehicleId) ? c.vehicleId : null;
            const key = `container:${c.id}`;
            const part = !!(vehicle && c.vehicleSlot);
            return [
                // A trunk is part of its vehicle: what's in it can be left to someone, not the trunk
                ...(part ? [] : [{ kind: 'container' as const, id: c.id, name: c.name, detail: [kindName(c.kind), contents(c.items)].join(': '), inside: vehicle && `vehicle:${vehicle}`, empty: !c.items.length && !c.furnishing }]),
                ...c.items.map((i) => ({ kind: 'item' as const, id: i.id, name: i.name, detail: `${i.quantity > 1 ? `${i.quantity.toLocaleString('en-GB')} in ` : ''}${vehicle ? `${c.name}, ${going.get(vehicle)}` : c.name}`, inside: part ? `vehicle:${vehicle}` : key })),
            ];
        }),
        ...vehicles.map((v) => {
            const kept = containers.filter((c) => c.vehicleId === v.id).reduce((n, c) => n + c.items.length, 0);
            return { kind: 'vehicle' as const, id: v.id, name: going.get(v.id)!, detail: [v.nickname ? v.name : categoryOf(v), kept ? `with ${some(kept, 'thing')} in it` : ''].filter(Boolean).join(', '), inside: null };
        }),
        ...properties.map((p) => ({ kind: 'property' as const, id: p.id, name: p.name, detail: [some(roomsOf(p).length, 'room'), p.price ? `${p.price.toLocaleString('en-GB')}eb new` : ''].filter(Boolean).join(', '), inside: null })),
        ...furnishings.map((f) => ({ kind: 'furnishing' as const, id: f.id, name: f.name, detail: (f.propertyId && places.get(f.propertyId)) || 'Furnishing', inside: f.propertyId && places.has(f.propertyId) ? `property:${f.propertyId}` : null })),
        ...inventions.map((i) => ({ kind: 'invention' as const, id: i.id, name: nameOf(i), detail: KIND_BY_ID[i.kind as HomebrewKind].one, inside: null })),
        ...storages.map((s) => ({ kind: 'storage' as const, id: s.id, name: s.name, detail: some(on(s.id), 'file'), inside: null })),
        ...files.map((f) => {
            const node = nodeOf(f.id) ?? '';
            return { kind: 'file' as const, id: f.id, name: f.type === 'folder' ? f.name : fileName({ name: f.name, type: f.type as FileKind }), detail: [f.type === 'folder' ? 'Folder' : '', devices.get(node) ?? going.get(node) ?? ''].filter(Boolean).join(', '), inside: devices.has(node) ? `storage:${node}` : going.has(node) ? `vehicle:${node}` : `drive:${ALL_FILES}` };
        }),
        ...(loose.length ? [{ kind: 'drive' as const, id: ALL_FILES, name: 'All their other files', detail: some(looseFiles, 'file'), inside: null }] : []),
    ];
    return { things, folderOf, loose: loose.map((f) => f.id) };
}

/** What a will left, as it is now. An item moved to another container is a new one, so it's found by name. */
export function findGift(estate: Estate, gift: Pick<WillGift, 'kind' | 'targetId' | 'name'>) {
    return (
        estate.things.find((t) => t.kind === gift.kind && t.id === gift.targetId) ??
        (gift.kind === 'item' ? estate.things.find((t) => t.kind === 'item' && t.name.toLowerCase() === gift.name.toLowerCase()) : undefined)
    );
}

/** One thing, and what an admin said happens to it */
export interface Handing {
    thing: Belonging;
    do: EstateDo;
    to: FileOwner | null;
}

/** The order things go in: what's in something else comes out of it first */
const ORDER: Belonging['kind'][] = ['invention', 'file', 'item', 'container', 'storage', 'drive', 'vehicle', 'furnishing', 'property'];

/**
 * Hands everything over, or has it lost, in one transaction. Files land in the heir's Inbox, and
 * items in a bag of their own in the heir's main room. Returns the pictures nothing might be using now.
 */
export async function handOut(tx: Tx, files: FilesService | undefined, user: Me, dead: Runner, estate: Estate, handings: Handing[]): Promise<(string | null)[]> {
    const from: FileOwner = { kind: 'runners', id: dead.id };
    const pictures: (string | null)[] = [];
    const bags = new Map<string, { id: string; name: string }>();
    const noFiles = () => new Error('Files need FilesService');
    const depth = (id: string) => {
        let n = 0;
        for (let at = estate.folderOf.get(id); at && n < 100; at = estate.folderOf.get(at)) n++;
        return n;
    };
    const heirOf = (kind: Belonging['kind'], id: string) => handings.find((h) => h.thing.kind === kind && h.thing.id === id && h.do === 'give')?.to;

    /** Where items on their own land */
    const bagOf = async (to: FileOwner) => {
        const key = `${to.kind}:${to.id}`;
        const had = bags.get(key);
        if (had) return had;
        const bag = await tx.inventoryContainer.create({ data: { ...ownedBy(to), kind: 'bag', name: `From ${dead.handle}`.slice(0, 60), access: rulesJson(to.kind === 'crews' ? DEFAULT_ACCESS : []) }, select: { id: true, name: true } });
        await writeLog(tx, user, to, { action: 'added', container: bag });
        bags.set(key, bag);
        return bag;
    };

    const give: Record<Belonging['kind'], (id: string, to: FileOwner) => Promise<void>> = {
        invention: async (id, to) => {
            const row = await tx.invention.update({ where: { id }, data: { runnerId: to.id, version: { increment: 1 }, events: { create: { byUserId: user.id, byName: user.name, admin: user.isAdmin, action: 'inherit', note: `From ${dead.handle}` } } } });
            // Its schematic with it, unless that's left to someone itself
            if (row.fileId && !handings.some((h) => h.thing.kind === 'file' && h.thing.id === row.fileId) && estate.folderOf.has(row.fileId)) await files!.bequeath(tx, from, to, [row.fileId], dead.handle);
        },
        file: async (id, to) => files!.bequeath(tx, from, to, [id], dead.handle),
        drive: async (_, to) => files!.bequeath(tx, from, to, estate.loose, dead.handle),
        storage: async (id, to) => files!.bequeathStorage(tx, user, from, to, id, dead.handle),
        item: async (id, to) => {
            const item = await tx.inventoryItem.findUniqueOrThrow({ where: { id }, include: { container: true } });
            const bag = await bagOf(to);
            await tx.inventoryItem.updateMany({ where: { id }, data: { ...ownedBy(to), containerId: bag.id, byUserId: user.id, byName: user.name } });
            const what = { item: item.name, quantity: item.quantity };
            await writeLog(tx, user, from, { action: 'out', container: item.container, ...what });
            await writeLog(tx, user, to, { action: 'in', container: bag, ...what, other: { id: null, name: dead.handle } });
        },
        container: async (id, to) => {
            const c = await tx.inventoryContainer.findUniqueOrThrow({ where: { id }, include: { items: { select: { quantity: true } }, furnishing: true } });
            // It stays in its room when whoever gets it gets the place too
            const room = estateRooms.get(c.roomKey);
            const placed = room && to.kind === 'runners' && same(heirOf('property', room), to) ? c.roomKey : MAIN_ROOM;
            const quantity = c.items.reduce((n, i) => n + i.quantity, 0);
            await writeLog(tx, user, from, { action: 'left', container: c, quantity });
            await writeLog(tx, user, to, { action: 'added', container: c, quantity });
            await tx.inventoryContainer.updateMany({ where: { id }, data: { ...ownedBy(to), roomKey: placed, roomId: null, vehicleId: null, vehicleSlot: null, access: rulesJson(to.kind === 'crews' ? DEFAULT_ACCESS : []) } });
            await tx.inventoryItem.updateMany({ where: { containerId: id }, data: ownedBy(to) });
            if (c.vehicleId) await stockVehicle(tx, c.vehicleId);
            // A safe someone furnished is theirs to put somewhere; a crew has it as a container
            if (c.furnishing && to.kind === 'runners') await tx.furnishing.update({ where: { id: c.furnishing.id }, data: { runnerId: to.id, ...(placed === MAIN_ROOM && { propertyId: null, roomId: null }) } });
            else if (c.furnishing) await tx.furnishing.delete({ where: { id: c.furnishing.id } });
        },
        vehicle: async (id, to) => {
            const v = await tx.vehicle.findUniqueOrThrow({ where: { id }, include: { net: { select: { id: true } } } });
            await files!.carry(tx, user, from, to, id, v.net?.id ?? null);
            await carryContainers(tx, user, { id, called: v.nickname || v.name }, from, to, null);
            await endRent(tx, v);
            // updateMany: it doesn't say whose the row was or is, so the pages of both refresh (live/changes.ts)
            await tx.vehicle.updateMany({ where: { id }, data: { ...ownedBy(to), street: false, byName: user.name } });
            await stockVehicle(tx, id);
        },
        furnishing: async (id, to) => {
            const f = await tx.furnishing.findUniqueOrThrow({ where: { id } });
            const stays = f.propertyId && same(heirOf('property', f.propertyId), to);
            await tx.furnishing.update({ where: { id }, data: { runnerId: to.id, ...(!stays && { propertyId: null, roomId: null }) } });
        },
        property: async (id, to) => {
            const p = await tx.property.findUniqueOrThrow({ where: { id } });
            if (to.kind === 'runners' && (await tx.property.count({ where: { runnerId: to.id } })) >= MAX_PROPERTIES) throw new BadRequestException(`${p.name} can't go to them: ${MAX_PROPERTIES} properties at most.`);
            await outOf(p);
            await tx.property.update({ where: { id }, data: { ...ownedBy(to), home: false, handoverToId: null, sellAskedAt: null, sellAccountId: null, sellNote: '', sellById: null, spots: [], rooms: json(roomsOf(p).map((r) => ({ ...r, for: [] }))) } });
            // What's fitted in it goes with it to a runner. A crew has no furnishings: those stay the dead one's
            const named = handings.filter((h) => h.thing.kind === 'furnishing').map((h) => h.thing.id);
            if (to.kind === 'runners') await tx.furnishing.updateMany({ where: { propertyId: id, runnerId: dead.id, containerId: null, id: { notIn: named } }, data: { runnerId: to.id } });
            await writeRunner(tx, dead.id);
            if (to.kind === 'crews') await writeCrew(tx, to.id);
            else await writeRunner(tx, to.id);
        },
    };
    /** Nowhere's home to them now */
    const outOf = async (p: { home: boolean }) => {
        if (p.home) await tx.runner.update({ where: { id: dead.id }, data: { living: null, customLiving: Prisma.DbNull, parkingSpaces: Prisma.DbNull } });
    };
    const lose: Record<Exclude<Belonging['kind'], 'invention'>, (id: string) => Promise<void>> = {
        file: async (id) => void pictures.push(...(await files!.erase(tx, from, [id]))),
        drive: async () => void pictures.push(...(await files!.erase(tx, from, estate.loose))),
        storage: async (id) => {
            const on = await tx.storedFile.findMany({ where: { runnerId: dead.id, nodeId: id, folderId: null }, select: { id: true } });
            pictures.push(...(await files!.erase(tx, from, on.map((f) => f.id))));
            await tx.fileStorage.delete({ where: { id } });
        },
        item: async (id) => {
            const item = await tx.inventoryItem.delete({ where: { id }, include: { container: true } });
            await writeLog(tx, user, from, { action: 'took', container: item.container, item: item.name, quantity: item.quantity });
        },
        container: async (id) => {
            const c = await tx.inventoryContainer.findUniqueOrThrow({ where: { id }, include: { items: { select: { quantity: true } } } });
            await writeLog(tx, user, from, { action: 'removed', container: c, quantity: c.items.reduce((n, i) => n + i.quantity, 0) });
            await tx.furnishing.deleteMany({ where: { containerId: id } });
            await tx.inventoryContainer.delete({ where: { id } });
            if (c.vehicleId) await stockVehicle(tx, c.vehicleId);
        },
        vehicle: async (id) => {
            const v = await tx.vehicle.findUniqueOrThrow({ where: { id }, include: VEHICLE_INCLUDE });
            const on = await tx.storedFile.findMany({ where: { runnerId: dead.id, nodeId: id, folderId: null }, select: { id: true } });
            if (on.length) pictures.push(...(await files!.erase(tx, from, on.map((f) => f.id))));
            await endRent(tx, v);
            await tx.inventoryContainer.deleteMany({ where: { vehicleId: id } });
            await tx.vehicle.delete({ where: { id } });
            pictures.push(...v.photos.map((p) => p.imageId));
        },
        furnishing: async (id) => void (await tx.furnishing.delete({ where: { id } })),
        property: async (id) => {
            await tx.furnishing.deleteMany({ where: { propertyId: id, runnerId: dead.id, containerId: null } });
            const p = await tx.property.delete({ where: { id } });
            await outOf(p);
            await writeRunner(tx, dead.id);
        },
    };

    // Which place each room's in, by the key its containers have
    const estateRooms = new Map<string, string>();
    for (const p of await tx.property.findMany({ where: { runnerId: dead.id, owned: true }, select: { id: true, rooms: true } })) for (const r of roomsOf(p)) estateRooms.set(placeKey(r.id), p.id);

    const sorted = [...handings].sort((a, b) => ORDER.indexOf(a.thing.kind) - ORDER.indexOf(b.thing.kind) || (a.thing.kind === 'file' ? depth(b.thing.id) - depth(a.thing.id) : 0));
    for (const { thing, do: what, to } of sorted) {
        if (what === 'keep') continue;
        if (!files && (thing.kind === 'vehicle' || thing.kind === 'file' || thing.kind === 'storage' || thing.kind === 'drive')) throw noFiles();
        if (what === 'give' && to) await give[thing.kind](thing.id, to);
        else if (what === 'lost' && thing.kind !== 'invention') await lose[thing.kind](thing.id);
    }
    return pictures;
}

const same = (a: FileOwner | null | undefined, b: FileOwner) => !!a && a.kind === b.kind && a.id === b.id;
