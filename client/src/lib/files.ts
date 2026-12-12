import { type AllFiles, type AllShards, driveKey, type FileContent, type FileDrive, type FileList, type FileOwner, type FilePlace, type FileRow, type FileView, INBOX_NODE, isInbox, STORAGE_KINDS } from '@shared/files';
import { keepPreviousData, useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query';
import { api, queries, useMyRunners } from '@/lib/api';

/** Where a crew's or a runner's files are on the server. */
export const filesUrl = (o: FileOwner) => `/api/files/${o.kind}/${o.id}`;

// Keyed under the crew or runner, so the server's word on changes to it refreshes these
export const useFiles = (o: FileOwner | null) => useQuery({ queryKey: [o?.kind, o?.id, 'files'], queryFn: () => api<FileList>(filesUrl(o!)), retry: false, enabled: !!o });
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
    /** What the server calls it, or null where nothing can be put (the Inbox, unsorted) */
    place: FilePlace | null;
    /** The drive's spot at the top of it */
    top: string;
    /** The spots above it, the drive first. Empty for a drive. */
    above: { key: string; name: string }[];
}

/** Every place files are: drives and folders, each drive followed by its folders. `full` names, for pickers, say where they are. */
export function spotsOf(list: FileList): Map<string, Spot> {
    const spots = new Map<string, Spot>();
    const folders = list.files.filter((f) => f.type === 'folder');
    const add = (spot: Spot) => {
        spots.set(spot.key, spot);
        for (const f of folders) if (spotOf(f) === spot.key && !spots.has(f.id)) add({ key: f.id, name: f.name, place: { folderId: f.id }, top: spot.top, above: [...spot.above, { key: spot.key, name: spot.name }] });
    };
    for (const d of list.drives) {
        if (isInbox(d)) continue;
        const key = driveSpot(d);
        // The Inbox is a folder on the primary storage, before its others. Only what's sent goes in
        if (d.primary) add({ key: INBOX_NODE, name: 'Inbox', place: null, top: key, above: [{ key, name: d.name }] });
        add({ key, name: d.name, place: { netId: d.netId, nodeId: d.nodeId }, top: key, above: [] });
    }
    if (list.files.some((f) => spotOf(f) === UNSORTED)) add({ key: UNSORTED, name: 'Unsorted', place: null, top: UNSORTED, above: [] });
    return spots;
}

/** Where a file or folder can be moved or copied to, or a new one kept: for a Select. Not into itself, nor moved to where it is already. */
export function placeOptions(list: FileList, file?: FileRow, copying = false) {
    const drives = new Map(list.drives.map((d) => [driveSpot(d), d]));
    return [...spotsOf(list).values()]
        .filter((s) => s.place && (!file || ((copying || s.key !== spotOf(file)) && s.key !== file.id && !s.above.some((a) => a.key === file.id))))
        .map((s) => ({ value: s.key, label: [...s.above.map((a) => a.name), s.name].join(' / '), hint: driveHint(drives.get(s.top)), place: s.place! }));
}
