import { MAX_BANK_AMOUNT, type HeirInput, type RunnerBankView, type WillHeir, type WillInput, type WillView } from '@shared/schemas';
import { type Belonging, type GiftKind, isFiles, KIND_NAMES, MAX_BEQUESTS, MAX_GIFTS, MAX_WILL_NOTE, readWill, runnerOnly } from '@shared/will';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Eb, FieldError, Say } from '@/components/common';
import { Markdown, MarkdownEditor } from '@/components/markdown';
import { RunnerChip } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { api, useAction, useCrews, useRunners, useRunnerWill } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { useWills } from '@/lib/wills';
import { cn } from '@/lib/utils';

/** runner:id, crew:id (its primary account) or crew:id:accountId */
export const heirKey = (h: WillHeir | null) => (!h ? '' : h.kind === 'runner' ? `runner:${h.runner.id}` : `crew:${h.crew.id}${h.account ? `:${h.account.id}` : ''}`);
const heirLabel = (h: WillHeir) => (h.kind === 'runner' ? h.runner.handle : h.account ? `${h.crew.name} · ${h.account.name}` : h.crew.name);
export function heirFrom(key: string): HeirInput | null {
    const [kind, id, accountId] = key.split(':') as ['runner' | 'crew', string, string | undefined];
    return key ? { kind, id, accountId: accountId ?? null } : null;
}
/** What a file's heir is set to when nobody gets it */
const ERASE = 'erase';

/** Player runners and crews who could be left something, other than the runner whose will it is */
export function useHeirs(runnerId: string): { runners: SelectOption[]; crews: SelectOption[]; owners: Map<string, string | null> } {
    const runners = useRunners().data ?? [];
    const crews = useCrews().data ?? [];
    return {
        runners: runners.filter((r) => r.ownerId && r.status !== 'dead' && r.id !== runnerId).map((r) => ({ value: `runner:${r.id}`, label: r.handle, handle: r.slug, hint: r.status === 'retired' ? 'retired' : r.owner?.name })),
        crews: crews.map((c) => ({ value: `crew:${c.id}`, label: c.name, hint: 'crew' })),
        /** Whose each runner is */
        owners: new Map(runners.map((r) => [`runner:${r.id}`, r.ownerId])),
    };
}

interface Row {
    heir: string;
    backup: string;
    kind: 'fixed' | 'percent';
    amount: string;
}
interface Gift {
    kind: GiftKind;
    id: string;
    name: string;
    heir: string;
    backup: string;
}
const rowsOf = (w: WillView): Row[] => w.bequests.map((b) => ({ heir: heirKey(b.heir), backup: heirKey(b.backup), kind: b.kind, amount: String(b.amount) }));
const giftsOf = (w: WillView): Gift[] => w.gifts.map((g) => ({ kind: g.kind, id: g.id, name: g.name, heir: g.erase ? ERASE : heirKey(g.heir), backup: heirKey(g.backup) }));

/** The bank page's Will button: who gets what the runner has when they die. */
export function WillButton({ bank, className }: { bank: RunnerBankView; className?: string }) {
    const [open, setOpen] = useState(false);
    const { data: will } = useRunnerWill(bank.runner.id);
    const parts = (will?.bequests.length ?? 0) + (will?.gifts.length ?? 0);
    return (
        <>
            <Button variant="outline" size="sm" className={cn('w-full', className)} onClick={() => setOpen(true)}>
                Will{parts ? ` · ${parts} part${parts === 1 ? '' : 's'}` : will?.note || will?.rest ? '' : ': none'}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-4xl" aria-describedby={undefined}>
                    <DialogTitle
                        help={`for when ${bank.runner.handle} flatlines. an admin goes through it first, since some things may be lost with them, then it's all handed out at once. whoever can't take their part (dead, retired, or no bank account for money) is passed over for the backup, then for whoever gets everything else. once it's read, everyone can see it on their profile, but not what files there were.`}
                    >
                        {bank.runner.handle}'s will
                    </DialogTitle>
                    {open && will && <WillForm key={JSON.stringify(will)} bank={bank} will={will} onSaved={() => setOpen(false)} />}
                </DialogContent>
            </Dialog>
        </>
    );
}

function WillForm({ bank, will, onSaved }: { bank: RunnerBankView; will: WillView; onSaved: () => void }) {
    const id = bank.runner.id;
    const heirs = useHeirs(id);
    const saved = { rows: rowsOf(will), gifts: giftsOf(will), rest: heirKey(will.rest), note: will.note };
    const [rows, setRows] = useState(saved.rows);
    const [gifts, setGifts] = useState(saved.gifts);
    const [rest, setRest] = useState(saved.rest);
    const [note, setNote] = useState(saved.note);
    const [search, setSearch] = useState('');
    const changed = JSON.stringify({ rows, gifts, rest, note }) !== JSON.stringify(saved);
    useUnsavedChanges(changed);
    const readOnly = will.readAt !== null || will.waitingAt !== null || bank.runner.status === 'dead';
    const { data: belongings = [] } = useQuery({ queryKey: ['bank', id, 'will', 'belongings'], queryFn: () => api<Belonging[]>(`/api/bank/runners/${id}/will/belongings`), enabled: !readOnly, staleTime: 0 });

    // For money, each account of the crews they're in, and every other crew; anyone already picked stays on the list
    const theirs = new Set(bank.crews.map((c) => `crew:${c.crewId}`));
    const already = [...will.bequests, ...will.gifts].flatMap((b) => [b.heir, b.backup]).concat(will.rest);
    const withPicked = (options: SelectOption[], runnersOnly = false) => {
        const more = new Map(already.flatMap((h) => (h && (!runnersOnly || h.kind === 'runner') && !options.some((o) => o.value === heirKey(h)) ? [[heirKey(h), h] as const] : [])));
        return [...options, ...[...more].map(([value, h]) => ({ value, label: heirLabel(h), hint: h.kind === 'crew' ? 'crew' : undefined }))];
    };
    const forMoney = withPicked([...heirs.runners, ...bank.crews.flatMap((c) => c.accounts.map((a) => ({ value: `crew:${c.crewId}:${a.id}`, label: `${c.name} · ${a.name}`, hint: a.primary ? 'crew, main account' : 'crew account' }))), ...heirs.crews.filter((c) => !theirs.has(c.value))]);
    const forThings = withPicked([...heirs.runners, ...heirs.crews]);
    const forRunners = withPicked(heirs.runners, true);
    const label = (key: string) => forMoney.find((o) => o.value === key)?.label ?? 'someone';
    /** Says it's the backup in the box itself, as the columns have no headings */
    const backups = (options: SelectOption[], heir: string): SelectOption[] => [{ value: '', label: 'No backup' }, ...options.filter((o) => o.value !== heir).map((o) => ({ ...o, label: `Backup: ${o.label}` }))];

    const whole = (s: string, max: number) => Number.isInteger(Number(s)) && Number(s) >= 1 && Number(s) <= max;
    const shares = rows.filter((r) => r.kind === 'percent').reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const valid = rows.every((r) => r.heir && whole(r.amount, r.kind === 'percent' ? 100 : MAX_BANK_AMOUNT)) && gifts.every((g) => g.heir) && shares <= 100 && note.length <= MAX_WILL_NOTE;
    const save = useAction(
        () =>
            api(`/api/bank/runners/${id}/will`, 'PUT', {
                note,
                bequests: rows.map((r) => ({ kind: r.kind, amount: Number(r.amount), heir: heirFrom(r.heir)!, backup: heirFrom(r.backup) })),
                gifts: gifts.map((g) => (g.heir === ERASE ? { kind: g.kind, id: g.id, erase: true } : { kind: g.kind, id: g.id, erase: false, heir: heirFrom(g.heir), backup: heirFrom(g.backup) })),
                rest: heirFrom(rest),
            } satisfies WillInput),
        'will saved.',
        onSaved,
    );
    const set = (i: number, patch: Partial<Row>) => setRows((now) => now.map((r, n) => (n === i ? { ...r, ...patch } : r)));
    const setGift = (i: number, patch: Partial<Gift>) => setGifts((now) => now.map((g, n) => (n === i ? { ...g, ...patch } : g)));
    const move = (i: number, by: number) =>
        setRows((now) => {
            const next = [...now];
            [next[i], next[i + by]] = [next[i + by], next[i]];
            return next;
        });

    // What it would come to with what's in their accounts now
    const estate = will.estate ?? 0;
    const counted = rows.filter((r) => r.heir && whole(r.amount, r.kind === 'percent' ? 100 : MAX_BANK_AMOUNT));
    const preview = readWill(
        estate,
        counted.map((r) => ({ kind: r.kind, amount: Number(r.amount) })),
    );
    const left = estate - preview.reduce((sum, p) => sum + p, 0);

    if (readOnly) return will.readAt === null ? <Say className="mt-4">the admins are going through what {bank.runner.handle} left.</Say> : <WillRead will={will} className="mt-4" />;

    const choices = belongings.filter((b) => !gifts.some((g) => g.kind === b.kind && g.id === b.id));
    const row = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 max-sm:border-t max-sm:border-border max-sm:pt-2';
    return (
        <form
            className="mt-5 space-y-5"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <section className="space-y-2">
                <Label className={headingClass} help="fixed sums go out first, in this order, as far as the money goes; then the shares take their percent of what's left. it's the money in the accounts they hold alone: shared ones stay with the others. what's over goes with everything else.">
                    Money
                </Label>
                <ol className="space-y-2">
                    {rows.map((r, i) => (
                        <li key={i} className={cn(row, 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]')}>
                            <Select value={r.heir} onChange={(heir) => set(i, { heir })} options={forMoney} placeholder="Who gets it" className="min-w-0 max-sm:col-span-2" aria-label={`Money, part ${i + 1}: who`} />
                            <Select value={r.backup} onChange={(backup) => set(i, { backup })} options={backups(forMoney, r.heir)} className="min-w-0 max-sm:col-span-2" aria-label={`Money, part ${i + 1}: who has it if they can't`} />
                            <span className="flex flex-wrap items-center gap-2 max-sm:col-span-2">
                                <Input className="min-w-36 flex-1 sm:w-40 sm:flex-none" type="number" min={1} max={r.kind === 'percent' ? 100 : MAX_BANK_AMOUNT} value={r.amount} onChange={(e) => set(i, { amount: e.target.value })} aria-label={`Money, part ${i + 1}: how much`} />
                                <Select
                                    value={r.kind}
                                    onChange={(kind) => set(i, { kind: kind as Row['kind'] })}
                                    options={[
                                        { value: 'fixed', label: 'eb' },
                                        { value: 'percent', label: '%' },
                                    ]}
                                    className="w-20 shrink-0"
                                    aria-label={`Money, part ${i + 1}: eb or percent`}
                                />
                                <span className="ml-auto flex gap-2">
                                    <Button type="button" variant="ghost" size="icon" disabled={i === 0} title="Earlier" aria-label={`Move part ${i + 1} up`} onClick={() => move(i, -1)}>
                                        <ArrowUp className="size-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" disabled={i === rows.length - 1} title="Later" aria-label={`Move part ${i + 1} down`} onClick={() => move(i, 1)}>
                                        <ArrowDown className="size-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" title="Remove" aria-label={`Remove part ${i + 1}`} onClick={() => setRows((now) => now.filter((_, n) => n !== i))}>
                                        <X className="size-4" />
                                    </Button>
                                </span>
                            </span>
                        </li>
                    ))}
                </ol>
                {shares > 100 && <FieldError>the shares come to {shares}%: more than all of what's left.</FieldError>}
                {rows.length < MAX_BEQUESTS && (
                    <Button type="button" size="sm" variant="outline" onClick={() => setRows((now) => [...now, { heir: '', backup: '', kind: 'percent', amount: '' }])}>
                        Leave money to someone
                    </Button>
                )}
                {counted.length > 0 && (
                    <div className="space-y-1 pt-1 text-sm">
                        <p className="text-xs text-muted-foreground">with what's in their accounts now (<Eb amount={estate} />):</p>
                        <ul className="space-y-0.5">
                            {counted.map((r, i) => (
                                <li key={i} className="flex justify-between gap-2">
                                    <span className="truncate">{label(r.heir)}</span>
                                    <span className="tabular-nums"><Eb amount={preview[i]} /></span>
                                </li>
                            ))}
                            {left > 0 && (
                                <li className="flex justify-between gap-2 text-muted-foreground">
                                    <span>with everything else</span>
                                    <span className="tabular-nums"><Eb amount={left} /></span>
                                </li>
                            )}
                        </ul>
                    </div>
                )}
            </section>

            <section className="space-y-2 border-t border-border pt-4">
                <Label htmlFor="will-thing" className={headingClass} help="items, containers, vehicles, places they own, furnishings, inventions and files. a vehicle or container goes with what's in it, unless that's left to someone itself. files can be deleted instead. places they rent, chrome, Family Vehicles and an Exec's team can't be left to anyone.">
                    Belongings
                </Label>
                <ul className="space-y-2">
                    {gifts.map((g, i) => {
                        const options = runnerOnly(g.kind) ? forRunners : forThings;
                        const now = belongings.find((b) => b.kind === g.kind && b.id === g.id);
                        return (
                            <li key={`${g.kind}:${g.id}`} className={cn(row, 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]')}>
                                <span className="min-w-0 text-sm">
                                    <span className="block truncate text-primary">{g.name}</span>
                                    <span className="block truncate text-xs text-muted-foreground">{[KIND_NAMES[g.kind], now?.detail].filter(Boolean).join(' · ')}</span>
                                </span>
                                <Select value={g.heir} onChange={(heir) => setGift(i, { heir, ...(heir === ERASE && { backup: '' }) })} options={[...(isFiles(g.kind) ? [{ value: ERASE, label: 'Delete it' }] : []), ...options]} placeholder="Who gets it" className="min-w-0 max-sm:col-span-2" aria-label={`${g.name}: who gets it`} />
                                <Select value={g.backup} disabled={g.heir === ERASE} onChange={(backup) => setGift(i, { backup })} options={backups(options, g.heir)} className="min-w-0 max-sm:col-span-2" aria-label={`${g.name}: who has it if they can't`} />
                                <Button type="button" variant="ghost" size="icon" className="max-sm:col-start-2 max-sm:row-start-1" title="Remove" aria-label={`Take ${g.name} out of the will`} onClick={() => setGifts((all) => all.filter((_, n) => n !== i))}>
                                    <X className="size-4" />
                                </Button>
                            </li>
                        );
                    })}
                </ul>
                {gifts.length < MAX_GIFTS && (
                    <Combobox
                        id="will-thing"
                        value={search}
                        onChange={setSearch}
                        placeholder="Search what they have"
                        suggestions={choices.map((b) => ({ value: b.name, hint: [KIND_NAMES[b.kind], b.detail].filter(Boolean).join(' · '), key: `${b.kind}:${b.id}` }))}
                        onPick={(s) => {
                            const b = choices.find((c) => `${c.kind}:${c.id}` === s.key);
                            if (b) setGifts((all) => [...all, { kind: b.kind, id: b.id, name: b.name, heir: '', backup: '' }]);
                            setSearch('');
                        }}
                    />
                )}
            </section>

            <section className="space-y-4 border-t border-border pt-4">
                <div>
                    <Label help="whatever isn't left to anyone above, money too. with nobody picked it's their crew's: the one that's been around longest, if they're in several. with no crew, it stays with them until an admin moves it.">Everything else goes to</Label>
                    <Select value={rest} onChange={setRest} options={[{ value: '', label: 'Their crew' }, ...forThings]} aria-label="Who gets everything else" />
                </div>
                <div className="space-y-1">
                    <Label help="last words, who gets the cat, what to do with the body. only you and the admins see it until it's read; then it's on their profile for everyone.">Note</Label>
                    <MarkdownEditor label="Note" value={note} onChange={setNote} max={MAX_WILL_NOTE} />
                </div>
            </section>

            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onSaved}>
                    Cancel
                </Button>
                <Button type="submit" disabled={!valid || !changed || save.isPending}>
                    Save
                </Button>
            </div>
        </form>
    );
}

/** A will that's been read (or a dead runner's), as it's shown: who got what, and the notes. */
function WillRead({ will, className }: { will: WillView; className?: string }) {
    return (
        <div className={cn('space-y-4', className)}>
            {will.outcome.length > 0 && (
                <ul className="space-y-1.5">
                    {will.outcome.map((o, i) => (
                        <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                            <span className="min-w-0 break-words">{o.amount !== null ? <Eb amount={o.amount} /> : o.name}</span>
                            <span className={o.to ? 'text-primary' : o.do === 'lost' ? 'text-destructive' : 'text-muted-foreground'}>{o.to ?? (o.do === 'keep' ? 'stays with them' : isFiles(o.kind) ? 'deleted' : 'lost')}</span>
                        </li>
                    ))}
                </ul>
            )}
            {/* Wills read before belongings were in them */}
            {will.outcome.length === 0 && will.bequests.length > 0 && (
                <ul className="space-y-1.5">
                    {will.bequests.map((b, i) => (
                        <li key={i} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            {!b.heir ? (
                                <span className="text-muted-foreground">someone who's gone</span>
                            ) : b.heir.kind === 'runner' ? (
                                <RunnerChip runner={b.heir.runner} />
                            ) : (
                                <span>
                                    <Link to={`/crews/${b.heir.crew.slug}`} className="text-accent hover:underline">
                                        {b.heir.crew.name}
                                    </Link>
                                    {b.heir.account && <span className="text-muted-foreground"> · {b.heir.account.name}</span>}
                                </span>
                            )}
                            <span className="text-muted-foreground tabular-nums">
                                {b.paid !== null ? <span className="text-primary"><Eb amount={b.paid} /></span> : null}
                                {b.paid !== null ? ' · ' : ''}
                                {b.kind === 'fixed' ? <Eb amount={b.amount} /> : `${b.amount}% of the rest`}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            {will.note ? <Markdown text={will.note} /> : !will.bequests.length && !will.outcome.length && <Say>nothing written.</Say>}
        </div>
    );
}

/** A dead runner's will on their profile. */
export function LastWill({ will }: { will: WillView }) {
    return (
        <Card className="[--frame:var(--color-destructive)]">
            <CardTitle>Last will</CardTitle>
            <WillRead will={will} />
        </Card>
    );
}

/** On a dead runner's profile, for admins: to what they left, waiting already or what they still have. */
export function HandOutButton({ runner }: { runner: { id: string; handle: string } }) {
    const navigate = useNavigate();
    const waiting = useWills(true).data?.some((w) => w.runner.id === runner.id);
    const again = useAction(() => api(`/api/bank/wills/${runner.id}/again`, 'POST'), `${runner.handle}'s things are waiting.`, () => navigate('/admin/wills'), { invalidate: [['runners', 'wills']] });
    return (
        <Button variant="outline" size="action" disabled={again.isPending} onClick={() => (waiting ? navigate('/admin/wills') : again.mutate())}>
            Hand out belongings
        </Button>
    );
}
