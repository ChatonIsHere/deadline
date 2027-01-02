import type { Danger } from '@shared/gig-danger';
import { gigDraftInput, type GigDraftInput, gigInput, type GigInput, type GigView, type LibraryView, MAX_AMOUNT, MAX_SLOTS } from '@shared/schemas';
import { Eye, EyeOff, Plus, Shuffle, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { EbMark, FieldError, Loading, Pay, Say } from '@/components/common';
import { DANGER_HELP, DANGER_OPTIONS } from '@/components/gig-danger';
import { MarkdownEditor } from '@/components/markdown';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { RunnerAvatar } from '@/components/runner';
import { Combobox } from '@/components/ui/combobox';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { UploadButton } from '@/components/upload-button';
import { cn, firstIssue } from '@/lib/utils';
import { imageUrl, useCrews, useFixers, useGigTypes, useLibrary, useUser } from '@/lib/api';
import { useDraft, useUnsavedForm } from '@/lib/unsaved';

// Numbers are kept as strings while typing so fields can be empty.
interface FormState {
    name: string;
    fixerName: string;
    /** A fixer character's ID, or '' for a typed name (admins only). */
    fixerRunnerId: string;
    location: string;
    type: string;
    brief: string;
    /** One row per part. */
    primaryObjective: string[];
    /** What the primary objective pays. */
    pay: string;
    /** The pay is one pot divided between the runners. */
    splitPay: boolean;
    /** '' for not saying */
    danger: Danger | '';
    imageId: string | null;
    /** The picture came from the library, so it follows the location. */
    imageAuto: boolean;
    objectives: ObjectiveRow[];
    slots: SlotRow[];
}

export type ObjectiveRow = { text: string; bonus: string; each: boolean; hidden: boolean };
export type SlotRow = { crewId: string; count: string };

/** How many open slots a gig starts with. */
const DEFAULT_SLOTS = '6';

/** A gig's slots as the form has them: a row for each crew, and one for freelancers. */
export function slotRowsOf(gig?: GigView): SlotRow[] {
    const counts = new Map<string, number>();
    const unlimited = new Set<string>();
    for (const s of gig?.slots ?? []) {
        const crewId = String(s.crew?.id ?? '');
        counts.set(crewId, (counts.get(crewId) ?? 0) + 1);
        if (s.unlimited) unlimited.add(crewId);
    }
    return counts.size ? [...counts].map(([crewId, count]) => ({ crewId, count: unlimited.has(crewId) ? '0' : String(count) })) : [{ crewId: '', count: DEFAULT_SLOTS }];
}

export const toObjectives = (rows: ObjectiveRow[]) => rows.map((o) => ({ text: o.text, bonus: o.bonus ? Number(o.bonus) : null, each: o.each, hidden: o.hidden }));
/** Blank fails validation, rather than reading as 0 (unlimited). */
export const toSlots = (rows: SlotRow[]) => rows.map((s) => ({ crewId: s.crewId || null, count: s.count === '' ? -1 : Number(s.count) }));
/** An Operation's objectives and slots are its teams'. The server leaves these alone. */
const TEAMS_OWN = { objectives: [], slots: [{ crewId: null, count: 1 }] };

function toForm(gig?: GigView): FormState {
    if (!gig) {
        return {
            name: '',
            fixerName: '',
            fixerRunnerId: '',
            location: '',
            type: '',
            brief: '',
            primaryObjective: [''],
            pay: '',
            splitPay: false,
            danger: '',
            imageId: null,
            imageAuto: true,
            objectives: [],
            slots: [{ crewId: '', count: DEFAULT_SLOTS }],
        };
    }
    return {
        name: gig.name,
        fixerName: gig.fixerName,
        fixerRunnerId: gig.fixerRunnerId ? String(gig.fixerRunnerId) : '',
        location: gig.location,
        type: gig.type ?? '',
        brief: gig.brief,
        primaryObjective: gig.primaryObjective.length ? gig.primaryObjective : [''],
        // A draft can be saved with no pay yet
        pay: gig.pay ? String(gig.pay) : '',
        splitPay: gig.splitPay,
        danger: gig.danger ?? '',
        imageId: gig.imageId,
        imageAuto: !gig.imageId,
        objectives: gig.objectives.map((o) => ({ text: o.text, bonus: o.bonus ? String(o.bonus) : '', each: o.each, hidden: o.hidden })),
        slots: slotRowsOf(gig),
    };
}

function fromForm({ imageAuto: _, ...form }: FormState): GigInput {
    return {
        ...form,
        fixerRunnerId: form.fixerRunnerId || null,
        type: form.type.trim() || null,
        danger: form.danger || null,
        pay: form.pay === '' ? NaN : Number(form.pay),
        // Blank extra parts are dropped rather than failing the form
        primaryObjective: form.primaryObjective.filter((p, i) => i === 0 || p.trim()),
        objectives: toObjectives(form.objectives),
        slots: toSlots(form.slots),
    };
}

/** The form as a draft: whatever's filled in so far. Blank rows are left out. */
function toDraft({ imageAuto: _, ...form }: FormState): GigDraftInput {
    return {
        ...form,
        fixerRunnerId: form.fixerRunnerId || null,
        type: form.type.trim() || null,
        danger: form.danger || null,
        pay: Math.max(Math.floor(Number(form.pay)) || 0, 0),
        primaryObjective: form.primaryObjective.filter((p) => p.trim()),
        objectives: form.objectives.map((o) => ({ text: o.text, bonus: Number(o.bonus) > 0 ? Math.floor(Number(o.bonus)) : null, each: o.each, hidden: o.hidden })),
        slots: form.slots.filter((s) => s.count !== '' && Number(s.count) >= 0).map((s) => ({ crewId: s.crewId || null, count: Math.floor(Number(s.count)) })),
    };
}

/** Library pictures for a location: the region's, else its district's, else the pool. Same order as the server. */
function candidates(library: LibraryView, location: string) {
    const find = (name: string) => library.regions.find((r) => r.name.toLowerCase() === name.trim().toLowerCase());
    const region = find(location);
    const district = region?.district ? find(region.district) : undefined;
    for (const r of [region, district]) if (r?.images.length) return { key: `region-${r.id}`, ids: r.images };
    return { key: 'pool', ids: library.pool };
}

function randomFrom(ids: string[], not: string | null): string | null {
    const others = ids.filter((id) => id !== not);
    const list = others.length ? others : ids;
    return list.length ? list[Math.floor(Math.random() * list.length)] : null;
}

export function GigForm({ gig, saving, onSave, onDraft }: { gig?: GigView; saving: boolean; onSave: (input: GigInput) => void; onDraft: (input: GigDraftInput) => void }) {
    const me = useUser();
    // A posted gig just saves. A new one or a draft can be kept as a draft or sent on.
    const unsent = !gig || gig.status === 'draft';
    const [form, setForm, start] = useDraft('gig', () => toForm(gig));
    const [error, setError] = useState('');
    // A picture the library picks by itself isn't a change of theirs
    const picked = (f: FormState) => ({ ...f, imageId: f.imageAuto ? null : f.imageId });
    useUnsavedForm(picked(form), picked(start));

    const types = useGigTypes().data ?? [];
    // Admins can pick any fixer. Fixers pick from their own fixer characters.
    const fixerQuery = useFixers();
    const allFixers = fixerQuery.data ?? [];
    const fixers = me.isAdmin ? allFixers : allFixers.filter((f) => f.ownerId === me.id);
    // A fixer can't post until they have a fixer character
    const noFixer = !me.isAdmin && (fixerQuery.isPending || !fixers.length);
    const library = useLibrary().data;

    const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

    // A library picture follows the location: new region, new picture.
    const pictures = library ? candidates(library, form.location) : null;
    useEffect(() => {
        if (pictures && form.imageAuto) set({ imageId: randomFrom(pictures.ids, null) });
    }, [pictures?.key]);

    const totalSlots = form.slots.reduce((sum, s) => sum + (Number(s.count) || 0), 0);
    const noLimit = form.slots.some((s) => s.count === '0');

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const result = gigInput.safeParse({ ...fromForm(form), ...(gig?.operation && TEAMS_OWN) });
        if (!result.success) {
            setError(firstIssue(result.error));
            return;
        }
        setError('');
        onSave(result.data);
    };

    const saveDraft = () => {
        const result = gigDraftInput.safeParse({ ...toDraft(form), ...(gig?.operation && TEAMS_OWN) });
        if (!result.success) {
            setError(firstIssue(result.error));
            return;
        }
        setError('');
        onDraft(result.data);
    };

    return (
        <form onSubmit={submit} className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="space-y-5">
                <Card className="space-y-4">
                    <CardTitle>The job</CardTitle>
                    <div>
                        <Label htmlFor="name">Gig name</Label>
                        <Input id="name" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={100} />
                    </div>
                    <div>
                        <Label help="the post's description in Discord, up to 4,000 characters. bold, italic, lists, links and quotes carry over.">Brief</Label>
                        <MarkdownEditor label="Brief" value={form.brief} onChange={(brief) => set({ brief })} max={4000} />
                    </div>
                </Card>

                <Card className="space-y-3">
                    <CardTitle help="what the crew has to pull off to get paid. split it into parts if it has several, it still pays once.">Primary objective</CardTitle>
                    {form.primaryObjective.map((part, i) => (
                        <div key={i} className="flex items-center gap-2">
                            <div className="flex-1">
                                <MarkdownEditor
                                    label="Primary objective"
                                    singleLine
                                    max={150}
                                    value={part}
                                    onChange={(text) => set({ primaryObjective: form.primaryObjective.map((p, j) => (j === i ? text : p)) })}
                                />
                            </div>
                            {form.primaryObjective.length > 1 && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Remove part"
                                    onClick={() => set({ primaryObjective: form.primaryObjective.filter((_, j) => j !== i) })}
                                >
                                    <X />
                                </Button>
                            )}
                        </div>
                    ))}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        {form.primaryObjective.length < 8 ? (
                            <Button type="button" variant="outline" size="sm" onClick={() => set({ primaryObjective: [...form.primaryObjective, ''] })}>
                                <Plus /> Add part
                            </Button>
                        ) : (
                            <span />
                        )}
                        <div className="flex items-end gap-2">
                            <Button
                                type="button"
                                variant={form.splitPay ? 'accent' : 'outline'}
                                className="w-24"
                                aria-pressed={form.splitPay}
                                title={form.splitPay ? 'One pot, divided between the runners on the gig' : 'Every runner gets this much'}
                                onClick={() => set({ splitPay: !form.splitPay })}
                            >
                                {form.splitPay ? 'Overall' : 'Per head'}
                            </Button>
                            <div className="w-40 min-w-0">
                                <Input before={<EbMark className="text-primary" />} type="number" min={1} max={MAX_AMOUNT} value={form.pay} onChange={(e) => set({ pay: e.target.value })} placeholder="Pay" aria-label="Pay" />
                            </div>
                        </div>
                    </div>
                </Card>

                {!gig?.operation && <Card className="space-y-3">
                    <CardTitle help="optional extras, one line each. a bonus is paid once when the crew pulls it off, or for each time with Each.">Secondary objectives</CardTitle>
                    <ObjectiveRows rows={form.objectives} onChange={(objectives) => set({ objectives })} />
                </Card>}
            </div>

            <div className="space-y-5">
                <Card className="space-y-3">
                    <CardTitle help="every post gets a picture. one is picked from the library for the location. shuffle for another, or upload your own.">Picture</CardTitle>
                    {form.imageId ? (
                        <img src={imageUrl(form.imageId)} alt="" className="aspect-video w-full object-cover" />
                    ) : (
                        <div className="grid aspect-video place-items-center bg-muted p-4 text-center">
                            {/* Only once the library has loaded, or it says so before it knows */}
                            <Say>{library ? 'no pictures in the library yet. upload one.' : 'loading pictures...'}</Say>
                        </div>
                    )}
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!pictures?.ids.length}
                            onClick={() => pictures && set({ imageId: randomFrom(pictures.ids, form.imageId), imageAuto: true })}
                        >
                            <Shuffle /> Shuffle
                        </Button>
                        <UploadButton onUploaded={([imageId]) => set({ imageId, imageAuto: false })} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {form.imageAuto ? 'Picked for the location. Changes with it.' : 'Your pick. Shuffle to go back to the library.'}
                    </p>
                </Card>

                <Card className="space-y-4">
                    <CardTitle>Details</CardTitle>
                    <div>
                        <Label htmlFor="fixer" help="who's putting the job out. a fixer character links the gig to their profile and ratings.">Fixer</Label>
                        {me.isAdmin ? (
                            // Typing a fixer's handle links the gig to them. Anything else is a one-off NPC.
                            <Combobox
                                id="fixer"
                                value={form.fixerName}
                                onChange={(fixerName) => {
                                    const match = fixers.find((f) => f.fixerName.toLowerCase() === fixerName.trim().toLowerCase());
                                    set({ fixerName, fixerRunnerId: match ? String(match.id) : '' });
                                }}
                                suggestions={fixers.map((f) => ({ value: f.fixerName, hint: f.owner?.name ?? 'NPC' }))}
                                maxLength={60}
                            />
                        ) : fixers.length > 1 ? (
                            <Select
                                id="fixer"
                                value={form.fixerRunnerId}
                                onChange={(fixerRunnerId) => set({ fixerRunnerId })}
                                placeholder="Which of your fixers?"
                                options={fixers.map((f) => ({ value: String(f.id), label: f.fixerName }))}
                            />
                        ) : fixers.length === 1 ? (
                            <p className="flex h-9 items-center gap-2">
                                <RunnerAvatar runner={{ handle: fixers[0].fixerName, imageId: fixers[0].imageId }} /> {fixers[0].fixerName}
                            </p>
                        ) : fixerQuery.isPending ? (
                            <Loading>checking your fixers...</Loading>
                        ) : (
                            <div className="space-y-2">
                                <Say>you need a fixer character first: a runner with the Fixer role.</Say>
                                <Button asChild variant="outline" size="sm">
                                    <Link to="/runners/new">Make one</Link>
                                </Button>
                            </div>
                        )}
                        {me.isAdmin && form.fixerRunnerId && <p className="mt-1 text-xs text-accent">Linked to their fixer profile.</p>}
                    </div>
                    <div>
                        <Label htmlFor="location" help="a Night City district, or anywhere else. districts also pick the post's picture.">Location</Label>
                        <Combobox
                            id="location"
                            value={form.location}
                            onChange={(location) => set({ location })}
                            suggestions={(library?.regions ?? []).map((r) => ({ value: r.name, hint: r.district ?? 'District' }))}
                            maxLength={100}
                        />
                    </div>
                    <div>
                        <Label htmlFor="type" help="if a forum tag has the same name, the post gets that tag.">Type (optional)</Label>
                        <Combobox id="type" value={form.type} onChange={(type) => set({ type })} suggestions={types.map((t) => ({ value: t }))} maxLength={40} />
                    </div>
                    <div>
                        <Label htmlFor="danger" help={DANGER_HELP}>
                            Danger (optional)
                        </Label>
                        <Select id="danger" value={form.danger ?? ''} onChange={(danger) => set({ danger: danger as Danger | '' })} options={DANGER_OPTIONS} />
                    </div>
                    <div>
                        <Label help="the primary objective's pay, up to that plus every secondary bonus. a + means per-each bonuses can add more. overall pay puts all of it in one pot, divided between the runners on the gig.">Pay</Label>
                        <Pay gig={{ pay: Number(form.pay) || 0, splitPay: form.splitPay, operation: gig?.operation, objectives: form.objectives.map((o) => ({ bonus: Number(o.bonus) || null, each: o.each, secret: o.hidden })) }} />
                    </div>
                </Card>

                {!gig?.operation && <Card className="space-y-3">
                    <CardTitle help="one runner per slot. crew slots are kept for that crew's runners until an admin opens them up. full gigs still take sign-ups as reserves. set a row to 0 for unlimited.">
                        {/* The cap only shows once it's reached */}
                        Slots {noLimit ? '∞' : totalSlots}
                        {!noLimit && totalSlots >= MAX_SLOTS && <span className={cn(totalSlots > MAX_SLOTS && 'text-destructive')}> / {MAX_SLOTS} max</span>}
                    </CardTitle>
                    <SlotRows rows={form.slots} onChange={(slots) => set({ slots })} />
                </Card>}

                {error && <FieldError>{error}</FieldError>}
                <Button type="submit" className="w-full" disabled={saving || noFixer}>
                    {!unsent ? 'Save changes' : me.isAdmin ? 'Post the gig' : 'Send for approval'}
                </Button>
                {unsent && (
                    <Button type="button" variant="outline" className="w-full" disabled={saving} onClick={saveDraft}>
                        Save draft
                    </Button>
                )}
            </div>
        </form>
    );
}

/** Extra objectives, a row each: what it is, its bonus, once or each, and whether players can see it. A gig's or a team's. */
export function ObjectiveRows({ rows, onChange }: { rows: ObjectiveRow[]; onChange: (rows: ObjectiveRow[]) => void }) {
    const setRow = (i: number, patch: Partial<ObjectiveRow>) => onChange(rows.map((row, j) => (j === i ? { ...row, ...patch } : row)));
    return (
        <>
            {rows.map((o, i) => (
                // Text on its own line on phones, bonus beside it on wider screens
                <div key={i} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <div className="w-full sm:w-auto sm:flex-1">
                        <MarkdownEditor label={`Secondary objective ${i + 1}`} singleLine max={150} value={o.text} onChange={(text) => setRow(i, { text })} />
                    </div>
                    <div className="flex-1 sm:w-40 sm:flex-none">
                        <Input
                            before={<EbMark className="text-primary" />}
                            type="number"
                            min={1}
                            max={MAX_AMOUNT}
                            value={o.bonus}
                            onChange={(e) => setRow(i, { bonus: e.target.value })}
                            placeholder="Bonus"
                            aria-label={`Bonus for secondary objective ${i + 1}`}
                        />
                    </div>
                    <Button
                        type="button"
                        variant={o.each ? 'accent' : 'outline'}
                        className="w-16"
                        aria-pressed={o.each}
                        title={o.each ? 'Paid for each time it is done' : 'Paid once, on completion'}
                        onClick={() => setRow(i, { each: !o.each })}
                    >
                        {o.each ? 'Each' : 'Once'}
                    </Button>
                    <Button
                        type="button"
                        variant={o.hidden ? 'accent' : 'outline'}
                        size="icon"
                        aria-pressed={o.hidden}
                        title={o.hidden ? 'Not disclosed to players until sign-ups lock' : 'Shown to players'}
                        onClick={() => setRow(i, { hidden: !o.hidden })}
                    >
                        {o.hidden ? <EyeOff /> : <Eye />}
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label="Remove objective" onClick={() => onChange(rows.filter((_, j) => j !== i))}>
                        <X />
                    </Button>
                </div>
            ))}
            {rows.length < 8 && (
                <Button type="button" variant="outline" size="sm" onClick={() => onChange([...rows, { text: '', bonus: '', each: false, hidden: false }])}>
                    <Plus /> Add objective
                </Button>
            )}
        </>
    );
}

/** How many slots, and who each lot is for. A gig's or a team's. */
export function SlotRows({ rows, onChange }: { rows: SlotRow[]; onChange: (rows: SlotRow[]) => void }) {
    const crews = useCrews().data ?? [];
    const setRow = (i: number, patch: Partial<SlotRow>) => onChange(rows.map((row, j) => (j === i ? { ...row, ...patch } : row)));
    return (
        <>
            {rows.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                    <Select
                        aria-label="Who the slots are for"
                        className="min-w-0"
                        value={s.crewId}
                        onChange={(crewId) => setRow(i, { crewId })}
                        options={[{ value: '', label: 'Freelance' }, ...crews.map((c) => ({ value: String(c.id), label: c.name, hint: 'Crew' }))]}
                    />
                    <Input aria-label="How many" className="w-28 shrink-0 sm:w-32" type="number" min={0} max={MAX_SLOTS} value={s.count} onChange={(e) => setRow(i, { count: e.target.value })} />
                    <Button type="button" variant="ghost" size="icon" aria-label="Remove slots" onClick={() => onChange(rows.filter((_, j) => j !== i))}>
                        <X />
                    </Button>
                </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => onChange([...rows, { crewId: '', count: '1' }])}>
                <Plus /> Add slots
            </Button>
        </>
    );
}
