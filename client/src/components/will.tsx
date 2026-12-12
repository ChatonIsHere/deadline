import { MAX_BANK_AMOUNT, type RunnerBankView, type WillHeir, type WillInput, type WillView } from '@shared/schemas';
import { MAX_BEQUESTS, MAX_WILL_NOTE, readWill } from '@shared/will';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Eb, FieldError, Say } from '@/components/common';
import { Markdown, MarkdownEditor } from '@/components/markdown';
import { RunnerChip } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { api, useAction, useCrews, useRunners, useRunnerWill } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

/** runner:id, crew:id (its primary account) or crew:id:accountId */
const heirKey = (h: WillHeir) => (h.kind === 'runner' ? `runner:${h.runner.id}` : `crew:${h.crew.id}${h.account ? `:${h.account.id}` : ''}`);
const heirName = (h: WillHeir) => (h.kind === 'runner' ? h.runner.handle : h.account ? `${h.crew.name} · ${h.account.name}` : h.crew.name);

interface Row {
    heir: string;
    kind: 'fixed' | 'percent';
    amount: string;
}
const rowsOf = (w: WillView): Row[] => w.bequests.map((b) => ({ heir: heirKey(b.heir), kind: b.kind, amount: String(b.amount) }));

/** The bank page's Will button: who gets the runner's money when they die, and notes on the rest. */
export function WillButton({ bank, className }: { bank: RunnerBankView; className?: string }) {
    const [open, setOpen] = useState(false);
    const { data: will } = useRunnerWill(bank.runner.id);
    const parts = will?.bequests.length ?? 0;
    return (
        <>
            <Button variant="outline" size="sm" className={cn('w-full', className)} onClick={() => setOpen(true)}>
                Will{parts ? ` · ${parts} heir${parts === 1 ? '' : 's'}` : will?.note ? '' : ': none'}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    <DialogTitle
                        help={`read when ${bank.runner.handle} flatlines. fixed sums go out first, in this order, as far as the money goes; then the shares take their percent of what's left. money left to one of their crews goes into the account you pick; other crews get it in their main account. it's the money in the accounts they hold alone: shared ones stay with the others. anything not left to anyone stays in their accounts. once they're dead, everyone can read it on their profile.`}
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
    const runners = useRunners().data ?? [];
    const crews = useCrews().data ?? [];
    const saved = { rows: rowsOf(will), note: will.note };
    const [rows, setRows] = useState(saved.rows);
    const [note, setNote] = useState(saved.note);
    const changed = JSON.stringify({ rows, note }) !== JSON.stringify(saved);
    useUnsavedChanges(changed);
    const readOnly = will.readAt !== null || bank.runner.status === 'dead';

    // Player runners other than this one; each account of the crews they're in, and every other crew (its primary account); any already picked stay on the list
    const picked = new Map(will.bequests.map((b) => [heirKey(b.heir), b.heir]));
    const theirs = new Set(bank.crews.map((c) => c.crewId));
    const options: SelectOption[] = [
        ...runners.filter((r) => r.ownerId && r.status !== 'dead' && r.id !== bank.runner.id).map((r) => ({ value: `runner:${r.id}`, label: r.handle, handle: r.slug, hint: r.status === 'retired' ? 'retired' : r.owner?.name })),
        ...bank.crews.flatMap((c) => c.accounts.map((a) => ({ value: `crew:${c.crewId}:${a.id}`, label: `${c.name} · ${a.name}`, hint: a.primary ? 'crew, main account' : 'crew account' }))),
        ...crews.filter((c) => !theirs.has(c.id)).map((c) => ({ value: `crew:${c.id}`, label: c.name, hint: 'crew' })),
    ];
    for (const [key, h] of picked) if (!options.some((o) => o.value === key)) options.push({ value: key, label: heirName(h), hint: h.kind === 'crew' ? 'crew' : undefined });
    const label = (key: string) => options.find((o) => o.value === key)?.label ?? 'someone';

    const whole = (s: string, max: number) => Number.isInteger(Number(s)) && Number(s) >= 1 && Number(s) <= max;
    const shares = rows.filter((r) => r.kind === 'percent').reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const valid = rows.every((r) => r.heir && whole(r.amount, r.kind === 'percent' ? 100 : MAX_BANK_AMOUNT)) && shares <= 100 && note.length <= MAX_WILL_NOTE;
    const save = useAction(
        () =>
            api(`/api/bank/runners/${bank.runner.id}/will`, 'PUT', {
                note,
                bequests: rows.map((r) => {
                    const [kind, id, accountId] = r.heir.split(':') as ['runner' | 'crew', string, string | undefined];
                    return { kind: r.kind, amount: Number(r.amount), heir: { kind, id, accountId: accountId ?? null } };
                }),
            } satisfies WillInput),
        'will saved.',
        onSaved,
    );
    const set = (i: number, patch: Partial<Row>) => setRows((now) => now.map((r, n) => (n === i ? { ...r, ...patch } : r)));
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

    if (readOnly) return <WillRead will={will} className="mt-4" />;

    return (
        <form
            className="mt-5 space-y-5"
            onSubmit={(e) => {
                e.preventDefault();
                if (valid) save.mutate();
            }}
        >
            <section className="space-y-2">
                <h3 className="font-display text-xs tracking-widest text-accent uppercase">Money</h3>
                {!rows.length && <p className="text-sm text-muted-foreground">nothing left to anyone yet: it all stays in their accounts.</p>}
                <ol className="space-y-2">
                    {rows.map((r, i) => (
                        <li key={i} className="flex items-center gap-2">
                            <Select value={r.heir} onChange={(heir) => set(i, { heir })} options={options} placeholder="Who gets it" className="min-w-0 flex-1" aria-label={`Bequest ${i + 1}: who`} />
                            <Input className="w-32 shrink-0" type="number" min={1} max={r.kind === 'percent' ? 100 : MAX_BANK_AMOUNT} value={r.amount} onChange={(e) => set(i, { amount: e.target.value })} aria-label={`Bequest ${i + 1}: how much`} />
                            <Select
                                value={r.kind}
                                onChange={(kind) => set(i, { kind: kind as Row['kind'] })}
                                options={[
                                    { value: 'fixed', label: 'eb' },
                                    { value: 'percent', label: '%' },
                                ]}
                                className="w-20 shrink-0"
                                aria-label={`Bequest ${i + 1}: eb or percent`}
                            />
                            <Button type="button" variant="ghost" size="icon" disabled={i === 0} title="Earlier" aria-label={`Move bequest ${i + 1} up`} onClick={() => move(i, -1)}>
                                <ArrowUp className="size-4" />
                            </Button>
                            <Button type="button" variant="ghost" size="icon" disabled={i === rows.length - 1} title="Later" aria-label={`Move bequest ${i + 1} down`} onClick={() => move(i, 1)}>
                                <ArrowDown className="size-4" />
                            </Button>
                            <Button type="button" variant="ghost" size="icon" title="Remove" aria-label={`Remove bequest ${i + 1}`} onClick={() => setRows((now) => now.filter((_, n) => n !== i))}>
                                <X className="size-4" />
                            </Button>
                        </li>
                    ))}
                </ol>
                {shares > 100 && <FieldError>the shares come to {shares}%: more than all of what's left.</FieldError>}
                {rows.length < MAX_BEQUESTS && (
                    <Button type="button" size="sm" variant="outline" onClick={() => setRows((now) => [...now, { heir: '', kind: 'percent', amount: '' }])}>
                        Leave money to someone
                    </Button>
                )}
                {counted.length > 0 && (
                    <div className="space-y-1 border-t border-border pt-3 text-sm">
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
                                    <span>stays in their accounts</span>
                                    <span className="tabular-nums"><Eb amount={left} /></span>
                                </li>
                            )}
                        </ul>
                    </div>
                )}
            </section>

            <section className="space-y-1">
                <Label help="their gear, vehicles, the place, who gets the cat, last words. only you and the admins see it until they die; then it's on their profile for everyone.">Everything else</Label>
                <MarkdownEditor label="Note" value={note} onChange={setNote} max={MAX_WILL_NOTE} />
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
            {will.bequests.length > 0 && (
                <ul className="space-y-1.5">
                    {will.bequests.map((b, i) => (
                        <li key={i} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            {b.heir.kind === 'runner' ? (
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
            {will.note ? <Markdown text={will.note} /> : !will.bequests.length && <Say>nothing written.</Say>}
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
