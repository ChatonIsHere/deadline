import { type AllFiles, type AllShards, driveKey, type FileContent, type FileDrive, type FileList, type FileOwner, type FilePlace, type FileRow, type FileView, INBOX_NODE, isInbox, STORAGE_KINDS } from '@shared/files';
import { keepPreviousData, skipToken, useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query';
import { api, queries, useMyRunners } from '@/lib/api';

/** Where a crew's or a runner's files are on the server. */
export const filesUrl = (o: FileOwner) => `/api/files/${o.kind}/${o.id}`;

// Keyed under the crew or runner, so the server's word on changes to it refreshes these
const listQuery = (o: FileOwner) => ({ queryKey: [o.kind, o.id, 'files'], queryFn: () => api<FileList>(filesUrl(o)), retry: false });
export const useFiles = (o: FileOwner | null) => useQuery(o ? listQuery(o) : { queryKey: ['no-files'], queryFn: skipToken });
/** All of these people's, as they come in: for looking through them. */
export const useAllFileLists = (owners: NamedOwner[], enabled: boolean): { owner: NamedOwner; list: FileList }[] =>
    useQueries({ queries: owners.map((o) => ({ ...listQuery(o), enabled })) }).flatMap((q, i) => (q.data ? [{ owner: owners[i], list: q.data }] : []));
export const useFile = (o: FileOwner | null, fileId: string | null) =>
    useQuery({ queryKey: [o?.kind, o?.id, 'files', fileId], queryFn: () => api<FileView>(`${filesUrl(o!)}/${fileId}`), retry: false, enabled: !!o && !!fileId });
/** A file sent with a message, opened. It never changes. */
export const useChatFile = (chatId: string, fileId: string | null) =>
    useQuery({ queryKey: ['chat-files', fileId], queryFn: () => api<FileContent>(`/api/chats/${chatId}/files/${fileId}`), retry: false, staleTime: Infinity, enabled: !!fileId });

/** Admins: everyone's files, or their shards, a page at a time. `params` is the query string (allFilesQuery). Under 'files' so it keeps up with changes. */
export const useAllFiles = <T extends 'files' | 'shards'>(what: T, params: string, enabled: boolean) =>
    useInfiniteQuery({
        queryKey: ['files', what, params],
        queryFn: ({ pageParam }) => api<T extends 'files' ? AllFiles : AllShards>(`/api/all-files${what === 'shards' ? '/shards' : ''}?${params}&offset=${pageParam}`),
        initialPageParam: 0,
        getNextPageParam: (last) => last.next ?? undefined,
        placeholderData: keepPreviousData,
        enabled,
    });

export interface NamedOwner extends FileOwner {
    name: string;
    slug: string;
}

/** Whose files the player can keep things among: their characters' (or `runnerIds`), then the crews those are in. */
export function useFileOwners(runnerIds?: string[]): NamedOwner[] {
    const { data: mine } = useMyRunners();
    const ids = runnerIds ?? (mine ?? []).filter((r) => r.status === 'active').map((r) => r.id);
    const runners = useQueries({ queries: ids.map((id) => queries.runner(id)) }).flatMap((q) => (q.data ? [q.data] : []));
    const crews = new Map(runners.flatMap((r) => r.crews.map((c) => [c.id, c] as const)));
    return [...runners.map((r) => ({ kind: 'runners' as const, id: r.id, name: r.handle, slug: r.slug })), ...[...crews.values()].map((c) => ({ kind: 'crews' as const, id: c.id, name: c.name, slug: c.slug }))];
}

// ---- Where things are. A spot is a folder's ID, a drive's key, or "unsorted": what ?at= says.

export const UNSORTED = 'unsorted';
/** The Inbox and the storages by their own key in the address, File nodes by their architecture and node. */
const short = (key: string) => (key.startsWith(':') ? key.slice(1) : key);
export const driveSpot = (d: { netId: string | null; nodeId: string }) => short(driveKey(d));
export const spotOf = (f: Pick<FileRow, 'folderId' | 'drive'>) => f.folderId ?? (f.drive ? driveSpot(f.drive) : UNSORTED);

/** What a drive is, next to its name: what its architecture's on, or a storage's kind when its name doesn't say. */
export const driveHint = (d: FileDrive | undefined) => d?.group ?? (d?.storage && d.name !== STORAGE_KINDS[d.storage.kind] ? STORAGE_KINDS[d.storage.kind] : undefined);

export interface Spot {
    key: string;
    name: string;
    /** What the server calls it, or null where the one looking can't put anything (the Inbox, unsorted, or not theirs to add to) */
    place: FilePlace | null;
    /** The spots above it, the drive first. Empty for a drive. */
    above: { key: string; name: string }[];
    /** The drive it's on. None for what's unsorted */
    drive?: FileDrive;
    /** The folder itself, if it is one */
    folder?: FileRow;
}

/** Every place files are: drives and folders, each drive followed by its folders. */
export function spotsOf(list: FileList): Map<string, Spot> {
    const spots = new Map<string, Spot>();
    const inside = new Map<string, FileRow[]>();
    for (const f of list.files) if (f.type === 'folder') inside.set(spotOf(f), [...(inside.get(spotOf(f)) ?? []), f]);
    const add = (spot: Spot) => {
        spots.set(spot.key, spot);
        for (const f of inside.get(spot.key) ?? [])
            if (!spots.has(f.id)) add({ key: f.id, name: f.name, place: f.canAdd ? { folderId: f.id } : null, above: [...spot.above, { key: spot.key, name: spot.name }], drive: spot.drive, folder: f });
    };
    const inbox = list.drives.find(isInbox);
    const primary = list.drives.find((d) => d.primary);
    // The Inbox is a folder on the primary storage, before its others, or on its own for someone who can't see that. Only what's sent goes in
    const addInbox = (above: Spot['above']) => inbox && add({ key: INBOX_NODE, name: 'Inbox', place: null, above, drive: inbox });
    if (!primary) addInbox([]);
    for (const d of list.drives) {
        if (isInbox(d)) continue;
        const key = driveSpot(d);
        if (d.primary) addInbox([{ key, name: d.name }]);
        add({ key, name: d.name, place: d.canAdd ? { netId: d.netId, nodeId: d.nodeId } : null, above: [], drive: d });
    }
    if (list.files.some((f) => spotOf(f) === UNSORTED)) add({ key: UNSORTED, name: 'Unsorted', place: null, above: [] });
    return spots;
}

/** Whether something's in a spot, at any depth */
export const isIn = (spots: Map<string, Spot>, f: Pick<FileRow, 'folderId' | 'drive'>, key: string) => spotOf(f) === key || !!spots.get(spotOf(f))?.above.some((a) => a.key === key);
/** Files anywhere in a spot, folders aside */
export const countIn = (list: FileList, spots: Map<string, Spot>, key: string) => list.files.filter((f) => f.type !== 'folder' && isIn(spots, f, key)).length;
/** "Payload / Job": where a spot is, in full */
export const spotPath = (s: Spot) => [...s.above.map((a) => a.name), s.name].join(' / ');

export const sameOwner = (a: FileOwner, b: FileOwner) => a.kind === b.kind && a.id === b.id;

/** Dragging or picking: whether these can go to a spot. Moving isn't to where they are already, and a folder never goes inside itself. */
export const canLand = (files: FileRow[], spot: Spot | null, here: boolean, copying: boolean) =>
    !!spot?.place && (!here || files.every((f) => (copying || spotOf(f) !== spot.key) && f.id !== spot.key && !spot.above.some((a) => a.key === f.id)));
