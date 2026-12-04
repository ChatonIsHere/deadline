import { signed } from '@shared/downtime';
import { empFromHumanity, humanityMaxFrom, MAX_CYBERWARE, MAX_HUMANITY } from '@shared/humanity';
import type { HumanityView, RunnerView } from '@shared/schemas';
import { type FormEvent, useState } from 'react';
import { Say } from '@/components/common';
import { CyberwareSection } from '@/components/cyberware';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { api, useAction } from '@/lib/api';
import { useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

const KIND_LABEL: Record<HumanityView['entries'][number]['kind'], string> = { monthly: 'Month start', crew: 'Crew', change: 'Recorded', set: 'Set', cyberware: 'Cyberware' };

/**
 * A runner's Humanity: now and its maximum, what living does to it each month, this month's crew
 * Morale Boost roll to record, and changes recorded by hand. Only their player and admins get it.
 */
export function HumanityCard({ runner }: { runner: RunnerView }) {
    const tz = useTimeZone();
    const h = runner.humanity;
    const [editing, setEditing] = useState(false);
    if (!h) return null;
    const url = `/api/runners/${runner.id}/humanity`;
    const tracked = h.current !== null && h.max !== null;

    return (
        <Card className="space-y-4">
            <CardTitle private help="only you and the admins can see this. living and lifestyle change it at noon on the 1st, your time, never past your maximum. the board never rolls: you roll and record what you got.">
                Humanity
            </CardTitle>

            {!tracked ? (
                <SetHumanity url={url} h={h} onDone={() => setEditing(false)} canCancel={false} />
            ) : (
                <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
                    <p>
                        <span className="font-display text-4xl text-primary">{h.current}</span> <span className="text-muted-foreground">of {h.max}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">EMP {empFromHumanity(h.current!)}</p>
                    <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setEditing(true)}>
                        Correct
                    </Button>
                </div>
            )}
            {/* In a window, so the card doesn't change shape */}
            <Dialog open={editing} onOpenChange={setEditing}>
                <DialogContent className="max-w-lg">
                    <DialogTitle>Correct Humanity</DialogTitle>
                    <DialogDescription className="text-sm">what they have now, their starting Humanity (EMP × 10) and how many pieces of cyberware they have.</DialogDescription>
                    <div className="mt-4">{editing && <SetHumanity url={url} h={h} onDone={() => setEditing(false)} canCancel />}</div>
                </DialogContent>
            </Dialog>

            <p className="text-sm text-muted-foreground">
                {h.monthly ? `Living and lifestyle: ${signed(h.monthly)} a month, at the month start${tracked ? '' : ', once it is set'}.` : 'Living and lifestyle: no change each month.'}
            </p>

            {tracked && h.pending !== null && <ApplyMonthly url={url} change={h.pending} />}
            {tracked && h.restore && <RestoreForm url={url} dice={h.restore.dice} max={h.restore.max} />}
            {h.restored !== null && <p className="text-sm">This month's crew Morale Boost roll: {h.restored}.</p>}

            {tracked && <ChangeForm url={url} />}

            {tracked && <CyberwareSection runnerId={runner.id} h={h} />}

            {h.entries.length > 0 && (
                <ul className="space-y-2 border-t border-border pt-3">
                    {h.entries.map((e) => (
                        <li key={e.id} className="flex items-start gap-3 text-sm">
                            <span className={cn('w-10 shrink-0 text-right font-display', e.amount < 0 ? 'text-destructive' : 'text-primary')}>{signed(e.amount)}</span>
                            <span className="min-w-0 flex-1">
                                <span className="break-words">{e.note ?? KIND_LABEL[e.kind]}</span>
                                <span className="block text-xs text-muted-foreground">
                                    {KIND_LABEL[e.kind]} · {new Date(e.at).toLocaleDateString('en-GB', { timeZone: tz })}
                                </span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}

/** Setting Humanity, starting Humanity (EMP × 10) and the cyberware count, to start tracking it or to correct it. The maximum is the start less 2 a piece. */
function SetHumanity({ url, h, onDone, canCancel }: { url: string; h: HumanityView; onDone: () => void; canCancel: boolean }) {
    const [current, setCurrent] = useState(String(h.current ?? ''));
    const [base, setBase] = useState(String(h.base ?? h.max ?? ''));
    const [ware, setWare] = useState(String(h.cyberware));
    const w = Number(ware);
    const c = Number(current);
    const b = Number(base);
    const m = humanityMaxFrom(b, w);
    const valid = current !== '' && base !== '' && ware !== '' && Number.isInteger(c) && Number.isInteger(b) && Number.isInteger(w) && w >= 0 && w <= MAX_CYBERWARE && b >= 1 && b <= MAX_HUMANITY && c >= 0 && c <= m;
    const save = useAction(() => api(url, 'PUT', { current: c, base: b, cyberware: w }), 'humanity saved.', onDone);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    return (
        <form onSubmit={submit} className="space-y-2">
            {!canCancel && <Say>set their Humanity to start tracking it.</Say>}
            <div className="flex flex-wrap items-end gap-2">
                <div className="w-24">
                    <Label htmlFor="humanity-now">Now</Label>
                    <Input id="humanity-now" type="number" inputMode="numeric" min={0} max={MAX_HUMANITY} value={current} onChange={(e) => setCurrent(e.target.value)} />
                </div>
                <div className="w-28">
                    <Label htmlFor="humanity-base" help="their EMP × 10 before any chrome. the maximum is this less 2 for each piece of cyberware.">
                        Starting
                    </Label>
                    <Input id="humanity-base" type="number" inputMode="numeric" min={1} max={MAX_HUMANITY} value={base} onChange={(e) => setBase(e.target.value)} />
                </div>
                <div className="w-24">
                    <Label htmlFor="humanity-ware" help="pieces of cyberware with Humanity Loss (the character sheet has the list). each takes 2 off the maximum. medical-grade chrome and a starting Neuroport don't count.">
                        Cyberware
                    </Label>
                    <Input id="humanity-ware" type="number" inputMode="numeric" min={0} max={MAX_CYBERWARE} value={ware} onChange={(e) => setWare(e.target.value)} />
                </div>
                {base !== '' && <p className="mb-2.5 text-sm text-muted-foreground">= maximum {m}</p>}
                <Button type="submit" variant="outline" className="mb-0.5" disabled={!valid || save.isPending}>
                    Save
                </Button>
                {canCancel && (
                    <Button type="button" variant="ghost" className="mb-0.5" onClick={onDone}>
                        Cancel
                    </Button>
                )}
            </div>
            {current !== '' && base !== '' && c > m && <p className="text-xs text-destructive">Humanity can't be above its maximum ({m}).</p>}
        </form>
    );
}

/** This month's living change, when Humanity was set after the month started. */
function ApplyMonthly({ url, change }: { url: string; change: number }) {
    const apply = useAction(() => api(`${url}/monthly`, 'POST'), "this month's living change applied.");
    return (
        <div className="cut flex flex-wrap items-center gap-3 bg-muted px-4 py-3 [--cut:8px]">
            <p className="min-w-0 flex-1 text-sm">
                This month started before Humanity was tracked, so its living change ({signed(change)}) wasn't applied. Apply it if the Humanity you set doesn't count it yet.
            </p>
            <Button variant="outline" size="sm" disabled={apply.isPending} onClick={() => apply.mutate()}>
                Apply {signed(change)}
            </Button>
        </div>
    );
}

/** What this month's crew Morale Boost roll came to. */
function RestoreForm({ url, dice, max }: { url: string; dice: string; max: number }) {
    const [amount, setAmount] = useState('');
    const n = Number(amount);
    const valid = Number.isInteger(n) && n >= 1 && n <= max;
    const save = useAction(() => api(`${url}/restore`, 'POST', { amount: n }), () => `${n} Humanity restored.`);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    return (
        <form onSubmit={submit} className="cut space-y-2 bg-muted px-4 py-3 [--cut:8px]">
            <p className="text-sm">
                <span className="font-display tracking-wider text-accent uppercase">Crew Morale Boost</span> · roll {dice} and record what you got. It restores that much Humanity, up to your maximum.
            </p>
            <div className="flex gap-2">
                <Input className="w-20" type="number" inputMode="numeric" min={1} max={max} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label={`What ${dice} came to`} placeholder={`1–${max}`} />
                <Button type="submit" variant="outline" className="mt-0.5" disabled={!valid || save.isPending}>
                    Record
                </Button>
            </div>
        </form>
    );
}

/** A change recorded by hand: lost to trauma, gained in therapy. */
function ChangeForm({ url }: { url: string }) {
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const n = Number(amount);
    const valid = amount !== '' && Number.isInteger(n) && n !== 0 && Math.abs(n) <= MAX_HUMANITY && !!note.trim();
    const save = useAction(
        () => api(`${url}/change`, 'POST', { amount: n, note: note.trim() }),
        'humanity change recorded.',
        () => {
            setAmount('');
            setNote('');
        },
    );
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    return (
        <form onSubmit={submit}>
            <Label help="negative for a loss (trauma, starvation), positive for a gain (therapy). new chrome goes in with Install, under Cyberware.">Record a change</Label>
            <div className="flex gap-2">
                <Input className="w-20 shrink-0" type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="-4" aria-label="Humanity change" />
                <Input className="min-w-0 flex-1" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="What happened?" aria-label="What happened" />
                <Button type="submit" variant="outline" className="mt-0.5 shrink-0" disabled={!valid || save.isPending}>
                    Record
                </Button>
            </div>
        </form>
    );
}
