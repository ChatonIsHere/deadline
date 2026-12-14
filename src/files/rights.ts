import type { Db } from '../prisma/prisma.service';
import { stringList } from '../prisma/json';
import { type AccessCrew, type AccessRule, ALL_RIGHTS, crewRights, NO_RIGHTS, readRules, type Rights } from '../shared/access';
import { usualRules } from '../shared/file-access';
import { driveKey } from '../shared/files';
import type { Me } from '../shared/schemas';

// What someone can do with each of a crew's files and drives. On its own so the chat can ask too,
// without depending on FilesService (which needs the chat).

type DriveRef = { netId: string | null; nodeId: string };

/** What one person can do with everything in one set of files */
export interface FileRights {
    drive(d: DriveRef): Rights;
    file(id: string): Rights;
    /** The rules that count for it: its own, or those of the nearest thing above that has some */
    rules(on: { drive: DriveRef } | { fileId: string }): { own: AccessRule[] | null; above: AccessRule[] };
}

/** A runner's are their player's: all of it. */
export const EVERYTHING: FileRights = { drive: () => ALL_RIGHTS, file: () => ALL_RIGHTS, rules: () => ({ own: null, above: [] }) };

export type FilesCrew = AccessCrew & { id: string; inventoryRank: string | null };

/** For itself, and what's passed on to what's in it */
interface Node {
    self: Rights;
    down: Rights;
    own: AccessRule[] | null;
    /** What counts for what's in it, where that has none of its own */
    rules: AccessRule[];
    above: AccessRule[];
}

/**
 * A drive has rules, or the usual ones (usualRules). A folder or file has its own, or goes by what
 * it's in. Either way nobody gets at something in a place they can't see. Whoever added something
 * can do anything with it while they can see where it is; in a folder or on a shard of theirs, they
 * see and add to what's there, and what they can do with others' things is up to the rules.
 */
export async function fileRights(db: Db, user: Pick<Me, 'id' | 'isAdmin'>, crew: FilesCrew): Promise<FileRights> {
    const [files, drives, storages] = await Promise.all([
        db.storedFile.findMany({ where: { crewId: crew.id }, select: { id: true, folderId: true, netId: true, nodeId: true, byUserId: true, access: true } }),
        db.fileDriveAccess.findMany({ where: { crewId: crew.id } }),
        db.fileStorage.findMany({ where: { crewId: crew.id, byUserId: user.id }, select: { id: true } }),
    ]);
    const rows = new Map(files.map((f) => [f.id, f]));
    const set = new Map(drives.map((d) => [d.drive, readRules(d.access)]));
    const mine = new Set(storages.map((s) => s.id));

    /** Files can't be added to or changed unseen, so without that it's nothing */
    const allowed = (rules: AccessRule[]): Rights => {
        const can = crewRights(user, crew, rules);
        return can.see ? can : NO_RIGHTS;
    };
    const make = (under: Rights, own: AccessRule[] | null, above: AccessRule[], yours: boolean): Node => {
        const rules = own ?? above;
        if (!under.see) return { self: NO_RIGHTS, down: NO_RIGHTS, own, rules, above };
        const ruled = own ? allowed(own) : under;
        return { self: yours ? ALL_RIGHTS : ruled, down: yours ? { ...ruled, see: true, store: true } : ruled, own, rules, above };
    };

    /** A drive's own rules. One whose architecture is gone is known by its File node alone; if that could be several, only founders are sure to be let in */
    const driveRules = (d: DriveRef): AccessRule[] | null => {
        const found = set.get(driveKey(d));
        if (found || d.netId) return found ?? null;
        const others = [...set].filter(([key]) => key.endsWith(`:${d.nodeId}`));
        return others.length === 1 ? others[0][1] : others.length ? [] : null;
    };
    const driveNodes = new Map<string, Node>();
    const driveNode = (d: DriveRef): Node => {
        const key = driveKey(d);
        const had = driveNodes.get(key);
        if (had) return had;
        const own = driveRules(d);
        const usual = usualRules(crew);
        const node = { ...make(ALL_RIGHTS, own ?? usual, usual, d.netId === null && mine.has(d.nodeId)), own };
        driveNodes.set(key, node);
        return node;
    };
    const fileNodes = new Map<string, Node>();
    const fileNode = (id: string, below: readonly string[] = []): Node => {
        const had = fileNodes.get(id);
        if (had) return had;
        const row = rows.get(id);
        // Not theirs, or folders inside each other, which can't be
        if (!row || below.includes(id)) return { self: NO_RIGHTS, down: NO_RIGHTS, own: null, rules: [], above: [] };
        const up = row.folderId ? fileNode(row.folderId, [...below, id]) : driveNode({ netId: row.netId, nodeId: row.nodeId ?? '' });
        const node = make(up.down, row.access === null ? null : readRules(row.access), up.rules, row.byUserId === user.id);
        fileNodes.set(id, node);
        return node;
    };
    const nodeOf = (on: { drive: DriveRef } | { fileId: string }) => ('drive' in on ? driveNode(on.drive) : fileNode(on.fileId));

    return {
        drive: (d) => driveNode(d).self,
        file: (id) => fileNode(id).self,
        rules: (on) => {
            const { own, above } = nodeOf(on);
            return { own, above };
        },
    };
}

/** A crew as the rules see it, read straight from the database. */
export async function filesCrew(db: Db, crewId: string): Promise<FilesCrew | null> {
    const crew = await db.crew.findUnique({ where: { id: crewId }, select: { id: true, ranks: true, inventoryRank: true, members: { select: { rank: true, runner: { select: { id: true, ownerId: true, role: true, extraRoles: true } } } } } });
    if (!crew) return null;
    return { id: crew.id, inventoryRank: crew.inventoryRank, ranks: stringList(crew.ranks), members: crew.members.map(({ rank, runner }) => ({ id: runner.id, ownerId: runner.ownerId, role: runner.role, extraRoles: stringList(runner.extraRoles), rank })) };
}
