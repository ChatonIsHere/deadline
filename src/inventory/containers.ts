import { Prisma } from '@prisma/client';
import { categoryOf } from '../garage/vehicles';
import { stringList } from '../prisma/json';
import type { Db, Tx } from '../prisma/prisma.service';
import { type AccessRule, crewRights, readRules } from '../shared/access';
import type { FileOwner } from '../shared/files';
import { DEFAULT_ACCESS, type LogAction, MAIN_ROOM } from '../shared/inventory';
import type { CrewView, Me } from '../shared/schemas';
import { type VehicleStorage, vehicleStorage } from '../shared/vehicles';

// What other services do to containers, on its own so they don't depend on InventoryService.

/** The column that says whose something is */
export const ownedBy = (o: FileOwner) => (o.kind === 'crews' ? { crewId: o.id, runnerId: null } : { crewId: null, runnerId: o.id });
/** A line for the history (model InventoryLog) */
export interface LogLine {
    action: LogAction;
    container: { id: string | null; name: string };
    item?: string;
    quantity?: number;
    was?: string;
    other?: { id: string | null; name: string };
}

/** Pressing + or − again soon after adds to the same line */
const SAME_LINE_MS = 10 * 60_000;

/** Writes down what `user` did in an inventory. */
export async function writeLog(tx: Tx, user: Me, owner: FileOwner, { action, container, item = '', quantity = 0, was = '', other }: LogLine): Promise<void> {
    const line = { action, item, was, otherId: other?.id ?? null, otherName: other?.name ?? '', byUserId: user.id };
    if (container.id && (action === 'stored' || action === 'took' || action === 'out' || action === 'in')) {
        const last = await tx.inventoryLog.findFirst({ where: { containerId: container.id, ...ownedBy(owner) }, orderBy: [{ at: 'desc' }, { id: 'desc' }] });
        const same = last && Date.now() - last.at.getTime() < SAME_LINE_MS && (Object.keys(line) as (keyof typeof line)[]).every((k) => last[k] === line[k]);
        if (same) {
            await tx.inventoryLog.updateMany({ where: { id: last.id, ...ownedBy(owner) }, data: { quantity: { increment: quantity }, at: new Date() } });
            return;
        }
    }
    await tx.inventoryLog.create({ data: { ...ownedBy(owner), ...line, quantity, containerId: container.id, containerName: container.name, byName: user.name, at: new Date() } });
}

export const rulesJson = (rules: AccessRule[]) => rules as unknown as Prisma.InputJsonValue;

/**
 * Gives a vehicle the containers that are part of it (vehicleStorage), once it's new or something about
 * it changed. One it has no more goes if it's empty. With things in it, it's left there as any other.
 */
export async function stockVehicle(tx: Tx, vehicleId: string): Promise<void> {
    const v = await tx.vehicle.findUnique({ where: { id: vehicleId } });
    if (!v) return;
    const storage = vehicleStorage({ category: categoryOf(v), type: v.type, upgrades: stringList(v.upgrades) });
    await letGo(tx, { vehicleId, vehicleSlot: { not: null, notIn: storage.map((s) => s.slot) } });
    const have = await tx.inventoryContainer.findMany({ where: { vehicleId }, select: { id: true, kind: true, vehicleSlot: true }, orderBy: { createdAt: 'asc' } });
    const loose = have.filter((c) => !c.vehicleSlot);
    const missing: VehicleStorage[] = [];
    for (const s of storage.filter((s) => !have.some((c) => c.vehicleSlot === s.slot))) {
        // A trunk they'd put in it themselves is its trunk
        const own = loose.findIndex((c) => c.kind === s.kind);
        if (own < 0) missing.push(s);
        else await tx.inventoryContainer.updateMany({ where: { id: loose.splice(own, 1)[0].id }, data: { vehicleSlot: s.slot } });
    }
    if (!missing.length) return;
    const access = rulesJson(v.crewId ? DEFAULT_ACCESS : []);
    await tx.inventoryContainer.createMany({ data: missing.map(({ slot, ...s }) => ({ ...s, crewId: v.crewId, runnerId: v.runnerId, vehicleId, vehicleSlot: slot, access })), skipDuplicates: true });
}

/** Before a vehicle's gone for good: what was part of it goes too, unless there's something in it. */
export const emptyVehicle = (tx: Tx, vehicleId: string) => letGo(tx, { vehicleId, vehicleSlot: { not: null } });

async function letGo(tx: Tx, where: Prisma.InventoryContainerWhereInput) {
    await tx.inventoryContainer.deleteMany({ where: { ...where, items: { none: {} } } });
    await tx.inventoryContainer.updateMany({ where, data: { vehicleSlot: null } });
}

/**
 * A vehicle changing hands takes the containers in it along, with what's in them. A crew getting
 * one can all use them, until whoever runs it says otherwise. A runner gets the ones `user` can
 * take everything out of: any others stay with the crew, in its main room.
 */
export async function carryContainers(tx: Tx, user: Me, vehicle: { id: string; called: string }, owner: FileOwner, to: FileOwner, from: CrewView | null): Promise<void> {
    const vehicleId = vehicle.id;
    const containers = await tx.inventoryContainer.findMany({ where: { vehicleId }, select: { id: true, name: true, access: true, vehicleSlot: true, items: { select: { quantity: true } } } });
    const leaving = containers.filter((c) => !from || crewRights(user, from, readRules(c.access)).take);
    const going = leaving.map((c) => c.id);
    await letGo(tx, { vehicleId, vehicleSlot: { not: null }, id: { notIn: going } });
    await tx.inventoryContainer.updateMany({ where: { vehicleId, id: { notIn: going } }, data: { vehicleId: null, roomKey: MAIN_ROOM } });
    if (!going.length) return;
    // A trunk with nothing in it goes without saying
    for (const c of leaving.filter((c) => !c.vehicleSlot || c.items.length)) {
        const line = { container: c, quantity: c.items.reduce((n, i) => n + i.quantity, 0), other: { id: null, name: vehicle.called } };
        await writeLog(tx, user, owner, { action: 'left', ...line });
        await writeLog(tx, user, to, { action: 'added', ...line });
    }
    await tx.inventoryContainer.updateMany({ where: { id: { in: going } }, data: { ...ownedBy(to), access: rulesJson(to.kind === 'crews' ? DEFAULT_ACCESS : []) } });
    await tx.inventoryItem.updateMany({ where: { containerId: { in: going } }, data: ownedBy(to) });
}

/** Changes who can do what with everything a crew keeps, its files too: its ranks changed, or a runner left. */
export async function rewriteAccess(db: Db, crewId: string, change: (rules: AccessRule[]) => AccessRule[]): Promise<void> {
    /** The rules after the change, or null when it doesn't touch them */
    const changed = (access: Prisma.JsonValue) => {
        const rules = readRules(access);
        const next = change(rules);
        return JSON.stringify(next) === JSON.stringify(rules) ? null : rulesJson(next);
    };
    for (const { id, access: had } of await db.inventoryContainer.findMany({ where: { crewId }, select: { id: true, access: true } })) {
        const access = changed(had);
        if (access) await db.inventoryContainer.updateMany({ where: { id, crewId }, data: { access } });
    }
    for (const { drive, access: had } of await db.fileDriveAccess.findMany({ where: { crewId } })) {
        const access = changed(had);
        if (access) await db.fileDriveAccess.updateMany({ where: { crewId, drive }, data: { access } });
    }
    for (const { id, updatedAt, access: had } of await db.storedFile.findMany({ where: { crewId, access: { not: Prisma.AnyNull } }, select: { id: true, updatedAt: true, access: true } })) {
        const access = changed(had);
        // The file itself hasn't changed
        if (access) await db.storedFile.updateMany({ where: { id, crewId }, data: { access, updatedAt } });
    }
}
