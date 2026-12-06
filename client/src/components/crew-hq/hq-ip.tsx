import { type CrewView, hqInput, type HqInput, MAX_AMOUNT } from '@shared/schemas';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { api, useAction } from '@/lib/api';
import { useTimeZone } from '@/lib/time';
import { cn, firstIssue } from '@/lib/utils';
import { useDraft } from '@/lib/unsaved';

/** History entries a page */
const HISTORY_PAGE = 10;

/** What the amount box starts at. */
const DEFAULT_SPEND = 40;

/**
 * The crew's HQ IP: what it has, and spending it (founders, saying what on; admins can add some
 * too), then what it earned on gigs and spent. Side by side, or `stacked` in a narrow column.
 */
export function HqCard({ crew, url, canSpend, canAdd, stacked }: { crew: CrewView; url: string; canSpend: boolean; canAdd: boolean; stacked?: boolean }) {
    const tz = useTimeZone();
    const [amount, setAmount] = useDraft('amount', String(DEFAULT_SPEND));
    const [note, setNote] = useDraft('note', '');
    const [error, setError] = useState('');
    const [page, setPage] = useState(0);
    const pages = Math.max(1, Math.ceil(crew.hqLog.length / HISTORY_PAGE));
    const shown = Math.min(page, pages - 1);
    const entries = crew.hqLog.slice(shown * HISTORY_PAGE, (shown + 1) * HISTORY_PAGE);
    const save = useAction(
        (input: HqInput) => api(`${url}/hq`, 'POST', input),
        'HQ IP logged.',
        () => {
            setAmount(String(DEFAULT_SPEND));
            setNote('');
        },
    );

    const submit = (sign: 1 | -1) => (e?: FormEvent) => {
        e?.preventDefault();
        setError('');
        const n = Number(amount);
        if (!Number.isInteger(n) || n <= 0) return setError('Enter a whole number of IP.');
        if (sign < 0 && n > crew.hqIp) return setError(`${crew.name} has ${crew.hqIp} HQ IP to spend.`);
        const result = hqInput.safeParse({ amount: sign * n, note });
        if (!result.success) return setError(firstIssue(result.error));
        save.mutate(result.data);
    };

    return (
        <div className={cn('grid items-start gap-5', !stacked && 'lg:grid-cols-2')}>
            <Card className="space-y-3">
                <CardTitle help="improvement points for the crew's headquarters. crews earn them on gigs, and founders spend them.">HQ IP</CardTitle>
                <p className="flex items-baseline gap-2">
                    <span className="font-display text-4xl leading-none text-primary">{crew.hqIp}</span>
                    <span className="text-xs text-muted-foreground uppercase">to spend</span>
                </p>
                {canSpend && (
                    <form onSubmit={submit(-1)} className="space-y-2">
                        <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-2">
                            <div>
                                <Label htmlFor="hq-amount">IP</Label>
                                <Input id="hq-amount" type="number" min={1} max={MAX_AMOUNT} value={amount} onChange={(e) => setAmount(e.target.value)} />
                            </div>
                            <div>
                                <Label htmlFor="hq-note">On what</Label>
                                <Input id="hq-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. a med bay" />
                            </div>
                        </div>
                        {error && <p className="text-sm text-destructive">{error}</p>}
                        <div className="flex justify-end gap-2">
                            {canAdd && (
                                <Button type="button" variant="outline" size="sm" disabled={save.isPending} onClick={() => submit(1)()}>
                                    Add
                                </Button>
                            )}
                            <Button type="submit" size="sm" disabled={save.isPending || !crew.hqIp}>
                                Spend
                            </Button>
                        </div>
                    </form>
                )}
            </Card>

            <Card className="space-y-3">
                <CardTitle help="the latest of what the crew earned on gigs and spent, newest first.">History</CardTitle>
                {crew.hqLog.length ? (
                    <ul className="space-y-2">
                        {entries.map((e) => (
                            <li key={e.id} className="live-in flex items-start gap-3 text-sm">
                                <span className={cn('w-10 shrink-0 text-right font-display', e.amount > 0 ? 'text-success' : 'text-destructive')}>
                                    {e.amount > 0 ? '+' : ''}
                                    {e.amount}
                                </span>
                                <span className="min-w-0 flex-1">
                                    {e.gig ? (
                                        <Link to={`/gigs/${e.gig.ref}`} className="hover:text-accent">
                                            {e.gig.name}
                                        </Link>
                                    ) : (
                                        <span className="break-words">{e.note}</span>
                                    )}
                                    <span className="block text-xs text-muted-foreground">
                                        {[e.by, new Date(e.at).toLocaleDateString('en-GB', { timeZone: tz })].filter(Boolean).join(' · ')}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <Say>nothing earned yet.</Say>
                )}
                {pages > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
                        <span>
                            {shown * HISTORY_PAGE + 1}–{shown * HISTORY_PAGE + entries.length} of {crew.hqLog.length}
                        </span>
                        <div className="flex gap-2">
                            <Button size="sm" variant="outline" disabled={shown === 0} onClick={() => setPage(shown - 1)}>
                                Newer
                            </Button>
                            <Button size="sm" variant="outline" disabled={shown >= pages - 1} onClick={() => setPage(shown + 1)}>
                                Older
                            </Button>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    );
}
