import { type FileList, fileName, type FileRow, fileType, INBOX_NODE } from '@shared/files';
import { ArrowDown, ArrowUp, ChevronRight, FolderPlus, FolderTree, Plus, X } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Help, Loading, Say } from '@/components/common';
import { NameDialog, useFileActions, usePut } from '@/components/files/actions';
import { FileContents, FileIcon } from '@/components/files/file-body';
import { FileForm } from '@/components/files/file-form';
import { DriveMenu, NewStorage } from '@/components/files/storages';
import { endDrag, FileTree, type OnDrop, Ruled, spotIcon, startDrag, useDrop } from '@/components/files/tree';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { type MenuItem, MoreMenu, RightClickMenu } from '@/components/ui/menu';
import { MIN_SEARCH } from '@/components/ui/tag-input';
import { api, useAction } from '@/lib/api';
import { countIn, driveHint, driveSpot, filesUrl, isIn, type NamedOwner, sameOwner, type Spot, spotOf, spotPath, spotsOf, UNSORTED, useFile, useFileOwners, useFiles } from '@/lib/files';
import { useStuckHeight } from '@/lib/fill-height';
import { useTouch } from '@/lib/media';
import { formatDay, useTimeZone } from '@/lib/time';
import { cn, searchable } from '@/lib/utils';

const HELP: Record<string, string> = {
    [INBOX_NODE]: "copies of files others send land here. it stays on the primary storage. move what's in it where it belongs.",
    [UNSORTED]: 'these have nowhere to be: the File node, vehicle or storage they were on is gone, or they were sent while there was no primary storage. move them, or delete them.',
};
const TOP_HELP = 'every drive here: storages and shards, the onboard Agents of vehicles with a Communications Center, and the File nodes of NET Architectures. drag files onto a place to move them, or hold Ctrl to copy. onto someone else\'s, they\'re copied.';

/** What a drive's permissions are without any of its own (shared/file-access.ts) */
const usualLine = 'The usual: everyone adds, and Netrunners change things';

/**
 * A crew's or a runner's files, like a desktop's: everywhere the player keeps files in a tree down
 * the side (their runners' storages, their crews' File nodes, the folders on them), and what's in
 * the open place beside it. Nothing open: the drives themselves. Where you are is in the address
 * (?at=), and so is the open file (?open=), so Back works and a file can be linked to. Someone
 * else's in the tree open on their own page. `noDrives`: what to say about the drives when there's
 * no File node yet.
 */
export function FileBrowser({ owner, noDrives }: { owner: NamedOwner; noDrives?: ReactNode }) {
    const { data: list, isError, error } = useFiles(owner);
    const mine = useFileOwners();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const [places, setPlaces] = useState(false);
    const height = useStuckHeight(16);
    const put = usePut();

    if (isError) return <Say>{error.message}</Say>;
    if (!list) return <Loading>reading the drives...</Loading>;

    const spots = spotsOf(list);
    const openId = params.get('open');
    const openRow = list.files.find((f) => f.id === openId);
    // Where the address says (what's sent is unsorted while there's no Inbox), or where the file it opens is. Otherwise the drives
    const at = params.get('at') ?? '';
    const atTop = at === '' && params.has('at');
    const spot = spots.get(at) ?? (at === INBOX_NODE ? spots.get(UNSORTED) : undefined) ?? (openRow && !atTop ? spots.get(spotOf(openRow)) : undefined) ?? null;

    // A file opened from among the drives (found by its name) leaves them there behind it
    const address = (key: string | null, open?: string) => ({ ...(key ? { at: key } : open && { at: '' }), ...(open && { open }) });
    const go = (key: string | null) => setParams(address(key), { preventScrollReset: true });
    const pick = (o: NamedOwner, s: Spot | null) => {
        setPlaces(false);
        if (sameOwner(o, owner)) go(s?.key ?? null);
        else void navigate({ pathname: `/${o.kind}/${o.slug}/files`, search: s ? `?at=${encodeURIComponent(s.key)}` : '' }, { preventScrollReset: true });
    };
    // Whoever looks at someone else's (an admin) has those first
    const owners = mine.some((o) => sameOwner(o, owner)) ? mine : [owner, ...mine];
    const onDrop: OnDrop = (drop) => put.mutate(drop);
    const tree = <FileTree label="Places" remember owners={owners} at={{ owner, key: spot?.key ?? null }} onPick={pick} onDrop={onDrop} />;

    return (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
            <Card className="p-2 max-lg:hidden lg:sticky lg:top-4">
                <div data-tree-box className="overflow-y-auto" style={{ maxHeight: height && height - 20 }}>
                    {tree}
                </div>
            </Card>
            <FolderPane
                key={spot?.key ?? ''}
                owner={owner}
                list={list}
                spots={spots}
                spot={spot}
                noDrives={noDrives}
                onGo={go}
                onOpen={(id) => setParams(address(spot?.key ?? null, id), { preventScrollReset: true })}
                onDrop={onDrop}
                places={
                    <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setPlaces(true)}>
                        <FolderTree /> Places
                    </Button>
                }
            />
            <Dialog open={places} onOpenChange={setPlaces}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle>Places</DialogTitle>
                    <div className="mt-4">{tree}</div>
                </DialogContent>
            </Dialog>
            {openId && <FileWindow key={openId} owner={owner} fileId={openId} inName={spot?.name ?? owner.name} onClose={() => setParams(address(spot?.key ?? null), { replace: true, preventScrollReset: true })} />}
        </div>
    );
}

const SORTS = { name: 'Name', type: 'Type', by: 'From', at: 'Changed' } as const;
type SortBy = keyof typeof SORTS;
/** Who it's from: whoever sent it, or put it there */
const fromOf = (f: FileRow) => f.from ?? f.by;
const typeOf = (f: FileRow) => (f.type === 'folder' ? 'Folder' : fileType(f.type).label);
const same = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const SORTERS: Record<SortBy, (a: FileRow, b: FileRow) => number> = {
    name: (a, b) => same.compare(a.name, b.name),
    type: (a, b) => same.compare(typeOf(a), typeOf(b)),
    by: (a, b) => same.compare(fromOf(a), fromOf(b)),
    at: (a, b) => b.updatedAt - a.updatedAt,
};
/** The order picked last, kept from folder to folder */
let sorted: { by: SortBy; back: boolean } = { by: 'name', back: false };

/** What's in the open place, or the drives when none is. */
function FolderPane({ owner, list, spots, spot, noDrives, onGo, onOpen, onDrop, places }: { owner: NamedOwner; list: FileList; spots: Map<string, Spot>; spot: Spot | null; noDrives?: ReactNode; onGo: (key: string | null) => void; onOpen: (fileId: string) => void; onDrop: OnDrop; places: ReactNode }) {
    const [dialog, setDialog] = useState<'file' | 'folder' | null>(null);
    const [sort, setSort] = useState(sorted);
    const [typed, setTyped] = useState('');
    const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
    const lastTicked = useRef<string | null>(null);
    /** What was right-clicked: files, or the space around them */
    const [clicked, setClicked] = useState<FileRow[]>([]);
    const up = spot?.above.at(-1);
    const inFolder = useFileActions(owner, { inName: spot?.name ?? owner.name });
    const onFolder = useFileActions(owner, { inName: up?.name ?? '', onGone: () => onGo(up?.key ?? null) });

    const q = searchable(typed);
    const searching = q.length >= MIN_SEARCH;
    const all = searching ? list.files.filter((f) => searchable(fileName(f)).includes(q) && (!spot || isIn(spots, f, spot.key))) : spot ? list.files.filter((f) => spotOf(f) === spot.key) : [];
    const flip = sort.back ? -1 : 1;
    // Folders first whatever the order, as they are anywhere
    const here = [...all].sort((a, b) => Number(b.type === 'folder') - Number(a.type === 'folder') || flip * SORTERS[sort.by](a, b) || same.compare(a.name, b.name));
    const picked = here.filter((f) => ticked.has(f.id));

    const sortBy = (by: SortBy) => {
        sorted = { by, back: sort.by === by && !sort.back };
        setSort(sorted);
    };
    const tick = (f: FileRow, range: boolean) => {
        const next = new Set(picked.map((p) => p.id));
        const on = !next.has(f.id);
        const [a, b] = [here.findIndex((x) => x.id === lastTicked.current), here.indexOf(f)];
        for (const x of range && a >= 0 ? here.slice(Math.min(a, b), Math.max(a, b) + 1) : [f]) {
            if (on) next.add(x.id);
            else next.delete(x.id);
        }
        lastTicked.current = f.id;
        setTicked(next);
    };
    /** Acting on one that's ticked acts on all that are */
    const withTicked = (f: FileRow) => (ticked.has(f.id) ? picked : [f]);
    const open = (f: FileRow) => (f.type === 'folder' ? onGo(f.id) : onOpen(f.id));

    const inboxHere = spot && !spot.folder && spot.drive?.primary && !searching ? spots.get(INBOX_NODE) : undefined;
    const drive = spot?.drive;
    const top = spot && !spot.folder;
    const files = spot ? countIn(list, spots, spot.key) : 0;
    /** Whose drive it is, how hard it is to get at, and whether the crew's Inbox is on it */
    const about = drive && [drive.group, drive.dv != null && `floor ${drive.floor} · DV${drive.dv}`, owner.kind === 'crews' && drive.primary && 'primary storage', drive.storage?.from && `from ${drive.storage.from}`].filter(Boolean).join(' · ');

    const placeItems: (MenuItem | false)[] = [!!spot?.place && { key: 'folder', label: 'New folder', onSelect: () => setDialog('folder') }, !!spot?.place && { key: 'file', label: 'New file', onSelect: () => setDialog('file') }];
    const menu = clicked.length ? [clicked.length === 1 && { key: 'open', label: 'Open', onSelect: () => open(clicked[0]) }, ...inFolder.items(clicked)] : placeItems;

    const table = (
        // On the way down, so a row that was clicked says so after
        <div onContextMenuCapture={() => setClicked([])} className="min-h-24 pb-6">
            <table className="w-full table-fixed text-sm">
                <thead className="text-left font-display text-xs tracking-wider text-muted-foreground uppercase">
                    <tr className="border-b border-border">
                        <th className="w-9 py-2 pl-2 align-middle">
                            {here.length > 0 && <input type="checkbox" aria-label="Tick all of them" checked={picked.length === here.length} ref={(el) => void (el && (el.indeterminate = picked.length > 0 && picked.length < here.length))} onChange={(e) => setTicked(new Set(e.target.checked ? here.map((f) => f.id) : []))} />}
                        </th>
                        {(Object.keys(SORTS) as SortBy[]).map((by) => (
                            <th key={by} aria-sort={sort.by === by ? (sort.back ? 'descending' : 'ascending') : undefined} className={cn('py-2 pr-2 font-normal', by !== 'name' && '@max-2xl:hidden', by === 'type' && 'w-32', by === 'by' && 'w-36', by === 'at' && 'w-28')}>
                                <button type="button" onClick={() => sortBy(by)} className={cn('inline-flex cursor-pointer items-center gap-1 uppercase outline-none hover:text-foreground focus-visible:text-accent pointer-coarse:min-h-8', sort.by === by && 'text-primary')}>
                                    {SORTS[by]}
                                    {sort.by === by && (sort.back ? <ArrowDown className="size-3" aria-hidden /> : <ArrowUp className="size-3" aria-hidden />)}
                                </button>
                            </th>
                        ))}
                        <th className="w-9">
                            <span className="sr-only">More</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {inboxHere && <PlaceRow owner={owner} spot={inboxHere} about="What others send" count={countIn(list, spots, INBOX_NODE)} among onGo={onGo} onDrop={onDrop} />}
                    {here.map((f) => (
                        <FileLine
                            key={f.id}
                            owner={owner}
                            file={f}
                            spot={f.type === 'folder' ? (spots.get(f.id) ?? null) : null}
                            where={searching && spotOf(f) !== spot?.key ? spotPath(spots.get(spotOf(f))!) : undefined}
                            ticked={ticked.has(f.id)}
                            onTick={(range) => tick(f, range)}
                            onOpen={() => open(f)}
                            onMenu={() => setClicked(withTicked(f))}
                            items={inFolder.items([f])}
                            drag={() => withTicked(f)}
                            onDrop={onDrop}
                        />
                    ))}
                </tbody>
            </table>
            {!here.length && !inboxHere && <Say className="py-6 text-center">{searching ? 'nothing by that name.' : spot?.key === INBOX_NODE ? 'nothing sent here yet.' : 'nothing filed here yet.'}</Say>}
        </div>
    );

    return (
        <Card className="@container min-w-0 p-4 sm:p-5">
            <div className="mb-3 flex items-start gap-3">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                    <nav aria-label="Folder" className="flex min-w-0 flex-wrap items-center gap-1 font-display text-sm tracking-wider uppercase">
                        {spot && <Crumb owner={owner} spot={null} name={owner.name} onGo={onGo} onDrop={onDrop} />}
                        {spot?.above.map((a) => (
                            <Crumb key={a.key} owner={owner} spot={spots.get(a.key) ?? null} name={a.name} onGo={onGo} onDrop={onDrop} />
                        ))}
                        <h2 className="min-w-0 truncate text-sm text-primary">{spot?.name ?? owner.name}</h2>
                        {(spot?.folder ? spot.folder.ruled : drive?.ruled) && <Ruled className="text-muted-foreground" />}
                    </nav>
                    {top && about && <span className="text-xs text-muted-foreground">{about}</span>}
                </div>
                <Help end>{HELP[spot?.key ?? ''] ?? TOP_HELP}</Help>
            </div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
                {places}
                <Input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search" aria-label={`Search ${spot?.name ?? owner.name}`} className="h-8 min-w-28 max-w-64 flex-1 pointer-coarse:h-9" />
                <div className={cn('ml-auto flex flex-wrap items-center justify-end gap-2', !picked.length && spot?.place && 'max-sm:grid max-sm:w-full max-sm:grid-cols-2')}>
                    {picked.length ? (
                        <>
                            <Button variant="ghost" size="sm" onClick={() => setTicked(new Set())}>
                                <X /> {picked.length} ticked
                            </Button>
                            {inFolder.items(picked).flatMap((i) =>
                                i && ['move', 'copy', 'send', 'delete'].includes(i.key)
                                    ? [
                                          <Button key={i.key} size="sm" variant={i.danger ? 'danger' : 'outline'} onClick={i.onSelect}>
                                              {i.key === 'send' ? 'Send' : i.label}
                                          </Button>,
                                      ]
                                    : [],
                            )}
                        </>
                    ) : spot ? (
                        <>
                            {spot.folder && <MoreMenu label="Folder" items={onFolder.items([spot.folder])} />}
                            {top && drive && <DriveMenu owner={owner} drive={drive} canSetPrimary={list.canSetPrimary} files={files} usual={usualLine} onGo={(to) => onGo(to ?? null)} />}
                            {spot.place && (
                                <>
                                    <Button variant="outline" size="sm" onClick={() => setDialog('folder')}>
                                        <FolderPlus className="max-[22.5rem]:hidden" /> New folder
                                    </Button>
                                    <Button size="sm" className="max-sm:col-span-2" onClick={() => setDialog('file')}>
                                        <Plus /> New file
                                    </Button>
                                </>
                            )}
                        </>
                    ) : (
                        <NewStorage owner={owner} onMade={onGo} />
                    )}
                </div>
            </div>

            {spot || searching ? (
                <RightClickMenu items={menu}>{table}</RightClickMenu>
            ) : (
                <>
                    <table className="w-full table-fixed text-sm">
                        <tbody>
                            {[...spots.values()]
                                .filter((s) => !s.above.length)
                                .map((s) => (
                                    <PlaceRow
                                        key={s.key}
                                        owner={owner}
                                        spot={s}
                                        about={s.drive ? [driveHint(s.drive), s.drive.dv != null && `floor ${s.drive.floor} · DV${s.drive.dv}`, s.drive.primary && 'primary storage', s.drive.storage?.from && `from ${s.drive.storage.from}`].filter(Boolean).join(' · ') : 'Nowhere to be'}
                                        count={countIn(list, spots, s.key) + (s.drive && s.key === driveSpot(s.drive) && s.drive.primary ? countIn(list, spots, INBOX_NODE) : 0)}
                                        onGo={onGo}
                                        onDrop={onDrop}
                                    />
                                ))}
                        </tbody>
                    </table>
                    {!spots.size && <Say className="py-6 text-center">no drives yet.</Say>}
                    {noDrives && <div className="mt-4 border-t border-border pt-4">{noDrives}</div>}
                </>
            )}

            {spot?.place && <NewFolder open={dialog === 'folder'} onClose={() => setDialog(null)} owner={owner} spot={spot} onMade={onGo} />}
            {spot?.place && <NewFile open={dialog === 'file'} onClose={() => setDialog(null)} owner={owner} spot={spot} />}
            {inFolder.windows}
            {onFolder.windows}
        </Card>
    );
}

/** A place above this one: opens it, and takes what's dropped on it. */
function Crumb({ owner, spot, name, onGo, onDrop }: { owner: NamedOwner; spot: Spot | null; name: string; onGo: (key: string | null) => void; onDrop: OnDrop }) {
    const { over, props } = useDrop(owner, spot, onDrop);
    return (
        <span className="flex min-w-0 items-center gap-1" {...props}>
            <button type="button" onClick={() => onGo(spot?.key ?? null)} className={cn('min-w-0 cursor-pointer truncate text-muted-foreground outline-none hover:text-primary focus-visible:text-accent pointer-coarse:min-h-8', over && 'bg-accent text-accent-foreground')}>
                {name}
            </button>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        </span>
    );
}

const rowClass = 'border-t border-border align-middle first:border-t-0 hover:bg-muted';
const nameClass = 'flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-3 py-1.5 text-left outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]';

/** A drive, or the Inbox: always there, so nothing to tick or move. `among`: in a list of files, with their columns */
function PlaceRow({ owner, spot, about, count, among, onGo, onDrop }: { owner: NamedOwner; spot: Spot; about: string; count: number; among?: boolean; onGo: (key: string) => void; onDrop: OnDrop }) {
    const { over, props } = useDrop(owner, spot, onDrop);
    const Glyph = spotIcon(spot);
    const files = count > 0 && (count === 1 ? '1 file' : `${count} files`);
    return (
        <tr className={cn(rowClass, over && 'bg-accent/20')} {...props}>
            {among && <td />}
            <td className={among ? 'pr-2' : 'px-2'}>
                <button type="button" onClick={() => onGo(spot.key)} className={nameClass}>
                    <Glyph className="size-5 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                            <span className="min-w-0 truncate">{spot.name}</span>
                            {spot.drive?.ruled && <Ruled className="text-muted-foreground" />}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{among && files ? `${about} · ${files}` : about}</span>
                    </span>
                    {!among && files && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{files}</span>}
                </button>
            </td>
            {among && (
                <>
                    <td className="@max-2xl:hidden" />
                    <td className="@max-2xl:hidden" />
                    <td className="@max-2xl:hidden" />
                    <td />
                </>
            )}
        </tr>
    );
}

interface LineProps {
    owner: NamedOwner;
    file: FileRow;
    /** A folder's own, to drop things on */
    spot: Spot | null;
    /** Found by searching, somewhere else than here */
    where?: string;
    ticked: boolean;
    onTick: (range: boolean) => void;
    onOpen: () => void;
    /** Right-clicked */
    onMenu: () => void;
    items: (MenuItem | false)[];
    /** What goes along when this is dragged */
    drag: () => FileRow[];
    onDrop: OnDrop;
}

/** One folder or file in the list: the row opens it, and it can be ticked, dragged and right-clicked. */
function FileLine({ owner, file: f, spot, where, ticked, onTick, onOpen, onMenu, items, drag, onDrop }: LineProps) {
    const tz = useTimeZone();
    const touch = useTouch();
    const { over, props } = useDrop(owner, spot, onDrop);
    const day = formatDay(f.updatedAt, tz);
    const from = f.from ? `from ${f.from}` : owner.kind === 'crews' && `by ${f.by}`;
    return (
        <tr
            // On a touch screen holding one opens its menu instead
            draggable={!touch}
            onDragStart={(e) => startDrag(e, owner, drag())}
            onDragEnd={endDrag}
            onContextMenu={onMenu}
            onClick={(e) => (e.ctrlKey || e.metaKey || e.shiftKey ? onTick(e.shiftKey) : onOpen())}
            className={cn(rowClass, 'cursor-pointer', ticked && 'bg-primary/10', over && 'bg-accent/20')}
            {...props}
        >
            <td className="pl-2" onClick={(e) => e.stopPropagation()}>
                <input type="checkbox" aria-label={`Tick ${fileName(f)}`} checked={ticked} onChange={(e) => onTick((e.nativeEvent as MouseEvent).shiftKey)} />
            </td>
            <td className="pr-2">
                <button
                    type="button"
                    onClick={(e) => {
                        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                        e.stopPropagation();
                        onOpen();
                    }}
                    className={nameClass}
                >
                    <FileIcon type={f.type} className="size-5" />
                    <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                            <span className="min-w-0 truncate">
                                {f.name}
                                {f.type !== 'folder' && <span className="text-muted-foreground">.{fileType(f.type).ext}</span>}
                            </span>
                            {f.ruled && <Ruled className="text-muted-foreground" />}
                        </span>
                        {where && <span className="block truncate text-xs text-muted-foreground">in {where}</span>}
                        <span className="block truncate text-xs text-muted-foreground @2xl:hidden">{[typeOf(f), from, day].filter(Boolean).join(' · ')}</span>
                    </span>
                </button>
            </td>
            <td className="truncate pr-2 text-xs text-muted-foreground @max-2xl:hidden">{typeOf(f)}</td>
            <td className="truncate pr-2 text-xs text-muted-foreground @max-2xl:hidden">{f.from ?? f.by}</td>
            <td className="truncate pr-2 text-xs text-muted-foreground tabular-nums @max-2xl:hidden">{day}</td>
            <td onClick={(e) => e.stopPropagation()}>
                <MoreMenu size="icon" label={`More for ${fileName(f)}`} items={items} />
            </td>
        </tr>
    );
}

function NewFolder({ open, onClose, owner, spot, onMade }: { open: boolean; onClose: () => void; owner: NamedOwner; spot: Spot; onMade: (id: string) => void }) {
    const add = useAction(
        (name: string) => api<FileRow>(`${filesUrl(owner)}/folders`, 'POST', { place: spot.place, name }),
        'folder made.',
        (f) => {
            onClose();
            onMade(f.id);
        },
    );
    return <NameDialog open={open} onClose={onClose} title="New folder" button="Create" busy={add.isPending} onSave={add.mutate} />;
}

function NewFile({ open, onClose, owner, spot }: { open: boolean; onClose: () => void; owner: NamedOwner; spot: Spot }) {
    const add = useAction((draft: object) => api(filesUrl(owner), 'POST', { place: spot.place, ...draft }), 'file saved.', onClose);
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            {/* A click beside it doesn't close it: what's typed would go */}
            <DialogContent className="max-w-2xl" aria-describedby={undefined} onInteractOutside={(e) => e.preventDefault()}>
                <DialogTitle>New file</DialogTitle>
                <FileForm busy={add.isPending} onSave={add.mutate} onCancel={onClose} />
            </DialogContent>
        </Dialog>
    );
}

/** One file, opened: what it says, then what can be done with it. */
function FileWindow({ owner, fileId, inName, onClose }: { owner: NamedOwner; fileId: string; inName: string; onClose: () => void }) {
    const { data: file, isError, error } = useFile(owner, fileId);
    const tz = useTimeZone();
    const [editing, setEditing] = useState(false);
    const { items, start, windows } = useFileActions(owner, { inName, onGone: onClose });
    const save = useAction(
        (draft: object) => api(`${filesUrl(owner)}/${fileId}`, 'PUT', { ...draft, updatedAt: file!.updatedAt }),
        'file saved.',
        () => setEditing(false),
    );
    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-2xl" aria-describedby={undefined} onInteractOutside={(e) => editing && e.preventDefault()}>
                <DialogTitle className="break-all normal-case">{file ? fileName(file) : 'File'}</DialogTitle>
                {isError ? (
                    <Say>{error.message}</Say>
                ) : !file ? (
                    <Loading>opening it...</Loading>
                ) : editing ? (
                    <FileForm file={file} busy={save.isPending} onSave={save.mutate} onCancel={() => setEditing(false)} />
                ) : (
                    <>
                        <p className="mb-4 text-xs text-muted-foreground">{[fileType(file.type).label, file.from && `from ${file.from}`, owner.kind === 'crews' && !file.from && `by ${file.by}`, formatDay(file.updatedAt, tz)].filter(Boolean).join(' · ')}</p>
                        <FileContents file={file} />
                        <div className="mt-6 flex flex-wrap justify-end gap-2">
                            <MoreMenu size="default" items={items([file]).filter((i) => i && i.key !== 'send')} />
                            <Button variant={file.canEdit ? 'outline' : 'default'} onClick={() => start('send', [file])}>
                                Send
                            </Button>
                            {file.canEdit && <Button onClick={() => setEditing(true)}>Edit</Button>}
                        </div>
                        {windows}
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
