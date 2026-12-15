import { fileName, MAX_FILE_NAME } from '@shared/files';
import { type AutoRecords, type AutoRecordsView, gigRecord, type GigRecordsView, gigReport, listed, MAX_RECORDS, RECORD_KEYS, RECORDS, recordsFolder, recordsPath, type SavedRecords } from '@shared/gig-records';
import type { GigView, RunnerView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Loading } from '@/components/common';
import { FileIcon } from '@/components/files/file-body';
import { type FileDraft, FileForm } from '@/components/files/file-form';
import { saveToOf, usePlace } from '@/components/files/place-fields';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useUser } from '@/lib/api';
import { useFileOwners } from '@/lib/files';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

// Records of a finished gig (shared/gig-records.ts): saved from its page, or by themselves for
// runners who have that on.

/** Under 'files', so a folder that's deleted can be saved again straight away */
const useGigRecords = (gigId: string) => useQuery({ queryKey: ['files', 'gig', gigId], queryFn: () => api<GigRecordsView[]>(`/api/gig-records/gigs/${gigId}`) });
export const useAutoRecords = (runnerId: string) => useQuery({ queryKey: ['runners', runnerId, 'auto-records'], queryFn: () => api<AutoRecordsView>(`/api/gig-records/runners/${runnerId}`), retry: false });

/** On a finished gig: saves records of it for the runners you had on it (admins: anyone's), or opens the ones there are. `?records=<runner>` opens the window, from the payout DM. */
export function RecordsButtons({ gig }: { gig: GigView }) {
    const me = useUser();
    const { data: entries } = useGigRecords(gig.id);
    const [params, setParams] = useSearchParams();
    const [opened, setOpened] = useState(false);
    const asked = params.get('records');
    if (!entries?.length) return null;
    const open = opened || entries.some((e) => e.runner.id === asked);
    const close = () => {
        setOpened(false);
        if (asked) setParams((p) => (p.delete('records'), p), { replace: true, preventScrollReset: true });
    };
    // Their own runner's, when they had one on it (admins see everyone's). With more than one, whose they are is picked in the window
    const mine = entries.filter((e) => e.runner.ownerId === me.id);
    const main = mine.length === 1 ? mine[0] : entries.length === 1 ? entries[0] : null;
    const saved = main?.saved ?? null;
    return (
        <>
            <Button size="sm" variant={saved ? 'outline' : 'default'} onClick={() => setOpened(true)}>
                {saved ? 'Add records' : 'Save records'}
            </Button>
            {saved && <OpenRecords saved={saved} />}
            <Dialog open={open} onOpenChange={(o) => !o && close()}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    {open && <RecordsWindow gig={gig} entries={entries} start={(entries.find((e) => e.runner.id === asked) ?? mine[0] ?? entries[0]).runner.id} onDone={close} />}
                </DialogContent>
            </Dialog>
        </>
    );
}

function OpenRecords({ saved }: { saved: SavedRecords }) {
    return (
        <Button asChild size="sm">
            <Link to={recordsPath(saved)}>Open records</Link>
        </Button>
    );
}

/** `start`: whose they are to begin with: the one the payout DM was for, or the one saving's own runner */
function RecordsWindow({ gig, entries, start, onDone }: { gig: GigView; entries: GigRecordsView[]; start: string; onDone: () => void }) {
    const [runnerId, setRunnerId] = useState(start);
    const entry = entries.find((e) => e.runner.id === runnerId) ?? entries[0];
    return (
        <SaveForm
            // Each runner's start from their own: what they always record, and where
            key={`${entry.runner.id} ${entry.saved?.folderId ?? ''}`}
            gig={gig}
            entry={entry}
            onDone={onDone}
            whose={
                entries.length > 1 && (
                    <div>
                        <Label htmlFor="records-runner">Runner</Label>
                        <Select id="records-runner" value={entry.runner.id} onChange={setRunnerId} options={entries.map((e) => ({ value: e.runner.id, label: e.runner.handle, hint: e.saved ? 'saved' : undefined }))} />
                    </div>
                )
            }
        />
    );
}

interface Row {
    key: string;
    file: FileDraft;
    on: boolean;
    hint?: string;
    /** One they added themselves */
    own?: boolean;
}

function SaveForm({ gig, entry: { runner, auto, saved }, whose, onDone }: { gig: GigView; entry: GigRecordsView; whose: ReactNode; onDone: () => void }) {
    const where = usePlace('records', useFileOwners([runner.id]), auto.to);
    const [folder, setFolder] = useState(() => recordsFolder(gig));
    const [rows, setRows] = useState<Row[]>(() => [
        { key: 'report', file: gigReport(gig), on: !saved, hint: 'the crew, the job, how it went and what it paid' },
        ...RECORD_KEYS.map((key) => {
            const always = auto.kinds.find((k) => k.key === key);
            return { key, file: gigRecord(key, gig, runner, always?.how), on: !saved && !!always, hint: RECORDS[key].hint };
        }),
    ]);
    /** The row being changed, or 'new' */
    const [editing, setEditing] = useState<string | null>(null);
    /** The one that was being changed last: the keyboard goes back to it, and the list is there at once */
    const [last, setLast] = useState<string | null>(null);
    const stopEditing = (key: string) => {
        setEditing(null);
        setLast(key);
    };
    const [touched, setTouched] = useState(false);
    useUnsavedChanges(touched);
    const change = (next: (rows: Row[]) => Row[]) => {
        setRows(next);
        setTouched(true);
    };
    const patch = (key: string, p: Partial<Row>) => change((now) => now.map((r) => (r.key === key ? { ...r, ...p } : r)));
    const ticked = rows.filter((r) => r.on);
    const save = useAction(
        () => api<SavedRecords>(`/api/gig-records/gigs/${gig.id}`, 'POST', { runnerId: runner.id, to: saved ? null : { ...saveToOf(where.to)!, folder: folder.trim() }, files: ticked.map((r) => r.file) }),
        (at) => `records saved in ${at.name}'s files.`,
        onDone,
    );
    const row = rows.find((r) => r.key === editing);

    if (editing)
        return (
            <>
                <DialogTitle>{row ? `Edit ${row.file.name}` : 'Add a file'}</DialogTitle>
                <FileForm
                    file={row?.file}
                    action={row ? 'Keep changes' : 'Add'}
                    busy={false}
                    onCancel={() => stopEditing(editing)}
                    onSave={(file) => {
                        // Changing one means it's wanted
                        const key = row?.key ?? crypto.randomUUID();
                        if (row) patch(key, { file, on: true });
                        else change((now) => [...now, { key, file, on: true, own: true }]);
                        stopEditing(key);
                    }}
                />
            </>
        );

    return (
        <>
            <DialogTitle className={last ? 'animate-none!' : undefined} help="tick what they have of the gig: they're saved as files in a folder of their own. each comes with a text to start from. edit it to say what it shows, or add files of your own.">{saved ? 'Add records' : 'Save records'}</DialogTitle>
            <div className={cn('mt-4 space-y-4', last && 'animate-none! **:animate-none!')}>
                {whose}
                <ul className="space-y-2">
                    {rows.map((r) => (
                        <li key={r.key} className={cn('cut-frame flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 [--cut:6px]', r.on ? '[--frame:var(--color-primary)]' : '[--frame:var(--color-border)]')}>
                            <label className="flex min-w-0 flex-1 basis-40 cursor-pointer items-center gap-3">
                                <input type="checkbox" checked={r.on} onChange={(e) => patch(r.key, { on: e.target.checked })} />
                                <FileIcon type={r.file.type} />
                                <span className="min-w-0">
                                    <span className="block text-sm wrap-anywhere">{fileName(r.file)}</span>
                                    {r.hint && <span className="block text-xs text-muted-foreground">{r.hint}</span>}
                                </span>
                            </label>
                            <div className="ml-auto flex gap-2">
                                <Button type="button" variant="outline" size="sm" autoFocus={last === r.key} aria-label={`Edit ${fileName(r.file)}`} onClick={() => setEditing(r.key)}>
                                    Edit
                                </Button>
                                {r.own && (
                                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Take ${fileName(r.file)} off`} title="Take it off" onClick={() => change((now) => now.filter((x) => x.key !== r.key))}>
                                        <X />
                                    </Button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
                {saved ? (
                    <p className="text-sm text-muted-foreground">
                        into <span className="text-foreground">{saved.folder}</span>, in {saved.name}&apos;s files.
                    </p>
                ) : (
                    <>
                        {where.fields}
                        <div>
                            <Label htmlFor="records-folder">Folder</Label>
                            <Input
                                id="records-folder"
                                value={folder}
                                onChange={(e) => {
                                    setFolder(e.target.value);
                                    setTouched(true);
                                }}
                                maxLength={MAX_FILE_NAME}
                                autoComplete="off"
                            />
                        </div>
                    </>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                    {saved && (
                        <Button asChild variant="outline">
                            <Link to={recordsPath(saved)}>Open records</Link>
                        </Button>
                    )}
                    <Button type="button" variant="outline" autoFocus={last === 'new'} disabled={ticked.length >= MAX_RECORDS} onClick={() => setEditing('new')}>
                        <Plus /> Add a file
                    </Button>
                    <Button disabled={!ticked.length || save.isPending || (!saved && (!where.to || !folder.trim()))} onClick={() => save.mutate()}>
                        {ticked.length > 1 ? `Save ${ticked.length} files` : 'Save'}
                    </Button>
                </div>
            </div>
        </>
    );
}

/** What a runner has saved by itself after each gig, in a line */
export const autoText = (auto: AutoRecordsView) =>
    auto.on ? `${listed(['the report', ...RECORD_KEYS.filter((k) => auto.kinds.some((x) => x.key === k)).map((k) => RECORDS[k].label.toLowerCase().replace('cctv', 'CCTV'))])}, to ${auto.where ?? 'their primary storage: where you picked is gone'}` : "saved from the gig's page, if you want any";

/** Whether a runner's records are saved by themselves, what they always record, and where it goes. */
export function AutoRecordsButton({ runner }: { runner: RunnerView }) {
    const { data } = useAutoRecords(runner.id);
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
                Gig records
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-xl" aria-describedby={undefined}>
                    <DialogTitle help={`files about a gig, saved in a folder named after it as it finishes. off, you can still save them from the gig's page.`}>Gig records</DialogTitle>
                    {open && (data ? <AutoForm runner={runner} start={data} onDone={() => setOpen(false)} /> : <Loading>pulling records...</Loading>)}
                </DialogContent>
            </Dialog>
        </>
    );
}

function AutoForm({ runner, start, onDone }: { runner: RunnerView; start: AutoRecordsView; onDone: () => void }) {
    const where = usePlace('auto-records', useFileOwners([runner.id]), start.to);
    const [on, setOn] = useState(start.on);
    /** What each is recorded with. One that isn't ticked isn't there. */
    const [kinds, setKinds] = useState(() => new Map(start.kinds.map((k) => [k.key, k.how])));
    const [touched, setTouched] = useState(false);
    useUnsavedChanges(touched);
    const set = (change: (now: typeof kinds) => void) => {
        const next = new Map(kinds);
        change(next);
        setKinds(next);
        setTouched(true);
    };
    const save = useAction(
        () => api(`/api/gig-records/runners/${runner.id}`, 'PUT', { on, kinds: [...kinds].map(([key, how]) => ({ key, how })), to: saveToOf(where.to) } satisfies AutoRecords),
        on ? `${runner.handle}'s records save themselves from now on.` : 'gig records are saved by hand.',
        onDone,
    );
    return (
        <div className="mt-4 space-y-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) => {
                        setOn(e.target.checked);
                        setTouched(true);
                    }}
                />
                Save them when a gig finishes
            </label>
            {on && (
                <>
                    {where.fields}
                    <section className="space-y-2">
                        <Label id="always" help="the gig report is always saved. tick what this runner always records too, and with what: video on their cybereyes, say. it's a text to start from: edit it after to say what it shows.">
                            Always records
                        </Label>
                        <ul aria-labelledby="always" className="space-y-2">
                            {RECORD_KEYS.map((key) => (
                                <li key={key} className="grid min-h-9 grid-cols-[8.5rem_minmax(0,1fr)] items-center gap-x-2 sm:grid-cols-2 sm:gap-x-4">
                                    <label className="flex min-w-0 cursor-pointer items-center gap-2 text-sm">
                                        <input type="checkbox" checked={kinds.has(key)} onChange={(e) => set((k) => void (e.target.checked ? k.set(key, '') : k.delete(key)))} />
                                        <FileIcon type={RECORDS[key].type} />
                                        <span className="truncate">{RECORDS[key].label}</span>
                                    </label>
                                    {kinds.has(key) && <Input aria-label={`${RECORDS[key].label}: recorded with`} value={kinds.get(key)} onChange={(e) => set((k) => void k.set(key, e.target.value))} placeholder={`e.g. ${RECORDS[key].how}`} maxLength={60} />}
                                </li>
                            ))}
                        </ul>
                    </section>
                </>
            )}
            <div className="flex justify-end">
                <Button disabled={save.isPending || (on && !where.to)} onClick={() => save.mutate()}>
                    Save
                </Button>
            </div>
        </div>
    );
}
