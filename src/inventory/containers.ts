import { Prisma } from '@prisma/client';
import type { Db, Tx } from '../prisma/prisma.service';
import { type AccessRule, crewRights, readRules } from '../shared/access';
import type { FileOwner } from '../shared/files';
import { DEFAULT_ACCESS, MAIN_ROOM } from '../shared/inventory';
import type { CrewView, Me } from '../shared/schemas';

// What other services do to containers, on its own so they don't depend on InventoryService.

/** The column that says whose something is */
export const ownedBy = (o: FileOwner) => (o.kind === 'crews' ? { crewId: o.id, runnerId: null } : { crewId: null, runnerId: o.id });
export const rulesJson = (rules: AccessRule[]) => rules as unknown as Prisma.InputJsonValue;

/**
 * A vehicle changing hands takes the containers in it along, with what's in them. A crew getting
 * one can all use them, until whoever runs it says otherwise. A runner gets the ones `user` can
 * take everything out of: any others stay with the crew, in its main room.
 */
export async function carryContainers(tx: Tx, user: Me, vehicleId: string, to: FileOwner, from: CrewView | null): Promise<void> {
    const containers = await tx.inventoryContainer.findMany({ where: { vehicleId }, select: { id: true, access: true } });
    const going = containers.filter((c) => !from || crewRights(user, from, readRules(c.access)).take).map((c) => c.id);
    await tx.inventoryContainer.updateMany({ where: { vehicleId, id: { notIn: going } }, data: { vehicleId: null, roomKey: MAIN_ROOM } });
    if (!going.length) return;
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
