import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Prisma, type StoredFile } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { ChatsService } from '../chats/chats.service';
import { CrewsService } from '../crews/crews.service';
import { LibraryService } from '../library/library.service';
import { type Db, PrismaService } from '../prisma/prisma.service';
import {
    AGENT_NODE,
    INBOX_NODE,
    isInbox,
    cleanFields,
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
    fileType,
    type FileView,
    type FolderInput,
    MAX_FILES,
    MAX_FOLDER_DEPTH,
} from '../shared/files';
import { netDesign } from '../shared/net';
import { canDesignNet, canSeeInventory } from '../shared/permissions';
import type { ChatNoticeView, Me } from '../shared/schemas';

/** Everything about a file but what's in it, for the list. */
const LISTED = { id: true, type: true, name: true, folderId: true, netId: true, nodeId: true, byUserId: true, byName: true, fromName: true, updatedAt: true } satisfies Prisma.StoredFileSelect;
type Listed = Pick<StoredFile, keyof typeof LISTED>;
/** What a copy is made from */
type Source = { id: string; folderId: string | null; type: string; name: string; fields: unknown; imageId: string | null };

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

const gone = () => new NotFoundException("That isn't here any more.");
const whose = (o: FileOwner) => (o.kind === 'crews' ? { crewId: o.id, runnerId: null } : { crewId: null, runnerId: o.id });

/**
 * The files crews and runners keep, on drives: the File nodes of a crew's HQ's and vehicles' NET
 * Architectures, and for a runner their Agent and the File nodes of their player's own
 * architectures, and for both an Inbox. A crew's players all see its files and add to them; whoever put something there
 * changes, moves or deletes it, and so do those who design the crew's NET. A runner's are their
 * player's. Taking a File node away deletes nothing: what was on it is left unsorted.
 *
 * Sending makes a copy, like copying any file, in the other's Inbox. Anyone in a crew can move
 * things out of its Inbox.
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
        const files = rows.map(this.viewer(user, access, drives)).sort((a, b) => Number(b.type === 'folder') - Number(a.type === 'folder') || a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true }));
        return { drives, files };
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
        const imageId = await this.picture(input.type, input.imageId, null);
        const row = await this.add(user, access, input.place, { type: input.type, name: input.name, fields: this.fields(input.type, input.fields), imageId });
        await this.library.refreshUsage([imageId]);
        return this.open(user, access, row);
    }

    /** Renames a folder, or saves what's in a file. */
    async save(user: Me, owner: FileOwner, fileId: string, input: FileEdit): Promise<FileRow> {
        const access = await this.access(user, owner);
        const row = await this.row(owner, fileId);
        if (!this.mayEdit(user, access, row)) throw this.notTheirs(access);
        const folder = row.type === 'folder';
        const imageId = folder ? null : await this.picture(row.type as FileKind, input.imageId, row.imageId);
        const { count } = await this.prisma.storedFile.updateMany({
            // Only the version they started from, so two people can't overwrite each other
            where: { id: fileId, ...whose(owner), updatedAt: new Date(input.updatedAt) },
            data: { name: input.name, ...(!folder && { fields: this.fields(row.type as FileKind, input.fields), imageId }) },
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
            const { at, depth, path } = await this.placed(tx, access, place);
            if (path.includes(fileId)) throw new BadRequestException("A folder can't go inside itself.");
            if (row.type === 'folder' && depth + (await this.height(tx, owner, fileId)) > MAX_FOLDER_DEPTH) throw this.tooDeep();
            return tx.storedFile.update({ where: { id: fileId }, data: { ...at, updatedAt: row.updatedAt } });
        });
        return this.rowView(user, access, moved);
    }

    /** A folder goes with everything in it: only a crew's NET designers take someone else's files with it. */
    async remove(user: Me, owner: FileOwner, fileId: string): Promise<void> {
        const access = await this.access(user, owner);
        const pictures = await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, owner);
            const row = await tx.storedFile.findFirst({ where: { id: fileId, ...whose(owner) } });
            if (!row) return [];
            const all = [row, ...(await this.inside(tx, owner, fileId))];
            if (!this.mayEdit(user, access, row)) throw this.notTheirs(access);
            if (!all.every((f) => this.mayEdit(user, access, f))) throw new ForbiddenException("Someone else's files are in there. Ask them to move them out first.");
            await tx.storedFile.delete({ where: { id: fileId } });
            return all.map((f) => f.imageId);
        });
        await this.library.refreshUsage(pictures);
    }

    // ---- Passing them on

    /** Sends a copy of a file, or a folder with everything in it, to another character or a crew. Yours stays. */
    async send(user: Me, owner: FileOwner, fileId: string, to: FileOwner): Promise<void> {
        const from = await this.access(user, owner);
        if (to.kind === owner.kind && to.id === owner.id) throw new BadRequestException("It's there already.");
        const row = await this.row(owner, fileId);
        const target = await this.recipient(to);
        const inside = row.type === 'folder' ? await this.inside(this.prisma, owner, fileId) : [];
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
    private async copyTo(user: Me, to: Access, place: FilePlace | null, rows: Source[], fromName: string): Promise<string[]> {
        const ids = new Map(rows.map((r) => [r.id, randomUUID() as string]));
        await this.prisma.$transaction(async (tx) => {
            await this.lock(tx, to.owner);
            const at = place ? (await this.placed(tx, to, place)).at : { netId: null, nodeId: INBOX_NODE, folderId: null };
            await this.roomFor(tx, to, rows.length);
            await tx.storedFile.createMany({
                data: rows.map((r, i) => ({
                    id: ids.get(r.id)!,
                    ...whose(to.owner),
                    ...(i === 0 ? at : { netId: null, nodeId: null, folderId: ids.get(r.folderId!)! }),
                    type: r.type,
                    name: r.name,
                    fields: fieldsOf(r.fields),
                    imageId: r.imageId,
                    byUserId: user.id,
                    byName: user.name,
                    fromName,
                })),
            });
        });
        await this.library.refreshUsage(rows.map((r) => r.imageId));
        return [...ids.values()];
    }

    /** Tells whoever got it: the runner's player in their DEADLINE chat, or the crew in its chat. */
    private tell(user: Me, from: Access, to: Access, row: Source, inside: number) {
        if (!this.chats) return;
        const folder = row.type === 'folder';
        const notice: ChatNoticeView = {
            icon: '📁',
            title: `${from.name} sent ${to.owner.kind === 'crews' ? 'the crew' : to.name} a ${folder ? 'folder' : 'file'}`,
            lines: [folder ? `**${row.name}**, with ${inside === 1 ? '1 file' : `${inside} files`} in it.` : `**${fileName({ name: row.name, type: row.type as FileKind })}**`],
            fields: [],
            tone: 'cyan',
            link: { label: 'Open files', path: `/${to.owner.kind}/${to.slug}/files?at=inbox` },
        };
        const said = to.owner.kind === 'crews' ? this.chats.announce(to.owner.id, notice) : to.playerId && to.playerId !== user.id ? this.chats.system(to.playerId, '', [], notice) : null;
        said?.catch((err: unknown) => this.logger.warn(`Couldn't tell ${to.name} about a file: ${err}`));
    }

    // ---- Where things are

    /** Every drive: the Inbox, a runner's Agent, then the File nodes: a crew's HQ's then its vehicles', or the runner's player's own. */
    private async drives(db: Db, { owner, playerId }: Access): Promise<FileDrive[]> {
        const runner = owner.kind === 'runners';
        const nets =
            runner && !playerId
                ? []
                : await db.netArchitecture.findMany({
                      where: runner ? { ownerId: playerId, crewId: null } : { crewId: owner.id },
                      select: { id: true, kind: true, name: true, design: true, vehicle: { select: { name: true, nickname: true } } },
                      orderBy: [{ kind: 'asc' }, { createdAt: 'asc' }],
                  });
        const nodes = nets.flatMap((n) => {
            const design = netDesign.safeParse(n.design);
            const group = n.kind === 'hq' ? 'HQ' : n.kind === 'vehicle' ? n.vehicle?.nickname || n.vehicle?.name || 'Vehicle' : n.name || 'NET Architecture';
            return design.success ? fileNodes(design.data).map((node) => ({ netId: n.id, ...node, group })) : [];
        });
        const own = (nodeId: string, name: string): FileDrive => ({ netId: null, nodeId, name, floor: null, dv: null, group: null });
        return [own(INBOX_NODE, 'Inbox'), ...(runner ? [own(AGENT_NODE, 'Agent')] : []), ...nodes];
    }

    /** The columns for a place, the folders above it (itself included), and how deep something in it sits. */
    private async placed(db: Db, access: Access, place: FilePlace) {
        if ('nodeId' in place) {
            if (isInbox(place)) throw new BadRequestException('The Inbox is for what others send. Pick somewhere else.');
            if (!(await this.drives(db, access)).some((d) => driveKey(d) === driveKey(place))) throw new NotFoundException("That File node isn't in the architecture any more.");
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

    /** Everything under a folder, at any depth. */
    private async inside(db: Db, owner: FileOwner, folderId: string) {
        const rows = await db.storedFile.findMany({ where: { ...whose(owner), folderId: { not: null } }, select: { id: true, folderId: true, type: true, name: true, fields: true, byUserId: true, imageId: true } });
        const found: (typeof rows)[number][] = [];
        const level = [folderId];
        for (let id = level.pop(); id; id = level.pop()) {
            for (const row of rows.filter((r) => r.folderId === id)) {
                found.push(row);
                level.push(row.id);
            }
        }
        return found;
    }

    /** How many folders deep a folder goes, itself included. */
    private async height(db: Db, owner: FileOwner, folderId: string): Promise<number> {
        const folders = (await this.inside(db, owner, folderId)).filter((f) => f.type === 'folder');
        const tall = (id: string): number => 1 + Math.max(0, ...folders.filter((f) => f.folderId === id).map((f) => tall(f.id)));
        return tall(folderId);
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
    private async picture(type: FileKind, imageId: string | null, had: string | null) {
        if (!imageId || !fileType(type).image) return null;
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
        return this.viewer(user, access, await this.drives(this.prisma, access))(row);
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

    /** Any player's character who's still around, or a crew. Nothing of theirs is shown to the sender. NPCs keep no files: they're sent one in a message. */
    private async recipient(owner: FileOwner): Promise<Access> {
        if (owner.kind === 'crews') {
            const crew = await this.prisma.crew.findUnique({ where: { id: owner.id }, select: { name: true, slug: true } });
            if (!crew) throw new NotFoundException('No such crew.');
            return { owner, ...crew, playerId: null, all: false, others: '' };
        }
        const runner = await this.prisma.runner.findUnique({ where: { id: owner.id }, select: { handle: true, slug: true, ownerId: true, status: true } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!runner.ownerId) throw new BadRequestException(`${runner.handle} is an NPC. Attach it to a message to them instead.`);
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        return { owner, name: runner.handle, slug: runner.slug, playerId: runner.ownerId, all: false, others: '' };
    }

    private mayEdit(user: Me, access: Access, row: { byUserId: string }) {
        return access.all || row.byUserId === user.id;
    }

    private notTheirs(access: Access) {
        return new ForbiddenException(`Only whoever added it, ${access.others} can change that.`);
    }

    private tooDeep() {
        return new BadRequestException(`Folders go ${MAX_FOLDER_DEPTH} deep at most.`);
    }
}
