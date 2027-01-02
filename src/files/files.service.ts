import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Prisma, type StoredFile } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { ChatsService } from '../chats/chats.service';
import { CrewsService } from '../crews/crews.service';
import { rulesJson } from '../inventory/containers';
import { LibraryService } from '../library/library.service';
import { type Db, PrismaService } from '../prisma/prisma.service';
import { liveRules, ruleProblem } from '../shared/access';
import type { AccessSpot, FileAccessInput, FileAccessView } from '../shared/file-access';
import {
    INBOX_NODE,
    isInbox,
    cleanFields,
    copyName,
    DEFAULT_STORAGE,
    driveKey,
    fieldsOf,
    FILE_TYPES,
    type FileDrive,
    type FileEdit,
    type FileInput,
    type FileKeep,
    type FileKind,
    type FileList,
    fileName,
    fileNodes,
    type FileOwner,
    type FilePlace,
    type FileRow,
    type FileView,
    type NewFile,
    hasOnboardAgent,
    holdsPicture,
    type FolderInput,
    MAIN_NODE,
    MAX_FILES,
    MAX_FOLDER_DEPTH,
    MAX_STORAGES,
    STORAGE_KINDS,
    type StorageCopy,
    type StorageInput,
    type StorageKind,
} from '../shared/files';
import { stringList } from '../prisma/json';
import { netDesign } from '../shared/net';
import { canDesignNet, canSeeInventory } from '../shared/permissions';
import type { ChatNoticeView, CrewView, Me } from '../shared/schemas';
import { EVERYTHING, fileRights, type FileRights } from './rights';

/** Everything about a file but what's in it, for the list. */
const LISTED = { id: true, type: true, name: true, folderId: true, netId: true, nodeId: true, byUserId: true, byName: true, fromName: true, updatedAt: true, access: true } satisfies Prisma.StoredFileSelect;
type Listed = Pick<StoredFile, keyof typeof LISTED>;
/** What copying, giving and deleting need to know */
const COPIED = { id: true, folderId: true, type: true, name: true, fields: true, imageId: true, byUserId: true, fromName: true, access: true } satisfies Prisma.StoredFileSelect;
/** What a copy is made from */
type Source = { id: string; folderId: string | null; type: string; name: string; fields: unknown; imageId: string | null; fromName?: string | null; access?: Prisma.JsonValue };
/** `fromName`: who sent them, or they say what they said before. `keepAccess`: with the permissions on them, within a crew */
interface CopyAs {
    fromName?: string | null;
    keepAccess?: boolean;
}
/** Lines about what was sent in one message, at most */
const TOLD = 5;
/** Where a row is kept: its columns */
type At = { netId: string | null; nodeId: string | null; folderId: string | null };

/** Whose files, and what the one asking can do with them. */
interface Access {
    owner: FileOwner;
    /** The crew's name or the character's alias */
    name: string;
    slug: string;
    /** The player behind a runner's files. Null for crews and NPCs. */
    playerId: string | null;
    /** Null for a runner's, and where it's only somewhere to send things */
    crew: CrewView | null;
    rights: FileRights;
}

const filesOf = (n: number) => (n === 1 ? '1 file' : `${n} files`);
/** Who a notice says got something */
const them = (to: Access) => (to.owner.kind === 'crews' ? 'the crew' : to.name);
/** How many folders deep a folder goes, itself included, among `rows`. */
const tall = (rows: { id: string; folderId: string | null; type: string }[], id: string): number => 1 + Math.max(0, ...rows.filter((f) => f.type === 'folder' && f.folderId === id).map((f) => tall(rows, f.id)));

/** Shards change hands, so an Inbox can't be on one */
const mayBePrimary = (d: FileDrive) => !isInbox(d) && d.storage?.kind !== 'shard';

/** It may be there and not theirs to see: it doesn't say which */
const gone = () => new NotFoundException("That isn't here any more, or you can't see it.");
const same = (a: FileOwner, b: FileOwner) => a.kind === b.kind && a.id === b.id;
/** Always in the same order, so two things going both ways at once don't wait on one another */
const inOrder = (a: FileOwner, b: FileOwner) => (same(a, b) ? [a] : [a, b].sort((x, y) => (x.kind + x.id < y.kind + y.id ? -1 : 1)));
/** What's picked, without what's in a folder that's picked too: that goes with it. `rows`: everything there is */
function tops(rows: { id: string; folderId: string | null }[], picked: readonly string[]): string[] {
    const up = new Map(rows.map((r) => [r.id, r.folderId]));
    return picked.filter((id) => {
        const seen = new Set([id]);
        for (let at = up.get(id); at && !seen.has(at); at = up.get(at)) {
            if (picked.includes(at)) return false;
            seen.add(at);
        }
        return true;
    });
}
const whose = (o: FileOwner) => (o.kind === 'crews' ? { crewId: o.id, runnerId: null } : { crewId: null, runnerId: o.id });

/**
 * The files crews and runners keep, on drives: the File nodes of a crew's HQ's and vehicles' NET
 * Architectures and its vehicles' onboard Agents, and for a runner their storages (a primary one,
 * and any they add), their vehicles' onboard Agents and the File nodes of their player's own architectures. Crews can hold shards
 * too. The Inbox is a folder on the primary storage: a crew's is whichever drive is picked, or the
 * first that can be, and it has no Inbox while it has none (what's sent waits unsorted).
 *
 * Who in a crew can do what goes by the permissions on a file, or on the nearest folder or drive
 * above it that has any (rights.ts). Without any, everyone sees and adds, and those who design the
 * crew's NET change everything. Whoever put something there changes, moves or deletes it, and says
 * who else can. What someone can't see isn't there as far as they're told. A runner's are their
 * player's. An NPC has no player, so what it's given is only the admins' to see, here and in
 * AllFilesService. Taking a File node or a vehicle away deletes nothing: what was on it is left unsorted.
 *
 * Sending makes a copy, like copying any file, in the other's Inbox. Anyone who can add to a
 * crew's Inbox can move things out of it. A shard can also be given: it changes hands, with everything on it.
 */
@Injectable()
export class FilesService {
    private readonly logger = new Logger(FilesService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly crews: CrewsService,
        private readonly library: LibraryService,
        /** Says in chat that something was sent, and reads files sent with messages. Left out in tests that don't need it. */
        @Optional() private readonly chats?: ChatsService,
    ) {}

    async list(user: Me, owner: FileOwner): Promise<FileList> {
        const access = await this.access(user, owner);
        const [drives, rows] = await Promise.all([this.drives(this.prisma, access), this.prisma.storedFile.findMany({ where: whose(owner), select: LISTED })]);
        // Folders first, then by name
        const files = rows
            .filter((r) => access.rights.file(r.id).see)
            .map(this.viewer(access, drives))
            .sort((a, b) => Number(b.type === 'folder') - Number(a.type === 'folder') || a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true }));
        return { drives, files, canSetPrimary: !!access.crew && canDesignNet(user, access.crew) };
    }

    async get(user: Me, owner: FileOwner, fileId: string): Promise<FileView> {
        const access = await this.access(user, owner);
        const row = await this.row(access, fileId);
        if (row.type === 'folder') throw gone();
        return this.open(user, owner, fileId);
    }

    async addFolder(user: Me, owner: FileOwner, input: FolderInput): Promise<FileRow> {
        const access = await this.access(user, owner);
        const { id } = await this.add(user, access, input.place, { type: 'folder', name: input.name });
        return (await this.views(user, owner, [id]))[0];
    }

    async addFile(user: Me, owner: FileOwner, input: FileInput): Promise<FileView> {
        const access = await this.access(user, owner);
        const fields = this.fields(input.type, input.fields);
        const imageId = await this.picture(input.type, fields, input.imageId, null);
        const { id } = await this.add(user, access, input.place, { type: input.type, name: input.name, fields, imageId });
        await this.library.refreshUsage([imageId]);
        return this.open(user, owner, id);
    }

    /**
     * Several files at once, all or none, in a new folder somewhere or one that's there. `then`
     * writes whatever goes with them. Returns the folder.
     */
    async addTogether(user: Me, owner: FileOwner, to: { place: FilePlace; folder: string } | { folderId: string }, files: NewFile[], then?: (tx: Db, folderId: string) => Promise<void>): Promise<string> {
        const access = await this.access(user, owner);
        const rows = await Promise.all(
            files.map(async (f) => {
                const fields = this.fields(f.type, f.fields);
                return { type: f.type, name: f.name, fields, imageId: await this.picture(f.type, fields, f.imageId, null) };
            }),
        );
        const by = { ...whose(owner), byUserId: user.id, byName: user.name };
        const folderId = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, owner);
            const { at, depth } = await this.placed(tx, access, 'folderId' in to ? to : to.place);
            let id = at.folderId;
            if ('place' in to) {
                if (depth >= MAX_FOLDER_DEPTH) throw this.tooDeep();
                await this.roomFor(tx, access, rows.length + 1);
                id = (await tx.storedFile.create({ data: { ...by, ...at, type: 'folder', name: to.folder } })).id;
            } else await this.roomFor(tx, access, rows.length);
            await tx.storedFile.createMany({ data: rows.map((r) => ({ ...by, ...r, folderId: id })) });
            await then?.(tx, id!);
            return id!;
        });
        await this.library.refreshUsage(rows.map((r) => r.imageId));
        return folderId;
    }

    /** A folder, and whose it is, or null when it's gone or the one asking can't see it. */
    async folder(user: Me, folderId: string): Promise<(FileOwner & { name: string; slug: string; folderId: string; folder: string }) | null> {
        const row = await this.prisma.storedFile.findFirst({ where: { id: folderId, type: 'folder' }, select: { name: true, crewId: true, runnerId: true } });
        if (!row) return null;
        const owner: FileOwner = row.crewId ? { kind: 'crews', id: row.crewId } : { kind: 'runners', id: row.runnerId! };
        const access = await this.access(user, owner).catch(() => null);
        return access?.rights.file(folderId).see ? { ...owner, name: access.name, slug: access.slug, folderId, folder: row.name } : null;
    }

    /** What a place is called ("Moxes: Loot / Jobs"), or null when it's gone or the one asking can't keep things there. */
    async placeName(user: Me, owner: FileOwner, place: FilePlace): Promise<string | null> {
        try {
            const access = await this.access(user, owner);
            await this.placed(this.prisma, access, place);
            const at = 'folderId' in place ? (await this.row(access, place.folderId)).name : (await this.drives(this.prisma, access)).find((d) => driveKey(d) === driveKey(place))!.name;
            return `${access.name}: ${at}`;
        } catch (err) {
            if (err instanceof HttpException) return null;
            throw err;
        }
    }

    /** Renames a folder, or saves what's in a file. */
    async save(user: Me, owner: FileOwner, fileId: string, input: FileEdit): Promise<FileRow> {
        const access = await this.access(user, owner);
        const row = await this.row(access, fileId);
        if (!access.rights.file(fileId).take) throw this.notTheirs();
        const folder = row.type === 'folder';
        const fields = folder ? {} : this.fields(row.type as FileKind, input.fields);
        const imageId = folder ? null : await this.picture(row.type as FileKind, fields, input.imageId, row.imageId);
        const { count } = await this.prisma.storedFile.updateMany({
            // Only the version they started from, so two people can't overwrite each other
            where: { id: fileId, ...whose(owner), updatedAt: new Date(input.updatedAt) },
            data: { name: input.name, ...(!folder && { fields, imageId }) },
        });
        if (!count) throw new ConflictException('Someone else changed this while you worked. Copy what you need and open it again.');
        await this.library.refreshUsage([imageId, row.imageId]);
        return (await this.views(user, owner, [fileId]))[0];
    }

    /**
     * Into another folder or drive, folders with everything in them: all of what's picked or none.
     * To someone else's is giving it to them, so only what's theirs to take goes, without its
     * permissions: it goes by what it's put in.
     */
    async move(user: Me, owner: FileOwner, picked: string[], place: FilePlace, to: FileOwner = owner): Promise<FileRow[]> {
        const from = await this.access(user, owner);
        const away = !same(owner, to);
        const target = away ? await this.access(user, to) : from;
        const live = new Set((await this.drives(this.prisma, from)).map(driveKey));
        const ids = await this.prisma.$transaction(async (tx) => {
            for (const o of inOrder(owner, to)) await this.lock(tx, o);
            const { rows, ids } = await this.pick(tx, from, picked);
            if (!rows.every((r) => this.mayMove(from, r, live))) throw this.notTheirs();
            const { at, depth, path } = await this.placed(tx, target, place);
            if (path.some((id) => ids.includes(id))) throw new BadRequestException("A folder can't go inside itself.");
            const inside = await this.inside(tx, owner, ids);
            if (rows.some((r) => r.type === 'folder' && depth + tall(inside, r.id) > MAX_FOLDER_DEPTH)) throw this.tooDeep();
            if (away) {
                const all = [...rows, ...inside];
                if (!rows.every((r) => from.rights.file(r.id).take)) throw this.notTheirs();
                if (!inside.every((r) => from.rights.file(r.id).take)) throw new ForbiddenException("Someone else's files are in there. Ask them to move them out first, or copy it instead.");
                await this.roomFor(tx, target, all.length);
                await this.handOver(tx, to, all);
            }
            // updateMany: it doesn't say whose the row was, so the pages of both refresh (live/changes.ts)
            for (const r of rows) await tx.storedFile.updateMany({ where: { id: r.id }, data: { ...at, updatedAt: r.updatedAt } });
            return ids;
        });
        return this.views(user, to, ids);
    }

    /** Copies of what's picked, folders with everything in them that they can see, among the same files or someone else's. */
    async copy(user: Me, owner: FileOwner, picked: string[], place: FilePlace, to: FileOwner = owner): Promise<FileRow[]> {
        const from = await this.access(user, owner);
        const away = !same(owner, to);
        const target = away ? await this.access(user, to) : from;
        const { rows, ids } = await this.pick(this.prisma, from, picked);
        const inside = await this.insideSeen(from, ids);
        // Next to the one it's of, its name says which is which
        const beside = (r: StoredFile) => !away && ('folderId' in place ? place.folderId === r.folderId : !!r.nodeId && driveKey({ netId: r.netId, nodeId: r.nodeId }) === driveKey(place));
        const copies = await this.copyTo(user, target, place, [...rows.map((r) => ({ ...r, folderId: null, name: beside(r) ? copyName(r.name) : r.name })), ...inside], { fromName: away ? from.name : undefined, keepAccess: !away });
        return this.views(user, to, copies.slice(0, rows.length));
    }

    /** Folders go with everything in them, so only whoever can change all of that deletes one. */
    async remove(user: Me, owner: FileOwner, picked: string[]): Promise<void> {
        const access = await this.access(user, owner);
        const pictures = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, owner);
            const { rows, ids } = await this.pick(tx, access, picked);
            if (!rows.every((r) => access.rights.file(r.id).take)) throw this.notTheirs();
            const inside = await this.inside(tx, owner, ids);
            if (!inside.every((r) => access.rights.file(r.id).take)) throw new ForbiddenException("Someone else's files are in there. Ask them to move them out first.");
            await tx.storedFile.deleteMany({ where: { id: { in: ids }, ...whose(owner) } });
            return [...rows, ...inside].map((f) => f.imageId);
        });
        await this.library.refreshUsage(pictures);
    }

    // ---- Permissions

    /** The permissions on a drive, folder or file of a crew's, for whoever can change them. */
    async permissions(user: Me, owner: FileOwner, on: AccessSpot): Promise<FileAccessView> {
        const { crew, rights } = await this.shared(user, owner, on);
        const { own, above } = rights.rules(on);
        return { own: own && liveRules(crew, own), above: liveRules(crew, above) };
    }

    /** Null: none of its own, so it goes by what it's in. */
    async setPermissions(user: Me, owner: FileOwner, { on, access: rules }: FileAccessInput): Promise<void> {
        const { crew } = await this.shared(user, owner, on);
        const problem = rules && ruleProblem(crew, rules);
        if (problem) throw new BadRequestException(problem);
        if ('fileId' in on) {
            // The file itself hasn't changed, so it isn't newer
            const { updatedAt } = await this.prisma.storedFile.findUniqueOrThrow({ where: { id: on.fileId }, select: { updatedAt: true } });
            await this.prisma.storedFile.updateMany({ where: { id: on.fileId, ...whose(owner) }, data: { access: rules ? rulesJson(rules) : Prisma.DbNull, updatedAt } });
            return;
        }
        const at = { crewId: owner.id, drive: driveKey(on.drive) };
        if (!rules) await this.prisma.fileDriveAccess.deleteMany({ where: at });
        else await this.prisma.fileDriveAccess.upsert({ where: { crewId_drive: at }, create: { ...at, access: rulesJson(rules) }, update: { access: rulesJson(rules) } });
    }

    /** A crew's files, for someone who can say who does what with this one. */
    private async shared(user: Me, owner: FileOwner, on: AccessSpot): Promise<{ crew: CrewView; rights: FileRights }> {
        const access = await this.access(user, owner);
        const { crew, rights } = access;
        if (!crew) throw new BadRequestException("A runner's files are only their player's.");
        if ('drive' in on && !(await this.drives(this.prisma, access)).some((d) => driveKey(d) === driveKey(on.drive))) throw this.noDrive(on.drive);
        const can = 'fileId' in on ? rights.file(on.fileId) : rights.drive(on.drive);
        if (!can.see) throw gone();
        if (!can.manage) throw new ForbiddenException("You can't change its permissions. Ask a founder, or whoever added it.");
        return { crew, rights };
    }

    // ---- Storages

    /** Another device or shard. Crews hold shards only: the rest are someone's own. */
    async addStorage(user: Me, owner: FileOwner, input: StorageInput): Promise<{ nodeId: string }> {
        const access = await this.access(user, owner);
        this.holds(owner, input.kind);
        const made = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, owner);
            return this.newStorage(tx, user, access, input, null);
        });
        return { nodeId: made.id };
    }

    /** Renames a storage or changes its kind. */
    async saveStorage(user: Me, owner: FileOwner, node: string, input: StorageInput): Promise<void> {
        const access = await this.access(user, owner);
        this.holds(owner, input.kind);
        if (node === MAIN_NODE && input.kind === 'shard') throw new BadRequestException("A primary storage can't be a shard: those change hands.");
        const data = { kind: input.kind, name: input.name };
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, owner);
            if (node === MAIN_NODE && owner.kind === 'runners') {
                const had = await tx.fileStorage.findFirst({ where: { runnerId: owner.id, main: true }, select: { id: true } });
                if (had) await tx.fileStorage.update({ where: { id: had.id }, data });
                else await tx.fileStorage.create({ data: { ...whose(owner), ...data, main: true, byUserId: user.id, byName: user.name } });
                return;
            }
            const row = await this.storage(tx, owner, node);
            const can = access.rights.drive({ netId: null, nodeId: row.id });
            if (!can.see) throw this.noDrive({ netId: null });
            if (!can.take) throw this.notTheirs();
            await tx.fileStorage.update({ where: { id: row.id }, data });
        });
    }

    /** Puts a crew's Inbox on another of its drives. A runner's is always on their own. */
    async setPrimary(user: Me, owner: FileOwner, drive: { netId: string | null; nodeId: string }): Promise<void> {
        const access = await this.access(user, owner);
        const { crew } = access;
        if (!crew) throw new BadRequestException("A runner's primary storage stays. Rename it or change its type.");
        if (!canDesignNet(user, crew)) throw new ForbiddenException(`Only the ${crew.ranks[0]} rank${crew.inventoryRank ? `, the ${crew.inventoryRank} rank` : ''} and the crew's Netrunners can change that.`);
        const found = (await this.drives(this.prisma, access)).find((d) => driveKey(d) === driveKey(drive));
        if (!found) throw this.noDrive(drive);
        if (!mayBePrimary(found)) throw new BadRequestException("A primary storage can't be a shard: those change hands.");
        await this.prisma.crew.update({ where: { id: owner.id }, data: { primaryDrive: driveKey(found) } });
    }

    /** A storage goes with everything on it, like a folder. The primary one stays. */
    async removeStorage(user: Me, owner: FileOwner, node: string): Promise<void> {
        const access = await this.access(user, owner);
        const pictures = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, owner);
            const { row, files } = await this.whole(tx, access, node);
            await tx.storedFile.deleteMany({ where: { id: { in: files.map((f) => f.id) } } });
            await this.forgetDrives(tx, owner, { drive: driveKey({ netId: null, nodeId: node }) });
            await tx.fileStorage.delete({ where: { id: row.id } });
            return files.map((f) => f.imageId);
        });
        await this.library.refreshUsage(pictures);
    }

    /** Hands a shard to another character or a crew, with everything on it. It's gone from here. */
    async give(user: Me, owner: FileOwner, node: string, to: FileOwner): Promise<void> {
        const from = await this.access(user, owner);
        if (same(to, owner)) throw new BadRequestException("It's there already.");
        const target = await this.recipient(to);
        const { name, files } = await this.prisma.$transaction(async (tx) => {
            for (const o of inOrder(owner, to)) await this.lock(tx, o);
            const { row, files } = await this.whole(tx, from, node);
            if (row.kind !== 'shard') throw new BadRequestException('Only shards change hands. Copy it onto one instead.');
            await this.roomForStorage(tx, target);
            await this.roomFor(tx, target, files.length);
            await this.handOver(tx, to, files);
            await this.forgetDrives(tx, owner, { drive: driveKey({ netId: null, nodeId: node }) });
            const { crewId, runnerId } = whose(to);
            // updateMany: it doesn't say whose the row was or is, so the pages of both refresh (live/changes.ts)
            await tx.fileStorage.updateMany({ where: { id: row.id }, data: { crewId, runnerId, fromName: from.name, byUserId: user.id, byName: user.name, createdAt: new Date() } });
            return { name: row.name, files };
        });
        this.tellShard(user, from, target, name, node, files);
    }

    /** Copies everything on a drive (a storage, the Inbox or a File node) that they can see onto a new shard, yours or someone else's. */
    async copyDrive(user: Me, owner: FileOwner, { drive, name, to }: StorageCopy): Promise<{ nodeId: string }> {
        const from = await this.access(user, owner);
        const other = to && !same(to, owner) ? await this.recipient(to) : null;
        const target = other ?? from;
        const found = (await this.drives(this.prisma, from)).find((d) => driveKey(d) === driveKey(drive));
        if (!found) throw this.noDrive(drive);
        const seen = async (d: { netId: string | null; nodeId: string }) => (await this.onDrive(this.prisma, owner, d)).filter((f) => from.rights.file(f.id).see);
        const files: Source[] = await seen(drive);
        if (found.primary) {
            // Its Inbox goes too, as the folder it is
            const sent = await seen({ netId: null, nodeId: INBOX_NODE });
            const inbox = randomUUID();
            const inboxRules = from.rights.rules({ drive: { netId: null, nodeId: INBOX_NODE } }).own;
            if (sent.length) files.push({ id: inbox, folderId: null, type: 'folder', name: 'Inbox', fields: {}, imageId: null, access: inboxRules && rulesJson(inboxRules) as Prisma.JsonValue }, ...sent.map((f) => ({ ...f, folderId: f.folderId ?? inbox })));
        }
        const { id } = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, target.owner);
            const shard = await this.newStorage(tx, user, target, { kind: 'shard', name }, other && from.name);
            await this.copyRows(tx, user, target, { netId: null, nodeId: shard.id, folderId: null }, files, { fromName: other && from.name, keepAccess: !other });
            // Copied within the crew, it's as hard to get at as what it's of
            const { own } = from.rights.rules({ drive });
            if (!other && own) await tx.fileDriveAccess.create({ data: { crewId: owner.id, drive: driveKey({ netId: null, nodeId: shard.id }), access: rulesJson(own) } });
            return shard;
        });
        await this.library.refreshUsage(files.map((f) => f.imageId));
        if (other) this.tellShard(user, from, other, name, id, files);
        return { nodeId: id };
    }

    /**
     * A vehicle changing hands, between a crew and a runner: what's on its onboard Agent and its
     * NET Architecture goes with it. In the caller's transaction, once it's checked who can.
     */
    async carry(tx: Prisma.TransactionClient, user: Me, owner: FileOwner, to: FileOwner, vehicleId: string, netId: string | null): Promise<void> {
        const [from, target] = [await this.access(user, owner), await this.recipient(to)];
        for (const o of inOrder(owner, to)) await this.lock(tx, o);
        const top = await tx.storedFile.findMany({ where: { ...whose(owner), folderId: null, OR: [{ netId: null, nodeId: vehicleId }, ...(netId ? [{ netId }] : [])] }, select: COPIED });
        const files = [...top, ...(await this.inside(tx, owner, top.filter((f) => f.type === 'folder').map((f) => f.id)))];
        if (!files.every((f) => from.rights.file(f.id).take)) throw new ForbiddenException("Someone else's files are on its drives. Ask them to move them off first.");
        await this.roomFor(tx, target, files.length);
        await this.handOver(tx, to, files);
        await this.forgetDrives(tx, owner, { OR: [{ drive: driveKey({ netId: null, nodeId: vehicleId }) }, ...(netId ? [{ drive: { startsWith: `${netId}:` } }] : [])] });
    }

    // What a runner who died left (bank/estate.ts), in the caller's transaction, once an admin's said where it goes

    /** Files and folders, with everything in them, to someone else's Inbox. */
    async bequeath(tx: Prisma.TransactionClient, owner: FileOwner, to: FileOwner, ids: string[], fromName: string): Promise<void> {
        if (!ids.length) return;
        const target = await this.recipient(to);
        const rows = await tx.storedFile.findMany({ where: { id: { in: ids }, ...whose(owner) }, select: COPIED });
        const files = [...rows, ...(await this.inside(tx, owner, rows.filter((f) => f.type === 'folder').map((f) => f.id)))];
        await this.roomFor(tx, target, files.length);
        // updateMany: it doesn't say whose the row was, so the pages of both refresh (live/changes.ts)
        await tx.storedFile.updateMany({ where: { id: { in: rows.map((f) => f.id) } }, data: { netId: null, nodeId: INBOX_NODE, folderId: null, fromName } });
        await this.handOver(tx, to, files);
    }

    /** A storage that isn't their primary one, with what's on it. A crew only holds shards, so it gets what's on any other. */
    async bequeathStorage(tx: Prisma.TransactionClient, user: Me, owner: FileOwner, to: FileOwner, node: string, fromName: string): Promise<void> {
        const row = await this.storage(tx, owner, node);
        const files = await this.onDrive(tx, owner, { netId: null, nodeId: node });
        if (to.kind === 'crews' && row.kind !== 'shard') {
            await this.bequeath(tx, owner, to, (await tx.storedFile.findMany({ where: { ...whose(owner), netId: null, nodeId: node, folderId: null }, select: { id: true } })).map((f) => f.id), fromName);
            return;
        }
        const target = await this.recipient(to);
        await this.roomForStorage(tx, target);
        await this.roomFor(tx, target, files.length);
        await this.handOver(tx, to, files);
        await tx.fileStorage.updateMany({ where: { id: row.id }, data: { ...whose(to), fromName, byUserId: user.id, byName: user.name, createdAt: new Date() } });
    }

    /** Deletes files and folders with everything in them. Their pictures, for LibraryService.refreshUsage once it's done. */
    async erase(tx: Prisma.TransactionClient, owner: FileOwner, ids: string[]): Promise<(string | null)[]> {
        const rows = await tx.storedFile.findMany({ where: { id: { in: ids }, ...whose(owner) }, select: COPIED });
        const files = [...rows, ...(await this.inside(tx, owner, rows.filter((f) => f.type === 'folder').map((f) => f.id)))];
        await tx.storedFile.deleteMany({ where: { id: { in: files.map((f) => f.id) }, ...whose(owner) } });
        return files.map((f) => f.imageId);
    }

    /** Drives that aren't there any more, or aren't the crew's: nor are their permissions. */
    private async forgetDrives(tx: Db, owner: FileOwner, where: Prisma.FileDriveAccessWhereInput) {
        if (owner.kind === 'crews') await tx.fileDriveAccess.deleteMany({ where: { crewId: owner.id, ...where } });
    }

    /** Changes whose files these are, without their permissions: they go by where they end up. Their dates stay as they were. */
    private handOver(tx: Db, to: FileOwner, files: { id: string }[]) {
        const { crewId, runnerId } = whose(to);
        return tx.$executeRaw`UPDATE stored_files SET crew_id = ${crewId}::uuid, runner_id = ${runnerId}::uuid, access = NULL WHERE id = ANY(${files.map((f) => f.id)}::uuid[])`;
    }

    private holds(owner: FileOwner, kind: StorageKind) {
        if (owner.kind === 'crews' && kind !== 'shard') throw new BadRequestException('A crew only holds shards.');
    }

    private async newStorage(tx: Db, user: Me, access: Access, input: StorageInput, fromName: string | null) {
        await this.roomForStorage(tx, access);
        return tx.fileStorage.create({ data: { ...whose(access.owner), kind: input.kind, name: input.name, byUserId: user.id, byName: user.name, fromName } });
    }

    private async roomForStorage(tx: Db, { owner, name }: Access) {
        if ((await tx.fileStorage.count({ where: { ...whose(owner), main: false } })) >= MAX_STORAGES) throw new BadRequestException(`${name} can't keep more than ${MAX_STORAGES} storages. One has to go first.`);
    }

    /** One of theirs by its ID. The primary one isn't found this way, and vehicles' Agents go with the vehicle: those stay. */
    private async storage(db: Db, owner: FileOwner, node: string) {
        const row = await db.fileStorage.findFirst({ where: { id: node, ...whose(owner), main: false } });
        if (!row) throw this.noDrive({ netId: null });
        return row;
    }

    /** A storage and all that's on it, for someone who may take the lot. */
    private async whole(tx: Db, access: Access, node: string) {
        const row = await this.storage(tx, access.owner, node);
        const can = access.rights.drive({ netId: null, nodeId: node });
        if (!can.see) throw this.noDrive({ netId: null });
        if (!can.take) throw this.notTheirs();
        const files = await this.onDrive(tx, access.owner, { netId: null, nodeId: node });
        if (!files.every((f) => access.rights.file(f.id).take)) throw new ForbiddenException("Someone else's files are on it. Ask them to move them off first.");
        return { row, files };
    }

    // ---- Passing them on

    /** Sends copies of files, and folders with everything in them that they can see, to another character or a crew. Yours stay. */
    async send(user: Me, owner: FileOwner, picked: string[], to: FileOwner): Promise<void> {
        const from = await this.access(user, owner);
        if (same(to, owner)) throw new BadRequestException("It's there already.");
        const { rows, ids } = await this.pick(this.prisma, from, picked);
        const target = await this.recipient(to);
        const inside = await this.insideSeen(from, ids);
        await this.copyTo(user, target, null, [...rows.map((r) => ({ ...r, folderId: null })), ...inside], { fromName: from.name });
        this.tell(user, from, target, rows, inside);
    }

    /** Keeps a copy of a file someone sent with a message, among a character's or a crew's. */
    async keep(user: Me, owner: FileOwner, input: FileKeep): Promise<FileView> {
        const access = await this.access(user, owner);
        if (!this.chats) throw gone();
        if (!input.place && !access.rights.drive({ netId: null, nodeId: INBOX_NODE }).store) throw this.notAdding('its Inbox');
        const { file, from } = await this.chats.fileSent(user, input.chatFileId);
        const [id] = await this.copyTo(user, access, input.place, [{ ...file, folderId: null }], { fromName: from });
        return this.open(user, owner, id);
    }

    /**
     * Copies rows (those in no folder go at the top, the rest are under them) to a place, or the
     * Inbox. Returns the copies' IDs, in order.
     */
    private async copyTo(user: Me, to: Access, place: FilePlace | null, rows: Source[], as: CopyAs): Promise<string[]> {
        const ids = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, to.owner);
            const { at, depth } = place ? await this.placed(tx, to, place) : { at: { netId: null, nodeId: INBOX_NODE, folderId: null }, depth: 0 };
            if (rows.some((r) => !r.folderId && r.type === 'folder' && depth + tall(rows, r.id) > MAX_FOLDER_DEPTH)) throw this.tooDeep();
            return this.copyRows(tx, user, to, at, rows, as);
        });
        await this.library.refreshUsage(rows.map((r) => r.imageId));
        return ids;
    }

    /**
     * Writes copies of rows, keeping folders together: any whose folder isn't among them goes to
     * `at`. Returns the copies' IDs, in order.
     */
    private async copyRows(tx: Db, user: Me, to: Access, at: At, rows: Source[], { fromName, keepAccess }: CopyAs): Promise<string[]> {
        const ids = new Map(rows.map((r) => [r.id, randomUUID() as string]));
        await this.roomFor(tx, to, rows.length);
        const data = rows.map((r) => {
            const folderId = r.folderId && ids.get(r.folderId);
            return {
                id: ids.get(r.id)!,
                ...whose(to.owner),
                ...(folderId ? { netId: null, nodeId: null, folderId } : at),
                type: r.type,
                name: r.name,
                fields: fieldsOf(r.fields),
                imageId: r.imageId,
                byUserId: user.id,
                byName: user.name,
                fromName: fromName ?? r.fromName ?? null,
                access: keepAccess && r.access ? (r.access as Prisma.InputJsonValue) : Prisma.DbNull,
            };
        });
        if (data.length) await tx.storedFile.createMany({ data });
        return [...ids.values()];
    }

    /** Tells whoever got it: the runner's player in their DEADLINE chat, or the crew in its chat. */
    private tell(user: Me, from: Access, to: Access, rows: Source[], inside: Source[]) {
        const within = (id: string): number => inside.filter((f) => f.folderId === id).reduce((n, f) => n + (f.type === 'folder' ? within(f.id) : 1), 0);
        const lines = rows.map((r) => (r.type === 'folder' ? `**${r.name}**, with ${filesOf(within(r.id))} in it.` : `**${fileName({ name: r.name, type: r.type as FileKind })}**`));
        const folders = rows.filter((r) => r.type === 'folder').length;
        const what = rows.length === 1 ? (folders ? 'a folder' : 'a file') : `${rows.length} ${!folders ? 'files' : folders === rows.length ? 'folders' : 'files and folders'}`;
        this.say(user, to, { icon: '📁', title: `${from.name} sent ${them(to)} ${what}`, lines: lines.length > TOLD ? [...lines.slice(0, TOLD - 1), `And ${lines.length - TOLD + 1} more.`] : lines, at: INBOX_NODE });
    }

    private tellShard(user: Me, from: Access, to: Access, name: string, node: string, on: { type: string }[]) {
        this.say(user, to, { icon: '💾', title: `${from.name} gave ${them(to)} a shard`, lines: [`**${name}**, with ${filesOf(on.filter((f) => f.type !== 'folder').length)} on it.`], at: node });
    }

    private say(user: Me, to: Access, { icon, title, lines, at }: { icon: string; title: string; lines: string[]; at: string }) {
        if (!this.chats) return;
        const notice: ChatNoticeView = { icon, title, lines, fields: [], tone: 'cyan', link: { label: 'Open files', path: `/${to.owner.kind}/${to.slug}/files?at=${at}` } };
        const said = to.owner.kind === 'crews' ? this.chats.announce(to.owner.id, notice) : to.playerId && to.playerId !== user.id ? this.chats.system(to.playerId, '', [], notice) : null;
        said?.catch((err: unknown) => this.logger.warn(`Couldn't tell ${to.name} about a file: ${err}`));
    }

    // ---- Where things are

    /**
     * Every drive: the Inbox (while there's a primary storage for it), the storages (a runner's
     * primary one first), then the File nodes: a crew's HQ's then each vehicle's, after its onboard
     * Agent, or the runner's player's own. Only the ones they can see.
     */
    private async drives(db: Db, access: Access): Promise<FileDrive[]> {
        const { owner, playerId, rights } = access;
        const runner = owner.kind === 'runners';
        const can = (d: { netId: string | null; nodeId: string }) => {
            const { store, manage } = rights.drive(d);
            return { canAdd: store, canShare: !runner && manage, ruled: rights.rules({ drive: d }).own !== null };
        };
        const own = (nodeId: string, name: string, storage: FileDrive['storage']): FileDrive => ({ netId: null, nodeId, name, floor: null, dv: null, group: null, storage, primary: false, ...can({ netId: null, nodeId }) });
        const nets =
            runner && !playerId
                ? []
                : await db.netArchitecture.findMany({
                      where: runner ? { ownerId: playerId, crewId: null } : { crewId: owner.id },
                      select: { id: true, kind: true, name: true, design: true, vehicleId: true },
                      orderBy: [{ kind: 'asc' }, { createdAt: 'asc' }],
                  });
        const [crew, vehicles] = await Promise.all([
            runner ? null : db.crew.findUnique({ where: { id: owner.id }, select: { primaryDrive: true } }),
            db.vehicle.findMany({ where: whose(owner), select: { id: true, name: true, nickname: true, upgrades: true }, orderBy: [{ garage: 'desc' }, { createdAt: 'asc' }] }),
        ]);
        const nodesOf = (n: (typeof nets)[number], group: string): FileDrive[] => {
            const design = netDesign.safeParse(n.design);
            return design.success ? fileNodes(design.data).map((node) => ({ netId: n.id, ...node, group, storage: null, primary: false, ...can({ netId: n.id, nodeId: node.nodeId }) })) : [];
        };
        const nodes = [
            ...nets.filter((n) => !n.vehicleId).flatMap((n) => nodesOf(n, n.kind === 'hq' ? 'HQ' : n.name || 'NET Architecture')),
            ...vehicles.flatMap((v) => {
                const group = v.nickname || v.name || 'Vehicle';
                // Its Communications Center's: nobody's to rename or delete, and it goes with the upgrade
                const agent: FileDrive = { ...own(v.id, 'Onboard Agent', { kind: 'agent', main: false, from: null, canEdit: false }), group };
                return [...(hasOnboardAgent(stringList(v.upgrades)) ? [agent] : []), ...nets.filter((n) => n.vehicleId === v.id).flatMap((n) => nodesOf(n, group))];
            }),
        ];
        const rows = await db.fileStorage.findMany({ where: whose(owner), orderBy: { createdAt: 'asc' } });
        const main = rows.find((s) => s.main) ?? { kind: DEFAULT_STORAGE, name: STORAGE_KINDS[DEFAULT_STORAGE] };
        const drives = [
            ...(runner ? [own(MAIN_NODE, main.name, { kind: main.kind as StorageKind, main: true, from: null, canEdit: true })] : []),
            ...rows.filter((s) => !s.main).map((s) => own(s.id, s.name, { kind: s.kind as StorageKind, main: false, from: s.fromName, canEdit: rights.drive({ netId: null, nodeId: s.id }).take })),
            ...nodes,
        ];
        const primary = (crew && drives.find((d) => driveKey(d) === crew.primaryDrive && mayBePrimary(d))) || drives.find(mayBePrimary);
        if (primary) primary.primary = true;
        return [...(primary ? [own(INBOX_NODE, 'Inbox', null)] : []), ...drives].filter((d) => rights.drive(d).see);
    }

    /** The columns for a place they can add to, the folders above it (itself included), and how deep something in it sits. */
    private async placed(db: Db, access: Access, place: FilePlace) {
        if ('nodeId' in place) {
            if (isInbox(place)) throw new BadRequestException('The Inbox is for what others send. Pick somewhere else.');
            const drive = (await this.drives(db, access)).find((d) => driveKey(d) === driveKey(place));
            if (!drive) throw this.noDrive(place);
            if (!drive.canAdd) throw this.notAdding(drive.name);
            return { at: { netId: place.netId, nodeId: place.nodeId, folderId: null }, depth: 0, path: [] as string[] };
        }
        const can = access.rights.file(place.folderId);
        if (!can.see) throw new NotFoundException('That folder is gone.');
        const path: string[] = [];
        let next: string | null = place.folderId;
        while (next && !path.includes(next)) {
            const folder: { id: string; folderId: string | null } | null = await db.storedFile.findFirst({ where: { id: next, ...whose(access.owner), type: 'folder' }, select: { id: true, folderId: true } });
            if (!folder) throw new NotFoundException('That folder is gone.');
            path.push(folder.id);
            next = folder.folderId;
        }
        if (!can.store) throw this.notAdding('that folder');
        return { at: { netId: null, nodeId: null, folderId: place.folderId }, depth: path.length, path };
    }

    /** Everything on a drive: what's at the top, then what's in its folders. */
    private async onDrive(db: Db, owner: FileOwner, { netId, nodeId }: { netId: string | null; nodeId: string }) {
        const top = await db.storedFile.findMany({ where: { ...whose(owner), netId, nodeId, folderId: null }, select: COPIED });
        return [...top, ...(await this.inside(db, owner, top.filter((f) => f.type === 'folder').map((f) => f.id)))];
    }

    /** What's picked, all of it there for them to see, less what's in a folder that's picked too. */
    private async pick(db: Db, { owner, rights }: Access, picked: string[]): Promise<{ rows: StoredFile[]; ids: string[] }> {
        const found = new Map((await db.storedFile.findMany({ where: { id: { in: picked }, ...whose(owner) } })).map((r) => [r.id, r]));
        if (!picked.every((id) => found.has(id) && rights.file(id).see)) throw gone();
        const ids = picked.length > 1 ? tops(await db.storedFile.findMany({ where: whose(owner), select: { id: true, folderId: true } }), picked) : picked;
        return { rows: ids.map((id) => found.get(id)!), ids };
    }

    /** Everything under these folders that they can see. */
    private async insideSeen({ owner, rights }: Access, folderIds: string[]) {
        return (await this.inside(this.prisma, owner, folderIds)).filter((f) => rights.file(f.id).see);
    }

    /** Everything under these folders, at any depth. */
    private async inside(db: Db, owner: FileOwner, folderIds: string[]) {
        if (!folderIds.length) return [];
        const rows = await db.storedFile.findMany({ where: { ...whose(owner), folderId: { not: null } }, select: COPIED });
        const found: (typeof rows)[number][] = [];
        const level = [...folderIds];
        for (let id = level.pop(); id; id = level.pop()) {
            for (const row of rows.filter((r) => r.folderId === id)) {
                found.push(row);
                level.push(row.id);
            }
        }
        return found;
    }

    private async add(user: Me, access: Access, place: FilePlace, data: { type: FileKind | 'folder'; name: string; fields?: Record<string, string>; imageId?: string | null }): Promise<StoredFile> {
        return this.prisma.$transaction(async (tx) => {
            await this.lock(tx, access.owner);
            const { at, depth } = await this.placed(tx, access, place);
            if (data.type === 'folder' && depth >= MAX_FOLDER_DEPTH) throw this.tooDeep();
            await this.roomFor(tx, access, 1);
            return tx.storedFile.create({ data: { ...whose(access.owner), ...at, ...data, byUserId: user.id, byName: user.name } });
        });
    }

    private async roomFor(tx: Db, { owner, name }: Access, more: number) {
        if ((await tx.storedFile.count({ where: whose(owner) })) + more > MAX_FILES) throw new BadRequestException(`${name} can't keep more than ${MAX_FILES} files and folders. Some have to go first.`);
    }

    /** One change to where things are at a time, so two moves can't put folders inside each other. */
    private lock(tx: Prisma.TransactionClient, { kind, id }: FileOwner) {
        return kind === 'crews' ? tx.$queryRaw`SELECT id FROM crews WHERE id = ${id}::uuid FOR UPDATE` : tx.$queryRaw`SELECT id FROM runners WHERE id = ${id}::uuid FOR UPDATE`;
    }

    // ---- What's in them

    private fields(type: FileKind, fields: Record<string, string>) {
        try {
            return cleanFields(type, fields);
        } catch (err) {
            throw new BadRequestException((err as Error).message);
        }
    }

    /** The picture to keep: only for kinds that hold one, and a new one has to be an upload that's still there. */
    private async picture(type: FileKind, fields: Record<string, string>, imageId: string | null, had: string | null) {
        if (!imageId || !holdsPicture(type, fields)) return null;
        if (imageId !== had && !(await this.library.exists(imageId))) throw new BadRequestException('That picture is gone. Upload it again.');
        return imageId;
    }

    private viewer(access: Access, drives: FileDrive[]) {
        const live = new Set(drives.map(driveKey));
        return (row: Listed): FileRow => {
            const { store, take, manage } = access.rights.file(row.id);
            const at = row.nodeId ? { netId: row.netId, nodeId: row.nodeId } : null;
            return {
                id: row.id,
                type: row.type as FileRow['type'],
                name: row.name,
                folderId: row.folderId,
                drive: at && live.has(driveKey(at)) ? at : null,
                by: row.byName,
                from: row.fromName,
                updatedAt: row.updatedAt.getTime(),
                canEdit: take,
                canMove: this.mayMove(access, row, live),
                canAdd: row.type === 'folder' && store,
                canShare: !!access.crew && manage,
                ruled: row.access !== null,
            };
        };
    }

    /** What they can change, and what's waiting to be put away: in the Inbox, or unsorted. `live`: the drives there are */
    private mayMove({ rights }: Access, row: Pick<StoredFile, 'id' | 'folderId' | 'netId' | 'nodeId'>, live: ReadonlySet<string>) {
        const { store, take } = rights.file(row.id);
        if (take) return true;
        const at = { netId: row.netId, nodeId: row.nodeId ?? '' };
        return !row.folderId && store && (isInbox(at) || !live.has(driveKey(at)));
    }

    /** Rows as they're listed, now: after a change, what can be done with them may have changed too. */
    private async views(user: Me, owner: FileOwner, ids: string[]): Promise<FileRow[]> {
        const access = await this.access(user, owner);
        const [drives, rows] = await Promise.all([this.drives(this.prisma, access), this.prisma.storedFile.findMany({ where: { id: { in: ids }, ...whose(owner) }, select: LISTED })]);
        const view = this.viewer(access, drives);
        return ids.flatMap((id) => rows.filter((r) => r.id === id).map(view));
    }

    private async open(user: Me, owner: FileOwner, fileId: string): Promise<FileView> {
        const [view] = await this.views(user, owner, [fileId]);
        const row = view && (await this.prisma.storedFile.findUnique({ where: { id: fileId }, select: { type: true, fields: true, imageId: true } }));
        if (!row) throw gone();
        return { ...view, type: row.type as FileKind, fields: fieldsOf(row.fields), imageId: row.imageId };
    }

    private async row({ owner, rights }: Access, fileId: string): Promise<StoredFile> {
        const row = rights.file(fileId).see ? await this.prisma.storedFile.findFirst({ where: { id: fileId, ...whose(owner) } }) : null;
        if (!row || (row.type !== 'folder' && !(row.type in FILE_TYPES))) throw gone();
        return row;
    }

    // ---- Who can do what

    private async access(user: Me, owner: FileOwner): Promise<Access> {
        if (owner.kind === 'crews') {
            const crew = await this.crews.get(owner.id);
            if (!canSeeInventory(user, crew)) throw new ForbiddenException('Only the crew can see its files.');
            return { owner, name: crew.name, slug: crew.slug, playerId: null, crew, rights: await fileRights(this.prisma, user, crew) };
        }
        const runner = await this.prisma.runner.findUnique({ where: { id: owner.id }, select: { handle: true, slug: true, ownerId: true } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException(`Only ${runner.handle}'s player can see their files.`);
        return { owner, name: runner.handle, slug: runner.slug, playerId: runner.ownerId, crew: null, rights: EVERYTHING };
    }

    /** Any character who's still around, or a crew. Nothing of theirs is shown to the sender. What an NPC gets is the admins' to see. */
    private async recipient(owner: FileOwner): Promise<Access> {
        if (owner.kind === 'crews') {
            const crew = await this.prisma.crew.findUnique({ where: { id: owner.id }, select: { name: true, slug: true } });
            if (!crew) throw new NotFoundException('No such crew.');
            return { owner, ...crew, playerId: null, crew: null, rights: EVERYTHING };
        }
        const runner = await this.prisma.runner.findUnique({ where: { id: owner.id }, select: { handle: true, slug: true, ownerId: true, status: true } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        return { owner, name: runner.handle, slug: runner.slug, playerId: runner.ownerId, crew: null, rights: EVERYTHING };
    }

    private notTheirs() {
        return new ForbiddenException('Only whoever added it can change that, and whoever its permissions let.');
    }

    private notAdding(name: string) {
        return new ForbiddenException(`You can't add anything to ${name}.`);
    }

    private noDrive({ netId }: { netId: string | null }) {
        return new NotFoundException(netId ? "That File node isn't in the architecture any more." : "That storage isn't here any more.");
    }

    private tooDeep() {
        return new BadRequestException(`Folders go ${MAX_FOLDER_DEPTH} deep at most.`);
    }
}
