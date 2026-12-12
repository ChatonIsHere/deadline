import { type ChatFile, type FileKind, fileName, filePath, type FileRow, fileType, MAX_CHAT_FILES } from '@shared/files';
import { Link2, Lock } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Loading, Say } from '@/components/common';
import { FileContents, FileIcon } from '@/components/files/file-body';
import { type FileDraft, FileForm } from '@/components/files/file-form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { optionClass, Select } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MIN_SEARCH } from '@/components/ui/tag-input';
import { api, artThumbUrl, useAction } from '@/lib/api';
import { driveHint, driveSpot, filesUrl, type NamedOwner, placeOptions, spotOf, spotsOf, useChatFile, useFile, useFileOwners, useFiles } from '@/lib/files';
import { cn, searchable } from '@/lib/utils';

/** A file picked to go with the next message. */
export interface PickedFile {
    id: string;
    name: string;
    type: FileKind;
    link: boolean;
    /** Written just now, for this message */
    draft?: FileDraft;
}

/** Files sent with a message: copies open right there, links go to where the file is kept. */
export function ChatFiles({ chatId, files }: { chatId: string; files: ChatFile[] }) {
    if (!files?.length) return null;
    return (
        <div className="mt-1 flex flex-col items-start gap-2">
            {files.map((f) => (f.link ? <LinkedFile key={f.id} file={f} /> : <SentFile key={f.id} chatId={chatId} file={f} />))}
        </div>
    );
}

const tileClass = 'cut-frame flex w-full max-w-md items-center gap-3 p-3 text-left [--cut:10px]';
const openClass = 'cursor-pointer outline-none hover:[--frame:var(--color-primary)] focus-visible:[--frame:var(--color-accent)]';

function Name({ file, children }: { file: ChatFile; children: string }) {
    return (
        <span className="min-w-0 flex-1">
            <span className="block truncate font-display text-primary">{fileName(file)}</span>
            <span className="block text-xs text-muted-foreground">{children}</span>
        </span>
    );
}

function SentFile({ chatId, file }: { chatId: string; file: ChatFile }) {
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const { data, isError, error } = useChatFile(chatId, open ? file.id : null);
    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className={cn(tileClass, openClass)}>
                {file.imageId ? <img src={artThumbUrl(file.imageId)} alt="" loading="lazy" className="cut size-12 shrink-0 object-cover [--cut:6px]" /> : <FileIcon type={file.type} className="size-6" />}
                <Name file={file}>{fileType(file.type).label}</Name>
            </button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    <DialogTitle className="break-all normal-case">{fileName(file)}</DialogTitle>
                    {isError ? <Say>{error.message}</Say> : !data ? <Loading>opening it...</Loading> : <FileContents file={data} />}
                    <div className="mt-6 flex justify-end">
                        <Button disabled={!data} onClick={() => setSaving(true)}>
                            Save a copy
                        </Button>
                    </div>
                    <SaveDialog open={saving} onClose={() => setSaving(false)} file={file} />
                </DialogContent>
            </Dialog>
        </>
    );
}

/** A link to a file where it's kept. Those who can't see the files there are told so, and nothing more. */
function LinkedFile({ file }: { file: ChatFile }) {
    const to = file.link?.to ?? null;
    const { data, isError, error } = useFile(to && { kind: to.kind, id: to.id }, to?.fileId ?? null);
    if (!to || isError)
        return (
            <div className={cn(tileClass, 'text-muted-foreground')}>
                <Lock className="size-6 shrink-0" aria-hidden />
                <Name file={file}>{to ? error!.message : 'this file was deleted.'}</Name>
            </div>
        );
    return (
        <Link to={filePath(to, to.fileId)} aria-busy={!data} className={cn(tileClass, openClass)}>
            <Link2 className="size-6 shrink-0 text-accent" aria-hidden />
            <Name file={file}>{`link: in ${to.name}'s files`}</Name>
        </Link>
    );
}

/** Keeps a copy of a sent file among one of your characters' or crews' files. */
function SaveDialog({ open, onClose, file }: { open: boolean; onClose: () => void; file: ChatFile }) {
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>Save {fileName(file)}</DialogTitle>
                {open && <SaveForm file={file} onDone={onClose} />}
            </DialogContent>
        </Dialog>
    );
}

const ownerOption = (o: NamedOwner) => ({ value: `${o.kind}:${o.id}`, label: o.name, hint: o.kind === 'crews' ? 'crew' : 'runner' });

function SaveForm({ file, onDone }: { file: ChatFile; onDone: () => void }) {
    const owners = useFileOwners();
    const [picked, setPicked] = useState('');
    const owner = owners.find((o) => ownerOption(o).value === picked) ?? owners[0];
    const { data: list } = useFiles(owner ?? null);
    const places = list ? placeOptions(list) : [];
    const [at, setAt] = useState('');
    const place = places.find((p) => p.value === at);
    const save = useAction(() => api(`${filesUrl(owner)}/keep`, 'POST', { chatFileId: file.id, place: place?.place ?? null }), () => `saved in ${owner.name}'s files.`, onDone);
    if (!owner) return <p className="text-sm text-muted-foreground">you need a runner to keep files.</p>;
    return (
        <div className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <Label htmlFor="save-owner">Whose files</Label>
                    <Select
                        id="save-owner"
                        value={ownerOption(owner).value}
                        onChange={(v) => {
                            setPicked(v);
                            setAt('');
                        }}
                        options={owners.map(ownerOption)}
                    />
                </div>
                <div>
                    <Label htmlFor="save-at">Where</Label>
                    <Select id="save-at" value={at} onChange={setAt} options={[{ value: '', label: 'Inbox' }, ...places]} />
                </div>
            </div>
            <div className="flex justify-end">
                <Button disabled={save.isPending} onClick={() => save.mutate()}>
                    Save
                </Button>
            </div>
        </div>
    );
}

const HOW = { new: 'New file', copy: 'A copy', link: 'A link' };

/**
 * A file for the next message: a new one written there and then, or one from the character's files or
 * their crews', as a copy or a link. A link to an NPC's would open for no player, so theirs are copies.
 */
export function FilePicker({ open, onOpenChange, asRunnerId, npc, crewChat, picked, onPick }: { open: boolean; onOpenChange: (open: boolean) => void; asRunnerId: string; npc: boolean; /** In a crew's chat, a copy goes to the crew */ crewChat: boolean; picked: PickedFile[]; onPick: (file: PickedFile) => void }) {
    const lands = crewChat ? "a copy lands in the crew's Inbox" : "a copy lands in everyone else's Inbox";
    const pick = (f: PickedFile) => {
        onPick(f);
        onOpenChange(false);
    };
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle
                    help={npc ? `new file: write one now. the NPC doesn't keep it. a copy: of one they've been given. either way it opens from the message, and ${lands}. up to ${MAX_CHAT_FILES} a message.` : `new file: write one now. it's kept on your primary storage too. a copy: of one you have already. either way it opens from the message, and ${lands}. a link: it points to the file where it is, and only opens for people who can see the files there (a crew's players, say). up to ${MAX_CHAT_FILES} a message.`}
                >
                    Send a file
                </DialogTitle>
                {open && <PickerBody asRunnerId={asRunnerId} npc={npc} taken={picked} onPick={pick} onCancel={() => onOpenChange(false)} />}
            </DialogContent>
        </Dialog>
    );
}

function PickerBody({ npc, onCancel, ...props }: { asRunnerId: string; npc: boolean; taken: PickedFile[]; onPick: (file: PickedFile) => void; onCancel: () => void }) {
    const [how, setHow] = useState<keyof typeof HOW>('new');
    const write = <FileForm action="Attach" busy={false} onSave={(draft) => props.onPick({ id: crypto.randomUUID(), name: draft.name, type: draft.type, link: false, draft })} onCancel={onCancel} />;
    return (
        <div className="mt-4 space-y-3">
            <Tabs value={how} onValueChange={(v) => setHow(v as keyof typeof HOW)}>
                <TabsList className="mb-0">
                    {Object.entries(HOW).filter(([k]) => !npc || k !== 'link').map(([k, label]) => (
                        <TabsTrigger key={k} value={k}>
                            {label}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>
            {/* Stays put, so a look at the other tabs loses nothing that was typed */}
            <div hidden={how !== 'new'}>{write}</div>
            {how !== 'new' && <KeptFiles {...props} link={how === 'link'} />}
        </div>
    );
}

/** Looks through the character's files and their crews' for one to send. */
function KeptFiles({ asRunnerId, taken, link, onPick }: { asRunnerId: string; taken: PickedFile[]; link: boolean; onPick: (file: PickedFile) => void }) {
    const owners = useFileOwners([asRunnerId]);
    const [from, setFrom] = useState('');
    const owner = owners.find((o) => ownerOption(o).value === from) ?? owners[0];
    const { data: list } = useFiles(owner ?? null);
    const [at, setAt] = useState('');
    const [typed, setTyped] = useState('');

    const spots = list ? spotsOf(list) : new Map<string, never>();
    const spot = spots.get(at);
    const q = searchable(typed);
    const searching = q.length >= MIN_SEARCH;
    const files = (list?.files ?? []).filter((f) => !taken.some((t) => t.id === f.id));
    // Searching looks everywhere; otherwise what's in the open folder, or the drives that have something
    const shown = searching ? files.filter((f) => f.type !== 'folder' && searchable(fileName(f)).includes(q)).slice(0, 50) : spot ? files.filter((f) => spotOf(f) === spot.key) : [];
    const drives = !searching && !spot ? [...spots.values()].filter((s) => !s.above.length && files.some((f) => spots.get(spotOf(f))?.top === s.key)) : [];
    const hints = new Map((list?.drives ?? []).map((d) => [driveSpot(d), driveHint(d)]));
    const up = spot?.above.at(-1);
    const choose = (f: FileRow) => (f.type === 'folder' ? setAt(f.id) : onPick({ id: f.id, name: f.name, type: f.type, link }));
    const row = cn(optionClass, 'w-full gap-3 px-2 text-left text-sm hover:bg-muted focus-visible:bg-muted');

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
                <Select
                    aria-label="Whose files"
                    value={owner ? ownerOption(owner).value : ''}
                    onChange={(v) => {
                        setFrom(v);
                        setAt('');
                    }}
                    options={owners.map(ownerOption)}
                />
                <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search" aria-label="Search files" />
            </div>
            <div className="h-72 overflow-y-auto">
                {spot && !searching && (
                    <button type="button" className={cn(row, 'text-muted-foreground')} onClick={() => setAt(up?.key ?? '')}>
                        <span className="w-4 text-center">..</span>
                        <span className="min-w-0 truncate">{[...spot.above.map((a) => a.name), spot.name].join(' / ')}</span>
                    </button>
                )}
                {drives.map((s) => (
                    <button key={s.key} type="button" className={row} onClick={() => setAt(s.key)}>
                        <FileIcon type="folder" />
                        <span className="min-w-0 flex-1 truncate">{s.name}</span>
                        <span className="text-xs text-muted-foreground">{hints.get(s.key)}</span>
                    </button>
                ))}
                {shown.map((f) => (
                    <button key={f.id} type="button" className={row} onClick={() => choose(f)}>
                        <FileIcon type={f.type} />
                        <span className="min-w-0 flex-1 truncate">{fileName(f)}</span>
                        <span className="text-xs text-muted-foreground">{f.type === 'folder' ? '' : fileType(f.type).label}</span>
                    </button>
                ))}
                {list && !shown.length && !drives.length && <p className="px-2 py-1.5 text-sm text-muted-foreground">{searching ? 'nothing by that name.' : 'no files here yet.'}</p>}
            </div>
        </div>
    );
}
