import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { type AllFiles, type AllFilesQuery, type AllShards, ALL_FILES_PAGE, type FileHolder, type FileKind, fileNodes, INBOX_NODE, MAIN_NODE, STORAGE_KINDS, DEFAULT_STORAGE } from '../shared/files';
import { netDesign } from '../shared/net';
import type { Me } from '../shared/schemas';

const HOLDER = { crew: { select: { id: true, name: true, slug: true } }, runner: { select: { id: true, handle: true, slug: true, ownerId: true } } } as const;
type Held = { crew: { id: string; name: string; slug: string } | null; runner: { id: string; handle: string; slug: string; ownerId: string | null } | null };
/** A row's place, as far as its columns say */
type Placed = { id: string; name: string; folderId: string | null; netId: string | null; nodeId: string | null };
const PLACED = { id: true, name: true, folderId: true, netId: true, nodeId: true } as const;

const holder = ({ crew, runner }: Held): FileHolder => (crew ? { kind: 'crews', id: crew.id, name: crew.name, slug: crew.slug, npc: false } : { kind: 'runners', id: runner!.id, name: runner!.handle, slug: runner!.slug, npc: !runner!.ownerId });

/**
 * Admins: what everyone keeps, in one list: whose each file or shard is, who sent it and where
 * it's kept. It's how the GMs see what NPCs have been given, since those have no player. Opening
 * and changing them is done among their holder's files (FilesService), which admins can.
 */
@Injectable()
export class AllFilesService {
    constructor(private readonly prisma: PrismaService) {}

    async files(user: Me, query: AllFilesQuery): Promise<AllFiles> {
        this.adminOnly(user);
        const rows = await this.prisma.storedFile.findMany({
            where: { ...this.held(query), type: query.type ?? { not: 'folder' }, ...this.named(query.q) },
            select: { ...PLACED, ...HOLDER, type: true, byName: true, fromName: true, updatedAt: true },
            orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
            skip: query.offset,
            take: ALL_FILES_PAGE + 1,
        });
        const page = rows.slice(0, ALL_FILES_PAGE);
        const places = await this.places(page);
        return {
            files: page.map((f) => ({ id: f.id, type: f.type as FileKind, name: f.name, holder: holder(f), place: places.get(f.id)!, by: f.byName, from: f.fromName, at: f.updatedAt.getTime() })),
            next: rows.length > ALL_FILES_PAGE ? query.offset + ALL_FILES_PAGE : null,
        };
    }

    async shards(user: Me, query: AllFilesQuery): Promise<AllShards> {
        this.adminOnly(user);
        const rows = await this.prisma.fileStorage.findMany({
            where: { ...this.held(query), kind: 'shard', ...this.named(query.q) },
            include: HOLDER,
            orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
            skip: query.offset,
            take: ALL_FILES_PAGE + 1,
        });
        const page = rows.slice(0, ALL_FILES_PAGE);
        // Everything on each, whatever folder it's in
        const counts = page.length
            ? await this.prisma.$queryRaw<{ shard: string; files: number }[]>`
                WITH RECURSIVE held AS (
                    SELECT id, type, node_id AS shard FROM stored_files WHERE folder_id IS NULL AND net_id IS NULL AND node_id IN (${Prisma.join(page.map((s) => s.id))})
                    UNION ALL
                    SELECT f.id, f.type, held.shard FROM stored_files f JOIN held ON f.folder_id = held.id
                )
                SELECT shard, (count(*) FILTER (WHERE type <> 'folder'))::int AS files FROM held GROUP BY shard`
            : [];
        const files = new Map(counts.map((c) => [c.shard, c.files]));
        return {
            shards: page.map((s) => ({ id: s.id, name: s.name, holder: holder(s), files: files.get(s.id) ?? 0, by: s.byName, from: s.fromName, at: s.createdAt.getTime() })),
            next: rows.length > ALL_FILES_PAGE ? query.offset + ALL_FILES_PAGE : null,
        };
    }

    private adminOnly(user: Me) {
        if (!user.isAdmin) throw new ForbiddenException('Admins only.');
    }

    /** One holder's, or one sort of holder's */
    private held({ who, held }: AllFilesQuery) {
        if (who) return who.kind === 'crews' ? { crewId: who.id } : { runnerId: who.id };
        if (held === 'crews') return { crewId: { not: null } };
        if (held === 'npcs') return { runner: { ownerId: null } };
        return held === 'runners' ? { runner: { ownerId: { not: null } } } : {};
    }

    /** What it's called, or who it's from */
    private named(q: string) {
        const like = { contains: q, mode: 'insensitive' as const };
        return q ? { OR: [{ name: like }, { fromName: like }] } : {};
    }

    /** Where each is, as a path: "Payload / Job". */
    private async places(rows: (Placed & Held)[]): Promise<Map<string, string>> {
        // The folders over them, a level at a time
        const folders = new Map<string, Placed>();
        const missing = (from: Placed[]) => [...new Set(from.flatMap((f) => (f.folderId && !folders.has(f.folderId) ? [f.folderId] : [])))];
        for (let ids = missing(rows); ids.length; ) {
            const found = await this.prisma.storedFile.findMany({ where: { id: { in: ids } }, select: PLACED });
            if (!found.length) break;
            for (const f of found) folders.set(f.id, f);
            ids = missing(found);
        }
        const path = (row: Placed) => {
            const above: Placed[] = [];
            let top = row;
            while (top.folderId && folders.has(top.folderId)) above.unshift((top = folders.get(top.folderId)!));
            return { top, above };
        };
        const tops = rows.map((r) => path(r).top);
        const nodes = [...new Set(tops.flatMap((t) => (t.nodeId && !t.netId ? [t.nodeId] : [])))].filter((n) => n !== INBOX_NODE && n !== MAIN_NODE);
        const runnerIds = rows.flatMap((r) => (r.runner ? [r.runner.id] : []));
        const [storages, vehicles, nets] = await Promise.all([
            this.prisma.fileStorage.findMany({ where: { OR: [{ id: { in: nodes } }, { main: true, runnerId: { in: runnerIds } }] }, select: { id: true, name: true, main: true, runnerId: true } }),
            this.prisma.crewVehicle.findMany({ where: { id: { in: nodes } }, select: { id: true, name: true, nickname: true } }),
            this.prisma.netArchitecture.findMany({ where: { id: { in: tops.flatMap((t) => (t.netId ? [t.netId] : [])) } }, select: { id: true, design: true } }),
        ]);
        const drive = (top: Placed, row: Held) => {
            if (top.netId) {
                const design = netDesign.safeParse(nets.find((n) => n.id === top.netId)?.design);
                return (design.success && fileNodes(design.data).find((n) => n.nodeId === top.nodeId)?.name) || 'Unsorted';
            }
            if (top.nodeId === INBOX_NODE) return 'Inbox';
            if (top.nodeId === MAIN_NODE) return storages.find((s) => s.main && s.runnerId === row.runner?.id)?.name ?? STORAGE_KINDS[DEFAULT_STORAGE];
            const vehicle = vehicles.find((v) => v.id === top.nodeId);
            return storages.find((s) => s.id === top.nodeId)?.name ?? (vehicle ? `${vehicle.nickname || vehicle.name}'s Onboard Agent` : 'Unsorted');
        };
        return new Map(
            rows.map((r) => {
                const { top, above } = path(r);
                return [r.id, [drive(top, r), ...above.map((a) => a.name)].join(' / ')];
            }),
        );
    }
}
