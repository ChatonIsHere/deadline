import { type FileDrive, fileName, type FileOwner, filePath, type FileRow, fileType, INBOX_NODE, MAX_FILE_NAME } from '@shared/files';
import { ChevronRight, Cpu, FileQuestion, FolderPlus, Inbox, Plus } from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { ConfirmDialog, Help, Loading, Say } from '@/components/common';
import { FileContents, FileIcon } from '@/components/files/file-body';
import { FileForm } from '@/components/files/file-form';
import { RecipientForm } from '@/components/files/recipient-form';
import { DriveMenu, NewStorage, storageIcon } from '@/components/files/storages';
import { Button } from '@/components/ui/button';
import { Card, overlineClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { type MenuItem, MoreMenu } from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { api, useAction } from '@/lib/api';
import { driveHint, driveSpot, filesUrl, type NamedOwner, placeOptions, type Spot, spotOf, spotsOf, UNSORTED, useFile, useFiles } from '@/lib/files';
import { formatDay, useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

const HELP: Record<string, string> = {
    [INBOX_NODE]: 'copies of files others send land here. it stays on the primary storage. move what\'s in it where it belongs.',
    [UNSORTED]: "these have nowhere to be: the File node, vehicle or storage they were on is gone, or they were sent while there was no primary storage. move them, or delete them.",
};

/**
 * A crew's or a runner's files: the drives (their storages, vehicles' onboard Agents, and the File
 * nodes of their NET Architectures) down the side, and what's in the open one. The Inbox is a
 * folder that's always first on the primary one. Where you are is in the
 * address (?at=), and so is the open file (?open=), so Back works and a file can be linked to.
 * `noDrives`: what to say under the drives when there are no File nodes yet.
 */
export function FileBrowser({ owner, noDrives }: { owner: NamedOwner; noDrives?: ReactNode }) {
    const { data: list, isError, error } = useFiles(owner);
    const [params, setParams] = useSearchParams();
    const [dialog, setDialog] = useState<'file' | 'folder' | null>(null);

    if (isError) return <Say>{error.message}</Say>;
    if (!list) return <Loading>reading the drives...</Loading>;

    const spots = spotsOf(list);
    const openId = params.get('open');
    const openRow = list.files.find((f) => f.id === openId);
    const primary = list.drives.find((d) => d.primary);
    // Where the address says (what's sent is unsorted while there's no Inbox); for a link to a file, where it is; otherwise the primary storage, or whatever there is
    const at = params.get('at') ?? '';
    const spot: Spot | undefined = spots.get(at) ?? (at === INBOX_NODE ? spots.get(UNSORTED) : undefined) ?? (openRow && spots.get(spotOf(openRow))) ?? (primary && spots.get(driveSpot(primary))) ?? [...spots.values()][0];
    const folder = list.files.find((f) => f.id === spot?.key);
    const here = list.files.filter((f) => spotOf(f) === spot?.key);

    const go = (key: string) => setParams({ at: key }, { preventScrollReset: true });
    const open = (id: string) => setParams({ at: spot!.key, open: id }, { preventScrollReset: true });
    const close = () => setParams({ at: spot!.key }, { replace: true, preventScrollReset: true });

    /** Files anywhere on a drive, folders aside */
    const count = (top: string) => list.files.filter((f) => f.type !== 'folder' && spots.get(spotOf(f))?.top === top).length;
    const tops = [...spots.values()].filter((s) => !s.above.length);
    const drives = new Map(list.drives.map((d) => [driveSpot(d), d]));
    const inbox = spot?.key === INBOX_NODE;
    const drive = spot && drives.get(inbox ? INBOX_NODE : spot.top);
    /** Whose drive it is, how hard it is to get at, and whether the crew's Inbox is on it */
    const about = drive && [drive.group, drive.dv != null && `floor ${drive.floor} · DV${drive.dv}`, owner.kind === 'crews' && drive.primary && 'primary storage'].filter(Boolean).join(' · ');
    const sent = list.files.filter((f) => f.type !== 'folder' && isIn(spots, f, INBOX_NODE)).length;

    return (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <div className="lg:hidden">
                <Label htmlFor="file-drive">Drive</Label>
                <Select id="file-drive" value={spot?.top ?? ''} onChange={go} placeholder="none yet" options={tops.map((s) => ({ value: s.key, label: s.name, hint: [driveHint(drives.get(s.key)), count(s.key) || null].filter(Boolean).join(' · ') }))} />
                <div className="mt-3 space-y-3">
                    {noDrives}
                    <NewStorage owner={owner} onMade={go} />
                </div>
            </div>
            <Card className="space-y-1 p-2 max-lg:hidden">
                <nav aria-label="Drives">
                    {tops.map((s, i) => {
                        const group = drives.get(s.key)?.group;
                        const before = i > 0 ? drives.get(tops[i - 1].key)?.group : undefined;
                        return (
                            <div key={s.key}>
                                {group && group !== before && <p className={cn(overlineClass, 'truncate px-2 pt-3 pb-1')}>{group}</p>}
                                <button
                                    type="button"
                                    aria-current={s.key === spot?.top ? 'true' : undefined}
                                    onClick={() => go(s.key)}
                                    className={cn(
                                        'cut flex w-full cursor-pointer items-center gap-2 px-2 py-2 text-left text-sm outline-none [--cut:6px] focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
                                        s.key === spot?.top ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
                                    )}
                                >
                                    <DriveIcon spot={s.key} drive={drives.get(s.key)} />
                                    <span className="min-w-0 flex-1 truncate">{s.name}</span>
                                    {count(s.key) > 0 && <span className="text-xs tabular-nums opacity-70">{count(s.key)}</span>}
                                </button>
                            </div>
                        );
                    })}
                </nav>
                <div className="space-y-3 p-2">
                    {noDrives}
                    <NewStorage owner={owner} onMade={go} />
                </div>
            </Card>

            {spot && (
                <Card className="min-w-0 p-4 sm:p-5">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                        <nav aria-label="Folder" className="flex min-w-0 flex-wrap items-center gap-1 font-display text-sm tracking-wider uppercase">
                            {spot.above.map((a) => (
                                <span key={a.key} className="flex min-w-0 items-center gap-1">
                                    <button type="button" onClick={() => go(a.key)} className="min-w-0 cursor-pointer truncate text-muted-foreground hover:text-primary">
                                        {a.name}
                                    </button>
                                    <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                                </span>
                            ))}
                            <h2 className="min-w-0 truncate text-sm text-primary">{spot.name}</h2>
                        </nav>
                        {about && <span className="text-xs text-muted-foreground">{about}</span>}
                        {drive?.storage?.from && <span className="text-xs text-muted-foreground">from {drive.storage.from}</span>}
                        <div className={cn('ml-auto flex items-center justify-end gap-2', spot.place && 'max-sm:grid max-sm:w-full max-sm:grid-cols-2')}>
                            {!folder && drive && (inbox ? sent > 0 : drive.storage || list.canSetPrimary || count(spot.top) > 0) && <DriveMenu key={spot.key} owner={owner} drive={drive} canSetPrimary={list.canSetPrimary} files={inbox ? sent : count(spot.top)} onGo={(to) => (to ? go(to) : setParams({}, { replace: true, preventScrollReset: true }))} />}
                            {folder && <FolderMenu key={folder.id} owner={owner} folder={folder} list={list} onGone={() => go(spot.above.at(-1)!.key)} />}
                            {spot.place && (
                                <>
                                    <Button variant="outline" size="sm" onClick={() => setDialog('folder')}>
                                        <FolderPlus /> New folder
                                    </Button>
                                    <Button size="sm" className="max-sm:col-span-2" onClick={() => setDialog('file')}>
                                        <Plus /> New file
                                    </Button>
                                </>
                            )}
                            {HELP[spot.key] && <Help end>{HELP[spot.key]}</Help>}
                        </div>
                    </div>
                    {here.length || spot.key === (primary && driveSpot(primary)) ? (
                        <ul className="divide-y divide-border">
                            {primary && spot.key === driveSpot(primary) && <InboxLine sent={sent} onOpen={() => go(INBOX_NODE)} />}
                            {here.map((f) => (
                                <FileLine key={f.id} file={f} crew={owner.kind === 'crews'} onOpen={() => (f.type === 'folder' ? go(f.id) : open(f.id))} />
                            ))}
                        </ul>
                    ) : (
                        <Say className="py-6 text-center">{inbox ? 'nothing sent here yet.' : 'nothing filed here yet.'}</Say>
                    )}
                </Card>
            )}

            {spot?.place && <NewFolder open={dialog === 'folder'} onClose={() => setDialog(null)} owner={owner} spot={spot} onMade={go} />}
            {spot?.place && <NewFile open={dialog === 'file'} onClose={() => setDialog(null)} owner={owner} spot={spot} />}
            {openId && <FileWindow key={openId} owner={owner} fileId={openId} list={list} onClose={close} />}
        </div>
    );
}

function DriveIcon({ spot, drive }: { spot: string; drive?: FileDrive }) {
    const Glyph = spot === UNSORTED ? FileQuestion : drive?.storage ? storageIcon(drive.storage) : Cpu;
    return <Glyph className="size-4 shrink-0" aria-hidden />;
}

/** Whether something's in a spot, or in a folder there */
const isIn = (spots: Map<string, Spot>, f: FileRow, key: string) => spotOf(f) === key || !!spots.get(spotOf(f))?.above.some((a) => a.key === key);

/** The Inbox: a folder like the rest, but always there and always first. */
function InboxLine({ sent, onOpen }: { sent: number; onOpen: () => void }) {
    return (
        <li>
            <button type="button" onClick={onOpen} className="flex w-full cursor-pointer items-center gap-3 px-2 py-2 text-left outline-none hover:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]">
                <Inbox className="size-5 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">Inbox</span>
                    <span className="block truncate text-xs text-muted-foreground">What others send</span>
                </span>
                {sent > 0 && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{sent === 1 ? '1 file' : `${sent} files`}</span>}
            </button>
        </li>
    );
}

/** One folder or file in the list: the whole row opens it. */
function FileLine({ file: f, crew, onOpen }: { file: FileRow; crew: boolean; onOpen: () => void }) {
    const tz = useTimeZone();
    const about = [f.type === 'folder' ? 'Folder' : fileType(f.type).label, f.from ? `from ${f.from}` : crew && `by ${f.by}`].filter(Boolean).join(' · ');
    return (
        <li>
            <button type="button" onClick={onOpen} className="flex w-full cursor-pointer items-center gap-3 px-2 py-2 text-left outline-none hover:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]">
                <FileIcon type={f.type} className="size-5" />
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">
                        {f.name}
                        {f.type !== 'folder' && <span className="text-muted-foreground">.{fileType(f.type).ext}</span>}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{about}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatDay(f.updatedAt, tz)}</span>
            </button>
        </li>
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

function NameDialog({ open, onClose, title, button, name: was = '', busy, onSave }: { open: boolean; onClose: () => void; title: string; button: string; name?: string; busy: boolean; onSave: (name: string) => void }) {
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>{title}</DialogTitle>
                <NameForm was={was} button={button} busy={busy} onSave={onSave} />
            </DialogContent>
        </Dialog>
    );
}

function NameForm({ was, button, busy, onSave }: { was: string; button: string; busy: boolean; onSave: (name: string) => void }) {
    const [name, setName] = useState(was);
    return (
        <form
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                e.stopPropagation();
                onSave(name.trim());
            }}
            className="mt-4 space-y-4"
        >
            <div>
                <Label htmlFor="folder-name">Name</Label>
                <Input id="folder-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_FILE_NAME} autoFocus autoComplete="off" />
            </div>
            <div className="flex justify-end">
                <Button disabled={!name.trim() || name.trim() === was || busy}>{button}</Button>
            </div>
        </form>
    );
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

type Doing = 'move' | 'copy' | 'send' | 'delete' | 'rename' | null;

/** Moving, copying, sending and deleting a file or a folder: what a menu offers, and the windows behind it. */
function useFileActions(owner: NamedOwner, f: FileRow | undefined, list: Parameters<typeof placeOptions>[0], onGone: () => void) {
    const [doing, setDoing] = useState<Doing>(null);
    const folder = f?.type === 'folder';
    const remove = useAction(() => api(`${filesUrl(owner)}/${f!.id}`, 'DELETE'), folder ? 'folder deleted.' : 'file deleted.', onGone);
    const move: MenuItem | false = !!f?.canMove && { key: 'move', label: 'Move', onSelect: () => setDoing('move') };
    const copy: MenuItem = { key: 'copy', label: 'Copy', hint: 'to a storage, drive or folder here', onSelect: () => setDoing('copy') };
    const del: MenuItem | false = !!f?.canEdit && { key: 'delete', label: 'Delete', danger: true, onSelect: () => setDoing('delete') };
    const windows = f && (
        <>
            <PlaceDialog open={doing === 'move'} onClose={() => setDoing(null)} owner={owner} file={f} list={list} />
            <PlaceDialog copying open={doing === 'copy'} onClose={() => setDoing(null)} owner={owner} file={f} list={list} />
            <SendDialog open={doing === 'send'} onClose={() => setDoing(null)} owner={owner} file={f} />
            <ConfirmDialog
                open={doing === 'delete'}
                onOpenChange={(o) => setDoing(o ? 'delete' : null)}
                title={`Delete ${fileName(f)}?`}
                description={folder ? 'Everything in it goes too. Copies sent to others stay with them.' : 'Copies sent to others stay with them. Links to it stop working.'}
                onConfirm={() => remove.mutate()}
            />
        </>
    );
    return { doing, setDoing, move, copy, del, windows };
}

function FolderMenu({ owner, folder, list, onGone }: { owner: NamedOwner; folder: FileRow; list: Parameters<typeof placeOptions>[0]; onGone: () => void }) {
    const { doing, setDoing, move, copy, del, windows } = useFileActions(owner, folder, list, onGone);
    const rename = useAction(
        (name: string) => api(`${filesUrl(owner)}/${folder.id}`, 'PUT', { name, updatedAt: folder.updatedAt }),
        'folder renamed.',
        () => setDoing(null),
    );
    return (
        <>
            <MoreMenu
                label="Folder"
                items={[
                    folder.canEdit && { key: 'rename', label: 'Rename', onSelect: () => setDoing('rename') },
                    move,
                    copy,
                    { key: 'send', label: 'Send a copy', hint: 'the folder and everything in it', onSelect: () => setDoing('send') },
                    del,
                ]}
            />
            <NameDialog open={doing === 'rename'} onClose={() => setDoing(null)} title="Rename folder" button="Save" name={folder.name} busy={rename.isPending} onSave={rename.mutate} />
            {windows}
        </>
    );
}

/** One file, opened: what it says, then what can be done with it. */
function FileWindow({ owner, fileId, list, onClose }: { owner: NamedOwner; fileId: string; list: Parameters<typeof placeOptions>[0]; onClose: () => void }) {
    const { data: file, isError, error } = useFile(owner, fileId);
    const tz = useTimeZone();
    const [editing, setEditing] = useState(false);
    const { setDoing, move, copy, del, windows } = useFileActions(owner, file, list, onClose);
    const save = useAction(
        (draft: object) => api(`${filesUrl(owner)}/${fileId}`, 'PUT', { ...draft, updatedAt: file!.updatedAt }),
        'file saved.',
        () => setEditing(false),
    );
    const copyLink = () => void navigator.clipboard.writeText(window.location.origin + filePath(owner, fileId)).then(() => toast.success('link copied. it opens for anyone who can see these files.'));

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
                        <p className="mb-4 text-xs text-muted-foreground">
                            {[fileType(file.type).label, file.from && `from ${file.from}`, owner.kind === 'crews' && !file.from && `by ${file.by}`, formatDay(file.updatedAt, tz)].filter(Boolean).join(' · ')}
                        </p>
                        <FileContents file={file} />
                        <div className="mt-6 flex flex-wrap justify-end gap-2">
                            <MoreMenu size="default" items={[move, copy, { key: 'link', label: 'Copy link', hint: `to it here, for whoever can see ${owner.name}'s files`, onSelect: copyLink }, del]} />
                            <Button variant={file.canEdit ? 'outline' : 'default'} onClick={() => setDoing('send')}>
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

/** Moves a file or folder somewhere else among the same files, or puts a copy there (next to it, unless they pick somewhere). */
function PlaceDialog({ copying = false, open, onClose, owner, file, list }: { copying?: boolean; open: boolean; onClose: () => void; owner: NamedOwner; file: FileRow; list: Parameters<typeof placeOptions>[0] }) {
    const options = placeOptions(list, file, copying);
    const [picked, setTo] = useState('');
    const to = picked || (copying ? spotOf(file) : '');
    const place = options.find((o) => o.value === to)?.place;
    const verb = copying ? 'Copy' : 'Move';
    const put = useAction(() => api(`${filesUrl(owner)}/${file.id}/${copying ? 'copy' : 'move'}`, 'POST', { place }), copying ? 'copied.' : 'moved.', onClose);
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>
                    {verb} {fileName(file)}
                </DialogTitle>
                {options.length ? (
                    <div className="mt-4">
                        <Label htmlFor="move-to">To</Label>
                        <Select id="move-to" value={place ? to : ''} onChange={setTo} placeholder="Pick a storage or folder" options={options} />
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">there's nowhere else to put it yet. add a {owner.kind === 'crews' ? 'shard' : 'storage'}, or a File node to a NET Architecture.</p>
                )}
                <div className="mt-6 flex justify-end">
                    <Button disabled={!place || put.isPending} onClick={() => put.mutate()}>
                        {verb}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

/** Sends a copy to another character's or a crew's Inbox. */
function SendDialog({ open, onClose, owner, file }: { open: boolean; onClose: () => void; owner: NamedOwner; file: FileRow }) {
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle help="a copy lands in their Inbox and yours stays where it is. to point someone at this one instead, use Copy link, or send it as a link from a chat. for an NPC, attach it to a message to them.">Send {fileName(file)}</DialogTitle>
                {open && <SendForm owner={owner} file={file} onDone={onClose} />}
            </DialogContent>
        </Dialog>
    );
}

function SendForm({ owner, file, onDone }: { owner: NamedOwner; file: FileRow; onDone: () => void }) {
    const send = useAction((to: FileOwner) => api(`${filesUrl(owner)}/${file.id}/send`, 'POST', { to }), "sent. it's in their Inbox.", onDone);
    return <RecipientForm owner={owner} button="Send a copy" busy={send.isPending} onSend={(to) => send.mutate(to)} />;
}
