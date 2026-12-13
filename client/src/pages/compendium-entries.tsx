import { type ReactNode, useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Plus } from 'lucide-react';
import { compendiumUrl, costOf, type Entry, KIND_BY_ID, sourceText } from '@shared/compendium';
import { type EntryData, type EntryField, entryFields, type EntryValue, HOMEBREW_KINDS, type HomebrewKind, type HomebrewMade, type HomebrewVersion, isHomebrewKind, MAX_REASON, readEntry } from '@shared/compendium/homebrew';
import { AdminTabs } from '@/components/admin-tabs';
import { Alert, ConfirmButton, FieldError, Help, Loading, Say } from '@/components/common';
import { EntryView, useKinds } from '@/components/compendium-entry';
import { PageFrame } from '@/components/page-nav';
import { PictureField } from '@/components/picture-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, headingClass } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useUser } from '@/lib/api';
import { asEntry, homebrewOf, useHomebrew } from '@/lib/homebrew';
import { itemKey } from '@/lib/items';
import { formatDay, useTimeZone } from '@/lib/time';
import { useDraft, useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';
import { KindNav } from '@/pages/compendium';

// Players' own compendium entries: what they've made, the form for one, and the admins' list of
// what's waiting for them.

type Values = Record<string, string | boolean>;

/** What an entry says, as the form has it: everything as text, but for tick boxes. */
const toForm = (kind: HomebrewKind, data: Record<string, unknown>): Values =>
    Object.fromEntries(
        entryFields(kind).map((f) => {
            const v = data[f.key];
            return [f.key, f.type === 'yes' ? v === true : Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v)];
        }),
    );

/** What a book's entry says, to start a new one from. A price given only as its category becomes that many eddies. */
function startFrom(e: Entry): EntryData {
    const cost = costOf(e);
    return { ...(e as unknown as EntryData), ...(Number.isFinite(cost) && { cost }) };
}

const says = (v: EntryValue | undefined) => (v === undefined ? 'nothing' : v === true ? 'yes' : v === false ? 'no' : Array.isArray(v) ? v.join(', ') : typeof v === 'number' ? v.toLocaleString('en-GB') : v);

/** /compendium/entries: what they've made, and how each is getting on */
export function YourEntriesPage() {
    const { data } = useHomebrew();
    return (
        <PageFrame nav={<KindNav />}>
            <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl text-primary">Your entries</h1>
                <div className="ml-auto flex items-center gap-2">
                    <Button asChild size="sm">
                        <Link to="/compendium/entries/new">
                            <Plus aria-hidden /> Add an entry
                        </Link>
                    </Button>
                    <Help end>things you've made for the compendium. an admin approves each one, and each change, before everyone sees it. while a change waits, the entry stays as it was.</Help>
                </div>
            </div>
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : data.mine.length ? (
                <ul className="space-y-3">
                    {data.mine.map((e) => (
                        <MineRow key={e.id} made={e} />
                    ))}
                </ul>
            ) : (
                <Say>none yet. add one of your own, or open any entry and make one like it.</Say>
            )}
        </PageFrame>
    );
}

function MineRow({ made: e }: { made: HomebrewMade }) {
    const now = (e.live ?? e.sent)!;
    const refused = e.state === 'refused';
    const withdraw = useAction(() => api(`/api/compendium/${e.id}/sent`, 'DELETE'), refused ? (e.live ? 'change dropped.' : 'deleted.') : 'taken back.');
    return (
        <li className="cut-frame flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 [--cut:6px]">
            <div className="min-w-0 flex-1 basis-60 wrap-anywhere">
                <p className="font-display text-foreground">{e.live ? <Link to={compendiumUrl(e.kind, e.slug)} className="hover:text-primary">{String(now.data.name)}</Link> : String(now.data.name)}</p>
                <p className="text-xs text-muted-foreground">
                    {KIND_BY_ID[e.kind].title} · {String(now.data.category)}
                </p>
                {/* Under the name, so every row's buttons line up */}
                <div className="mt-1.5 flex flex-wrap gap-2">
                    {e.live && <Badge variant="success">In the compendium</Badge>}
                    {e.state === 'waiting' && <Badge variant="accent">{e.live ? 'Change waiting' : 'Waiting'}</Badge>}
                    {refused && <Badge variant="destructive">{e.live ? 'Change turned down' : 'Turned down'}</Badge>}
                </div>
                {refused && <p className="mt-1.5 border-l-3 border-destructive pl-2 text-sm whitespace-pre-line">{e.reason}</p>}
            </div>
            <div className="ml-auto flex gap-2">
                {e.sent && (
                    <ConfirmButton
                        size="sm"
                        label={!refused ? 'Take it back' : e.live ? 'Drop the change' : 'Delete'}
                        title={e.live ? `${refused ? 'Drop' : 'Take back'} the change to ${now.data.name}?` : `${refused ? 'Delete' : 'Take back'} ${now.data.name}?`}
                        description={e.live ? 'The entry stays in the compendium as it is now. What you changed is lost.' : refused ? 'What you wrote is lost.' : "It's deleted, and no admin will look at it."}
                        onConfirm={() => withdraw.mutate()}
                        disabled={withdraw.isPending}
                    />
                )}
                <Button asChild variant="outline" size="sm">
                    <Link to={`/compendium/entries/${e.id}`}>Change it</Link>
                </Button>
            </div>
        </li>
    );
}

/** /compendium/entries/new (?kind= its table, ?from=kind/id an entry to start from) and /compendium/entries/:id */
export function EntryFormPage() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const { data } = useHomebrew();
    const kinds = useKinds();
    if (!data) return <Loading>pulling records...</Loading>;

    if (id === 'new') {
        const [fromKind, fromId] = (params.get('from') ?? '').split('/');
        const from = isHomebrewKind(fromKind) ? kinds.find((k) => k.kind === fromKind)?.entries.find((e) => e.id === fromId) : undefined;
        const wanted = params.get('kind');
        const kind = from ? (from.kind as HomebrewKind) : isHomebrewKind(wanted) ? wanted : 'weapons';
        return <EntryForm key={`${params}`} kind={kind} start={{ data: from ? startFrom(from) : {}, imageId: null }} />;
    }
    // Their own, one waiting for an admin, or (for an admin) anyone's that's in the compendium
    const made = [...data.mine, ...data.waiting].find((e) => e.id === id);
    const live = data.live.find((e) => e.id === id);
    const start = made?.sent ?? made?.live ?? live;
    if (!start) return <Say>that entry is gone, or isn't yours to change.</Say>;
    const of = (made ?? live)!;
    return <EntryForm key={id} kind={of.kind} start={start} of={{ id: of.id, slug: of.slug, by: of.by, byId: of.byId, version: of.version }} refused={made?.state === 'refused' ? made.reason : null} waiting={made?.state === 'waiting'} />;
}

interface Draft {
    kind: HomebrewKind;
    values: Values;
    imageId: string | null;
    /** The version it was made from */
    version?: number;
}

function EntryForm({ kind: startKind, start, of, refused, waiting }: { kind: HomebrewKind; start: HomebrewVersion; of?: { id: string; slug: string; by: string; byId: string; version: number }; refused?: string | null; waiting?: boolean }) {
    const me = useUser();
    const navigate = useNavigate();
    const [initial] = useState<Draft>(() => ({ kind: startKind, values: toForm(startKind, start.data), imageId: start.imageId, version: of?.version }));
    const [draft, setDraft] = useDraft('entry', initial);
    const [tried, setTried] = useState(false);
    const { kind, values, imageId } = draft;
    const fields = entryFields(kind);
    const { errors } = readEntry(kind, values);
    const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
    useUnsavedChanges(dirty);
    const set = (key: string, value: string | boolean) => setDraft((d) => ({ ...d, values: { ...d.values, [key]: value } }));
    // What the new table asks for as well stays: its name, its price, what it does
    const setKind = (next: HomebrewKind) => setDraft((d) => ({ ...d, kind: next, values: { ...toForm(next, {}), ...d.values } }));

    const save = useAction(
        () => api<HomebrewMade>(of ? `/api/compendium/${of.id}` : '/api/compendium', of ? 'PUT' : 'POST', { kind, data: values, imageId, version: draft.version }),
        (made) => (made.state === 'live' ? `${made.live!.data.name} is in the compendium.` : `sent to the admins. it's in the compendium once one approves it.`),
        (made) => navigate(made.state === 'live' ? compendiumUrl(made.kind, made.slug) : '/compendium/entries'),
        { invalidate: [['compendium']] },
    );
    const action = me.isAdmin ? (waiting ? 'Save and approve' : of ? 'Save changes' : 'Add to the compendium') : 'Send for approval';

    return (
        // Always from the top: centred, what's being typed in would move as the form grows
        <div className="space-y-5 xl:flex-1">
            <KindNav />
            <h1 className="text-2xl text-primary">{of ? `Change ${start.data.name}` : `New ${KIND_BY_ID[kind].one}`}</h1>
            {refused && (
                <Alert>
                    <p className="whitespace-pre-line">Turned down: {refused}</p>
                </Alert>
            )}
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <Card>
                    <form
                        noValidate
                        className="grid gap-4 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            setTried(true);
                            const [first] = Object.keys(errors);
                            if (first) document.getElementById(`entry-${first}`)?.focus();
                            else if (!save.isPending) save.mutate();
                        }}
                    >
                        {!of && (
                            <div className="sm:col-span-2">
                                <Label htmlFor="entry-kind">Table</Label>
                                <Select id="entry-kind" value={kind} onChange={(v) => setKind(v as HomebrewKind)} options={HOMEBREW_KINDS.map((k) => ({ value: k, label: KIND_BY_ID[k].title }))} />
                            </div>
                        )}
                        {fields.map((f) => (
                            <Field key={`${kind}-${f.key}`} kind={kind} field={f} value={values[f.key] ?? ''} onChange={(v) => set(f.key, v)} error={tried ? errors[f.key] : undefined}>
                                {f.key === 'name' && <Twins kind={kind} name={String(values.name ?? '')} id={of?.slug} />}
                            </Field>
                        ))}
                        <div className="sm:col-span-2">
                            <PictureField imageId={imageId} onChange={(next) => setDraft((d) => ({ ...d, imageId: next }))} />
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-2 sm:col-span-2">
                            {tried && Object.keys(errors).length > 0 && <FieldError className="w-full text-right">Fix what's marked above first.</FieldError>}
                            <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
                                Cancel
                            </Button>
                            <Button disabled={save.isPending || (!!of && !dirty && !waiting && !refused)}>{action}</Button>
                        </div>
                    </form>
                </Card>
                <Preview draft={draft} by={of?.by ?? me.name} byId={of?.byId ?? me.id} />
            </div>
        </div>
    );
}

/** As it'll look in the compendium, as it's typed */
function Preview({ draft, by, byId }: { draft: Draft; by: string; byId: string }) {
    const { kind, values, imageId } = useDeferredValue(draft);
    const entry = useMemo(() => {
        const { data } = readEntry(kind, values);
        // Not filled in yet: a list can't be missing
        const empty = Object.fromEntries(entryFields(kind).filter((f) => f.type === 'list').map((f) => [f.key, []]));
        return asEntry({ kind, slug: 'preview', by, byId }, { data: { ...empty, name: 'No name yet', category: 'No category yet', text: '', ...data }, imageId });
    }, [kind, values, imageId, by, byId]);
    return (
        <section aria-label="Preview" className="cut-frame space-y-3 p-4 text-sm lg:sticky lg:top-4">
            <EntryView entry={entry} />
        </section>
    );
}

/** One of an entry's fields, by its type. The long ones have the form's whole width. */
function Field({ kind, field: f, value, onChange, error, children }: { kind: HomebrewKind; field: EntryField; value: string | boolean; onChange: (value: string | boolean) => void; error?: string; children?: ReactNode }) {
    const id = `entry-${f.key}`;
    const text = String(value);
    const kinds = useKinds();
    // What the table's other entries say there, the commonest first
    const suggestions = useMemo(() => {
        if (!f.suggest) return [];
        const counts = new Map<string, number>();
        for (const e of kinds.find((k) => k.kind === kind)!.entries) {
            const v = (e as unknown as Record<string, unknown>)[f.key];
            if (typeof v === 'string' && v.length <= f.max!) counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        return [...counts].sort((a, b) => b[1] - a[1]).map(([v]) => ({ value: v }));
    }, [kinds, kind, f]);
    if (f.type === 'yes')
        return (
            <label className="flex cursor-pointer items-center gap-2 text-sm sm:self-center">
                <input id={id} type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} /> {f.label}
            </label>
        );
    const wide = f.type === 'text' || f.type === 'list' || f.max === 200;
    const shared = { id, value: text, placeholder: f.placeholder, 'aria-invalid': !!error, 'aria-required': f.required };
    return (
        <div className={cn('min-w-0', wide && 'sm:col-span-2')}>
            <Label htmlFor={id} help={f.help}>
                {f.label}
            </Label>
            {f.type === 'choice' ? (
                <Select id={id} value={text} onChange={onChange} options={[...(text ? [] : [{ value: '', label: 'Pick one' }]), ...f.options!.map((o) => ({ value: o, label: o }))]} />
            ) : f.type === 'number' ? (
                <Input {...shared} type="number" min={0} max={f.max} onChange={(e) => onChange(e.target.value)} />
            ) : f.type === 'text' ? (
                <Textarea {...shared} maxLength={f.max} className={f.key === 'text' ? 'min-h-40' : undefined} onChange={(e) => onChange(e.target.value)} />
            ) : f.suggest ? (
                <Combobox id={id} value={text} maxLength={f.max} placeholder={f.placeholder} onChange={onChange} suggestions={suggestions} aria-invalid={!!error} />
            ) : (
                <Input {...shared} maxLength={f.type === 'list' ? undefined : f.max} autoComplete="off" onChange={(e) => onChange(e.target.value)} />
            )}
            <FieldError className="mt-1">{error}</FieldError>
            {children}
        </div>
    );
}

/** Others in its table by the same name: it may be in there already */
function Twins({ kind, name, id }: { kind: HomebrewKind; name: string; id?: string }) {
    const kinds = useKinds();
    const key = itemKey(name);
    const twins = useMemo(() => (key ? kinds.find((k) => k.kind === kind)!.entries.filter((e) => e.id !== id && itemKey(e.name) === key) : []), [kinds, kind, key, id]);
    if (!twins.length) return null;
    return (
        <p className="mt-1 text-xs text-muted-foreground">
            Already in the table by that name:{' '}
            {twins.slice(0, 3).map((e, i) => (
                <span key={e.id}>
                    {i > 0 && ', '}
                    <Link to={compendiumUrl(e.kind, e.id)} target="_blank" className="text-accent hover:underline">
                        {e.name}
                    </Link>{' '}
                    ({homebrewOf(e) ? `by ${homebrewOf(e)!.by}` : sourceText(e.sources[0])})
                </span>
            ))}
        </p>
    );
}

/** /admin/compendium: what's waiting for an admin, the longest first */
export function WaitingEntriesPage() {
    const me = useUser();
    const { data } = useHomebrew();
    if (!me.isAdmin) return <Say>admins only.</Say>;
    return (
        <PageFrame nav={<AdminTabs />}>
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : data.waiting.length ? (
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                    {data.waiting.map((e) => (
                        <WaitingCard key={e.id} made={e} />
                    ))}
                </div>
            ) : (
                <Say>no compendium entries waiting.</Say>
            )}
        </PageFrame>
    );
}

function WaitingCard({ made }: { made: HomebrewMade }) {
    const tz = useTimeZone();
    const [refusing, setRefusing] = useState(false);
    const sent = made.sent!;
    const entry = useMemo(() => asEntry(made, sent), [made, sent]);
    const approve = useAction(() => api<HomebrewMade>(`/api/compendium/${made.id}/approve`, 'POST', { version: made.version }), `${sent.data.name} is in the compendium.`, undefined, { invalidate: [['compendium']] });
    return (
        <Card className="space-y-3 text-sm">
            <p className="text-xs text-muted-foreground">
                {made.live ? 'Change' : 'New'} by {made.by}, {formatDay(made.at, tz)}
            </p>
            <EntryView entry={entry} />
            <Twins kind={made.kind} name={String(sent.data.name)} id={made.slug} />
            {made.live && <Before kind={made.kind} live={made.live} sent={sent} />}
            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                <Button variant="danger" size="sm" onClick={() => setRefusing(true)}>
                    Turn down
                </Button>
                <Button asChild variant="outline" size="sm">
                    <Link to={`/compendium/entries/${made.id}`}>Change it</Link>
                </Button>
                <Button size="sm" disabled={approve.isPending} onClick={() => approve.mutate()}>
                    Approve
                </Button>
            </div>
            <Refuse made={made} open={refusing} onOpenChange={setRefusing} />
        </Card>
    );
}

/** What a change takes out of a field: a long text's lines that aren't in the new one, not all of it again. */
function replaced(was: EntryValue | undefined, next: EntryValue | undefined) {
    if (typeof was !== 'string' || typeof next !== 'string' || !was.includes('\n')) return says(was);
    const kept = new Set(next.split('\n'));
    const gone = was.split('\n').filter((line) => line.trim() && !kept.has(line));
    return gone.length ? gone.join('\n') : 'the same lines, with some added or moved';
}

/** What a change would replace: each field that's different, as it is now */
function Before({ kind, live, sent }: { kind: HomebrewKind; live: HomebrewVersion; sent: HomebrewVersion }) {
    const changed = entryFields(kind).filter((f) => JSON.stringify(live.data[f.key]) !== JSON.stringify(sent.data[f.key]));
    return (
        <section className="space-y-2 border-t border-border pt-3">
            <h3 className={headingClass}>What it says now</h3>
            {changed.length || live.imageId !== sent.imageId ? (
                <dl className="space-y-1">
                    {changed.map((f) => (
                        <div key={f.key} className="wrap-anywhere whitespace-pre-line">
                            <dt className="inline text-muted-foreground">{f.label}: </dt>
                            <dd className="inline">{replaced(live.data[f.key], sent.data[f.key])}</dd>
                        </div>
                    ))}
                    {live.imageId !== sent.imageId && (
                        <div>
                            <dt className="inline text-muted-foreground">Picture: </dt>
                            <dd className="inline">{live.imageId ? 'another one' : 'none'}</dd>
                        </div>
                    )}
                </dl>
            ) : (
                <Say>the same. nothing's different.</Say>
            )}
        </section>
    );
}

function Refuse({ made, open, onOpenChange }: { made: HomebrewMade; open: boolean; onOpenChange: (open: boolean) => void }) {
    const [reason, setReason] = useState('');
    const refuse = useAction(
        () => api<HomebrewMade>(`/api/compendium/${made.id}/refuse`, 'POST', { version: made.version, reason }),
        `turned down. ${made.by} has been told why.`,
        () => onOpenChange(false),
        { invalidate: [['compendium']] },
    );
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>Turn down {String(made.sent!.data.name)}?</DialogTitle>
                <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (reason.trim() && !refuse.isPending) refuse.mutate();
                    }}
                >
                    <div>
                        <Label htmlFor="refuse-reason" help="they see this with the entry, and can fix it and send it again.">
                            Why
                        </Label>
                        <Textarea id="refuse-reason" value={reason} maxLength={MAX_REASON} onChange={(e) => setReason(e.target.value)} placeholder="e.g. 5d6 is too much for a one-handed gun" />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" disabled={!reason.trim() || refuse.isPending}>
                            Turn it down
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
