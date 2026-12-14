import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Prisma, type StoredFile } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { ChatsService } from '../chats/chats.service';
import { CrewsService } from '../crews/crews.service';
import { LibraryService } from '../library/library.service';
import { type Db, PrismaService } from '../prisma/prisma.service';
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
import type { ChatNoticeView, Me } from '../shared/schemas';

/** Everything about a file but what's in it, for the list. */
const LISTED = { id: true, type: true, name: true, folderId: true, netId: true, nodeId: true, byUserId: true, byName: true, fromName: true, updatedAt: true } satisfies Prisma.StoredFileSelect;
type Listed = Pick<StoredFile, keyof typeof LISTED>;
/** What copying, giving and deleting need to know */
const COPIED = { id: true, folderId: true, type: true, name: true, fields: true, imageId: true, byUserId: true, fromName: true } satisfies Prisma.StoredFileSelect;
/** What a copy is made from */
type Source = { id: string; folderId: string | null; type: string; name: string; fields: unknown; imageId: string | null; fromName?: string | null };
/** Where a row is kept: its columns */
type At = { netId: string | null; nodeId: string | null; folderId: string | null };

/** Whose files, and whether the one asking can change all of them or only what they added. */
interface Access {
    owner: FileOwner;
    /** The crew's name or the character's alias */
    name: string;
    slug: string;
    /** The player behind a runner's files. Null for crews and NPCs. */
    playerId: string | null;
    all: boolean;
    /** Who else can change things, for when they can't */
    others: string;
}

/** Who a notice says got something */
const them = (to: Access) => (to.owner.kind === 'crews' ? 'the crew' : to.name);
/** How many folders deep a folder goes, itself included, among `rows`. */
const tall = (rows: { id: string; folderId: string | null; type: string }[], id: string): number => 1 + Math.max(0, ...rows.filter((f) => f.type === 'folder' && f.folderId === id).map((f) => tall(rows, f.id)));

/** Shards change hands, so an Inbox can't be on one */
const mayBePrimary = (d: FileDrive) => !isInbox(d) && d.storage?.kind !== 'shard';

const gone = () => new NotFoundException("That isn't here any more.");
const whose = (o: FileOwner) => (o.kind === 'crews' ? { crewId: o.id, runnerId: null } : { crewId: null, runnerId: o.id });

/**
 * The files crews and runners keep, on drives: the File nodes of a crew's HQ's and vehicles' NET
 * Architectures and its vehicles' onboard Agents, and for a runner their storages (a primary one,
 * and any they add), their vehicles' onboard Agents and the File nodes of their player's own architectures. Crews can hold shards
 * too. The Inbox is a folder on the primary storage: a crew's is whichever drive is picked, or the
 * first that can be, and it has no Inbox while it has none (what's sent waits unsorted). A crew's players all see its files and add to them; whoever put something there
 * changes, moves or deletes it, and so do those who design the crew's NET. A runner's are their
 * player's. An NPC has no player, so what it's given is only the admins' to see, here and in
 * AllFilesService. Taking a File node or a vehicle away deletes nothing: what was on it is left unsorted.
 *
 * Sending makes a copy, like copying any file, in the other's Inbox. Anyone in a crew can move
 * things out of its Inbox. A shard can also be given: it changes hands, with everything on it.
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
        const [drives, rows] = await Promise.all([this.drives(this.prisma, user, access), this.prisma.storedFile.findMany({ where: whose(owner), select: LISTED })]);
        // Folders first, then by name
        const files = rows.map(this.viewer(user, access, drives)).sort((a, b) => Number(b.type === 'folder') - Number(a.type === 'folder') || a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true }));
        return { drives, files, canSetPrimary: owner.kind === 'crews' && access.all };
    }

    async get(user: Me, owner: FileOwner, fileId: string): Promise<FileView> {
        const access = await this.access(user, owner);
        const row = await this.row(owner, fileId);
        if (row.type === 'folder') throw gone();
        return this.open(user, access, row);
    }

    async addFolder(user: Me, owner: FileOwner, input: FolderInput): Promise<FileRow> {
        const access = await this.access(user, owner);
        return this.rowView(user, access, await this.add(user, access, input.place, { type: 'folder', name: input.name }));
    }

    async addFile(user: Me, owner: FileOwner, input: FileInput): Promise<FileView> {
        const access = await this.access(user, owner);
        const fields = this.fields(input.type, input.fields);
        const imageId = await this.picture(input.type, fields, input.imageId, null);
        const row = await this.add(user, access, input.place, { type: input.type, name: input.name, fields, imageId });
        await this.library.refreshUsage([imageId]);
        return this.open(user, access, row);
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
            const { at, depth } = await this.placed(tx, user, access, 'folderId' in to ? to : to.place);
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
        return access && { ...owner, name: access.name, slug: access.slug, folderId, folder: row.name };
    }

    /** What a place is called ("Moxes: Loot / Jobs"), or null when it's gone or the one asking can't keep things there. */
    async placeName(user: Me, owner: FileOwner, place: FilePlace): Promise<string | null> {
        try {
            const access = await this.access(user, owner);
            await this.placed(this.prisma, user, access, place);
            const at = 'folderId' in place ? (await this.row(owner, place.folderId)).name : (await this.drives(this.prisma, user, access)).find((d) => driveKey(d) === driveKey(place))!.name;
            return `${access.name}: ${at}`;
        } catch (err) {
            if (err instanceof HttpException) return null;
            throw err;
        }
    }

    /** Renames a folder, or saves what's in a file. */
    async save(user: Me, owner: FileOwner, fileId: string, input: FileEdit): Promise<FileRow> {
        const access = await this.access(user, owner);
        const row = await this.row(owner, fileId);
        if (!this.mayEdit(user, access, row)) throw this.notTheirs(access);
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
        return this.rowView(user, access, await this.row(owner, fileId));
    }

    /** Into another folder or drive, a folder with everything in it. */
    async move(user: Me, owner: FileOwner, fileId: string, place: FilePlace): Promise<FileRow> {
        const access = await this.access(user, owner);
        const row = await this.row(owner, fileId);
        if (!(await this.rowView(user, access, row)).canMove) throw this.notTheirs(access);
        const moved = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, owner);
            const { at, depth, path } = await this.placed(tx, user, access, place);
            if (path.includes(fileId)) throw new BadRequestException("A folder can't go inside itself.");
            if (row.type === 'folder' && depth + tall(await this.inside(tx, owner, [fileId]), fileId) > MAX_FOLDER_DEPTH) throw this.tooDeep();
            return tx.storedFile.update({ where: { id: fileId }, data: { ...at, updatedAt: row.updatedAt } });
        });
        return this.rowView(user, access, moved);
    }

    /** Another of a file, or of a folder with everything in it, somewhere among the same files. Whoever sees it can. */
    async copy(user: Me, owner: FileOwner, fileId: string, place: FilePlace): Promise<FileRow> {
        const access = await this.access(user, owner);
        const row = await this.row(owner, fileId);
        const inside = row.type === 'folder' ? await this.inside(this.prisma, owner, [fileId]) : [];
        // Next to the one it's of, its name says which is which
        const beside = 'folderId' in place ? place.folderId === row.folderId : !!row.nodeId && driveKey({ netId: row.netId, nodeId: row.nodeId }) === driveKey(place);
        const [id] = await this.copyTo(user, access, place, [{ ...row, name: beside ? copyName(row.name) : row.name }, ...inside]);
        return this.rowView(user, access, await this.row(owner, id));
    }

    /** A folder goes with everything in it: only a crew's NET designers take someone else's files with it. */
    async remove(user: Me, owner: FileOwner, fileId: string): Promise<void> {
        const access = await this.access(user, owner);
        const pictures = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, owner);
            const row = await tx.storedFile.findFirst({ where: { id: fileId, ...whose(owner) } });
            if (!row) return [];
            const all = [row, ...(await this.inside(tx, owner, [fileId]))];
            if (!this.mayEdit(user, access, row)) throw this.notTheirs(access);
            if (!all.every((f) => this.mayEdit(user, access, f))) throw new ForbiddenException("Someone else's files are in there. Ask them to move them out first.");
            await tx.storedFile.delete({ where: { id: fileId } });
            return all.map((f) => f.imageId);
        });
        await this.library.refreshUsage(pictures);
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
            if (!this.mayEdit(user, access, row)) throw this.notTheirs(access);
            await tx.fileStorage.update({ where: { id: row.id }, data });
        });
    }

    /** Puts a crew's Inbox on another of its drives. A runner's is always on their own. */
    async setPrimary(user: Me, owner: FileOwner, drive: { netId: string | null; nodeId: string }): Promise<void> {
        const access = await this.access(user, owner);
        if (owner.kind !== 'crews') throw new BadRequestException("A runner's primary storage stays. Rename it or change its type.");
        if (!access.all) throw new ForbiddenException(`Only ${access.others} can change that.`);
        const found = (await this.drives(this.prisma, user, access)).find((d) => driveKey(d) === driveKey(drive));
        if (!found) throw this.noDrive(drive);
        if (!mayBePrimary(found)) throw new BadRequestException("A primary storage can't be a shard: those change hands.");
        await this.prisma.crew.update({ where: { id: owner.id }, data: { primaryDrive: driveKey(found) } });
    }

    /** A storage goes with everything on it, like a folder. The primary one stays. */
    async removeStorage(user: Me, owner: FileOwner, node: string): Promise<void> {
        const access = await this.access(user, owner);
        const pictures = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, owner);
            const { row, files } = await this.whole(tx, user, access, node);
            await tx.storedFile.deleteMany({ where: { id: { in: files.map((f) => f.id) } } });
            await tx.fileStorage.delete({ where: { id: row.id } });
            return files.map((f) => f.imageId);
        });
        await this.library.refreshUsage(pictures);
    }

    /** Hands a shard to another character or a crew, with everything on it. It's gone from here. */
    async give(user: Me, owner: FileOwner, node: string, to: FileOwner): Promise<void> {
        const from = await this.access(user, owner);
        if (to.kind === owner.kind && to.id === owner.id) throw new BadRequestException("It's there already.");
        const target = await this.recipient(to);
        const { name, files } = await this.prisma.$transaction(async (tx) => {
            // Always in the same order, so two giving each other shards at once don't wait on one another
            for (const o of [owner, to].sort((a, b) => (a.kind + a.id < b.kind + b.id ? -1 : 1))) await this.lock(tx, o);
            const { row, files } = await this.whole(tx, user, from, node);
            if (row.kind !== 'shard') throw new BadRequestException('Only shards change hands. Copy it onto one instead.');
            await this.roomForStorage(tx, target);
            await this.roomFor(tx, target, files.length);
            await this.handOver(tx, to, files);
            const { crewId, runnerId } = whose(to);
            // updateMany: it doesn't say whose the row was or is, so the pages of both refresh (live/changes.ts)
            await tx.fileStorage.updateMany({ where: { id: row.id }, data: { crewId, runnerId, fromName: from.name, byUserId: user.id, byName: user.name, createdAt: new Date() } });
            return { name: row.name, files };
        });
        this.tellShard(user, from, target, name, node, files);
    }

    /** Copies everything on a drive (a storage, the Inbox or a File node) onto a new shard, yours or someone else's. */
    async copyDrive(user: Me, owner: FileOwner, { drive, name, to }: StorageCopy): Promise<{ nodeId: string }> {
        const from = await this.access(user, owner);
        const other = to && (to.kind !== owner.kind || to.id !== owner.id) ? await this.recipient(to) : null;
        const target = other ?? from;
        const found = (await this.drives(this.prisma, user, from)).find((d) => driveKey(d) === driveKey(drive));
        if (!found) throw this.noDrive(drive);
        const files: Source[] = await this.onDrive(this.prisma, owner, drive);
        if (found.primary) {
            // Its Inbox goes too, as the folder it is
            const sent = await this.onDrive(this.prisma, owner, { netId: null, nodeId: INBOX_NODE });
            const inbox = randomUUID();
            if (sent.length) files.push({ id: inbox, folderId: null, type: 'folder', name: 'Inbox', fields: {}, imageId: null }, ...sent.map((f) => ({ ...f, folderId: f.folderId ?? inbox })));
        }
        const { id } = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, target.owner);
            const shard = await this.newStorage(tx, user, target, { kind: 'shard', name }, other && from.name);
            await this.copyRows(tx, user, target, { netId: null, nodeId: shard.id, folderId: null }, files, other && from.name);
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
        for (const o of [owner, to].sort((a, b) => (a.kind + a.id < b.kind + b.id ? -1 : 1))) await this.lock(tx, o);
        const top = await tx.storedFile.findMany({ where: { ...whose(owner), folderId: null, OR: [{ netId: null, nodeId: vehicleId }, ...(netId ? [{ netId }] : [])] }, select: COPIED });
        const files = [...top, ...(await this.inside(tx, owner, top.filter((f) => f.type === 'folder').map((f) => f.id)))];
        if (!files.every((f) => this.mayEdit(user, from, f))) throw new ForbiddenException("Someone else's files are on its drives. Ask them to move them off first.");
        await this.roomFor(tx, target, files.length);
        await this.handOver(tx, to, files);
    }

    /** Changes whose files these are, and nothing else: their dates stay as they were. */
    private handOver(tx: Db, to: FileOwner, files: { id: string }[]) {
        const { crewId, runnerId } = whose(to);
        return tx.$executeRaw`UPDATE stored_files SET crew_id = ${crewId}::uuid, runner_id = ${runnerId}::uuid WHERE id = ANY(${files.map((f) => f.id)}::uuid[])`;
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
    private async whole(tx: Db, user: Me, access: Access, node: string) {
        const row = await this.storage(tx, access.owner, node);
        if (!this.mayEdit(user, access, row)) throw this.notTheirs(access);
        const files = await this.onDrive(tx, access.owner, { netId: null, nodeId: node });
        if (!files.every((f) => this.mayEdit(user, access, f))) throw new ForbiddenException("Someone else's files are on it. Ask them to move them off first.");
        return { row, files };
    }

    // ---- Passing them on

    /** Sends a copy of a file, or a folder with everything in it, to another character or a crew. Yours stays. */
    async send(user: Me, owner: FileOwner, fileId: string, to: FileOwner): Promise<void> {
        const from = await this.access(user, owner);
        if (to.kind === owner.kind && to.id === owner.id) throw new BadRequestException("It's there already.");
        const row = await this.row(owner, fileId);
        const target = await this.recipient(to);
        const inside = row.type === 'folder' ? await this.inside(this.prisma, owner, [fileId]) : [];
        await this.copyTo(user, target, null, [row, ...inside], from.name);
        this.tell(user, from, target, row, inside.filter((f) => f.type !== 'folder').length);
    }

    /** Keeps a copy of a file someone sent with a message, among a character's or a crew's. */
    async keep(user: Me, owner: FileOwner, input: FileKeep): Promise<FileView> {
        const access = await this.access(user, owner);
        if (!this.chats) throw gone();
        const { file, from } = await this.chats.fileSent(user, input.chatFileId);
        const [id] = await this.copyTo(user, access, input.place, [{ ...file, folderId: null }], from);
        return this.open(user, access, await this.row(owner, id));
    }

    /**
     * Copies rows (the first is the top one, the rest are under it) to a place, or the Inbox.
     * Returns the copies' IDs, in order.
     */
    private async copyTo(user: Me, to: Access, place: FilePlace | null, rows: Source[], fromName?: string): Promise<string[]> {
        const ids = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, to.owner);
            const { at, depth } = place ? await this.placed(tx, user, to, place) : { at: { netId: null, nodeId: INBOX_NODE, folderId: null }, depth: 0 };
            if (rows[0].type === 'folder' && depth + tall(rows, rows[0].id) > MAX_FOLDER_DEPTH) throw this.tooDeep();
            return this.copyRows(tx, user, to, at, rows, fromName);
        });
        await this.library.refreshUsage(rows.map((r) => r.imageId));
        return ids;
    }

    /**
     * Writes copies of rows, keeping folders together: any whose folder isn't among them goes to
     * `at`. Returns the copies' IDs, in order. No `fromName`: they say who sent them as before.
     */
    private async copyRows(tx: Db, user: Me, to: Access, at: At, rows: Source[], fromName?: string | null): Promise<string[]> {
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
            };
        });
        if (data.length) await tx.storedFile.createMany({ data });
        return [...ids.values()];
    }

    /** Tells whoever got it: the runner's player in their DEADLINE chat, or the crew in its chat. */
    private tell(user: Me, from: Access, to: Access, row: Source, inside: number) {
        const folder = row.type === 'folder';
        const line = folder ? `**${row.name}**, with ${inside === 1 ? '1 file' : `${inside} files`} in it.` : `**${fileName({ name: row.name, type: row.type as FileKind })}**`;
        this.say(user, to, { icon: '📁', title: `${from.name} sent ${them(to)} a ${folder ? 'folder' : 'file'}`, line, at: INBOX_NODE });
    }

    private tellShard(user: Me, from: Access, to: Access, name: string, node: string, on: { type: string }[]) {
        const files = on.filter((f) => f.type !== 'folder').length;
        this.say(user, to, { icon: '💾', title: `${from.name} gave ${them(to)} a shard`, line: `**${name}**, with ${files === 1 ? '1 file' : `${files} files`} on it.`, at: node });
    }

    private say(user: Me, to: Access, { icon, title, line, at }: { icon: string; title: string; line: string; at: string }) {
        if (!this.chats) return;
        const notice: ChatNoticeView = { icon, title, lines: [line], fields: [], tone: 'cyan', link: { label: 'Open files', path: `/${to.owner.kind}/${to.slug}/files?at=${at}` } };
        const said = to.owner.kind === 'crews' ? this.chats.announce(to.owner.id, notice) : to.playerId && to.playerId !== user.id ? this.chats.system(to.playerId, '', [], notice) : null;
        said?.catch((err: unknown) => this.logger.warn(`Couldn't tell ${to.name} about a file: ${err}`));
    }

    // ---- Where things are

    /**
     * Every drive: the Inbox (while there's a primary storage for it), the storages (a runner's
     * primary one first), then the File nodes: a crew's HQ's then each vehicle's, after its onboard
     * Agent, or the runner's player's own.
     */
    private async drives(db: Db, user: Me, access: Access): Promise<FileDrive[]> {
        const { owner, playerId } = access;
        const runner = owner.kind === 'runners';
        const own = (nodeId: string, name: string, storage: FileDrive['storage']): FileDrive => ({ netId: null, nodeId, name, floor: null, dv: null, group: null, storage, primary: false });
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
            return design.success ? fileNodes(design.data).map((node) => ({ netId: n.id, ...node, group, storage: null, primary: false })) : [];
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
            ...rows.filter((s) => !s.main).map((s) => own(s.id, s.name, { kind: s.kind as StorageKind, main: false, from: s.fromName, canEdit: this.mayEdit(user, access, s) })),
            ...nodes,
        ];
        const primary = (crew && drives.find((d) => driveKey(d) === crew.primaryDrive && mayBePrimary(d))) || drives.find(mayBePrimary);
        if (!primary) return drives;
        primary.primary = true;
        return [own(INBOX_NODE, 'Inbox', null), ...drives];
    }

    /** The columns for a place, the folders above it (itself included), and how deep something in it sits. */
    private async placed(db: Db, user: Me, access: Access, place: FilePlace) {
        if ('nodeId' in place) {
            if (isInbox(place)) throw new BadRequestException('The Inbox is for what others send. Pick somewhere else.');
            if (!(await this.drives(db, user, access)).some((d) => driveKey(d) === driveKey(place))) throw this.noDrive(place);
            return { at: { netId: place.netId, nodeId: place.nodeId, folderId: null }, depth: 0, path: [] as string[] };
        }
        const path: string[] = [];
        let next: string | null = place.folderId;
        while (next && !path.includes(next)) {
            const folder: { id: string; folderId: string | null } | null = await db.storedFile.findFirst({ where: { id: next, ...whose(access.owner), type: 'folder' }, select: { id: true, folderId: true } });
            if (!folder) throw new NotFoundException('That folder is gone.');
            path.push(folder.id);
            next = folder.folderId;
        }
        return { at: { netId: null, nodeId: null, folderId: place.folderId }, depth: path.length, path };
    }

    /** Everything on a drive: what's at the top, then what's in its folders. */
    private async onDrive(db: Db, owner: FileOwner, { netId, nodeId }: { netId: string | null; nodeId: string }) {
        const top = await db.storedFile.findMany({ where: { ...whose(owner), netId, nodeId, folderId: null }, select: COPIED });
        return [...top, ...(await this.inside(db, owner, top.filter((f) => f.type === 'folder').map((f) => f.id)))];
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
            const { at, depth } = await this.placed(tx, user, access, place);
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

    private viewer(user: Me, access: Access, drives: FileDrive[]) {
        const live = new Set(drives.map(driveKey));
        return (row: Listed): FileRow => {
            const at = row.nodeId ? { netId: row.netId, nodeId: row.nodeId } : null;
            const drive = at && live.has(driveKey(at)) ? at : null;
            const canEdit = this.mayEdit(user, access, row);
            return { id: row.id, type: row.type as FileRow['type'], name: row.name, folderId: row.folderId, drive, by: row.byName, from: row.fromName, updatedAt: row.updatedAt.getTime(), canEdit, canMove: canEdit || (!row.folderId && (!drive || isInbox(drive))) };
        };
    }

    private async rowView(user: Me, access: Access, row: Listed) {
        return this.viewer(user, access, await this.drives(this.prisma, user, access))(row);
    }

    private async open(user: Me, access: Access, row: StoredFile): Promise<FileView> {
        return { ...(await this.rowView(user, access, row)), type: row.type as FileKind, fields: fieldsOf(row.fields), imageId: row.imageId };
    }

    private async row(owner: FileOwner, fileId: string): Promise<StoredFile> {
        const row = await this.prisma.storedFile.findFirst({ where: { id: fileId, ...whose(owner) } });
        if (!row || (row.type !== 'folder' && !(row.type in FILE_TYPES))) throw gone();
        return row;
    }

    // ---- Who can do what

    private async access(user: Me, owner: FileOwner): Promise<Access> {
        if (owner.kind === 'crews') {
            const crew = await this.crews.get(owner.id);
            if (!canSeeInventory(user, crew)) throw new ForbiddenException('Only the crew can see its files.');
            const others = `the ${crew.ranks[0]} rank${crew.inventoryRank ? `, the ${crew.inventoryRank} rank` : ''} and the crew's Netrunners`;
            return { owner, name: crew.name, slug: crew.slug, playerId: null, all: canDesignNet(user, crew), others };
        }
        const runner = await this.prisma.runner.findUnique({ where: { id: owner.id }, select: { handle: true, slug: true, ownerId: true } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException(`Only ${runner.handle}'s player can see their files.`);
        return { owner, name: runner.handle, slug: runner.slug, playerId: runner.ownerId, all: true, others: 'admins' };
    }

    /** Any character who's still around, or a crew. Nothing of theirs is shown to the sender. What an NPC gets is the admins' to see. */
    private async recipient(owner: FileOwner): Promise<Access> {
        if (owner.kind === 'crews') {
            const crew = await this.prisma.crew.findUnique({ where: { id: owner.id }, select: { name: true, slug: true } });
            if (!crew) throw new NotFoundException('No such crew.');
            return { owner, ...crew, playerId: null, all: false, others: '' };
        }
        const runner = await this.prisma.runner.findUnique({ where: { id: owner.id }, select: { handle: true, slug: true, ownerId: true, status: true } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        return { owner, name: runner.handle, slug: runner.slug, playerId: runner.ownerId, all: false, others: '' };
    }

    private mayEdit(user: Me, access: Access, row: { byUserId: string }) {
        return access.all || row.byUserId === user.id;
    }

    private notTheirs(access: Access) {
        return new ForbiddenException(`Only whoever added it, ${access.others} can change that.`);
    }

    private noDrive({ netId }: { netId: string | null }) {
        return new NotFoundException(netId ? "That File node isn't in the architecture any more." : "That storage isn't here any more.");
    }

    private tooDeep() {
        return new BadRequestException(`Folders go ${MAX_FOLDER_DEPTH} deep at most.`);
    }
}
